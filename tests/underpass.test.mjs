// Roads below the street: every underpass of the city (tools/area/underpass.mjs), measured, looked through for what was forgotten in it, and driven through with the
// whole city loaded, between its real walls. Also that nobody on the street falls in.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { City } from '../src/game/city.js';
import { Town, openNet } from '../src/game/town.js';
import { UP } from '../src/game/deck.js';
import { roofs, under } from '../src/game/weather.js';
import { Colliders } from '../src/world/colliders.js';
import { buildTile, Ground } from '../src/world/city/tile.js';
import { NEIGHBOUR } from '../src/world/city/grid.js';
import { within } from '../src/game/survey.js';
import { readMap } from '../tools/area/join.mjs';
import { makeIndex } from '../tools/area/index.mjs';

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  at = (f) => fs.readFileSync(new URL(`../public/areas/${f}`, import.meta.url)),
  maps = makeIndex().map(readMap),
  net = openNet(JSON.parse(at('net.json')), at('net.bin')),
  town = new Town(net),
  passes = [];
for (const m of maps) for (const d of town.add(m.area, m.json, m.bin).decks) if (d.roof) passes.push({ d, m });
const SQUARE = 128,
  // point s metres along the middle line and o to the right of it
  spot = (d, s, o = 0) => {
    const g = d.segs.find((q) => s <= q.s + q.l) ?? d.segs.at(-1),
      u = s - g.s;
    return [g.x + g.tx * u - g.tz * o, g.z + g.tz * u + g.tx * o];
  },
  heading = (d, s) => ((g) => Math.atan2(g.tz, g.tx))(d.segs.find((q) => s <= q.s + q.l) ?? d.segs.at(-1)),
  point = (q, i, lat = 0) => [q.x[i] - q.tz[i] * lat, q.z[i] + q.tx[i] * lat],
  lanes = (d) => net.dirs.filter((q) => q.up && d.at(...point(q, q.n >> 1))),
  deep = (d, s, o = 0) => town.height(...spot(d, s, o)) - d.height(s, o),
  each = (from, to, step, fn) => {
    for (let s = from; s <= to; s += step) fn(s);
  },
  away = (list, x, z, r) => list.filter((q) => Math.hypot(q[0] - x, q[1] - z) < r).length;
// all squares around them, as they are in the game: [the part, the square, what was built of it]
const solid = new Colliders(),
  squares = [],
  barriers = { alone: [], together: [] };
for (const m of maps) {
  const bin = m.bin.buffer.slice(m.bin.byteOffset, m.bin.byteOffset + m.bin.length),
    ground = new Ground(m.json, bin),
    goesOn = (x, z) => maps.some((o) => o !== m && within(o.json.play, x, z)); // no barricade there
  for (const t of m.json.tiles) {
    if (!passes.some(({ d: { box: b } }) => t.x < b[2] + 90 && t.x + SQUARE > b[0] - 90 && t.z < b[3] + 90 && t.z + SQUARE > b[1] - 90)) continue; // prettier-ignore
    const T = buildTile(m.json, bin, t, ground, goesOn);
    squares.push({ m, t, T });
    for (const c of T.collide) {
      c.length === 5 ? solid.segment(...c) : solid.post(...c);
      if (c.at(-1) === 'barrier') barriers.together.push(c);
    }
    for (const c of buildTile(m.json, bin, t, ground).collide) if (c.at(-1) === 'barrier') barriers.alone.push(c);
  }
}
const meets = (x, z, r, up) => {
  const l = new Set();
  solid.query(x, z, r, (nx, nz, d, o) => l.add(o.tag), up);
  return l;
};
// steers through points at up to v metres a second. Gives what happened on the way
function drive(sim, way, v, seconds = 90) {
  const P = sim.player.phys,
    log = { hits: [], step: 0, low: 1e9, high: -1e9, up: 0, names: new Set(), at: 0 };
  for (let k = 0; k < seconds * 60 && log.at < way.length - 3; k++) {
    let best = 1e9;
    for (let q = log.at; q < Math.min(way.length, log.at + 25); q++) {
      const r = Math.hypot(way[q][0] - P.x, way[q][1] - P.z);
      if (r < best) [best, log.at] = [r, q];
    }
    const to = way[Math.min(way.length - 1, log.at + 2 + Math.round(P.speed / 4))],
      { y } = sim.player,
      [x, z] = [P.x, P.z];
    sim.update(1 / 60, {
      throttle: clamp((v - P.speed) * 0.4 + 0.15, 0, 1),
      brake: clamp((P.speed - v - 0.7) * 0.25, 0, 1),
      steer: clamp(2 * wrap(Math.atan2(to[1] - P.z, to[0] - P.x) - P.h), -1, 1),
      handbrake: 0,
      nitro: 0,
    });
    assert.ok(Math.hypot(P.x - x, P.z - z) < 2, `put back on the road at ${x.toFixed(0)},${z.toFixed(0)}`);
    log.step = Math.max(log.step, Math.abs(sim.player.y - y));
    if (sim.events.some((e) => e.type === 'hit')) log.hits.push(`${P.x.toFixed(0)},${P.z.toFixed(0)}`);
    log.up += sim.world.up;
    const h = sim.player.y - town.height(P.x, P.z);
    log.low = Math.min(log.low, h);
    log.high = Math.max(log.high, h);
    if (sim.player.road) log.names.add(sim.player.road[1]);
  }
  return log;
}

// what every other test here walks over. One that was never built would not be missed there
test('the underpass from Shivaji Road to the river is there', () => {
  assert.deepEqual(passes.map(({ m }) => m.area.id), ['shivajinagar']); // prettier-ignore
  assert.ok(passes[0].d.L > 300 && passes[0].d.at(502, -771), 'the tunnel on the map lies on it');
  assert.ok(squares.length > 4 && new Set(squares.map((q) => q.m)).size > 1, 'it runs through two parts of the city');
});

for (const { d, m } of passes) {
  const [from, to, clear] = d.roof,
    [lane] = lanes(d),
    name = town.road(...point(lane, lane.n >> 1), {}, UP).name[1],
    backward = Math.abs(wrap(Math.atan2(lane.tz[2], lane.tx[2]) - heading(d, 2))) > 1.5;

  test(`${name}: no steeper than 9 %, level with the street at both feet, and high enough under its roof`, () => {
    let steep = 0,
      bend = 0;
    each(1, d.L - 1, 1, (s) => {
      const [a, b, c] = [s - 1, s, s + 1].map((v) => d.height(v));
      steep = Math.max(steep, Math.abs(b - a));
      bend = Math.max(bend, Math.abs(a + c - 2 * b));
    });
    assert.ok(steep < 0.09, `${(steep * 100).toFixed(1)} %`);
    assert.ok(steep > 0.05, 'that is no ramp');
    assert.ok(bend < 0.02, `a bend of ${bend.toFixed(3)} from one metre to the next`);
    for (const s of [0, d.L])
      for (const o of [-3, 0, 3]) assert.ok(Math.abs(deep(d, s, o)) < 0.06, `a step of ${deep(d, s, o).toFixed(2)} m at ${s.toFixed(0)}`); // prettier-ignore
    assert.ok(clear >= 4.5 && clear <= 5);
    each(from, to, 1, (s) => {
      for (const o of [-d.half, 0, d.half])
        assert.ok(
          deep(d, s, o) > clear + 0.4,
          `only ${(deep(d, s, o) - clear).toFixed(2)} m of roof at ${s.toFixed(0)}`,
        );
    });
  });

  test(`${name}: who is down there stays down, and the street above it is the street`, () => {
    each(from + 1, to - 1, 3, (s) => {
      const p = spot(d, s),
        street = town.height(...p),
        road = d.height(s);
      assert.ok(Math.abs(town.height(...p, road) - road) < 0.02, `pulled up at ${s.toFixed(0)}`);
      assert.equal(town.surface(...p, road), 2);
      assert.ok(Math.abs(town.ceiling(...p, road) - road - clear) < 0.02);
      for (const y of [street, street + 1, street - 0.3])
        assert.equal(town.height(...p, y), street, `no street at ${s}`);
      assert.equal(town.ceiling(...p, street), Infinity);
      assert.ok([1, 2].includes(town.surface(...p)), `the street above it is ${town.surface(...p)} at ${s.toFixed(0)}`);
    });
    // in the open cut there is nothing else to stand on
    for (const [a, b] of [
      [2, from - 1],
      [to + 1, d.L - 2],
    ])
      // prettier-ignore
      each(a, b, 3, (s) => {
        const p = spot(d, s);
        assert.ok(Math.abs(town.height(...p, town.height(...p)) - d.height(s)) < 0.02);
        assert.equal(town.surface(...p), 3, `a street over the cut at ${s.toFixed(0)}`);
        assert.equal(town.ceiling(...p, d.height(s)), Infinity);
      });
  });

  test(`${name}: one lane leads through it and is joined to the streets at both ends`, () => {
    assert.equal(lanes(d).length, 1);
    assert.ok(lane.one && lane.live && lane.core, 'no traffic goes through');
    assert.ok(lane.turns.length && net.dirs.some((q) => !q.up && q.turns.some((t) => t.d === lane)));
    for (let i = 0; i < lane.n; i++)
      for (const lat of [...lane.lanes, ...lane.narrow]) {
        const p = point(lane, i, clamp(lat, lane.left[i], lane.right[i]));
        if (town.deck(...p, UP))
          assert.deepEqual([...meets(...p, 0.8, true)], [], `in the lane at ${p.map(Math.round)}`);
      }
  });

  test(`${name}: walls on both sides down there, and a parapet round the open cut`, () => {
    let rims = 0;
    each(1, d.L - 1, 2, (s) => {
      const open = s < from - 1 || s > to + 1;
      for (const g of [-1, 1]) {
        const at = (o) => spot(d, s, g * o);
        if (deep(d, s, g * d.half) > 0.2)
          assert.ok(meets(...at(d.half - 0.5), 0.5, true).has('cut'), `no wall at ${s}, ${g}`);
        assert.ok(!meets(...at(d.half + 0.6), 1, true).has('wall'), 'whoever is down there does not meet the parapet');
        if (!open || deep(d, s, g * d.half) < 0.2) continue;
        assert.ok(meets(...at(d.half + 0.6), 1, false).has('wall'), `no parapet at ${s}, ${g}`);
        rims++;
      }
    });
    assert.ok(rims > 100, `${rims} places looked at`);
    for (const s of [from, to])
      each(-d.half, d.half, 1, (o) => assert.ok(meets(...spot(d, s, o), 1, false).has('wall'), `no parapet over the portal at ${s}`)); // prettier-ignore
  });

  test(`${name}: the streets beside it keep clear of its parapets`, () => {
    let seen = 0;
    for (const q of net.dirs) {
      if (q.up || !q.live) continue;
      for (let i = 0; i < q.n; i++) {
        const s = i * q.ds;
        if (s < q.t0 || s > q.e1) continue; // junctions are driven in curves
        for (const lat of [...q.lanes, ...q.narrow]) {
          const [x, z] = point(q, i, q.left ? clamp(lat, q.left[i], q.right[i]) : lat),
            b = d.box;
          if (x < b[0] - 20 || x > b[2] + 20 || z < b[1] - 20 || z > b[3] + 20) continue;
          seen++;
          const l = meets(x, z, q.lanes.includes(lat) ? 0.8 : 0.6, !!town.deck(x, z, town.height(x, z)));
          assert.ok(!l.has('wall') && !l.has('cut'), `a wall in a lane at ${x.toFixed(0)},${z.toFixed(0)}`);
        }
      }
    }
    assert.ok(seen > 300, `${seen} points looked at`);
  });

  test(`${name}: nothing was left standing in the cut, and the ground is closed up to its walls`, () => {
    const inCut = (x, z, r) => {
        const q = d.at(x, z);
        return !!q && Math.abs(q.o) < d.half - r && (q.s < from || q.s > to);
      },
      seen = {};
    for (const { t } of squares)
      for (const [what, i] of [
        ['lamp', 0],
        ['tree', 0],
        ['prop', 1],
        ['sig', 0],
        ['misc', 1],
      ])
        // prettier-ignore
        for (const q of t[what]) {
          assert.ok(!inCut(q[i], q[i + 1], 0), `a ${what} in it at ${q[i]},${q[i + 1]}`);
          seen[what] = (seen[what] ?? 0) + 1;
        }
    assert.ok(seen.lamp > 20 && seen.tree > 20 && seen.prop > 20, JSON.stringify(seen));
    let houses = 0;
    for (const { T } of squares)
      for (const [a, b, c, e, tag] of T.collide) {
        if (tag !== 'building') continue;
        houses++;
        for (const k of [0, 0.25, 0.5, 0.75, 1])
          assert.ok(!inCut(a + (c - a) * k, b + (e - b) * k, 0), `a house at ${Math.round(a)},${Math.round(b)}`);
      }
    assert.ok(houses > 20, `${houses} houses looked at`);
    // the triangles of the ground at street height
    const tris = [];
    for (const { T } of squares)
      for (const q of T.meshes)
        if (['road', 'walk', 'land'].includes(q.mat))
          for (let i = 0; i < q.i.length; i += 3)
            tris.push([0, 1, 2].map((k) => [0, 1, 2].map((c) => q.p[q.i[i + k] * 3 + c])));
    const covers = (x, z) => {
      const y = town.height(x, z);
      return tris.some((t) => {
        if (Math.min(...t.map((p) => Math.abs(p[1] - y))) > 1.5) return false;
        const e = [0, 1, 2].map((k) => {
          const [a, b] = [t[k], t[(k + 1) % 3]];
          return (b[0] - a[0]) * (z - a[2]) - (b[2] - a[2]) * (x - a[0]);
        });
        return e.every((v) => v >= -1e-3) || e.every((v) => v <= 1e-3);
      });
    };
    each(2, d.L - 2, 1, (s) => {
      const open = s < from - 1 || s > to + 1;
      if (Math.min(Math.abs(s - from), Math.abs(s - to)) <= 1) return; // at the portals
      for (const g of [-1, 1])
        assert.ok(covers(...spot(d, s, g * (d.half - 0.02))), `a hole beside the wall at ${s}, ${g}`);
      if (open && deep(d, s) > 2)
        for (const o of [-3, 0, 3]) assert.ok(!covers(...spot(d, s, o)), `ground over the cut at ${s}`);
      if (!open) for (const o of [-3, 0, 3]) assert.ok(covers(...spot(d, s, o)), `a hole in the roof at ${s}`);
    });
  });

  test(`${name}: no barricade is left on it once both parts are there`, () => {
    const near = (l) =>
      l.filter((c) => [0, 0.25, 0.5, 0.75, 1].some((k) => d.at(c[0] + (c[2] - c[0]) * k, c[1] + (c[3] - c[1]) * k)));
    assert.ok(near(barriers.alone).length > 0, 'the older part alone ends here, behind bars');
    assert.equal(near(barriers.together).length, 0);
  });

  for (const v of [6, 14, 20])
    test(`${name}: driven through at ${v * 3.6} km/h, from the street before it to the one behind it`, () => {
      const before = net.dirs.find((q) => !q.up && q.turns.some((t) => t.d === lane && Math.abs(t.turn) < 0.5)),
        after = lane.turns.find((t) => !t.d.up && Math.abs(t.turn) < 0.5)?.d,
        way = [];
      assert.ok(before && after, 'nothing leads straight into it or out of it');
      for (const q of [before, lane, after])
        for (let i = 0; i < q.n; i++) {
          const s = i * q.ds;
          if ((q === before && s < q.L - 40) || (q === after && s > 40) || s < q.t0 || s > q.e1) continue;
          way.push(point(q, i));
        }
      const sim = new City(town, solid, { seed: 3, density: 0 });
      sim.place(...way[0], Math.atan2(way[3][1] - way[0][1], way[3][0] - way[0][0]));
      assert.equal(sim.world.up, false);
      const r = drive(sim, way, v);
      assert.ok(r.at >= way.length - 3, `came only to point ${r.at} of ${way.length}`);
      assert.deepEqual(r.hits, [], 'hit something');
      assert.ok(r.low < -5 && r.low > -6.5, `${r.low.toFixed(1)} m under the street`);
      assert.ok(r.high < 0.2, `${r.high.toFixed(2)} m above the street`);
      assert.ok(r.step < (v * 0.09) / 60 + 0.05, `a step of ${r.step.toFixed(2)} m`);
      assert.ok(r.up > 60 && !sim.world.up, 'down in it, and out again at the end');
      assert.ok(r.names.has(name), [...r.names].join());
    });

  test(`${name}: a fast car on the street does not get over the parapet, and one down there not out of the cut`, () => {
    let tried = 0;
    for (const s of [20, 50, 90, to + 15, to + 50, d.L - 20])
      for (const g of [-1, 1])
        for (const turn of [0.5, 1.2]) {
          // from the street, towards it
          const sim = new City(town, solid, { seed: 3, density: 0 }),
            P = sim.player.phys,
            go = (x, z, h, up) => {
              sim.place(x, z, h, up);
              P.vx = Math.cos(h) * 30;
              P.vz = Math.sin(h) * 30;
            },
            held = { throttle: 1, brake: 0, steer: 0, handbrake: 0, nitro: 1 },
            p = spot(d, s, g * (d.half + 2.2));
          if (town.surface(...p) === 3 || meets(...p, 1, false).size) continue; // no room for a car there
          tried++;
          go(...p, heading(d, s) - g * turn, false);
          for (let k = 0; k < 90; k++) {
            sim.update(1 / 60, held);
            const q = d.at(P.x, P.z);
            if (q && (q.s < 14 || q.s > d.L - 14)) break; // past the end of the parapet, where anybody may drive in
            assert.ok(!sim.world.up, `fell in at ${s.toFixed(0)}, ${g}, ${turn}`);
          }
          go(...spot(d, s), heading(d, s) + g * turn, true);
          assert.ok(sim.world.up);
          for (let k = 0; k < 60; k++) {
            sim.update(1 / 60, held);
            const q = d.at(P.x, P.z);
            if (!q || q.s < 14 || q.s > d.L - 14) {
              assert.ok(!q || Math.abs(q.o) < d.half, 'left it beside its end');
              break;
            }
            assert.ok(
              sim.world.up && Math.abs(q.o) < d.half - 0.5,
              `through the wall at ${s.toFixed(0)}, ${g}, ${turn}`,
            );
          }
        }
    assert.ok(tried >= 12, `only ${tried} places tried`);
  });

  test(`${name}: a new start in it stays down there, and one above it on the street`, () => {
    const s = (from + to) / 2,
      sim = new City(town, solid, { seed: 3, density: 0 }),
      P = sim.player.phys,
      height = () => sim.player.y - town.height(P.x, P.z);
    sim.place(...spot(d, s), heading(d, s) + (backward ? Math.PI : 0), true);
    assert.ok(sim.world.up && height() < -5, `${height()}`);
    sim.respawn();
    assert.ok(sim.world.up && height() < -5, `put back at ${height().toFixed(1)}`);
    sim.place(...spot(d, s), heading(d, s), false);
    for (let k = 0; k < 60; k++) sim.update(1 / 60, { throttle: 0, brake: 1, steer: 0, handbrake: 0, nitro: 0 });
    assert.ok(!sim.world.up && Math.abs(height()) < 0.3);
  });

  test(`${name}: it does not rain under the roof, and it does before it`, () => {
    const all = roofs(m.json),
      wet = (s, y) => !under(all, spot(d, s)[0], y, spot(d, s)[1]);
    each(from + 2, to - 2, 5, (s) => {
      assert.ok(!wet(s, d.height(s) + 1), `wet at ${s}`);
      assert.ok(wet(s, town.height(...spot(d, s)) + 1), `dry on the street above at ${s}`);
    });
    for (const s of [from - 6, to + 6, 20]) assert.ok(wet(s, d.height(s) + 1), `dry in the open at ${s}`);
  });

  test(`${name}: traffic on both levels, and nobody above waits for who is below`, () => {
    const sim = new City(town, solid, { seed: 11, density: 1.6 }),
      s = (from + to) / 2;
    sim.place(...spot(d, s, d.half - 1.6), heading(d, s) + (backward ? Math.PI : 0), true);
    let down = 0,
      above = 0,
      slow = 0;
    for (let k = 0; k < 60 * 45; k++) {
      sim.update(1 / 60, { throttle: 0, brake: 1, steer: 0, handbrake: 1, nitro: 0 });
      if (k % 30) continue;
      for (const t of sim.traffic) {
        if (!t.d) continue;
        const q = town.deck(t.x, t.z, UP),
          street = town.height(t.x, t.z);
        if (t.d.up && q?.deck === d) {
          down++;
          assert.ok(Math.abs(t.y - q.y) < 0.4, `a ${t.kind} ${(t.y - q.y).toFixed(1)} m off the road down there`);
        } else if (!t.d.up && Math.hypot(t.x - sim.player.phys.x, t.z - sim.player.phys.z) < 60) {
          above++;
          assert.ok(Math.abs(t.y - street) < 0.4, `a ${t.kind} ${(t.y - street).toFixed(1)} m off the street`);
          slow += t.cause === 2; // PLAYER
        }
      }
    }
    assert.ok(down > 10, `only ${down} sightings in it`);
    assert.ok(above > 20, `only ${above} sightings above it`);
    assert.equal(slow, 0, `${slow} of ${above} on the street waited for the player below`);
  });
}

test('both parts know the same height where the underpass goes from one to the other', () => {
  let seen = 0;
  for (const { d } of passes)
    each(0, d.L, 5, (s) => {
      const p = spot(d, s, d.half + 1),
        own = town.parts.filter(
          (q) => q.surface(...p) && p[0] > q.box.x0 && p[0] < q.box.x1 && p[1] > q.box.z0 && p[1] < q.box.z1,
        );
      if (!own.some((q) => q.surface(...p) === NEIGHBOUR)) return;
      const h = own.map((q) => q.height(...p));
      seen += h.length > 1;
      assert.ok(Math.max(...h) - Math.min(...h) < 0.05, `${h.map((v) => v.toFixed(2))} at ${s}`);
    });
  assert.ok(seen > 20, `${seen} places compared`);
});
