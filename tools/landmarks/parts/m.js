// ===== Chhatrapati Shivaji Maharaj, Kothrud: bronze rider on a stone plinth, on the island of Balbhim Mokate Path =====
// OSM way 218697382: an oval of 21 x 6.6 m, 8 m high, with a saffron flag at its west end. The look follows the statues that Pune shares, see CREDITS.md
let shivajiCache = null;
function shivaji(g, l, ctx) {
  const F = frame(g, l, ctx),
    COPPER = [0.165, 0.083, 0.046],
    STONE = [0.15, 0.139, 0.124],
    CAPST = [0.24, 0.22, 0.19],
    GR = [0.016, 0.016, 0.019],
    gold = [0.8, 0.55, 0.16],
    SOIL = [0.03, 0.045, 0.018],
    TP = 4.25, // top of the plinth
    HL = 9.1, // the garden: half its length, half its width
    HW = 1.85,
    WH = 0.5,
    S = 1.35; // the figure is a third larger than life
  // the garden: an oval of low stone wall, black posts with brass points, two rails
  const N = 28,
    oval = (i, a = HL, b = HW) => {
      const t = (i / N) * 2 * PI,
        p = (v) => Math.sign(v) * Math.abs(v) ** 0.62;
      return [p(Math.sin(t)) * b, p(Math.cos(t)) * a];
    };
  for (let i = 0; i < N; i++) {
    const [a, b, c, d] = [oval(i + 1), oval(i), oval(i + 1, HL - 0.26, HW - 0.26), oval(i, HL - 0.26, HW - 0.26)],
      at = (p, v) => [p[0], v, p[1]];
    F.tri(at(d, WH - 0.12), at(c, WH - 0.12), [0, WH - 0.12, 0], SOIL);
    wallOf(F, ctx, ...a, ...b);
    const e = oval(i, HL - 0.13, HW - 0.13),
      f = oval(i + 1, HL - 0.13, HW - 0.13);
    for (const v of [WH + 0.25, WH + 0.47]) pipe(F, [at(e, v), at(f, v)], 0.017, BLACK, 4);
    pipe(F, [at(e, WH), at(e, WH + 0.55)], 0.024, BLACK, 6);
    F.ball(e[0], WH + 0.6, e[1], 0.042, gold, 6, 1.2);
  }
  // its wall: rough black stone under a pale coping with round edges
  {
    const line = [];
    for (let i = N, s = 0; i >= 0; i--) {
      const [a, b, c] = [oval(i), oval(i - 1), oval(i + 1)],
        [x, , z] = F.P(a[0], 0, a[1]),
        L = Math.hypot(b[0] - c[0], b[1] - c[1]),
        [u, w] = [(b[1] - c[1]) / L, (c[0] - b[0]) / L], // outwards
        way = Math.sign(u * a[0] + w * a[1]) || 1,
        [nx, nz] = [way * (F.U[0] * u + F.N[0] * w), way * (F.U[1] * u + F.N[1] * w)];
      line.push({ x, z, nx, nz, mx: nx, mz: nz, s });
      s += Math.hypot(b[0] - a[0], b[1] - a[1]);
    }
    const y = F.o[1];
    stone(F, ctx, 'basalt').g.drawn(line, y, [[[-0.03, -0.4], [-0.03, WH - 0.09]]], { tone: STONE, laid: true }); // prettier-ignore
    F.g.drawn(line, y, [[[-0.03, WH - 0.09], [0.02, WH - 0.09]], [[0.03, WH - 0.075], [0.03, WH - 0.03]], [[0, WH], [-0.26, WH]], [[-0.29, WH - 0.03], [-0.29, WH - 0.12]]], { tone: CAPST }); // prettier-ignore
  }
  // the plinth: steps, a body of stone courses that leans inwards, a cornice
  const B0 = 1.18, // foot of the body
    B1 = 3.55,
    hu = (v) => lerp(0.98, 0.86, (v - B0) / (B1 - B0)),
    hw = (v) => hu(v) + 1.02;
  slab(F, ctx, 'slabs', -1.42, 1.42, 0.2, 0.62, -2.46, 2.46, CAPST);
  slab(F, ctx, 'slabs', -1.26, 1.26, 0.62, 0.86, -2.3, 2.3, CAPST);
  const Q = stone(F, ctx, 'basalt'),
    C = stone(F, ctx, 'slabs'),
    row = (v, k, r = 0.07) => [v, hu(v) + k, hw(v) + k, r];
  C.loft([row(0.86, 0.13, 0.1), row(0.95, 0.13, 0.1), row(1.03, 0.08, 0.08), row(B0, 0)], CAPST, 3);
  Q.loft([row(B0, 0), row(B1, 0)], STONE, 3);
  C.loft([row(B1, 0), row(B1 + 0.07, 0.04), row(B1 + 0.15, 0.14, 0.1), row(B1 + 0.2, 0.22, 0.12)], CAPST, 3);
  C.loft([row(B1 + 0.2, 0.22, 0.12), row(B1 + 0.32, 0.23, 0.12), row(B1 + 0.36, 0.21, 0.12), row(B1 + 0.45, -0.03)], CAPST, 3); // prettier-ignore
  Q.loft(
    [
      [B1 + 0.45, 0.8, 1.86, 0.07],
      [TP, 0.76, 1.82, 0.07],
    ],
    CAPST,
    3,
    't',
  );
  // his name on both long sides and behind, in gold on black stone, framed in bronze
  const lean = 0.12 / (B1 - B0),
    plate = (turn, off, half, name) => {
      const f = F.at(0, 0, 0, turn),
        y0 = 1.55,
        y1 = 3.2,
        w = (v) => off + (B1 - v) * lean;
      const face = (u, a, b, d, t, t2) =>
        f.q([-u, a, w(a) + d], [u, a, w(a) + d], [u, b, w(b) + d], [-u, b, w(b) + d], t, t2);
      face(half + 0.07, y0 - 0.07, y1 + 0.07, 0.025, mul(COPPER, 0.8), mul(COPPER, 1.2));
      face(half, y0, y1, 0.035, mul(GR, 2), GR);
      for (const [key, v, size] of name) f.txt(key, 0, v, w(v) + 0.045, size, gold, { fit: half * 1.82 });
    };
  for (const s of [-1, 1])
    plate((s * PI) / 2, hw(B1) - 1.02, 1.6, [
      ['chh', 2.55, 0.6],
      ['shiv1', 1.86, 0.62],
    ]);
  plate(PI, hw(B1), 0.72, [
    ['chh', 2.52, 0.42],
    ['shiv1', 2.02, 0.42],
  ]);
  // in front his royal seal, eight-sided, with its verse
  {
    const c = (r) =>
        range(8, (i) => [Math.cos(((i + 0.5) / 8) * 2 * PI) * r, 2.42 + Math.sin(((i + 0.5) / 8) * 2 * PI) * r]),
      w = hw(B0) + 0.03;
    for (const [r, d, t] of [
      [0.86, 0, mul(COPPER, 0.55)],
      [0.8, 0.035, mul(COPPER, 1.25)],
      [0.74, 0.045, mul(COPPER, 0.32)],
    ])
      F.poly(c(r), w + d, t);
    const o = c(0.86),
      p = c(0.86);
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      F.q([...o[i], w - 0.14], [...o[j], w - 0.14], [...p[j], w], [...p[i], w], mul(COPPER, 0.6));
    }
    ['mudra1', 'mudra2', 'mudra3', 'mudra4'].forEach((k, i) =>
      F.txt(k, 0, 2.7 - i * 0.235, w + 0.055, 0.2, gold, { fit: i % 3 ? 1.24 : 1.08 }),
    );
    F.f(-1.12, 1.12, 0.27, 0.57, 2.475, GR);
    F.txt('shiv2', 0, 0.355, 2.485, 0.22, gold, { fit: 2 });
  }
  // the figure
  const T = F.at(0, TP + 0.03, 0),
    M = (shivajiCache ??= [
      unpackFigure(SHIVAJI_HORSE, S / 0.47),
      unpackFigure(SHIVAJI_RIDER, S * 1.12),
      unpackFigure(SHIVAJI_HEAD, S * 1.12),
    ]),
    R = T.at(0, 0.51 * S, 0),
    hk = (p) => p.map((v) => v * S),
    rk = (p) => p.map((v) => v * S * 1.12);
  placeFigure(T, M[0], COPPER);
  placeFigure(R, M[1], COPPER);
  placeFigure(R, M[2], COPPER);
  // talwar: a curved blade, pointing forwards and up, with guard and disc
  {
    const n = 6,
      p = (i) => {
        const t = i / n;
        return [-0.404 + 0.05 * t, 1.0 + 0.44 * t + 0.1 * t * t, 0.13 + 0.82 * t];
      },
      e = range(n + 1, (i) => {
        const a = p(Math.max(0, i - 1)),
          b = p(Math.min(n, i + 1)),
          L = Math.hypot(b[1] - a[1], b[2] - a[2]),
          w = [0.021, 0.023, 0.024, 0.025, 0.026, 0.021, 0.002][i],
          q = p(i);
        return [-1, 1].map((s) => [q[0], q[1] + ((b[2] - a[2]) / L) * w * s, q[2] - ((b[1] - a[1]) / L) * w * s]);
      }),
      t = [0.5, 0.42, 0.34];
    for (let i = 0; i < n; i++)
      for (const s of [-1, 1]) {
        const o = (v) => rk([v[0] + s * 0.005, v[1], v[2]]),
          q = [e[i][0], e[i + 1][0], e[i + 1][1], e[i][1]].map(o);
        R.q(...(s < 0 ? q : q.reverse()), t);
      }
    pipe(R, [rk([-0.406, 0.93, 0.075]), rk([-0.403, 1.012, 0.15])], 0.026, COPPER, 5);
    pipe(R, [rk([-0.406, 1.05, 0.105]), rk([-0.402, 0.955, 0.175])], 0.02, COPPER, 4);
    R.ball(...rk([-0.406, 0.915, 0.055]), 0.075, COPPER, 6, 0.45);
  }
  // scabbard on his left, reins, straps of the stirrups
  R.tube(
    [
      [0.17, 1.04, 0.07, 0.03],
      [0.31, 0.96, -0.14, 0.036],
      [0.4, 0.86, -0.36, 0.034],
      [0.44, 0.79, -0.54, 0.03],
      [0.45, 0.77, -0.63, 0.012],
    ].map(([a, b, c, r]) => [...rk([a, b, c]), r * 1.4]),
    6,
    mul(COPPER, 0.8),
  );
  for (const s of [-1, 1]) {
    pipe(
      T,
      [
        [s * 0.055 - 0.034, 1.49, 1.2],
        [s * 0.15 - 0.03, 1.6, 0.92],
        [s * 0.19 + 0.01, 1.7, 0.66],
        [0.146 + s * 0.02, 1.71, 0.36],
      ].map(hk),
      0.014,
      mul(COPPER, 0.6),
      3,
    );
    pipe(
      R,
      [rk([s * 0.335, 0.62, 0.17]), rk([s * 0.41, 0.36, 0.13]), rk([s * 0.41, 0.17, 0.13])],
      0.014,
      mul(COPPER, 0.6),
      3,
    );
    pipe(R, [rk([s * 0.41, 0.17, 0.13]), rk([s * 0.3, 0.17, 0.13])], 0.02, mul(COPPER, 0.7), 4);
  }
  // tassel under the horse's throat
  pipe(T, [hk([-0.03, 1.62, 0.99]), hk([-0.02, 1.36, 1.0])], 0.018, mul(COPPER, 0.8), 4);
  T.at(...hk([-0.02, 0, 1.0])).lathe(
    0,
    0,
    [
      [0.02, 1.13],
      [0.085, 1.14],
      [0.055, 1.27],
      [0.03, 1.31],
      [0.05, 1.35],
      [0, 1.39],
    ].map(([r, v]) => [r * S, v * S]),
    6,
    COPPER,
  );
  // marigold round his neck, jasmine and roses round that of the horse
  const garland = (f, k, pts, n, r, cs) => {
    for (let i = 0; i < n; i++) {
      const t = (i / n) * (pts.length - 1),
        a = Math.floor(t),
        p = k(range(3, (j) => lerp(pts[a][j], pts[a + 1][j], t - a)));
      f.ball(...p, r, cs[i % cs.length], 4, 1, 3);
    }
  };
  const MARI = [
      [0.95, 0.3, 0.01],
      [0.95, 0.5, 0.02],
    ],
    JAS = [0.8, 0.76, 0.62];
  garland(
    R,
    rk,
    [
      [-0.085, 1.5, 0.03],
      [-0.12, 1.4, 0.115],
      [-0.105, 1.24, 0.155],
      [0, 1.115, 0.165],
      [0.105, 1.24, 0.155],
      [0.12, 1.4, 0.115],
      [0.085, 1.5, 0.03],
    ],
    28,
    0.05,
    MARI,
  );
  garland(
    T,
    hk,
    [
      [0, 1.86, 0.46],
      [-0.2, 1.66, 0.58],
      [-0.23, 1.42, 0.72],
      [-0.12, 1.2, 0.85],
      [0, 1.12, 0.87],
      [0.12, 1.2, 0.85],
      [0.23, 1.42, 0.72],
      [0.2, 1.66, 0.58],
      [0, 1.86, 0.46],
    ],
    36,
    0.055,
    [JAS, JAS, JAS, [0.5, 0.02, 0.03]],
  );
  // beds of marigold along the plinth, clipped shrubs at both ends
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++)
      shrub(F, ctx, s * 1.57, WH - 0.14, -2 + i * 0.5, 0.17, 0.24, 9, i % 2 ? [0.85, 0.24, 0.01] : [0.8, 0.42, 0.02]);
    for (let i = 0; i < 4; i++) shrub(F, ctx, 0, WH - 0.14, s * (3.5 + i * 1.05), 0.42, 0.62, 22, [0.04, 0.11, 0.03]);
    for (let i = 0; i < 6; i++)
      shrub(
        F,
        ctx,
        i % 2 ? 0.8 : -0.8,
        WH - 0.14,
        s * (3.4 + (i >> 1) * 1.1),
        0.26,
        0.24,
        10,
        i % 3 ? [0.85, 0.3, 0.01] : [0.8, 0.45, 0.02],
      );
  }
  // the saffron flag, where the map has it
  F.at(0, 0, -8.05, -0.9).flag(0, 0, 0, 10.6, 1.55);
  // floodlights in the garden, turned up at him
  for (const [u, w] of [
    [-1.2, 5.6],
    [1.2, 5.6],
    [-1.2, -5.6],
    [1.2, -5.6],
  ]) {
    const f = F.at(u, WH, w, w > 0 ? PI + u * 0.15 : -u * 0.15);
    f.sb(-0.2, 0.2, 0.12, 0.4, -0.12, 0.08, BLACK, 0.05, '');
    f.q([-0.17, 0.14, 0.1], [0.17, 0.14, 0.1], [0.17, 0.4, 0.02], [-0.17, 0.4, 0.02], lit(13, 9.5, 5.6));
    pipe(
      f,
      [
        [0, -0.15, 0],
        [0, 0.14, 0],
      ],
      0.03,
      BLACK,
      4,
    );
  }
  for (const s of [-1, 1]) glowAt(F, ctx, s * 3.6, TP + 0.5, 1.1, [46, 34, 22], 12);
  glowAt(F, ctx, 0, TP + 0.4, 5.4, [56, 39, 23], 12);
  glowAt(F, ctx, 0, TP + 3.6, -5, [40, 28, 16], 12);
}
