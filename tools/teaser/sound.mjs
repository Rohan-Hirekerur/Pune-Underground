// What the cars and the street sound like in the shots: film.mjs wrote down everything the game wanted to be heard, and here the game's own sound code plays it, without a loudspeaker.
//   node tools/teaser/sound.mjs [shot,shot...]      writes data/teaser/<shot>.wav for each shot of the cut
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { CUTS } from './edit.mjs';
const ROOT = path.join(import.meta.dirname, '../..'),
  WIDE = !!process.env.WIDE,
  OUT = path.join(ROOT, 'data/teaser', WIDE ? 'wide' : ''),
  only = process.argv[2]?.split(','),
  names = [...new Set(CUTS.map((c) => c[1]))].filter(
    (n) => n && (!only || only.includes(n)) && fs.existsSync(path.join(OUT, `${n}.json`)),
  ),
  CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  TYPE = { '.js': 'text/javascript', '.mp3': 'audio/mpeg', '.json': 'application/json' };
const PAGE = `<!doctype html><script type="module">
import { Audio } from '/src/game/audio.js';
import { SHOTS } from '/tools/teaser/shots.js';
const say = (u, b) => fetch(u, { method: 'POST', body: b });
try {
  for (const name of ${JSON.stringify(names)}) {
    const { log, calls, moves } = await (await fetch('/data/teaser/${WIDE ? 'wide/' : ''}' + name + '.json')).json(), shot = SHOTS[name], SR = 44100,
      c = new OfflineAudioContext(2, Math.round((log.length / 30) * SR), SR), a = new Audio();
    a.music.start = () => {}; a.volume(1); a.voice(shot.car); a.start(c); a.inside(shot.view === 3);
    await a.roar.bank[shot.car]; await a.squeal.ready; await a.hooter.ready; await a.clatter.ready; await new Promise((r) => setTimeout(r, 30));
    const at = Object.keys(moves).map(Number).sort((p, q) => p - q);
    let i = 0, k = 0;
    const act = (t) => {
      while (i < at.length - 1 && at[i + 1] <= t * 1000 + 1) i++;
      const p = { ...moves[at[i]], k: { id: shot.car } };
      a.update(p, true, p.foot);
      for (; k < calls.length && calls[k][0] <= t + 1e-3; k++) { const [, what, ...rest] = calls[k]; if (what !== 'update') a[what](...rest); }
    };
    act(0);
    for (let f = 1; f < log.length; f++) c.suspend(f / 30).then(() => { act(f / 30); c.resume(); });
    const b = await c.startRendering(), l = b.getChannelData(0), r = b.getChannelData(1), both = new Float32Array(l.length * 2);
    for (let q = 0; q < l.length; q++) { both[q * 2] = l[q]; both[q * 2 + 1] = r[q]; }
    await say('/wav/' + name, both);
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
    chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--mute-audio', '--no-first-run', `--user-data-dir=${home}`, `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' }); // prettier-ignore
  });
});
