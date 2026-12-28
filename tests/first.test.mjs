// The first screen and the way to it from the web: the film and its words, a link opened inside another app, and what a visit may cost. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { SCENES, LENGTH, words } from '../src/game/reel.js';
import { SHOTS } from '../tools/teaser/shots.js';
import { inside, chrome } from '../src/inside.js';
import { roll } from '../src/roll.js';
import vite from '../vite.config.js';

globalThis.addEventListener ??= () => {}; // src/offline.js listens from the moment it is loaded
const { costly } = await import('../src/offline.js');

test('every scene of the film is a shot that can be filmed, and has words in both languages or the Marathi on its wall', () => {
  assert.ok(SCENES[0][3], 'the film begins with words');
  for (const [shot, secs, mr, en] of SCENES) {
    assert.ok(SHOTS[shot], shot);
    assert.ok(secs >= 0.8 && secs <= 6, shot);
    if (en === undefined) continue; // the words of the scene before stay
    assert.ok(en.length < 60, en);
    if (mr) assert.match(mr, /[\u0900-\u097f]/);
    else assert.ok(['kutra', 'naka', 'patya'].includes(shot), `${shot} shows no notice, so it needs words in Marathi`);
  }
});
test('the words change with the scene, and begin again with the film', () => {
  assert.equal(words(0)[1], SCENES[0][3]);
  assert.equal(words(SCENES[0][1] + 0.05)[1], SCENES[1][3]);
  assert.equal(words(LENGTH - 0.05)[1], SCENES.at(-1)[3]);
  assert.deepEqual(words(LENGTH + 0.1).slice(0, 2), words(0.1).slice(0, 2));
  for (let t = 0.05; t < LENGTH; t += 0.1) {
    const [, en, secs] = words(t);
    assert.ok(secs > 0 && t + secs < LENGTH + 1e-6);
    assert.equal(words(t + secs - 0.01)[1], en, 'they hold as long as they say');
    if (t + secs < LENGTH - 0.01) assert.notEqual(words(t + secs + 0.01)[1], en, 'and no longer');
  }
  const shops = SCENES.findIndex(([s]) => s === 'starpaisa'),
    at = SCENES.slice(0, shops).reduce((s, q) => s + q[1], 0);
  assert.equal(words(at + 0.1)[1], 'Real streets. Fake shops.');
});
test('the film is there in both shapes, begins before it has arrived, and is light beside the city', () => {
  for (const f of ['wide', 'tall']) {
    const b = fs.readFileSync(`public/intro/${f}.mp4`);
    assert.ok(b.length > 1e6 && b.length < 5.5e6, `${f}: ${b.length} bytes`);
    assert.ok(
      b.indexOf('moov') < b.indexOf('mdat'),
      `${f}: its table stands at the end, so it would have to arrive whole`,
    );
  }
});

const page = ({ upright = false, save = false, calm = false } = {}) => {
  const on = {},
    film = {
      on: {},
      played: 0,
      currentTime: 0,
      play: () => (film.played++, Promise.resolve()),
      pause() {},
      load() {},
      remove: () => (film.gone = true),
      removeAttribute: (n) => delete film[n],
      hasAttribute: (n) => n in film,
      addEventListener: (n, f) => (film.on[n] = f),
    },
    names = new Set(),
    boot = { classList: { add: (n) => names.add(n), remove: (n) => names.delete(n) } },
    shape = { matches: upright, addEventListener: (n, f) => (on[n] = f), removeEventListener: (n) => delete on[n] };
  const asked = [];
  roll({
    fetch: async (f) => (asked.push(f), { ok: true, blob: async () => 'the film' }),
    URL: { createObjectURL: () => 'blob:1', revokeObjectURL() {} },
    document: { getElementById: (id) => (id === 'reel' ? film : boot) },
    navigator: { connection: { saveData: save } },
    matchMedia: (q) => (q.includes('portrait') ? shape : { matches: calm }),
  });
  return { film, names, shape, on, asked };
};
test('the film starts by itself in the shape of the screen, and goes on at the same scene when the phone is turned', () => {
  const p = page({ upright: true });
  assert.equal(p.film.src, '/intro/tall.mp4');
  assert.ok(p.film.muted && p.film.played === 1);
  assert.equal(p.names.has('rolling'), false, 'the painted title stays until there is a picture');
  p.film.on.playing();
  assert.ok(p.names.has('rolling'));
  p.film.currentTime = 12;
  p.shape.matches = false;
  p.on.change();
  p.film.currentTime = 0; // what a new file does
  p.film.on.loadedmetadata();
  assert.deepEqual([p.film.src, p.film.currentTime], ['/intro/wide.mp4', 12]);
  p.film.stop();
  assert.deepEqual([p.film.src, p.film.gone, p.names.has('rolling'), p.on.change], [undefined, true, false, undefined]);
});
test('a browser that wants the film in parts, from a host that has none, gets it whole and once', async () => {
  const p = page();
  await p.film.on.error();
  assert.deepEqual([p.film.src, p.asked, p.film.played], ['blob:1', ['/intro/wide.mp4'], 2]);
  await p.film.on.error(); // it cannot play that either, so the painted title stays
  assert.equal(p.asked.length, 1);
});
test('no film for a player who saves data or wants a calm screen', () => {
  for (const o of [{ save: true }, { calm: true }])
    assert.deepEqual([page(o).film.gone, page(o).film.src], [true, undefined]);
});
test('the film stands in the page itself, and what starts it needs nothing from outside', () => {
  const html = vite.plugins
    .find((p) => p.name === 'start')
    .transformIndexHtml.handler(fs.readFileSync('index.html', 'utf8'));
  assert.match(html, /<section id="boot"><video id="reel" muted loop playsinline/);
  assert.doesNotThrow(() => new Function(`return (${roll})`)()({ document: { getElementById: () => null }, navigator: {}, matchMedia: () => ({}) })); // prettier-ignore
});

test('a link opened inside another app is noticed, a real browser never', () => {
  const like = (s) =>
      `Mozilla/5.0 (${s}) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/159.0.0.0 Mobile Safari/537.36`,
    droid = like('Linux; Android 16; SM-S942B Build/BP2A; wv'),
    phone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)';
  assert.deepEqual(inside(`${droid} Instagram 410.0.0.0`), { app: 'Instagram', phone: 'android' });
  assert.deepEqual(inside(`${phone} Mobile/23C55 Instagram 410.0`), { app: 'Instagram', phone: 'iphone' });
  assert.deepEqual(inside(droid), { app: 'this app', phone: 'android' });
  for (const real of [
    like('Linux; Android 10; K'),
    `${phone} Version/26.2 Mobile/15E148 Safari/604.1`,
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/159.0.0.0 Safari/537.36',
    '',
  ])
    assert.equal(inside(real), null, real);
  assert.equal(
    chrome('https://pune.example/?at=1,2'),
    'intent://pune.example/?at=1,2#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=https%3A%2F%2Fpune.example%2F%3Fat%3D1%2C2;end',
  );
});
test('the whole city is not fetched over mobile data unasked, and always over a cable', () => {
  assert.equal(costly({ type: 'cellular' }, 'pune.example'), true);
  assert.equal(costly({ type: 'wifi', saveData: true }, 'pune.example'), true);
  assert.equal(costly({ type: 'wifi', saveData: false }, 'pune.example'), false);
  assert.equal(costly(undefined, 'pune.example'), false); // an iPhone does not say
  assert.equal(costly({ type: 'cellular' }, 'localhost'), false);
});
test('the web host is told to pack what it does not know, and its own file is not stored on the device', () => {
  const rules = fs.readFileSync('public/_headers', 'utf8');
  for (const kind of ['bin', 'glb', 'hdr'])
    assert.match(rules, new RegExp(`/\\*\\.${kind}\\n  Content-Type: application/wasm`));
  assert.match(fs.readFileSync('tools/precache.mjs', 'utf8'), /SKIP = new Set\(\[[^\]]*'_headers'/);
});
