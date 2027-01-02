// Underpasses to drive through ("underpasses" in area.json): two open cuts with a ramp each, and a roof between them that carries the streets above.
// For the builder one is a flyover that goes down instead of up, so it gives the same things as flyovers() in flyover.mjs, and its lane leaves the street and joins
// it again in the same way. Besides those: `holes`, where there is no ground. In the game the road down there is a Deck with a `roof` (src/game/deck.js), and the
// model is `underpass` in tools/landmarks/parts/i.js. The ground is cut at the very end of the build, also in an older part that the underpass reaches into.
// { name, ways, rows, p, half, roof, board }
//   ways   numbers of the ways on the map that run through it, the tunnel too: they carry no traffic on the ground. Each one-way line of them becomes a lane.
//   rows   as for a flyover
//   p      the middle line from foot to foot, [[x, z], ...]; half: half its width, walls included
//   roof   [from, to], metres along: where it is covered. The road climbs and falls outside of it, so what is left before and after it says how steep that gets
//   board  the lines over the way in: [name, name, height], keys in tools/landmarks/texts.json
import fs from 'node:fs';
import { ROOT, readArea } from './world.mjs';
import { lineOf } from './flyover.mjs';
const STEP = 4, // metres between two points of the line
  CLEAR = 4.7, // from the road to the ceiling
  DEEP = 5.6, // from the street above to the road
  SLAB = 0.45, // the roof is at least so thick
  EVEN = 24, // metres in which the road goes over from the cross slope of the street to a level one
  EDGE = 0.1, // the ground reaches so far under the wall at the edge
  LIP = 0.25; // metres in from a foot where the hole begins
const lerp = (a, b, k) => a + (b - a) * k,
  soft = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  },
  r2 = (v) => Math.round(v * 100) / 100;
// Those of the whole city. by: the part that builds it
export const everyUnderpass = () =>
  fs
    .readdirSync(new URL('areas/', ROOT), { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .flatMap((d) => readArea(d.name).underpasses.map((f) => ({ ...f, by: d.name })));
export function underpasses(list, ground) {
  return list.map((f) => {
    const { L, at, where, spot } = lineOf(f.p),
      n = Math.round(L / STEP),
      S = (i) => (L * i) / n,
      [first, last] = [Math.floor((f.roof[0] * n) / L), Math.ceil((f.roof[1] * n) / L)], // its portals stand at points of the line
      roof = [S(first), S(last)],
      flat = Array.from({ length: n + 1 }, (_, i) => ground(...at(S(i)).q)),
      // the ground without its small bumps
      base = flat.map((_, i) => {
        const k = Math.min(8, i, n - i),
          l = flat.slice(i - k, i + k + 1);
        return l.reduce((a, b) => a + b, 0) / l.length;
      }),
      top = base.map((v, i) => v - DEEP * Math.min(soft(S(i) / roof[0]), soft((L - S(i)) / (L - roof[1])))),
      // how much it climbs for each metre to the right: at its feet as much as the street
      tilt = top.map((_, i) => {
        const d = S(i),
          k = 1 - soft(Math.min(d, L - d) / EVEN);
        return k && (k * (ground(...spot(d, f.half)) - ground(...spot(d, -f.half)))) / (2 * f.half);
      }),
      block = (a, b, w) => {
        const d = [a, ...Array.from({ length: n + 1 }, (_, i) => S(i)).filter((v) => v > a + 0.01 && v < b - 0.01), b];
        return [...d.map((v) => spot(v, w)), ...d.reverse().map((v) => spot(v, -w))];
      };
    let known;
    if (first < 5 || last > n - 5) throw new Error(`${f.name}: no room for a ramp before or after its roof`);
    return {
      ...f,
      L,
      at,
      where,
      spot,
      deck: {
        p: f.p.flat().map(r2),
        half: f.half,
        top: top.map(r2),
        tilt: tilt.map((v) => Math.round(v * 1e4) / 1e4),
        roof: [...roof.map(r2), CLEAR],
      },
      ramps: [block(0, roof[0], f.half), block(roof[1], L, f.half)], // the open cuts: no street on the ground, no tree and no parked car here
      holes: [block(LIP, roof[0], f.half - EDGE), block(roof[1], L - LIP, f.half - EDGE)],
      walls: roof,
      // the numbers of all points of the map that its ways run through
      nodes: (ways) => (known ??= new Set(ways.filter((w) => f.ways.includes(w.id)).flatMap((w) => w.nodes))),
      // only where its own ground is known, so the part that builds it asks
      check() {
        for (let i = first; i <= last; i++)
          for (const o of [-f.half, 0, f.half]) {
            const q = spot(S(i), o),
              thick = ground(...q) - top[i] - CLEAR;
            if (thick < SLAB)
              throw new Error(`${f.name}: its roof is only ${r2(thick)} m thick at x ${r2(q[0])}, z ${r2(q[1])}`);
          }
      },
      height: (d) => {
        const i = Math.max(0, Math.min(n - 1, Math.floor((d / L) * n)));
        return lerp(top[i], top[i + 1], Math.max(0, Math.min(1, (d / L) * n - i)));
      },
      pieces() {
        const out = [],
          SIZE = 24,
          side = (i) => spot(S(i), 0).map(r2);
        for (let i = 0; i < n; i += SIZE) {
          const to = Math.min(n, i + SIZE),
            ids = Array.from({ length: Math.min(n, to + 1) - i + 1 }, (_, k) => i + k), // one point more, so that no crack shows in a bend
            c = at((S(i) + S(to)) / 2);
          out.push({
            k: 'underpass',
            x: r2(c.q[0]),
            z: r2(c.q[1]),
            h: r2(Math.atan2(c.t[1], c.t[0])),
            half: f.half,
            p: ids.flatMap(side),
            ...(i ? { before: side(i - 1) } : {}),
            top: ids.map((k) => r2(top[k])),
            ...(ids.some((k) => tilt[k]) ? { tilt: ids.map((k) => Math.round(tilt[k] * 1e4) / 1e4) } : {}),
            n: to - i, // pieces of the line that are its own
            roof: [first - i, last - i, CLEAR],
            ...(i ? {} : { foot: 1 }),
            ...(to < n ? {} : { end: 1 }),
            ...(f.board ? { board: f.board } : {}),
            ways: this.lanes?.map((l) => l.g) ?? [], // 1: a lane that runs along the line, -1: one that comes back
          });
        }
        return out;
      },
    };
  });
}
