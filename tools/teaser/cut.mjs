// Puts the teaser together: the shots in the order of edit.mjs, words, title, flashes on the beat, and the sound of mix.mjs.
//   node tools/teaser/cut.mjs                 the whole film in three sizes: data/teaser/teaser-2160.mp4, -1440 and -1080, or another name with NAME=... before it
//   node tools/teaser/cut.mjs sound           only puts the sound of now under the pictures of the last time
//   node tools/teaser/cut.mjs look [from to]  one picture for each beat (or half) between two beats, on one sheet: data/teaser/look/cut.jpg
//   node tools/teaser/cut.mjs resume          after a run that broke off, with the same PARTS: draws only what is missing
// CARD=1 before it: an NVIDIA graphics card writes the film, which leaves the processor to the drawing (then PARTS=8 is fine)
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
  // the film is drawn in two halves at the same time, or in PARTS=4 where the machine has room
  PARTS = look ? 1 : +(process.env.PARTS ?? 2),
  CARD = !!process.env.CARD,
  WANT = look
    ? Array.from({ length: Math.round((+z - +a) / step) }, (_, i) => Math.round((+a + (i + 0.6) * step) * BEAT * fps))
    : null;
// master.mp4 is as large as the game drew the shots, with every grain and no sound. From it come the ones to send: SIZES=2160,1440,1080 (the short side), all three if nothing is said
const MBIT = { 2160: 55, 1440: 28, 1080: 16 },
  // more pictures a second than 30: 1.5 times the bitrate for each
  MORE = fps > 30 ? 1.5 : 1,
  SIZES = (process.env.SIZES ?? '2160,1440,1080').split(',').map(Number).filter(Boolean),
  finish = () => {
    for (const w of SIZES) execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(OUT, 'master.mp4'), '-i', SOUND ? path.join(ROOT, SOUND) : path.join(OUT, 'teaser.wav'), '-map', '0:v', '-map', '1:a', '-vf', `scale=${WIDE ? `-2:${w}` : `${w}:-2`}:flags=lanczos`, ...(CARD ? ['-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr'] : ['-c:v', 'libx264', '-preset', 'medium', '-threads', '8']), '-b:v', `${MBIT[w] * MORE}M`, '-maxrate', `${MBIT[w] * 1.6 * MORE}M`, '-bufsize', `${MBIT[w] * 2 * MORE}M`, '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000', '-movflags', '+faststart', '-shortest', path.join(OUT, `${NAME}-${w}.mp4`)]); // prettier-ignore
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
// how many pictures a part of the last run holds
const count = (f) => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=nb_frames', '-of', 'default=nw=1:nk=1', f]); // prettier-ignore
const parts = Array.from({ length: PARTS }, (_, i) => {
    const from = Math.round((FRAMES * i) / PARTS),
      to = Math.round((FRAMES * (i + 1)) / PARTS);
    const file = path.join(OUT, `part${i}.mp4`),
      have = mode === 'resume' ? count(file) : 0;
    return {
      want: WANT ?? Array.from({ length: to - from - have }, (_, k) => from + have + k),
      files: have ? [file, path.join(OUT, `part${i}b.mp4`)].slice(0, from + have < to ? 2 : 1) : [file],
      n: 0,
      over: have === to - from,
    };
  }),
  t0 = Date.now();
if (look)
  for (const f of fs.readdirSync(path.join(OUT, 'look')))
    if (/^cut\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(OUT, 'look', f));
if (!look)
  for (const p of parts) {
    if (p.over) continue;
    p.ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', String(fps), '-i', '-', '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', ...(CARD ? ['-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', '14', '-b:v', '0'] : ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '13']), '-g', String(fps), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-threads', '3', p.files.at(-1)], { stdio: ['pipe', 'inherit', 'inherit'] }); // prettier-ignore
    p.done = new Promise((r) => p.ff.once('close', r));
  }
let broken = false,
  last = Date.now();
await new Promise((ready) => {
  const homes = [],
    browsers = [],
    end = (why) => {
      clearInterval(watch);
      if (why) {
        console.error(why, parts.map((p) => `${p.n} of ${p.want.length}`).join(', '));
        broken = true;
      }
      server.close();
      server.closeAllConnections();
      for (const [i, b] of browsers.entries()) {
        b.once('exit', () => fs.rmSync(homes[i], { recursive: true, force: true, maxRetries: 5 }));
        b.kill();
      }
      ready();
    },
    // a Chrome that was closed says nothing: without this the tool waits for ever
    watch = setInterval(() => {
      if (Date.now() - last > 60000) end('No picture for a minute. Does Chrome still run?');
    }, 5000),
    server = http.createServer((q, r) => {
      const u = decodeURIComponent(q.url.split('?')[0]);
      if (q.method === 'POST') {
        const got = [];
        q.on('data', (d) => got.push(d)).on('end', async () => {
          const b = Buffer.concat(got),
            [, kind, i, nth] = u.split('/');
          if (kind === 'error') return end(b.toString());
          const p = parts[+i];
          // sent again because the answer got lost: it is here already
          if (+nth < p.n) return r.end();
          p.n++;
          last = Date.now();
          if (look) fs.writeFileSync(path.join(OUT, 'look', `cut${String(p.n).padStart(3, '0')}.jpg`), b);
          else if (!p.ff.stdin.write(b)) await new Promise((s) => p.ff.stdin.once('drain', s));
          r.end();
          if (+nth === p.want.length - 1) {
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
  // Node hangs up after 5 s of silence, and a picture sent at that moment is lost
  server.keepAliveTimeout = 120000;
  server.listen(0, '127.0.0.1', () =>
    parts.forEach((p, i) => {
      if (p.over) return;
      homes.push(fs.mkdtempSync(path.join(OUT, 'cut-')));
      const want = look ? p.want : [p.want[0], p.want.at(-1)];
      browsers.push(browse(`http://127.0.0.1:${server.address().port}/?part=${i}&want=${encodeURIComponent(JSON.stringify({ look, want, plan: `/${PLAN}`, size: look || process.env.FAST ? 1 : dpr, wide: WIDE }))}`, ['--headless=new', '--no-first-run', '--mute-audio', `--user-data-dir=${homes[i]}`])); // prettier-ignore
    }),
  );
});
if (broken) {
  // what is drawn stays, for `resume`
  for (const p of parts) p.ff?.stdin.end();
  await Promise.all(parts.map((p) => p.done));
  process.exit(1);
}
if (look) {
  const n = parts[0].want.length,
    wide = Math.min(12, n);
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', path.join(OUT, 'look/cut%03d.jpg'), '-vf', `tile=${wide}x${Math.ceil(n / wide)}`, '-frames:v', '1', '-update', '1', path.join(OUT, 'look/cut.jpg')]); // prettier-ignore
} else {
  const list = path.join(OUT, 'parts.txt');
  fs.writeFileSync(list, parts.flatMap((p) => p.files.map((f) => `file '${f}'`)).join('\n'));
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
  for (const f of parts.flatMap((p) => p.files)) fs.unlinkSync(f);
  fs.unlinkSync(list);
  finish();
}
console.log(`${parts.reduce((s, p) => s + p.n, 0)} pictures in ${Math.round((Date.now() - t0) / 1000)} s`);
