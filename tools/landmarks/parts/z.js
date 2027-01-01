// ===== creeper on a wall: a dark hide that swells and sinks, and on it leaves like shingles, tip down, one over the other =====
// The hide closes the wall and is the shade between the leaves. Every leaf is dark where it grows and light at its tip; half of them are drawn only near the car
const IVY = [[0.012, 0.03, 0.008], [0.04, 0.088, 0.017], [0.085, 0.165, 0.028], [0.17, 0.27, 0.045], [0.42, 0.33, 0.06]], // prettier-ignore
  // smooth chance, the same for the same place: once for every metre of x and y
  ivyN = (x, y, s) => {
    const h = (i, j) => Math.abs(Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453) % 1,
      [i, j] = [Math.floor(x), Math.floor(y)],
      e = (t) => t * t * (3 - 2 * t),
      [a, b] = [e(x - i), e(y - j)];
    return lerp(lerp(h(i, j), h(i + 1, j), a), lerp(h(i, j + 1), h(i + 1, j + 1), a), b);
  },
  // how far it stands out at a corner of the building: both walls ask for it, so they meet
  ivyEdge = (v) => 0.2 + 0.14 * ivyN(v * 0.7, 0.5, 9);
// one leaf: k: how long, fold: how far its tip stands out, lean: turned in its plane. One triangle, in the shade of the leaf above it at its stem
const ivyLeaf = (f, u, v, w, k, t, lean, fold, shade = 0.3) => {
  const [c, s, e] = [Math.cos(lean), Math.sin(lean), lean * 3.7 + u * 5],
    n = [Math.sin(e) * 0.4, 0.3 + Math.cos(e) * 0.25, 0.85],
    N = [f.U[0] * n[0] + f.N[0] * n[2], n[1], f.U[1] * n[0] + f.N[1] * n[2]],
    at = (x, y, z, q) =>
      f.g.v(f.P(u + (x * c - y * s) * k, v + (x * s + y * c) * k, w + z * k), N, U4[0], { tone: mul(t, q) });
  f.g.idx.push(at(-0.52, 0.34, 0, shade), at(0, -0.64, fold, 1.15), at(0.52, 0.34, 0.06, shade * 1.5));
};
// o: l, r: 'c' where the wall turns the corner there; holes: openings { u, hw, s, sp, hang: how far the creeper hangs into it }; cap: how far it lies on top of the wall,
// ragged, hem: metres by which the left (or with side: 1 the right) and the lower edge wander; seed. Gives back how far it stands out at a place
const ivy = (f, ctx, u0, u1, v0, v1, o = {}) => {
  const { l = '', r = '', holes = [], cap = 0.8, ragged = 0, side = 0, hem = 0, seed = 1 } = o,
    rnd = ctx.rnd,
    K = near(f, ctx),
    inside = (u, v, m = 0) => holes.find((q) => Math.abs(u - q.u) < q.hw - m && v > q.s + m && v < q.sp - m),
    stray = (v) => ragged * (ivyN(v * 0.55, 3, seed) + 0.5 * ivyN(v * 1.9, 7, seed) - 0.3),
    left = (v) => (side ? u0 : u0 + stray(v)),
    right = (v) => (side ? u1 - stray(v) : u1),
    low = (u) => v0 + hem * (ivyN(u * 0.9, 5, seed) + 0.5 * ivyN(u * 2.7, 8, seed) - 0.3),
    deep = (u, v) => {
      let d = 0.08 + 0.3 * ivyN(u * 1.15, v * 0.42, seed) + 0.2 * ivyN(u * 0.3, v * 0.33, seed + 5);
      for (const q of holes) {
        const m = Math.max(Math.abs(u - q.u) - q.hw, q.s - v, v - q.sp);
        d *= lerp(0.12, 1, Math.min(1, Math.max(0, m / 0.7)));
      }
      if (ragged) d *= Math.min(1, Math.max(0.05, (side ? right(v) - u : u - left(v)) / 0.9));
      if (hem) d *= Math.min(1, Math.max(0.15, (v - low(u)) / 0.7));
      return d;
    },
    lines = (a, b, cut) => {
      const n = Math.round((b - a) / 1.05),
        q = [...new Set(cut)].filter((c) => c > a + 0.05 && c < b - 0.05),
        e = range(n + 1, (i) => lerp(a, b, i / n)).filter(
          (x, i) => i % n === 0 || q.every((c) => Math.abs(c - x) > 0.28),
        );
      return [...e, ...q].sort((x, y) => x - y);
    },
    us = lines(
      u0,
      u1,
      holes.flatMap((q) => [q.u - q.hw, q.u + q.hw]),
    ),
    vs = lines(v0, v1, holes.flatMap((q) => [q.s, q.sp])), // prettier-ignore
    last = us.length - 1,
    crest = (u) => 0.3 * ivyN(u * 0.45, 1, seed + 2) + 0.16 * ivyN(u * 1.7, 4, seed + 2),
    place = (i, j) => {
      const u = us[i],
        over = j - vs.length + 1, // 1, 2: on top of the wall
        v = vs[Math.min(j, vs.length - 1)],
        q = holes.find((h) => Math.abs(u - h.u) < h.hw + 1e-6 && Math.abs(v - h.sp) < 1e-6 && over < 1),
        e = holes.find((h) => Math.abs(Math.abs(u - h.u) - h.hw) < 1e-6 && v > h.s - 1e-6 && v < h.sp - 1e-6);
      let w = (l === 'c' && !i) || (r === 'c' && i === last) ? ivyEdge(v) : deep(u, v),
        x = u,
        y = v + (v === v1 ? crest(u) : 0);
      if (over === 1) [w, y] = [-Math.min(0.35, cap / 2), y + 0.14];
      if (over === 2) [w, y] = [-cap, v1 + 0.05];
      if (q) y -= (q.hang ?? 0.5) * (0.15 + 0.85 * ivyN(u * 2.1, 2, seed));
      if (e) x += Math.sign(e.u - u) * Math.min(0.2, e.hw * 0.25) * ivyN(v * 1.6, 6, seed);
      // at a corner the two walls meet on the line between them, and the edge is rounded off a little
      const k = w > 0 ? w * 0.75 : w;
      if (l === 'c') x = i ? Math.max(x, u0 - w) : u0 - k;
      if (r === 'c') x = i < last ? Math.min(x, u1 + w) : u1 + k;
      if (((l === 'c' && !i) || (r === 'c' && i === last)) && w > 0) w *= 0.75;
      if (ragged && !side && i < 4) x += stray(v) * (1 - i / 4);
      if (ragged && side && last - i < 4) x -= stray(v) * (1 - (last - i) / 4);
      if (hem && j < 3) y += (low(u) - v0) * (1 - j / 3);
      return [x, y, w];
    },
    rows = range(vs.length + 2, (j) => range(us.length, (i) => place(i, j))),
    row = (j) => rows[Math.max(0, Math.min(rows.length - 1, j))],
    id = new Map(),
    put = (j, i) => {
      const key = j * 999 + i;
      if (!id.has(key)) {
        const [a, b, c, d] = [row(j)[Math.max(0, i - 1)], row(j)[Math.min(last, i + 1)], row(j - 1)[i], row(j + 1)[i]],
          [x, y, z] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
          [p, q, s] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]],
          n = [y * s - z * q, z * p - x * s, x * q - y * p],
          m = Math.hypot(...n) || 1,
          P = rows[j][i],
          t = mul(mixT(IVY[0], IVY[1], Math.min(1, j >= vs.length ? 1 : Math.max(0, P[2] * 1.3 - 0.2))), 0.75 + 0.5 * ivyN(P[0] * 1.3, P[1] * 0.9, seed + 8)); // prettier-ignore
        id.set(key, f.g.v(f.P(...P), [(f.U[0] * n[0] + f.N[0] * n[2]) / m, n[1] / m, (f.U[1] * n[0] + f.N[1] * n[2]) / m], U4[0], { tone: t })); // prettier-ignore
      }
      return id.get(key);
    };
  for (let j = 0; j + 1 < rows.length; j++)
    for (let i = 0; i < last; i++) {
      if (j + 1 < vs.length && inside((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)) continue;
      const [a, b, c, d] = [put(j, i), put(j, i + 1), put(j + 1, i + 1), put(j + 1, i)];
      f.g.idx.push(a, b, c, a, c, d);
    }
  // the leaves, row over row. They lie in strands: some hang further forward and are young and light; here and there one turns yellow
  for (const [g, size, off, ROW, COL, top] of [
    [f, 0.56, 0, 0.38, 0.44, v1 + 0.25],
    [K, 0.37, 0.5, 0.33, 0.38, Math.min(v1, 8.2)],
  ])
    // prettier-ignore
    for (let j = 0, v = v0 + 0.15; v < top; j++, v += ROW)
      for (let u = u0 + ((j + off) % 2) * COL * 0.5; u < u1 + COL / 2; u += COL) {
        const x = u + (rnd() - 0.5) * 0.26 + off * 0.2,
          y = v + (rnd() - 0.5) * 0.24 - off * ROW * 0.5,
          q = inside(x, y);
        if (x < left(y) - 0.1 || x > right(y) + 0.1 || y < low(x) - 0.15 || (q && q.sp - y > (q.hang ?? 0.5) * (0.25 + 1.1 * ivyN(x * 3.1, 2, seed)))) continue; // prettier-ignore
        const d = q ? 0.12 : deep(x, Math.min(y, v1)),
          strand = ivyN(x * 2.3, y * 0.28, seed + 11),
          high = Math.min(1, Math.max(-0.45, d * 1.9 - 0.42 + (strand - 0.5) * 1.7 + (y > v1 - 0.5 ? 0.35 : 0))),
          t = rnd() < 0.008 ? mul(IVY[4], 0.6) : high < 0 ? mixT(IVY[1], IVY[0], -high) : high < 0.6 ? mixT(IVY[1], IVY[2], high / 0.6) : mixT(IVY[2], IVY[3], (high - 0.6) * 1.1); // prettier-ignore
        ivyLeaf(g, x, y, d + 0.03 + off * 0.07 + Math.max(0, strand - 0.55) * 0.3, size * (0.8 + rnd() * 0.4), mul(t, 0.6 + rnd() * 0.45), (rnd() - 0.5) * 0.85, 0.2 + rnd() * 0.35); // prettier-ignore
      }
  // where the wall turns, leaves that look over the corner, so that it is no straight line
  for (const [u, s] of [
    [l, -1],
    [r, 1],
  ]
    .filter((q) => q[0] === 'c')
    .map((q) => [q[1] < 0 ? u0 : u1, q[1]])) {
    // prettier-ignore
    const h = f.at(u, 0, 0, (-s * PI) / 4);
    for (let v = v0 + 0.2; v < v1 + 0.2; v += 0.2)
      ivyLeaf(h, (rnd() - 0.5) * 0.4, v, ivyEdge(v) * 1.1 + rnd() * 0.12, 0.42 + rnd() * 0.16, mixT(IVY[1], IVY[2], rnd() * 0.8), (rnd() - 0.5) * 0.9, 0.4); // prettier-ignore
  }
  // leaves that stand up along the top: they make the edge against the sky
  for (let i = Math.round((u1 - u0) * 4); i--;) {
    const u = lerp(u0, right(v1), rnd());
    if (u > left(v1)) ivyLeaf(i % 3 ? f : K, u, v1 + crest(u) + rnd() * 0.2, 0.12 - rnd() * 0.4, 0.3 + rnd() * 0.16, mul(mixT(IVY[2], IVY[3], rnd() * 0.6), 0.8), rnd() * 6.3, 0.2, 0.7); // prettier-ignore
  }
  return deep;
};
// a round heap of leaves: where the creeper has grown over something on the roof, and every shrub before the house. a, b: half its width and depth, h: its height,
// t: [dark, light], size: of a leaf, many: how thick, bloom, full: the colour of its flowers and how many there are for each leaf
const ivyHeap = (f, ctx, u, v, w, a, h, b, { t = [IVY[1], IVY[3]], size = 0.36, many = 1, bloom, full = 0.3 } = {}) => {
  f.at(u, 0, w).loft([[v - 0.3, a * 0.5, b * 0.5, 0.3], [v + h * 0.3, a * 0.7, b * 0.7, 0.4], [v + h * 0.65, a * 0.6, b * 0.6, 0.4], [v + h * 0.9, a * 0.3, b * 0.3, 0.15]], mul(t[0], 0.35), 2, 't'); // prettier-ignore
  const K = near(f, ctx),
    n = Math.round(((a + b) * h * 7.5 * many) / size / size / 4);
  for (let i = 0; i < n * (bloom ? 1 + full : 1); i++) {
    // evenly over the round, like the seeds of a sunflower
    const y = i < n ? (i + 0.5) / n : 0.25 + 0.7 * ctx.rnd(),
      A = i * 2.4 + ctx.rnd() * 0.6,
      k =
        Math.sqrt(Math.max(0.08, 1 - Math.max(0, y * 1.5 - 0.5) ** 2)) *
        (0.86 + ctx.rnd() * 0.22) *
        (y < 0.3 ? 0.75 + y * 0.8 : 1),
      g = (i % 2 ? K : f).at(u + Math.sin(A) * a * k, v, w + Math.cos(A) * b * k, -A),
      q = (ctx.rnd() - 0.5) * 2.2;
    if (i < n) ivyLeaf(g, 0, y * h, 0, size * (0.8 + ctx.rnd() * 0.45), mul(mixT(...t, ctx.rnd() * (0.25 + y * 0.75)), 0.75 + ctx.rnd() * 0.5), q, 0.35, 0.45); // prettier-ignore
    else for (const e of [0, 2.1, 4.2]) ivyLeaf(g, Math.sin(e) * 0.05, y * h + Math.cos(e) * 0.05, 0.07, 0.11, mul(bloom, 0.75 + ctx.rnd() * 0.4), e, 0.2, 0.8); // prettier-ignore
  }
};
// a clipped hedge along u, and its red kerb. kerb: how far the kerb runs on at both ends, round a corner
const ivyHedge = (F, ctx, u0, u1, w0, w1, kerb = [0, 0]) => {
  const n = Math.max(1, Math.round((u1 - u0) / 4)),
    K = near(F, ctx),
    LEAF = [0.1, 0.145, 0.018];
  for (let i = 0; i < n; i++) {
    const [a, b] = [lerp(u0, u1, i / n), lerp(u0, u1, (i + 1) / n)],
      y = ground(F, ctx, (a + b) / 2, (w0 + w1) / 2),
      h = y + 0.72;
    F.sb(a - 0.03, b + 0.03, y - 0.1, h, w0, w1, mul(LEAF, 0.42), 0.05);
    F.bx(i ? a : a - kerb[0], i < n - 1 ? b : b + kerb[1], y - 0.3, y + 0.17, w1 + 0.1, w1 + 0.28, [0.17, 0.03, 0.022], 'k' + (i ? 'l' : '') + (i < n - 1 ? 'r' : '')); // prettier-ignore
    // leaves round the corner
    for (const s of [-1, 1]) if (kerb[(s + 1) / 2] && (s < 0 ? !i : i === n - 1)) for (let k = 26; k--;) ivyLeaf(F.at(s < 0 ? a : b, 0, w1, k % 2 ? 0 : (-s * PI) / 2), (k % 2 ? -s : s) * (ctx.rnd() * 0.24 - 0.06), lerp(y + 0.12, h + 0.04, k / 25), 0.04, 0.17, mul(LEAF, 0.55 + ctx.rnd() * 0.9), ctx.rnd() * 6, 0.35); // prettier-ignore
    for (let k = Math.round((b - a) * 20); k--;) {
      const g = k % 3 ? K : F,
        u = lerp(a, b, ctx.rnd()),
        t = mul(LEAF, 0.55 + ctx.rnd() * 0.9);
      // and at both ends of it
      if (k < 9 && (!i || i === n - 1)) for (const s of [-1, 1]) if (s < 0 ? !i : i === n - 1) ivyLeaf((k % 3 ? K : F).at(s < 0 ? a - 0.03 : b + 0.03, 0, (w0 + w1) / 2, (-s * PI) / 2), (ctx.rnd() - 0.5) * (w1 - w0), lerp(y + 0.1, h, ctx.rnd()), 0.02, 0.15, t, ctx.rnd() * 6, 0.35); // prettier-ignore
      if (k % 5 < 3) ivyLeaf(g, u, lerp(y + 0.1, h, ctx.rnd()), w1 + 0.02, 0.15, t, ctx.rnd() * 6, 0.35);
      else {
        const [w, s, e] = [lerp(w0, w1, ctx.rnd()), 0.1, ctx.rnd() * 0.08];
        g.tri([u - s, h + e, w], [u, h + e, w + s], [u + s, h + 0.05 + e, w - s * 0.5], t);
      }
    }
  }
};
// split-leaf philodendron that climbs in the corner: long leaves cut to the rib, hanging from a stem
const ivySplit = (f, u, v, w, k, lean) => {
  const [c, s] = [Math.cos(lean), Math.sin(lean)],
    at = (x, y) => [
      u + (x * c - y * s) * k,
      v + (x * s + y * c) * k,
      w + k * (0.28 * Math.sin(-y * 2.3) - Math.abs(x) * 0.22 + 0.05),
    ],
    wide = (y) => 0.44 * Math.sin(Math.min(1, -y * 1.35 + 0.16) * PI * 0.62);
  for (let i = 0; i < 7; i++)
    for (const q of [-1, 1]) {
      const y = -i * 0.145,
        p = [at(0, y), at(q * wide(y), y - 0.13), at(q * wide(y) * 0.92, y - 0.215), at(0, y - 0.15)],
        t = mul(IVY[3], 0.42 + 0.03 * i + (q > 0 ? 0.14 : 0));
      if (q > 0) f.q(p[0], p[3], p[2], p[1], t);
      else f.q(p[0], p[1], p[2], p[3], t);
    }
};

// ===== Pune District and Sessions Court, opened in November 1928: two long wings of brown stone, and before them a block that creeper has grown over from the ground to the roof =====
// OSM way 118011628. Origin: the middle of the front of the wings, which look north to the road; the block stands before them. u runs to your right, that is to the west.
// Measured from the footprint and six photos of 2019 to 2022 (Commons, DesiBoy101). They show the front and the west corner; the east side, the back and the courts are kept plain
function districtcourt(g, l, ctx) {
  const F = frame(g, l, ctx),
    r = ctx.rnd,
    RUB = [0.2, 0.172, 0.135], // the coursed stone: brown and grey by turns
    DRESS = [0.25, 0.212, 0.16], // pilasters, ledges, arches
    DARKST = [0.115, 0.1, 0.085],
    BAR = [0.5, 0.49, 0.44], // the white bars of the windows
    PANEL = [0.23, 0.19, 0.12], // doors and lower panes, cream
    SOIL = [0.045, 0.032, 0.02],
    INOX = [0.42, 0.44, 0.47],
    LOW = -2.9, // below the ground, wherever that is
    [EAST, WEST] = [-47.35, 47.57],
    B = 10.65, // the block: half its width, and how far it comes forward
    BW = 11,
    TOP = 9.5, // parapet of the wings
    FRONT = 0.9, // the two end pavilions stand that far before the wings
    wallS = (f, a, b, c, d, holes = [], t = RUB) =>
      stone(f, ctx, 'basalt', F.o[1]).poly([[a, c], [b, c], [b, d], [a, d]], 0, t, holes), // prettier-ignore
    dress = (f) => stone(f, ctx, 'slabs', F.o[1]),
    hole = (q, n = 5) => [[q.u - q.hw, q.s], [q.u + q.hw, q.s], ...arc(q, 0, n).reverse()], // prettier-ignore
    shine = (p) => (r() < p ? (r() < 0.5 ? WARM : ROOM) : DARK);
  // a window or a door with white bars, set back in the wall. panel: the height up to which it is closed with cream boards
  const sash = (f, q, { glass = DARK, d = 0.3, panel = 0, nx = 3, n = 5 } = {}) => {
    const K = near(f, ctx),
      a = q.u - q.hw,
      b = q.u + q.hw,
      s = q.s + panel,
      w = -d + 0.04,
      H = (q.sp - s) / Math.max(2, Math.round((q.sp - s) / 0.55));
    f.reveal(q, d, mul(DRESS, 0.8), 0, n);
    f.pane({ ...q, s }, -d, glass[0] >= 32 ? glass.map((v) => GLOW + (v - GLOW) * 0.6) : glass, glass, n);
    for (const x of [a + 0.035, b - 0.035]) f.f(x - 0.035, x + 0.035, s, q.sp, w, BAR);
    f.f(a, b, s, s + 0.08, w, BAR);
    f.f(a, b, q.sp - 0.05, q.sp + 0.04, w + 0.005, BAR);
    for (let i = 1; i < nx; i++) (i * 2 === nx || nx === 3 ? f : K).f(lerp(a, b, i / nx) - 0.022, lerp(a, b, i / nx) + 0.022, s, q.sp, w, BAR); // prettier-ignore
    for (let v = s + H, i = 0; v < q.sp - 0.1; v += H, i++) (i % 2 ? f : K).f(a, b, v - 0.02, v + 0.02, w - 0.005, BAR);
    if (q.k === 'r')
      // bars like rays, and half a ring
      for (let i = 1; i < 6; i++) {
        const A = (i / 6) * PI,
          [c, e] = [Math.cos(A), Math.sin(A)],
          x = 0.02;
        f.q([q.u - e * x + c * 0.1, q.sp + 0.04 - c * x * -1, w], [q.u + e * x + c * 0.1, q.sp + 0.04 - c * x, w], [q.u + e * x + c * q.hw, q.sp - c * x + e * q.hw, w], [q.u - e * x + c * q.hw, q.sp + c * x + e * q.hw, w], BAR); // prettier-ignore
      }
    if (panel) {
      f.f(a, b, q.s, s, -d + 0.02, PANEL);
      for (const e of [-1, 1]) K.f(q.u + e * q.hw * 0.5 - q.hw * 0.34, q.u + e * q.hw * 0.5 + q.hw * 0.34, q.s + 0.15, s - 0.12, -d + 0.03, mul(PANEL, 0.75)); // prettier-ignore
      f.f(q.u - 0.02, q.u + 0.02, q.s, s, -d + 0.035, DARKST);
    }
  };
  const PLINTH = [[LOW, 0.1], [0.72, 0.1], [0.82, 0.04], [0.86, 0]], // prettier-ignore
    STRING = [[4.02, 0], [4.08, 0.1], [4.24, 0.1], [4.3, 0.05], [4.42, 0.05], [4.46, 0]], // prettier-ignore
    CORNICE = [[7.5, 0], [7.52, 0.07], [7.74, 0.07], [7.78, 0.13], [7.94, 0.16], [8.0, 0.4], [8.16, 0.43], [8.24, 0.52], [8.34, 0.52], [8.42, 0.1]], // prettier-ignore
    COPING = [[TOP - 0.24, 0.02], [TOP - 0.2, 0.1], [TOP - 0.04, 0.1], [TOP, 0.04]], // prettier-ignore
    // ends: l, r: closed there; L, R: cut slantwise, where it meets the one of the next wall round the corner
    ledges = (f, a, b, ends = '', string = true) => {
      const D = dress(f),
        [x, y] = [ends.includes('L') ? 1 : 0, ends.includes('R') ? 1 : 0];
      for (const prof of [PLINTH, ...(string ? [STRING] : []), CORNICE, COPING])
        if (!x && !y) mould(D, a, b, prof, DRESS, ends);
        else prof.slice(1).forEach(([v, w], i) => D.q([a - x * prof[i][1], ...prof[i]], [b + y * prof[i][1], ...prof[i]], [b + y * w, v, w], [a - x * w, v, w], DRESS)); // prettier-ignore
      D.q([a, TOP, 0.04], [b, TOP, 0.04], [b, TOP, -0.4], [a, TOP, -0.4], DRESS);
      stone(f, ctx, 'basalt', F.o[1]).f(a - x * 0.02, b + y * 0.02, 8.4, TOP - 0.2, 0.02, DARKST); // the parapet is black from the rain
    };
  // --- an end pavilion: piers at its corners, between them three bays with pilasters, arched windows above and square ones below. f: middle of its front, H: half its width
  const pavilion = (f, H, grown) => {
    const P = 2.4,
      n = 3,
      wide = (2 * H - 2 * P) / n,
      us = range(n, (i) => -H + P + (i + 0.5) * wide),
      up = us.map((u) => ({ u, s: 4.75, sp: 6.15, hw: 0.72, k: 'r' })),
      down = us.map((u) => ({ u, s: 0.95, sp: 3.35, hw: 0.72, k: 'f' })),
      D = dress(f);
    wallS(f, -H, H, LOW, 8.4, [...up, ...down].map((q) => hole(q))); // prettier-ignore
    ledges(f, -H, H, 'lr', false);
    up.forEach((q) => {
      sash(f, q, { glass: shine(0.45), nx: 4 });
      f.band(q, 0.24, 0, 0.07, DRESS, mul(DRESS, 0.9), 5, 1.4);
      D.bx(q.u - 0.95, q.u + 0.95, 4.57, 4.75, 0, 0.14, DRESS, 'k');
      D.bx(q.u - 0.75, q.u + 0.75, 3.75, 4.45, 0, 0.05, DRESS, 'k');
    });
    down.forEach((q) => {
      sash(f, q, { glass: shine(0.4), panel: 0.7 });
      D.bx(q.u - 0.95, q.u + 0.95, 3.35, 3.6, 0, 0.1, DRESS, 'k');
      for (const s of [-1, 1]) D.bx(q.u + s * 0.84 - 0.12, q.u + s * 0.84 + 0.12, 0.86, 3.35, 0, 0.06, DRESS, 'k');
    });
    for (const s of [-1, 1]) D.bx(s * (H - P / 2) - P / 2, s * (H - P / 2) + P / 2, 0.86, 7.5, 0, 0.16, mul(RUB, 1.04), 'kb'); // prettier-ignore
    for (let i = 0; i <= n; i++) {
      const u = -H + P + i * wide + (i ? (i === n ? -0.3 : 0) : 0.3);
      D.bx(u - 0.3, u + 0.3, 1.2, 6.95, 0, 0.13, DRESS, 'kb');
      D.loft([[6.95, 0.33, 0.16, 0.02, u], [7.08, 0.33, 0.16, 0.02, u], [7.2, 0.44, 0.26, 0.02, u], [7.34, 0.44, 0.26, 0.02, u]], DRESS, 1, 't'); // prettier-ignore
      D.bx(u - 0.38, u + 0.38, 0.86, 1.2, 0, 0.2, DRESS, 'kb');
    }
    // the sides of it back to the wings, and its roof
    for (const s of [-1, 1])
      if (s !== grown) wallS(f.at(s * H, 0, s > 0 ? 0 : -FRONT, (-s * PI) / 2), 0, FRONT, LOW, TOP);
  };
  // --- a plain wall: a storey of windows over the other, all over the same length
  const plain = (f, L, step, p = 0.3, ends = '') => {
    const n = step ? Math.max(1, Math.floor((L - 1) / step)) : 0,
      us = range(n, (i) => (L * (i + 0.5)) / n),
      qs = us.flatMap((u) => [{ u, s: 4.95, sp: 6.95, hw: 0.62, k: 'f' }, { u, s: 1.1, sp: 3.35, hw: 0.62, k: 'f' }]); // prettier-ignore
    wallS(f, 0, L, LOW, 8.4, qs.map((q) => hole(q))); // prettier-ignore
    ledges(f, 0, L, ends);
    for (const q of qs) {
      const c = shine(p),
        w = -0.16;
      f.reveal(q, 0.2, mul(DRESS, 0.8));
      f.pane(q, -0.2, c);
      const few = p < 0.3; // the courts: nobody comes near them
      for (const e of few ? [0] : [-1, 0, 1]) f.f(q.u + e * 0.585 - 0.035, q.u + e * 0.585 + 0.035, q.s, q.sp, w, BAR);
      for (const e of few ? [0.5] : [0, 0.5, 0.96]) f.f(q.u - q.hw, q.u + q.hw, lerp(q.s, q.sp, e), lerp(q.s, q.sp, e) + 0.06, w - 0.01, BAR); // prettier-ignore
    }
  };
  // from one corner to the next, as seen from outside from left to right
  const side = (u0, w0, u1, w1) => F.at(u0, 0, w0, Math.atan2(w1 - w0, u1 - u0));
  // ================= the wings
  const [EL, WR] = [-34, 32.6], // where the pavilions begin
    BARE = -26.5; // up to there the creeper has come on the left
  pavilion(F.at((EAST + EL) / 2, 0, FRONT), (EL - EAST) / 2, 0);
  pavilion(F.at((WR + WEST) / 2, 0, FRONT), (WEST - WR) / 2, -1);
  {
    // the piece of the left wing that is still bare stone
    const f = F.at(0, 0, 0),
      us = [-32, -28.6],
      up = us.map((u) => ({ u, s: 4.75, sp: 6.9, hw: 0.68, k: 'f' })),
      down = us.map((u) => ({ u, s: 0.3, sp: 3.45, hw: 0.72, k: 'f' }));
    wallS(f, EL, BARE + 3, LOW, 8.4, [...up, ...down].map((q) => hole(q))); // prettier-ignore
    ledges(f, EL, BARE + 3);
    for (const q of up) {
      sash(f, q, { glass: shine(0.6), nx: 4 });
      dress(f).bx(q.u - 0.9, q.u + 0.9, 6.9, 7.14, 0, 0.09, DRESS, 'k');
    }
    down.forEach((q, i) => {
      sash(f, q, { glass: i ? DARK : WARM, panel: 2.1, nx: 4 });
      dress(f).bx(q.u - 0.9, q.u + 0.9, 3.45, 3.66, 0, 0.1, DRESS, 'k');
      dress(f).bx(q.u - 1, q.u + 1, LOW, 0.3, 0, 0.5, DRESS, 'kb');
    });
  }
  // --- creeper over both wings, with the windows of the ground floor looking out between its curtains
  const curtain = (us, hw) => us.map((u) => ({ u, s: 0, sp: 3.3, hw, hang: 1.1 })),
    peep = (q) => {
      const f = F.at(0, 0, 0);
      sash(f, { u: q.u, s: 0.9, sp: 3.3, hw: q.hw, k: 'f' }, { glass: shine(0.5), panel: 0.75 });
      dress(f).f(q.u - q.hw, q.u + q.hw, LOW, 0.9, 0, DRESS);
    },
    lw = curtain([-13.4, -17.6, -21.6], 0.66),
    rw = curtain([14.6, 18.9, 23.2, 27.4, 31], 0.7);
  ivy(F, ctx, BARE, -B, -0.6, TOP, { holes: lw, ragged: 2.2, seed: 21, cap: 1 });
  const hide = ivy(F, ctx, B, WR + 0.25, -0.6, TOP, { holes: rw, seed: 34, cap: 1 });
  [...lw, ...rw].forEach(peep);
  // from there it has climbed over the corner of the right pavilion
  {
    const f = F.at(0, 0, FRONT),
      P = WR + 1.5;
    ivy(f, ctx, WR - 0.1, 38.6, 6.3, TOP + 0.1, { ragged: 2.4, side: 1, hem: 1.7, seed: 41, cap: 0.9 });
    ivy(f, ctx, WR - 0.1, P, 4.2, 6.9, { ragged: 1.3, side: 1, hem: 1.5, seed: 43, cap: 0.05 }); // and down its corner
    ivy(F.at(WR, 0, 0, PI / 2), ctx, 0, FRONT + 0.1, -0.5, TOP, { seed: 42, cap: 0.4 });
  }
  // --- the outer sides, the back and the three courts
  plain(side(WEST, -15.4, WEST, -38), 22.6, 3.8, 0.3, 'R');
  plain(side(WEST, -38, WR, -38), WEST - WR, 3.8, 0.3, 'LR');
  plain(side(WR, -38, WR, -14.4), 23.6, 0, 0, 'L');
  plain(side(WR, -14.4, 12.4, -14.4), WR - 12.4, 4, 0.2);
  plain(side(12.4, -14.4, 12.4, -61.8), 47.4, 6, 0.2, 'R');
  plain(side(12.4, -61.8, -9.9, -61.8), 22.3, 3.8, 0.3, 'LR');
  plain(side(-9.9, -61.8, -9.9, -14.4), 47.4, 6, 0.2, 'L');
  plain(side(-9.9, -14.4, EL, -14.4), 24.1, 4, 0.2);
  plain(side(EL, -14.4, EL, -41.1), 26.7, 0, 0, 'R');
  plain(side(EL, -41.1, EAST, -41.1), EL - EAST, 3.8, 0.3, 'LR');
  plain(side(EAST, -41.1, EAST, 0), 41.1, 4, 0.3, 'L');
  // the west side: a pier, then a part that comes forward with two round columns between piers, two storeys high
  {
    const f = side(WEST, 0, WEST, -15.4),
      [a, b, out] = [1.5, 13.9, 1.3],
      p = f.at(0, 0, out),
      D = dress(p),
      bays = [4.1, 7.7, 11.3];
    wallS(f, 0, a, LOW, TOP);
    wallS(f, b, 15.4, LOW, TOP);
    ledges(f, 0, a, '', false);
    ledges(f, b, 15.4, '', false);
    for (const [u, turn] of [[a, PI / 2], [b, -PI / 2]]) wallS(f.at(u, 0, turn > 0 ? 0 : out, turn), 0, out, LOW, TOP); // prettier-ignore
    const back = bays.flatMap((u) => [{ u, s: 4.75, sp: 6.9, hw: 0.95, k: 'f' }, { u, s: 1.0, sp: 3.35, hw: 0.95, k: 'f' }]), // prettier-ignore
      R = f.at(0, 0, 0.35);
    wallS(R, 2.9, 12.5, LOW, 7.5, back.map((q) => hole(q))); // prettier-ignore
    for (const q of back) {
      sash(R, q, { glass: shine(0.45), nx: 4 });
      dress(R).bx(q.u - 1.15, q.u + 1.15, q.s - 0.2, q.s, 0, 0.12, DRESS, 'k');
      dress(R).bx(q.u - 1.1, q.u + 1.1, q.sp, q.sp + 0.2, 0, 0.08, DRESS, 'k');
    }
    dress(R).bx(2.9, 12.5, 3.85, 4.4, 0, 0.1, DRESS, 'klr');
    // the floor the columns stand on, the piers, and the beam above them
    dress(p).bx(2.9, 12.5, LOW, 0.86, -1, 0, DRESS, 'kblr');
    for (const [x, y] of [
      [a, 2.9],
      [12.5, b],
    ]) {
      // prettier-ignore
      wallS(p, x, y, LOW, 7.5);
      for (const [u, turn] of [[x, PI / 2], [y, -PI / 2]]) if (u === 2.9 || u === 12.5) wallS(p.at(u, 0, turn > 0 ? -0.95 : 0, turn), 0, 0.95, LOW, 7.5); // prettier-ignore
      mould(D, x, y, [[6.95, 0], [7, 0.06], [7.2, 0.06], [7.26, 0]], DRESS, 'lr'); // prettier-ignore
    }
    D.q([2.9, 7.5, -0.95], [12.5, 7.5, -0.95], [12.5, 7.5, 0], [2.9, 7.5, 0], DARKST);
    wallS(p, a, b, 7.5, 8.4);
    ledges(p, a, b, 'lr', false);
    for (const u of [5.9, 9.5])
      p.lathe(u, -0.45, [[0.46, 0.86], [0.48, 1.0], [0.42, 1.08], [0.4, 1.2], [0.395, 3], [0.37, 5], [0.34, 6.9], [0.38, 6.94], [0.38, 7.0], [0.36, 7.04], [0.5, 7.22], [0.52, 7.24], [0.52, 7.5]], 14, mul(DRESS, 1.06)); // prettier-ignore
  }
  // --- roofs: only from above
  const roof = (u0, u1, w0, w1, v) => F.q([u0, v, w1], [u1, v, w1], [u1, v, w0], [u0, v, w0], [0.1, 0.09, 0.078]);
  roof(EAST, EL, -41.1, FRONT, TOP - 0.35);
  roof(WR, WEST, -38, FRONT, TOP - 0.35);
  roof(EL, WR, -14.4, 0, TOP - 0.35);
  roof(-9.9, 12.4, -61.8, -14.4, TOP - 0.35);
  roof(WEST, WEST + 1.3, -13.9, -1.5, TOP - 0.35);
  // two water tanks that look over the parapet
  for (const u of [14.4, 17.1])
    F.lathe(u, -3.4, [[0.98, TOP - 0.4], [1, TOP + 0.5], [0.96, TOP + 0.53], [1, TOP + 0.56], [1, TOP + 1.1], [0.96, TOP + 1.13], [1, TOP + 1.16], [0.97, TOP + 1.6], [0.5, TOP + 1.92], [0.34, TOP + 1.94], [0.33, TOP + 2.04], [0, TOP + 2.06]], 14, [0.5, 0.5, 0.48]); // prettier-ignore

  // ================= the block: three steps up, green from the ground to the roof
  const IN = 1.3,
    [T1, T2, T3] = [10.5, 11.7, 12.9],
    way = { u: -4.55, hw: 2.25, s: -3, sp: 3.5, hang: 1.5 }, // the way through it, for cars, seen from the west
    slit = { u: -4.3, hw: 0.75, s: 4.9, sp: 7.5, hang: 1.9 };
  [
    [0, -0.9, T1],
    [IN, T1 - 0.1, T2],
    [2 * IN, T2 - 0.1, T3],
  ].forEach(([k, v0, v1], i) => {
    const [b, w] = [B - k, BW - k],
      cap = i === 2 ? 2 : IN + 0.1;
    ivy(F.at(0, 0, w), ctx, -b, b, v0, v1, { l: 'c', r: 'c', seed: 50 + i, cap });
    ivy(F.at(-b, 0, 0, PI / 2), ctx, -0.5, w, v0, v1, { r: 'c', seed: 60 + i, cap });
    ivy(F.at(b, 0, 0, -PI / 2), ctx, -w, 0.5, v0, v1, { l: 'c', holes: i ? [] : [way, slit], seed: 70 + i, cap });
    wallS(F.at(b, 0, -0.5, PI), 0, 2 * b, TOP - 0.5, v1);
  });
  F.q([-6, T3 + 0.04, 6.5], [6, T3 + 0.04, 6.5], [6, T3 + 0.04, -0.5], [-6, T3 + 0.04, -0.5], IVY[1]);
  ivyHeap(F.at(0, 0, 0), ctx, 7, T3, 7.2, 1.15, 1.25, 1.1);
  ivyHeap(F.at(0, 0, 0), ctx, 9.3, T1, 2.3, 1.2, 1.6, 1.7);
  {
    // the way through: dark, pale pilasters along its back, a door with a lamp over it
    const f = F.at(B, 0, 0, -PI / 2),
      D = 7,
      [a, b, t] = [way.u - way.hw, way.u + way.hw, 3.62],
      y = ground(F, ctx, B, 4.5),
      INK = [0.03, 0.027, 0.023];
    f.q([a, LOW, 0], [a, LOW, -D], [a, t, -D], [a, t, 0], INK);
    f.q([b, LOW, -D], [b, LOW, 0], [b, t, 0], [b, t, -D], INK);
    f.q([a, t, -D], [b, t, -D], [b, t, 0], [a, t, 0], INK);
    f.f(a, b, LOW, t, -D, mul(DRESS, 0.35));
    for (const [p, q] of [
      [a - 0.6, a],
      [b, b + 0.6],
    ])
      f.f(p, q, LOW, t, -0.03, INK); // behind the edge of the creeper
    for (const u of [a + 0.35, a + 1.5, b - 1.5, b - 0.35]) f.bx(u - 0.17, u + 0.17, y, t, -D, -D + 0.16, mul(DRESS, 1.1), 'kbt'); // prettier-ignore
    f.f(way.u - 0.5, way.u + 0.5, y + 0.3, y + 2.5, -D + 0.02, mul(WARM, 1));
    f.f(way.u - 0.03, way.u + 0.03, y + 0.3, y + 2.5, -D + 0.04, INK);
    f.ball(way.u, 3.25, -D / 2, 0.13, lit(6, 3.6, 1.5), 8);
    f.reveal({ ...slit, k: 'f' }, 0.9, [0.012, 0.014, 0.01]);
    f.f(slit.u - 1, slit.u + 1, 4.7, 7.7, -0.9, [0.008, 0.009, 0.008]);
    // bare stems where the curtain ends, and the philodendron in the corner
    const K = near(f, ctx);
    for (let i = 0; i < 7; i++) {
      const u = b + 0.15 + r() * 0.7,
        e = (r() - 0.5) * 0.7;
      pipe(K, [[u, y - 0.1, 0.25], [u + e * 0.5, y + 1.2, 0.34], [u + e, y + 2.6, 0.3], [u + e * 0.7, y + 4.2, 0.4]], 0.018 + r() * 0.02, [0.09, 0.06, 0.04], 4); // prettier-ignore
    }
    for (let i = 0; i < 16; i++) ivySplit(f, -1.25 + (i % 2 ? 0.34 : -0.3) + (r() - 0.5) * 0.4, y + 1.1 + i * 0.36 + r() * 0.2, 0.5 + r() * 0.25, 0.75 + r() * 0.35, (i % 2 ? 1 : -1) * (0.35 + r() * 0.5)); // prettier-ignore
  }
  // --- the flag on the roof, in a railing with a lamp at each end
  {
    const f = F.at(-3.2, 0, 7.3),
      v = T3 + 6.2,
      H = 4.2;
    f.lathe(0, 0, [[0.075, T3], [0.06, T3 + 3.2], [0.04, v]], 8, [0.55, 0.56, 0.58]); // prettier-ignore
    f.ball(0, v + 0.06, 0, 0.09, [0.6, 0.6, 0.6], 8);
    for (const s of [-1, 1]) pipe(f, [[0, T3 + 2.1, 0], [s * 1.6, T3, 0]], 0.03, INOX, 5); // prettier-ignore
    for (const e of [0.62, 1.15]) pipe(f, [[-H, T3 + e, 0.7], [H, T3 + e, 0.7]], 0.028, INOX, 5); // prettier-ignore
    for (const u of [-H, -H / 2, 0, H / 2, H]) pipe(f, [[u, T3 - 0.05, 0.7], [u, T3 + 1.16, 0.7]], 0.032, INOX, 5); // prettier-ignore
    for (const s of [-1, 1]) f.sb(s * H - 0.16, s * H + 0.16, T3 + 1.16, T3 + 1.4, 0.55, 0.85, BLACK, 0.03);
    tricolour(f, v, 0.95);
  }

  // ================= before it: beds, hedges, the platform for the flag, and wet asphalt up to the gate
  const earth = (u0, u1, w0, w1) => {
    const n = Math.max(1, Math.round((u1 - u0) / 5)),
      y = (u, w) => ground(F, ctx, u, w) + 0.06;
    for (let i = 0; i < n; i++) {
      const [a, b] = [lerp(u0, u1, i / n), lerp(u0, u1, (i + 1) / n)];
      F.q([a, y(a, w1), w1], [b, y(b, w1), w1], [b, y(b, w0), w0], [a, y(a, w0), w0], SOIL);
    }
  };
  earth(-13.2, 12.6, BW, 13.1);
  earth(-13.2, -B, 4.4, BW);
  earth(-33.6, -B, 0, 4.4);
  earth(13.4, WEST, 0, 4.4);
  ivyHedge(F, ctx, -13.1, 2.2, 12.2, 13.1, [0.28, 0]);
  ivyHedge(F, ctx, 7.6, 12.6, 12.2, 13.1, [0, 0.28]);
  ivyHedge(F, ctx, 13.6, 46, 3.5, 4.3);
  ivyHedge(F, ctx, -33.4, -13.8, 3.5, 4.3);
  ivyHedge(side(-13, 4.6, -13, 12.8), ctx, 0, 8.2, -0.8, 0.1, [0, 0.4]);
  ivyHedge(side(12.5, 12.8, 12.5, 7.6), ctx, 0, 5.2, -0.8, 0.1, [0.4, 0]);
  for (const [u, kind] of [
    [-12.6, 1],
    [-15.6, 0],
    [-19.4, 1],
    [-23.9, 2],
    [-26.3, 0],
    [-30.4, 2],
    [16.8, 2],
    [21.1, 0],
    [22.6, 1],
    [25.3, 2],
    [29.3, 0],
    [33.4, 2],
    [36.6, 1],
    [40.3, 2],
    [44.4, 0],
  ]) {
    // prettier-ignore
    const w = 1.9 + r() * 0.5,
      y = ground(F, ctx, u, w),
      k = 0.85 + r() * 0.35;
    // a croton with its dark red leaves, and green ones, some of them with white flowers
    ivyHeap(F, ctx, u, y, w, 0.85 * k, (kind === 1 ? 1.75 : 1.45) * k, 0.8 * k, kind === 1 ? { t: [[0.045, 0.012, 0.018], [0.2, 0.05, 0.055]], size: 0.3 } : { t: [mul(IVY[1], 1.1), mul(IVY[2], 1.5)], size: 0.26, bloom: kind === 2 ? [0.5, 0.5, 0.44] : null }); // prettier-ignore
  }
  {
    // the platform of black granite with its railing of steel
    const y = ground(F, ctx, 5, 14.5),
      P = y + 0.62,
      GR = [0.02, 0.021, 0.023],
      post = (u, w, v) => pipe(F, [[u, v, w], [u, v + 0.95, w]], 0.026, INOX, 6); // prettier-ignore
    slab(F, ctx, 'granite', 2.6, 5.9, y - 0.6, P, 12.6, 14.9, GR, 0.03);
    for (let i = 0; i < 3; i++) slab(F, ctx, 'granite', 5.9 + i * 0.36, 6.26 + i * 0.36, y - 0.6, P - 0.16 * (i + 1), 12.9, 14.9, GR, 0.02); // prettier-ignore
    for (const w of [12.75, 14.75]) {
      for (const u of [2.75, 3.8, 4.85, 5.85]) post(u, w, P);
      post(6.9, w, y + 0.02);
      for (const e of [0.95, 0.5]) pipe(F, [[2.75, P + e, w], [5.85, P + e, w], [6.9, y + 0.02 + e, w]], e > 0.9 ? 0.032 : 0.02, INOX, 6); // prettier-ignore
    }
    for (const e of [0.95, 0.5]) pipe(F, [[2.75, P + e, 12.75], [2.75, P + e, 14.75]], e > 0.9 ? 0.032 : 0.02, INOX, 6); // prettier-ignore
    F.sb(3.9, 5, P + 0.3, P + 0.97, 14.79, 14.83, GR, 0.01);
    block(F, ctx, 2.6, 7, 12.6, 14.9);
  }
  // asphalt like on any street, in squares that follow the ground. at: the corner of a square, along and across; kind: 1 is white paint
  const lay = (na, nb, at, kind = 0, up = 0.02) => {
    const p = (i, j) => {
      const [u, w] = at(i / na, j / nb),
        e = F.P(u, 0, w);
      return { p: [e[0], F.o[1] + ground(F, ctx, u, w) + up, e[2]], n: [0, 1, 0], edge: 3 };
    };
    for (let i = 0; i < na; i++)
      for (let j = 0; j < nb; j++) ctx.road([p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)], kind);
  };
  const box = (u0, u1, w0, w1) => (a, b) => [lerp(u0, u1, a), lerp(w1, w0, b)],
    GATE = [55.9, 74.3]; // the middle of the gate
  lay(18, 5, box(-36, 50, 13.4, 30));
  lay(5, 2, box(-36, -13.3, 4.7, 13.4));
  lay(8, 2, box(12.8, 50, 4.7, 13.4));
  lay(1, 2, box(B, 12.8, 1.9, 7.6)); // into the way through
  lay(1, 1, box(12.8, 13.4, 1.9, 4.7));
  const drive = (a, b) => [lerp(50, GATE[0], a) + lerp(-7.6, 0, b) * 1, lerp(30, GATE[1] + 2.2, a)];
  lay(9, 2, (a, b) => [drive(a, 0)[0] + 7.9 * b, drive(a, 0)[1]]);
  const paint = (u0, w0, u1, w1) => {
    const L = Math.hypot(u1 - u0, w1 - w0),
      [x, y] = [(-(w1 - w0) / L) * 0.06, ((u1 - u0) / L) * 0.06];
    lay(Math.max(1, Math.round(L / 4)), 1, (a, b) => [lerp(u0, u1, a) + x * (1 - 2 * b), lerp(w0, w1, a) + y * (1 - 2 * b)], 1, 0.032); // prettier-ignore
  };
  for (const s of [[-15, 17, -34, 13], [-15, 17, -30, 24], [13.5, 15, 30, 19], [16, 7.6, 30, 11]]) paint(...s); // prettier-ignore

  // ================= the fence along the road, its board and the gate
  courtFence(g, l, ctx);

  // ================= light: lamps in the hedges that wash the creeper, a lamp in the way through, warm windows. What it is like on an ordinary night is not known
  for (const [u, v, w, c, far] of [
    [-7, 1.2, 15.6, 1, 17],
    [8.9, 1.2, 15.4, 1, 17],
    [14.2, 2, 8.6, 0.7, 14],
    [-16.5, 1.6, 5.4, 0.7, 15],
    [19.5, 1.6, 6, 0.75, 15],
    [29, 1.6, 6, 0.75, 15],
    [-30, 2, 5, 0.65, 14],
    [40, 1.8, 6.4, 0.75, 16],
    [-41, 2, 6.4, 0.6, 15],
    [53, 3, -7.5, 0.6, 16],
  ]) {
    glowAt(F, ctx, u, v + ground(F, ctx, u, w), w, [135 * c, 88 * c, 40 * c], far);
    if (w < 15 && w > 4.5) {
      const y = ground(F, ctx, u, w - 0.4);
      F.sb(u - 0.17, u + 0.17, y - 0.1, y + 0.24, w - 0.55, w - 0.3, BLACK, 0.03);
      F.q([u + 0.13, y + 0.245, w - 0.52], [u - 0.13, y + 0.245, w - 0.52], [u - 0.13, y + 0.245, w - 0.33], [u + 0.13, y + 0.245, w - 0.33], lit(6, 3.8, 1.6)); // prettier-ignore
    }
  }
  glowAt(F, ctx, 6.5, 2.6, 4.5, [44, 25, 10], 10);
  // ================= where a car cannot go. The way through the block is closed at its mouth
  const line = [[EAST, FRONT], [EL, FRONT], [EL, 0], [-B, 0], [-B, BW], [B, BW], [B, 0], [WR, 0], [WR, FRONT], [WEST, FRONT], [WEST, -1.5], [WEST + 1.3, -1.5], [WEST + 1.3, -13.9], [WEST, -13.9], [WEST, -38], [WR, -38], [WR, -14.4], [12.4, -14.4], [12.4, -61.8], [-9.9, -61.8], [-9.9, -14.4], [EL, -14.4], [EL, -41.1], [EAST, -41.1], [EAST, FRONT]]; // prettier-ignore
  line.slice(1).forEach((p, i) => wallOf(F, ctx, ...line[i], ...p));
  for (const [a, b, w] of [[-13.2, 12.6, 13.3], [13.6, 46, 4.5], [-33.4, -13.8, 4.5]]) wallOf(F, ctx, a, w, b, w); // prettier-ignore
}

// The fence of the court on the road: a low wall with a pale coping, white bars between posts painted red, pillars of rough stone, and the board beside the gate. In the map frame.
// l.fence: its points from left to right as seen from the road; l.gate: the second pillar of the gate. Where the gate is, the photos do not show: the service road in the map leads there
const courtFence = (g, l, ctx) => {
  const WHITEBAR = [0.42, 0.41, 0.38],
    RED = [0.11, 0.022, 0.02],
    WALL = [0.13, 0.118, 0.1],
    PALE = [0.3, 0.285, 0.25],
    pillar = (x, z, h) => {
      const f = new Fr(g, x, ctx.y(x, z) + 0.15, z, h, ctx.rnd);
      slab(f, ctx, 'basalt', -0.34, 0.34, -0.6, 2.25, -0.34, 0.34, WALL, 0.03);
      slab(f, ctx, 'slabs', -0.41, 0.41, 1.66, 1.8, -0.41, 0.41, PALE, 0.02, '');
      slab(f, ctx, 'slabs', -0.43, 0.43, 2.25, 2.38, -0.43, 0.43, PALE, 0.03, '');
      ctx.collide.post(x, z, 0.5, 'post');
    },
    pts = l.fence ?? [];
  let h = l.h;
  for (let i = 0; i + 1 < pts.length; i++) {
    const [a, b] = [pts[i], pts[i + 1]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    h = Math.atan2((b[0] - a[0]) / L, -(b[1] - a[1]) / L);
    const n = Math.max(1, Math.round(L / 5)),
      end = i + 2 === pts.length;
    ctx.collide.segment(...a, ...b, 'wall');
    for (let k = 0; k < n; k++) {
      const [x, z] = [lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)],
        W = L / n,
        drop = ctx.y(lerp(a[0], b[0], (k + 1) / n), lerp(a[1], b[1], (k + 1) / n)) - ctx.y(x, z),
        f = new Fr(g, x, ctx.y(x, z) + 0.15 + drop / 2, z, h, ctx.rnd),
        K = near(f, ctx),
        board = end && k === n - 1;
      if (k % 2 === 0) pillar(x, z, h);
      slab(f, ctx, 'basalt', -0.02, W + 0.02, -0.7, 0.66, -0.2, 0.2, WALL, 0.02);
      slab(f, ctx, 'slabs', -0.02, W + 0.02, 0.66, 0.8, -0.26, 0.26, PALE, 0.035);
      for (const v of [0.9, 1.86]) f.bx(0, W, v, v + 0.05, -0.025, 0.025, RED, '');
      for (const e of [0.25, 0.5, 0.75]) f.bx(W * e - 0.03, W * e + 0.03, 0.8, 2.05, -0.03, 0.03, RED, 'b');
      const m = Math.round(W / 0.17);
      for (let j = 0; j < m; j++) {
        const u = ((j + 0.5) * W) / m,
          c = 0.014;
        // four thin faces to a point
        K.q([u - c, 0.8, 0.032], [u + c, 0.8, 0.032], [u + c, 2.02, 0.032], [u - c, 2.02, 0.032], WHITEBAR);
        K.q([u + c, 0.8, -0.032], [u - c, 0.8, -0.032], [u - c, 2.02, -0.032], [u + c, 2.02, -0.032], WHITEBAR);
        K.tri([u - c, 2.02, 0.032], [u + c, 2.02, 0.032], [u, 2.13, 0.032], WHITEBAR);
      }
      if (board) {
        // white letters on black in a blue frame, as it hangs there
        const q = f.at(W / 2, 0, 0.1),
          [H, v0, v1] = [1.85, 0.98, 2.62],
          INK = [0.018, 0.018, 0.021],
          PAINT = [0.62, 0.62, 0.66];
        q.sb(-H, H, v0, v1, -0.03, 0.03, [0.02, 0.14, 0.42], 0.01, '');
        q.f(-H + 0.05, H - 0.05, v0 + 0.05, v1 - 0.05, 0.034, INK);
        q.txt('courtN', 0, 2.17, 0.04, 0.44, PAINT, { fit: 3.1 });
        q.txt('courtP', 0, 1.83, 0.04, 0.25, PAINT, { fit: 1.9 });
        q.txt('courtE', 0, 1.47, 0.04, 0.33, PAINT, { fit: 3.4 });
        q.txt('courtPE', 0, 1.14, 0.04, 0.21, PAINT, { fit: 1.6 });
        for (const s of [-1, 1]) q.f(s * 0.76 - 0.045, s * 0.76 + 0.045, 1.15, 1.28, 0.04, PAINT);
        for (const s of [-1.1, 1.1]) q.bx(s - 0.03, s + 0.03, 0.8, v0, -0.03, 0.03, BLACK, 'b');
        glowAt(q, ctx, 0, 2.3, 2.3, [34, 30, 24], 6);
      }
      // bougainvillea over the pillar beside the board, and once more further on
      if ((end && k === n - 2) || (i === 1 && k === 1)) {
        const q = f.at(W * 0.55, 0, -0.5),
          P = [0.55, 0.045, 0.3];
        q.tube(
          [
            [0, 0, -0.2, 0.07],
            [0.1, 1.2, -0.1, 0.05],
            [-0.2, 2.2, 0.1, 0.03],
          ],
          5,
          [0.08, 0.055, 0.04],
        );
        for (const [u, v, w, a, h] of [[-0.55, 1.35, 0.1, 0.85, 1.15], [0.6, 1.1, 0.2, 0.9, 1.3], [0, 1.9, 0, 0.8, 1]]) ivyHeap(q, ctx, u, v, w, a, h, 0.65, { t: [IVY[1], mul(IVY[2], 1.3)], size: 0.25, many: 1.5, bloom: P, full: 0.8 }); // prettier-ignore
      }
    }
    if (end) pillar(...b, h);
  }
  if (l.gate) pillar(...l.gate, h);
};
