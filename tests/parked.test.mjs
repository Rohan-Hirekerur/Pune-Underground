// A car that stands in the street, such as during the slow shots (src/game/idle.js): the traffic gets past it, waits for its turn, turns round, but never queues up behind it (#85).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { City, signalState } from '../src/game/city.js';
import { Town, openNet } from '../src/game/town.js';
import { Colliders } from '../src/world/colliders.js';
import { readMap } from '../tools/area/join.mjs';
import { makeIndex } from '../tools/area/index.mjs';

const at = (f) => fs.readFileSync(new URL(`../public/areas/${f}`, import.meta.url)),
  net = openNet(JSON.parse(at('net.json')), at('net.bin')),
  town = new Town(net),
  DT = 1 / 30,
  PLAYER = 2, // what holds a vehicle up, `root` in city.js
  still = { throttle: 0, brake: 0, steer: 0, handbrake: 0, nitro: 0 };
for (const m of makeIndex().map(readMap)) town.add(m.area, m.json, m.bin);
// streets by what they are like, the longest of their kind: the map is rebuilt now and then
const find = (f) => net.dirs.filter((d) => d.live && !d.slim && f(d)).sort((a, b) => b.L - a.L)[0],
  old = (d) => d.area === 'deccan' && d.core,
  PLACES = {
    'JM Road': find((d) => old(d) && d.one && d.imp === 0 && d.hw > 6.5 && d.stop),
    'a one-way street with three lanes': find(
      (d) => d.one && !d.up && d.lanes.length === 3 && d.hw > 5.8 && d.hw < 6.2,
    ),
    'a two-way street': find((d) => old(d) && !d.one && d.imp === 1 && d.hw > 4),
    'a lane': find((d) => old(d) && !d.one && d.imp === 2 && d.hw > 3),
    'a bridge': find((d) => d.up && !d.one && d.hw > 5),
  },
  ONE = find((d) => d.up && d.one && d.hw < 3); // a bridge with one lane and no way back
// the car at the point s of a road, in one of its lanes, or across it
const stand = (d, { seed = 1, density = 1, s = d.L * 0.45, lane = 0, turn = 0 } = {}) => {
    const i = Math.min(d.n - 1, Math.round(s / d.ds)),
      lat = d.lanes[lane],
      c = new City(town, new Colliders(), { seed, density });
    c.place(d.x[i] - d.tz[i] * lat, d.z[i] + d.tx[i] * lat, Math.atan2(d.tz[i], d.tx[i]) + turn, d.up);
    return c;
  },
  // where a vehicle is as seen along the road under the car: [ahead, to the right]
  seen = (c, t, d, s) => {
    const p = c.player.phys,
      i = Math.min(d.n - 1, Math.round(s / d.ds)),
      dx = t.x - p.x,
      dz = t.z - p.z;
    return [dx * d.tx[i] + dz * d.tz[i], dz * d.tx[i] - dx * d.tz[i]];
  },
  inside = (a, b) => {
    let m = 1e9;
    for (const p of [a, b])
      for (const q of [0, Math.PI / 2]) {
        const ux = Math.cos(p.h + q),
          uz = Math.sin(p.h + q),
          R = (o) =>
            o.half * Math.abs(Math.cos(o.h) * ux + Math.sin(o.h) * uz) +
            o.wide * Math.abs(-Math.sin(o.h) * ux + Math.cos(o.h) * uz);
        m = Math.min(m, R(a) + R(b) - Math.abs((b.x - a.x) * ux + (b.z - a.z) * uz));
      }
    return m;
  };
// Lets the city run around the standing car and notes what the traffic makes of it
function watch(c, d, seconds, s = d.L * 0.45) {
  const r = { longest: 0, queue: 0, by: 0, came: 0, close: 0, honks: new Map(), hits: 0, wedged: 0, deep: 0, gone: 0 },
    wait = new Map(),
    was = new Map(),
    over = new Map(),
    T = c.traffic;
  for (let k = 0; k < seconds / DT; k++) {
    c.update(DT, still);
    let queue = 0;
    for (const e of c.events) {
      if (e.type === 'honk') r.honks.set(e.who, (r.honks.get(e.who) ?? 0) + 1);
      if (e.type === 'hit') r.hits++;
    }
    for (const t of T) {
      const o = was.get(t),
        [a, b] = seen(c, t, d, s),
        far = Math.hypot(a, b);
      if (!t.d || (o && Math.hypot(t.x - o.x, t.z - o.z) > 2)) {
        if (o?.far < 60) r.gone++;
        [wait, was].forEach((m) => m.delete(t));
        if (!t.d) continue;
      }
      const level = Math.abs(t.y - c.player.y) < 3,
        side = !level || Math.abs(b) > d.hw + 2 || Math.abs(a) > 30 ? 0 : Math.sign(a) * (Math.abs(a) > 4);
      if (side && o?.side && side !== o.side) r.by++;
      if (side && !o?.side) r.came++;
      was.set(t, { x: t.x, z: t.z, far, side: side || (Math.abs(a) < 30 && o?.side) || 0 });
      if (!level) continue;
      if (t.v < 0.5 && t.root === PLAYER) {
        queue++;
        wait.set(t, (wait.get(t) ?? 0) + DT);
        r.longest = Math.max(r.longest, wait.get(t));
      } else if (t.v > 1) wait.delete(t);
      if (c.time > 15 && t.v < 0.3 && Math.abs(b) < 4 && a > -4 - t.half && a < 8 + t.half) r.close += DT;
      if (far < 9) r.deep = Math.max(r.deep, inside(t, { ...c.body, half: 2.2, wide: 0.9 }));
    }
    r.queue = Math.max(r.queue, queue);
    if (k % 6 === 0)
      for (let i = 0; i < T.length; i++)
        for (let j = i + 1; j < T.length; j++) {
          const a = T[i],
            b = T[j];
          if (!a.d || !b.d || Math.abs(a.x - b.x) + Math.abs(a.z - b.z) > 13 || Math.abs(a.y - b.y) > 3) continue;
          if (Math.hypot(a.x - c.player.phys.x, a.z - c.player.phys.z) > 100) continue; // what happens at junctions far away has nothing to do with the car: city.test.mjs
          const key = i * 100 + j,
            m = inside(a, b) > 0.5 ? (over.get(key) ?? 0) + 6 * DT : 0;
          over.set(key, m);
          r.wedged = Math.max(r.wedged, m);
        }
  }
  r.honked = Math.max(0, ...r.honks.values());
  return r;
}
for (const [name, d] of Object.entries(PLACES))
  test(`five minutes in the way on ${name}: everybody gets past`, () => {
    let by = 0;
    for (const density of [0.5, 1]) {
      const c = stand(d, { density }),
        { x, z } = c.player.phys,
        r = watch(c, d, 300),
        say = `${name}, density ${density}: ${JSON.stringify({ ...r, honks: r.honks.size })}`;
      console.log(`  ${say}`);
      assert.ok(r.longest < 15, `somebody stood behind it for ${r.longest.toFixed(0)} s. ${say}`);
      assert.ok(r.queue < 6 && r.close < 20, say);
      assert.ok(r.honked <= 1, `one honk is enough. ${say}`);
      assert.ok(r.wedged < 0.75 && r.deep < 0.1 && !r.hits, `into each other or into the car. ${say}`);
      assert.equal(r.gone, 0, `taken away in plain sight. ${say}`);
      assert.deepEqual([c.player.phys.x, c.player.phys.z], [x, z], 'the car was moved');
      by += r.by;
    }
    assert.ok(by > 8, `only ${by} came by: nothing was tested`);
  });
test('a car right across a lane: whoever has no room turns round', () => {
  const d = PLACES['a lane'],
    r = watch(stand(d, { turn: Math.PI / 2 }), d, 300);
  assert.ok(r.longest < 15 && r.queue < 6 && !r.hits && r.deep < 0.1 && r.wedged < 0.75, JSON.stringify(r));
  assert.ok(r.came > 5, `only ${r.came} came: nothing was tested`);
});
test('where there is neither room nor a way back, no more of them come, and those who wait are gone after a cut', () => {
  const c = stand(ONE),
    r = watch(c, ONE, 200);
  assert.ok(r.queue > 0 && r.queue < 7, `${r.queue} wait`);
  const waits = () => c.traffic.filter((t) => t.d && t.root === PLAYER && t.v < 0.3 && t.stuck > 8).length;
  assert.ok(waits() > 0, 'nobody waits: nothing was tested');
  c.tidy();
  for (let k = 0; k < 5; k++) c.update(DT, still);
  assert.equal(waits(), 0);
  assert.equal(c.crowded(), false);
});
test('at a red signal the car is part of the queue, and nobody overtakes it into the junction', () => {
  let stood = 0;
  for (const d of [PLACES['JM Road'], find((q) => old(q) && !q.one && q.stop && q.hw > 3 && q.L > 50)]) {
    const s = d.stop.line - 3.4;
    for (const seed of [1, 2, 3, 4]) {
      const c = new City(town, new Colliders(), { seed }),
        red = () => signalState(d.stop.sig, d.stop.k, c.time).state === 'red';
      while (red()) c.update(DT, still);
      while (!red()) c.update(DT, still);
      const i = Math.min(d.n - 1, Math.round(s / d.ds));
      c.place(d.x[i] - d.tz[i] * d.lanes[0], d.z[i] + d.tx[i] * d.lanes[0], Math.atan2(d.tz[i], d.tx[i]));
      const was = new Map();
      for (let k = 0; k < 5; k++) c.update(DT, still);
      for (; red();) {
        c.update(DT, still);
        assert.ok(c.still < 0.1, 'it counts as parked');
        for (const t of c.traffic) {
          if (t.d !== d || t.seg) {
            was.delete(t);
            continue;
          }
          const q = d.stop.line - t.s - t.half;
          assert.ok(!(was.get(t) > 0.1 && q < -0.5), `${t.kind} drove on past the car, on red`);
          if (!d.one) assert.ok(t.lat + t.wide < 0.2, `${t.kind} is on the wrong side of the road`);
          was.set(t, Math.max(q, was.get(t) ?? -1e9));
        }
      }
      stood += c.traffic.filter((t) => t.d === d && t.v < 1 && t.s < s && t.s > s - 40).length;
    }
  }
  assert.ok(stood > 4, `only ${stood} waited there: nothing was tested`);
});
test('when the car drives off, whoever is beside it finishes passing, and nobody is hit', () => {
  let passed = 0;
  for (const name of ['a two-way street', 'a bridge'])
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const d = PLACES[name],
        c = stand(d, { seed }),
        p = c.player.phys,
        s = d.L * 0.45,
        beside = () =>
          c.traffic.find((t) => t.d === d && !t.seg && t.lat + t.wide > 0.1 && Math.abs(seen(c, t, d, s)[0]) < 4);
      let t = null;
      for (let k = 0; k < 90 / DT && !t; k++) {
        c.update(DT, still);
        t = beside();
      }
      if (!t) continue;
      passed++;
      let on = s;
      for (let k = 0; k < 6 / DT; k++) {
        on += p.speed * DT;
        const i = Math.min(d.n - 1, Math.round((on + 7) / d.ds)),
          x = d.x[i] - d.tz[i] * d.lanes[0],
          z = d.z[i] + d.tx[i] * d.lanes[0],
          turn = Math.atan2(z - p.z, x - p.x) - p.h;
        c.update(DT, {
          ...still,
          throttle: p.speed < 7 ? 0.5 : 0,
          steer: Math.max(-1, Math.min(1, 2 * Math.atan2(Math.sin(turn), Math.cos(turn)))),
        });
        assert.ok(
          !c.events.some((e) => e.type === 'hit'),
          `${name}, traffic ${seed}: ${t.kind} and the car hit each other`,
        );
      }
      assert.ok(on > s + 15, `${name}: the car came only ${(on - s).toFixed(0)} m`);
      // others may come up on his left first
      const back = () => t.d !== d || t.seg || t.lat + t.wide < 0.3;
      for (let k = 0; k < 15 / DT && !back(); k++) c.update(DT, { ...still, brake: p.speed > 0.5 ? 0.4 : 0 });
      assert.ok(back(), `${name}, traffic ${seed}: ${t.kind} stays on the wrong side`);
    }
  assert.ok(passed > 4, `only ${passed} were passing: nothing was tested`);
});
