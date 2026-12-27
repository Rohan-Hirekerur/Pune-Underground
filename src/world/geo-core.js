const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = (v) => {
    const l = Math.hypot(v[0], v[1], v[2]) || 1;
    return [v[0] / l, v[1] / l, v[2] / l];
  };
// Thin parts, such as posts, wires, railings and lamps, say so in one number for each corner, so that the shader can keep them from getting thinner than a pixel far away (toneMaterial in
// src/world/city/materials.js): half their thickness in 50 steps, and which way leads out of the part. 0: along the normal. 1 to 4: also to the left or right
// of the normal, and down or up, for the flat sides of a box. It fits into the free fourth byte of the normal, -125 to 125, and 0 stands for parts that are not thin.
export const THIN = { least: 0.006, step: 1.085, most: 0.33 };
export const thinness = (r, way = 0) => {
  if (!(r > 0 && r < THIN.most)) return 0;
  const k = 1 + way + 5 * Math.max(0, Math.min(49, Math.round(Math.log(r / THIN.least) / Math.log(THIN.step))));
  return k > 125 ? k - 251 : k;
};
// The same for a corner p of a flat side with the normal n. r: half the thickness of the part, m: its middle
export const thinAt = ([r, m], n, p) =>
  thinness(
    r,
    Math.abs(n[1]) > 0.5 ? 0 : 1 + ((p[2] - m[2]) * n[0] > (p[0] - m[0]) * n[2] ? 1 : 0) + (p[1] > m[1] ? 2 : 0),
  );
// A box as a thin part, from its half sizes and its middle: [half the thickness, middle], or nothing. Only rods and small things. A plate, such as the back of a road board, has to stay as
// thin as it is, or it would come out in front of what hangs on it.
export const rod = (a, b, c, mid) => {
  const least = Math.min(a, b, c);
  if (least < THIN.most && a + b + c - least - Math.max(a, b, c) <= 0.2) return [least, mid];
};
// The triangles of a box with soft edges: 6 sides, 12 strips along the edges, 8 corners, each as [side, corner] three times, turned so that they are seen from outside
const SOFT = (() => {
  const out = [],
    P = ([f, c]) => [0, 1, 2].map((k) => (c >> k & 1 ? 1 : -1) * (k === f >> 1 ? 1 : 0.8)), // prettier-ignore
    add = (a, b, c) => {
      const [p, q, r] = [a, b, c].map(P),
        n = cross(q.map((v, i) => v - p[i]), r.map((v, i) => v - p[i])), // prettier-ignore
        o = n[0] * (p[0] + q[0] + r[0]) + n[1] * (p[1] + q[1] + r[1]) + n[2] * (p[2] + q[2] + r[2]);
      out.push(o > 0 ? [a, b, c] : [a, c, b]);
    },
    four = (a, b, c, d) => (add(a, b, c), add(a, c, d));
  for (let f = 0; f < 6; f++) {
    const [u, v] = [0, 1, 2].filter((a) => a !== f >> 1),
      base = (f & 1) << (f >> 1);
    four(...[0, 1 << u, (1 << u) | (1 << v), 1 << v].map((c) => [f, base | c]));
  }
  for (let a = 0; a < 3; a++)
    for (let b = a + 1; b < 3; b++)
      for (const i of [0, 1])
        for (const j of [0, 1]) {
          const base = (i << a) | (j << b),
            on = 1 << (3 - a - b);
          four([a * 2 + i, base], [a * 2 + i, base | on], [b * 2 + j, base | on], [b * 2 + j, base]);
        }
  for (let c = 0; c < 8; c++) add(...[0, 1, 2].map((k) => [k * 2 + ((c >> k) & 1), c]));
  return out;
})();
// Collects quads and triangles with any set of attributes. No three.js here, so workers can use it.
export class GeoCore {
  constructor(extra = {}) {
    this.pos = [];
    this.nor = [];
    this.uv = [];
    this.idx = [];
    this.thin = []; // thinness of each corner
    this.list = Object.entries(extra).map(([k, n]) => ({ k, n, d: [] })); // the same as in extra, but quicker to go through
    this.extra = Object.fromEntries(this.list.map((e) => [e.k, e]));
    this.n = 0;
  }
  v(p, n, uv, ex = {}, thin = 0) {
    this.pos.push(p[0], p[1], p[2]);
    this.nor.push(n[0], n[1], n[2]);
    this.uv.push(uv[0], uv[1]);
    this.thin.push(thin);
    for (const { k, n: many, d } of this.list) {
      const x = ex[k];
      if (many === 1) d.push(x === undefined ? 0 : x);
      else for (let i = 0; i < many; i++) d.push(x === undefined ? 0 : x[i]);
    }
    return this.n++;
  }
  // corners counter-clockwise when seen from the front. part: [half the thickness, middle] of a thin part that this is a side of
  quad(a, b, c, d, uvs, ex, n, part) {
    if (!n) {
      const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
        w = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
      n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const L = Math.hypot(n[0], n[1], n[2]) || 1;
      n = [n[0] / L, n[1] / L, n[2] / L];
    }
    const thin = (p) => (part ? thinAt(part, n, p) : 0),
      i = this.v(a, n, uvs[0], ex, thin(a));
    this.v(b, n, uvs[1], ex, thin(b));
    this.v(c, n, uvs[2], ex, thin(c));
    this.v(d, n, uvs[3], ex, thin(d));
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
    return this;
  }
  // box at centre c, half sizes h, with ground-plane axis t = [tx, tz]. soft: how many metres its edges are rounded off. The strips between the sides use the corners of the sides,
  // so the light runs smoothly round the edge and a soft box needs no more corners than a hard one
  box(c, h, t = [1, 0], ex, skip = '', soft = 0) {
    if (soft > 0) return this.soft(c, h, t, ex, skip, soft);
    const r = [-t[1], t[0]],
      P = (a, b, d) => [
        c[0] + t[0] * h[0] * a + r[0] * h[2] * d,
        c[1] + h[1] * b,
        c[2] + t[1] * h[0] * a + r[1] * h[2] * d,
      ],
      U = (w, v) => [
        [0, 0],
        [w, 0],
        [w, v],
        [0, v],
      ];
    const L = h[0] * 2,
      H = h[1] * 2,
      W = h[2] * 2,
      part = rod(...h, c);
    this.quad(P(-1, -1, 1), P(1, -1, 1), P(1, 1, 1), P(-1, 1, 1), U(L, H), ex, undefined, part);
    this.quad(P(1, -1, -1), P(-1, -1, -1), P(-1, 1, -1), P(1, 1, -1), U(L, H), ex, undefined, part);
    this.quad(P(1, -1, 1), P(1, -1, -1), P(1, 1, -1), P(1, 1, 1), U(W, H), ex, undefined, part);
    this.quad(P(-1, -1, -1), P(-1, -1, 1), P(-1, 1, 1), P(-1, 1, -1), U(W, H), ex, undefined, part);
    this.quad(P(-1, 1, 1), P(1, 1, 1), P(1, 1, -1), P(-1, 1, -1), U(L, W), ex, undefined, part);
    if (!skip.includes('b'))
      this.quad(P(-1, -1, -1), P(1, -1, -1), P(1, -1, 1), P(-1, -1, 1), U(L, W), ex, undefined, part);
    return this;
  }
  soft(c, h, t, ex, skip, soft) {
    const r = [-t[1], t[0]],
      e = Math.min(soft, ...h.map((v) => v * 0.8)),
      open = skip.includes('b'), // it stands on something: straight down to the foot
      axes = [
        [t[0], 0, t[1]],
        [0, 1, 0],
        [r[0], 0, r[1]],
      ],
      id = []; // [side][corner]: side 0 to 5 = -x +x -y +y -z +z, corner = a bit for each axis
    for (let f = 0; f < 6; f++) {
      const k = f >> 1,
        s = f & 1 ? 1 : -1;
      id.push([]);
      if (open && f === 2) continue;
      const n = axes[k].map((v) => v * s),
        [u, v] = [0, 1, 2].filter((a) => a !== k);
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        // prettier-ignore
        const q = [0, 0, 0];
        q[k] = h[k] * s;
        for (const [ax, on] of [[u, a], [v, b]]) q[ax] = (on ? 1 : -1) * (h[ax] - (open && ax === 1 && !on ? 0 : e)); // prettier-ignore
        const p = [0, 1, 2].map((d) => c[d] + axes[0][d] * q[0] + axes[1][d] * q[1] + axes[2][d] * q[2]),
          flat = k === 1 ? [q[0] + h[0], q[2] + h[2]] : [k === 0 ? q[2] + h[2] : q[0] + h[0], q[1] + h[1]];
        id[f][((k === 0 ? f & 1 : u === 0 ? a : 0) << 0) | ((k === 1 ? f & 1 : u === 1 ? a : v === 1 ? b : 0) << 1) | ((k === 2 ? f & 1 : v === 2 ? b : 0) << 2)] = this.v(p, n, flat, ex); // prettier-ignore
      }
    }
    for (const [f, ...q] of SOFT) {
      if (open && [f, ...q].some((x) => x[0] === 2)) continue;
      this.idx.push(...[f, ...q].map(([side, corner]) => id[side][corner]));
    }
    return this;
  }
  // A profile drawn along a line on the ground, such as a ledge or a parapet round a house. line: from edge() in src/world/city/facade.js, prof: its sides from the bottom outside over the top,
  // each [[out, up], [out, up]]; where one ends beside the beginning of the next, a strip joins them softly. shown(k): is the piece after point k drawn?
  drawn(line, y, prof, ex, shown = () => true, closed = false) {
    const n = line.length,
      row = prof.length * 2,
      on = line.map((q, k) => k + (closed ? 0 : 1) < n && !q.hard && shown(k)),
      first = [], // of each point of the line, the number of its first corner. Points beside nothing get none
      up = prof.map(([a, b]) => {
        const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        return [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; // out, up
      });
    line.forEach((q, i) => {
      if (!on[i] && !on[(i + n - 1) % n]) return;
      first[i] = this.n;
      prof.forEach((side, k) => {
        for (const [o, v] of side)
          this.v(
            [q.x + q.mx * o, y + v, q.z + q.mz * o],
            [q.nx * up[k][0], up[k][1], q.nz * up[k][0]],
            [q.s, y + v],
            ex,
          );
      });
    });
    for (let k = 0; k < n; k++) {
      if (!on[k]) continue;
      const m = (k + 1) % n;
      for (let a = 0; a + 1 < row; a++) {
        const [p, q, u, w] = [first[k] + a, first[m] + a, first[k] + a + 1, first[m] + a + 1];
        const from = prof[a >> 1][a & 1],
          to = prof[(a + 1) >> 1][(a + 1) & 1];
        if (a & 1 && Math.hypot(to[0] - from[0], to[1] - from[1]) < 1e-4) continue; // a hard edge
        this.idx.push(p, w, q, p, u, w);
      }
    }
    return this;
  }
  // the end of such a profile, flat. at: a point of the line, way: 1 looks on along the line, -1 back
  capped(q, y, prof, ex, way) {
    const pts = prof.flat(),
      n = [-q.nz * way, 0, q.nx * way],
      i = this.n;
    for (const [o, v] of pts) this.v([q.x + q.mx * o, y + v, q.z + q.mz * o], n, [o, y + v], ex);
    for (let k = 1; k + 1 < pts.length; k++) this.idx.push(i, way > 0 ? i + k : i + k + 1, way > 0 ? i + k + 1 : i + k);
    return this;
  }
  // tube through points [x,y,z,r]
  tube(pts, sides = 6, ex) {
    let prev;
    pts.forEach((p, k) => {
      const a = pts[Math.max(0, k - 1)],
        b = pts[Math.min(pts.length - 1, k + 1)],
        d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]),
        up = Math.abs(d[1]) > 0.9,
        u = unit(cross([up ? 1 : 0, up ? 0 : 1, 0], d)),
        w = cross(d, u),
        thin = thinness(p[3]),
        ring = [];
      for (let i = 0; i <= sides; i++) {
        const t = (i / sides) * Math.PI * 2,
          c = Math.cos(t),
          s = Math.sin(t),
          n = [u[0] * c + w[0] * s, u[1] * c + w[1] * s, u[2] * c + w[2] * s];
        ring.push(this.v([p[0] + n[0] * p[3], p[1] + n[1] * p[3], p[2] + n[2] * p[3]], n, [i / sides, k], ex, thin));
      }
      if (prev)
        for (let i = 0; i < sides; i++) this.idx.push(prev[i], prev[i + 1], ring[i + 1], prev[i], ring[i + 1], ring[i]);
      prev = ring;
    });
    return this;
  }
}
export const rng = (seed) => {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s >>>= 0;
    s ^= s >>> 17;
    s ^= s << 5;
    s >>>= 0;
    return s / 4294967296;
  };
};
