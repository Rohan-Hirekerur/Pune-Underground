// What the cars and the street sound like in the shots: film.mjs wrote down everything the game wanted to be heard, and here the game's own sound code plays it, without a loudspeaker.
//   node tools/teaser/sound.mjs [shot,shot...]      writes data/teaser/<shot>.wav for each shot of the cut, and <shot>-2.wav for the other car in it
//   PLAN=tools/teaser/edit2.mjs before it: the second teaser. For the shots that a plan names in APART, engine and tyres come one by one as well: <shot>-engine.wav, <shot>-tyres.wav
import { browse } from '../programs.mjs';
import { settings } from './frames.mjs';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
const ROOT = path.join(import.meta.dirname, '../..'),
  plan = await import(pathToFileURL(path.join(ROOT, process.env.PLAN ?? 'tools/teaser/edit.mjs')).href),
  { APART = [], CUTS, SCENES = 'tools/teaser/shots.js' } = plan,
  { fps, shots } = settings(plan),
  WIDE = !!process.env.WIDE,
  OUT = path.join(ROOT, shots, WIDE ? 'wide' : ''),
  only = process.argv[2]?.split(','),
  names = [...new Set(CUTS.map((c) => c[1]))].filter(
    (n) => n && (!only || only.includes(n)) && fs.existsSync(path.join(OUT, `${n}.json`)),
  ),
  TYPE = { '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.json': 'application/json' };
// A shot that lasts two seconds cruises in one gear. revs: [[second, rpm], ...] lets the engine climb and change gear instead, for the ear only; second.revs for the other car
// The shots bring the film's smoke along, which asks for the drawing library by name
const BUILD = '/node_modules/three/build/',
  NAMES = {
    three: `${BUILD}three.webgpu.js`,
    'three/webgpu': `${BUILD}three.webgpu.js`,
    'three/tsl': `${BUILD}three.tsl.js`,
  };
const PAGE = `<!doctype html><script type="importmap">${JSON.stringify({ imports: NAMES })}</script><script type="module">
const say = (u, b) => fetch(u, { method: 'POST', body: b });
const at = (l, t) => { let i = 0; while (i < l.length - 2 && t >= l[i + 1][0]) i++; const [[a, v], [z, w]] = [l[i], l[i + 1]]; return v + (w - v) * Math.min(1, Math.max(0, (t - a) / (z - a))); };
try {
  const { Audio } = await import('/src/game/audio.js'), { SHOTS } = await import('/${SCENES}'); // in here, so that a failure is reported
  const APART = ${JSON.stringify(APART)};
  for (const [name, part] of ${JSON.stringify(names)}.flatMap((n) => [[n, ''], ...(SHOTS[n].second ? [[n, '-2']] : []), ...(APART.includes(n) ? [[n, '-engine'], [n, '-tyres']] : [])])) {
    const { log, calls, moves } = await (await fetch('/${shots}/${WIDE ? 'wide/' : ''}' + name + '.json')).json(), shot = SHOTS[name], second = part === '-2', car = second ? shot.second.car : shot.car, revs = second ? shot.second.revs : shot.revs, SR = 44100,
      c = new OfflineAudioContext(2, Math.round((log.length / ${fps}) * SR), SR), a = new Audio();
    a.music.start = () => {}; a.volume(1); a.voice(car); a.start(c); a.inside(!second && shot.view === 3);
    if (part === '-engine') a.squeal.update = () => {};
    if (part === '-tyres') a.roar.update = () => {};
    await a.roar.bank[car]; await a.squeal.ready; await a.hooter.ready; await a.clatter.ready; await new Promise((r) => setTimeout(r, 30));
    const times = Object.keys(moves).map(Number).sort((p, q) => p - q);
    let i = 0, k = 0;
    const act = (t) => {
      while (i < times.length - 1 && times[i + 1] <= t * 1000 + 1) i++;
      const m = moves[times[i]], p = { ...(second ? m.other : m), k: { id: car } };
      if (revs) { p.rpm = at(revs, t); p.foot = at(revs, t + 0.02) < p.rpm - 60 ? 0 : 1; } // the foot is off the pedal while the gear changes
      a.update(p, true, p.foot);
      for (; !second && k < calls.length && calls[k][0] <= t + 1e-3; k++) { const [, what, ...rest] = calls[k]; if (what !== 'update') a[what](...rest); }
    };
    act(0);
    for (let f = 1; f < log.length; f++) c.suspend(f / ${fps}).then(() => { act(f / ${fps}); c.resume(); });
    const b = await c.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), both = new Float32Array(l.length * 2);
    for (let q = 0; q < l.length; q++) { both[q * 2] = l[q]; both[q * 2 + 1] = r[q]; }
    await say('/wav/' + name + part, both);
  }
} catch (e) { await say('/error', e.stack); }
await say('/done');
</script>`;
await new Promise((done) => {
  const home = fs.mkdtempSync(path.join(OUT, 'sound-'));
  let chrome;
  const end = (why) => {
      clearTimeout(timer);
      if (why) console.error(why);
      server.close();
      server.closeAllConnections();
      chrome.once('exit', () => {
        fs.rmSync(home, { recursive: true, force: true, maxRetries: 5 });
        done();
      });
      chrome.kill();
    },
    timer = setTimeout(() => end('The browser did not finish within two minutes.'), 120000),
    server = http.createServer((q, r) => {
      const u = q.url.split('?')[0];
      if (q.method === 'POST') {
        const parts = [];
        q.on('data', (d) => parts.push(d)).on('end', () => {
          const b = Buffer.concat(parts),
            [, kind, name] = u.split('/');
          r.end();
          if (kind === 'wav') {
            const h = Buffer.alloc(44);
            h.write('RIFF', 0);
            h.writeUInt32LE(36 + b.length, 4);
            h.write('WAVEfmt ', 8);
            h.writeUInt32LE(16, 16);
            h.writeUInt16LE(3, 20); // numbers with a point
            h.writeUInt16LE(2, 22);
            h.writeUInt32LE(44100, 24);
            h.writeUInt32LE(44100 * 8, 28);
            h.writeUInt16LE(8, 32);
            h.writeUInt16LE(32, 34);
            h.write('data', 36);
            h.writeUInt32LE(b.length, 40);
            fs.writeFileSync(path.join(OUT, `${name}.wav`), Buffer.concat([h, b]));
            let top = 0,
              sum = 0;
            const x = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
            for (const v of x) {
              top = Math.max(top, Math.abs(v));
              sum += v * v;
            }
            console.log(
              name,
              `${(x.length / 88200).toFixed(2)} s, peak ${top.toFixed(2)}, ${(10 * Math.log10(sum / x.length + 1e-9)).toFixed(0)} dB`,
            );
          } else end(kind === 'error' ? b.toString() : '');
        });
        return;
      }
      if (u === '/') return r.setHeader('content-type', 'text/html').end(PAGE);
      const f = [path.join(ROOT, u), path.join(ROOT, 'public', u)].find(
        (p) => p.startsWith(ROOT) && fs.existsSync(p) && fs.statSync(p).isFile(),
      );
      if (!f) return r.writeHead(404).end();
      r.setHeader('content-type', TYPE[path.extname(f)] ?? 'application/octet-stream').end(fs.readFileSync(f));
    });
  server.listen(0, '127.0.0.1', () => {
    chrome = browse(`http://127.0.0.1:${server.address().port}/`, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', `--user-data-dir=${home}`]); // prettier-ignore
  });
});
