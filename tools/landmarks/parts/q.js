// ===== the footbridge by Sambhaji Udyan station, shaped like a tanpura: a leaning mast with strings, and a gourd of steel hoops round its foot =====
// l.p: its middle line from the Peth side, l.half: half its width with the ledges, l.up: height of the deck over the river, l.at: metres along where the mast stands, l.piers: its other pillars,
// l.ways: a paved path from the street to an end of it, { p: the line from the street on, gate: [x, z, x, z] where the wall is open for it }.
// l.link: a way from the deck into the station, [x, z in the middle of the deck, x, z, y at the edge of the station's floor].
// Measured on nine night photos (Wikimedia Commons, see CREDITS.md). What glows there glows in ctx.show, which knows no shading, so light and shade are in the tones given here.
// In the frame of the mast: u across, v up from the deck, w along the line towards the station
function tanpura(g, l, ctx) {
  // the line without its corners, so that the railing runs smoothly
  let way = pairs(l.p);
  for (let k = 0; k < 3; k++)
    way = [
      way[0],
      ...way.slice(1).flatMap((b, i) => {
        const a = way[i],
          at = (t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
        return [...(i ? [at(0.25)] : []), ...(i + 2 < way.length ? [at(0.75)] : [])];
      }),
      way.at(-1),
    ];
  const line = along(way),
    n = Math.round(line.L / 2.5),
    P = range(n + 1, (i) => line.at((line.L * i) / n)),
    foot = (q) => ctx.y(q.x, q.z) + 0.16,
    ease = (t) => {
      t = Math.max(0, Math.min(1, t));
      return t * t * (3 - 2 * t);
    },
    top = P.map((_, i) => {
      const d = (line.L * i) / n;
      return d < line.L / 2 ? lerp(foot(P[0]), l.up, ease(d / 32)) : lerp(foot(P[n]), l.up, ease((line.L - d) / 28));
    }),
    D = onDeck(g, { ...l, p: P.flatMap((q) => [q.x, q.z]), top, n }, ctx),
    { A, W, topAt, spot } = D,
    LEDGE = 0.95, // from the railing to the edge
    // half the width of the deck: it swells round the mast, whose legs stand on it
    wide = (d) => {
      const x = (d - l.at - 1) / 15;
      return l.half + (Math.abs(x) < 1 ? 2.5 * (1 + Math.cos(PI * x)) : 0);
    },
    half = range(n + 1, (i) => wide((A.L * i) / n)),
    CON = [0.46, 0.45, 0.42],
    WET = [0.075, 0.066, 0.06],
    STEELY = [0.32, 0.33, 0.35],
    E = ctx.show ?? g,
    S = world(E, ctx),
    N = world(ctx.fine ?? g, ctx),
    // one colour at a time. It starts at the mast and runs outwards
    from = (d) => 0.1 + Math.abs(d - l.at) / 150,
    luck = (i) => Math.abs(Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1, // the same every time, and no draw from the row of chances
    link = l.link && hole(l.link);
  // where the railing is open for the way into the station: from which segment to which, and on which side
  function hole([x, z, x1, z1, y]) {
    const near = (q) => Math.hypot(q.x - x, q.z - z),
      i = P.reduce((m, q, j) => (near(q) < near(P[m]) ? j : m), 0),
      q = A.at((A.L * i) / n),
      s = Math.sign(-q.tz * (x1 - x) + q.tx * (z1 - z));
    return { s, i0: i - 1, i1: i + 1, to: [x1, y, z1], at: (side, j) => side === s && j >= i - 1 && j < i + 1 };
  }
  // Along one edge of the deck. sec: [metres outwards from the edge, height], from the inside over the top and down; t: a tone for each step, or f(step, which end of it, segment)
  const edge = (F, s, sec, t) => {
    for (let i = 0; i < n; i++)
      for (let j = 0; j + 1 < sec.length; j++) {
        if (link?.at(s, i) && sec[j + 1][1] > -0.3) continue;
        const at = (k, m) => spot(k, s * (half[k] + sec[m][0]), sec[m][1]),
          [a, b] = typeof t === 'function' ? [t(j, 0, i), t(j, 1, i)] : [t[j], t[j]];
        if (s > 0) F.q(at(i + 1, j), at(i, j), at(i, j + 1), at(i + 1, j + 1), a, b);
        else F.q(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), a, b);
      }
  };
  // ----- the deck: dark wet slabs, a kerb with the railing, a ledge with the feet of the strings, and a tall side in coloured light
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 8; k++) {
      const at = (q, m) => spot(q, (half[q] - LEDGE) * (m / 4 - 1));
      W.q(
        at(i, k),
        at(i, k + 1),
        at(i + 1, k + 1),
        at(i + 1, k),
        mul([0.082, 0.066, 0.055], 0.75 + 0.5 * luck(i * 8 + k)),
      );
    }
  for (const s of [-1, 1]) {
    edge(W, s, [[-LEDGE, 0], [-LEDGE, 0.13], [-LEDGE + 0.26, 0.13], [-LEDGE + 0.26, -0.05], [-0.09, -0.05], [-0.09, 0.07], [0, 0.07]], [WET, mul(CON, 0.3), WET, WET, WET, mul(CON, 0.4)]); // prettier-ignore
    const panel = (i) => 0.92 + 0.16 * luck(i >> 1), // it is cast in pieces of five metres
      bright = [1.55, 1.25, 0, 1.05, 0.58, 0.14];
    edge(S, s, [[0, 0.07], [0.05, -0.15]], (j, e, i) => play(bright[j + e] * panel(i), 0, from((A.L * (i + 0.5)) / n))); // prettier-ignore
    edge(W, s, [[0.05, -0.15], [-0.02, -0.19], [0.02, -0.2]], [DARK, DARK]); // prettier-ignore
    edge(S, s, [[0.02, -0.2], [-0.2, -0.8], [-0.8, -1.5]], (j, e, i) => play(bright[j + e + 3] * panel(i), 0, from((A.L * (i + 0.5)) / n))); // prettier-ignore
    // the line of light under the coping
    for (const [i0, i1] of link?.s === s ? [[0, link.i0], [link.i1, n]] : [[0, n]])
      S.tube(range(i1 - i0 + 1, (i) => [...spot(i + i0, s * (half[i + i0] + 0.055), -0.165), 0.022]), 3, play(4.6, 0, 0.25)); // prettier-ignore
  }
  for (let i = 0; i < n; i++) W.q(spot(i, half[i] - 0.8, -1.5), spot(i, -half[i] + 0.8, -1.5), spot(i + 1, -half[i + 1] + 0.8, -1.5), spot(i + 1, half[i + 1] - 0.8, -1.5), mul(CON, 0.3)); // prettier-ignore
  // joints between the slabs, seen only from near by
  for (let d = 0.6; d < A.L; d += 0.62) {
    const at = (x, o) => {
        const q = A.at(d + x);
        return [q.x - q.tz * o, topAt(q) + 0.006, q.z + q.tx * o];
      },
      o = wide(d) - LEDGE;
    N.q(at(0, -o), at(0, o), at(0.022, o), at(0.022, -o), BLACK);
  }
  for (let o = -4; o <= 4; o++) for (let i = 0; i < n; i++) N.q(spot(i, o * 0.66 - 0.011, 0.006), spot(i, o * 0.66 + 0.011, 0.006), spot(i + 1, o * 0.66 + 0.011, 0.006), spot(i + 1, o * 0.66 - 0.011, 0.006), BLACK); // prettier-ignore
  // ----- the railing: flat posts that lean outwards, a round handrail, and slanted slats that change their direction from bay to bay.
  // at(d, v, x): d metres along it, v above the kerb, x outwards; s: 1 when outwards is to the right of its way
  const fence = (L, at, s, step = 2.5) => {
    const bays = Math.max(1, Math.round(L / 1.9)),
      bay = L / bays,
      n = Math.max(1, Math.round(L / step));
    for (const [v, r] of [
      [1.04, 0.03],
      [0.84, 0.014],
      [0.14, 0.014],
    ])
      W.tube(
        range(n + 1, (i) => [...at((L * i) / n, v, 0), r]),
        r > 0.02 ? 6 : 4,
        mul(STEELY, r > 0.02 ? 1.5 : 1),
      );
    for (let i = 0; i <= bays; i++) {
      const d = Math.min(L - 0.05, Math.max(0.05, i * bay)),
        [a, b] = [d - 0.035, d + 0.035].map((x) => (v, y) => at(x, v, y));
      for (const y of [-0.045, 0.045]) W.q(...(y * s > 0 ? [a(0, y), b(0, y), b(1.02, y), a(1.02, y)] : [b(0, y), a(0, y), a(1.02, y), b(1.02, y)]), mul(STEELY, 0.55)); // prettier-ignore
      for (const f of [a, b]) W.q(f(0, -0.045), f(0, 0.045), f(1.02, 0.045), f(1.02, -0.045), mul(STEELY, 0.4));
      if (i === bays) break;
      for (let k = 0; k < 9; k++) {
        const x = d + 0.1 + ((bay - 0.42) * k) / 8,
          [p, r] = i % 2 ? [x, x + 0.24] : [x + 0.24, x];
        N.q(at(p, 0.15, 0), at(p + 0.035, 0.15, 0), at(r + 0.035, 0.83, 0), at(r, 0.83, 0), mul(STEELY, 0.8));
      }
    }
  };
  for (const s of [-1, 1])
    for (const [i0, i1] of link?.s === s
      ? [
          [0, link.i0],
          [link.i1, n],
        ]
      : [[0, n]]) {
      // prettier-ignore
      const d0 = (A.L * i0) / n;
      fence((A.L * (i1 - i0)) / n, (d, v, x) => {
        const q = A.at(d0 + d),
          k = s * (wide(d0 + d) - LEDGE + 0.13 + 0.16 * v + x);
        return [q.x - q.tz * k, topAt(q) + 0.13 + v, q.z + q.tx * k];
      }, s); // prettier-ignore
    }
  // a slim black post and a tube of light
  const lamp = (f, lights) => {
    f.lathe(0, 0, [[0.13, 0], [0.13, 0.03], [0.05, 0.05], [0.05, 1.55]], 8, BLACK); // prettier-ignore
    f.lathe(0, 0, [[0.062, 1.55], [0.062, 2.8]], 8, lit(9, 6.6, 3.7)); // prettier-ignore
    f.lathe(0, 0, [[0.068, 2.8], [0.068, 2.84], [0.001, 2.85]], 8, BLACK); // prettier-ignore
    if (lights) ctx.light(...f.P(0, 2.2, 0), [175, 120, 64], 15);
  };
  // ----- one row of lamps along the middle
  const lamps = Math.round((A.L - 10) / 6.6);
  for (let i = 0; i <= lamps; i++) {
    const q = A.at(5 + ((A.L - 10) * i) / lamps),
      f = new Fr(g, q.x, topAt(q), q.z, Math.atan2(q.tz, q.tx), ctx.rnd);
    lamp(f, i % 2);
  }
  // ----- the way into the station: it leaves the deck through the gap, narrows, and ends at the edge of the station's floor
  if (link) {
    const { s, i0, i1, to } = link,
      ends = [i0, i1].map((i) => [spot(i, s * (half[i] - LEDGE)), spot(i, s * half[i])]), // at the railing, and at the edge
      mid = ends[0][1].map((x, k) => lerp(x, ends[1][1][k], 0.5)),
      L = Math.hypot(to[0] - mid[0], to[2] - mid[2]),
      [tx, tz] = [(to[0] - mid[0]) / L, (to[2] - mid[2]) / L],
      WAY = 2.1,
      // its two sides, each from the deck to the station
      sides = ends.map(([a, b]) => {
        const e = Math.sign(-(b[0] - mid[0]) * tz + (b[2] - mid[2]) * tx),
          at = (d) => [mid[0] + tx * d - tz * e * WAY, lerp(mid[1], to[1], d / L), mid[2] + tz * d + tx * e * WAY];
        return { e, p: [a, b, at(1.6), at(L)] };
      }),
      [left, right] = sides[0].e < 0 ? sides : [...sides].reverse(); // left and right of whoever goes to the station
    for (let i = 0; i < 3; i++) {
      const [a, b, c, d] = [left.p[i], right.p[i], right.p[i + 1], left.p[i + 1]].map(([x, y, z]) => [x, y + 0.004, z]);
      W.q(a, b, c, d, [0.082, 0.066, 0.055]);
      if (i) W.q(...[d, c, b, a].map(([x, y, z]) => [x, y - 0.8, z]), mul(CON, 0.3)); // prettier-ignore
    }
    for (const { e, p } of sides) {
      const flat = along(p.map(([x, , z]) => [x, z])),
        at = (d, v, x) => {
          const q = flat.at(d),
            k = e * (x + 0.16 * Math.max(0, v - 0.13) - 0.12);
          return [q.x - q.tz * k, lerp(p[q.i - 1][1], p[q.i][1], q.k) + v, q.z + q.tx * k];
        },
        cut = [0, ...range(3, (i) => p.slice(0, i + 2).reduce((n, q, j, a) => n + (j ? Math.hypot(q[0] - a[j - 1][0], q[2] - a[j - 1][2]) : 0), 0))]; // prettier-ignore
      for (let i = 0; i < 3; i++) {
        const [a, b] = [cut[i] + 0.001, cut[i + 1] - 0.001],
          face = (F, x0, v0, x1, v1, t, t2 = t) => F.q(...(e > 0 ? [at(b, v0, x0), at(a, v0, x0), at(a, v1, x1), at(b, v1, x1)] : [at(a, v0, x0), at(b, v0, x0), at(b, v1, x1), at(a, v1, x1)]), t, t2); // prettier-ignore
        face(W, -0.12, 0, -0.12, 0.13, mul(CON, 0.3));
        face(W, -0.12, 0.13, 0.13, 0.13, WET);
        if (i) face(S, 0.13, 0.13, 0.1, -0.8, play(1.7, 0, 0.6), play(0.5, 0, 0.6));
      }
      fence(flat.L, (d, v, x) => at(d, v + 0.13, x + 0.02), e, 1.5);
    }
    for (const d of [0.3, 0.8]) lamp(new Fr(g, mid[0] + tx * L * d, lerp(mid[1], to[1], d), mid[2] + tz * L * d, 0, ctx.rnd), d > 0.5); // prettier-ignore
  }
  // ----- the mast: concrete, two legs on the deck that become one
  const q = A.at(l.at),
    F = new Fr(g, q.x, topAt(q), q.z, Math.atan2(q.tz, q.tx), ctx.rnd),
    Q = new Fr(E, ...F.o, F.h, ctx.rnd),
    TOP = l.top ?? 38,
    JOIN = 18.4,
    lean = (v) => -0.364 * v,
    out = (v) => (v < JOIN ? lerp(4.95, 1.85, v / JOIN) : lerp(1.85, 1.06, (v - JOIN) / (TOP - JOIN))),
    inn = (v) => out(v) - lerp(1.95, 1.85, v / JOIN),
    deep = (v) => lerp(1.5, 1, v / TOP),
    // lamps at its foot throw the light up its front and its back
    glow = (v) => 1.7 * (0.26 + 0.8 * Math.exp(-v / 7)),
    lifts = [...range(9, (i) => (JOIN * i) / 8), ...range(8, (i) => lerp(JOIN, TOP, (i + 1) / 8))], // how it was cast, piece on piece
    c = 0.13;
  for (let i = 0; i + 1 < lifts.length; i++) {
    const v = [lifts[i], lifts[i + 1]],
      two = v[0] < JOIN - 0.1,
      cast = 0.93 + 0.14 * luck(i + 50),
      ring = (v) => {
        const [o, a, b] = [out(v), two ? inn(v) : -out(v), deep(v)];
        return [[a + c, b], [o - c, b], [o, b - c], [o, c - b], [o - c, -b], [a + c, -b], [a, c - b], [a, b - c]].map(([x, y]) => [x, v, lean(v) + y]); // prettier-ignore
      },
      [lo, hi] = v.map(ring);
    for (const s of two ? [-1, 1] : [1])
      for (let k = 0; k < 8; k++) {
        const m = (k + 1) % 8,
          flip = ([x, y, z]) => [x * s, y, z],
          side = k === 2 || (k === 6 && !two),
          within = k === 6 && two,
          tone = (h, e) => {
            const at = h / 60;
            // the lamps of the walkway shine on the sides that look at each other
            if (within) return play((0.24 + 0.85 * Math.exp(-h / 4.5)) * cast * e, 0, at, Math.exp(-h / 9));
            return play(glow(h) * cast * e * (side ? 0.36 : k % 2 ? 0.66 : 1), 0, at);
          },
          p = [lo[k], lo[m], hi[m], hi[k]].map(flip);
        // every piece is a little darker at its foot, which reads as a joint
        Q.q(...(s > 0 ? p : [p[1], p[0], p[3], p[2]]), tone(v[0], 0.78), tone(v[1], 1.06));
      }
  }
  // on its faces: f(u, v, how far out) on the front (e 1) or on the back (e -1)
  const on = (e) => (u, v, x) => [u * e, v, lean(v) + e * (deep(v) + x)],
    patch = (G, e, u0, u1, v0, v1, x, t, t2 = t) => G.q(on(e)(u0, v0, x), on(e)(u1, v0, x), on(e)(u1, v1, x), on(e)(u0, v1, x), t, t2), // prettier-ignore
    BACK = [28.6, 32.4, 36.1],
    FRONT = range(7, (i) => lerp(20.4, 36.6, i / 6));
  // the back: a duct down the middle, and at every piece a hatch with two lugs over a dark slot
  for (let i = 8; i < lifts.length - 1; i++) {
    const v = lifts[i] + 0.55,
      k = glow(v);
    patch(Q, -1, -0.42, 0.42, v, v + 0.62, 0.03, play(k * 1.22, 0, v / 60));
    patch(F, -1, -0.46, 0.46, v - 0.14, v, 0.02, DARK);
    for (const u of [-0.24, 0.24]) patch(Q, -1, u - 0.07, u + 0.07, v - 0.1, v + 0.02, 0.06, play(k * 1.3, 0, v / 60));
    patch(Q, -1, -0.075, 0.075, v + 0.62, lifts[i + 1] + 0.41, 0.03, play(k * 1.18, 0, v / 60));
    for (const s of [-1, 1]) patch(F, -1, s * 0.09 - 0.012, s * 0.09 + 0.012, v + 0.62, lifts[i + 1] + 0.41, 0.032, mul(DARK, 2)); // prettier-ignore
  }
  // the front has a joint down the middle, where the two halves meet
  patch(F, 1, -0.02, 0.02, JOIN, TOP, 0.01, mul(DARK, 2));
  for (const s of [-1, 1]) Q.bx(s * inn(13.6) - 0.22, s * inn(13.6) + 0.22, 13.3, 14, lean(13.6) - 0.8, lean(13.6) + 0.8, play(0.95, 0, 0.23), '', play(1.05, 0, 0.23)); // prettier-ignore
  // its lid with two cages for whoever has to go up there, and a red lamp
  F.q([-1.06, TOP, lean(TOP) + 1], [1.06, TOP, lean(TOP) + 1], [1.06, TOP, lean(TOP) - 1], [-1.06, TOP, lean(TOP) - 1], mul(CON, 0.5)); // prettier-ignore
  for (const s of [-1, 1]) {
    const [u0, u1] = s > 0 ? [0.1, 0.98] : [-0.98, -0.1],
      t = play(1.15, 0, 0.64),
      z = lean(TOP);
    for (const u of [u0, u1]) for (const w of [-0.9, 0.9]) Q.bx(u - 0.035, u + 0.035, TOP, TOP + 1.7, z + w - 0.035, z + w + 0.035, t, 'b'); // prettier-ignore
    for (const v of [0.55, 1.1, 1.66]) {
      for (const w of [-0.9, 0.9]) Q.bx(u0, u1, TOP + v - 0.03, TOP + v + 0.03, z + w - 0.03, z + w + 0.03, t, 'lr');
      for (const u of [u0, u1]) Q.bx(u - 0.03, u + 0.03, TOP + v - 0.03, TOP + v + 0.03, z - 0.9, z + 0.9, t, 'fk');
    }
  }
  F.lathe(0, lean(TOP), [[0.05, TOP], [0.05, TOP + 1.9]], 6, BLACK); // prettier-ignore
  F.spark(0, TOP + 2, lean(TOP), 0.14, lit(12, 0.6, 0.3));
  // the pier under it, as wide as the two legs
  {
    const G = ctx.y(q.x, q.z) - F.o[1] - 1.5;
    Q.loft([[G, 4.3, 1.55, 1.2], [lerp(G, -1.5, 0.5), 4.3, 1.55, 1.2], [-1.45, 5.1, 1.7, 1.2]], [play(0.4, 0, 0.1), play(0.27, 0, 0.1), play(0.08, 0, 0.1)], 5); // prettier-ignore
    for (const u of [-3, 0, 3]) ctx.collide.post(...((p) => [p[0], p[2]])(F.P(u, 0, 0)), 1.7, 'pier');
  }
  // A round bar that glows in ctx.show or in g has no shading of its own, so its light goes round it here. a, b: [x, y, z, radius]; t(how much light, which end)
  const round = (G, a, b, sides, t, from) => {
    const d = [0, 1, 2].map((k) => b[k] - a[k]),
      L = Math.hypot(...d),
      [x, y, z] = d.map((v) => v / L),
      h = Math.hypot(x, z) || 1,
      [u, w] = [
        [-z / h, 0, x / h],
        [(-x * y) / h, h, (-z * y) / h],
      ],
      at = (p, i) => {
        const e = (i / sides) * 2 * PI,
          n = u.map((v, k) => v * Math.cos(e) + w[k] * Math.sin(e));
        return [n.map((v, k) => p[k] + v * p[3]), n];
      },
      shine = (n) => 0.28 + 0.95 * Math.max(0, n[0] * from[0] + n[1] * from[1] + n[2] * from[2]);
    for (let i = 0; i < sides; i++) {
      const [[a0, n0], [a1, n1], [b0], [b1]] = [at(a, i), at(a, i + 1), at(b, i), at(b, i + 1)];
      G.q(b0, a0, a1, b1, t(shine(n0)), t(shine(n1)));
    }
  };
  // ----- strings: seven on each side to the station, three back. A thick sleeve on the ledge, then the twisted cable
  for (const s of [-1, 1])
    for (const [e, first, step, high] of [
      [1, 17.5, 9.4, FRONT],
      [-1, 19, 12.5, BACK],
    ])
      high.forEach((v, i) => {
        const d = l.at + e * (first + step * i),
          r = A.at(d),
          o = -s * (wide(d) - 0.42),
          a = [r.x - r.tz * o, topAt(r) - 0.05, r.z + r.tx * o],
          b = F.P(...on(e)(s * e * (out(v) - 0.36), v, 0)),
          L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]),
          at = (m, w) => [...a.map((x, k) => lerp(x, b[k], m / L)), w];
        // the lamp stands on the side of the station, the walkway shines on the inside
        const up = [r.tx * e * 0.5 + r.tz * s * 0.35, 0.79, r.tz * e * 0.5 - r.tx * s * 0.35];
        for (const [m, w, r0, r1, k] of [
          [0, 1.2, 0.22, 0.217, 1.45],
          [1.2, 2.4, 0.217, 0.213, 0.95],
          [2.4, 3.5, 0.213, 0.21, 0.62],
          [3.5, 3.6, 0.245, 0.245, 0.9],
        ])
          round(S, at(m, r0), at(w, r1), 12, (q) => play(k * q, 0, from(d)), up);
        round(S, at(3.6, 0.245), at(3.62, 0.05), 12, () => play(0.7, 0, from(d)), up);
        for (const [m, w, k] of [[3.6, 0.3 * L, 0.7], [0.3 * L, 0.65 * L, 0.45], [0.65 * L, L - 1.7, 0.32]]) round(W, at(m, 0.055), at(w, 0.055), 6, (q) => wash([0.42, 0.25, 0.12], k * q), up); // prettier-ignore
        // its end at the mast: a black pipe with a brass ring in a dark hole
        W.tube([at(L - 1.75, 0.105), at(L + 0.2, 0.105)], 7, [0.035, 0.036, 0.04]);
        W.tube([at(L - 1.8, 0.135), at(L - 1.7, 0.135)], 7, lit(0.7, 0.42, 0.12));
        patch(F, e, s * e * (out(v) - 0.36) - 0.17, s * e * (out(v) - 0.36) + 0.17, v - 0.42, v + 0.2, 0.012, DARK);
        // a lamp at its foot shines up along it
        const f = near(new Fr(g, a[0] - r.tx * e * 0.55, a[1], a[2] - r.tz * e * 0.55, Math.atan2(r.tz * e, r.tx * e), ctx.rnd), ctx); // prettier-ignore
        f.bx(-0.2, 0.2, 0, 0.03, -0.14, 0.14, BLACK, 'b');
        f.lathe(0, 0, [[0.13, 0.12], [0.17, 0.42], [0.15, 0.43], [0.001, 0.4]], 9, [BLACK, BLACK, lit(1.6, 1.7, 2)]); // prettier-ignore
      });
  // ----- the gourd: six flat steel hoops in planes that lean like the mast, each with a line of light on its outer edge, and a net of thin tubes between them
  const HIGH = [6.3, 9.4, 11.8, 13.9, 15.4, 16.4],
    TILT = -0.48,
    k = 1 / Math.hypot(1, TILT),
    PLANE = [0, -TILT * k, k], // square to the planes of the hoops
    M = 84,
    hoop = (j) => {
      const e = j / 5,
        [w0, wd, low, mid, neck] = [lerp(-9.5, 3, e), lerp(6.4, 10.7, e ** 0.8), lerp(4.6, 6, e), lerp(0.3, 3.6, e), lerp(0, 0.42, e)], // prettier-ignore
        pt = (t) => {
          const [y, x] = [Math.cos(t), Math.sin(t)],
            v = mid + y * (y > 0 ? HIGH[j] - mid : low + mid);
          return [wd * x * (1 - neck * Math.max(0, y) ** 2), v, w0 + TILT * v];
        },
        fine = range(601, (i) => pt((2 * PI * i) / 600)),
        s = [0];
      for (let i = 1; i <= 600; i++) s.push(s[i - 1] + Math.hypot(...fine[i].map((x, m) => x - fine[i - 1][m])));
      // once round from the top, f from 0 to 1 in steps of the same length
      return (f) => {
        const d = (((f % 1) + 1) % 1) * s[600];
        let i = 1;
        while (i < 600 && s[i] < d) i++;
        const m = (d - s[i - 1]) / (s[i] - s[i - 1]);
        return fine[i].map((x, q) => lerp(fine[i - 1][q], x, m));
      };
    },
    all = range(6, hoop);
  all.forEach((at, j) => {
    const p = range(M, (i) => at(i / M)),
      ring = p.map((o, i) => {
        const [a, b] = [p[(i + M - 1) % M], p[(i + 1) % M]],
          t = b.map((x, m) => x - a[m]),
          h = Math.hypot(...t),
          // outwards in its plane
          r = [t[1] * PLANE[2] - t[2] * PLANE[1], t[2] * PLANE[0] - t[0] * PLANE[2], t[0] * PLANE[1] - t[1] * PLANE[0]].map((x) => x / h), // prettier-ignore
          sign = r[0] * o[0] + r[1] * (o[1] - 3) < 0 ? -1 : 1;
        return (x, y) => o.map((v, m) => v + sign * r[m] * x + PLANE[m] * y);
      }),
      [x, y] = [0.15, 0.22],
      when = 0.1 + j / 40;
    for (let i = 0; i < M; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % M]],
        high = p[i][1],
        dim = (high < -1.6 ? 0.55 : lerp(1.15, 0.8, Math.max(0, high) / HIGH[j])) * (0.96 + 0.08 * (i % 2));
      // the line of light washes over the steel beside it, and the farther from it, the darker and paler
      for (const [m, w, k0, k1, p0, p1] of [
        [[x, -y], [x, y], 0.2, 0.85, 0.4, 0], // outside
        [[x, y], [-x, y], 0.62, 0.24, 0.1, 0.5],
        [[-x, y], [-x, -y], 0.26, 0.26, 0.8, 0.8], // inside, where only the lamps of the walkway reach
        [[-x, -y], [x, -y], 0.24, 0.2, 0.7, 0.4],
      ]) {
        const under = high < -1.6 ? 0.5 : 1;
        Q.q(
          a(...m),
          b(...m),
          b(...w),
          a(...w),
          play(k0 * dim, 0, when, p0 * under),
          play(k1 * dim, 0, when, p1 * under),
        );
      }
    }
    // the line of light ends before the lowest point
    const ends = Math.round(M * 0.435);
    for (const s of [-1, 1]) Q.tube(range(ends + 1, (i) => [...ring[(M + s * i) % M](x + 0.02, y - 0.05), 0.05]), 3, play(6.5, 0, when)); // prettier-ignore
    // the net
    if (j === 5) return;
    const m = 20;
    for (let i = 0; i < m; i++) {
      const o = at((i + (j % 2) / 2) / m);
      for (const e of [-0.5, 0.5]) {
        const b = all[j + 1]((i + (j % 2) / 2 + e) / m);
        if (o[1] < -3.4 && b[1] < -3.4) continue;
        Q.tube([[...o, 0.055], [...b, 0.055]], 4, play(o[1] < -1.6 ? 0.22 : 0.42, 0, when, 0.45)); // prettier-ignore
      }
    }
  });
  // arms that hold the hoops at the edge of the deck
  all.forEach((at, j) => {
    // where it passes half a metre under the deck, on the one side; the other is its mirror image
    let [a, b] = [0.1, 0.5];
    for (let i = 0; i < 24; i++) {
      const m = (a + b) / 2;
      if (at(m)[1] > -0.55) a = m;
      else b = m;
    }
    const p = at(a),
      e = wide(l.at + p[2]) - 0.3;
    for (const s of [-1, 1])
      for (const v of [-0.75, -0.35]) Q.bx(...(s > 0 ? [e, Math.abs(p[0])] : [-Math.abs(p[0]), -e]), v - 0.05, v + 0.05, p[2] - 0.17, p[2] + 0.17, play(0.4, 0, 0.1 + j / 40, 0.5), 'lr'); // prettier-ignore
  });
  // the light on the ground cannot change its colour, so it is what all of them have in common
  for (const w of [9, -9]) ctx.light(...F.P(0, 5, w), [92, 70, 120], 30);
  // ----- its other pillars
  for (const d of l.piers) {
    const e = A.at(d),
      y = ctx.y(e.x, e.z),
      f = new Fr(g, e.x, y, e.z, Math.atan2(e.tz, e.tx), ctx.rnd),
      h = topAt(e) - y - 1.5;
    if (h < 0.8) continue;
    stone(f, ctx).loft([[h - 1.1, 0.95, 0.7, 0.3], [h - 0.55, 1.7, 0.72, 0.3], [h, 2.6, 0.75, 0.3]], CAST, 3, 'b'); // prettier-ignore
    new Fr(E, e.x, y, e.z, Math.atan2(e.tz, e.tx), ctx.rnd).loft([[-1.6, 0.95, 0.7, 0.3], [0.6, 0.95, 0.7, 0.3], [h - 1.1, 0.95, 0.7, 0.3]], [play(1.15, 0, from(d)), play(1, 0, from(d)), play(0.4, 0, from(d))], 3); // prettier-ignore
    ctx.collide.post(e.x, e.z, 0.95, 'pier');
  }
  // ----- where it comes down
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const [a, b] = [i, i + 1].map((k) => spot(k, s * half[k])),
        high = Math.min(a[1] - ctx.y(a[0], a[2]), b[1] - ctx.y(b[0], b[2]));
      if (high > 3.2) continue;
      ctx.collide.segment(a[0], a[2], b[0], b[2], 'wall');
      if (high > 0.2) W.q([a[0], ctx.y(a[0], a[2]) - 0.3, a[2]], [b[0], ctx.y(b[0], b[2]) - 0.3, b[2]], [b[0], b[1] - 0.4, b[2]], [a[0], a[1] - 0.4, a[2]], mul(BASALT, 1.2), mul(BASALT, 1.6)); // prettier-ignore
    }
  // the paths from the street: slabs between two kerbs, low lamps along them, and at the wall the name of the bridge
  for (const { p, gate } of l.ways ?? []) {
    const path = along(pairs(p)),
      m = Math.max(2, Math.round(path.L / 1.4)),
      at = (i, o, v) => {
        const q = path.at((path.L * i) / m),
          [x, z] = [q.x - q.tz * o, q.z + q.tx * o];
        return [x, ctx.y(x, z) + KERB_UP + v, z];
      },
      HALF = 2.2;
    for (let i = 0; i < m; i++) {
      for (let k = 0; k < 4; k++) {
        const [a, b] = [k, k + 1].map((e) => HALF * (e / 2 - 1));
        W.q(at(i, a, 0.03), at(i, b, 0.03), at(i + 1, b, 0.03), at(i + 1, a, 0.03), mul([0.11, 0.09, 0.075], 0.75 + 0.5 * luck(i * 4 + k + 900))); // prettier-ignore
      }
      for (const s of [-1, 1])
        for (const [o0, v0, o1, v1, t] of [
          [0, 0.03, 0, 0.11, 0.5],
          [0, 0.11, 0.18, 0.11, 0.75],
          [0.18, 0.11, 0.18, -0.2, 0.5],
        ]) {
          const c = [at(i, s * (HALF + o0), v0), at(i + 1, s * (HALF + o0), v0), at(i + 1, s * (HALF + o1), v1), at(i, s * (HALF + o1), v1)]; // prettier-ignore
          W.q(...(s > 0 ? [c[1], c[0], c[3], c[2]] : c), mul(CON, t));
        }
    }
    for (let d = 1.8, s = 1; d < path.L - 1; d += 3.4, s = -s) {
      const [x, y, z] = at((d / path.L) * m, s * (HALF - 0.25), 0.03),
        f = new Fr(g, x, y, z, 0, ctx.rnd);
      f.lathe(0, 0, [[0.085, 0], [0.085, 0.62]], 8, BLACK); // prettier-ignore
      f.lathe(0, 0, [[0.075, 0.62], [0.075, 0.76]], 8, lit(6, 4.2, 2.2)); // prettier-ignore
      f.lathe(0, 0, [[0.1, 0.76], [0.1, 0.8], [0.001, 0.83]], 8, BLACK); // prettier-ignore
    }
    ctx.light(...at(m * 0.3, 0, 2.4), [210, 145, 80], 13);
    names({ g, l: { look: 'tanpura' }, L: {}, ctx, A: path, H: 2, LEN: path.L }, -1, 0.85);
    if (!gate) continue;
    const [ax, az, bx, bz] = gate,
      f = new Fr(g, (ax + bx) / 2, ctx.y((ax + bx) / 2, (az + bz) / 2) + KERB_UP, (az + bz) / 2, Math.atan2(bx - ax, az - bz), ctx.rnd), // prettier-ignore
      w = Math.hypot(bx - ax, bz - az) / 2;
    for (const s of [-1, 1]) {
      slab(f, ctx, 'granite', s * w - 0.24, s * w + 0.24, -0.3, 1.95, -0.24, 0.24, [0.5, 0.48, 0.44], 0.03);
      slab(f, ctx, 'granite', s * w - 0.3, s * w + 0.3, 1.95, 2.07, -0.3, 0.3, [0.55, 0.53, 0.5], 0.03, '');
      f.ball(s * w, 2.24, 0, 0.17, lit(4.5, 3.3, 1.8), 10, 1, 6);
      const q = f.P(s * w, 0, 0);
      ctx.collide.post(q[0], q[2], 0.3, 'wall');
    }
    for (const u of [-1.5, -0.5, 0.5, 1.5]) f.lathe(u * (w / 2.2), 0, [[0.09, -0.2], [0.09, 0.8], [0.02, 0.86]], 8, [0.5, 0.51, 0.53]); // prettier-ignore
    ctx.collide.segment(ax, az, bx, bz, 'wall');
  }
  for (const i of [0, n]) {
    for (const o of [-2.4, -0.8, 0.8, 2.4]) {
      const [x, y, z] = spot(i, o);
      new Fr(g, x, y, z, 0, ctx.rnd).lathe(0, 0, [[0.09, -0.3], [0.09, 0.75], [0.02, 0.82]], 7, [0.5, 0.51, 0.53]); // prettier-ignore
    }
    const [a, b] = [spot(i, -half[i]), spot(i, half[i])];
    ctx.collide.segment(a[0], a[2], b[0], b[2], 'wall');
  }
  // people who came to look at it, most of them by the railing
  for (let i = 0; i < 18; i++) {
    const d = 24 + ((A.L - 48) * (i + 0.7 * ctx.rnd())) / 18,
      s = ctx.rnd() < 0.5 ? -1 : 1,
      e = A.at(d),
      by = ctx.rnd() < 0.65,
      in_ = l.half - LEDGE,
      o = s * (by ? wide(d) - LEDGE - 0.35 : 0.5 + ctx.rnd() * (in_ - 1.2)),
      out = Math.atan2(e.tx * s, -e.tz * s);
    ctx.prop(`person${1 + Math.floor(ctx.rnd() * 5)}`, e.x - e.tz * o, e.z + e.tx * o, by ? out : Math.atan2(e.tz * s, e.tx * s), 1, ctx.rnd(), topAt(e) + 0.02); // prettier-ignore
  }
}
