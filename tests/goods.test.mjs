// What the lane shops put on the pavement stands on the pavement, and every kind has its shape.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Ground } from '../src/world/city/tile.js';
const map = JSON.parse(fs.readFileSync('public/areas/peths/map.json')),
  raw = fs.readFileSync('public/areas/peths/map.bin'),
  G = new Ground(map, raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)),
  goods = map.landmarks.filter((l) => l.k === 'goods');
test('the lanes of the Peths have goods of all five kinds outside', () => {
  assert.ok(goods.length >= 15, `${goods.length}`);
  assert.equal(new Set(goods.map((l) => l.v)).size, 5);
});
test('goods never stand on the road', () => {
  const on = goods.filter((l) =>
    [-0.8, 0, 0.8].some((u) =>
      [0, 0.35].some(
        (w) => G.kind(l.x + Math.sin(l.h) * u + Math.cos(l.h) * w, l.z - Math.cos(l.h) * u + Math.sin(l.h) * w) === 2,
      ),
    ),
  );
  assert.deepEqual(on, []);
});
