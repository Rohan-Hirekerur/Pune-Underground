// What the houses are made of (src/world/city/walls.js): every kind of wall stands somewhere, most are painted, neighbours differ, and it is the same on every load.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KINDS, LAYERS, SIZE, wallsOf } from '../src/world/city/walls.js';
import { rng } from '../src/world/geo-core.js';
import { buildTile } from '../src/world/city/tile.js';
import { readWorld } from '../tools/area/sanity.mjs';
const names = Object.keys(KINDS),
  seeds = Array.from({ length: 256 }, (_, k) => k / 255), // a house keeps its number in one byte
  { tiles } = JSON.parse(fs.readFileSync(new URL('../public/map/pune.json', import.meta.url))),
  // the same row of random numbers as `building` in src/world/city/tile.js
  houses = tiles
    .flatMap((t) => t.b ?? [])
    .map((b) => {
      const r = rng(b.id + 7),
        tone = Math.floor(r() * 14),
        seed = Math.round(r() * 255) / 255,
        glass = b.lv >= 4 && b.f?.some((f) => f[6] === 0) && r() < 0.35,
        wada = !glass && b.lv <= 3 && r() < 0.16,
        mid = [0, 1].map((k) => (b.p.reduce((a, v, i) => a + (i % 2 === k ? v : 0), 0) * 2) / b.p.length);
      return { tone, mid, style: glass ? 1 : wada ? 2 : 0, ...wallsOf(seed, glass ? 1 : wada ? 2 : 0) };
    });

test('every house gets a wall that exists, and the shader finds the same one', () => {
  for (const style of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    const places = seeds.map((s) => Math.floor(s * 31.99 + 0.002));
    assert.deepEqual(
      [...new Set(places)],
      Array.from({ length: 32 }, (_, i) => i),
    );
    for (const s of seeds) {
      const w = wallsOf(s, style);
      assert.ok(KINDS[w.up] && KINDS[w.low], `${w.up} / ${w.low}`);
      assert.ok(w.high >= 0 && w.high < 4);
      // the graphics chip counts with fewer digits, and a little less or more must not make another house of it
      for (const off of [-1e-5, 1e-5])
        assert.equal(Math.floor((s + off) * 31.99 + 0.002), Math.floor(s * 31.99 + 0.002));
    }
  }
});
test('the pictures hold a square for every surface, and every surface is used', () => {
  assert.deepEqual([...new Set(names.map((k) => KINDS[k].on))].sort(), [...LAYERS].sort());
  for (const [file, more] of [
    ['look', 0],
    ['form', 1],
  ]) {
    // prettier-ignore
    const b = fs.readFileSync(new URL(`../public/tex/wall_${file}.jpg`, import.meta.url));
    let o = 2;
    while (![0xc0, 0xc2].includes(b[o + 1])) o += 2 + b.readUInt16BE(o + 2);
    assert.deepEqual([b.readUInt16BE(o + 7), b.readUInt16BE(o + 5)], [SIZE, SIZE * (LAYERS.length + more)], file);
  }
});
// what a landmark draws in stone (`stone` in tools/landmarks/parts/a.js), as [kind of wall, metres along and up, does it face the way its triangle turns] for each triangle
function stones(area, k) {
  const { json, bin, ground } = readWorld(area),
    l = json.landmarks.find((q) => q.k === k),
    size = json.tile,
    [i, j] = [Math.floor((l.x - json.box.x0) / size), Math.floor((l.z - json.box.z0) / size)],
    none = [0, 0],
    tile = { i, j, x: json.box.x0 + i * size, z: json.box.z0 + j * size, kerb: none, mark: none, b: [], g: [0, 1, 2].map(() => ({ v: none, i: none, t: none })) }; // prettier-ignore
  for (const q of ['lamp', 'tree', 'prop', 'wall', 'sig', 'misc']) tile[q] = [];
  const m = buildTile({ ...json, landmarks: [l], bars: [], signals: [] }, bin, tile, ground).meshes.find((q) => q.mat === 'wall'), // prettier-ignore
    at = (v) => [0, 1, 2].map((d) => m.p[v * 3 + d]),
    out = [];
  for (let t = 0; t < m.i.length; t += 3) {
    const id = [...m.i.slice(t, t + 3)],
      [a, b, c] = id.map(at),
      [u, v] = [b, c].map((p) => p.map((q, d) => q - a[d])),
      n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      [seed, levels, third, last] = [...m.a.slice(id[0] * 4, id[0] * 4 + 4)].map((q) => q / 255),
      glassy = third >= 0.25 && third < 0.75,
      style = (glassy ? 1 : 0) + (third >= 0.75 ? 2 : 0) + 3 + (last > 0.5 ? 3 : 0); // as in the shader
    assert.equal(levels, 0, 'no windows');
    out.push({ up: wallsOf(seed, style).up, lies: Math.abs(m.n[id[0] * 4 + 1]) > 89, area: Math.hypot(...n) / 2, uv: id.map((q) => [m.uv[q * 2], m.uv[q * 2 + 1]]), turn: id.reduce((s, q) => s + n[0] * m.n[q * 4] + n[1] * m.n[q * 4 + 1] + n[2] * m.n[q * 4 + 2], 0) }); // prettier-ignore
  }
  return out;
}
test('landmarks of stone and concrete get the wall they ask for, and show their front', () => {
  for (const [area, k, ...kinds] of [
    ['deccan', 'metro', 'concrete', 'cement'],
    ['karve-road', 'flyover', 'concrete', 'cement'],
    ['deccan', 'statue', 'slabs', 'granite'],
    ['kothrud', 'shivaji', 'basalt', 'slabs'],
    ['deccan', 'skywalk', 'fresh', 'faded'],
  ]) {
    const all = stones(area, k);
    assert.ok(all.length > 100, `${k}: ${all.length} triangles`);
    for (const q of all) {
      assert.ok(kinds.includes(q.up), `${k}: ${q.up}`);
      assert.ok(q.turn > 0 || q.area < 1e-6, `${k}: a side looks inwards`); // walls are not seen from behind
    }
  }
  assert.ok(stones('deccan', 'statue').some((q) => q.up === 'granite'));
});
test('the picture on a pillar is measured in metres', () => {
  // the shaft of a pillar of the metro: about 6.4 m round, and its triangles are as large in the picture as on the pillar
  const all = stones('deccan', 'metro').filter((q) => q.area > 1),
    flat = (q) => Math.abs((q.uv[1][0] - q.uv[0][0]) * (q.uv[2][1] - q.uv[0][1]) - (q.uv[2][0] - q.uv[0][0]) * (q.uv[1][1] - q.uv[0][1])) / 2; // prettier-ignore
  assert.ok(all.length > 20, `${all.length} large triangles`);
  for (const q of all) assert.ok(Math.abs(flat(q) / q.area - 1) < 0.1, `${flat(q)} of ${q.area} m2`);
});
test('in Deccan every kind of wall stands somewhere, and most walls are painted', () => {
  assert.ok(houses.length > 500, `${houses.length} houses`);
  const share = (f) => houses.filter(f).length / houses.length;
  for (const k of names) assert.ok(share((h) => h.up === k || h.low === k) > 0, k);
  const painted = share((h) => KINDS[h.up].paint > 0.6);
  assert.ok(painted > 0.7 && painted < 0.92, `${painted} painted`);
});
test('a wada stands on basalt', () => {
  const wadas = houses.filter((h) => h.style === 2);
  assert.ok(wadas.length > 50);
  for (const w of wadas) assert.equal(w.low, 'basalt');
});
test('neighbours differ', () => {
  let same = 0,
    twins = 0,
    pairs = 0;
  for (const h of houses) {
    const next = houses
      .filter((q) => q !== h)
      .map((q) => [Math.hypot(q.mid[0] - h.mid[0], q.mid[1] - h.mid[1]), q])
      .sort((a, b) => a[0] - b[0])[0];
    if (next[0] > 40) continue;
    pairs++;
    if (next[1].up === h.up && next[1].low === h.low) same++;
    if (next[1].up === h.up && next[1].low === h.low && next[1].tone === h.tone) twins++;
  }
  assert.ok(pairs > 500, `${pairs} pairs looked at`);
  assert.ok(same / pairs < 0.2, `${same} of ${pairs} have the same wall`);
  assert.ok(twins / pairs < 0.03, `${twins} of ${pairs} have the same wall in the same colour`);
});
