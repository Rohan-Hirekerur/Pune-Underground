// Makes the pictures and films of the website, public/site/: stills and the teaser out of what tools/teaser/ has filmed (data/teaser/, not in git), and shop boards
// cut out of the sheet that hangs in the game. Run it again when a shot, a board or the list below changes.
//   node tools/site/pictures.mjs           pictures, some seconds (needs Chrome)
//   node tools/site/pictures.mjs films     the teaser too, about a minute (needs ffmpeg)
//   node tools/site/pictures.mjs sights    only the films of the famous places and their pictures (sights.mjs, needs ffmpeg)
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
import { BOARDS } from './boards.mjs';
import { SIGHTS } from './sights.mjs';
const ROOT = path.join(import.meta.dirname, '../..'),
  OUT = path.join(ROOT, 'public/site'),
  // name -> [shot, picture of it, 'tall' for the upright version]
  STILLS = {
    hero: ['putla', 30],
    'hero-tall': ['putla', 30, 'tall'],
    teaser: ['hero', 150],
    jam: ['jam', 40],
    donut: ['donut', 30],
    tanpura: ['tanpura', 34],
    cockpit: ['cockpit', 24],
    rain: ['rain', 20],
    flash: ['charge', 20],
    asleep: ['patya', 60],
  },
  SHEET = { file: 'public/tex/signs.webp', columns: 5, rows: 42 };
const films = process.argv[2] === 'films',
  still = ([shot, n, shape]) => {
    const dir = path.join('data/teaser', shape === 'tall' ? '' : 'wide', shot),
      all = fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.jpg')).sort(); // prettier-ignore
    return path.join(dir, all[Math.min(n, all.length - 1)]);
  };
if (import.meta.main) {
  fs.mkdirSync(path.join(OUT, 'boards'), { recursive: true });
  const server = http
    .createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(q.url));
      if (q.url === '/') return r.setHeader('content-type', 'text/html').end('<!doctype html>');
      fs.createReadStream(f)
        .on('error', () => r.writeHead(404).end())
        .pipe(r);
    })
    .listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  const browser = await chromium.launch({ channel: 'chrome' }),
    page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  // from: the picture, cut: [x, y, w, h] of it from 0 to 1, w: how wide it gets. wet: as the road mirrors it, upside down, long and soft
  const draw = async (name, from, w, { cut = [0, 0, 1, 1], quality = 0.8, wet = false } = {}) => {
    const url = await page.evaluate(
      async ({ from, w, cut, quality, wet }) => {
        window.last =
          window.last?.from === from ? window.last : { from, img: Object.assign(new Image(), { src: from }) };
        const { img } = window.last;
        await img.decode();
        const [x, y, a, b] = [cut[0] * img.naturalWidth, cut[1] * img.naturalHeight, cut[2] * img.naturalWidth, cut[3] * img.naturalHeight], // prettier-ignore
          h = Math.round((w * b) / a),
          c = new OffscreenCanvas(w, wet ? h * 2 : h),
          g = c.getContext('2d');
        g.imageSmoothingQuality = 'high';
        if (wet) {
          g.filter = `blur(${w / 70}px) saturate(1.5)`;
          g.translate(0, h * 2);
          g.scale(1, -1);
          g.drawImage(img, x, y, a, b, 0, 0, w, h * 2);
        } else g.drawImage(img, x, y, a, b, 0, 0, w, h);
        const bytes = new Uint8Array(await (await c.convertToBlob({ type: 'image/webp', quality })).arrayBuffer());
        let s = '';
        for (const v of bytes) s += String.fromCharCode(v);
        return btoa(s);
      },
      { from: `/${from}`, w, cut, quality, wet },
    );
    const b = Buffer.from(url, 'base64');
    fs.writeFileSync(path.join(OUT, `${name}.webp`), b);
    return b.length;
  };
  let bytes = 0;
  // Famous places: 16:9 for a wide screen, and for a phone an upright piece of it, 9:14
  if (process.argv[2] === 'sights') {
    fs.mkdirSync(path.join(OUT, 'sights'), { recursive: true });
    const w = (1080 * 9) / 14;
    for (const [id, shot, middle, end = 210] of SIGHTS) {
      const from = path.join('data/teaser/wide', shot),
        x = Math.round(Math.max(0, Math.min(1920 - w, middle * 1920 - w / 2)) / 2) * 2,
        first = path.join(from, '0001.jpg');
      if (!fs.existsSync(path.join(ROOT, from, '0210.jpg')))
        throw Error(`${shot} is not filmed yet: tools/site/sights.mjs says how`);
      await draw(`sights/${id}`, first, 1600);
      await draw(`sights/${id}-tall`, first, 694, { cut: [x / 1920, 0, w / 1920, 1] });
      for (const [name, crop, rate, n] of [
        [id, 'null', '3400k', 210],
        [`${id}-tall`, `crop=694:1080:${x}:0`, '1700k', end],
      ])
        // prettier-ignore
        await new Promise((yes, no) =>
          spawn('ffmpeg', ['-y', '-v', 'error', '-framerate', '30', '-i', path.join(ROOT, from, '%04d.jpg'), '-frames:v', String(n), '-vf', `${crop},format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-maxrate', rate, '-bufsize', '5M', '-threads', '4', '-movflags', '+faststart', path.join(OUT, 'sights', `${name}.mp4`)], { stdio: 'inherit' }) // prettier-ignore
            .on('close', (code) => (code ? no(Error(`ffmpeg stopped with ${code}`)) : yes())),
        );
    }
    for (const f of fs.readdirSync(path.join(OUT, 'sights'))) console.log(f, `${(fs.statSync(path.join(OUT, 'sights', f)).size / 1e6).toFixed(2)} MB`); // prettier-ignore
    await browser.close();
    server.close();
    process.exit();
  }
  for (const [name, s] of Object.entries(STILLS)) {
    const tall = s[2] === 'tall';
    bytes += await draw(name, still(s), tall ? 1080 : 1920);
    if (!tall) bytes += await draw(`${name}-small`, still(s), 960);
  }
  // the notice that says that nobody here is a map
  bytes += await draw('patya-map', 'public/tex/boards.webp', 384, { cut: [0, 1408 / 2048, 384 / 4096, 256 / 2048], quality: 0.9 }); // prettier-ignore
  // blocks of basalt, as in Pune's compound walls: the seventh of ten
  bytes += await draw('wall', 'public/tex/wall_look.jpg', 512, { cut: [0, 0.6, 1, 0.1], quality: 0.75 });
  const { file, columns, rows } = SHEET;
  for (const [name, row, column] of BOARDS) {
    const cut = [column / columns + 0.0006, row / rows + 0.0003, 1 / columns - 0.0012, 1 / rows - 0.0006];
    bytes += await draw(`boards/${name}`, file, 640, { cut, quality: 0.82 });
    bytes += await draw(`boards/${name}-wet`, file, 160, { cut, quality: 0.6, wet: true });
  }
  await browser.close();
  server.close();
  console.log(`${Object.keys(STILLS).length} stills and ${BOARDS.length} boards, ${(bytes / 1e6).toFixed(1)} MB`);
  if (films) {
    const make = (from, name, size, crf, rate) =>
      new Promise(
        (yes, no) =>
        // H.264, because every phone plays it. A host takes no file over 25 MB (Cloudflare)
        spawn('ffmpeg', ['-y', '-v', 'error', '-i', path.join(ROOT, 'data/teaser', from), '-vf', `scale=${size}:flags=lanczos,format=yuv420p`, '-c:v', 'libx264', '-preset', 'medium', '-crf', crf, '-maxrate', rate, '-bufsize', '5M', '-threads', '4', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)], { stdio: ['ignore', 'inherit', 'inherit'] }) // prettier-ignore
          .on('close', (code) => (code ? no(Error(`ffmpeg stopped with ${code}`)) : yes(`${name}.mp4 ${(fs.statSync(path.join(OUT, `${name}.mp4`)).size / 1e6).toFixed(1)} MB`))), // prettier-ignore
      );
    console.log(await make('wide/teaser-v3-wide-1080.mp4', 'teaser', '1920:1080', '24', '2600k'));
    console.log(await make('teaser-v3-1080.mp4', 'teaser-tall', '720:1280', '23', '1800k'));
  }
}
