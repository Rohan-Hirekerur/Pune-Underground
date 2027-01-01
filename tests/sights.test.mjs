// The famous places to discover (#100) and the hints of the pause menu (#102): the lists fit the city as it is now, and signs, films and hints do what they should.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { list, ground, open, colliders, stand, city } from './stage.mjs';
import { Film, Sights, placed, within, digits, HOLD, AGAIN, DARK } from '../src/game/sights.js';
import { Tips, TIPS } from '../src/game/tips.js';
import { named } from '../src/game/keys.js';
import { Choices } from '../src/game/choices.js';

const maps = list.map((a) => JSON.parse(fs.readFileSync(`public/${a.map}.json`))),
  sheets = list.map((a) => {
    const f = `areas/${a.id}/sights.json`;
    return fs.existsSync(f) ? JSON.parse(fs.readFileSync(f)) : { sights: [], without: {} };
  }),
  every = list.flatMap((a) => a.sights ?? []),
  from = (s) => s.from ?? [[s.x, s.z, s.r]],
  nearest = (s, x, z) => Math.min(...[[s.x, s.z], ...from(s)].map(([a, b]) => Math.hypot(a - x, b - z)));

// A model that stands once in the whole city is a place of its own. Bridges go by the one they look like, stations by none: there are too many
const own = (() => {
  const n = {};
  for (const m of maps) for (const l of m.landmarks) n[l.k] = (n[l.k] ?? 0) + 1;
  return (l) => (l.k === 'pul' ? l.look && `pul:${l.look}` : n[l.k] === 1 && l.k);
})();
test('every landmark of an area can be discovered, or its sights.json says why not', () => {
  for (const [i, a] of list.entries()) {
    const file = `areas/${a.id}/sights.json`,
      told = new Set(sheets[i].sights.flatMap((s) => s.of)),
      without = sheets[i].without ?? {};
    for (const k of new Set(maps[i].landmarks.map(own).filter(Boolean)))
      assert.ok(told.has(k) || without[k], `${file}: "${k}" is new in the map. Add it to "sights", or to "without" with the reason`); // prettier-ignore
    const here = new Set(maps[i].landmarks.flatMap((l) => [l.k, own(l)]));
    for (const k of [...told, ...Object.keys(without)]) assert.ok(here.has(k), `${file}: there is no "${k}" in the map any more`); // prettier-ignore
    // a draft may put a place off, an open area may not
    if (a.ready) {
      assert.ok(told.size, `${file}: an open area has places to discover`);
      for (const [k, why] of Object.entries(without)) assert.ok(!/comes with|later/i.test(why), `${file}: "${k}" is still put off: ${why}`); // prettier-ignore
    }
  }
});
test('a place stands where its landmark stands', () => {
  for (const [i, { sights }] of sheets.entries())
    for (const s of sights)
      for (const k of s.of) {
        const l = maps[i].landmarks.filter((q) => q.k === k || own(q) === k),
          d = Math.min(
            ...l.flatMap((q) => [
              nearest(s, q.x, q.z),
              ...Array.from({ length: (q.p?.length ?? 0) / 2 }, (_, j) => nearest(s, q.p[j * 2], q.p[j * 2 + 1])),
            ]),
          );
        assert.ok(d < 40, `${s.id}: the "${k}" of the map is ${Math.round(d)} m away. Was it moved?`);
      }
});
test('every place has its words in both languages, and a film of a sensible length', () => {
  assert.equal(new Set(every.map((s) => s.id)).size, every.length);
  for (const s of every) {
    for (const [mr, en] of [[s.mr, s.en], s.say, s.riddle]) {
      assert.match(mr, /[ऀ-ॿ]/, s.id);
      assert.doesNotMatch(en, /[ऀ-ॿ]/, s.id);
    }
    // one or two lines each, or they reach into the picture
    assert.ok(s.say[0].length < 100 && s.say[1].length < 115, `${s.id}: too long`);
    assert.ok(
      s.riddle.every((l) => l.length < 60),
      `${s.id}: the riddle is too long`,
    );
    const secs = new Film(s, { foot: 0 }).secs;
    assert.ok(secs >= 7 && secs <= 14, `${s.id}: ${secs} s`);
  }
});

// Two parts at a time, as in the game, where never more than three are open
const HARD = ['tree', 'wall', 'building', 'pier', 'fence']; // what stands there for good
for (const two of [list.slice(0, 2), list.slice(2)])
  test(`the sign can be seen from a road, and no camera runs into anything: ${two.map((a) => a.id).join(', ')}`, async () => {
    for (const a of [...city.parts.keys()]) city.close(a);
    for (const a of two) await open(a.id);
    for (const s of two.flatMap((a) => a.sights ?? [])) {
      for (const [x, z, r] of from(s)) {
        let road = false;
        for (let d = 0; d < r && !road; d += 3)
          for (let w = 0; w < 6.28 && !road; w += 0.2) road = ground.surface(x + Math.cos(w) * d, z + Math.sin(w) * d) === 2; // prettier-ignore
        assert.ok(road, `${s.id}: no road within ${r} m of ${x}, ${z}`);
      }
      await stand(s.x, s.z);
      const foot = s.foot ?? ground.height(s.x, s.z);
      for (const [n, shot] of s.shots.entries())
        for (let i = 0; i <= 40; i++) {
          const p = placed(s, shot, i / 40),
            high = p.y + foot - ground.height(p.x, p.z);
          assert.ok(high > 0.4, `${s.id}: shot ${n + 1} goes into the ground at ${i / 40}`);
          if (high < 9) colliders.query(p.x, p.z, 0.3, (nx, nz, deep, o) => assert.ok(!HARD.includes(o.tag), `${s.id}: a ${o.tag} stands in the way of shot ${n + 1}, at ${i / 40} of it`)); // prettier-ignore
        }
    }
  });

const memory = () => {
    const o = {};
    return new Choices([{ id: 'one' }], { get: () => o, set: (v) => Object.assign(o, v) });
  },
  S = (id, x, more) => ({ id, x, z: 0, h: 0, r: 50, shots: [{ secs: 2 }, { secs: 1 }], ...more }),
  few = () => new Sights([{ id: 'a', sights: [S('one', 0), S('two', 80), S('gate', 1000, { from: [[300, 0, 20]] })] }, { id: 'b' }], memory()); // prettier-ignore
test('the button has to be held, once for each film, and a place counts once', () => {
  const s = few(),
    drive = (x, held, secs, speed = 10) => {
      for (let t = 0; t < secs; t += 0.05) {
        const f = s.update(0.05, { x, z: 0, speed, held });
        if (f) return f;
      }
      return null;
    };
  assert.equal(drive(10, false, 3), null);
  assert.equal(s.on.id, 'one');
  assert.equal(drive(10, true, HOLD - 0.1), null);
  assert.equal(drive(10, false, 0.1), null);
  assert.equal(s.held, 0);
  assert.equal(drive(10, true, HOLD + 0.2).id, 'one');
  assert.equal(s.find(s.get('one')), true);
  assert.equal(s.find(s.get('one')), false);
  assert.equal(s.count, 1);
  assert.equal(drive(75, true, 3), null); // still held from the first one
  drive(75, false, 0.1);
  assert.equal(drive(75, true, 1).id, 'two');
  assert.equal(drive(300, false, 0.1), null);
  assert.equal(s.on.id, 'gate'); // seen from its gate, far from the house
  drive(600, false, 0.1);
  assert.equal(s.on, null);
  // found already: only for a car that stands
  assert.equal(drive(10, true, 5), null);
  drive(10, false, AGAIN + 0.2, 0);
  assert.equal(s.on.id, 'one');
  assert.equal(drive(10, true, 1, 0).id, 'one');
});
test('what was found stays found, and a place that is gone from the list no longer counts', () => {
  const s = few();
  s.choices.set({ found: ['one', 'gone'] });
  assert.equal(s.count, 1);
  assert.deepEqual(new Choices([{ id: 'one' }], { get: () => ({ found: 'nonsense', tips: [3, 'a', 'a'] }), set() {} }).found, []); // prettier-ignore
});
test('a film begins and ends in the dark, stops the car once, and goes through all its shots', () => {
  let stops = 0;
  const f = new Film(S('one', 0), { foot: 5, stop: () => stops++ });
  assert.deepEqual(f.update(DARK / 2), { light: 0 });
  assert.equal(stops, 0);
  let p,
    secs = 0,
    dark = 0;
  const seen = new Set();
  while ((p = f.update(1 / 60))) {
    secs += 1 / 60;
    seen.add(f.n);
    if (p.light < 0.1) dark++;
    if (p.ly !== undefined) assert.ok(p.ly > 5 && p.y > 5);
  }
  assert.equal(p, null);
  assert.equal(stops, 1);
  assert.deepEqual([...seen], [0, 1]);
  assert.ok(Math.abs(secs - 3 - DARK / 2) < 0.1 && dark > 5, `${secs}`);
});
test('nobody drives through the camera', () => {
  const f = new Film(S('one', 0, { shots: [{ secs: 8, d: [30, 20], a: 0 }] }), { foot: 0 });
  assert.ok(f.passes(33, 0, 9) && f.passes(12, 0, 9) && !f.passes(5, 0, 9) && !f.passes(25, 12, 9));
  const bus = { x: 10, y: 0, z: 0, h: Math.PI / 2, half: 5.5, wide: 1.25 };
  assert.ok(within(bus, { x: 11, y: 2, z: 6 }));
  assert.ok(!within(bus, { x: 13, y: 2, z: 0 }) && !within(bus, { x: 10, y: 2, z: 8 }) && !within(bus, { x: 10, y: 6, z: 0 })); // prettier-ignore
});
test('hints: what is new comes first, none twice before all were shown, and each names buttons that exist', () => {
  for (const kind of ['sony', 'other', 'keys', 'touch']) {
    const c = memory(),
      t = new Tips(c, named),
      seen = [];
    for (;;) {
      const n = t.next(kind);
      if (seen.includes(n.id)) break;
      seen.push(n.id);
      assert.ok(n.text.length < 260 && !/[{}]|undefined/.test(n.text), `${kind} ${n.id}: ${n.text}`);
      assert.match(n.mr, /[ऀ-ॿ]/);
    }
    assert.ok(seen.length > 8, `${kind}: ${seen}`);
    // some are only for one kind of controls
    const mine = (q) => typeof q.say === 'string' || q.say[kind] || (/sony|other/.test(kind) && q.say.pad),
      fresh = TIPS.filter((q) => q.fresh && mine(q)).map((q) => q.id);
    assert.deepEqual(seen.slice(0, fresh.length).sort(), fresh.sort());
  }
  assert.equal(new Set(TIPS.map((t) => t.id)).size, TIPS.length);
});
test('numbers in Marathi', () => assert.equal(digits(1935), '१९३५'));
