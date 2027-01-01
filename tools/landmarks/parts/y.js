// --- Vishrambaug Wada on Bajirao Road, as its front was restored in 2025, and the temple of Tambdi Jogeshwari behind its arch
const VISH = {
  TEAK: [0.044, 0.025, 0.019], // oiled again in 2025: nearly black, with some red in it
  PALE: [0.7, 0.57, 0.3], // the new plaster, a light yellow
  RED: [0.42, 0.085, 0.045],
  LIME: [0.56, 0.52, 0.44],
  IRON: [0.13, 0.068, 0.048],
  BRICK: [0.2, 0.14, 0.105], // in joints of white lime, which the picture of the wall brings
};
// An arch of lobes from your left to your right: l of them round the middle c, springing at s, half as wide as h. deep: how far the points between the lobes come in,
// square: below 1 the shoulders are fuller, tip: height of the point in the middle. per: pieces for each lobe
const lobes = (c, s, h, rise, l, { deep = 0.1, square = 0.75, tip = 0, per = 3 } = {}) =>
  range(l * per + 1, (i) => {
    const a = (i / (l * per)) * PI,
      e = (v) => Math.sign(v) * Math.abs(v) ** square,
      k = 1 - deep * (1 - Math.abs(Math.sin(a * l)) ** 0.8);
    return [c - e(Math.cos(a)) * h * k, s + e(Math.sin(a)) * rise * k + tip * Math.exp(-(((a - PI / 2) / 0.12) ** 2))];
  });
// a flat board cut along a line, with its edge: out runs against the clock, seen from the front
const sawn = (f, out, w0, w1, t, edge = mul(t, 0.7)) => {
  f.poly(out, w1, t);
  out.forEach((a, i) => {
    const b = out[(i + 1) % out.length];
    f.q([...b, w1], [...a, w1], [...a, w0], [...b, w0], edge);
  });
};
// what lies between two lines of points that belong together, the lower one first
const between = (f, a, b, t, t2 = t) => {
  for (let i = 0; i + 1 < a.length; i++) f.q(a[i], a[i + 1], b[i + 1], b[i], t, t2);
};
// a raised border along a line: k: how much wider it is outside, seen from the point c
const border = (f, pts, c, k, w0, w1, t, flat = false) => {
  const o = pts.map(([u, v]) => [c[0] + (u - c[0]) * k[0], c[1] + (v - c[1]) * k[1]]),
    at = (l, w) => l.map((p) => [...p, w]);
  between(f, at(pts, w1), at(o, w1), t);
  if (flat) return;
  between(f, at(pts, w0), at(pts, w1), mul(t, 0.6));
  between(f, at(o, w1), at(o, w0), mul(t, 0.85));
};
// a volute: a bar that rolls up, from the outside to its middle, with a ridge along it; nobody sees its back. from: where it begins (radians), turn: how far round, minus the other way
const volute = (f, u, v, w, r, from, turn, thick, t, n = 7) => {
  const line = (x, out) =>
      range(n + 1, (i) => {
        const k = i / n,
          a = from + turn * k,
          R = r * (1 - 0.8 * k) + x * thick * (1 - 0.45 * k);
        return [u + Math.cos(a) * R, v + Math.sin(a) * R, w + out * thick * (1 - 0.45 * k)];
      }),
    [inner, ridge, outer] = [line(-1, -0.3), line(0, 1), line(1, -0.3)],
    [a, b] = turn > 0 ? [outer, inner] : [inner, outer];
  between(f, a, ridge, mul(t, 0.8), t);
  between(f, ridge, b, t, mul(t, 0.8));
};
// a shaft with grooves: prof [[radius, height], ...]
const fluted = (f, u, w, prof, n, t, deep = 0.14) => {
  const at = ([r, v], i) => {
    const a = (i / (2 * n)) * 2 * PI,
      R = r * (i % 2 ? 1 - deep : 1);
    return [u + Math.sin(a) * R, v, w + Math.cos(a) * R];
  };
  for (let k = 0; k + 1 < prof.length; k++)
    for (let i = 0; i < 2 * n; i++) f.q(at(prof[k], i), at(prof[k], i + 1), at(prof[k + 1], i + 1), at(prof[k + 1], i), t); // prettier-ignore
};
// a row of carved leaves on a slope between (v0, w0) below and (v1, w1) above, each with a ridge in the middle
const leafRow = (f, u0, u1, n, [v0, w0], [v1, w1], t) => {
  const one = (u1 - u0) / n,
    at = (u, k, o) => [u, lerp(v0, v1, k), lerp(w0, w1, k) + o];
  for (let i = 0; i < n; i++) {
    const u = u0 + (i + 0.5) * one,
      [foot, top, l, r] = [at(u, 0.06, 0.012), at(u, 0.97, 0.03), at(u - one * 0.4, 0.62, 0.004), at(u + one * 0.4, 0.62, 0.004)]; // prettier-ignore
    f.tri(foot, top, l, mul(t, 0.8));
    f.tri(foot, r, top, mul(t, 1.5));
  }
};
// The carved head on a beam over a post: a crouching figure between leaves, and a scroll to each side. v: its upper edge
const beamHead = (F, K, u, v, w, t) => {
  const f = F.at(u, v, w),
    k = K.at(u, v, w);
  f.bx(-0.13, 0.13, -0.4, 0, -0.05, 0.16, t, 'kt');
  f.bx(-0.17, 0.17, -0.07, 0.01, -0.05, 0.27, mul(t, 1.15), 'kt');
  for (const s of [-1, 1]) {
    const o = [[0.12, -0.02], [0.12, -0.33], [0.2, -0.3], [0.25, -0.2], [0.35, -0.2], [0.42, -0.12], [0.42, -0.02]].map(([a, b]) => [a * s, b]); // prettier-ignore
    sawn(f, s > 0 ? o : o.reverse(), -0.05, 0.09, mul(t, 0.9));
    volute(K, u + s * 0.34, v - 0.14, w + 0.1, 0.075, s > 0 ? -2.2 : -0.9, s * 6, 0.022, mul(t, 1.5), 7);
    // knee and arm of the figure
    k.ball(s * 0.085, -0.27, 0.2, 0.062, mul(t, 1.1), 5, 1.3, 2);
    K.tube([[u + s * 0.06, v - 0.13, w + 0.19, 0.03], [u + s * 0.13, v - 0.18, w + 0.24, 0.028], [u + s * 0.09, v - 0.25, w + 0.27, 0.025]], 3, mul(t, 1.2)); // prettier-ignore
  }
  k.ball(0, -0.13, 0.22, 0.068, mul(t, 1.35), 6, 1.15, 3);
  k.ball(0, -0.27, 0.17, 0.09, t, 6, 1.35, 3);
};
// One bay of the upper floor between a and b, on a wall at the height v0: yellow plaster, a red arch of lobes on twisted half columns, a pair of shutters with a small vent above.
// open: 0 shut, 1 both leaves open, 2 only the right one; light: what is seen inside
const wadaBay = (F, ctx, a, b, v0, v1, open = 0, light = DARK) => {
  const { TEAK, PALE, RED } = VISH,
    c = (a + b) / 2,
    h = (b - a) / 2 - 0.13,
    wall = -0.07,
    f = F.at(0, 0, wall),
    K = near(f, ctx),
    P = stone(f, ctx, 'painted'),
    q = { u: c, s: v0 + 0.05, sp: v0 + 1.5, hw: h > 0.8 ? 0.44 : 0.36, k: 'f' },
    vent = { u: c, s: v0 + 1.66, sp: v0 + 1.92, hw: 0.14, k: 'f' };
  P.wall(a, b, v0, v1, { op: [q, vent], t: PALE, course: 9, block: 9, vary: 0.04, joint: 0.94 });
  for (const o of [q, vent]) {
    f.reveal(o, 0.2, TEAK);
    for (const s of [-1, 1]) f.bx(o.u + s * o.hw - 0.035, o.u + s * o.hw + 0.035, o.s - 0.03, o.sp + 0.04, 0, 0.05, TEAK, 'kb'); // prettier-ignore
    f.bx(o.u - o.hw - 0.035, o.u + o.hw + 0.035, o.sp - 0.02, o.sp + 0.05, 0, 0.055, TEAK, 'kb');
  }
  f.pane(vent, -0.16, DARK);
  // the thin red line round the field
  const [x0, x1, y1] = [a + 0.05, b - 0.05, v1 - 0.05];
  for (const u of [x0, x1]) f.bx(u - 0.014, u + 0.014, v0, y1, 0, 0.02, RED, 'kbt');
  f.bx(x0 - 0.014, x1 + 0.014, y1 - 0.014, y1 + 0.014, 0, 0.02, RED, 'kb');
  // arch and half columns
  const SP = v0 + 1.2,
    top = v1 - 0.25,
    pts = lobes(c, SP, h - 0.05, top - SP, h > 0.8 ? 9 : 7, { deep: 0.09, square: 0.5, tip: 0.05, per: 3 });
  border(f, pts, [c, SP], [1.09, 1.15], 0, 0.055, RED);
  border(K, pts.map(([u, v]) => [c + (u - c) * 1.012, SP + (v - SP) * 1.025]), [c, SP], [1.03, 1.05], 0.05, 0.075, mul(RED, 1.35), true); // prettier-ignore
  f.lathe(
    c,
    0.02,
    [
      [0.035, top + 0.1],
      [0.045, top + 0.14],
      [0, top + 0.2],
    ],
    5,
    RED,
  );
  for (const s of [-1, 1]) {
    const u = c + s * (h - 0.02),
      rope = range(6, (i) => [i % 2 ? 0.064 : 0.045, lerp(v0 + 0.3, v0 + 0.96, i / 5)]);
    f.lathe(u, 0, [[0.1, v0], [0.1, v0 + 0.07], [0.095, v0 + 0.17], [0.05, v0 + 0.27], ...rope, [0.06, v0 + 1.06], [0.09, v0 + 1.16], [0.07, v0 + 1.22]], 4, [RED, mul(RED, 1.2)], false, 0, -PI / 2, PI / 2); // prettier-ignore
    // the scroll on which the arch rests, turned to the middle
    volute(f, u - s * 0.07, v0 + 1.33, 0.04, 0.1, s > 0 ? -1 : -2.1, s * 5.5, 0.03, mul(RED, 1.15), 8);
  }
  // shutters
  const leaf = (s, out) => {
    const d = near(F, ctx),
      l = out ? F.at(c + s * (q.hw + 0.02), 0, 0, s * 1.15) : F.at(c + s * q.hw, 0, wall + 0.03),
      d2 = out ? near(l, ctx) : d.at(c + s * q.hw, 0, wall + 0.03),
      [u0, u1] = s > 0 ? [out ? 0 : -q.hw + 0.006, out ? q.hw : 0] : [out ? -q.hw : 0, out ? 0 : q.hw - 0.006];
    l.bx(u0, u1, q.s, q.sp, -0.03, 0.02, mul(TEAK, 1.1), '');
    for (const k of [0.13, 0.5, 0.86]) d2.bx(u0 + 0.02, u1 - 0.02, lerp(q.s, q.sp, k) - 0.03, lerp(q.s, q.sp, k) + 0.03, 0.02, 0.045, mul(TEAK, 1.5), 'kblr'); // prettier-ignore
  };
  if (open !== 1) leaf(-1, false);
  else leaf(-1, true);
  leaf(1, open > 0);
  if (!open) f.bx(c - 0.03, c + 0.03, q.s, q.sp, 0.03, 0.075, mul(TEAK, 1.25), 'kb');
  else {
    const [u0, u1] = [open === 1 ? c - q.hw : c, c + q.hw];
    f.f(u0, u1, q.s, q.sp, -0.19, mul(light, 0.7), light);
    cusp(f, u0, u1, q.s + 1, 0.36, q.sp, mul(TEAK, 0.8), mul(TEAK, 1.4), { w: -0.1, d: 0.06, n: 5 });
    for (const o of [0.5, 0.68]) f.bx(u0, u1, q.s + o, q.s + o + 0.025, -0.08, -0.055, mul(TEAK, 1.2), 'klr');
    f.bx(u0, u1, q.s, q.s + 0.33, -0.1, -0.04, mul(TEAK, 0.9), 'kblr');
    for (const o of [0.25, 0.75]) boss(K, lerp(u0, u1, o), q.s + 0.165, [[0.11, -0.035], [0.07, 0], [0.03, -0.02], [0, 0.005]], 8, mul(TEAK, 1.6)); // prettier-ignore
  }
};
// Iron railing with a net of bars that cross, little leaves on top and a ball on every post; from u0 to u1 in the plane of f, which stands at its foot
const netRail = (f, K, u0, u1, h, net = 0.17, every = 2.4, near = true) => {
  const t = VISH.IRON,
    n = Math.max(1, Math.round((u1 - u0) / every)),
    [lo, hi] = [0.12, h - 0.2];
  for (let i = 0; i <= n; i++) {
    const u = lerp(u0, u1, i / n);
    if (near) f.sb(u - 0.04, u + 0.04, -0.05, h + 0.04, -0.04, 0.04, t, 0.012);
    else f.bx(u - 0.035, u + 0.035, -0.05, h + 0.06, -0.035, 0.035, t);
    if (near) f.ball(u, h + 0.1, 0, 0.065, mul(t, 1.3), 7, 1, 4);
  }
  for (const [v, o] of [[lo, 0.02], [hi, 0.02], [h, 0.028]]) f.bx(u0, u1, v - o, v + o, -o, o, t, ''); // prettier-ignore
  const m = Math.round((u1 - u0) / net),
    run = hi - lo,
    x = 0.009;
  for (let i = 0; i < m; i++) {
    const a = lerp(u0, u1, i / m),
      b = Math.min(u1, a + run);
    for (const [p, q] of [
      [a, b],
      [u0 + u1 - a, u0 + u1 - b],
    ])
      // prettier-ignore
      K.q([p - x, lo, 0], [p + x, lo, 0], [q + x, lo + Math.abs(q - p), 0], [q - x, lo + Math.abs(q - p), 0], t);
    if (i % 2 || !near) continue;
    const u = a + net / 2;
    K.poly([[u - 0.012, hi], [u + 0.012, hi], [u + 0.016, hi + 0.07], [u + 0.05, hi + 0.09], [u + 0.018, hi + 0.11], [u, hi + 0.165], [u - 0.018, hi + 0.11], [u - 0.05, hi + 0.09], [u - 0.016, hi + 0.07]], 0, t); // prettier-ignore
  }
};

// The balcony in the middle, where the drums were played: N stands on the wall below its centre. y0: its floor
const nagarkhana = (N, ctx, y0) => {
  const { TEAK, PALE } = VISH,
    K = near(N, ctx),
    TK = mul(TEAK, 1.05),
    HI = mul(TEAK, 1.7),
    COL = [-2.42, -1.2, 1.2, 2.42],
    D = 1.3, // where the columns stand
    FACE = 0.11, // how far the face of the arches is in front of their middle
    S = y0 + 1.42, // where the arches spring
    SIDE = 1.81, // middle of the small arches
    RM = 1.3,
    RS = 0.79, // the outer edges of the faces
    END = 0.71, // from the middle of a small arch to the corner
    bend = 0.84; // how far round an arch goes before its eave swings out to the corner
  // --- the lines of the roofs. o: how far outside the face, d: how far in front of it
  const swing = (o, d, n = 4) => {
      // the end of a small arch: down to the corner, and up again at the tip
      const R = RS + o,
        [x0, y] = [R * Math.sin(bend), R * Math.cos(bend)],
        [x1, e] = [END + d, 0.37 + d * 0.3],
        L = (x1 - x0) * 1.3;
      return range(n, (i) => {
        const k = (i + 1) / n,
          [p, q] = [k * k * (3 - 2 * k), k * (1 - k)];
        return [lerp(x0, x1, p) + q * L * ((1 - k) * Math.cos(bend) - k * 0.95), lerp(y, e, p) + q * L * (-(1 - k) * Math.sin(bend) - k * d * 1.3)]; // prettier-ignore
      });
    },
    meet = (o) => ((RM + o) ** 2 - (RS + o) ** 2 + SIDE ** 2) / (2 * SIDE), // where the middle arch meets a small one
    small = (o, d, from, n = 8) => {
      const R = RS + o,
        a = Math.asin(from / R);
      return [...range(n + 1, (i) => [R * Math.sin(lerp(a, bend, i / n)), R * Math.cos(lerp(a, bend, i / n))]), ...swing(o, d)]; // prettier-ignore
    },
    middle = (o, n = 14) => {
      const a = Math.asin(meet(o) / (RM + o));
      return range(n + 1, (i) => [(RM + o) * Math.sin(lerp(-a, a, i / n)), (RM + o) * Math.cos(lerp(-a, a, i / n))]);
    },
    right = (o, d) => small(o, d, meet(o) - SIDE).map(([u, v]) => [SIDE + u, v]),
    flip = (l) => l.map(([u, ...p]) => [-u, ...p]).reverse(),
    place = (l, d) => l.map(([u, v]) => [u, S + v, D + FACE + d]),
    // the same arch over the sides, from the corner (x = END + d) back to the wall
    back = (o, d) => small(o, d, -Math.min(END - FACE + 0.06, RS + o - 0.01));
  const sideFrames = [-1, 1].map((s) => [s, N.at(s * (COL[3] + FACE), 0, D + FACE - END, (-s * PI) / 2)]); // its middle under the small arch
  // --- floor: planks, a carved cornice and a beam below
  {
    const way = [[-2.62, 0, 0], [-2.62, 0, D + 0.18], [2.62, 0, D + 0.18], [2.62, 0, 0]], // prettier-ignore
      sec = [[-0.3, y0], [0.11, y0], [0.13, y0 - 0.03], [0.11, y0 - 0.07], [0.05, y0 - 0.08], [0.02, y0 - 0.15], [-0.06, y0 - 0.27], [-0.05, y0 - 0.3], [-0.05, y0 - 0.34], [-0.1, y0 - 0.35], [-0.1, y0 - 0.66], [-0.36, y0 - 0.66]]; // prettier-ignore
    N.sweep(way, sec, [HI, HI, TK, TK, mul(TK, 0.8), TK, mul(TK, 0.9), HI, TK, TK, mul(TK, 0.6)]);
    N.bx(-2.6, 2.6, y0 - 0.02, y0, 0, D + 0.15, TK, 'bklr');
    N.q([-2.3, y0 - 0.5, 0], [2.3, y0 - 0.5, 0], [2.3, y0 - 0.5, D], [-2.3, y0 - 0.5, D], mul(TK, 0.5), undefined, [0, -1, 0]); // prettier-ignore
    const row = (f, a, b) => {
      leafRow(f, a, b, Math.round((b - a) / 0.13), [y0 - 0.27, -0.06], [y0 - 0.14, 0.03], HI);
      const n = Math.round((b - a) / 0.09);
      for (let i = 0; i < n; i++) f.bx(a + (i * (b - a)) / n, a + ((i + 0.55) * (b - a)) / n, y0 - 0.345, y0 - 0.3, -0.06, -0.03, HI, 'ktlr'); // prettier-ignore
    };
    row(K.at(0, 0, D + 0.18), -2.6, 2.6);
    for (const s of [-1, 1]) {
      const f = K.at(s * 2.62, 0, 0, (-s * PI) / 2);
      row(f, s > 0 ? -D - 0.16 : 0, s > 0 ? 0 : D + 0.16);
    }
  }
  // --- columns
  const column = (u, w) => {
    N.lathe(u, w, [[0.17, y0], [0.19, y0 + 0.05], [0.185, y0 + 0.14], [0.13, y0 + 0.2], [0.155, y0 + 0.26], [0.16, y0 + 0.3]], 10, [HI, TK, TK, HI, HI]); // prettier-ignore
    fluted(
      N,
      u,
      w,
      [
        [0.15, y0 + 0.3],
        [0.145, y0 + 0.58],
      ],
      8,
      mul(TK, 1.3),
      0.22,
    ); // the collar of leaves
    fluted(
      N,
      u,
      w,
      [
        [0.132, y0 + 0.56],
        [0.092, y0 + 1.16],
      ],
      8,
      TK,
    );
    N.lathe(u, w, [[0.1, y0 + 1.16], [0.12, y0 + 1.19], [0.095, y0 + 1.22], [0.125, y0 + 1.27], [0.155, y0 + 1.33], [0.13, y0 + 1.35]], 8, [HI, HI, TK, HI, TK]); // prettier-ignore
    N.sb(u - 0.17, u + 0.17, y0 + 1.34, S + 0.01, w - 0.15, w + 0.17, HI, 0.02, '');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 2 * PI,
        [x, z] = [Math.sin(a), Math.cos(a)];
      K.tri([u + x * 0.15 - z * 0.05, y0 + 0.57, w + z * 0.15 + x * 0.05], [u + x * 0.15 + z * 0.05, y0 + 0.57, w + z * 0.15 - x * 0.05], [u + x * 0.15, y0 + 0.69, w + z * 0.15], HI); // prettier-ignore
    }
  };
  for (const u of COL) column(u, D);
  for (const u of [COL[0], COL[3]]) column(u, 0.1);
  // --- the faces of the arches, their edges of lobes that end in a drop, and the eaves
  const ARC = { deep: 0.07, square: 1, per: 2 },
    gaps = [
      [-SIDE, 0.47, 9],
      [0, 1.04, 15],
      [SIDE, 0.47, 9],
    ],
    face = (f, gap, top, [a, b], w) => {
      const low = [[a, S]];
      for (const [c, r, l] of gap) {
        const p = lobes(c, S, r, r, l, ARC);
        low.push(...p);
        // a second, smaller step further in, so the edge has depth
        between(f, p.map((q) => [...q, w - 0.24]), p.map((q) => [...q, w]), mul(TK, 0.55), mul(TK, 0.9)); // prettier-ignore
        border(f, p, [c, S], [1.07, 1.07], w, w + 0.022, mul(TK, 1.35));
        for (const s of [-1, 1]) {
          volute(f, c + s * (r - 0.06), S + 0.07, w - 0.04, 0.075, s > 0 ? -0.4 : PI + 0.4, s * 5, 0.03, HI, 7);
          f.lathe(c + s * (r - 0.085), w - 0.06, [[0, S - 0.11], [0.045, S - 0.06], [0.03, S - 0.01], [0.045, S + 0.02]], 6, HI); // prettier-ignore
        }
      }
      low.push([b, S]);
      f.poly([...low, ...[...top].reverse().map(([u, v]) => [u, v])], w, TK);
      between(f, top.map(([u, v]) => [u, v - 0.05, w + 0.02]), top.map(([u, v]) => [u, v, w + 0.02]), HI); // prettier-ignore
    },
    EAVE = [[0, 0], [0.03, 0.05], [0.05, 0.11], [0.1, 0.2], [0.17, 0.3], [0.21, 0.36], [0.24, 0.4], [0.28, 0.41]], // prettier-ignore
    LIP = EAVE.at(-1),
    tones = [HI, mul(TK, 0.8), TK, mul(TK, 1.15), mul(TK, 1.3), HI, mul(TK, 1.5)];
  const flat = (l) => place(l, 0).map(([u, v]) => [u, v]);
  face(N, gaps, [...flip(flat(right(0, 0))), ...flat(middle(0)).slice(1, -1), ...flat(right(0, 0))], [-COL[3] - 0.1, COL[3] + 0.1], D + FACE); // prettier-ignore
  // leaves on the hollow of the eave, along a line of points above and one below
  const carve = (f, lo, hi) => {
    for (let i = 0; i + 1 < lo.length; i++) {
      const L = Math.hypot(...lo[i].map((v, k) => lo[i + 1][k] - v)),
        n = Math.max(1, Math.round(L / 0.1)),
        m = (p, q, k) => p.map((v, j) => lerp(v, q[j], k));
      for (let j = 0; j < n; j++) {
        const at = (x, y) => m(m(lo[i], lo[i + 1], (j + x) / n), m(hi[i], hi[i + 1], (j + x) / n), y),
          [foot, top, l, r] = [at(0.5, 0.05), at(0.5, 0.98), at(0.12, 0.6), at(0.88, 0.6)].map(([u, v, w], k) => [u, v - (k ? 0.006 : 0.012), w + (k ? 0.006 : 0.014)]); // prettier-ignore
        f.tri(foot, top, l, mul(TK, 0.75));
        f.tri(foot, r, top, mul(TK, 2.1));
      }
    }
  };
  const eave = (f, k, line) => {
    for (let j = 0; j + 1 < EAVE.length; j++) between(f, line(...EAVE[j]), line(...EAVE[j + 1]), tones[j]);
    carve(k, line(...EAVE[2]), line(...EAVE[4]));
  };
  eave(N, K, (o, d) => place(flip(right(o, d)), d));
  eave(N, K, (o, d) => place(middle(o), d));
  eave(N, K, (o, d) => place(right(o, d), d));
  for (const [s, f] of sideFrames) {
    // seen from the right the corner is on your left, seen from the left on your right
    const turn = (l) => (s > 0 ? flip(l) : l),
      at = (l, d) => turn(l).map(([u, v]) => [u, S + v, d]);
    face(f, [[0, 0.47, 9]], at(back(0, 0), 0).map(([u, v]) => [u, v]), s > 0 ? [-END, END - FACE] : [FACE - END, END], 0); // prettier-ignore
    eave(f, near(f, ctx), (o, d) => at(back(o, d), d));
  }
  // --- domes of white plaster over the three arches: the one in the middle is a barrel that swells, the small ones are round both ways
  {
    const W = D + FACE + LIP[1],
      line = [...range(9, (i) => [(i / 9) * (RS + LIP[0]) * Math.sin(bend), 0]).map(([x]) => [x, Math.sqrt((RS + LIP[0]) ** 2 - x * x)]), ...small(...LIP, 0, 1).slice(1)], // prettier-ignore
      arch = (x) => {
        const u = Math.abs(x);
        if (u >= line.at(-1)[0]) return line.at(-1)[1];
        const i = line.findIndex((p) => p[0] > u);
        return lerp(line[i - 1][1], line[i][1], (u - line[i - 1][0]) / (line[i][0] - line[i - 1][0]));
      },
      end = line.at(-1)[1],
      mid = D + FACE - END,
      hs = (x, w) => arch(x) + 1.55 * Math.max(0, w > mid ? arch(w - mid) - end : Math.sqrt(Math.max(0, (RS + LIP[0]) ** 2 - (mid - w) ** 2)) - end), // prettier-ignore
      hm = (u, w) => Math.sqrt(Math.max(0, (RM + LIP[0]) ** 2 - u * u)) + 0.9 * Math.sin(Math.min(1, ((W - w) / W) * 1.3) * (PI / 2)), // prettier-ignore
      valley = (w) => {
        let [a, b] = [0.8, 1.56];
        for (let i = 0; i < 24; i++) {
          const m = (a + b) / 2;
          if (hm(m, w) > hs(m - SIDE, w)) a = m;
          else b = m;
        }
        return a;
      },
      rows = [0, 0.04, 0.1, 0.19, 0.3, 0.42, 0.55, 0.7, 0.85, 1].map((k) => W * (1 - k)),
      far = SIDE + END + LIP[1],
      cream = (j) => mul(VISH.LIME, j ? 1 : 0.8),
      sheet = (s) => rows.map((w) => range(13, (i) => {
        const u = lerp(valley(w), far, i / 12);
        return [s * u, S + hs(u - SIDE, w), w];
      })); // prettier-ignore
    N.sheet(rows.map((w) => range(17, (i) => [lerp(-valley(w), valley(w), i / 16), S + hm(lerp(-valley(w), valley(w), i / 16), w), w])), cream); // prettier-ignore
    N.sheet(sheet(1), cream);
    N.sheet(
      sheet(-1).map((r) => r.reverse()),
      cream,
    );
    // finials of turned wood
    const spike = (u, w, v, k) => {
      N.sb(u - 0.15 * k, u + 0.15 * k, v - 0.14, v + 0.16 * k, w - 0.15 * k, w + 0.15 * k, TK, 0.02, 'b');
      const p = [[0.1, 0.16], [0.12, 0.2], [0.07, 0.25], [0.12, 0.31], [0.155, 0.42], [0.14, 0.54], [0.085, 0.64], [0.07, 0.68], [0.1, 0.71], [0.065, 0.75], [0.075, 0.85], [0.1, 0.92], [0.095, 0.97], [0.045, 1.25], [0, 1.52]]; // prettier-ignore
      N.lathe(u, w, p.map(([r, y]) => [r * k, v + y * k]), 8, mul(TK, 1.2)); // prettier-ignore
    };
    spike(0, 0.62, S + hm(0, 0.62), 1);
    for (const s of [-1, 1]) spike(s * SIDE, mid, S + hs(0, mid), 0.84);
  }
  // --- inside: a dark vault, and ribs over it
  N.q([-1.25, S + 1.2, 0], [1.25, S + 1.2, 0], [1.25, S + 1.2, D], [-1.25, S + 1.2, D], mul(TK, 0.6), undefined, [0, -1, 0]); // prettier-ignore
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [1.2, 2.44] : [-2.44, -1.2];
    N.q([a, S + 0.68, 0], [b, S + 0.68, 0], [b, S + 0.68, D], [a, S + 0.68, D], mul(TK, 0.6), undefined, [0, -1, 0]); // prettier-ignore
    N.bx(s * 1.2 - 0.05, s * 1.2 + 0.05, S + 0.35, S + 1.2, 0, D, mul(TK, 0.7), 'kf');
  }
  // the arches of the same form on the wall behind
  for (const [c, r, l] of gaps) {
    const p = lobes(c, S, r, r, l, ARC),
      [R, top] = c ? [0.6, 0.68] : [1.2, 1.2];
    border(N, p, [c, S], [1.06, 1.06], 0, 0.1, mul(TK, 1.2), true);
    N.poly([[c - R, S], ...p, [c + R, S], [c + R, S + top], [c - R, S + top]], 0.08, mul(TK, 0.85)); // prettier-ignore
  }
  // --- railing: posts beside the columns, panels of carved branches, and a rail that rolls up into two volutes
  const panel = (f, k, a, b, big) => {
    const c = (a + b) / 2,
      h = (b - a) / 2 - 0.07,
      shape = big
        ? [[0, 0.78], [0.14, 0.74], [0.3, 0.7], [0.42, 0.76], [0.5, 0.66], [0.58, 0.55], [0.7, 0.54], [0.84, 0.66], [1, 0.8]] // prettier-ignore
        : [[0, 0.68], [0.2, 0.66], [0.4, 0.72], [0.52, 0.62], [0.66, 0.55], [0.82, 0.63], [1, 0.78]], // prettier-ignore
      top = [...shape.slice(1).map(([x, y]) => [c - x * h, y0 + y]).reverse(), ...shape.map(([x, y]) => [c + x * h, y0 + y])], // prettier-ignore
      roll = big ? 0.5 : 0.46;
    for (const u of [a + 0.035, b - 0.035]) {
      f.sb(u - 0.045, u + 0.045, y0, y0 + 0.84, -0.045, 0.045, TK, 0.012);
      f.lathe(
        u,
        0,
        [
          [0.03, y0 + 0.84],
          [0.042, y0 + 0.89],
          [0, y0 + 0.97],
        ],
        6,
        HI,
      );
    }
    f.poly([[c - h, y0], [c + h, y0], ...[...top].reverse()], -0.01, mul(TEAK, 0.42)); // prettier-ignore
    f.bx(c - h, c + h, y0, y0 + 0.07, -0.03, 0.04, TK, 'b');
    f.tube(top.map(([u, v]) => [u, v, 0.005, 0.036]), 4, HI); // prettier-ignore
    for (const s of [-1, 1]) volute(f, c + s * roll * h, y0 + (big ? 0.74 : 0.69), 0.005, big ? 0.085 : 0.065, s > 0 ? 1.9 : 1.24, -s * 7.5, 0.03, HI, 10); // prettier-ignore
    // branches that roll up, each with a flower in it, the same on both sides
    const twigs = big
      ? [[0.13, 0.25, 0.13], [0.36, 0.42, 0.14], [0.4, 0.18, 0.1], [0.62, 0.3, 0.15], [0.86, 0.23, 0.12], [0.87, 0.47, 0.1], [0.14, 0.55, 0.1]] // prettier-ignore
      : [[0.35, 0.24, 0.12], [0.42, 0.5, 0.1], [0.78, 0.34, 0.12], [0.78, 0.15, 0.07]]; // prettier-ignore
    twigs.forEach(([x, y, r], i) => {
      for (const s of [-1, 1]) {
        const u = c + s * x * h;
        volute(k, u, y0 + y, 0.006, r, s > 0 ? -2 : -1.14, s * (i % 2 ? -5.5 : 5.5), 0.02, mul(TK, 2), 7);
        boss(k, u, y0 + y, [[r * 0.42, 0.004], [0, 0.035]], 6, mul(TK, 2.3)); // prettier-ignore
        for (const g of [0.4, 2.2, 4]) {
          const [e, d] = [[Math.cos(g + i), Math.sin(g + i)], r * 1.05];
          k.tri([u + e[0] * d, y0 + y + e[1] * d, 0.01], [u + e[0] * (d + 0.07) - e[1] * 0.03, y0 + y + e[1] * (d + 0.07) + e[0] * 0.03, 0.014], [u + e[0] * d - e[1] * 0.075, y0 + y + e[1] * d + e[0] * 0.075, 0.01], mul(TK, 1.8)); // prettier-ignore
        }
      }
    });
  };
  for (let i = 0; i < 3; i++) panel(N.at(0, 0, D), K.at(0, 0, D), COL[i] + 0.17, COL[i + 1] - 0.17, i === 1);
  for (const [s] of sideFrames) {
    const turn = (-s * PI) / 2;
    panel(N.at(s * COL[3], 0, 0.7, turn), K.at(s * COL[3], 0, 0.7, turn), -0.43, 0.43, false);
  }
  // --- a monkey on each corner, holding up the eave with its back
  for (const s of [-1, 1]) {
    const f = N.at(s * 2.6, S, D + 0.19, (-s * PI) / 4),
      t = mul(TEAK, 1.6);
    f.tube([[0, 0.02, -0.02, 0.06], [0, 0.1, 0.02, 0.085], [0, 0.2, 0.07, 0.08], [0, 0.27, 0.14, 0.045]], 7, t); // prettier-ignore
    f.ball(0, 0.3, 0.19, 0.062, mul(t, 1.15), 7, 1.1, 4);
    f.ball(0, 0.285, 0.245, 0.03, t, 5, 1, 3);
    for (const k of [-1, 1]) {
      f.tube([[k * 0.06, 0.05, 0.02, 0.045], [k * 0.1, 0.13, 0.12, 0.035], [k * 0.07, 0.02, 0.15, 0.025]], 5, t); // prettier-ignore
      f.tube([[k * 0.07, 0.22, 0.09, 0.03], [k * 0.09, 0.12, 0.16, 0.024], [k * 0.08, 0.05, 0.2, 0.02]], 5, t); // prettier-ignore
    }
    f.tube([[0, 0.05, -0.07, 0.02], [0.04, 0.2, -0.1, 0.017], [0.03, 0.34, -0.04, 0.014]], 4, t); // prettier-ignore
  }
};

// A lion that rises from the capital of a post and carries the balcony; f stands at the post and looks where the lion looks, v: where its feet are
const risingLion = (f, v, t) => {
  f.tube([[0, v, 0.1, 0.075], [0, v + 0.2, 0.15, 0.1], [0, v + 0.42, 0.2, 0.115], [0, v + 0.6, 0.27, 0.1], [0, v + 0.72, 0.34, 0.075]], 7, t); // prettier-ignore
  f.ball(0, v + 0.79, 0.36, 0.125, mul(t, 1.1), 8, 1, 5);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 2 * PI;
    f.ball(Math.cos(a) * 0.11, v + 0.77 + Math.sin(a) * 0.11, 0.3, 0.055, mul(t, 0.85), 4, 1, 2);
  }
  f.sb(-0.055, 0.055, v + 0.77, v + 0.83, 0.42, 0.53, mul(t, 1.2), 0.02, 'k');
  f.sb(-0.045, 0.045, v + 0.69, v + 0.72, 0.4, 0.5, mul(t, 1.1), 0.01, 'k');
  for (const s of [-1, 1]) {
    f.tube([[s * 0.08, v + 0.5, 0.25, 0.05], [s * 0.1, v + 0.46, 0.4, 0.042], [s * 0.09, v + 0.56, 0.47, 0.035]], 5, t); // prettier-ignore
    f.tube([[s * 0.09, v + 0.12, 0.14, 0.065], [s * 0.11, v + 0.2, 0.3, 0.05], [s * 0.09, v + 0.06, 0.33, 0.04]], 5, t); // prettier-ignore
  }
  f.tube([[0, v + 0.1, 0.05, 0.03], [0.1, v + 0.3, 0.02, 0.026], [0.06, v + 0.48, 0.06, 0.02]], 4, t); // prettier-ignore
};

// Vishrambaug Wada. F stands on the ground before its front on Bajirao Road, half way between the corners, and looks over the road, so your right is the north.
// side: [x, z] of the western end of the long wall on the lane
function vishrambaug(g, l, ctx) {
  const F = frame(g, l, ctx),
    { TEAK, PALE, RED, LIME, BRICK } = VISH,
    P = stone(F, ctx, 'painted'),
    K = near(F, ctx),
    TK = TEAK,
    HI = mul(TEAK, 1.6),
    X = 12.5,
    FL = 0.92, // floor behind the railing
    A1 = 2.92, // foot of the lower beam
    B1 = 3.55,
    C1 = 3.95, // the upper floor
    A2 = 6.2,
    B2 = 6.78,
    C2 = 7.16,
    TOP = 8,
    PIER = 0.97,
    WIDE = 2.85,
    SLIM = 1.8,
    us = [-X + PIER];
  for (const d of [WIDE, WIDE, WIDE, SLIM, 5.2, SLIM, WIDE, WIDE]) us.push(us.at(-1) + d); // the posts
  const cu = (us[4] + us[5]) / 2, // middle of the balcony
    E = us.at(-1);
  // --- upper floor: posts, yellow fields, and the wall behind the balcony
  [
    [0, 2],
    [1, 0],
    [2, 0],
    [3, 1, ROOM],
    [5, 1],
    [6, 2],
    [7, 0],
  ].forEach(([i, open, light]) => wadaBay(F, ctx, us[i] + 0.1, us[i + 1] - 0.1, C1, A2, open, light));
  for (const u of us) F.sb(u - 0.11, u + 0.11, C1 - 0.02, A2, -0.12, 0.06, TK, 0.02, 'kt');
  {
    const q = { u: cu, s: C1 + 0.02, sp: C1 + 1.62, hw: 0.78, k: 'f' },
      w = { s: C1 + 0.5, sp: C1 + 1.5, hw: 0.36, k: 'f' },
      two = [-1, 1].map((s) => ({ ...w, u: cu + s * 1.81 })),
      f = F.at(0, 0, -0.07);
    stone(f, ctx, 'painted').wall(us[4] + 0.1, us[5] - 0.1, C1, B2 + 0.4, { op: [two[0], q, two[1]], t: PALE, course: 9, block: 9, vary: 0.04, joint: 0.94 }); // prettier-ignore
    f.win(q, { d: 0.3, glass: lit(0.5, 0.26, 0.09), frame: TK, stone: TK, bars: 2, ring: 0.1, out: 0.06 });
    cusp(f, cu - 0.78, cu + 0.78, C1 + 1.05, 0.46, C1 + 1.62, TK, HI, { w: 0.02, d: 0.14, n: 7 });
    for (const o of two) f.win(o, { d: 0.3, glass: DARK, frame: TK, stone: TK, bars: 2, ring: 0.08, out: 0.06 });
  }
  // --- the two beams with their cornices, and a carved head over every post
  const beam = (v0, v1, v2, a, b) => {
    const m = (v0 + v1) / 2;
    F.bx(a, b, v0, m, -0.3, 0.08, mul(TK, 0.92), 'kt');
    F.bx(a, b, m + 0.02, v1, -0.3, 0.1, TK, 'kt');
    F.f(a, b, m, m + 0.02, 0.05, mul(TK, 0.4));
    mould(F, a, b, [[v1, 0], [v1, 0.13], [v1 + 0.05, 0.15], [v1 + 0.07, 0.19], [v1 + 0.22, 0.31], [v1 + 0.24, 0.36], [v1 + 0.3, 0.38], [v1 + 0.32, 0.42], [v2, 0.43], [v2, 0]], mul(TK, 1.15), 'lr'); // prettier-ignore
    const n = Math.round((b - a) / 0.18),
      skip = (u) => v0 < 5 && Math.abs(u - cu) < 2.6;
    for (const [x, y] of v0 < 5
      ? [
          [a, cu - 2.62],
          [cu + 2.62, b],
        ]
      : [[a, b]])
      // prettier-ignore
      leafRow(K, x, y, Math.round((y - x) / 0.14), [v1 + 0.075, 0.195], [v1 + 0.215, 0.31], HI);
    for (let i = 0; i < n; i++) {
      const u = lerp(a, b, (i + 0.5) / n);
      if (!skip(u)) K.bx(u - 0.045, u + 0.045, v1 - 0.05, v1, 0.1, 0.135, HI, 'ktlr');
    }
  };
  beam(A1, B1, C1, -X + PIER - 0.35, E + 0.3);
  beam(A2, B2, C2, -X + PIER - 0.02, E + 0.02);
  us.forEach((u, i) => {
    beamHead(F, K, u, B2 - 0.02, 0.1, TK);
    if (i !== 4 && i !== 5) beamHead(F, K, u, B1 - 0.06, 0.1, TK);
  });
  // --- piers at the ends: whitewash below, yellow with red edges above
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-X, -X + PIER] : [E, X],
      d = -0.5;
    P.sb(a - (s < 0 ? 0.1 : -0.04), b + (s > 0 ? 0.1 : -0.04), -0.8, B1 - 0.1, d, 0.12, LIME, 0.04, 'kb');
    P.sb(a - 0.1, b + 0.1, B1 - 0.1, B1 + 0.1, d, 0.24, mul(LIME, 1.05), 0.04, 'k');
    P.sb(a - 0.04, b + 0.04, B1 + 0.1, C1 + 0.012, d, 0.16, mul(LIME, 0.95), 0.04, 'k');
    P.bx(a, b, C1, TOP + 0.08, d, 0.07, PALE, 'kb');
    for (const u of [a + 0.07, b - 0.07]) F.bx(u - 0.075, u + 0.075, C1, TOP + 0.09, 0, 0.1, RED, 'kb');
    P.sb(a - 0.08, b + 0.08, B2 + 0.16, B2 + 0.3, d, 0.22, mul(PALE, 0.9), 0.03, 'k');
    F.sb(a - 0.12, b + 0.12, B2 + 0.3, C2 - 0.02, d, 0.3, TK, 0.03, 'k');
  }
  // --- parapet: yellow shields on red, a yellow line, a red coping with a row of drops. Behind the balcony it is lower and stands back
  const parapet = (a, b, w, top) => {
    const f = F.at(0, 0, w),
      p = stone(f, ctx, 'painted'),
      k = near(f, ctx),
      [v0, v1] = [C2 + 0.02, top - 0.27],
      n = Math.round((b - a) / 0.33),
      one = (b - a) / n;
    p.f(a, b, v0 - 0.1, v1 + 0.04, 0, RED);
    const half = [[0, 1], [0.12, 0.89], [0.36, 0.77], [0.46, 0.66], [0.44, 0.52], [0.28, 0.38], [0.24, 0.27], [0.34, 0.15], [0.46, 0.06], [0.46, 0]]; // prettier-ignore
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * one,
        at = ([x, y]) => [u + x * one, lerp(v0, v1, y)];
      f.poly([...half.map(at), ...half.slice(1).reverse().map(([x, y]) => at([-x, y]))], 0.018, mul(PALE, 1.05)); // prettier-ignore
    }
    f.bx(a, b, v1 + 0.02, v1 + 0.08, 0, 0.05, mul(PALE, 1.05), 'kbtlr');
    mould(p, a - 0.02, b + 0.02, [[v1 + 0.08, 0], [v1 + 0.08, 0.07], [v1 + 0.12, 0.1], [top - 0.05, 0.1], [top - 0.03, 0.14], [top, 0.13], [top, -0.3]], RED, 'lr'); // prettier-ignore
    for (let i = 0; i < n * 2; i++) {
      const u = a + ((i + 0.5) * one) / 2;
      boss(k, u, v1 + 0.17, [[0.055, 0.1], [0, 0.135]], 6, mul(RED, 1.35)); // prettier-ignore
    }
  };
  {
    const [a, b] = [cu - 2.75, cu + 2.75];
    parapet(-X + PIER, a - 0.5, 0, TOP);
    parapet(b + 0.5, E, 0, TOP);
    parapet(a, b, -0.3, TOP - 0.18);
    for (const u of [a - 0.25, b + 0.25]) {
      // a flower where the two heights meet
      P.bx(u - 0.25, u + 0.25, C2, TOP - 0.19, -0.35, 0.03, mul(PALE, 1.02), 'kb');
      for (const s of [-1, 1])
        F.bx(u + s * 0.225 - 0.025, u + s * 0.225 + 0.025, C2, TOP - 0.19, 0.03, 0.06, RED, 'kb');
      mould(P, u - 0.27, u + 0.27, [[TOP - 0.19, 0], [TOP - 0.19, 0.08], [TOP - 0.15, 0.12], [TOP - 0.05, 0.12], [TOP - 0.03, 0.16], [TOP, 0.15], [TOP, -0.35]], RED, 'lr'); // prettier-ignore
      const c = (C2 + TOP - 0.19) / 2;
      F.poly(range(16, (i) => [u + Math.cos((i / 16) * 2 * PI) * 0.19, c + Math.sin((i / 16) * 2 * PI) * 0.25]), 0.036, RED); // prettier-ignore
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * 2 * PI,
          at = (r, o) => [u + Math.cos(t + o) * r * 0.86, c + Math.sin(t + o) * r * 1.12];
        F.poly([at(0.04, 0), at(0.13, -0.3), at(0.2, -0.17), at(0.215, 0), at(0.2, 0.17), at(0.13, 0.3)], 0.046, PALE);
      }
    }
  }
  nagarkhana(F.at(cu, 0, 0), ctx, C1 + 0.02);
  // --- ground floor. Left and right ends are walled up and whitewashed, with an arch of stucco on them
  const walled = (a, b, door) => {
    const f = F.at(0, 0, -0.05),
      c = (a + b) / 2,
      h = (b - a) / 2 - 0.35,
      pts = lobes(c, 1.75, h, 0.85, 9, { deep: 0.08, square: 0.55, tip: 0.07, per: 3 });
    stone(f, ctx, 'painted').f(a, b, -0.8, A1, 0, mul(LIME, 0.9), LIME);
    border(f, pts, [c, 1.75], [1.08, 1.13], 0, 0.06, LIME);
    for (const s of [-1, 1]) {
      const rope = range(7, (i) => [i % 2 ? 0.072 : 0.052, lerp(0.8, 1.5, i / 6)]);
      f.lathe(c + s * (h + 0.02), 0, [[0.12, 0.3], [0.12, 0.42], [0.07, 0.5], [0.11, 0.62], [0.06, 0.74], ...rope, [0.1, 1.6], [0.08, 1.75]], 5, LIME, false, 0, -PI / 2, PI / 2); // prettier-ignore
      volute(f, c + s * (h - 0.07), 1.88, 0.04, 0.12, s > 0 ? -1 : -2.1, s * 5.5, 0.035, LIME, 8);
      boss(f, c + s * (h - 0.02), 2.62, [[0.13, 0.01], [0.09, 0.05], [0, 0.03]], 8, mul(LIME, 0.95)); // prettier-ignore
    }
    if (!door) return;
    const q = { u: c, s: 0.35, sp: 2.05, hw: 0.5, k: 'f' };
    f.bx(c - 0.5, c + 0.5, 0.35, 2.05, 0, 0.05, TK, 'kb');
    for (const s of [-1, 0, 1]) f.bx(c + s * 0.5 - 0.04, c + s * 0.5 + 0.04, 0.35, 2.1, 0, 0.09, mul(TK, 1.3), 'kb');
    for (const k of [0.55, 1.15, 1.75]) f.bx(q.u - 0.48, q.u + 0.48, k, k + 0.07, 0.05, 0.075, mul(TK, 1.5), 'kb');
  };
  walled(us[0], us[1], true);
  walled(us[1], us[2], false);
  walled(us[7], us[8], false);
  // between them the open hall: posts on stone lotuses, flat arches of many lobes, and dark teak at the back
  const post = (u, w) => {
    F.lathe(u, w, [[0.23, FL - 0.02], [0.23, FL + 0.08], [0.17, FL + 0.14]], 9, mul(LIME, 0.8)); // prettier-ignore
    fluted(F, u, w, [[0.2, FL + 0.12], [0.215, FL + 0.3], [0.15, FL + 0.46]], 8, LIME, 0.16); // prettier-ignore
    F.lathe(u, w, [[0.13, FL + 0.46], [0.15, FL + 0.5], [0.12, FL + 0.55]], 8, HI); // prettier-ignore
    fluted(F, u, w, [[0.125, FL + 0.55], [0.1, FL + 1.25]], 8, mul(TK, 1.1)); // prettier-ignore
    F.lathe(u, w, [[0.11, FL + 1.25], [0.135, FL + 1.29], [0.1, FL + 1.33], [0.17, FL + 1.43]], 8, HI); // prettier-ignore
    F.bx(u - 0.18, u + 0.18, FL + 1.42, FL + 1.52, w - 0.17, w + 0.17, HI, '');
  };
  const SP = 2.2;
  for (const i of [2, 3, 5, 6]) {
    const [a, b] = [us[i] + 0.12, us[i + 1] - 0.12],
      f = F.at(0, 0, -0.1);
    cusp(f, a, b, SP, 0.56, A1, mul(TK, 0.85), HI, { w: 0.08, d: 0.2, n: i === 2 || i === 6 ? 13 : 9 });
    for (const s of [-1, 1]) f.lathe((a + b) / 2 + (s * (b - a)) / 2 - s * 0.06, 0, [[0, SP - 0.16], [0.05, SP - 0.09], [0.03, SP - 0.03], [0.06, SP + 0.04]], 6, HI); // prettier-ignore
  }
  for (const i of [2, 3, 4, 5, 6, 7]) {
    post(us[i], -0.1);
    F.bx(us[i] - 0.11, us[i] + 0.11, FL + 1.5, A1, -0.22, 0.02, TK, 'b');
  }
  for (const u of [-2.3, -1.2, 1.2, 2.3]) {
    // the four that carry the balcony
    const w = 1.12;
    post(cu + u, w);
    F.bx(cu + u - 0.1, cu + u + 0.1, FL + 1.5, B1 - 0.2, w - 0.1, w + 0.1, TK, 'b');
    risingLion(F.at(cu + u, 0, w), FL + 1.28, mul(TK, 1.35));
    beamHead(F, K, cu + u, B1 + 0.05, D0, TK);
  }
  {
    const [a, b] = [us[2], us[7]],
      back = -2.9;
    F.q([a, FL, back], [a, FL, 0], [b, FL, 0], [b, FL, back], [0.1, 0.085, 0.07], undefined, [0, 1, 0]);
    F.q([a, A1 + 0.1, back], [b, A1 + 0.1, back], [b, A1 + 0.1, 0], [a, A1 + 0.1, 0], mul(TK, 0.6), mul(TK, 0.9), [0, -1, 0]); // prettier-ignore
    for (let u = a + 0.6; u < b; u += 0.75)
      F.bx(u - 0.05, u + 0.05, A1 - 0.06, A1 + 0.1, back, -0.3, mul(TK, 0.8), 'kft'); // rafters
    F.f(a, b, FL, A1 + 0.1, back, mul(TK, 1.1), mul(TK, 0.8));
    F.q([a, FL, 0], [a, FL, back], [a, A1 + 0.1, back], [a, A1 + 0.1, 0], mul(TK, 0.9));
    F.q([b, FL, back], [b, FL, 0], [b, A1 + 0.1, 0], [b, A1 + 0.1, back], mul(TK, 0.9));
    // the door in the middle, and red cloth-covered niches beside it as in the photographs
    const f = F.at(0, 0, back),
      q = { u: cu, s: FL, sp: FL + 1.3, hw: 0.8, k: 's', fl: 0.5 };
    f.pane(q, 0.02, mul(TK, 0.6), mul(TK, 0.5), 6);
    f.band(q, 0.14, 0, 0.09, HI, undefined, 6, 1.3);
    f.bx(cu - 0.04, cu + 0.04, FL, FL + 1.68, 0.02, 0.07, HI, 'kb');
    for (const s of [-1, 1]) for (const k of [0.25, 0.75, 1.2]) f.bx(cu + s * 0.42 - 0.3, cu + s * 0.42 + 0.3, FL + k, FL + k + 0.06, 0.02, 0.05, mul(TK, 1.3), 'kb'); // prettier-ignore
    for (const u of [us[2] + 1.45, us[3] + 0.9, us[5] + 0.9, us[6] + 1.45]) {
      const o = { u, s: FL + 0.3, sp: FL + 1.45, hw: 0.5, k: 'f' };
      f.pane(o, 0.02, mul(TK, 0.5));
      f.band(o, 0.1, 0, 0.07, HI, undefined, 3, 1.15);
    }
  }
  // the name, painted on a board that hangs from the beam
  {
    const f = F.at(cu, 2.62, 0.82);
    f.sb(-0.8, 0.8, 0, 0.36, -0.03, 0.03, mul(LIME, 1.05), 0.012, '');
    f.txt('vishN', 0, 0.115, 0.036, 0.3, [0.2, 0.05, 0.025], { fit: 1.42 });
    for (const s of [-1, 1]) f.bx(s * 0.6 - 0.012, s * 0.6 + 0.012, 0.35, 0.72, -0.012, 0.012, TK, 'b');
  }
  // --- the low wall of black stone along the footpath and the iron railing on it
  {
    const [a, b, w] = [us[2] - 0.35, X - 0.2, 1.72],
      B = stone(F, ctx, 'basalt'),
      deep = -0.4;
    B.f(a, b, deep, FL - 0.12, w, BASALT);
    B.q([a, deep, -0.1], [a, deep, w], [a, FL - 0.12, w], [a, FL - 0.12, -0.1], BASALT);
    B.q([b, deep, w], [b, deep, -0.6], [b, FL - 0.12, -0.6], [b, FL - 0.12, w], BASALT);
    slab(F, ctx, 'slabs', a - 0.05, b + 0.05, FL - 0.12, FL + 0.01, w - 0.36, w + 0.06, TRIM, 0.03);
    F.q([a, FL - 0.005, w - 0.3], [b, FL - 0.005, w - 0.3], [b, FL - 0.005, -0.1], [a, FL - 0.005, -0.1], [0.12, 0.1, 0.08], undefined, [0, 1, 0]); // prettier-ignore
    const f = F.at(0, FL, w - 0.14);
    netRail(f, near(f, ctx), a + 0.1, b - 0.1, 0.86);
    for (const [u, turn] of [
      [a + 0.08, 1],
      [b - 0.08, -1],
    ]) {
      // prettier-ignore
      const e = F.at(u, FL, w - 0.14, (turn * PI) / 2);
      netRail(e, near(e, ctx), turn > 0 ? -1.45 : 0.1, turn > 0 ? -0.1 : 1.45, 0.86, 0.17, 2, false);
    }
    // a kerb of the same stone under the walled-up bays
    slab(F, ctx, 'basalt', -X - 0.15, a, -0.8, 0.28, -0.3, 0.3, BASALT, 0.04);
    wallOf(F, ctx, a, w, b, w);
    wallOf(F, ctx, a, 0.3, a, w);
    wallOf(F, ctx, -X - 0.1, 0.3, a, 0.3);
    wallOf(F, ctx, b, w, X, -0.5);
  }
  // --- the long house behind: brick in white lime on the lane, tiles on the roof
  const A = F.P(-X, 0, -0.35),
    L = Math.hypot(A[0] - l.side[0], A[2] - l.side[1]),
    way = Math.atan2(A[0] - l.side[0], A[2] - l.side[1]), // its wall looks at the lane
    hs = Math.atan2(Math.sin(way), -Math.cos(way)),
    y = ctx.y((A[0] + l.side[0]) / 2, (A[2] + l.side[1]) / 2) + 0.15,
    S = new Fr(g, (A[0] + l.side[0]) / 2, y, (A[2] + l.side[1]) / 2, hs, ctx.rnd);
  longHouse(S, ctx, L, 24.6);
  // what stands behind the front: a plain brick wall to the north, where no photograph looks, and a roof hidden by the parapet
  {
    const d = 7,
      e = F.at(X - 0.06, 0, 0, -PI / 2),
      B = brickwork(e, ctx),
      [v0, v1] = [C2 - 0.2, C2 + 1.1];
    B.f(0.3, d, -0.8, v0, 0, BRICK);
    e.tri([0.3, v0, 0], [d, v0, 0], [(d + 0.5) / 2, v1, 0], mul(LIME, 0.5));
    F.tiles([-5, v0, -0.5], [X + 0.1, v0, -0.5], [X + 0.1, v1, -(d + 0.5) / 2], [-1, v1, -(d + 0.5) / 2], 4, mul(TILE, 0.7), 0.5); // prettier-ignore
    F.tiles([X + 0.1, v0, -d], [-5, v0, -d], [-1, v1, -(d + 0.5) / 2], [X + 0.1, v1, -(d + 0.5) / 2], 4, mul(TILE, 0.7), 0.5); // prettier-ignore
    wallOf(F, ctx, X, -0.5, X, -d);
  }
  // --- light. Nobody has photographed it on an ordinary night since 2025: warm and low, from behind the railing and from the floor of the balcony
  for (const u of [cu - 1.8, cu + 1.8]) glowAt(F, ctx, u, C1 + 1.25, 0.75, [16, 9, 3.8], 5);
  for (const u of [us[2] + 1.4, cu, us[6] + 1.2]) glowAt(F, ctx, u, 2.4, -1.2, [24, 13.5, 5.5], 7);
  for (const u of [-9, -3.4, cu, 7.2, 11]) glowAt(F, ctx, u, C1 + 0.5, u === cu ? 3.4 : 2.4, [17, 11.5, 6.5], 9);
  for (const u of [-7.6, -3.6, 7, 10.6]) {
    // the little floodlights on the cornice
    F.sb(u - 0.11, u + 0.11, C1 + 0.01, C1 + 0.13, 0.22, 0.38, BLACK, 0.02);
    F.q([u - 0.09, C1 + 0.135, 0.36], [u + 0.09, C1 + 0.135, 0.36], [u + 0.09, C1 + 0.135, 0.24], [u - 0.09, C1 + 0.135, 0.24], lit(3, 1.8, 0.7)); // prettier-ignore
  }
}
const D0 = 1.3; // front of the beam under the balcony

// The long side of the wada, L metres: two floors of brick laid in white lime, tall shutters, a door with its name, and the railing with lamps along the lane. f looks at the lane from the middle
const longHouse = (F, ctx, L, deep) => {
  const { TEAK, LIME, BRICK } = VISH,
    K = near(F, ctx),
    B = brickwork(F, ctx),
    X = L / 2,
    EAVE = 6.5,
    MID = 3.35,
    DOOR = -6.4,
    TK = mul(TEAK, 1.5),
    tall = range(10, (i) => ({ u: DOOR + (i - 4) * 7.3, s: 3.55, sp: 5.75, hw: 0.52, k: 'f' })).filter((q) => Math.abs(q.u) < X - 1.6), // prettier-ignore
    low = tall.filter((_, i) => i % 2).map((q) => ({ ...q, u: q.u + 0.4, s: 1.1, sp: 2.5, hw: 0.42 })).filter((q) => Math.abs(q.u - DOOR) > 2), // prettier-ignore
    door = { u: DOOR, s: 0.12, sp: 2.5, hw: 0.72, k: 'f' };
  B.wall(-X, X, -1.6, MID, { op: [...low, door].sort((a, b) => a.u - b.u), t: BRICK, course: 9, block: 90, vary: 0, joint: 0.95 }); // prettier-ignore
  B.wall(-X, X, MID, EAVE + 0.3, { op: tall, t: BRICK, course: 9, block: 90, vary: 0, joint: 0.95 });
  // the ledge between the floors, teeth of brick below it
  mould(stone(F, ctx, 'painted'), -X, X, [[MID - 0.16, 0], [MID - 0.16, 0.05], [MID - 0.08, 0.06], [MID - 0.08, 0.11], [MID + 0.02, 0.12], [MID + 0.05, 0]], mul(LIME, 0.5)); // prettier-ignore
  for (let u = -X + 0.1; u < X; u += 0.34) K.bx(u, u + 0.16, MID - 0.25, MID - 0.16, 0, 0.05, [0.2, 0.1, 0.07], 'ktlr');
  for (const q of [...tall, ...low]) {
    F.reveal(q, 0.14, mul(LIME, 0.6));
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [q.u - q.hw, q.u - 0.01] : [q.u + 0.01, q.u + q.hw];
      F.f(a, b, q.s, q.sp, -0.1, mul(TK, 0.9), TK);
      for (const k of [0.1, 0.5, 0.88]) K.bx(a + 0.03, b - 0.03, lerp(q.s, q.sp, k) - 0.03, lerp(q.s, q.sp, k) + 0.03, -0.1, -0.07, mul(TK, 1.4), 'kblr'); // prettier-ignore
      F.bx(q.u + s * q.hw - 0.06, q.u + s * q.hw + 0.06, q.s, q.sp, -0.1, 0.03, mul(TK, 0.8), 'kb');
    }
    F.bx(q.u - 0.03, q.u + 0.03, q.s, q.sp, -0.1, -0.04, mul(TK, 1.3), 'kb');
    F.bx(q.u - q.hw - 0.16, q.u + q.hw + 0.16, q.sp - 0.012, q.sp + 0.12, -0.1, 0.05, mul(TK, 0.8), 'k');
    F.bx(q.u - q.hw - 0.1, q.u + q.hw + 0.1, q.s - 0.07, q.s + 0.012, -0.1, 0.07, mul(TK, 0.8), 'kb');
  }
  // the door: two leaves in three fields each, its board, and the letters on the wall over it
  {
    F.reveal(door, 0.26, mul(LIME, 0.6));
    F.f(door.u - 0.72, door.u + 0.72, door.s, door.sp, -0.24, mul(TEAK, 0.9));
    for (const s of [-1, 1]) F.sb(door.u + s * 0.79 - 0.09, door.u + s * 0.79 + 0.09, door.s, door.sp + 0.05, -0.2, 0.06, mul(TEAK, 1.3), 0.02, 'kb'); // prettier-ignore
    F.sb(door.u - 1, door.u + 1, door.sp - 0.015, door.sp + 0.17, -0.2, 0.08, mul(TEAK, 1.3), 0.02, 'k');
    for (const u of [-0.68, 0, 0.68]) F.bx(door.u + u - 0.045, door.u + u + 0.045, door.s, door.sp, -0.24, -0.16, mul(TEAK, 1.5), 'kb'); // prettier-ignore
    for (const k of [0.02, 0.33, 0.66, 0.95]) {
      const v = lerp(door.s, door.sp, k);
      F.bx(door.u - 0.7, door.u + 0.7, v, v + 0.09, -0.24, -0.17, mul(TEAK, 1.5), 'kb');
      for (const u of [-0.68, -0.34, 0, 0.34, 0.68]) boss(K, door.u + u, v + 0.045, [[0.045, -0.165], [0, -0.12]], 6, mul(TEAK, 2.2)); // prettier-ignore
    }
    F.sb(door.u - 0.72, door.u + 0.72, 2.72, 3.04, -0.03, 0.05, [0.17, 0.062, 0.028], 0.015, 'k');
    F.txt('vishS', door.u, 2.83, 0.055, 0.24, [0.02, 0.014, 0.01], { fit: 1.28 });
    F.txt('vishN', door.u, 5.93, 0.07, 0.62, [0.3, 0.03, 0.02], { fit: 4 });
    F.txt('pmcM', door.u, 6.33, 0.07, 0.24, [0.03, 0.06, 0.3], { fit: 2.8 });
    slab(F, ctx, 'slabs', door.u - 1.5, door.u + 1.5, -0.9, 0.12, 0, 0.9, TRIM, 0.03);
  }
  // --- roof: a house round its courts. On the lane one sees the edge of the half-round tiles from below
  const ridge = EAVE + 2.1,
    half = 4.4,
    side = (f, x, rows, hip = 0) => {
      // hip: how much shorter the ridge is on your right, so that it stays hidden behind the front
      f.tiles([-x, EAVE + 0.1, 0.62], [x, EAVE + 0.1, 0.62], [x - hip, ridge, -half], [-x, ridge, -half], rows, mul(TILE, 0.7), 0.5); // prettier-ignore
      f.tiles([x, EAVE, -half * 2], [-x, EAVE, -half * 2], [-x, ridge, -half], [x - hip, ridge, -half], 4, mul(TILE, 0.6), 0.6); // prettier-ignore
      f.bx(-x, x - hip, ridge - 0.06, ridge + 0.1, -half - 0.14, -half + 0.14, mul(TILE, 0.8), 'b');
      for (const s of [-1, 1]) {
        const c = [[s * x, EAVE, 0.3], [s * x, EAVE, -half * 2], [s > 0 ? x - hip : -x, ridge, -half]]; // prettier-ignore
        f.tri(...(s > 0 ? c : [c[1], c[0], c[2]]), mul(LIME, 0.5));
      }
    };
  side(F, X - 0.5, 12, 5);
  F.q([-X, EAVE + 0.3, 0], [X - 0.5, EAVE + 0.3, 0], [X - 0.5, EAVE + 0.02, 0.6], [-X, EAVE + 0.02, 0.6], mul(TEAK, 0.9), mul(TEAK, 0.6), [0, -0.9, 0.4]); // prettier-ignore
  for (let u = -X + 0.3; u < X - 0.6; u += 0.8) K.bx(u - 0.045, u + 0.045, EAVE - 0.03, EAVE + 0.14, 0, 0.58, mul(TEAK, 1.3), 'ktf'); // prettier-ignore
  F.bx(-X, X - 0.5, EAVE - 0.02, EAVE + 0.1, 0.585, 0.63, mul(TEAK, 0.8), 'klr');
  for (let u = -X + 0.1; u < X - 0.7; u += 0.26) K.poly(range(4, (i) => [u + 0.12 - Math.cos((i / 3) * PI) * 0.115, EAVE + 0.08 + Math.sin((i / 3) * PI) * 0.1]), 0.64, mul(TILE, 1.1)); // prettier-ignore
  // the sides that no street passes close to: plain
  const N = F.at(0, 0, -deep, PI),
    W = F.at(-X, 0, -deep / 2, PI / 2);
  for (const [f, x, a] of [
    [N, X - 3.45, 3.05],
    [W, deep / 2, 0],
  ]) {
    // prettier-ignore
    brickwork(f.at(a, 0, 0), ctx).f(-x, x, -1.6, EAVE + 0.3, 0, BRICK);
    side(f.at(a, 0, 0), a ? x : x - 0.4, 8);
  }
  F.q([-X + 3, EAVE - 0.6, -4], [X - 2, EAVE - 0.6, -4], [X - 2, EAVE - 0.6, -deep + 4], [-X + 3, EAVE - 0.6, -deep + 4], [0.04, 0.035, 0.03], undefined, [0, 1, 0]); // prettier-ignore
  block(F, ctx, -X, X - 2, -deep, 0);
  wallOf(F, ctx, X - 2, 0, X, 0);
  // --- railing on a low wall of black stone, open before the door, with lamps as on old streets
  const w = 1.08;
  for (const [a, b] of [
    [-X + 0.6, DOOR - 1.5],
    [DOOR + 1.5, X - 1.3],
  ]) {
    // prettier-ignore
    const n = Math.round((b - a) / 9);
    for (let i = 0; i < n; i++) {
      // the lane falls to the west, so the wall goes down in steps
      const [p, q] = [lerp(a, b, i / n), lerp(a, b, (i + 1) / n)],
        y = Math.max(footing(F, ctx, p, w), footing(F, ctx, q, w)) + 0.15,
        f = F.at(0, y, w);
      slab(f, ctx, 'basalt', p, q, -1, 0.48, -0.16, 0.16, BASALT, 0.04);
      const e = f.at(0, 0.48, 0);
      netRail(e, near(e, ctx), p + 0.08, q - 0.08, 0.9, 0.38, 3, false);
    }
    wallOf(F, ctx, a, w, b, w);
  }
  for (const u of [-X + 5, -X + 16, DOOR - 2.1, DOOR + 2.1, 8, 18.5, X - 6]) {
    const f = F.at(u, footing(F, ctx, u, w) + 0.15, w - 0.35),
      t = VISH.IRON;
    f.lathe(0, 0, [[0.16, -0.2], [0.16, 0.34], [0.1, 0.42], [0.06, 0.6], [0.05, 1.9], [0.075, 1.95], [0.045, 2], [0.04, 3.5], [0.065, 3.57], [0, 3.74]], 7, t); // prettier-ignore
    for (const s of Math.abs(u - DOOR) < 3 ? [u < DOOR ? 1 : -1] : [-1, 1]) {
      f.tube(range(6, (i) => [s * (0.04 + 0.5 * (1 - Math.cos((i / 5) * 1.57))), 2.95 + 0.5 * Math.sin((i / 5) * 1.57), 0, 0.022]), 4, t); // prettier-ignore
      f.lathe(s * 0.54, 0, [[0.02, 3.45], [0.03, 3.3], [0.14, 3.17]], 6, t, true); // prettier-ignore
      f.lathe(s * 0.54, 0, [[0.07, 2.92], [0.115, 3.17]], 6, lit(5, 2.9, 1.1), true); // prettier-ignore
      f.lathe(s * 0.54, 0, [[0, 2.8], [0.075, 2.92]], 6, t, true); // prettier-ignore
    }
    glowAt(f, ctx, 0, 2.9, 0.5, [15, 9, 3.8], 9);
  }
  // small lamps under the eaves wash the brick, as the photograph of 2024 shows beside the coloured light of that holiday
  for (let i = 0; i < 9; i++) {
    const u = lerp(-X + 4, X - 4, i / 8);
    F.bx(u - 0.3, u + 0.3, EAVE - 0.12, EAVE - 0.06, 0.08, 0.16, BLACK, '');
    F.q([u - 0.28, EAVE - 0.125, 0.09], [u + 0.28, EAVE - 0.125, 0.09], [u + 0.28, EAVE - 0.125, 0.15], [u - 0.28, EAVE - 0.125, 0.15], lit(4, 2.3, 0.9), undefined, [0, -1, 0]); // prettier-ignore
    if (i % 2 === 0) glowAt(F, ctx, u, EAVE - 0.7, 0.5, [9, 5, 1.9], 5);
  }
};

// ===== Tambdi Jogeshwari, the village goddess of Pune: the arch on the lane, the lamp pillar and the small black temple in its yard =====
const JOG = {
  WHITE: [0.6, 0.56, 0.48],
  BROWN: [0.26, 0.17, 0.075],
  PEACH: [0.62, 0.42, 0.22],
  PINK: [0.58, 0.19, 0.12],
  WALL: [0.56, 0.5, 0.38],
  ROOM: [0.56, 0.21, 0.045],
  BLACKSTONE: [0.07, 0.066, 0.064],
  EDGE: [0.1, 0.095, 0.09],
};
// a line moved sideways by d, to the left of its way
const aside = (pts, d) =>
  pts.map(([u, v], i) => {
    const way = (a, b) => {
        const [x, y] = [b[0] - a[0], b[1] - a[1]],
          l = Math.hypot(x, y) || 1;
        return [-y / l, x / l];
      },
      p = way(pts[Math.max(0, i - 1)], pts[i ? i : 1]),
      q = i + 1 < pts.length ? way(pts[i], pts[i + 1]) : p,
      m = [p[0] + q[0], p[1] + q[1]],
      k = Math.min(1.5, 2 / Math.max(0.2, m[0] ** 2 + m[1] ** 2));
    return [u + m[0] * k * d, v + m[1] * k * d];
  });
const jogArch = (F, ctx) => {
  const { WHITE, BROWN } = JOG,
    P = stone(F, ctx, 'painted'),
    K = near(F, ctx),
    PU = 2.79, // where the pillars stand
    HAND = 2.43, // the collar
    D = 0.27,
    thick = (v) => lerp(0.35, 0.31, v / HAND);
  const both = (half) => [...half.map(([u, v]) => [-u, v]), ...half.slice(0, -1).reverse()]; // from your left to your right
  const open = both([[2.44, HAND], [2.38, 2.5], [2.36, 2.58], [2.41, 2.68], [2.47, 2.8], [2.45, 2.94], [2.36, 3.07], [2.2, 3.18], [1.98, 3.25], [1.74, 3.25], [1.5, 3.18], [1.3, 3.06], [1.14, 2.9], [1.01, 3.05], [0.83, 3.17], [0.6, 3.24], [0.38, 3.23], [0.17, 3.16], [0.07, 3.22], [0, 3.36]]), // prettier-ignore
    half = [[PU + 0.31, HAND], [PU + 0.31, 2.96], [3.2, 3.12], [3.4, 3.27], [3.7, 3.37], [4.1, 3.43], [4.78, 3.48], [4.8, 3.95], [2.78, 3.95], [2.5, 4.13], [2.17, 4.33], [1.9, 4.46], [1.6, 4.58], [1.26, 4.68], [0.76, 4.75]], // prettier-ignore
    out = [...open, ...half, ...[...half].reverse().map(([u, v]) => [-u, v])];
  for (const [f, name] of [
    [P, true],
    [P.at(0, 0, 0, PI), false],
  ]) {
    // prettier-ignore
    f.poly(out, D, WHITE);
    // the thick line that follows the opening
    const [a, b] = [aside(open, 0.07), aside(open, 0.16)],
      g = F.at(0, 0, 0, name ? 0 : PI);
    for (const l of [a, b]) for (const p of l) p[0] = clamp1(p[0], 2.72);
    between(g, a.map((p) => [...p, D + 0.02]), b.map((p) => [...p, D + 0.02]), BROWN); // prettier-ignore
    between(g, a.map((p) => [...p, D]), a.map((p) => [...p, D + 0.02]), mul(BROWN, 0.6)); // prettier-ignore
    between(g, b.map((p) => [...p, D + 0.02]), b.map((p) => [...p, D]), mul(BROWN, 0.8)); // prettier-ignore
    // seven rays from the crown
    for (let i = -3; i <= 3; i++) {
      const n = Math.abs(i),
        [c, h, foot] = [[0, 0.26, 4.05], [0.78, 0.2, 4.03], [1.53, 0.2, 4.0], [2.3, 0.22, 3.985]][n], // prettier-ignore
        line = (o) =>
          range(6, (k) => {
            const t = k / 5,
              s = i < 0 ? -1 : 1;
            return [lerp(i * 0.215 + o * 0.055, s * c + o * h, t), lerp(4.71, foot, t) + Math.sin(t * PI) * 0.062 * n, D + 0.012]; // prettier-ignore
          });
      const [l, r] = [line(-1), line(1)];
      for (let k = 0; k < 5; k++) g.q(l[k + 1], r[k + 1], r[k], l[k], BROWN);
    }
  }
  for (let i = 0; i < out.length; i++) {
    const [a, b] = [out[i], out[(i + 1) % out.length]];
    if (a[1] === HAND && b[1] === HAND) continue;
    P.q([...b, D], [...a, D], [...a, -D], [...b, -D], mul(WHITE, 0.92));
  }
  // --- the crown: a flat lotus, a smaller one, and a bud
  P.loft([[4.72, 0.62, 0.3, 0.28], [4.76, 0.76, 0.42, 0.4], [4.87, 0.78, 0.44, 0.42], [4.96, 0.7, 0.4, 0.38], [5.02, 0.52, 0.32, 0.3], [5.07, 0.3, 0.24, 0.22]], WHITE, 7, 't'); // prettier-ignore
  F.loft(
    [
      [4.68, 0.74, 0.4, 0.38],
      [4.74, 0.76, 0.42, 0.4],
    ],
    BROWN,
    7,
    'b',
  );
  for (const back of [0, PI]) {
    const g = K.at(0, 0, 0, back);
    for (let i = -7; i <= 7; i++) {
      // petals round the edge
      const u = i * 0.1,
        w = 0.435 - Math.max(0, Math.abs(u) - 0.34) ** 2 * 1.9,
        arch = (r) => range(6, (k) => [u + Math.cos((k / 5) * PI) * r, 4.84 + Math.sin((k / 5) * PI) * r * 1.5]);
      g.poly([...arch(0.042), [u - 0.042, 4.78], [u + 0.042, 4.78]], w + 0.012, BROWN); // prettier-ignore
      g.poly([...arch(0.026), [u - 0.026, 4.78], [u + 0.026, 4.78]], w + 0.018, mul(WHITE, 1.05)); // prettier-ignore
    }
  }
  P.lathe(0, 0, [[0.2, 5.05], [0.25, 5.08], [0.275, 5.14], [0.25, 5.2], [0.14, 5.25]], 14, WHITE); // prettier-ignore
  F.lathe(
    0,
    0,
    [
      [0.24, 5.05],
      [0.262, 5.085],
    ],
    14,
    BROWN,
  );
  P.lathe(0, 0, [[0.08, 5.25], [0.13, 5.3], [0.11, 5.37], [0.07, 5.41], [0, 5.42]], 10, WHITE); // prettier-ignore
  for (let i = 0; i < 9; i++) {
    const f = K.at(0, 0, 0, (i / 9) * 2 * PI);
    f.poly([[-0.05, 5.1], [0.05, 5.1], [0.035, 5.17], [0, 5.21], [-0.035, 5.17]], 0.275, BROWN); // prettier-ignore
  }
  // --- the pillars: two brown stripes on each side, a foot with points, and a collar
  for (const s of [-1, 1]) {
    const g = F.at(s * PU, 0, 0),
      p = stone(g, ctx, 'painted');
    p.loft(
      [
        [-0.4, 0.35, 0.35, 0.03],
        [0, 0.35, 0.35, 0.03],
        [HAND, 0.31, 0.31, 0.03],
      ],
      WHITE,
      2,
      '',
    );
    p.bx(-0.31, 0.31, HAND, 3, -D, D, WHITE, 'kftb');
    for (let k = 0; k < 4; k++) {
      const f = g.at(0, 0, 0, (k * PI) / 2);
      for (const c of [-0.19, 0.19]) f.q([c - 0.04, 0.6, thick(0.6) + 0.006], [c + 0.04, 0.6, thick(0.6) + 0.006], [c + 0.036, HAND - 0.05, 0.318], [c - 0.036, HAND - 0.05, 0.318], BROWN); // prettier-ignore
      f.poly([[-0.345, -0.3], [0.345, -0.3], [0.34, 0.62], [0.23, 0.86], [0.115, 0.68], [0, 0.88], [-0.115, 0.68], [-0.23, 0.86], [-0.34, 0.62]], 0.354, BROWN); // prettier-ignore
    }
    g.loft([[HAND - 0.07, 0.32, 0.32, 0.06], [HAND - 0.045, 0.38, 0.38, 0.1], [HAND + 0.01, 0.395, 0.395, 0.1], [HAND + 0.05, 0.37, 0.37, 0.1], [HAND + 0.06, 0.3, 0.3, 0.06]], BROWN, 3, 't'); // prettier-ignore
    postAt(F, ctx, s * PU, 0, 0.4);
    // --- the niche on it. Its picture of the goddess is not copied: a warm lit field stands for it
    const f = F.at(s * PU, 0, D),
      k = near(f, ctx),
      C = 3.6,
      top = lobes(0, C, 0.45, 0.42, 7, { deep: 0.07, square: 0.9, tip: 0.05, per: 3 }),
      ring = (r, r2, w) => range(25, (i) => [Math.cos((i / 24) * 2 * PI) * r, C + Math.sin((i / 24) * 2 * PI) * r2, w]); // prettier-ignore
    sawn(f, [[-0.42, 3.2], [0.42, 3.2], ...[...top].reverse()], 0, 0.1, [0.02, 0.035, 0.05]); // prettier-ignore
    f.bx(-0.44, 0.44, 3.14, 3.2, 0, 0.13, mul(WHITE, 0.8), 'k');
    border(k, top.map(([u, v]) => [u * 0.86, C + (v - C) * 0.86]), [0, C], [1.05, 1.05], 0.1, 0.115, GOLD); // prettier-ignore
    f.poly(ring(0.31, 0.33, 0).slice(1).map(([u, v]) => [u, v]), 0.104, lit(0.5, 0.2, 0.06)); // prettier-ignore
    between(f, ring(0.35, 0.37, 0.115), ring(0.31, 0.33, 0.115), GOLD);
    for (const o of [-1, 1]) {
      for (const [u, v, r, a, t] of [
        [0.33, 3.36, 0.1, -1.5, 4.5],
        [0.19, 3.27, 0.085, -1.2, 4.5],
        [0.4, 3.52, 0.07, -1.6, 4],
      ])
        // prettier-ignore
        volute(f, o * u, v, 0.115, r, o > 0 ? a : PI - a, o * t, 0.032, [0.02, 0.17, 0.07], 8);
      for (const [u, v] of [[0.36, 3.5], [0.3, 3.44], [0.4, 3.43]]) boss(k, o * u, v, [[0.045, 0.14], [0.02, 0.15], [0, 0.17]], 5, mul(WHITE, 1.2)); // prettier-ignore
    }
    boss(k, 0, 3.27, [[0.06, 0.13], [0.03, 0.145], [0, 0.17]], 6, mul(WHITE, 1.2)); // prettier-ignore
    F.lathe(s * 4.42, 0, [[0, 3.34], [0.1, 3.38], [0.2, 3.42], [0.24, 3.47]], 10, mul(BROWN, 0.6), true); // prettier-ignore
  }
  // --- a brass lamp hangs from the right arm
  {
    const u = 4.42;
    for (let v = 2.72; v < 3.35; v += 0.06) K.bx(u - 0.012, u + 0.012, v, v + 0.045, -0.012, 0.012, BRONZE);
    F.lathe(u, 0, [[0.02, 2.72], [0.05, 2.68], [0.03, 2.62], [0.05, 2.56], [0.13, 2.5], [0.14, 2.47], [0.06, 2.43], [0.03, 2.38], [0, 2.34]].reverse(), 9, mul(GOLD, 0.7)); // prettier-ignore
    for (let i = 0; i < 5; i++) K.ball(u + Math.sin(i * 1.257) * 0.11, 2.53, Math.cos(i * 1.257) * 0.11, 0.018, lit(6, 3.2, 0.9), 4, 1.5, 2); // prettier-ignore
  }
  F.txt('pmcM', 0, 3.9, D + 0.03, 0.15, [0.3, 0.02, 0.025], { fit: 1.38 });
  F.txt('jog2', 0, 3.655, D + 0.03, 0.26, [0.3, 0.02, 0.025], { fit: 3.74 });
  for (const s of [-1, 1]) glowAt(F, ctx, s * 1.7, 2.7, 2.3, [11, 8.2, 4.8], 6);
};
const clamp1 = (v, m) => Math.max(-m, Math.min(m, v));

// The pillar on whose arms oil lamps stand at festivals; f on the ground in its middle
const jogDeepmal = (f, ctx) => {
  const S = stone(f, ctx, 'basalt'),
    at = (v) => lerp(0.95, 0.6, v / 4.95);
  S.lathe(0, 0, [[0.98, -0.4], [0.97, 0.1], ...range(6, (i) => [at(0.3 + i * 0.93), 0.3 + i * 0.93])], 18, BASALT);
  S.lathe(0, 0, [[0.6, 4.94], [0.68, 4.99], [0.69, 5.05], [0.63, 5.09], [0.66, 5.14]], 18, TRIM); // prettier-ignore
  S.lathe(0, 0, [[0.64, 5.12], [0.78, 5.24], [0.8, 5.27], [0.8, 5.46], [0.77, 5.5], [0, 5.52]], 8, TRIM, true, PI / 8); // prettier-ignore
  // stone arms for lamps
  [
    [0.5, 1.2],
    [2.5, 1.75],
    [4.4, 1],
    [-1.7, 1.5],
    [-0.25, 2.75],
    [0.85, 3.55],
    [3.2, 3.3],
    [-2.2, 3.7],
    [-0.7, 4.15],
  ].forEach(([a, v]) => {
    // prettier-ignore
    const e = f.at(0, v, 0, a),
      r = at(v);
    e.sb(-0.12, 0.12, 0.03, 0.2, r - 0.1, r + 0.3, BASALT, 0.03, 'k');
    e.sb(-0.08, 0.08, -0.14, 0.05, r - 0.1, r + 0.17, BASALT, 0.03, 'k');
  });
  // a string of small lamps wound round it, and the pole with its saffron cloth
  const turns = range(39, (i) => {
    const v = 1.7 + (i / 38) * 3.15,
      a = -1.3 + i * 0.52,
      r = at(v) + 0.04;
    return [Math.sin(a) * r, v, Math.cos(a) * r];
  });
  const K = near(f, ctx);
  K.tube(turns.map((p) => [...p, 0.008]), 3, BLACK); // prettier-ignore
  turns.forEach((p, i) => i % 2 || K.ball(p[0] * 1.03, p[1] - 0.03, p[2] * 1.03, 0.022, lit(5, 3, 1.2), 4, 1.3, 2));
  f.tube([[-1.05, 0, 0.35, 0.06], [-0.94, 1.9, 0.25, 0.058], [-0.83, 3.7, 0.16, 0.045]], 7, mul(SAFFRON, 0.8)); // prettier-ignore
  postAt(f, ctx, 0, 0, 1);
};

// The temple: a hall of black stone open in three arches, and a painted attic on it. T stands on the yard before its front and looks at the arch
const jogTemple = (T, ctx) => {
  const { PEACH, PINK, ROOM, BLACKSTONE, EDGE } = JOG,
    B = stone(T, ctx, 'basalt'),
    P = stone(T, ctx, 'painted'),
    K = near(T, ctx),
    X = 4.1,
    FL = 0.24,
    SP = 1.95,
    UP = 3.95,
    DEEP = 5.6,
    MAR = [0.42, 0.41, 0.38];
  // --- front: one wall with three arches of lobes cut into it
  const arches = [-2.55, 0, 2.55].map((c) => {
    const l = lobes(c, SP, 0.86, 0.98, 9, { deep: 0.09, square: 0.72, tip: 0.08, per: 3 });
    return [[c - 0.94, -0.3], [c - 0.94, SP - 0.16], [c - 0.86, SP - 0.06], ...l, [c + 0.86, SP - 0.06], [c + 0.94, SP - 0.16], [c + 0.94, -0.3]]; // prettier-ignore
  });
  // the wall in strips between the arches, so that every strip is a simple shape
  const mids = [-X, -1.275, 1.275, X];
  arches.forEach((l, i) => {
    B.poly([[mids[i], UP], [mids[i], -0.3], ...l, [mids[i + 1], -0.3], [mids[i + 1], UP]], 0, BLACKSTONE); // prettier-ignore
    for (let k = 0; k + 1 < l.length; k++) B.q([...l[k + 1], 0], [...l[k], 0], [...l[k], -0.62], [...l[k + 1], -0.62], mul(BLACKSTONE, 0.9)); // prettier-ignore
    // the second edge behind the first, as if carved again
    const c = (l[0][0] + l.at(-1)[0]) / 2,
      inner = lobes(c, SP, 0.86, 0.98, 9, { deep: 0.09, square: 0.72, tip: 0.08, per: 3 });
    border(B, inner.map(([u, v]) => [c + (u - c) * 1.06, SP + (v - SP) * 1.07]), [c, SP], [1.05, 1.06], 0, 0.035, EDGE); // prettier-ignore
    for (const s of [-1, 1]) slab(T, ctx, 'basalt', c + s * 1.02 - 0.15, c + s * 1.02 + 0.15, SP - 0.2, SP - 0.08, -0.1, 0.07, EDGE, 0.02, 'k'); // prettier-ignore
    for (const [u0, u1, v0, v1] of [[c - 1.14, c - 1.1, SP, 3.3], [c + 1.1, c + 1.14, SP, 3.3], [c - 1.14, c + 1.14, 3.3, 3.34]]) B.bx(u0, u1, v0, v1, 0, 0.03, EDGE, 'k'); // prettier-ignore
  });
  for (const s of [-1, 1]) {
    slab(T, ctx, 'basalt', s * 3.86 - 0.26, s * 3.86 + 0.26, -0.3, UP, -0.3, 0.09, BLACKSTONE, 0.04, 'k');
    slab(T, ctx, 'basalt', s * 3.86 - 0.31, s * 3.86 + 0.31, -0.3, 0.34, -0.3, 0.15, EDGE, 0.04, 'k');
    B.q([s * X, -0.3, s > 0 ? 0 : -DEEP], [s * X, -0.3, s > 0 ? -DEEP : 0], [s * X, UP, s > 0 ? -DEEP : 0], [s * X, UP, s > 0 ? 0 : -DEEP], BLACKSTONE); // prettier-ignore
  }
  B.f(-X, X, 3.5, 3.56, 0.02, EDGE);
  const ring = [[-X, 0, -DEEP], [-X, 0, 0], [X, 0, 0], [X, 0, -DEEP]]; // prettier-ignore
  B.sweep(ring, [[-0.5, 4.3], [0.24, 4.28], [0.28, 4.24], [0.28, 4.16], [0.2, 4.1], [0.16, 4.02], [0.08, 3.96], [0, 3.9]], EDGE); // prettier-ignore
  // --- attic: niches with lobed heads in pink, a round moulding, and a parapet of leaves
  const Y = 4.28,
    attic = (f, h, n, w) => {
      const p = stone(f, ctx, 'painted'),
        one = (2 * h) / n,
        [v0, v1, m1, top] = [Y + 0.14, Y + 0.94, Y + 1.2, Y + 1.68];
      p.f(-h, h, Y - 0.02, v1 + 0.1, w, PEACH);
      p.f(-h, h, m1 - 0.02, top - 0.16, w - 0.02, PINK);
      for (let i = 0; i < n; i++) {
        const c = -h + (i + 0.5) * one,
          [a, b] = [one * 0.42, one * 0.34],
          head = lobes(c, v0 + 0.5, b, 0.2, 5, { deep: 0.14, square: 0.8, tip: 0.02, per: 2 });
        // the pink field with its niche
        p.poly([[c - a, v0], [c - a, v1], [c + a, v1], [c + a, v0], [c + b, v0 + 0.03], ...[...head].reverse(), [c - b, v0 + 0.03]], w + 0.012, PINK); // prettier-ignore
        f.poly([[c - b, v0 + 0.03], ...head, [c + b, v0 + 0.03]], w + 0.004, mul(PEACH, 0.72)); // prettier-ignore
        for (const s of [-1, 1]) f.bx(c + s * (a + 0.01) - 0.012, c + s * (a + 0.01) + 0.012, v0, v1, w, w + 0.03, PEACH, 'kbt'); // prettier-ignore
        // leaves: pink ones that stand up over the edge, and yellow ones between them
        const q = one / 2;
        const leafAt = (u, v, hw, hh, t, d) => {
          const o = [[0, -1], [0.45, -0.72], [0.55, -0.4], [0.9, -0.2], [1, 0.25], [0.8, 0.62], [0.42, 0.86], [0, 1]].map(([x, y]) => [u + x * hw, v + y * hh]); // prettier-ignore
          f.poly([...o, ...o.slice(1, -1).reverse().map(([x, y]) => [2 * u - x, y])], w + d, t); // prettier-ignore
        };
        leafAt(c, top - 0.2, q * 0.92, 0.21, mul(PINK, 1.1), 0.03);
        f.at(0, 0, 0, PI).poly([[-c - q * 0.8, top - 0.2], [-c + q * 0.8, top - 0.2], [-c, top]], -w + 0.02, PINK); // prettier-ignore
        if (i) leafAt(c - q, top - 0.31, q * 0.9, 0.17, mul(PEACH, 1.1), 0.02);
      }
    };
  const AX = 3.95,
    CH = 0.5;
  attic(T, AX - CH, 17, 0.02);
  const sideLong = DEEP - 1;
  for (const s of [-1, 1]) {
    const m = [s * (AX - CH / 2), 0.02 - CH / 2];
    attic(T.at(m[0], 0, m[1], (-s * PI) / 4), CH * 0.707, 3, 0);
    attic(T.at(s * AX, 0, -CH - sideLong / 2, (-s * PI) / 2), sideLong / 2, 9, 0);
  }
  const way = [[-AX, 0, -CH - sideLong], [-AX, 0, -CH], [-AX + CH, 0, 0.02], [AX - CH, 0, 0.02], [AX, 0, -CH], [AX, 0, -CH - sideLong]]; // prettier-ignore
  P.sweep(way, [[-0.1, Y + 1.24], [0.06, Y + 1.23], [0.13, Y + 1.18], [0.13, Y + 1.13], [0.07, Y + 1.07], [0.03, Y + 1.0], [0, Y + 0.96]], PINK); // prettier-ignore
  T.q([-AX, Y + 1.1, -0.1], [AX, Y + 1.1, -0.1], [AX, Y + 1.1, -DEEP], [-AX, Y + 1.1, -DEEP], [0.1, 0.09, 0.08], undefined, [0, 1, 0]); // prettier-ignore
  // --- inside: ochre walls, pale stone with a dark border on the floor, and the light of the shrine behind the middle arch
  const H = -3.6;
  T.q([-X, FL, 0], [X, FL, 0], [X, FL, H], [-X, FL, H], MAR, mul(MAR, 0.8), [0, 1, 0]);
  T.q([-X, 3.2, H], [X, 3.2, H], [X, 3.2, -0.62], [-X, 3.2, -0.62], mul(ROOM, 0.5), undefined, [0, -1, 0]);
  T.at(0, 0, -0.62, PI).poly(
    [
      [-X, 3.2],
      [X, 3.2],
      [X, 3],
      [-X, 3],
    ],
    0,
    mul(ROOM, 0.5),
  );
  for (const s of [-1, 1]) {
    T.f(s > 0 ? 1.15 : -X, s > 0 ? X : -1.15, FL, 3.2, H, ROOM, mul(ROOM, 0.7));
    T.q([s * (X - 0.1), FL, s > 0 ? 0 : H], [s * (X - 0.1), FL, s > 0 ? H : 0], [s * (X - 0.1), 3.2, s > 0 ? H : 0], [s * (X - 0.1), 3.2, s > 0 ? 0 : H], ROOM); // prettier-ignore
    // doors to the passage round the shrine
    const q = { u: s * 2.6, s: FL, sp: 2, hw: 0.42, k: 'f' };
    T.pane(q, H + 0.02, [0.1, 0.03, 0.02], [0.18, 0.06, 0.02]);
    T.band(q, 0.09, H, H + 0.06, mul(PINK, 0.8), undefined, 3, 1);
    T.bx(s * 1.15 - 0.1, s * 1.15 + 0.1, FL, 3.2, -0.8, -0.6, mul(ROOM, 0.8), 'b');
  }
  {
    const h = 1.15,
      l = lobes(0, 1.85, 0.95, 0.75, 9, { deep: 0.1, square: 0.75, tip: 0.05, per: 2 });
    T.poly([[-h, 3.2], [-h, FL], [-0.95, FL], ...l, [0.95, FL], [h, FL], [h, 3.2]], H, mul(ROOM, 1.1)); // prettier-ignore
    border(T, l, [0, 1.85], [1.08, 1.11], H, H + 0.06, [0.65, 0.42, 0.14]);
    T.f(-h, h, FL, 2.8, H - 0.9, lit(0.5, 0.2, 0.05), lit(0.9, 0.42, 0.1));
    T.f(-0.62, 0.62, 1.15, 2.05, H - 0.86, lit(2.1, 1.15, 0.36), lit(2.6, 1.5, 0.5)); // no image of the goddess, only her light
    for (const s of [-1, 1]) T.bx(s * 0.68 - 0.06, s * 0.68 + 0.06, FL, 2.12, H - 0.88, H - 0.78, mul(GOLD, 0.9), 'kb');
    T.bx(-0.74, 0.74, 2.06, 2.18, H - 0.88, H - 0.76, mul(GOLD, 0.9), 'k');
    T.bx(-0.74, 0.74, FL, 1.1, H - 0.9, H - 0.5, mul(MAR, 0.8), 'kb');
  }
  // --- before it: the step, the bell, the festoon, the pennant
  slab(T, ctx, 'painted', -3.5, 3.5, -0.3, FL, 0, 0.75, MAR, 0.03);
  T.lathe(0, 0.16, [[0.05, 2.98], [0.07, 2.94], [0.1, 2.9], [0.115, 2.78], [0.135, 2.68], [0.19, 2.6], [0.195, 2.57], [0.16, 2.57]].reverse(), 12, mul(GOLD, 0.55)); // prettier-ignore
  T.ball(0, 2.56, 0.16, 0.04, BRONZE, 6);
  for (let v = 2.97; v < 3.72; v += 0.07) K.bx(-0.012, 0.012, v, v + 0.05, 0.148, 0.172, BRONZE);
  T.bx(-0.02, 0.02, 3.68, 3.74, 0, 0.18, BLACK);
  const hooks = [-3.65, -2.25, -1.15, 0, 1.15, 2.25, 3.65].map((u) => [u, 3.62, 0.12]);
  T.string(hooks, 0.3, 0.55, lit(4.2, 2.3, 0.8), 0.02);
  // the pennant, in folds: how far it goes to your left and right at each height
  const cloth = [[2.35, 0.03, 0.05], [2.6, -0.04, 0.1], [2.85, -0.1, 0.13], [3.05, -0.14, 0.2], [3.25, -0.15, 0.27], [3.5, -0.12, 0.24], [3.8, -0.08, 0.15], [4.1, -0.04, 0.07], [4.38, 0, 0.015]]; // prettier-ignore
  T.sheet(
    cloth.map(([v, a, b]) => range(13, (k) => [1.12 + lerp(a, b, k / 12), v + Math.sin(k * 0.9) * 0.02, 0.26 + Math.sin((k / 12) * 9 + v) * (b - a) * 0.16])), // prettier-ignore
    mul(SAFFRON, 0.8),
  );
  // --- the stone basin with its lobed rim, and the goddess's lion, which looks at her
  {
    const f = T.at(0, 0, 2.35),
      bowl = [[0.8, -0.2, 0], [0.84, 0.1, 0], [1.02, 0.42, 1], [1.14, 0.6, 1], [1.2, 0.62, 1], [1.2, 0.72, 1], [1.08, 0.73, 1], [0.95, 0.55, 1], [0.85, 0.3, 0.4], [0, 0.26, 0]], // prettier-ignore
      red = [0.3, 0.11, 0.08];
    f.sheet(
      bowl.map(([r, v, k]) => range(49, (i) => {
        const a = (i / 48) * 2 * PI,
          R = r * (1 - 0.06 * k * (1 - Math.abs(Math.sin(a * 6)) ** 0.7));
        return [Math.sin(a) * R * 1.15, v, Math.cos(a) * R * 0.85];
      })), // prettier-ignore
      (row) => (row < 3 ? red : [0.16, 0.15, 0.14]),
    );
    f.sb(-0.16, 0.16, 0.73, 0.78, -1.1, 0.95, MAR, 0.015, '');
    f.lathe(0, 0.2, [[0.08, 0.78], [0.13, 0.84], [0.12, 0.94], [0.09, 0.97]], 9, BLACK); // prettier-ignore
    const l = T.at(0, 0, 1),
      t = [0.3, 0.14, 0.07];
    l.sb(-0.3, 0.3, -0.2, 0.62, -0.4, 0.3, [0.07, 0.2, 0.26], 0.03);
    l.tube([[0, 0.78, 0.16, 0.16], [0, 0.87, 0.02, 0.2], [0, 1.02, -0.14, 0.17], [0, 1.16, -0.25, 0.13]], 9, t); // prettier-ignore
    l.ball(0, 1.27, -0.3, 0.15, mul(t, 0.85), 8, 1, 5);
    l.sb(-0.05, 0.05, 1.18, 1.27, -0.48, -0.38, t, 0.02, 'f');
    for (const s of [-1, 1]) {
      l.ball(s * 0.16, 0.76, 0.06, 0.13, t, 7, 1.15, 4);
      l.tube([[s * 0.11, 1.02, -0.2, 0.06], [s * 0.12, 0.8, -0.27, 0.05], [s * 0.12, 0.65, -0.32, 0.055]], 6, t); // prettier-ignore
      l.ball(s * 0.1, 1.39, -0.28, 0.035, t, 5, 1.2, 3);
    }
    l.tube([[0, 0.72, 0.28, 0.035], [0.16, 0.66, 0.3, 0.033], [0.27, 0.7, 0.18, 0.03], [0.24, 0.8, 0.1, 0.035]], 6, t); // prettier-ignore
    postAt(T, ctx, 0, 2.35, 1.1);
  }
  wallOf(T, ctx, -X, 0.1, X, 0.1);
  glowAt(T, ctx, 0, 2.2, -2, [20, 9.5, 2.8], 7);
  for (const s of [-1, 1]) glowAt(T, ctx, s * 2.6, 2.3, -1.9, [13, 6, 1.8], 5);
  for (const s of [-1, 1]) glowAt(T, ctx, s * 2.3, 3.2, 2.6, [13, 8.5, 4.5], 8);
};
// The houses round the yard: two floors of plain cream plaster, shutters on the ground, a strip of tin over them
const jogHouses = (T, ctx) => {
  const { WALL } = JOG,
    TOP = 6.3,
    face = (f, a, b, shops) => {
      const n = Math.max(1, Math.round((b - a) / 2.6)),
        up = range(n, (i) => ({ u: lerp(a, b, (i + 0.5) / n), s: 3.85, sp: 4.95, hw: 0.45, k: 'f' }));
      const p = stone(f, ctx, 'painted');
      p.wall(a, b, -0.6, TOP, { op: up, t: WALL, course: 9, block: 90, vary: 0, joint: 0.97 });
      mould(p, a, b, [[TOP - 0.55, 0], [TOP - 0.5, 0.12], [TOP - 0.42, 0.13], [TOP - 0.38, 0]], mul(WALL, 0.9), 'lr'); // prettier-ignore
      mould(p, a - 0.05, b + 0.05, [[TOP - 0.1, 0], [TOP - 0.1, 0.08], [TOP, 0.08], [TOP, -0.25]], mul(WALL, 0.9), 'lr'); // prettier-ignore
      up.forEach((q, i) => {
        f.reveal(q, 0.14, WALL);
        f.pane(q, -0.13, ...(i % 3 === 1 ? [lit(0.5, 0.27, 0.1), lit(0.75, 0.42, 0.17)] : [DARK]));
        for (let k = 1; k < 7; k++) f.bx(q.u - 0.45, q.u + 0.45, q.s + k * 0.157 - 0.012, q.s + k * 0.157 + 0.012, -0.06, -0.035, STEEL, 'klr'); // prettier-ignore
        for (const s of [-1, 1]) f.at(q.u + s * 0.46, 0, 0, s * 0.5).bx(s > 0 ? 0 : -0.42, s > 0 ? 0.42 : 0, q.s, q.sp, 0, 0.035, [0.2, 0.15, 0.24], ''); // prettier-ignore
        slab(f, ctx, 'painted', q.u - 0.6, q.u + 0.6, q.sp + 0.06, q.sp + 0.14, 0, 0.4, WALL, 0.02, 'k');
      });
      if (!shops) return;
      const m = Math.max(1, Math.round((b - a) / 2.5)),
        one = (b - a) / m;
      for (let i = 0; i < m; i++) {
        const [u0, u1] = [a + i * one + 0.18, a + (i + 1) * one - 0.18],
          t = [[0.05, 0.13, 0.15], [0.16, 0.08, 0.06], [0.1, 0.11, 0.12]][i % 3]; // prettier-ignore
        for (let k = 0; k < 20; k++) {
          const v = 0.06 + k * 0.118;
          f.q([u0, v, 0.02], [u1, v, 0.02], [u1, v + 0.06, 0.055], [u0, v + 0.06, 0.055], t);
          f.q([u0, v + 0.06, 0.055], [u1, v + 0.06, 0.055], [u1, v + 0.118, 0.02], [u0, v + 0.118, 0.02], mul(t, 1.3));
        }
        for (const u of [u0, u1]) f.bx(u - 0.05, u + 0.05, 0, 2.5, 0, 0.08, mul(t, 0.7), 'kb');
        f.bx(u0 - 0.05, u1 + 0.05, 2.42, 2.68, 0, 0.14, mul(t, 0.8), 'k');
      }
      const r = Math.round((b - a) / 0.16);
      f.sheet(
        [[2.72, 1], [2.98, 0]].map(([v, w]) => range(r * 2 + 1, (i) => [lerp(a - 0.1, b + 0.1, i / (2 * r)), v + (i % 2) * 0.035, w])), // prettier-ignore
        [0.13, 0.12, 0.115],
      );
      f.bx(a - 0.1, b + 0.1, 2.68, 2.72, 0.94, 0.99, BROWN, '');
    };
  const wing = (a, b, front, inner) => {
    const m = (a + b) / 2,
      h = (b - a) / 2;
    face(T.at(m, 0, front), -h, h, true);
    const d = front + 10;
    // the side on the yard, and the one on the outside
    face(T.at(inner > 0 ? b : a, 0, front - d / 2, (-inner * PI) / 2), -d / 2, d / 2, false);
    stone(T.at(inner > 0 ? a : b, 0, front - d / 2, (inner * PI) / 2), ctx, 'painted').f(-d / 2, d / 2, -0.6, TOP, 0, WALL); // prettier-ignore
    T.q([a, TOP - 0.15, front], [b, TOP - 0.15, front], [b, TOP - 0.15, -10], [a, TOP - 0.15, -10], CONC, undefined, [0, 1, 0]); // prettier-ignore
    block(T, ctx, a, b, -10, front);
  };
  wing(5.2, 10.4, 6, -1);
  wing(-9.1, -5, 5.5, 1);
  const f = T.at(0, 0, -6.2);
  stone(f, ctx, 'painted').f(-5, 5.2, -0.6, TOP, 0, WALL);
  stone(T.at(0.65, 0, -10, PI), ctx, 'painted').f(-9.75, 9.75, -0.6, TOP, 0, WALL);
  T.q([-5, TOP - 0.15, -6.2], [5.2, TOP - 0.15, -6.2], [5.2, TOP - 0.15, -10], [-5, TOP - 0.15, -10], CONC, undefined, [0, 1, 0]); // prettier-ignore
  block(T, ctx, -5, 5.2, -10, -0.1);
};
// F stands under the middle of the arch and looks over the lane
function jogeshwari(g, l, ctx) {
  const F = frame(g, l, ctx),
    on = (u, w, turn = 0) => F.at(u, footing(F, ctx, u, w) + 0.15, w, turn);
  jogArch(F, ctx);
  const T = on(2.21, -12.11, 0.189);
  jogTemple(T, ctx);
  jogHouses(T, ctx);
  jogDeepmal(T.at(-4.93, 0, 7.1), ctx);
  glowAt(T, ctx, -3.2, 1.2, 8.8, [13, 9, 5], 7);
}
