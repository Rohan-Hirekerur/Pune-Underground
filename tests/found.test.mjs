// What search engines, previews and assistants read (tools/site.mjs, #104), and that a stored game does not answer for those files
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { APART, address, files, head, page, places, start, structured } from '../tools/site.mjs';
import { LINKS, VIDEOS } from '../src/site/links.js';
import { home, soon } from '../tools/site/home.mjs';
const SITE = 'https://example.invalid', // a name that can never exist
  read = (f) => fs.readFileSync(new URL(`../${f}`, import.meta.url));

test('without an address nothing that needs one is written', () => {
  const all = head('') + Object.values(files('')).join('');
  assert.doesNotMatch(all, /canonical|og:url|og:image|twitter:image|Sitemap:|"url"|"image"|example\.invalid/);
  assert.equal(files('')['sitemap.xml'], undefined);
  assert.match(head(''), /<title>[^<]+<\/title>.*max-image-preview:large.*og:title.*twitter:card/);
});
test('with an address all of it appears', () => {
  const h = head(SITE),
    f = files(SITE);
  for (const t of [
    `<link rel="canonical" href="${SITE}/">`,
    `og:url" content="${SITE}/"`,
    `og:image" content="${SITE}/share.jpg"`,
    `twitter:image" content="${SITE}/share.jpg"`,
  ])
    // prettier-ignore
    assert.ok(h.includes(t), t);
  assert.ok(start(SITE).includes(`<link rel="canonical" href="${SITE}/play">`));
  assert.ok(f['about.html'].includes(`<link rel="canonical" href="${SITE}/about">`));
  assert.match(f['robots.txt'], new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
  assert.ok(f['sitemap.xml'].includes(`<loc>${SITE}/</loc>`) && f['sitemap.xml'].includes(`<loc>${SITE}/about</loc>`));
  assert.equal(structured(SITE).url, `${SITE}/`);
  assert.equal(address(`${SITE}/`), SITE);
  assert.throws(() => address('http://example.invalid'));
  assert.throws(() => address(`${SITE}/game`));
});
test('the structured data reads back, and claims no ratings', () => {
  const json = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(head(SITE))[1],
    d = JSON.parse(json);
  assert.ok(d['@type'].includes('VideoGame') && d.isAccessibleForFree && d.offers.price === 0);
  assert.deepEqual(d.inLanguage, ['en', 'mr']);
  assert.doesNotMatch(json, /"(aggregate)?rating[^"]*":|"review/i);
});
test('page and llms.txt name every part of the city and every famous place', () => {
  const areas = places(),
    f = files('');
  const dirs = fs.readdirSync(new URL('../areas/', import.meta.url)).filter((d) => !d.includes('.'));
  assert.equal(areas.length, dirs.length);
  assert.ok(areas.flatMap((a) => a.sights).length >= 19);
  for (const a of areas)
    for (const name of [a.title, ...a.sights.map((s) => s.en)])
      for (const n of ['about.html', 'llms.txt']) assert.ok(f[n].includes(name), `${n}: ${name}`);
  for (const d of dirs) {
    const sheet = JSON.parse(read(`areas/${d}/sights.json`));
    for (const s of sheet.sights) assert.ok(f['about.html'].includes(s.mr), s.mr);
  }
  const sentence = 'Not affiliated with Electronic Arts.';
  assert.ok(f['about.html'].includes(sentence) && f['llms.txt'].includes(sentence));
});
test('the page is whole HTML with a Marathi half in every section, and needs no script', () => {
  const html = page(SITE),
    open = [],
    VOID = new Set(['meta', 'link', 'br', 'img', 'path', '!doctype']),
    bare = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<style>[\s\S]*?<\/style>/, '');
  for (const [, end, tag] of bare.matchAll(/<(\/?)([a-z0-9!]+)(?:\s(?:"[^"]*"|[^>"])*)?>/gi)) {
    if (VOID.has(tag.toLowerCase())) continue;
    if (end) assert.equal(open.pop(), tag, `</${tag}>`);
    else open.push(tag);
  }
  assert.deepEqual(open, []);
  assert.doesNotMatch(bare.replace(/<(?:"[^"]*"|[^>"])*>/g, ''), /[<>]/);
  assert.doesNotMatch(html, /<script/);
  const ids = [...html.matchAll(/<section id="(\w+)">/g)].map((m) => m[1]);
  assert.equal(ids.length, 7);
  const halves = [...html.matchAll(/<div lang="mr">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
  assert.equal(halves.length, ids.length + 1);
  for (const t of halves) assert.match(t, /[\u0900-\u097f]{3}/);
});
test('website and game have the place for the head, and no second title', () => {
  for (const f of ['index.html', 'play.html']) {
    const html = read(f).toString();
    assert.equal(html.split('<!--found-->').length, 2, f);
    assert.doesNotMatch(html, /<title>|name="description"/, f);
  }
});
test('the front page shows only pictures and films that are there, and leads nowhere that is empty', () => {
  for (const html of [home(false), home(true), soon(), files('')['404.html']]) {
    for (const [, u] of html.matchAll(/(?:src|srcset|poster|data-wide)="([^"]+)"/g))
      for (const one of u.split(','))
        assert.ok(fs.existsSync(new URL(`../public${one.trim().split(' ')[0]}`, import.meta.url)), one);
    assert.doesNotMatch(html, /href=""|href="undefined|>undefined</);
    const ids = new Set([...html.matchAll(/ id="([\w-]+)"/g)].map((m) => m[1]));
    for (const [, id] of html.matchAll(/href="#([\w-]+)"/g)) assert.ok(ids.has(id), `#${id}`);
  }
});
test('every famous place is a riddle on the front page', () => {
  const html = home(false),
    sights = JSON.parse(read('public/areas/index.json')).flatMap((a) => a.sights);
  assert.equal(html.match(/class="pin"/g).length, sights.length);
  for (const s of sights) assert.ok(html.includes(`data-id="${s.id}"`), s.id);
});
test('the famous places on film are there, for wide and upright screens, and small enough for the host', () => {
  const ids = [...home(false).matchAll(/class="reel[^"]*" data-id="([\w-]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 3);
  for (const id of ids)
    for (const f of [`${id}.mp4`, `${id}-tall.mp4`]) {
      const { size } = fs.statSync(new URL(`../public/site/sights/${f}`, import.meta.url));
      assert.ok(size > 2e5 && size < 6e6, `${f}: ${size} bytes`); // on a phone, all of them are fetched on the way through the page
    }
});
test('once they are on YouTube, the teaser and the songs lead there', () => {
  const was = { ...LINKS },
    songs = { ...VIDEOS };
  for (const k in VIDEOS) assert.match(VIDEOS[k], /^([\w-]{11})?$/, `${k}: only what stands behind v=`);
  try {
    for (const k in VIDEOS) VIDEOS[k] = '';
    assert.doesNotMatch(home(false), /youtube\.com\/watch/);
    assert.doesNotMatch(home(false) + home(true), /#songs|data-song|id="songs"/, 'no song without a video');
    for (const k in VIDEOS) {
      VIDEOS[k] = 'only-one';
      const page = home(false);
      assert.equal(page.match(/data-song="([^"]+)" aria-pressed="true"/)[1], k, 'the song with a video is chosen');
      assert.equal(page.match(/<article class="tv" id="tv-([^"]+)">/)[1], k, 'and on the screen');
      assert.match(page, /Music video soon, on YouTube/);
      VIDEOS[k] = '';
    }
    LINKS.teaser = 'https://youtu.be/abc';
    LINKS.youtube = 'https://www.youtube.com/@somebody';
    for (const k in VIDEOS) VIDEOS[k] = `id-${k}`;
    const html = home(false);
    assert.equal(html.match(/href="https:\/\/youtu\.be\/abc"/g).length, 3); // first screen, picture, button
    assert.doesNotMatch(html, /id="screen"|href="#teaser"/);
    for (const k in VIDEOS) assert.ok(html.includes(`href="https://www.youtube.com/watch?v=id-${k}"`) && html.includes(`data-song="${k}"`), k); // prettier-ignore
    assert.doesNotMatch(html, /soon, on YouTube/);
    assert.match(html, /The channel on YouTube/);
    assert.match(html, /href="#songs"/);
  } finally {
    Object.assign(LINKS, was);
    Object.assign(VIDEOS, songs);
  }
});
test('the logo stands in both pages, and the icons have the sizes that the manifest says', () => {
  assert.equal(read('play.html').toString().split('<!--logo-->').length, 2);
  assert.ok(home(false).match(/class="wordmark"/g).length >= 2);
  for (const { src, sizes } of JSON.parse(read('public/manifest.webmanifest')).icons) {
    const b = read(`public${src}`);
    assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, sizes, src);
  }
});
test('until the game is public, nothing on the website leads into it', () => {
  assert.match(home(false), /href="\/play"/);
  const f = files(SITE, places(), true),
    all = home(true) + soon() + Object.values(f).join('');
  assert.doesNotMatch(all, /\/play\b/);
  // the code is public, and the whole game can be downloaded beside it
  assert.doesNotMatch(all, /github\.com\/Rohan/i);
  assert.match(files(SITE, places(), false)['about.html'], /href="\/play"[\s\S]*Code on GitHub/);
  for (const n of ['about.html', 'llms.txt'])
    assert.match(f[n], /Coming soon[\s\S]*Can I play it already\? *(<\/h3>\s*<p>)?Not yet/);
  assert.equal(structured(SITE, places(), true).offers, undefined);
});
test('the picture for shared links is there, in the size the tags say, and light', () => {
  const b = read('public/share.jpg');
  assert.ok(b.length < 300 * 1024, `${b.length} bytes`);
  let i = 2;
  while (i < b.length && ![0xc0, 0xc1, 0xc2].includes(b[i + 1])) i += 2 + b.readUInt16BE(i + 2);
  assert.deepEqual([b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)], [1200, 630]);
});

// public/sw.js as a browser runs it once the game is stored, with a network that can be chosen
function worker(network) {
  const on = {},
    asked = [],
    scope = `${SITE}/`,
    stored = { files: [['play.html', 1, 'abc']] },
    self = { registration: { scope }, clients: { matchAll: async () => [] }, addEventListener: (t, f) => (on[t] = f) };
  const caches = {
    open: async (n) => ({ match: async () => (n === 'pune-lists' ? Response.json(stored) : new Response('THE GAME')) }),
  };
  vm.runInNewContext(read('public/sw.js').toString().replace("VERSION = 'dev'", "VERSION = 'x'"), {
    self, caches, URL, Response, Map, Set, crypto, clearTimeout,
    setTimeout: (f) => setTimeout(f, 20),
    fetch: (q) => (asked.push(q.url), network(q)),
  }); // prettier-ignore
  return async (path, mode = 'navigate', whole = false) => {
    let answer;
    on.fetch({ request: { url: SITE + path, method: 'GET', mode, headers: new Headers() }, respondWith: (p) => (answer = p) }); // prettier-ignore
    return whole ? answer : (await answer).text();
  };
}
const PAGES = ['/', '/about', '/about.html', '/about/', ...APART.map((n) => `/${n}`)];
test('a stored game leaves the pages about it to the network', async () => {
  const get = worker(async () => new Response('FROM THE WEB'));
  for (const p of PAGES) {
    assert.equal(await get(p), 'FROM THE WEB', p);
    assert.equal(await get(`${p}?from=chat`, 'cors'), 'FROM THE WEB', p);
  }
  for (const p of ['/', '/?igsh=abc', '/site/hero.webp', '/aboutus']) assert.equal(await get(p), 'FROM THE WEB', p);
  for (const p of ['/play', '/play/', '/play.html', '/play?at=1,2']) assert.equal(await get(p), 'THE GAME', p);
});
test('what opened the game at the root still does', async () => {
  const get = worker(async () => new Response('FROM THE WEB'));
  for (const o of ['?app', '?area=kothrud&at=1,2'])
    assert.equal((await get(`/${o}`, 'navigate', true)).headers.get('location'), `${SITE}/play${o}`);
});
test('with no network, or one that never answers, such a page says so instead of waiting', async () => {
  for (const network of [async () => Promise.reject(new TypeError('offline')), () => new Promise(() => {})]) {
    const get = worker(network);
    assert.match(await get('/about'), /needs a network/);
    assert.equal(await get('/play'), 'THE GAME');
    assert.equal((await get('/', 'navigate', true)).headers.get('location'), `${SITE}/play`); // the game needs no network
  }
});
