// Whether an update of the web copy loses nothing, in a Chrome without a window: two versions of the built game, one after the other at the same address, as on the website.
// Starts the first with a store of 22 December 2026, chooses and discovers something, lets the download of the second break in the middle, takes the network away, and lets the second take over in the end.
// npm run build && node tools/takeover.mjs      under a minute on a cool laptop. The second version is made from the first: nothing is built twice
// npm run build && node tools/takeover.mjs --from=<folder>      the first version is another finished build, such as one from before the game moved to /play
// npm run build && node tools/takeover.mjs --break=lost|stuck|early      the second is broken on purpose, and this has to find it: it forgets the store, it is never noticed, or it throws the first away too early
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright-core';
const DIST = path.join(import.meta.dirname, '../dist'),
  LIMIT = 90e3, // ms for each step. A hot laptop has a fifth of its speed
  spoilt = /^--break=(\w+)$/.exec(process.argv[2] ?? '')?.[1],
  FROM = path.resolve(/^--from=(.+)$/.exec(process.argv[2] ?? '')?.[1] ?? DIST),
  MOVES = !fs.existsSync(path.join(FROM, 'play.html')), // its game is still at the root
  BREAK = {
    lost: (d) => change(d, 'play.html', (s) => s.replace('<head>', '<head><script>localStorage.clear()</script>')),
    stuck: (d) => fs.copyFileSync(path.join(DIST, 'sw.js'), path.join(d, 'sw.js')),
    early: (d) => change(d, 'sw.js', (s) => `self.addEventListener('install', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.map((k) => caches.delete(k))))));\n${s}`), // prettier-ignore
  },
  TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' }, // prettier-ignore
  OLD = { area: 'kothrud', place: 'p3', car: 'concept', paints: { concept: 1, retro: 3 }, traffic: 'quiet' }, // a car and a place that are gone
  t0 = Date.now(),
  must = (ok, what) => {
    if (!ok) throw Error(what);
  };
if (process.argv[2] && !BREAK[spoilt] && FROM === DIST) {
  console.error(`Use --from=<folder>, or --break= with one of: ${Object.keys(BREAK).join(', ')}`);
  process.exit(1);
}
if (!fs.existsSync(path.join(DIST, 'precache.json'))) {
  console.error('There is no finished build. Run: npm run build');
  process.exit(1);
}
function change(dir, name, f) {
  const file = path.join(dir, name),
    was = fs.readFileSync(file, 'utf8'),
    now = f(was);
  must(now !== was, `${name} could not be changed`);
  fs.writeFileSync(file, now);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pune-takeover-')),
  second = path.join(tmp, 'second'),
  song = `music/${fs.readdirSync(path.join(DIST, 'music')).filter((f) => f.endsWith('.mp3')).sort()[0]}`; // prettier-ignore
// The address: which version it has, whether it answers at all, and which file breaks off half way
const web = { root: FROM, down: false, cut: '', cuts: 0 },
  server = http.createServer((q, r) => {
    const asked = decodeURIComponent(new URL(q.url, 'http://x').pathname.slice(1)) || 'index.html',
      name = asked === 'play' ? 'play.html' : asked,
      file = path.join(web.root, name);
    if (web.down) return q.socket.destroy();
    if (!file.startsWith(web.root) || !fs.statSync(file, { throwIfNoEntry: false })?.isFile())
      return r.writeHead(404).end();
    const body = fs.readFileSync(file);
    r.writeHead(200, {
      'content-type': TYPE[path.extname(name)] ?? 'application/octet-stream',
      'content-length': body.length,
      'cache-control': 'no-cache',
    });
    if (name !== web.cut) return r.end(body);
    web.cuts++;
    r.write(body.subarray(0, body.length >> 1), () => r.destroy());
  });
let chrome, page, at;
const faults = [],
  until = (f, what, arg) =>
    page.waitForFunction(f, arg, { timeout: LIMIT, polling: 200 }).catch((e) => {
      throw Error(/Timeout/.test(e.message) ? `${what}: not after ${LIMIT / 1e3} s` : `${what}: ${e.message}`);
    }),
  stored = (kind) => until((k) => window.G.menus.screens.settings.off?.kind === k, `the state "${kind}"`, kind),
  // Closes the game and opens it anew, as a player does
  open = async () => {
    const old = page;
    page = await chrome.newPage();
    page.on('pageerror', (e) => faults.push(e.message));
    await old?.close();
    await page.goto(at).catch((e) => {
      throw Error(`the game does not open: ${e.message.split('\n')[0]}`);
    });
    await until(() => window.G?.ready || document.querySelector('.halt'), 'the start');
    const halt = await page.evaluate(() => document.querySelector('.halt small')?.textContent);
    must(!halt, `the game does not start: ${halt}`);
  },
  // Which version runs, and everything the player has
  look = () =>
    page.evaluate(() => {
      const c = window.G.choices;
      return {
        runs: document.querySelector('meta[name=copy]')?.content ?? 'first',
        has: JSON.stringify([c.car, c.paints, c.setups, c.traffic, c.volume, c.found]),
      };
    }),
  same = async (runs, has, when) => {
    const now = await look();
    must(now.runs === runs, `${when} the ${now.runs} version runs, not the ${runs}`);
    must(now.has === has, `${when} the player has ${now.has}, not ${has}`);
    say(`${when} the ${runs} version runs, nothing is lost`);
  },
  say = (t) => console.log(`${((Date.now() - t0) / 1e3).toFixed(1).padStart(6)} s  ${t}`);

try {
  fs.cpSync(DIST, second, { recursive: true, mode: fs.constants.COPYFILE_FICLONE });
  change(second, 'play.html', (s) => s.replace('</head>', '<meta name="copy" content="second"></head>'));
  fs.appendFileSync(path.join(second, song), '\0');
  if (spoilt === 'lost') BREAK.lost(second);
  execFileSync(process.execPath, [path.join(import.meta.dirname, 'precache.mjs'), second]);
  if (spoilt && spoilt !== 'lost') BREAK[spoilt](second);

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const home = `http://localhost:${server.address().port}/`;
  at = `${home}${MOVES ? '' : 'play'}?hold=1`;
  chrome = await chromium.launchPersistentContext(path.join(tmp, 'chrome'), {
    channel: 'chrome',
    viewport: { width: 640, height: 300 },
    args: ['--enable-unsafe-webgpu', '--use-angle=metal', '--ignore-gpu-blocklist', '--mute-audio'],
  });
  page = await chrome.newPage();
  await page.goto(`${home}precache.json`);
  await page.evaluate((o) => localStorage.setItem('garage', JSON.stringify(o)), OLD);

  await open();
  const { has } = await page.evaluate(() => {
    const { choices: c, sights } = window.G,
      was = [c.car, c.paints.retro, c.traffic].join();
    if (was !== 'maval,3,quiet') throw Error(`the old store is read as ${was}`);
    c.set({ car: 'retro', paints: { ...c.paints, retro: 4 }, volume: 0.3 });
    c.tune('balance', 2);
    sights.find(sights.all[0]);
    return { has: JSON.stringify([c.car, c.paints, c.setups, c.traffic, c.volume, c.found]) };
  });
  await stored('ready');
  must(/"retro",.*"balance":2.*,0\.3,\["/.test(has), `the first version did not take the choices: ${has}`);
  say('the first version starts with an old store, and is on the device');

  Object.assign(web, { root: second, cut: song });
  await open();
  await until(async () => {
    const r = await navigator.serviceWorker.getRegistration();
    return !r.installing && window.G.menus.screens.settings.off?.kind === 'ready';
  }, 'the first version at rest');
  for (const end = Date.now() + LIMIT / 3; !web.cuts; await new Promise((r) => setTimeout(r, 200)))
    must(Date.now() < end, 'nobody asked for the second version');
  // both tries for the file, and then the download is given up
  await until(async () => !(await navigator.serviceWorker.getRegistration()).installing, 'the end of the download');
  await same('first', has, `after ${song} broke off half way`);

  web.down = true;
  await open();
  must(await page.evaluate(() => fetch('/not-stored').then(() => false, () => true)), 'the network is not gone'); // prettier-ignore
  await same('first', has, 'without a network');

  Object.assign(web, { down: false, cut: '' });
  await open();
  await stored('update');
  await same('first', has, 'while the second is stored');
  const more = await page.evaluate(() => {
    const { choices: c, sights } = window.G;
    sights.find(sights.all[1]);
    return JSON.stringify([c.car, c.paints, c.setups, c.traffic, c.volume, c.found]);
  });
  must(more !== has, 'nothing new was found');

  await open();
  await same('second', more, 'opened once more');
  must(new URL(page.url()).pathname === '/play', `the game is at ${page.url()}`);
  await page.goto(home);
  must(!(await page.evaluate(() => document.getElementById('view'))), 'the stored game answers for the website');
  web.down = true;
  await page.goto(home);
  must(new URL(page.url()).pathname === '/play', 'without a network the root does not lead to the game');
  say('the website is at the root, and without a network the root leads to the game');
  must(!faults.length, [...new Set(faults)].slice(0, 3).join(' | '));
  console.log(`ok after ${Math.round((Date.now() - t0) / 1e3)} s`);
} catch (e) {
  console.log(`FAIL after ${Math.round((Date.now() - t0) / 1e3)} s: ${[...new Set([e.message.split('\n')[0], ...faults])].slice(0, 4).join(' | ')}`); // prettier-ignore
  process.exitCode = 1;
} finally {
  await chrome?.close().catch(() => {});
  server.closeAllConnections();
  server.close();
  fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 });
}
