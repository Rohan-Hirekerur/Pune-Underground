// Progress is never lost: in a file that is saved and loaded (src/game/progress.js), and when a newer version reads what an older one stored (src/keep.js, src/game/choices.js).
// The same with two real versions in a real browser: node tools/takeover.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileName, pack, unpack, read, join } from '../src/game/progress.js';
import { Choices } from '../src/game/choices.js';
import { choose } from '../src/areas.js';
import { CARS, COLOURS } from '../src/vehicle/cars.js';

const AREAS = JSON.parse(fs.readFileSync(new URL('../public/areas/index.json', import.meta.url), 'utf8')),
  PLACES = AREAS[0].places,
  NOW = new Date('2026-12-28T10:00:00Z'),
  store = (o = {}) => ({ get: () => o, set: (v) => Object.assign(o, v) }),
  // today's game with this in the store, as src/main.js starts it
  start = (o) => new Choices(choose(AREAS, null, o?.area).places, store(o)),
  // a player of today who has used everything
  PLAYER = {
    seen: { deccan: true, 'karve-road': true, kothrud: false },
    tips: ['sights', 'songs'],
    area: 'karve-road',
    place: 'paudphata',
    car: 'retro',
    paints: { maval: 1, retro: 4 },
    setups: { maval: { gearbox: 'manual' }, retro: { balance: 3, traction: 'off' } },
    handling: 'real',
    traffic: 'rush',
    drizzle: 'on',
    camera: 'cockpit',
    head: false,
    sound: true,
    volume: 0.6,
    carVolume: 0,
    menuMusic: 0.2,
    driveMusic: 1,
    song: '/music/dipper-maar.mp3',
    shake: false,
    triggers: 'strong',
    steer: 'tilt',
    tilt: 'strong',
    full: false,
    updates: false,
    found: ['goodluck', 'nalstop'],
  };

test('a file brings everything to a new device, except what belongs to the device', () => {
  const text = pack(PLAYER, 'Version 2026.12.28', NOW),
    f = unpack(text, PLACES),
    all = join({}, f.progress, PLACES);
  assert.equal(fileName(new Date(2026, 11, 8)), 'pune-underground-2026-12-08.json');
  assert.deepEqual(
    (({ game, form, version, saved }) => [game, form, version, saved])(JSON.parse(text)),
    ['Pune Underground', 1, 'Version 2026.12.28', NOW.toISOString()], // prettier-ignore
  );
  assert.ok(text.split('\n').length > 30, 'a person can read it');
  assert.deepEqual([f.car, f.found, f.day], ['Dakkhan 88', PLAYER.found, NOW]);
  const { full, ...rest } = PLAYER;
  assert.equal(full, false);
  assert.deepEqual(all, rest);
  const c = start(all);
  assert.deepEqual([c.car, c.colour, c.setup.balance, c.setup.traction], ['retro', 4, 3, 'off']);
  assert.deepEqual([c.spot.id, c.found, c.full], ['paudphata', PLAYER.found, true]);
  // every choice there is comes out as it went in. A new one that is forgotten here fails
  const before = start(PLAYER);
  for (const k of Object.keys(before).filter((k) => !['saved', 'places', 'full'].includes(k)))
    assert.deepEqual([k, c[k]], [k, before[k]]);
  for (const k of Object.keys(before).filter((k) => !['saved', 'places'].includes(k)))
    assert.ok(k in PLAYER, `the player of this test has no ${k}`);
});

test('places and hints are joined, never made fewer, and what the device chose stays', () => {
  const mine = { found: ['fergusson', 'goodluck'], tips: ['map'], full: true, seen: { deccan: true, kothrud: true }, paints: { maval: 2, retro: 2 }, setups: { maval: { balance: 1 } }, only: 'here' }, // prettier-ignore
    file = { found: ['goodluck', 'zbridge'], tips: [], full: false, seen: { deccan: false, shivajinagar: true }, paints: { retro: 5 }, setups: { retro: { balance: 2 } } }, // prettier-ignore
    all = join(mine, unpack(pack(file, ''), PLACES).progress, PLACES);
  assert.deepEqual(all.found, ['fergusson', 'goodluck', 'zbridge']);
  assert.deepEqual(all.tips, ['map']);
  assert.equal(all.full, true);
  assert.deepEqual(all.seen, { deccan: true, kothrud: true, shivajinagar: true });
  assert.deepEqual(all.paints, { maval: 2, retro: 5 });
  assert.deepEqual(all.setups, { maval: { balance: 1 }, retro: { balance: 2 } });
  assert.equal(all.only, 'here');
  // an old file without finds, or with nonsense in their place, takes none away. Nor does a file written by hand that says how to draw
  for (const progress of [{ car: 'retro' }, { found: 'all of them', tips: 7, seen: 3, paints: 'red', setups: null }])
    assert.deepEqual(join(mine, progress, PLACES).found, mine.found);
  assert.deepEqual(join(mine, { found: null, seen: 'x', paints: [], setups: 1 }, PLACES), mine);
  assert.equal(join(mine, unpack(JSON.stringify({ game: 'Pune Underground', progress: { full: false } }), PLACES).progress, PLACES).full, true); // prettier-ignore
});

test('a file from an older or a newer version is read as far as it is understood', () => {
  const newer = { game: 'Pune Underground', form: 7, more: [1], progress: { ...PLAYER, car: 'nano', traffic: 'jam', quests: { mama: 3 }, paints: { nano: 40, retro: 1 } } }, // prettier-ignore
    f = unpack(JSON.stringify(newer), PLACES),
    all = join({ car: 'retro', traffic: 'quiet' }, f.progress, PLACES);
  assert.equal(f.car, '', 'no name for a car that is not here');
  assert.equal(f.day, null);
  // what means nothing here leaves the player's own alone, and what is not known is kept for the version that knows it
  assert.deepEqual([all.car, all.traffic, all.handling], ['retro', 'quiet', 'real']);
  assert.deepEqual([all.quests, all.paints.nano], [{ mama: 3 }, 40]);
  assert.deepEqual(JSON.parse(pack(all, '')).progress.quests, { mama: 3 });
  // from before there were famous places, with the car that is gone
  const old = unpack(JSON.stringify({ game: 'Pune Underground', progress: { car: 'concept', paints: { concept: 2, retro: 3 } } }), PLACES); // prettier-ignore
  assert.deepEqual([old.car, old.found], ['', []]);
  assert.equal(start(join({}, old.progress, PLACES)).car, CARS[0].id);
});

test('a damaged, empty, huge or foreign file says so and gives nothing to load', async () => {
  const good = pack(PLAYER, '', NOW),
    faults = [];
  for (const [text, says] of [
    ['', /empty/],
    [' \n', /empty/],
    [good.slice(0, 300), /damaged/],
    ['\x89PNG\r\n\x00\x00', /damaged/],
    ['['.repeat(2e5) + ']'.repeat(2e5), /damaged|not from/],
    ['null', /not from/],
    ['[]', /not from/],
    ['"Pune Underground"', /not from/],
    ['{"name":"pune-underground","version":"0.1.0"}', /not from/],
    ['{"game":"Pune Underground"}', /no progress/],
    ['{"game":"Pune Underground","progress":[1]}', /no progress/],
  ]) {
    const f = await read(new Blob([text]), PLACES);
    assert.match(f.fault ?? 'no fault', says);
    assert.match(f.fault, /^[A-Z][^.]+\. Nothing was changed\.$/);
    assert.equal(f.progress, undefined);
    faults.push(f.fault);
  }
  assert.equal(new Set(faults).size, 4);
  assert.match((await read({ size: 2e9, text: () => assert.fail('it was read') }, PLACES)).fault, /too large/);
  assert.match((await read({ size: 9, text: () => Promise.reject(Error('gone')) }, PLACES)).fault, /not be opened/);
  assert.equal((await read(new Blob([good]), PLACES)).car, 'Dakkhan 88');
});

// What each version put into the store, step by step as somebody who has played since the first menu: `git log -p --follow -- src/game/choices.js src/keep.js`.
// A version changes only what it knows. gone: a start place of the first draft of Kothrud
const VERSIONS = [
  ['1263351, 22 Dec', { seen: { deccan: true, kothrud: false }, area: 'kothrud', place: 'p3', car: 'concept', paints: { concept: 1, retro: 6 }, traffic: 'evening' }], // prettier-ignore
  ['887159c, 23 Dec', { camera: 'bonnet', sound: true, volume: 0.5, shake: false, full: true }],
  ['6954ac8, 23 Dec', { menuMusic: 0.3, driveMusic: 0.9 }],
  ['ab2f2a0, 23 Dec', { handling: 'real', setups: { concept: { balance: 3 }, retro: { traction: 'off' } } }],
  ['f0c0e0f, 23 Dec', { carVolume: 0.4 }],
  ['21ef9ed, 23 Dec', { triggers: 'strong' }],
  ['fbdde3e, 23 Dec', { song: '/music/dipper-maar.mp3' }],
  ['f114581, 24 Dec', { car: 'retro', paints: { concept: 1, retro: 2, maval: 5 }, setups: { concept: { balance: 3 }, retro: { traction: 'off' }, maval: {} } }], // prettier-ignore
  ['557e85b, 25 Dec', { head: false, camera: 'cockpit' }],
  ['7a09938, 26 Dec', { updates: false }],
  ['2a70573, 26 Dec', { drizzle: 'off' }],
  ['d010f88, 28 Dec', { found: ['goodluck', 'karve'], tips: ['sights'] }],
  ['#83, 28 Dec', { steer: 'tilt', tilt: 'strong' }],
];
test('whatever version was played last, today’s reads all of it and loses nothing by storing its own', () => {
  const o = {};
  for (const [version, wrote] of VERSIONS) {
    Object.assign(o, structuredClone(wrote));
    const mine = structuredClone(o),
      c = start(mine);
    // every single value counts, except the car and the place that are gone
    for (const [k, v] of Object.entries(o)) {
      if (k === 'seen' || k === 'area') continue;
      if (k === 'place') assert.equal(c.place, AREAS.find((a) => a.id === 'kothrud').places[0].id, version);
      else if (k === 'car') assert.equal(c.car, v === 'concept' ? CARS[0].id : v, version);
      else if (k === 'paints' || k === 'setups') {
        for (const { id } of CARS) if (v[id]) assert.deepEqual(c[k][id], v[id], `${version}: ${k} of ${id}`);
      } else assert.deepEqual(c[k], v, `${version}: ${k}`);
    }
    // and then something is chosen today
    c.set({ found: [...c.found, 'vanaz'] });
    c.tune('balance', 2);
    const again = start(mine);
    assert.deepEqual(again.found, [...(o.found ?? []), 'vanaz'], version);
    assert.equal(again.setup.balance, 2);
    for (const k of Object.keys(o).filter((k) => !['found', 'setups'].includes(k)))
      assert.deepEqual(mine[k], o[k], version);
  }
});

test('nonsense in the store never stops the start', () => {
  const nonsense = [undefined, null, 0, -1, 1e99, NaN, '', 'x', true, [], [null], {}, { x: null }];
  for (const k of [...Object.keys(PLAYER), 'unknown'])
    for (const v of nonsense) {
      const c = start({ ...PLAYER, [k]: v }),
        what = `${k}: ${JSON.stringify(v)}`;
      assert.ok(CARS.some((q) => q.id === c.car) && c.spot.id && COLOURS[c.colour] && c.paint >= 0, what);
      assert.ok(c.setup.gearbox && c.density > 0 && c.view >= 0 && c.volume <= 1, what);
      assert.ok(c.found.every((q) => typeof q === 'string') && Array.isArray(c.tips), what);
      if (k !== 'found') assert.deepEqual(c.found, PLAYER.found, what);
    }
  for (const all of [...nonsense.filter((v) => v !== undefined && v !== null), 'garage'])
    assert.equal(start(all).car, CARS[0].id);
});

// src/keep.js itself, with a browser that keeps something, or nothing. FILE: the one-file version
let copies = 0;
async function browser({ disk = {}, name = '', blocked = false, file = false }) {
  const w = {
    window: { name },
    PUNE_FILE: file,
    localStorage: {
      getItem: (k) => {
        if (blocked) throw new Error('SecurityError');
        return disk[k] ?? null;
      },
      setItem: (k, v) => {
        if (blocked) throw new Error('SecurityError');
        disk[k] = String(v);
      },
    },
  };
  for (const [k, value] of Object.entries(w))
    Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  const { garage } = await import(`../src/keep.js?copy=${++copies}`);
  return { garage, disk, w };
}
test('a store that cannot be read counts as empty, and is usable again after the first choice', async () => {
  for (const garbled of ['', '{"car":"ret', 'null', '7', '"x"', '[]', '\0', 'undefined']) {
    const { garage, disk } = await browser({ disk: { garage: garbled } }),
      c = new Choices(PLACES, garage);
    assert.equal(c.car, CARS[0].id, garbled);
    c.set({ car: 'retro', found: ['goodluck'] });
    assert.equal(JSON.parse(disk.garage).car, 'retro');
    assert.deepEqual(new Choices(PLACES, garage).found, ['goodluck']);
  }
  const { garage } = await browser({ blocked: true });
  new Choices(PLACES, garage).set({ car: 'retro' }); // a private window: nothing is kept, nothing breaks
  assert.deepEqual(garage.get(), {});
});
test('the one-file version keeps a loaded file in the name of its tab when the browser stores nothing', async () => {
  const one = await browser({ blocked: true, file: true }),
    all = join(one.garage.get(), unpack(pack(PLAYER, ''), PLACES).progress, PLACES);
  one.garage.set(all);
  const again = await browser({ blocked: true, file: true, name: one.w.window.name });
  assert.deepEqual(again.garage.get(), all);
  assert.equal(new Choices(PLACES, again.garage).car, 'retro');
});
