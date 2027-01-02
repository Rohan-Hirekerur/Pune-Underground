// --- street shopping: the women's stalls on FC Road and in Hongkong Lane. v: 0 kurtis, 1 dupattas, 2 earrings and bangles, 3 bags, 4 footwear, 5 phone covers and sunglasses
const SILK = [
    [0.62, 0.02, 0.09],
    [0.75, 0.2, 0.01],
    [0.02, 0.2, 0.3],
    [0.65, 0.42, 0.02],
    [0.28, 0.02, 0.3],
    [0.02, 0.26, 0.11],
    [0.72, 0.62, 0.5],
    [0.7, 0.08, 0.28],
    [0.05, 0.08, 0.38],
    [0.02, 0.35, 0.36],
    [0.4, 0.05, 0.03],
    [0.5, 0.5, 0.52],
  ],
  TARP = [
    [0.02, 0.1, 0.42],
    [0.7, 0.18, 0.01],
    [0.03, 0.22, 0.12],
    [0.6, 0.45, 0.03],
    [0.35, 0.02, 0.05],
  ],
  GILT = [0.8, 0.52, 0.12];
function theka(g, l, ctx) {
  const F = frame(g, l, ctx),
    r = ctx.rnd,
    W = 1.12,
    v = l.v ?? 0,
    pick = (A) => A[Math.floor(r() * A.length)],
    S = ctx.fine ? new Fr(ctx.fine, ...F.o, F.h, r) : F; // S: small things, drawn only near the car
  // bamboo, a sagging sheet of plastic, and bare bulbs on a wire
  const top = pick(TARP),
    hi = 2.42,
    lo = 2.12;
  for (const s of [-1, 1])
    for (const [w, h] of [
      [0.55, hi],
      [-0.5, lo],
    ])
      F.tube(
        [
          [s * W, -0.2, w, 0.024],
          [s * (W + 0.02), h, w, 0.02],
        ],
        4,
        [0.3, 0.2, 0.09],
      );
  // The sheet is tied to the four poles: between them and towards its middle it hangs down, and its front edge ends in scallops
  const edge = [-1.3, -1.06, -0.55, 0, 0.55, 1.06, 1.3],
    hang = (u) => 0.09 * Math.cos((u / 1.12) * (PI / 2)) + (Math.abs(u) > 1.12 ? 0.05 : 0);
  F.sheet(
    [
      [0.85, hi - 0.02, 1],
      [0.05, (hi + lo) / 2 - 0.02, 1.9],
      [-0.72, lo, 1],
    ].map(([w, v, k]) => edge.map((u) => [u, v - hang(u) * k, w])),
    (j) => mul(top, 0.95 - j * 0.12),
  );
  {
    const n = 6,
      at = (i) => lerp(-1.3, 1.3, i / n),
      y = (u) => hi - 0.02 - hang(u);
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i), at(i + 1)],
        d = (b - a) * 0.22,
        t = mul(top, i % 2 ? 1.3 : 1.05);
      F.q([a, y(a) - 0.14, 0.87], [b, y(b) - 0.14, 0.87], [b, y(b), 0.85], [a, y(a), 0.85], t, top);
      F.q([a + d, y(a) - 0.2, 0.875], [b - d, y(b) - 0.2, 0.875], [b, y(b) - 0.14, 0.87], [a, y(a) - 0.14, 0.87], t);
    }
  }
  F.tube(
    [
      [-W, hi - 0.16, 0.5, 0.006],
      [0, hi - 0.24, 0.5, 0.006],
      [W, hi - 0.16, 0.5, 0.006],
    ],
    3,
    BLACK,
  );
  const cool = v === 5 || (v === 2 && r() < 0.5);
  for (const u of [-0.62, 0.62]) {
    const v = hi - 0.27;
    F.lathe(u, 0.5, [[0, v - 0.06], [0.042, v - 0.035], [0.05, v], [0.02, v + 0.055]], 6, cool ? lit(7, 8.2, 9) : lit(12, 7.2, 2.6)); // prettier-ignore
  }
  const d = l.d ?? 0.7;
  if (d)
    glowAt(
      F,
      ctx,
      0,
      hi - 0.3,
      0.75,
      (cool ? [24, 29, 33] : [40, 25, 12]).map((q) => q * d),
      7,
    );
  postAt(F, ctx, 0, 0, 1);
  const table = (h, cloth, w0 = -0.42, w1 = 0.42) => {
    // a cloth over it that falls to the ground in folds, open at the back
    const a = W - 0.05,
      line = [[-a, w0], [-a, (w0 + w1) / 2], ...range(8, (i) => [lerp(-a, a, i / 7), w1]), [a, (w0 + w1) / 2], [a, w0]], // prettier-ignore
      out = ([u, w], i) => (i % 2 ? 0.045 : 0.005) * (w === w1 ? 1.1 : 0.8),
      row = (y, k) => line.map((p, i) => [p[0] + (Math.abs(p[0]) === a ? Math.sign(p[0]) * out(p, i) * k : 0), y, p[1] + (p[1] === w1 ? out(p, i) * k : 0)]); // prettier-ignore
    F.sheet([row(0, 1), row(h, 0)], (j, i) => mul(cloth, j ? 0.95 : i % 2 ? 0.7 : 0.4));
    F.q([-a, h, w1], [a, h, w1], [a, h, w0], [-a, h, w0], cloth);
  };
  if (v === 0) {
    // kurtis: a front row laid flat to the street, more on hangers behind, folded ones on the table
    // they hang from the shoulders: the front comes forward, and the hem falls in folds
    const kurti = (u, y, w, c, trim, len) => {
      const row = (v, k, d) => [-1, -0.5, 0, 0.5, 1].map((q, i) => [u + q * k, y + v, w + d * (1 - q * q) + (v < -0.5 && i % 2 ? -0.03 : 0)]); // prettier-ignore
      F.sheet([row(-len, 0.27, 0.075), row(-0.45, 0.2, 0.07), row(-0.17, 0.225, 0.075)], (j) => mul(c, j ? 1 : 0.7));
      for (const s of [-1, 1]) {
        const [a, b] = [[u + s * 0.23, y - 0.2, w], [u + s * 0.13, y, w]], // prettier-ignore
          arm = [[u + s * 0.34, y - 0.42, w - 0.01], [u + s * 0.43, y - 0.36, w - 0.01], [u + s * 0.31, y - 0.06, w]], // prettier-ignore
          neck = [u, y - 0.17, w + 0.075],
          front = (...p) => F.q(...(s > 0 ? p : p.reverse()), c);
        front(arm[0], arm[1], arm[2], a);
        front(a, arm[2], b, neck);
      }
      S.sheet([row(-len, 0.272, 0.081), row(-len + 0.07, 0.26, 0.081)], trim);
      S.f(u - 0.035, u + 0.035, y - 0.52, y - 0.17, w + 0.082, trim);
    };
    F.tube(
      [
        [-W, 2.05, 0.46, 0.014],
        [W, 2.05, 0.46, 0.014],
      ],
      4,
      STEEL,
    );
    for (let i = 0; i < 3; i++) {
      const c = pick(SILK);
      kurti(-0.76 + i * 0.76, 2.03, 0.46, c, r() < 0.6 ? GILT : pick(SILK), 0.98 + r() * 0.18);
    }
    F.tube(
      [
        [-W, 1.86, -0.42, 0.014],
        [W, 1.86, -0.42, 0.014],
      ],
      4,
      STEEL,
    );
    for (let i = 0; i < 15; i++) {
      const u = -1 + i * 0.143,
        c = pick(SILK);
      // seen from the side, narrow at the hanger
      const row = (v, k) => [[u - k, v, -0.6], [u - k, v, -0.24], [u, v, -0.2], [u + k, v, -0.24], [u + k, v, -0.6]]; // prettier-ignore
      F.sheet([row(0.8 + r() * 0.15, 0.055), row(1.8, 0.022)], (j) => mul(c, j ? 1 : 0.7));
    }
    table(0.62, pick(SILK), -0.1, 0.42);
    for (let i = 0; i < 7; i++) {
      let y = 0.62;
      for (let k = 0, n = 2 + Math.floor(r() * 3); k < n; k++, y += 0.055)
        S.sheet(
          [[y, 0.34], [y + 0.012, 0.365], [y + 0.04, 0.365], [y + 0.054, 0.34], [y + 0.054, 0.02]].map(([v, w]) => [-0.98, -0.74].map((u) => [u + i * 0.29, v, w])), // prettier-ignore
          pick(SILK),
        );
    }
  } else if (v === 1) {
    // dupattas: a curtain of them, dyed darker towards the end, with a gold border
    for (const [w, y] of [
      [0.46, 2.06],
      [-0.44, 1.92],
    ]) {
      F.tube(
        [
          [-W, y, w, 0.014],
          [W, y, w, 0.014],
        ],
        4,
        STEEL,
      );
      for (let i = 0; i < 13; i++) {
        const u = -1.06 + i * 0.165,
          c = pick(SILK),
          e = 0.55 + r() * 0.35,
          z = w + (i % 2) * 0.03;
        // folded once along its middle, which stands out or lies back
        const bow = i % 2 ? 0.05 : -0.035,
          row = (v, k) => [[u, v, z], [u + 0.075, v - k * 0.03, z + bow * k], [u + 0.15, v, z]]; // prettier-ignore
        F.sheet([row(e, 1.3), row(y, 0.4)], (j, m) => mul(c, (j ? 1.25 : 0.55) * (m === 1 ? 1.1 : 0.85)));
        F.sheet([row(e - 0.07, 1.3), row(e, 1.3)], GILT);
      }
    }
    table(0.5, pick(SILK), -0.3, 0.3);
  } else if (v === 2) {
    // earrings on black velvet, bangles by the dozen
    table(0.74, [0.36, 0.015, 0.05]);
    for (let i = 0; i < 3; i++) {
      const b = F.at(-0.72 + i * 0.72, 0.76, 0.02),
        s = S.at(-0.72 + i * 0.72, 0.76, 0.02);
      b.q([-0.32, 0, 0.18], [0.32, 0, 0.18], [0.32, 1.02, -0.2], [-0.32, 1.02, -0.2], [0.012, 0.01, 0.016]);
      b.q([0.32, 0, 0.16], [-0.32, 0, 0.16], [-0.32, 1.02, -0.22], [0.32, 1.02, -0.22], [0.1, 0.07, 0.04]);
      for (let a = 0; a < 6; a++)
        for (let c = 0; c < 6; c++) {
          const u = -0.265 + a * 0.106,
            y = 0.09 + c * 0.16,
            w = 0.192 - (y / 1.02) * 0.38,
            z = 0.014 + r() * 0.012,
            t =
              r() < 0.5
                ? lit(2.4, 1.5, 0.45)
                : r() < 0.5
                  ? lit(1.7, 1.8, 2)
                  : pick([lit(1.8, 0.15, 0.3), lit(0.1, 1.2, 0.9), lit(0.3, 0.5, 2.2)]);
          s.q([u - z, y, w], [u, y - z * 1.9, w + 0.004], [u + z, y, w], [u, y + z * 1.5, w], t);
        }
    }
    for (let i = 0; i < 8; i++) {
      const c = pick(SILK);
      S.lathe(
        -0.92 + i * 0.262,
        0.32,
        range(5, (k) => [0.036, 0.75 + k * 0.039]),
        6,
        range(4, (k) => (k % 2 ? GILT : mul(c, 1.3))),
      );
    }
  } else if (v === 3) {
    // bags: three rows on hooks, totes in front. Soft ones: full below, drawn together at the top
    const bag = (u, w, y, h, q, d, c) => {
      const row = (v, k, f) => [[u - w * k, y + v, q - d], [u - w * k * 0.72, y + v, q + d * f], [u + w * k * 0.72, y + v, q + d * f], [u + w * k, y + v, q - d]]; // prettier-ignore
      F.sheet([row(0, 0.86, 0.6), row(h * 0.35, 1.08, 1), row(h, 0.88, 0.1)], (j) => mul(c, 0.72 + j * 0.16));
    };
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < 6; i++) {
        const u = -0.92 + i * 0.368,
          y = 1.42 - k * 0.52,
          c = pick(SILK),
          w = 0.13 + r() * 0.03,
          q = 0.42 - k * 0.05;
        bag(u, w, y - 0.17, 0.29, q, 0.07, c);
        // its strap, over the hook
        const strap = (k) => range(6, (m) => [u - Math.cos((m / 5) * PI) * (w * 0.62 + k), y + 0.1 + Math.sin((m / 5) * PI) * (0.22 + k), q]); // prettier-ignore
        S.sheet([strap(0), strap(0.022)], mul(c, 0.5));
        S.f(u - 0.04, u + 0.04, y - 0.01, y + 0.03, q + 0.078, GILT);
      }
    F.bx(-W, W, 0.66, 1.92, -0.5, -0.46, [0.05, 0.05, 0.06], 'b');
    table(0.55, [0.08, 0.08, 0.1], -0.3, 0.42);
    for (let i = 0; i < 5; i++) {
      const u = -0.84 + i * 0.42,
        c = pick(SILK);
      bag(u, 0.16, 0.55, 0.28 + r() * 0.06, 0.18, 0.11, c);
    }
  } else if (v === 4) {
    // footwear on a sloping board, a lone pair hung up as the sign
    F.q([-W, 0.35, 0.62], [W, 0.35, 0.62], [W, 1.12, -0.42], [-W, 1.12, -0.42], [0.2, 0.13, 0.07]);
    F.q([W, 0.33, 0.62], [-W, 0.33, 0.62], [-W, 1.1, -0.44], [W, 1.1, -0.44], [0.1, 0.07, 0.04]);
    F.f(-W, W, 0, 0.35, 0.62, [0.25, 0.03, 0.05]);
    for (let a = 0; a < 5; a++)
      for (let c = 0; c < 7; c++) {
        const k = a / 5 + 0.09,
          y = 0.36 + k * 0.77,
          w = 0.6 - k * 1.04,
          u = -0.96 + c * 0.32,
          t = r() < 0.45 ? [0.42, 0.19, 0.06] : pick(SILK);
        // a chappal: a sole that is round at both ends, and a strap across
        for (const s of [-0.058, 0.058]) {
          const o = (a, b, v = 0.012) => [u + s + a, y + v + (0.2 * b * 0.77) / 1.04, w - 0.2 * b],
            x = Math.sign(s) * 0.008;
          S.q(o(-0.022, 0), o(0.022, 0), o(0.04 + x, 0.28), o(-0.04 + x, 0.28), mul(t, 0.55));
          S.q(o(-0.04 + x, 0.28), o(0.04 + x, 0.28), o(0.03, 1), o(-0.03, 1), mul(t, 0.55), mul(t, 0.4));
          S.q(o(-0.044, 0.5), o(-0.044, 0.22), o(0, 0.22, 0.06), o(0, 0.5, 0.07), t);
          S.q(o(0, 0.5, 0.07), o(0, 0.22, 0.06), o(0.044, 0.22), o(0.044, 0.5), t);
        }
      }
  } else {
    // phone covers and sunglasses on a lit white panel
    table(0.7, [0.1, 0.1, 0.12]);
    F.bx(-W + 0.06, W - 0.06, 0.78, 1.98, -0.12, -0.06, lit(1.25, 1.35, 1.45), 'b');
    for (let a = 0; a < 4; a++)
      for (let c = 0; c < 11; c++) {
        const u = -0.95 + c * 0.19,
          y = 0.86 + a * 0.28,
          t = pick(SILK);
        S.f(u - 0.052, u + 0.052, y, y + 0.21, -0.05, t, mul(t, 1.5));
        S.f(u - 0.04, u - 0.012, y + 0.155, y + 0.19, -0.044, BLACK);
      }
    for (let c = 0; c < 9; c++)
      for (const s of [-0.045, 0.045])
        S.lathe(
          -0.92 + c * 0.23 + s,
          0.2,
          [
            [0.038, 0.71],
            [0.036, 0.725],
            [0, 0.73],
          ],
          6,
          [0.02, 0.02, 0.03],
        );
  }
  // the price, on a card
  const [key, wide] = [
      ['th4', 0.86],
      ['th1', 0.6],
      ['th3', 0.72],
      ['th5', 0.8],
      ['th5', 0.8],
      ['th2', 0.5],
    ][r() < 0.6 ? v : Math.floor(r() * 6)],
    C = F.at((r() - 0.5) * 0.7, hi - 0.03, 0.89);
  C.bx(-wide / 2, wide / 2, -0.15, 0.17, 0, 0.012, r() < 0.5 ? [0.85, 0.62, 0.03] : [0.8, 0.78, 0.72], 'b');
  new Fr(S.g, ...C.o, C.h, r).txt(key, 0, -0.07, 0.018, 0.22, [0.5, 0.01, 0.01], { fit: wide - 0.1 });
}
const G_INOX = [0.62, 0.64, 0.67],
  G_COPPER = [0.4, 0.165, 0.085],
  G_BRASS = [0.5, 0.35, 0.11],
  PVC = [0.55, 0.57, 0.6],
  CARTON = [0.36, 0.22, 0.11],
  CANE = [0.34, 0.2, 0.08];
// what the lane shops put on the pavement. v: 0 steel vessels, 1 copper, 2 pipes, wire and buckets, 3 cartons and speakers, 4 flowers and spices
function goods(g, l, ctx) {
  const F = frame(g, l, ctx),
    r = ctx.rnd,
    v = l.v ?? 0,
    S = ctx.fine ? new Fr(ctx.fine, ...F.o, F.h, r) : F; // S: small things, drawn only near the car
  postAt(F, ctx, 0, 0, 0.35);
  const pot = (f, u, y, w, s, t) =>
      // round belly, narrow neck, turned rim
      f.lathe(
        u,
        w,
        [
          [0, y],
          [0.09, y],
          [0.16, y + 0.07],
          [0.175, y + 0.14],
          [0.14, y + 0.21],
          [0.095, y + 0.245],
          [0.1, y + 0.265],
          [0.13, y + 0.285],
          [0.115, y + 0.285],
          [0.08, y + 0.25],
          [0, y + 0.2],
        ].map(([a, b]) => [a * s, y + (b - y) * s]),
        12,
        t,
      ),
    bowl = (f, u, y, w, s, t) =>
      // wide and open, a patela
      f.lathe(
        u,
        w,
        [
          [0, y],
          [0.15, y],
          [0.18, y + 0.03],
          [0.185, y + 0.15],
          [0.215, y + 0.165],
          [0.205, y + 0.17],
          [0.175, y + 0.15],
          [0.16, y + 0.04],
          [0, y + 0.03],
        ].map(([a, b]) => [a * s, y + (b - y) * s]),
        12,
        t,
      );
  if (v === 0) {
    F.sb(-0.75, 0.75, 0, 0.22, -0.32, 0.1, WOOD, 0.015);
    for (const [u, count] of [
      [-0.5, 5],
      [0, 6],
      [0.5, 4],
    ])
      for (let j = 0; j < count; j++)
        bowl(F, u, 0.22 + j * 0.085, -0.1, 1.05 - j * 0.07, j % 2 ? mul(G_INOX, 0.85) : G_INOX);
    for (const [i, u] of [-0.6, -0.25, 0.25, 0.6].entries())
      pot(S, u, 0, 0.22, 0.55, i % 2 ? mul(G_INOX, 0.85) : G_INOX);
  } else if (v === 1) {
    pot(F, -0.5, 0, -0.05, 1.5, G_COPPER);
    pot(F, 0, 0, -0.03, 1.7, G_BRASS);
    pot(F, 0.5, 0, -0.05, 1.4, G_COPPER);
    pot(F, -0.5, 0.43, -0.05, 0.95, G_BRASS);
    pot(F, 0.5, 0.4, -0.05, 0.95, G_BRASS);
    for (const u of [-0.28, 0.27, 0.66]) bowl(S, u, 0, 0.2, 0.6, mul(G_COPPER, 1.15));
  } else if (v === 2) {
    for (let i = 0; i < 7; i++)
      F.tube(
        [
          [-0.7 + i * 0.075, 0, -0.02, 0.028],
          [-0.68 + i * 0.075, 1.15 + (i % 3) * 0.07, -0.3, 0.028],
        ],
        8,
        i % 3 === 2 ? [0.05, 0.12, 0.3] : PVC,
      );
    for (const [y, colour] of [
      [0.04, [0.5, 0.3, 0.02]],
      [0.1, [0.02, 0.16, 0.08]],
    ])
      F.tube(
        range(17, (k) => {
          const a = (k / 16) * 2 * PI;
          return [0.12 + 0.2 * Math.cos(a), y, 0.05 + 0.2 * Math.sin(a), 0.03];
        }),
        6,
        colour,
      );
    for (const [y, colour] of [
      [0, [0.5, 0.03, 0.03]],
      [0.09, [0.02, 0.12, 0.42]],
      [0.18, [0.5, 0.3, 0.02]],
    ])
      F.lathe(
        0.55,
        0,
        [
          [0, y],
          [0.1, y],
          [0.15, y + 0.26],
          [0.165, y + 0.27],
          [0.14, y + 0.26],
          [0.095, y + 0.03],
          [0, y + 0.03],
        ],
        12,
        colour,
      );
    S.sb(0.28, 0.44, 0, 0.09, 0.17, 0.3, CARTON, 0.015);
  } else if (v === 3) {
    for (const [i, [u0, u1, h0, h1, w0, w1]] of [
      [-0.75, -0.2, 0, 0.42, -0.32, 0.12],
      [-0.68, -0.27, 0.42, 0.74, -0.3, 0.08],
      [-0.15, 0.28, 0, 0.3, -0.32, 0.1],
      [-0.1, 0.22, 0.3, 0.56, -0.3, 0.05],
    ].entries()) {
      F.sb(u0, u1, h0, h1, w0, w1, i % 2 ? mul(CARTON, 1.25) : CARTON, 0.015);
      const middle = (u0 + u1) / 2;
      S.f(middle - 0.025, middle + 0.025, h0, h1, w1 + 0.004, [0.5, 0.42, 0.28]);
    }
    F.sb(0.38, 0.74, 0, 0.85, -0.3, 0.05, BLACK, 0.015);
    for (const [h, radius] of [
      [0.25, 0.13],
      [0.6, 0.1],
    ])
      for (const [rad, tubeR, colour] of [
        [radius, 0.014, STEEL],
        [radius * 0.4, 0.02, mul(STEEL, 0.6)],
      ])
        S.tube(
          range(13, (k) => {
            const a = (k / 12) * 2 * PI;
            return [0.56 + rad * Math.cos(a), h + rad * Math.sin(a), 0.06, tubeR];
          }),
          5,
          colour,
        );
  } else {
    const MARIGOLD = [0.9, 0.35, 0.01],
      CHILLI = [0.6, 0.02, 0.02],
      TURMERIC = [0.8, 0.5, 0.02],
      JASMINE = [0.72, 0.7, 0.6];
    for (const [i, u] of [-0.57, -0.19, 0.19, 0.57].entries()) {
      const heap = [MARIGOLD, CHILLI, TURMERIC, JASMINE][i];
      F.lathe(
        u,
        0,
        [
          [0, 0],
          [0.13, 0],
          [0.18, 0.24],
          [0.195, 0.26],
          [0.17, 0.25],
          [0.17, 0.25],
          [0.1, 0.33],
          [0, 0.37],
        ],
        12,
        [CANE, mul(CANE, 0.7), CANE, mul(CANE, 0.7), CANE, heap, heap],
      );
    }
    S.tube(
      [
        [-0.72, 1.14, -0.28, 0.012],
        [0.72, 1.14, -0.28, 0.012],
      ],
      5,
      WOOD,
    );
    for (let i = 0; i < 6; i++) {
      const u = -0.6 + i * 0.24;
      S.tube(
        [
          [u, 1.13, -0.27, 0.022],
          [u, 0.95, -0.25, 0.03],
          [u, 0.68, -0.25, 0.02],
        ],
        6,
        i % 2 ? JASMINE : MARIGOLD,
      );
    }
    for (const u of [-0.72, 0.72])
      F.tube(
        [
          [u, 0, -0.28, 0.018],
          [u, 1.16, -0.28, 0.018],
        ],
        5,
        WOOD,
      );
  }
}
function hklane(g, l, ctx) {
  // the way in: a lit board over the lane, and strings of bulbs along it
  const F = frame(g, l, ctx),
    H = 3.5,
    W = 2.5;
  for (const s of [-1, 1]) {
    F.tube(
      [
        [s * W, -0.3, 0, 0.06],
        [s * W, H + 1, 0, 0.05],
      ],
      10,
      STEEL,
    );
    F.lathe(s * W, 0, [[0.14, -0.3], [0.14, 0.1], [0.06, 0.2]], 10, CONC); // prettier-ignore
    postAt(F, ctx, s * W, 0, 0.2);
  }
  for (const [w, t] of [
    [0.1, 0],
    [-0.1, PI],
  ]) {
    const B = F.at(0, 0, w, t);
    B.bx(-W - 0.1, W + 0.1, H, H + 1.05, -0.05, 0, [0.2, 0.004, 0.02], 'bk');
    B.bx(-W - 0.1, W + 0.1, H + 1.0, H + 1.06, 0, 0.03, lit(3.2, 1.9, 0.45), 'k');
    B.bx(-W - 0.1, W + 0.1, H - 0.02, H + 0.04, 0, 0.03, lit(3.2, 1.9, 0.45), 'k');
    B.txt('hkl', 0, H + 0.42, 0.02, 0.56, lit(1.9, 1.6, 0.9), { fit: 4.6 });
    B.txt('hklE', 0, H + 0.13, 0.02, 0.24, lit(1.5, 1.35, 1.05), { fit: 4 });
  }
  glowAt(F, ctx, 0, H - 1, 1.8, [22, 12, 6], 8);
  const n = Math.floor((l.len ?? 0) / 1.1),
    dy = l.drop ?? 0;
  for (let i = 0; i <= n; i++) {
    const k = i / Math.max(1, n),
      s = i % 2 ? 1 : -1,
      w = -k * l.len,
      c = [lit(11, 6.4, 2.2), lit(10, 1.3, 0.8), lit(1.2, 7, 2.2), lit(1.6, 3.4, 10)][i % 4];
    F.ball(
      s * 1.9 * (0.5 + 0.5 * Math.abs(Math.cos(i * 0.4))),
      3.35 + dy * k - Math.abs(Math.sin(i * 0.52)) * 0.3,
      w,
      0.05,
      c,
      5,
      1.2,
      3,
    );
  }
}
function garware(g, l, ctx) {
  // Garware Bridge at Deccan: the parapet on its open side, and the municipal plaque
  const p = range(l.p.length / 2, (i) => [l.p[i * 2], l.p[i * 2 + 1]]),
    ST = [0.3, 0.27, 0.23];
  let run = 0;
  const Q = stone(frame(g, l, ctx), ctx).g;
  for (let i = 0; i + 1 < p.length; i++) {
    const [a, b] = [p[i], p[i + 1]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L],
      n = Math.max(1, Math.round(L / 2.4));
    ctx.collide.segment(a[0], a[1], b[0], b[1], 'wall');
    for (let k = 0; k < n; k++, run++) {
      const x = a[0] + (b[0] - a[0]) * ((k + 0.5) / n),
        z = a[1] + (b[1] - a[1]) * ((k + 0.5) / n),
        y = ctx.y(x, z) + 0.15,
        h = L / n / 2;
      Q.box([x, y - 0.6, z], [h + 0.02, 0.98, 0.14], t, { tone: ST }, 'b');
      Q.box([x, y + 0.42, z], [h + 0.02, 0.055, 0.2], t, { tone: mul(ST, 1.6) }, '', 0.03);
      Q.box([x - t[0] * h, y + 0.1, z - t[1] * h], [0.17, 0.62, 0.21], t, { tone: mul(ST, 1.25) }, 'b', 0.04);
      for (const v of [0.66, 0.86]) g.box([x, y + v, z], [h, 0.022, 0.022], t, { tone: STEEL });
      for (const u of [-0.5, 0, 0.5])
        g.box([x + t[0] * h * 2 * u, y + 0.68, z + t[1] * h * 2 * u], [0.022, 0.22, 0.022], t, { tone: STEEL });
    }
  }
  const F = frame(g, l, ctx),
    G = lit(0.95, 0.6, 0.18);
  plinth(F, ctx, 'basalt', -1.72, 1.72, -0.5, 0.75, -0.29, 0.29, ST, 0.03);
  slab(F, ctx, 'slabs', -1.6, 1.6, 0.75, 2.2, -0.2, 0.2, mul(ST, 1.2), 0.03);
  slab(F, ctx, 'slabs', -1.75, 1.75, 2.2, 2.34, -0.3, 0.3, mul(ST, 1.6), 0.04, '');
  for (const [w, t] of [
    [0.2, 0],
    [-0.2, PI],
  ]) {
    const B = F.at(0, 0, w, t);
    B.bx(-1.48, 1.48, 0.86, 2.1, 0, 0.03, [0.016, 0.017, 0.02], 'k');
    B.txt('pmc', 0, 1.79, 0.036, 0.19, G, { fit: 1.7 });
    B.txt('garware', 0, 1.38, 0.036, 0.38, lit(1.3, 0.82, 0.24), { fit: 2.75 });
    B.txt('g82', 0, 1.04, 0.036, 0.18, G, { fit: 1.6 });
  }
  postAt(F, ctx, -1, 0, 0.6);
  postAt(F, ctx, 1, 0, 0.6);
  glowAt(
    F,
    ctx,
    0,
    2.6,
    1.2,
    LAMP.map((c) => c * 0.06),
    6,
  );
}
function naav(g, l, ctx) {
  // the name board of a public place, real name, Marathi first. c: 0 municipal blue, 1 maroon, 2 police, 3 garden green, 4 post office red
  const F = frame(g, l, ctx),
    W = l.w ?? 2.3,
    bg = [
      [0.01, 0.07, 0.3],
      [0.26, 0.012, 0.03],
      [0.02, 0.03, 0.16],
      [0.01, 0.12, 0.045],
      [0.5, 0.012, 0.01],
    ][l.c ?? 0],
    T = l.c === 4 ? lit(1.5, 1.1, 0.2) : lit(1.25, 1.2, 1.1),
    y = 2.15;
  for (const s of [-1, 1]) {
    F.tube(
      [
        [s * (W - 0.35), -0.3, -0.06, 0.055],
        [s * (W - 0.35), y + 1.2, -0.06, 0.05],
      ],
      6,
      STEEL,
    );
    postAt(F, ctx, s * (W - 0.35), 0, 0.15);
  }
  for (const [w, t] of [
    [0, 0],
    [-0.12, PI],
  ]) {
    const B = F.at(0, 0, w, t);
    B.bx(-W, W, y, y + 1.18, -0.05, 0, bg, 'k');
    for (const [a, b] of [
      [y + 0.05, y + 0.08],
      [y + 1.1, y + 1.13],
    ])
      B.f(-W + 0.06, W - 0.06, a, b, 0.006, T);
    B.txt(l.t, 0, y + 0.55, 0.012, 0.52, T, { fit: W * 2 - 0.35 });
    B.txt(l.t + 'E', 0, y + 0.2, 0.012, 0.23, T, { fit: W * 2 - 0.4 });
  }
  for (const u of [-W * 0.5, W * 0.5]) {
    F.tube(
      [
        [u, y + 1.2, -0.05, 0.018],
        [u, y + 1.42, 0.4, 0.018],
      ],
      4,
      STEEL,
    );
    F.bx(u - 0.16, u + 0.16, y + 1.38, y + 1.42, 0.32, 0.46, lit(4, 3.7, 3), 't');
  }
  glowAt(F, ctx, 0, y + 0.9, 1.1, [20, 18, 15], 7);
}
