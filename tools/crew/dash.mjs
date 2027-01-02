// The dashboard of the crew: it shows what the record says, and changes nothing (docs/crew.md).
//   node tools/crew/dash.mjs     shows it at http://127.0.0.1:5291, reading only
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));

// Read afresh on each request, so a new CREW_HOME or a newer record is seen at once
const home = () => process.env.CREW_HOME ?? path.join(os.homedir(), 'pune-crew');

function readEvents() {
  let text;
  try {
    text = fs.readFileSync(path.join(home(), 'log.jsonl'), 'utf8');
  } catch {
    return []; // no record yet
  }
  const out = [];
  for (const line of text.split('\n')) {
    if (!line.trim()) continue;
    try {
      out.push(JSON.parse(line));
    } catch {
      // a last line that is only half written is skipped
    }
  }
  return out;
}

function readText(file) {
  try {
    return fs.readFileSync(file, 'utf8');
  } catch {
    return null;
  }
}

const timeOf = (v) => (v instanceof Date ? v.getTime() : Date.parse(v));

export function state(events, since, now) {
  const valid =
      typeof since === 'string'
        ? !Number.isNaN(Date.parse(since))
        : since instanceof Date && !Number.isNaN(since.getTime()),
    lastVisit = valid ? since : null,
    visitTime = valid ? timeOf(since) : Number.NaN;
  const byPiece = new Map();
  for (const [index, event] of events.entries()) {
    const slot = byPiece.get(event.piece) ?? { given: undefined, last: undefined, index: -1 };
    if (!slot.given && event.what === 'given') slot.given = event;
    slot.last = event;
    slot.index = index;
    byPiece.set(event.piece, slot);
  }
  const pieces = [...byPiece.entries()].sort(([, a], [, b]) => {
    const ta = Date.parse(a.last.at),
      tb = Date.parse(b.last.at);
    return Number.isNaN(ta) || Number.isNaN(tb) ? b.index - a.index : tb - ta;
  });
  const waiting = [],
    finished = [],
    earlier = [],
    stuck = [],
    running = [];
  for (const [piece, { given, last }] of pieces) {
    const base = { piece };
    if (given?.title) base.title = given.title;
    if (given?.wish) base.wish = given.wish;
    if (last.what === 'question') {
      if (last.why) base.question = last.why;
      if (last.at) base.since = last.at;
      waiting.push(base);
    } else if (last.what === 'stuck') {
      if (last.by) base.by = last.by;
      if (last.why) base.why = last.why;
      if (last.at) base.at = last.at;
      stuck.push(base);
    } else if (last.what === 'taken' || last.what === 'dropped') {
      const at = Date.parse(last.at);
      const isEarlier = !Number.isNaN(visitTime) && !Number.isNaN(at) && at <= visitTime;
      base.result = last.what;
      if (last.why) base.why = last.why;
      if (last.at) base.at = last.at;
      if (isEarlier) {
        if (earlier.length < 30) earlier.push(base);
      } else {
        finished.push(base);
      }
    } else {
      if (last.by) base.by = last.by;
      base.station = last.what;
      if (last.round != null) base.round = last.round;
      if (last.at) base.since = last.at;
      running.push(base);
    }
  }
  return { now, lastVisit, waiting, finished, earlier, stuck, running };
}

export function onePiece(events, n) {
  const mine = events.filter((e) => e.piece === n);
  if (!mine.length) return null;
  const given = mine.find((e) => e.what === 'given'),
    out = { piece: n };
  if (given?.title) out.title = given.title;
  if (given?.wish) out.wish = given.wish;
  out.events = mine;
  return out;
}

function send(res, status, body, type) {
  res.writeHead(status, { 'cache-control': 'no-store', 'content-type': type });
  res.end(body);
}

function handle(req, res) {
  const host = req.headers.host;
  if (typeof host !== 'string' || !/^(127\.0\.0\.1|localhost)(:\d+)?$/i.test(host))
    return send(res, 403, 'forbidden', 'text/plain; charset=utf-8');
  if (req.method !== 'GET') return send(res, 405, 'method not allowed', 'text/plain; charset=utf-8');
  let url;
  try {
    url = new URL(req.url, 'http://127.0.0.1');
  } catch {
    return send(res, 404, 'not found', 'text/plain; charset=utf-8');
  }
  if (url.pathname === '/') {
    const html = readText(path.join(HERE, 'dash.html'));
    return html === null
      ? send(res, 404, 'not found', 'text/plain; charset=utf-8')
      : send(res, 200, html, 'text/html; charset=utf-8');
  }
  if (url.pathname === '/state') {
    const since = url.searchParams.get('since');
    return send(
      res,
      200,
      JSON.stringify(state(readEvents(), since === null ? undefined : since, new Date().toISOString())),
      'application/json; charset=utf-8',
    );
  }
  if (url.pathname === '/live')
    return send(res, 200, readText(path.join(home(), 'live.json')) ?? 'null', 'application/json; charset=utf-8');
  if (url.pathname === '/piece') {
    const n = url.searchParams.get('n');
    if (!/^\d+$/.test(n ?? '')) return send(res, 404, 'not found', 'text/plain; charset=utf-8');
    const number = Number(n),
      piece = onePiece(readEvents(), number);
    if (!piece) return send(res, 404, 'not found', 'text/plain; charset=utf-8');
    const folder = path.join(home(), 'pieces', String(number));
    return send(
      res,
      200,
      JSON.stringify({
        ...piece,
        task: readText(path.join(folder, 'task.md')),
        patch: readText(path.join(folder, 'patch.diff')),
      }),
      'application/json; charset=utf-8',
    );
  }
  return send(res, 404, 'not found', 'text/plain; charset=utf-8');
}

export function serve(port) {
  const server = http.createServer(handle);
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve(server));
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url))
  serve(5291)
    .then((server) => console.log(`http://127.0.0.1:${server.address().port}`))
    .catch((e) => {
      console.error(e.message);
      process.exit(1);
    });
