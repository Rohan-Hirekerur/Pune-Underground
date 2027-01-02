// A line for each peth when the car comes into it (#123): once in a drive, never two at a time, and only where there are streets.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Quarters } from '../src/game/quarters.js';

const files = fs.readdirSync('areas').filter((a) => fs.existsSync(`areas/${a}/quarters.json`)),
  sheets = files.map((a) => ({ a, ...JSON.parse(fs.readFileSync(`areas/${a}/quarters.json`)) })),
  one = { id: 'one', mr: 'एक', en: 'One', line: 'एकच.', say: 'Only one.', x: 0, z: 0, r: 100 },
  two = { ...one, id: 'two', x: 300 };

test('a quarter speaks once when the car comes in, and again only in the next drive', () => {
  const q = new Quarters([{ quarters: [one, two] }, {}]); // an area without a list is fine
  assert.equal(q.all.length, 2);
  assert.equal(q.enter(150, 0), null);
  assert.equal(q.enter(50, 0)?.id, 'one');
  assert.equal(q.enter(40, 0), null);
  assert.equal(q.enter(300, 50)?.id, 'two');
  assert.equal(q.enter(0, 0), null);
  q.again();
  assert.equal(q.enter(0, 0)?.id, 'one');
});

test('every quarter has its name and line in both languages, its circle touches no other, and streets lead through it', () => {
  for (const { a, quarters } of sheets) {
    const map = JSON.parse(fs.readFileSync(`public/areas/${a}/map.json`));
    for (const q of quarters) {
      for (const k of ['id', 'mr', 'en', 'line', 'say']) assert.ok(q[k], `${q.id}: ${k}`);
      for (const o of quarters)
        if (o !== q) assert.ok(Math.hypot(o.x - q.x, o.z - q.z) >= o.r + q.r, `${q.id} and ${o.id} overlap`);
      const near = map.roads.filter((r) =>
        r.p.some((x, i) => i % 2 === 0 && Math.hypot(x - q.x, r.p[i + 1] - q.z) < q.r),
      );
      assert.ok(near.length > 2, `${q.id}: ${near.length} streets`);
    }
  }
});

test('the quarters come to the game with the list of areas', () => {
  const list = JSON.parse(fs.readFileSync('public/areas/index.json'));
  for (const { a, quarters, streets } of sheets) {
    assert.deepEqual(list.find((o) => o.id === a).quarters, quarters);
    assert.deepEqual(list.find((o) => o.id === a).streets, streets);
  }
});

test('a famous street speaks once in a drive, and its name is one of the map', () => {
  const s = { id: 's', mr: 'रस्ता', en: 'Road', road: 'Road', line: 'एकच.', say: 'Only one.' },
    q = new Quarters([{ streets: [s] }, {}]);
  assert.equal(q.street('Lane'), null);
  assert.equal(q.street('Road'), s);
  assert.equal(q.street('Road'), null);
  q.again();
  assert.equal(q.street('Road'), s);
  for (const { a, streets = [] } of sheets) {
    const { names, roads } = JSON.parse(fs.readFileSync(`public/areas/${a}/map.json`));
    for (const o of streets) {
      for (const k of ['id', 'mr', 'en', 'line', 'say']) assert.ok(o[k], `${o.id}: ${k}`);
      const n = names.findIndex(([, en]) => en === o.road);
      assert.ok(n >= 0 && roads.some((r) => r.n === n), `${o.id}: no street of that name`);
    }
  }
});
