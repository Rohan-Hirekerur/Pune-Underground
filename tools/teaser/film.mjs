// Films the shots of the teaser in the running game, picture by picture on Ultra, however long each one takes.
// node tools/teaser/film.mjs [shot,shot...] [look | log]      look: eight pictures of each shot on one sheet, quickly. log: only what the cars did, for the sound, and no pictures
//   Run it with log before filming: ACCIDENT names every shot in which vehicles stand in each other or in the lens, or the car hits something
//   WIDE=1 before it: in landscape, into data/teaser/wide/. The same word before sound.mjs, mix.mjs and cut.mjs
//   FAST=1 before it: fewer exposures for each picture, in less than half the time. Fast things leave double edges
//   DPR=1 before it: 1080p instead of 4K, in about a quarter of the time. Enough for the website (tools/site/pictures.mjs)
//   SEED=5 before it: with other traffic. The number of the best one goes into shots.js
//   PLAN=tools/teaser/edit2.mjs before it: the shots of the second teaser (shots2.js). The same word before sound.mjs and cut.mjs
//   A plan may set FPS, LINES and SHOTS_AT: how many pictures a second, how many lines, and where its shots lie.
// Unload the local model first (Glimmer): with it on the graphics card there is hardly any room, and filming takes twenty times as long.
// Writes data/teaser/<shot>/0001.jpg ..., and <shot>.json with what the car did, for the sound. A shot that is there is kept: name it to film it again.
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { find, launch } from '../programs.mjs';
import { settings, used } from './frames.mjs';
const ROOT = path.join(import.meta.dirname, '../..'),
  plan = await import(pathToFileURL(path.join(ROOT, process.env.PLAN ?? 'tools/teaser/edit.mjs')).href),
  // SCENES: the file with the shots of a plan, if it has its own
  { BEAT, CUTS, END, SCENES = 'tools/teaser/shots.js' } = plan,
  { fps, dpr, shots } = settings(plan),
  WIDE = !!process.env.WIDE,
  OUT = path.join(ROOT, shots, WIDE ? 'wide' : ''),
  PORT = 5299,
  words = process.argv.slice(2),
  look = words.includes('look'),
  dry = words.includes('log'),
  names = (words.find((w) => w !== 'look' && w !== 'log') ?? '').split(',').filter(Boolean),
  up = (url) =>
    fetch(url).then(
      () => true,
      () => false,
    ),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
if (!(await up(`http://localhost:${PORT}`))) {
  // without watching the files: a page that loads again because one of them was saved would lose its shot
  const serve = `import { createServer } from 'vite'; await (await createServer({ server: { port: ${PORT}, strictPort: true, hmr: false, watch: null } })).listen();`;
  spawn(process.execPath, ['--input-type=module', '-e', serve], { cwd: ROOT, stdio: 'ignore', detached: true }).unref();
  while (!(await up(`http://localhost:${PORT}`))) await sleep(300);
}
const borrowed = !!process.env.CHROME_AT; // a Chrome that runs already: a page of our own in it, never one of those that are open
if (!borrowed && !(await up('http://localhost:9333/json/version'))) {
  spawn(find('chrome'), ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${path.join(ROOT, 'data/teaser/chrome')}`, '--no-first-run', '--mute-audio', '--force_high_performance_gpu', 'about:blank'], { stdio: 'ignore', detached: true }).unref(); // prettier-ignore
  while (!(await up('http://localhost:9333/json/version'))) await sleep(300);
}
// Only the pictures that the cut shows, and a few before and after them. ALL=1 films whole shots, to try another cut
let folder = '';
const box = http
  .createServer((q, r) => {
    const parts = [];
    q.on('data', (d) => parts.push(d)).on('end', () => {
      if (q.method === 'POST') fs.writeFileSync(path.join(folder, `${q.url.slice(1)}.jpg`), Buffer.concat(parts));
      r.writeHead(200, { 'access-control-allow-origin': '*' }).end();
    });
  })
  .listen(0, '127.0.0.1'); // a port of its own, so that several can film different shots at the same time
await new Promise((r) => box.once('listening', r));
const browser = borrowed ? await launch() : await chromium.connectOverCDP('http://localhost:9333'),
  page = borrowed
    ? await browser.newPage()
    : (browser.contexts()[0].pages()[0] ?? (await browser.contexts()[0].newPage()));
page.setDefaultTimeout(0);
page.on('console', (m) => m.type() === 'error' && console.log('!', m.text().slice(0, 300)));
page.on('pageerror', (e) => console.log('!!', String(e.stack).slice(0, 500)));
await page.setViewportSize(WIDE ? { width: 1920, height: 1080 } : { width: 1080, height: 1920 });
// Ultra, and dpr=2: without it the game draws the city in 2160 x 3840 too, but gives away a picture of half that
const GAME = `?hold=1&touch=0&gfx=ultra&dpr=${process.env.DPR ?? dpr}&area=deccan&${WIDE ? 'wide' : 'tall'}`;
if (!(await page.evaluate((q) => !!window.G?.ready && location.search === q, GAME).catch(() => false))) {
  await page.goto(`http://localhost:${PORT}/play${GAME}`);
  await page.waitForFunction(() => window.G?.ready);
}
const begin = async () => {
    await page.waitForFunction(() => window.G?.ready);
    return page.evaluate(async (scenes) => {
      const v = `?${Date.now()}`,
        { rig } = await import(`/tools/teaser/rig.js${v}`);
      window.R = await rig(window.G);
      window.SHOTS = (await import(`/${scenes}${v}`)).SHOTS;
      return Object.entries(window.SHOTS).map(([k, s]) => [k, s.secs]);
    }, SCENES);
  },
  list = await begin();
console.log(
  await page.evaluate(async () => {
    const { LEVEL } = await import('/src/quality.js'),
      { width, height } = window.G.renderer.domElement;
    return `graphics ${LEVEL}, ${width} x ${height}`;
  }),
);
for (const [name, secs] of list) {
  folder = path.join(OUT, look ? 'look' : name);
  if (!names.length && !CUTS.some((c) => c[1] === name)) continue;
  if (names.length ? !names.includes(name) : !look && !dry && fs.existsSync(path.join(OUT, `${name}.json`))) continue;
  if (!(await page.evaluate(() => !!window.R && !!window.G?.ready).catch(() => false))) await begin();
  if (!look && !dry) fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  // pictures of an earlier take, kept with KEEP=1, would get between the new ones
  if (look) for (const f of fs.readdirSync(folder)) if (f.startsWith(name + '-')) fs.rmSync(path.join(folder, f));
  const T = Date.now(),
    all = await page
      .evaluate(
        async ([name, look, seed, only, fast, fps, port]) => {
          const shot = window.SHOTS[name],
            n = Math.round(shot.secs * fps),
            send = (f, b) =>
              fetch(`http://127.0.0.1:${port}/${look ? name + '-' : ''}${String(f + 1).padStart(4, '0')}`, {
                method: 'POST',
                body: b,
                mode: 'no-cors',
              });
          return window.R.film(
            shot,
            look
              ? { every: Math.max(1, Math.floor(n / 8)), sub: 1, seed, fps, send }
              : {
                  sub: fast ? (shot.sub > 4 || (shot.drive && !shot.sub) ? 5 : 2) : (shot.sub ?? (shot.drive ? 8 : 4)),
                  seed,
                  only,
                  fps,
                  send,
                },
          );
        },
        [
          name,
          look,
          process.env.SEED ? +process.env.SEED : undefined,
          dry
            ? []
            : process.env.ALL
              ? null
              : used(CUTS, name, Math.round(secs * fps), { beat: BEAT, end: END, fps, more: process.env.FAST ? 1 : 4 }),
          !!process.env.FAST,
          fps,
          box.address().port,
        ],
      )
      .catch((e) => console.log(name, String(e).slice(0, 700)));
  if (!all) continue;
  const { log } = all;
  const v = log.map((l) => l.v * 3.6);
  console.log(
    name,
    `${secs.toFixed(2)} s in ${((Date.now() - T) / 1000).toFixed(0)} s, ${v[0].toFixed(0)}-${Math.max(...v).toFixed(0)} km/h, slides ${Math.max(...log.map((l) => l.skid[1]))}, way ${log
      .filter((_, i) => i % (fps / 2) === 0)
      .map((l) => `${l.x.toFixed(0)},${l.z.toFixed(0)}`)
      .join(' ')}, hits ${log.filter((l) => l.hit > 1).length}, broke ${log.flatMap((l) => l.broke).join(' ')}`,
  );
  // Accidents that nobody wanted, only in the pictures that the cut shows: at which second of the shot, with what, how bad
  const seen = new Set(
      process.env.ALL ? log.keys() : used(CUTS, name, log.length, { beat: BEAT, end: END, fps, more: 0 }),
    ),
    bad = {};
  log.forEach((l, i) => {
    if (!seen.has(i)) return;
    const note = (what, how) => {
      const q = (bad[what] ??= { from: i / fps, to: 0, most: 0 });
      q.to = i / fps;
      q.most = Math.max(q.most, how);
    };
    for (const [a, b, deep] of l.touch ?? []) note(`${a} in ${b}`, deep);
    if (l.knock > 0.3) note('hits something', l.knock);
    const slower = i > 5 ? ((log[i - 6].v - l.v) * fps) / 6 : 0;
    if (slower > 14) note('stops like against a wall', slower);
  });
  for (const [what, q] of Object.entries(bad))
    console.log(
      `  ACCIDENT ${name}: ${what}, second ${q.from.toFixed(2)} to ${q.to.toFixed(2)}, up to ${q.most.toFixed(2)}`,
    );
  if (look) {
    const l = fs.readdirSync(folder).filter((f) => f.startsWith(name + '-') && /\d{4}\.jpg$/.test(f)).sort().slice(0, 8).map((f) => path.join(folder, f)); // prettier-ignore
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...l.flatMap((f) => ['-i', f]), '-filter_complex', `${l.map((_, i) => `[${i}]scale=270:-1[a${i}]`).join(';')};${l.map((_, i) => `[a${i}]`).join('')}hstack=inputs=${l.length}`, '-update', '1', path.join(folder, `${name}.jpg`)]); // prettier-ignore
    if (!process.env.KEEP) for (const f of l) fs.rmSync(f);
  } else fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(all));
}
box.close();
process.exit(0);
