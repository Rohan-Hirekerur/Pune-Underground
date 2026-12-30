// Puts the teaser together: the shots in the order of edit.mjs, words, title, flashes on the beat, and the sound of mix.mjs.
//   node tools/teaser/cut.mjs                 the whole film in three sizes: data/teaser/teaser-2160.mp4, -1440 and -1080, or another name with NAME=... before it
//   node tools/teaser/cut.mjs sound           only puts the sound of now under the pictures of the last time
//   node tools/teaser/cut.mjs look [from to]  one picture for each beat (or half) between two beats, on one sheet: data/teaser/look/cut.jpg
// PLAN=tools/lyrics/one-to-four.mjs before it: the film of a song instead, planned in that file
import { Buffer } from 'node:buffer';
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { browse } from '../programs.mjs';
import { settings } from './frames.mjs';
const ROOT = path.join(import.meta.dirname, '../..'),
  WIDE = !!process.env.WIDE,
  PLAN = process.env.PLAN ?? 'tools/teaser/edit.mjs',
  plan = await import(pathToFileURL(path.join(ROOT, PLAN)).href),
  { BEAT, CUTS, END, FRAMES, HOME, SOUND } = plan,
  { fps, dpr, shots } = settings(plan),
  // the shots are always here. Another plan than the teaser's may put its film elsewhere (HOME), over a sound of its own (SOUND)
  SHOTS = path.join(ROOT, shots, WIDE ? 'wide' : ''),
  OUT = HOME ? path.join(ROOT, HOME, WIDE ? 'wide' : '') : SHOTS,
  [mode, a = '0', z = String(END)] = process.argv.slice(2),
  look = mode === 'look',
  // a new name for a new version, because somebody may be watching the last one: NAME=teaser-v3 node tools/teaser/cut.mjs
  NAME = process.env.NAME ?? 'teaser',
  step = +z - +a <= 24 ? 0.5 : 1,
  // the film is drawn in two halves at the same time
  PARTS = look ? 1 : 2,
  WANT = look
    ? Array.from({ length: Math.round((+z - +a) / step) }, (_, i) => Math.round((+a + (i + 0.6) * step) * BEAT * fps))
    : null;
// master.mp4 is as large as the game drew the shots, with every grain and no sound. From it come the ones to send: SIZES=2160,1440,1080 (the short side), all three if nothing is said
const MBIT = { 2160: 55, 1440: 28, 1080: 16 },
  // more pictures a second than 30: 1.5 times the bitrate for each
  MORE = fps > 30 ? 1.5 : 1,
  SIZES = (process.env.SIZES ?? '2160,1440,1080').split(',').map(Number).filter(Boolean),
  finish = () => {
    for (const w of SIZES) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(OUT, 'master.mp4'), '-i', SOUND ? path.join(ROOT, SOUND) : path.join(OUT, 'teaser.wav'), '-map', '0:v', '-map', '1:a', '-vf', `scale=${WIDE ? `-2:${w}` : `${w}:-2`}:flags=lanczos`, '-c:v', 'libx264', '-preset', 'medium', '-threads', '8', '-b:v', `${MBIT[w] * MORE}M`, '-maxrate', `${MBIT[w] * 1.6 * MORE}M`, '-bufsize', `${MBIT[w] * 2 * MORE}M`, '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', path.join(OUT, `${NAME}-${w}.mp4`)]); // prettier-ignore
  };
fs.mkdirSync(path.join(OUT, 'look'), { recursive: true });
if (mode === 'sound') {
  finish();
  process.exit(0);
}
for (const [, name] of CUTS)
  if (name && !fs.existsSync(path.join(SHOTS, `${name}.json`))) console.log(`${name} is not filmed yet, black instead`);
const PAGE = `<!doctype html><meta charset="utf-8"><style>
${['devanagari', 'latin'].map((s) => `@font-face{font-family:Big;font-weight:700;src:url(/data/models/signs/fonts/khand7-${s}.woff2);${s === 'latin' ? 'unicode-range:U+0-24F,U+2000-206F' : 'unicode-range:U+900-97F,U+200C-200D'}}`).join('\n')}
</style><script type="module">
import { film } from '/tools/teaser/picture.js';
const q = new URLSearchParams(location.search);
try { await film(JSON.parse(q.get('want')), q.get('part')); } catch (e) { await fetch('/error', { method: 'POST', body: e.stack }); }
</script>`;
const parts = Array.from({ length: PARTS }, (_, i) => {
    const from = Math.round((FRAMES * i) / PARTS),
      to = Math.round((FRAMES * (i + 1)) / PARTS);
    return {
      want: WANT ?? Array.from({ length: to - from }, (_, k) => from + k),
      file: path.join(OUT, `part${i}.mp4`),
      n: 0,
    };
  }),
  t0 = Date.now();
if (look)
  for (const f of fs.readdirSync(path.join(OUT, 'look')))
    if (/^cut\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(OUT, 'look', f));
if (!look)
  for (const p of parts) {
    p.ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13', '-g', String(fps), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '3', p.file], { stdio: ['pipe', 'inherit', 'inherit'] }); // prettier-ignore
    p.done = new Promise((r) => p.ff.once('close', r));
  }
await new Promise((ready) => {
  const homes = [],
    browsers = [],
    end = (why) => {
      if (why) console.error(why);
      server.close();
      server.closeAllConnections();
      for (const [i, b] of browsers.entries()) {
        b.once('exit', () => fs.rmSync(homes[i], { recursive: true, force: true, maxRetries: 5 }));
        b.kill();
      }
      ready();
    },
    server = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (q.method === 'POST') {
        const got = [];
        q.on('data', (d) => got.push(d)).on('end', async () => {
          const b = Buffer.concat(got),
            [, kind, i] = u.split('/');
          if (kind === 'error') return end(b.toString());
          const p = parts[+i];
          if (look) fs.writeFileSync(path.join(OUT, 'look', `cut${String(p.n + 1).padStart(3, '0')}.jpg`), b);
          else if (!p.ff.stdin.write(b)) await new Promise((s) => p.ff.stdin.once('drain', s));
          r.end();
          if (++p.n === p.want.length) {
            p.ff?.stdin.end();
            await p.done;
            p.over = true;
            if (parts.every((v) => v.over)) end();
          }
        });
        return;
      }
      if (u === '/') return r.setHeader('content-type', 'text/html').end(PAGE);
      const f = path.join(ROOT, u);
      if (!f.startsWith(ROOT) || !fs.existsSync(f)) return r.writeHead(404).end();
      r.setHeader(
        'content-type',
        { '.js': 'text/javascript', '.mjs': 'text/javascript', '.jpg': 'image/jpeg', '.json': 'application/json' }[
          path.extname(f)
        ] ?? 'application/octet-stream',
      ).end(fs.readFileSync(f));
    });
  server.listen(0, '127.0.0.1', () =>
    parts.forEach((p, i) => {
      homes.push(fs.mkdtempSync(path.join(OUT, 'cut-')));
      const want = look ? p.want : [p.want[0], p.want.at(-1)];
      browsers.push(browse(`http://127.0.0.1:${server.address().port}/?part=${i}&want=${encodeURIComponent(JSON.stringify({ look, want, plan: `/${PLAN}`, size: look || process.env.FAST ? 1 : dpr, wide: WIDE }))}`, ['--headless=new', '--no-first-run', '--mute-audio', `--user-data-dir=${homes[i]}`])); // prettier-ignore
    }),
  );
});
if (look) {
  const n = parts[0].want.length,
    wide = Math.min(12, n);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(OUT, 'look/cut%03d.jpg'), '-vf', `tile=${wide}x${Math.ceil(n / wide)}`, '-frames:v', '1', '-update', '1', path.join(OUT, 'look/cut.jpg')]); // prettier-ignore
} else {
  const list = path.join(OUT, 'parts.txt');
  fs.writeFileSync(list, parts.map((p) => `file '${p.file}'`).join('\n'));
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    list,
    '-c',
    'copy',
    path.join(OUT, 'master.mp4'),
  ]);
  for (const p of parts) fs.unlinkSync(p.file);
  fs.unlinkSync(list);
  finish();
}
console.log(`${parts.reduce((s, p) => s + p.n, 0)} pictures in ${Math.round((Date.now() - t0) / 1000)} s`);
