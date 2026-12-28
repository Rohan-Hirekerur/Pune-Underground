// What search engines, previews and assistants read (tools/site.mjs, #104), and that a stored game does not answer for those files
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { APART, address, files, head, page, places, structured } from '../tools/site.mjs';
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
    VOID = new Set(['meta', 'link', 'br', 'img', '!doctype']),
    bare = html.replace(/<!--[\s\S]*?-->/g, '').replace(/<style>[\s\S]*?<\/style>/, '');
  for (const [, end, tag] of bare.matchAll(/<(\/?)([a-z0-9!]+)(?:\s(?:"[^"]*"|[^>"])*)?>/gi)) {
    if (VOID.has(tag.toLowerCase())) continue;
    if (end) assert.equal(open.pop(), tag, `</${tag}>`);
    else open.push(tag);
  }
  assert.deepEqual(open, []);
  assert.doesNotMatch(bare.replace(/<(?:"[^"]*"|[^>"])*>/g, ''), /[<>]/);
  assert.doesNotMatch(html, /<script|<svg/);
  const ids = [...html.matchAll(/<section id="(\w+)">/g)].map((m) => m[1]);
  assert.equal(ids.length, 7);
  const halves = [...html.matchAll(/<div lang="mr">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
  assert.equal(halves.length, ids.length + 1);
  for (const t of halves) assert.match(t, /[\u0900-\u097f]{3}/);
});
test('index.html has the place for the head, and no second title', () => {
  const html = read('index.html').toString();
  assert.equal(html.split('<!--found-->').length, 2);
  assert.doesNotMatch(html, /<title>|name="description"/);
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
    stored = { files: [['index.html', 1, 'abc']] },
    self = { registration: { scope }, clients: { matchAll: async () => [] }, addEventListener: (t, f) => (on[t] = f) };
  const caches = {
    open: async (n) => ({ match: async () => (n === 'pune-lists' ? Response.json(stored) : new Response('THE GAME')) }),
  };
  vm.runInNewContext(read('public/sw.js').toString().replace("VERSION = 'dev'", "VERSION = 'x'"), {
    self, caches, URL, Response, Map, Set, crypto, clearTimeout,
    setTimeout: (f) => setTimeout(f, 20),
    fetch: (q) => (asked.push(q.url), network(q)),
  }); // prettier-ignore
  return async (path, mode = 'navigate') => {
    let answer;
    on.fetch({ request: { url: SITE + path, method: 'GET', mode, headers: new Headers() }, respondWith: (p) => (answer = p) }); // prettier-ignore
    return (await answer).text();
  };
}
const PAGES = ['/about', '/about.html', '/about/', ...APART.map((n) => `/${n}`)];
test('a stored game leaves the pages about it to the network', async () => {
  const get = worker(async () => new Response('FROM THE WEB'));
  for (const p of PAGES) {
    assert.equal(await get(p), 'FROM THE WEB', p);
    assert.equal(await get(`${p}?from=chat`, 'cors'), 'FROM THE WEB', p);
  }
  for (const p of ['/', '/?at=1,2', '/aboutus']) assert.equal(await get(p), 'THE GAME', p);
});
test('with no network, or one that never answers, such a page says so instead of waiting', async () => {
  for (const network of [async () => Promise.reject(new TypeError('offline')), () => new Promise(() => {})]) {
    const get = worker(network);
    assert.match(await get('/about'), /needs a network/);
    assert.equal(await get('/'), 'THE GAME');
  }
});
