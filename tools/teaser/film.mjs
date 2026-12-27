// Films the shots of the teaser in the running game, picture by picture on Ultra, however long each one takes.
// node tools/teaser/film.mjs [shot,shot...] [look]      look: eight pictures of each shot on one sheet, quickly
// Writes data/teaser/<shot>/0001.jpg ..., and <shot>.json with what the car did, for the sound. A shot that is there is kept: name it to film it again.
import { spawn } from 'node:child_process';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright-core';
const ROOT = path.join(import.meta.dirname, '../..'),
  OUT = path.join(ROOT, 'data/teaser'),
  PORT = 5299,
  words = process.argv.slice(2),
  look = words.includes('look'),
  names = (words.find((w) => w !== 'look') ?? '').split(',').filter(Boolean),
  up = (url) =>
    fetch(url).then(
      () => true,
      () => false,
    ),
  sleep = (ms) => new Promise((r) => setTimeout(r, ms));
fs.mkdirSync(OUT, { recursive: true });
if (!(await up(`http://localhost:${PORT}`))) {
  spawn('npx', ['vite', '--port', String(PORT), '--strictPort'], {
    cwd: ROOT,
    stdio: 'ignore',
    detached: true,
  }).unref();
  while (!(await up(`http://localhost:${PORT}`))) await sleep(300);
}
if (!(await up('http://localhost:9333/json/version'))) {
  const chrome = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
  spawn(chrome, ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${path.join(OUT, 'chrome')}`, '--no-first-run', '--mute-audio', '--force_high_performance_gpu', 'about:blank'], { stdio: 'ignore', detached: true }).unref(); // prettier-ignore
  while (!(await up('http://localhost:9333/json/version'))) await sleep(300);
}
let folder = '';
const box = http
  .createServer((q, r) => {
    const parts = [];
    q.on('data', (d) => parts.push(d)).on('end', () => {
      if (q.method === 'POST') fs.writeFileSync(path.join(folder, `${q.url.slice(1)}.jpg`), Buffer.concat(parts));
      r.writeHead(200, { 'access-control-allow-origin': '*' }).end();
    });
  })
  .listen(5298, '127.0.0.1');
const browser = await chromium.connectOverCDP('http://localhost:9333'),
  page = browser.contexts()[0].pages()[0] ?? (await browser.contexts()[0].newPage());
page.setDefaultTimeout(0);
page.on('console', (m) => m.type() === 'error' && console.log('!', m.text().slice(0, 300)));
page.on('pageerror', (e) => console.log('!!', String(e.stack).slice(0, 500)));
await page.setViewportSize({ width: 1080, height: 1920 });
if (!(await page.evaluate(() => !!window.G?.ready && location.search.includes('ultra')).catch(() => false))) {
  await page.goto(`http://localhost:${PORT}/?hold=1&touch=0&gfx=ultra&area=deccan`);
  await page.waitForFunction(() => window.G?.ready);
}
const begin = async () => {
    await page.waitForFunction(() => window.G?.ready);
    return page.evaluate(async () => {
      const v = `?${Date.now()}`,
        { rig } = await import(`/tools/teaser/rig.js${v}`);
      window.R = await rig(window.G);
      window.SHOTS = (await import(`/tools/teaser/shots.js${v}`)).SHOTS;
      return Object.entries(window.SHOTS).map(([k, s]) => [k, s.secs]);
    });
  },
  list = await begin();
for (const [name, secs] of list) {
  folder = path.join(OUT, look ? 'look' : name);
  if (names.length ? !names.includes(name) : !look && fs.existsSync(path.join(OUT, `${name}.json`))) continue;
  // the page loads again when one of its files is saved meanwhile
  if (!(await page.evaluate(() => !!window.R && !!window.G?.ready).catch(() => false))) await begin();
  if (!look) fs.rmSync(folder, { recursive: true, force: true });
  fs.mkdirSync(folder, { recursive: true });
  const T = Date.now(),
    all = await page
      .evaluate(
        async ([name, look]) => {
          const shot = window.SHOTS[name],
            n = Math.round(shot.secs * 30),
            send = (f, b) =>
              fetch(`http://127.0.0.1:5298/${look ? name + '-' : ''}${String(f + 1).padStart(4, '0')}`, {
                method: 'POST',
                body: b,
                mode: 'no-cors',
              });
          return window.R.film(
            shot,
            look
              ? { every: Math.max(1, Math.floor(n / 8)), sub: 1, send }
              : { sub: shot.sub ?? (shot.drive ? 8 : 4), send },
          );
        },
        [name, look],
      )
      .catch((e) => console.log(name, String(e).slice(0, 700)));
  if (!all) continue;
  const { log } = all;
  const v = log.map((l) => l.v * 3.6);
  console.log(
    name,
    `${secs.toFixed(2)} s in ${((Date.now() - T) / 1000).toFixed(0)} s, ${v[0].toFixed(0)}-${Math.max(...v).toFixed(0)} km/h, slides ${Math.max(...log.map((l) => l.skid[1]))}, way ${log
      .filter((_, i) => i % 15 === 0)
      .map((l) => `${l.x.toFixed(0)},${l.z.toFixed(0)}`)
      .join(' ')}, hits ${log.filter((l) => l.hit > 1).length}, broke ${log.flatMap((l) => l.broke).join(' ')}`,
  );
  if (look) {
    const l = fs.readdirSync(folder).filter((f) => f.startsWith(name + '-') && /\d{4}\.jpg$/.test(f)).sort().slice(0, 8).map((f) => path.join(folder, f)); // prettier-ignore
    execFileSync('ffmpeg', ['-y', '-v', 'error', ...l.flatMap((f) => ['-i', f]), '-filter_complex', `${l.map((_, i) => `[${i}]scale=270:-1[a${i}]`).join(';')};${l.map((_, i) => `[a${i}]`).join('')}hstack=inputs=${l.length}`, '-update', '1', path.join(folder, `${name}.jpg`)]); // prettier-ignore
    for (const f of l) fs.rmSync(f);
  } else fs.writeFileSync(path.join(OUT, `${name}.json`), JSON.stringify(all));
}
box.close();
process.exit(0);
