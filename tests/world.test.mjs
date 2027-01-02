// Builds real squares of the city and checks what the game relies on.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Ground, buildTile, cityLights } from '../src/world/city/tile.js';
import { emitters, E } from '../src/world/city/emitters.js';
import { LANDMARKS } from '../src/world/city/landmarks.js';
import { CityMap, signalState } from '../src/game/city.js';
import { CARS } from '../src/vehicle/cars.js';
const map = JSON.parse(fs.readFileSync('public/map/pune.json')),
  raw = fs.readFileSync('public/map/pune.bin'),
  bin = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length),
  G = new Ground(map, bin),
  city = new CityMap(map, bin);
map.boards = JSON.parse(fs.readFileSync('public/tex/boards.json'));
const props = JSON.parse(fs.readFileSync('public/props/props.json')).kinds;
const tileAt = (x, z) => map.tiles.find((t) => x >= t.x && x < t.x + map.tile && z >= t.z && z < t.z + map.tile);
// squares with FC Road, JM Road, a signal, a pump and every landmark
const picks = [
    ...new Set(
      [
        [-540, 60],
        [100, -150],
        ...map.signals.slice(0, 2).map((s) => [s.x, s.z]),
        ...map.landmarks.map((l) => [l.x, l.z]),
      ]
        .map(([x, z]) => tileAt(x, z))
        .filter(Boolean),
    ),
  ],
  built = picks.map((t) => [t, buildTile(map, bin, t, G)]);

test('every triangle is valid', () => {
  for (const [t, b] of built)
    for (const m of b.meshes) {
      const n = m.p.length / 3;
      assert.ok(n > 0 && m.i.length % 3 === 0);
      assert.ok(
        m.i.every((i) => i < n),
        `${t.i},${t.j} ${m.mat}`,
      );
      assert.ok(m.p.every(Number.isFinite), `${t.i},${t.j} ${m.mat} position`);
      // the river is flat, and contact shading has four bytes of its own instead of normals (#125)
      if (m.mat === 'shade') assert.equal(m.dim.length, n * 4);
      else if (m.mat !== 'water') assert.equal(m.n.length, n * 4);
    }
});
test('the lights of the city are found for the streaks in the wet road', () => {
  let n = 0;
  for (const [t, b] of built) {
    const l = emitters(b.meshes);
    n += l.length / E;
    assert.ok(l.every(Number.isFinite), `${t.i},${t.j}`);
    for (let i = 0; i < l.length; i += E) {
      assert.ok(l[i + 9] > 0, 'has a size');
      assert.ok(Math.hypot(l[i + 3] - l[i], l[i + 4] - l[i + 1], l[i + 5] - l[i + 2]) < 6.01, 'in short pieces');
    }
  }
  assert.ok(n > built.length * 20, `only ${n} lights in ${built.length} squares`);
});
test('ground faces up and stays with the height map', () => {
  for (const [, b] of built)
    for (const m of b.meshes.filter((q) => q.mat === 'road' || q.mat === 'walk'))
      for (let i = 0; i < m.i.length; i += 3) {
        const [a, c, d] = [m.i[i] * 3, m.i[i + 1] * 3, m.i[i + 2] * 3],
          p = m.p;
        assert.ok(
          (p[c + 2] - p[a + 2]) * (p[d] - p[a]) - (p[c] - p[a]) * (p[d + 2] - p[a + 2]) > -1e-4,
          'a road triangle faces down',
        );
        assert.ok(Math.abs(p[a + 1] - G.y(p[a], p[a + 2])) < 0.2);
      }
});
test('everything placed on the streets has a model', () => {
  const need = new Set(built.flatMap(([, b]) => b.props.map((p) => p[0])));
  for (const t of map.tiles) for (const p of t.prop) need.add(p[0]);
  assert.deepEqual(
    [...need].filter((k) => !props[k]),
    [],
  );
});
test('every landmark in the map has a shape', () =>
  assert.deepEqual(
    [...new Set(map.landmarks.map((l) => l.k))].filter((k) => !LANDMARKS[k]),
    [],
  ));
test('nothing solid stands on a drivable road', () => {
  let bad = 0,
    n = 0;
  for (const [, b] of built)
    for (const c of b.collide) {
      if (c.length !== 4 || c[3] === 'bike' || c[3] === 'car') continue;
      n++;
      if (city.surface(c[0], c[1]) === 2 && city.inPlay(c[0], c[1])) bad++;
    }
  assert.ok(bad <= n * 0.01, `${bad} of ${n} posts are on the road`);
});
test('gates of lanes, stalls and name boards stand beside the road, never on it', () => {
  const on = [];
  for (const l of map.landmarks) {
    const w = { hklane: 2.5, theka: 1, naav: l.w ?? 2.3 }[l.k];
    if (w)
      for (const s of [-w, 0, w])
        if (G.kind(l.x - Math.sin(l.h) * s, l.z + Math.cos(l.h) * s) === 2) on.push([l.k, l.x, l.z]);
  }
  assert.deepEqual(on, []);
});
test('lights are finite and fit the lookup table', () => {
  const L = cityLights(map, G);
  assert.ok(L.length > 500 && L.length <= 8192);
  for (const l of L)
    for (const k of ['x', 'y', 'z', 'r', 'g', 'b', 'range', 'decay']) assert.ok(Number.isFinite(l[k]), k);
});
test('signals show one green at a time', () => {
  for (const s of map.signals)
    for (let t = 0; t < 60; t += 0.7)
      assert.ok(s.app.filter((a) => signalState(s, a.k, t).state !== 'red').every((a, _, l) => a.k === l[0].k));
});
test('all cars exist on disk', () => {
  for (const c of CARS)
    for (const f of ['.glb', '_cabin.bin']) assert.ok(fs.existsSync(`public/car/${c.id}${f}`), c.id + f);
});
test('houses have windows: hardly any wall is marked as having none, and no landmark is by mistake', () => {
  let all = 0,
    without = 0;
  for (const [, { meshes }] of built)
    for (const m of meshes.filter((q) => q.mat === 'wall'))
      for (let k = 0; k < m.i.length; k += 3) {
        const [a, b, c] = [0, 1, 2].map((q) => m.i[k + q] * 3),
          floors = m.a[(a / 3) * 4 + 1]; // storeys / 32, and half more for a piece without windows: walls.js reads the same
        if (!floors) continue; // no house, or the edge of a roof
        const u = [0, 1, 2].map((q) => m.p[b + q] - m.p[a + q]),
          v = [0, 1, 2].map((q) => m.p[c + q] - m.p[a + q]),
          size = Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]);
        all += size;
        if (floors >= 127) without += size;
        assert.ok(floors < 127 || floors - 127 <= (15 / 32) * 255, 'more storeys than can be written down');
      }
  assert.ok(all > 1000 && without > 0, 'there are houses, and corners');
  assert.ok(without < all * 0.12, `${Math.round((without / all) * 100)} % of the walls have no windows`);
  // The shader has to read the mark from a value of its own: three.js takes two attributes of one name for the same, whatever their type (27 Dec 2026)
  const shader = fs.readFileSync(new URL('../src/world/city/walls.js', import.meta.url), 'utf8');
  assert.ok(!/attribute\('normal'/.test(shader), 'the normal has three values in this shader');
});
