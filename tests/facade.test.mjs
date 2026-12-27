// The shapes of the houses (src/world/city/facade.js) and the soft boxes and drawn profiles they are made of (src/world/geo-core.js): every face looks outwards, nothing is open, no window is cut off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GeoCore } from '../src/world/geo-core.js';
import { MAKE, MAKES, along, bays, bend, ledge, lined, parapet, plain } from '../src/world/city/facade.js';

const sub = (a, b) => a.map((v, k) => v - b[k]),
  dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  at = (l, i) => [l[i * 3], l[i * 3 + 1], l[i * 3 + 2]],
  // how many triangles look the other way than their corners say, and edges that only one triangle has
  look = (g) => {
    let wrong = 0;
    const open = new Map(),
      key = (i) =>
        at(g.pos, i)
          .map((v) => v.toFixed(4))
          .join();
    for (let i = 0; i < g.idx.length; i += 3) {
      const t = [0, 1, 2].map((k) => g.idx[i + k]),
        [a, b, c] = t.map((q) => at(g.pos, q)),
        n = cross(sub(b, a), sub(c, a));
      if (Math.hypot(...n) < 1e-9) continue;
      if (t.reduce((s, q) => s + dot(n, at(g.nor, q)), 0) <= 0) wrong++;
      for (const [p, q] of [
        [0, 1],
        [1, 2],
        [2, 0],
      ].map((e) => e.map((k) => key(t[k])))) {
        // prettier-ignore
        const back = `${q}|${p}`,
          here = `${p}|${q}`;
        if (open.get(back)) open.set(back, open.get(back) - 1);
        else open.set(here, (open.get(here) ?? 0) + 1);
      }
    }
    return { wrong, open: [...open.values()].filter(Boolean).length };
  },
  // corners of houses, the way the map lists them
  SQUARE = [0, 0, 0, 8, -10, 8, -10, 0],
  CORNERED = [0, 0, 0, 8, -10, 8, -10, 4, -5, 4, -5, 0],
  WEDGE = [0, 0, 1, 9, -12, 6];

test('a box with soft edges is closed, looks outwards and has no more corners than a hard one', () => {
  const g = new GeoCore({ tone: 3 }).box([5, 2, 3], [1, 0.5, 2], [0.6, 0.8], { tone: [1, 1, 1] }, '', 0.1),
    hard = new GeoCore({ tone: 3 }).box([5, 2, 3], [1, 0.5, 2], [0.6, 0.8], { tone: [1, 1, 1] });
  assert.deepEqual(look(g), { wrong: 0, open: 0 });
  assert.equal(g.n, hard.n);
  assert.ok(g.nor.every(Number.isFinite));
});

test('ledges and parapets run round a house without a gap, at sharp and at round corners', () => {
  for (const p of [SQUARE, CORNERED, WEDGE])
    for (const r of [0, 0.2, 1.1])
      for (const [name, prof] of Object.entries({
        parapet: parapet(10, 0.8),
        lined: lined(10, 0.95),
        plain: plain(10, 0.75),
        ledge: ledge(0.4, 3, 3.1),
      })) {
        // prettier-ignore
        const g = new GeoCore({ tone: 3 });
        along(g, bend(p, r, 4), 0, prof, { tone: [1, 1, 1] });
        assert.ok(g.idx.length, `${name} is empty`);
        assert.ok([...g.pos, ...g.nor].every(Number.isFinite), `${name}, round ${r}: not a number`);
        const { wrong } = look(g);
        assert.equal(wrong, 0, `${name}, round ${r}: ${wrong} triangles face inwards`);
      }
});

test('a corner is rounded as far as asked, never beyond the middle of a wall, and only where it sticks out', () => {
  assert.deepEqual(bend(SQUARE, 0.2).cut.map((v) => +v.toFixed(3)), [0.2, 0.2, 0.2, 0.2]); // prettier-ignore
  const { cut } = bend(CORNERED, 1.1);
  assert.equal(cut.filter((v) => v === 0).length, 1, 'the corner that goes inwards stays sharp');
  const small = bend([0, 0, 0, 1, -1, 1, -1, 0], 5);
  assert.ok(small.cut.every((v) => v <= 0.4001));
  // the line stands where the walls are: `mx` leads one metre outwards, also at a corner
  for (const q of bend(SQUARE, 0).line)
    assert.ok(Math.abs(Math.max(Math.abs(q.x + q.mx + 5), Math.abs(q.z + q.mz - 4) + 1) - 6) < 1e-9);
});

test('windows fill a wall without one being cut off', () => {
  for (const usual of [3.1, 2.3, 1.9])
    for (let free = 0; free < 40; free += 0.13) {
      const b = bays(free, usual);
      if (!b.n) {
        assert.ok(free < usual);
        continue;
      }
      assert.ok(b.from > -1e-9 && b.from * 2 + b.n * b.wide <= free + 1e-9, `${free} m: beyond the wall`);
      assert.ok(b.wide <= usual * 1.2 && (b.n === 1 || b.wide > usual * 0.7), `${free} m: bays of ${b.wide} m`);
    }
});

test('every way to build a house is described', () => {
  for (const m of [...MAKES, 'glass', 'wada']) assert.ok(MAKE[m]?.ledge.length === 2, m);
});
