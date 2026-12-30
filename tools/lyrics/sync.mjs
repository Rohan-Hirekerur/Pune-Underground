// Puts together the page on which the user presses a key at the start of each line of a song: data/lyrics/sync/ (not in git), out of tools/lyrics/sync/index.html,
// the words in docs/music.md and the whole takes in data/lyrics/. What comes back from it are the times for the lyric videos (#114).
//   node tools/lyrics/sync.mjs     serves the page at http://localhost:5292 until it is stopped. Every mark is saved at once, in tools/lyrics/times/<song>.json, with subtitles for YouTube beside it: <song>.mr.srt
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
const ROOT = path.join(import.meta.dirname, '../..'),
  TAKES = path.join(ROOT, 'data/lyrics'),
  OUT = path.join(TAKES, 'sync'),
  TIMES = path.join(import.meta.dirname, 'times'),
  notes = fs.readFileSync(path.join(ROOT, 'docs/music.md'), 'utf8'),
  // [file, name, English, the section of docs/music.md]
  SONGS = [
    ['one-to-four', 'एक ते चार बंद', 'Closed from one to four', 2],
    ['dipper-maar', 'डिपर मार', 'Flash your lights', 3],
    ['awaaz-yetoy-ka', 'आवाज येतोय का?', 'Am I audible?', 4],
    ['parkingcha-powada', 'पार्किंगचा पोवाडा', 'The ballad of the parking space', 5],
  ];
// The words of a section, without the directions in square brackets. The part they begin is kept for its first line
export function words(n) {
  const text = notes.slice(notes.indexOf(`\n## ${n}. `), notes.indexOf(`\n## ${n + 1}. `)),
    box = text.split('```').filter((b, i) => i % 2 && /\n\[(Intro|Verse|Stanza)/.test(b)).at(-1), // prettier-ignore
    from = box.lastIndexOf('\nLYRICS\n');
  let part = '';
  return (from < 0 ? box : box.slice(from + 8))
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .flatMap((l) => {
      const head = l.match(/^\[([^\]-]*)/);
      if (head) {
        if (/^(Intro|Verse|Pre|Chorus|Stanza|Bridge|Final|Last|Outro|Build|Drop|Break|Rap)/.test(head[1])) part = head[1].trim(); // prettier-ignore
        return [];
      }
      const row = { part, line: l.replace(/([ऀ-ॿ])\1{3,}/g, '$1$1$1') }; // a long note is written with many letters
      part = '';
      return [row];
    });
}
// What the page may send: rows of { part, line, t, e, off, ask }, where ask is a question about a line that a draft is not sure of. Anything else is refused
export const rowsOf = (list) => {
  const time = (v) => v == null || (Number.isFinite(v) && v >= 0);
  if (!Array.isArray(list) || !list.every((r) => typeof r?.line === 'string' && time(r.t) && time(r.e))) return null;
  return list.map(({ part = '', line, t = null, e = null, off = false, ask = '' }) => ({ part: String(part), line, t, e, off: !!off, ...(ask && { ask: String(ask) }) })); // prettier-ignore
};
// Subtitles in the form that YouTube takes. A line without an end stays until the next one, seven seconds at most
export function srt(rows) {
  const at = (s) => new Date(Math.round(s * 1000)).toISOString().slice(11, 23).replace('.', ','),
    sung = rows.filter((r) => !r.off && r.t != null && r.line.trim()).sort((a, b) => a.t - b.t);
  return sung
    .map((r, i) => {
      const end = Math.min(r.e ?? r.t + 7, sung[i + 1]?.t ?? Infinity);
      return `${i + 1}\n${at(r.t)} --> ${at(Math.max(end, r.t + 0.1))}\n${r.line.trim()}\n`;
    })
    .join('\n');
}
function serve(ids) {
  const file = (id) => path.join(TIMES, `${id}.json`),
    type = { '.html': 'text/html; charset=utf-8', '.json': 'application/json', '.mp3': 'audio/mpeg' };
  http
    .createServer(async (q, a) => {
      const name = q.url.split('?')[0].slice(1) || 'index.html',
        id = name.replace('times/', ''),
        end = (code, text = '', kind = 'text/plain') => a.writeHead(code, { 'content-type': kind, 'cache-control': 'no-store' }).end(text); // prettier-ignore
      if (name === 'times') {
        const all = ids.filter((i) => fs.existsSync(file(i))).map((i) => [i, JSON.parse(fs.readFileSync(file(i), 'utf8'))]); // prettier-ignore
        return end(200, JSON.stringify(Object.fromEntries(all)), type['.json']);
      }
      if (q.method === 'POST' && name.startsWith('times/') && ids.includes(id)) {
        // a page of somebody else cannot send this type without asking first
        if (q.headers['content-type'] !== 'application/json') return end(415);
        let text = '',
          rows = null;
        for await (const part of q.setEncoding('utf8')) if ((text += part).length > 1e6) return end(413);
        try {
          rows = rowsOf(JSON.parse(text));
        } catch {
          /* no JSON */
        }
        if (!rows) return end(400);
        fs.mkdirSync(TIMES, { recursive: true });
        fs.writeFileSync(file(id), `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`);
        fs.writeFileSync(path.join(TIMES, `${id}.mr.srt`), srt(rows));
        return end(200);
      }
      if (q.method !== 'GET' || !['index.html', 'songs.json', ...ids.map((i) => `${i}.mp3`)].includes(name)) return end(404); // prettier-ignore
      end(200, fs.readFileSync(path.join(OUT, name)), type[path.extname(name)]);
    })
    .listen(5292, '127.0.0.1', () => console.log('http://localhost:5292'));
}
if (import.meta.main) {
  fs.mkdirSync(OUT, { recursive: true });
  const list = SONGS.filter(([id]) => fs.existsSync(path.join(TAKES, `${id}.mp3`))).map(([id, mr, en, n]) => {
    // without what the generator wrote into the file, such as the name of an account
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(TAKES, `${id}.mp3`), '-map', '0:a', '-map_metadata', '-1', '-c', 'copy', path.join(OUT, `${id}.mp3`)]); // prettier-ignore
    return { id, mr, en, bytes: fs.statSync(path.join(OUT, `${id}.mp3`)).size, lines: words(n) };
  });
  fs.writeFileSync(path.join(OUT, 'songs.json'), `[\n${list.map((s) => JSON.stringify(s)).join(',\n')}\n]\n`);
  fs.copyFileSync(path.join(import.meta.dirname, 'sync/index.html'), path.join(OUT, 'index.html'));
  console.log(list.map((s) => `${s.id}: ${s.lines.length} lines`).join('\n'));
  serve(list.map((s) => s.id));
}
