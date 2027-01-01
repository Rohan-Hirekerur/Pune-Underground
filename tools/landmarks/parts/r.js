// ===== Pune Municipal Corporation: the building with the patterned towers and the red name on its roof, and the dome of its general body hall behind it =====
// OSM relation 15541740, outer way 68573828. Measured from a photo from the street (data of its camera fitted to 60 points) and the outline of the map.
// The front is the same on both sides of its middle, u = -2.7; only the roof of the hall behind is not. There is no free photo of the sides and the back: plain walls with windows.
// The place of the landmark is the middle of the dome, which keeps trees off the building all round. Here w = 0 is the front and u = 0 the middle of its line in the map
function pmc(g, l, ctx) {
  const D = frame(g, l, ctx),
    F = D.at(-1.3, ground(D, ctx, -1.3, 47) - 0.15, 35.75),
    S = stone(F, ctx, 'painted'), // blocks of grey-brown stone in their own colour: no wall of the game has it
    fine = near(F, ctx),
    gr = (u, w) => ground(F, ctx, u, w) - 0.15,
    OLIVE = [0.32, 0.27, 0.185],
    COPE = [0.09, 0.075, 0.055],
    PINK = [0.66, 0.4, 0.32],
    PALE = [0.74, 0.52, 0.43], // the towers
    SALMON = [0.56, 0.235, 0.16],
    IVORY = [0.7, 0.6, 0.45],
    MAROON = [0.2, 0.03, 0.026],
    CLAY = [0.34, 0.11, 0.055],
    GLASS = [0.035, 0.042, 0.05],
    RED = lit(2.7, 0.2, 0.1),
    FOOT = -1.8,
    TOP = 25.6,
    LOW = 21.5, // top of the parts at the ends and behind
    DEEP = -18, // how far back the high part reaches
    BACK = -79.5,
    left = (u) => u,
    right = (u) => -5.4 - u,
    sides = [left, right],
    // limits a to b of the left half, or the same on the right
    span = (m, a, b) => [Math.min(m(a), m(b)), Math.max(m(a), m(b))],
    hole = (a, b, s, sp) => ({ u: (a + b) / 2, hw: (b - a) / 2, s, sp, k: 'f' }),
    blocks = (f, a, b, v0, v1, op = [], big = 1) =>
      f.wall(a, b, v0, v1, { op, t: OLIVE, course: 0.46 * big, block: 1.4 * big * big, vary: 0.34, joint: 0.72 });
  // white frame with its panes at the depth w: dark, or with a lit room behind
  const sash = (f, a, b, s, h, w, { n = 2, on = 0.42, grille = 0 } = {}) => {
    const lamp = ctx.rnd() < on,
      k = 0.55 + ctx.rnd() * 0.6,
      tube = ctx.rnd() < 0.3,
      lo = lamp ? (tube ? lit(0.62 * k, 0.56 * k, 0.42 * k) : lit(0.72 * k, 0.4 * k, 0.15 * k)) : GLASS,
      hi = lamp ? (tube ? lit(1.15 * k, 1.05 * k, 0.8 * k) : lit(1.4 * k, 0.84 * k, 0.36 * k)) : mul(GLASS, 1.7),
      m = (b - a) / n;
    f.f(a, b, s, h, w, IVORY);
    for (let i = 0; i < n; i++) {
      const p = a + m * i + 0.05,
        q = a + m * (i + 1) - 0.05;
      f.f(p, q, s + 0.07, h - 0.07, w + 0.02, lo, hi);
      if (lamp && ctx.rnd() < 0.4) f.f(p, lerp(p, q, 0.45), s + 0.07, h - 0.07, w + 0.03, mul(IVORY, 0.5)); // a curtain
    }
    if (grille)
      for (const x of [0.14, 0.3, 0.46]) near(f, ctx).f(a, b, s + x - 0.014, s + x + 0.014, w + 0.16, BLACK); // prettier-ignore
  };
  // a window that sits back in a wall of stone
  const window = (f, st, q, o) => {
    st.reveal(q, 0.28, mul(OLIVE, 0.9));
    sash(f, q.u - q.hw, q.u + q.hw, q.s, q.sp, -0.28, o);
  };
  // dark coping along the top of a wall
  const coping = (f, a, b, v) => f.sb(a, b, v - 0.2, v, -0.4, 0.1, COPE, 0.04, 'kblr');

  // --- the wings: a grid of ivory concrete with pink panels and windows, 11 uprights, in a wall of stone
  const C = [-36.05, -34.95, -32.7, -30.5, -29.5, -27.3, -25.1, -22.9, -21.9, -19.8, -18.4],
    kinds = 'wpwnwwwnww', // a window, a wide panel, a narrow one
    low = [
      [-28.9, -22.7, 3],
      [-21.5, -18.3, 2],
      [-32.1, -30.6, 1],
      [-36.3, -35.2, 1],
    ];
  for (const m of sides) {
    const [a, b] = span(m, -37.2, -16.9),
      op = low.flatMap(([p, q, n]) =>
        range(n, (i) => {
          const [x, y] = span(m, lerp(p, q, i / n) + 0.12, lerp(p, q, (i + 1) / n) - 0.12);
          return [hole(x, y, 9, 10.9), hole(x, y, 4.7, 6.7)];
        }).flat(),
      ),
      [g0, g1] = span(m, C[0], C.at(-1));
    blocks(S, a, b, FOOT, TOP - 0.2, [...op, hole(g0, g1, 12.9, 23.35)]);
    for (const q of op) window(F, S, q, { on: 0.5 });
    for (const [p, q] of low) {
      const [x, y] = span(m, p, q);
      for (const v of [10.98, 6.78]) S.sb(x - 0.15, y + 0.15, v, v + 0.14, -0.05, 0.42, mul(OLIVE, 1.2), 0.03, 'k');
    }
    C.forEach((c, i) => {
      const u = m(c),
        t = i % 10 ? 0.11 : 0.15;
      S.sb(u - t, u + t, 12.75, 23.5, -0.12, 0.52, IVORY, 0.04, 'k');
    });
    for (const [v0, v1, out] of [
      [12.75, 13.05, 0.54],
      [14.6, 14.8, 0.46],
      [16.75, 16.97, 0.46],
      [18.6, 18.8, 0.46],
      [20.82, 21.02, 0.46],
      [22.5, 22.72, 0.46],
      [23.14, 23.5, 0.54],
    ])
      S.sb(g0 + 0.02, g1 - 0.02, v0, v1, -0.12, out, IVORY, 0.03, 'k');
    F.f(g0, g1, 22.7, 23.16, -0.1, DARK);
    for (const [v0, v1] of [
      [18.78, 20.84],
      [14.78, 16.77],
    ])
      S.f(g0, g1, v0, v1, 0, mul(PINK, 0.82), PINK);
    for (let i = 0; i < 10; i++)
      for (const [s, h] of [
        [21, 22.52],
        [16.95, 18.62],
        [13.03, 14.62],
      ]) {
        const [x, y] = span(m, C[i], C[i + 1]);
        if (kinds[i] === 'w') sash(F, x, y, s, h, -0.1, { n: y - x < 1.6 ? 1 : 2, grille: 1 });
        else S.f(x, y, s, h, 0, mul(PINK, 0.82), PINK);
      }
    coping(S, a, b, TOP);
    // the lower parts at both ends, a little further back
    const [e0, e1] = m === left ? [-45, -37.2] : [31.8, 45.5],
      E = F.at(0, 0, -1.2),
      T = stone(E, ctx, 'painted'),
      few = m === left ? [] : [35.5, 39, 42.5].flatMap((u) => [4.7, 9, 13, 17].map((s) => hole(u - 0.9, u + 0.9, s, s + 1.6))); // prettier-ignore
    blocks(T, e0, e1, FOOT, LOW - 0.2, few);
    for (const q of few) window(E, T, q, { on: 0.3 });
    coping(T, e0, e1, LOW);
    // the side of the wing that looks over it
    const out = m === left ? -37.2 : 31.8,
      turn = m === left ? PI / 2 : -PI / 2,
      W = S.at(out, 0, 0, turn),
      on = (w) => (m === left ? w : -w), // along that side: to its right is the front on the left end of the building, and the back on the other
      [s0, s1] = span(on, DEEP, 0),
      [n0, n1] = span(on, -1.2, 0);
    blocks(W, s0, s1, LOW - 0.3, TOP - 0.2);
    blocks(W, n0, n1, FOOT, LOW - 0.3);
    coping(W, s0, s1, TOP);
    // a higher piece of wall on the roof, with a stub at either end
    const R = S.at(0, 0, -5),
      [r0, r1] = span(m, -31, -21);
    R.sb(r0, r1, TOP - 0.3, 26.9, -5, 0, OLIVE, 0.05);
    for (const u of [r0, r1]) R.sb(u - 0.85, u + 0.85, TOP - 0.3, 27.6, -1.6, 0.14, mul(OLIVE, 1.1), 0.05);
  }

  // --- the towers: pale pink with staggered bricks, a flared head with small pointed vents, a flat tiled roof with a spire
  const bricks = (f, a, b, v0, v1) => {
    f.f(a, b, v0, v1, 0, PALE);
    const rows = Math.round((v1 - v0) / 0.5),
      h = (v1 - v0) / rows;
    for (let i = 0; i < rows; i++)
      for (let u = a + (i % 2 ? 0.06 : 0.53) + (i % 4 > 1 ? 0.13 : 0); u < b - 0.2; u += 1.08)
        f.f(u, Math.min(u + 0.52, b - 0.03), v0 + h * (i + 0.24), v0 + h * (i + 0.76), 0.015, mul(SALMON, 0.8 + ctx.rnd() * 0.45)); // prettier-ignore
  };
  const jaali = (u, v) => {
    F.bx(u - 0.5, u + 0.5, v, v + 1, -0.3, -0.22, IVORY, 'kb');
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        const [x, y] = [u - 0.36 + i * 0.18, v + 0.14 + j * 0.18],
          r = (i + j) % 2 ? 0.045 : 0.075;
        F.q([x - r, y, -0.21], [x, y - r, -0.21], [x + r, y, -0.21], [x, y + r, -0.21], DARK);
      }
  };
  for (const m of sides) {
    const [a, b] = span(m, -16.9, -13.2),
      u = m(-15.35),
      H = 2.85,
      B = S.at(u, 0, -0.3 - H); // the middle of the tower
    bricks(S.at(0, 0, -0.3), a, b, FOOT, TOP);
    for (const [x, turn] of [
      [a, -PI / 2],
      [b, PI / 2],
    ])
      S.at(x, 0, -0.15, turn).f(-0.15, 0.15, FOOT, TOP - 0.2, 0, OLIVE);
    for (const v of [21.7, 17.6, 13.5, 9.4]) jaali(m(-16.42), v);
    for (const turn of [0, PI / 2, PI, -PI / 2]) {
      bricks(B.at(0, 0, 0, turn).at(0, 0, H), -H, H, TOP, 27.5);
      const V = F.at(u, 0, -0.3 - H, turn).at(0, 0, H);
      for (const x of [-0.75, 0, 0.75]) {
        const q = { u: x, s: 28.35, sp: 28.75, hw: 0.17, k: 'p' };
        V.band(q, 0.08, 0.1, 0.25, mul(IVORY, 0.8), undefined, 2, 0.4);
        V.pane(q, 0.19, DARK, DARK, 2);
      }
    }
    // prettier-ignore
    B.loft([[27.5, H, H, 0.04], [27.5, H + 0.07, H + 0.07, 0.06], [28.2, H + 0.08, H + 0.08, 0.06], [29.6, H + 0.26, H + 0.26, 0.08]], IVORY, 2);
    const E = 3.72;
    B.sb(-E, E, 29.58, 29.78, -E, E, IVORY, 0.04, '');
    for (const turn of [0, PI / 2, PI, -PI / 2]) {
      const e = E + 0.08;
      F.at(u, 0, -0.3 - H, turn).tiles(
        [-e, 29.72, e],
        [e, 29.72, e],
        [0.12, 31.1, 0.12],
        [-0.12, 31.1, 0.12],
        7,
        CLAY,
        0.6,
      );
    }
    // prettier-ignore
    F.lathe(u, -0.3 - H, [[0.26, 31], [0.3, 31.2], [0.12, 31.35], [0.17, 31.55], [0.19, 31.7], [0.06, 31.95], [0.03, 32.7], [0, 32.75]], 8, IVORY);
  }

  // --- the middle: two bays of windows, the wall of glass between them, and the way in below
  const rows = [
      [4.5, 6.1],
      [8.65, 10.3],
      [12.8, 14.4],
      [16.8, 18.45],
      [21, 22.5],
    ],
    G0 = -6.5,
    G1 = 1.1,
    bay = sides.flatMap((m) =>
      [
        [-12.6, -11.4, IVORY],
        [-10.75, -8.55, PINK],
        [-8.2, -7, IVORY],
      ].map(([p, q, t]) => ({ ...hole(...span(m, p, q), 2.4, 23.3), t })),
    );
  blocks(S, -13.2, 7.8, FOOT, TOP - 0.2, [...bay, hole(G0, G1, FOOT + 0.01, 25.3)]);
  for (const q of bay) {
    const [a, b] = [q.u - q.hw, q.u + q.hw];
    S.reveal(q, 0.3, mul(OLIVE, 1.05));
    for (const [s, h] of rows) {
      sash(F, a, b, s, h, -0.3, { n: b - a < 1.6 ? 1 : 2, on: 0.5 });
      S.bx(a, b, s - 0.1, s, -0.32, -0.1, IVORY, 'klr');
    }
    for (const [v0, v1] of [[2.4, 4.4], ...range(4, (i) => [rows[i][1], rows[i + 1][0] - 0.1]), [22.5, 23.3]]) {
      S.f(a, b, v0, v1, -0.2, mul(q.t, 0.85), q.t);
      if (v0 > 2.4) F.q([a, v0, -0.31], [b, v0, -0.31], [b, v0, -0.2], [a, v0, -0.2], mul(q.t, 0.5)); // seen from below, over the window
    }
  }
  coping(S, -13.2, 7.8, TOP);
  for (const m of sides) {
    const [a, b] = span(m, -12.75, -6.85),
      u = m(-9.65);
    S.sb(a, b, 23.3, 23.58, 0.005, 0.45, IVORY, 0.04, 'k');
    // the box of a balcony, wider at the top, on two brackets
    // prettier-ignore
    S.loft([[19.4, 1.08, 0.7, 0.05, u], [20.85, 1.42, 1.22, 0.05, u]], [mul(MAROON, 0.8), MAROON], 2, 'b');
    S.loft([[20.85, 1.5, 1.3, 0.06, u], [21.08, 1.52, 1.32, 0.06, u]], mul(MAROON, 1.25), 2, 'tb'); // prettier-ignore
    for (const x of [-0.5, 0.5])
      S.loft([[18.55, 0.12, 0.14, 0.03, u + x], [18.95, 0.13, 0.3, 0.03, u + x], [19.42, 0.14, 0.66, 0.03, u + x]], mul(MAROON, 0.75), 2, 'b'); // prettier-ignore
  }
  // the wall of glass: a stairwell behind dark panes, brighter on some floors
  const wide = (G1 - G0) / 6,
    panes = [8.95, 11.35, 13.3, 15.3, 17.3, 19.3, 21.25, 23.2];
  for (const [x, turn] of [
    [G0, -PI / 2],
    [G1, PI / 2],
  ])
    S.at(x, 0, -0.1, turn).f(-0.1, 0.1, FOOT, 25.3, 0, mul(OLIVE, 0.9));
  S.f(G0, G1, 23.2, 25.32, -0.05, mul(PINK, 0.9), PINK);
  for (let j = 0; j < 7; j++) {
    const floor = [0.5, 0.2, 0.36, 0.13, 0.26, 0.1, 0.16][j];
    for (let i = 0; i < 6; i++) {
      const k = floor * (0.7 + ctx.rnd() * 0.5) * (i === 0 || i === 5 ? 0.75 : 1),
        a = G0 + wide * i;
      F.f(
        a,
        a + wide,
        panes[j],
        panes[j + 1],
        -0.2,
        lit(0.5 * k, 0.24 * k, 0.1 * k),
        lit(1.15 * k, 0.62 * k, 0.26 * k),
      );
    }
  }
  for (let i = 0; i <= 6; i++) F.bx(G0 + wide * i - 0.035, G0 + wide * i + 0.035, 8.95, 23.2, -0.2, -0.12, [0.07, 0.035, 0.03], 'kb'); // prettier-ignore
  for (const v of panes.slice(1, -1)) F.bx(G0, G1, v - 0.035, v + 0.035, -0.2, -0.13, [0.07, 0.035, 0.03], 'k');
  F.bx(G0, G1, 11.1, 11.3, -0.2, -0.04, [0.05, 0.16, 0.42], 'k');

  // --- the hall: steps, a beam with the motto of the corporation across it, doors at the back
  const I0 = -6.4,
    I1 = 1,
    UP = 1.2,
    HALL = lit(0.3, 0.19, 0.095),
    HIGH = lit(0.62, 0.41, 0.22);
  S.f(G0, G1, 8.3, 8.96, -0.1, IVORY);
  for (const [x, turn] of [
    [I0, -PI / 2],
    [I1, PI / 2],
  ])
    F.at(x, 0, -4.6, turn).f(-4.5, 4.5, UP, 8.3, 0, HALL, HIGH);
  F.q([I0, 8.3, -9.1], [I1, 8.3, -9.1], [I1, 8.3, -0.1], [I0, 8.3, -0.1], lit(0.55, 0.38, 0.21));
  F.q([I0, UP, -0.1], [I1, UP, -0.1], [I1, UP, -9.1], [I0, UP, -9.1], lit(0.24, 0.15, 0.075), lit(0.34, 0.21, 0.1));
  F.f(I0, I1, UP, 8.3, -9.1, HALL, HIGH);
  for (const [a, b] of [
    [G0, I0],
    [I1, G1],
  ])
    F.f(a, b, FOOT, 8.3, -0.11, OLIVE);
  for (let i = 0; i < 3; i++) {
    const u = -4.9 + i * 2.2;
    F.bx(u - 0.95, u + 0.95, UP, 4.5, -9.1, -8.95, WOOD, 'kb');
    for (const x of [-0.45, 0.45]) F.f(u + x - 0.38, u + x + 0.38, UP + 0.2, 4.3, -8.94, lit(0.7, 0.45, 0.2), lit(1.2, 0.8, 0.4)); // prettier-ignore
  }
  F.bx(I0, I1, 6.1, 8.3, -3.2, -3, lit(0.8, 0.62, 0.38), 'ktlr');
  F.txt('pmcV', (I0 + I1) / 2, 6.85, -2.98, 1.05, [0.05, 0.03, 0.025], { fit: 6.4 });
  for (const u of [I0 + 0.37, I1 - 0.37]) S.sb(u - 0.35, u + 0.35, UP - 0.1, 6.1, -3.4, -2.8, OLIVE, 0.05, 'tb');
  // round lamps in the ceiling
  for (const u of [-5.2, -2.7, -0.2]) for (const w of [-1.3, -5, -7.5]) F.lathe(u, w, [[0.22, 8.24], [0, 8.23]], 8, lit(5, 3.4, 1.9)); // prettier-ignore
  const T = stone(F, ctx, 'slabs'),
    y0 = Math.min(gr(G0, 3), gr(G1, 3)) - 0.15,
    n = 7;
  for (let i = 0; i < n; i++)
    T.sb(G0 - 0.3, G1 + 0.3, y0, lerp(0, UP, (i + 1) / n), -0.12, lerp(3.1, 1, i / (n - 1)), CONC, 0.025, 'kb');

  // --- the roof over the way in: white steel and glass, hung from the wall
  const K0 = -6.9,
    K1 = 1.5,
    OUT = 7.7,
    PAINT = [0.74, 0.7, 0.62];
  F.sb(K0, K1, 8.5, 9.08, OUT - 0.16, OUT, PAINT, 0.03, '');
  for (const u of [K0, K1 - 0.14]) F.sb(u, u + 0.14, 8.5, 9.06, 0.05, OUT - 0.1, PAINT, 0.03, 'fk');
  for (let i = 1; i < 6; i++) {
    const u = lerp(K0 + 0.07, K1 - 0.07, i / 6);
    F.bx(u - 0.05, u + 0.05, 8.62, 8.98, 0.05, OUT - 0.16, PAINT, 'fkt');
  }
  for (const w of [1.9, 3.8, 5.7]) F.bx(K0 + 0.14, K1 - 0.14, 8.7, 8.96, w - 0.05, w + 0.05, PAINT, 'lrt');
  F.q([K0, 9.0, OUT], [K1, 9.0, OUT], [K1, 9.0, 0], [K0, 9.0, 0], [0.16, 0.19, 0.2]);
  for (let i = 0; i < 6; i += 1)
    for (const w of [1, 4.75]) F.lathe(lerp(K0 + 0.07, K1 - 0.07, (i + 0.5) / 6), w, [[0.11, 8.86], [0, 8.85]], 8, lit(8, 5.4, 3)); // prettier-ignore
  for (const u of [K0 + 0.6, K1 - 0.6])
    F.tube([[u, 12.9, -0.05, 0.03], [u, 9.05, OUT - 1.4, 0.03]], 5, STEEL); // prettier-ignore

  // --- the name on the roof, in red letters on a frame of black steel
  const N0 = -12.4,
    NW = 18.6,
    NV = 27.05,
    nw = F.txt('pmcM', N0, NV, 0.95, 3.4, RED, { al: -1, fit: NW });
  for (const [w, k] of [
    [0.88, 0.5],
    [0.8, 0.3],
  ])
    F.txt('pmcM', N0, NV, w, 3.4, lit(2.2 * k, 0.12 * k, 0.06 * k), { al: -1, fit: NW });
  for (let i = 0; i <= 6; i++) {
    const u = lerp(N0 + 0.3, N0 + nw - 0.3, i / 6);
    for (const w of [-0.3, 0.62]) F.bx(u - 0.04, u + 0.04, TOP - 0.1, w > 0 ? 28.9 : 27.2, w - 0.04, w + 0.04, BLACK);
    F.tube([[u, 27.2, -0.3, 0.03], [u, 28.8, 0.6, 0.03]], 4, BLACK); // prettier-ignore
    if (i === 6) break;
    const e = lerp(N0 + 0.3, N0 + nw - 0.3, (i + 1) / 6);
    for (const [p, q] of [
      [25.75, 26.75],
      [26.75, 25.75],
    ])
      F.tube([[u, p, 0.62, 0.025], [e, q, 0.62, 0.025]], 4, BLACK); // prettier-ignore
  }
  for (const v of [25.7, 26.75, 27.9, 28.7]) F.bx(N0, N0 + nw, v, v + 0.07, 0.6, 0.67, BLACK);

  // --- the sides, the back and the roofs
  const flank = (f, a, b, v1, floors, every = 6.4) => {
    const st = stone(f, ctx, 'painted'),
      k = Math.floor((b - a) / every),
      op = range(k, (i) => {
        const u = lerp(a, b, (i + 0.5) / k);
        return range(floors, (j) => hole(u - 1, u + 1, 4.7 + 4.15 * j, 6.3 + 4.15 * j));
      }).flat();
    blocks(st, a, b, FOOT, v1 - 0.2, op, 1.9);
    for (const q of op) window(f, st, q, { on: 0.3 });
    coping(st, a, b, v1);
  };
  flank(F.at(-45, 0, 0, PI / 2), BACK, -1.2, LOW, 4);
  flank(F.at(45.5, 0, 0, -PI / 2), 1.2, -BACK, LOW, 4);
  flank(F.at(0, 0, BACK, PI), -45.5, 34, LOW, 4); // seen from behind: from your left on
  // a long low wing at the back, by the lane
  const Z = -122,
    Y = 13.2;
  flank(F.at(-42.5, 0, 0, PI / 2), Z, BACK, Y, 2);
  flank(F.at(-34, 0, 0, -PI / 2), -BACK, -Z, Y, 2);
  flank(F.at(0, 0, Z, PI), 34, 42.5, Y, 2);
  flank(F.at(0, 0, BACK, PI), 34, 45, LOW, 4);
  blocks(S.at(0, 0, DEEP, PI), -31.8, 37.2, LOW - 0.3, TOP - 0.2, [], 3);
  coping(S.at(0, 0, DEEP, PI), -31.8, 37.2, TOP);
  for (const [a, b, v, w0, w1] of [
    [-37.2, 31.8, TOP - 0.3, DEEP, -0.1],
    [-45, 45.5, LOW - 0.3, BACK, -1.3],
    [-42.5, -34, Y - 0.3, Z, BACK],
  ])
    F.q([a, v, w1], [b, v, w1], [b, v, w0], [a, v, w0], [0.14, 0.125, 0.1]);

  // --- the dome of the general body hall: bricks in rings, cut flat at the top, on a low drum
  const O = S.at(1.3, 0, -35.75),
    dr = (a) => 12.4 * Math.cos(a),
    dv = (a) => 25 + 14.9 * Math.sin(a),
    END = Math.acos(3.1 / 12.4),
    M = 11,
    N = 32;
  O.lathe(0, 0, [[13, LOW - 0.3], [13, 24.5], [13.3, 24.6], [13.3, 25], [12.4, 25.05]], N, [IVORY, IVORY, mul(IVORY, 1.1), IVORY]); // prettier-ignore
  O.lathe(0, 0, range(M + 1, (i) => [dr((END * i) / M), dv((END * i) / M)]), N, PINK); // prettier-ignore
  O.lathe(0, 0, [[3.1, dv(END)], [3.3, dv(END)], [3.3, dv(END) + 0.35], [2.7, dv(END) + 0.4], [0, dv(END) + 0.5]], 18, SALMON); // prettier-ignore
  for (let i = 1; i < 26; i++) {
    const a = (END * i) / 26,
      b = (END * (i + 0.5)) / 26,
      k = Math.max(10, Math.round(dr(a) * 2.9)),
      half = 0.28;
    for (let j = 0; j < k; j++) {
      const c = ((j + (i % 2) / 2) / k) * 2 * PI,
        p = (e, r) => [Math.sin(e) * (dr(r) + 0.05), dv(r) + 0.02, Math.cos(e) * (dr(r) + 0.05)],
        wd = (half * 2 * PI) / k;
      O.q(p(c - wd, a), p(c + wd, a), p(c + wd, b), p(c - wd, b), mul(SALMON, 0.8 + ctx.rnd() * 0.45));
    }
  }
  // --- the stone tower behind on the right, and a smaller one beyond it: only their heads are on a photo
  for (const [u, w, H, v, big] of [
    [19, -45, 5.35, 32.7, 1],
    [26.5, -56, 2.6, 29.5, 0],
  ]) {
    for (const turn of [0, PI / 2, PI, -PI / 2]) {
      const A = F.at(u, 0, w, turn).at(0, 0, H),
        q = { u: 0, s: 26.6, sp: 29.6, hw: 1.5, k: 'r' },
        e = H + 0.95;
      const st = stone(A, ctx, 'painted');
      blocks(st, -H, H, LOW - 0.3, v, big ? [q] : [], 1.6);
      if (big) {
        st.reveal(q, 0.3, IVORY);
        A.pane(q, -0.3, lit(0.3, 0.17, 0.07), lit(0.5, 0.3, 0.13));
        st.band(q, 0.25, 0, 0.12, IVORY, IVORY, 5, 3);
        for (const x of [-1, -0.5, 0, 0.5, 1])
          A.f(x - 0.05, x + 0.05, 26.6, 29.6 + Math.sqrt(2.25 - x * x), -0.2, IVORY);
        for (let k = 0; k < 8; k++) A.f(-1.5, 1.5, 26.9 + k * 0.5, 27 + k * 0.5, -0.19, IVORY);
      }
      F.at(u, 0, w, turn).tiles([-e, v + 0.15, e], [e, v + 0.15, e], [0.15, v + H * 0.42, 0.15], [-0.15, v + H * 0.42, 0.15], 8, CLAY, 0.6); // prettier-ignore
    }
    S.at(u, 0, w).sb(-H - 0.88, H + 0.88, v, v + 0.2, -H - 0.88, H + 0.88, IVORY, 0.04, '');
    // prettier-ignore
    F.lathe(u, w, [[0.3, v + H * 0.4], [0.34, v + H * 0.42 + 0.2], [0.14, v + H * 0.42 + 0.4], [0.2, v + H * 0.42 + 0.7], [0.05, v + H * 0.42 + 1], [0, v + H * 0.42 + 2.4]], 8, IVORY);
  }

  // --- towards the street: a low wall of stone with a maroon fence, and two curved gates before the way in
  const X = 12.5,
    gate = [-6.5, 1.1];
  for (const [a, b] of [
    [-45, gate[0] - 0.4],
    [gate[1] + 0.4, 45],
  ]) {
    const k = Math.round((b - a) / 5.4),
      base = stone(F.at(0, 0, X), ctx, 'painted');
    for (let i = 0; i < k; i++) {
      const [p, q] = [lerp(a, b, i / k), lerp(a, b, (i + 1) / k)],
        y = (gr(p, X) + gr(q, X)) / 2;
      base.sb(p, q, y - 0.8, y + 0.85, -0.17, 0.17, OLIVE, 0, 'lrbt');
      base.sb(p, q, y + 0.85, y + 0.97, -0.23, 0.23, mul(OLIVE, 1.35), 0.03, 'lr');
      F.rail(p + 0.24, q - 0.24, y + 0.95, 0.95, X, mul(MAROON, 1.3), 0.17, 0.04, 0.05);
      base.sb(p - 0.24, p + 0.24, y - 0.8, y + 2.1, -0.24, 0.24, mul(OLIVE, 1.1), 0.04, 'b');
      base.sb(p - 0.3, p + 0.3, y + 2.1, y + 2.24, -0.3, 0.3, mul(OLIVE, 1.4), 0.04, '');
    }
  }
  const y = gr(-2.7, X);
  for (const u of [gate[0], gate[1]]) {
    const P = stone(F.at(u, 0, X), ctx, 'painted');
    P.sb(-0.38, 0.38, y - 0.8, y + 2.6, -0.38, 0.38, mul(OLIVE, 1.1), 0.05);
    P.sb(-0.46, 0.46, y + 2.6, y + 2.78, -0.46, 0.46, mul(OLIVE, 1.4), 0.05, '');
  }
  for (const s of [-1, 1]) {
    const a = -2.7 + s * 0.05,
      b = -2.7 + s * 3.4,
      high = (k) => y + 1.55 + 0.75 * Math.sin(PI * Math.min(1, k * 0.95 + 0.03)),
      at = (k, v) => [lerp(a, b, k), v, X];
    F.tube(
      range(13, (i) => [...at(i / 12, high(i / 12)), 0.035]),
      5,
      MAROON,
    );
    for (const v of [0.15, 1.15]) F.bx(Math.min(a, b), Math.max(a, b), y + v, y + v + 0.07, X - 0.03, X + 0.03, MAROON);
    for (const k of [0, 1]) F.bx(at(k)[0] - 0.04, at(k)[0] + 0.04, y + 0.05, high(k), X - 0.04, X + 0.04, MAROON);
    for (let i = 1; i < 20; i++) {
      const [u, v] = at(i / 20, high(i / 20));
      F.bx(u - 0.015, u + 0.015, y + 0.2, v + 0.16, X - 0.015, X + 0.015, MAROON);
      fine.spark(u, v + 0.24, X, 0.035, PAINT);
    }
    for (let i = 0; i < 4; i++) fine.rose(lerp(a, b, (i + 0.5) / 4), y + 0.68, 0.3, mul(MAROON, 1.4), DARK, 0.06);
  }
  // black lamp posts with a small lantern
  for (const u of [-17, -8.6, 3.2, 14, 27]) {
    const v = gr(u, 10.5),
      L = F.at(u, v, 10.5);
    L.lathe(0, 0, [[0.16, -0.2], [0.16, 0.25], [0.07, 0.45], [0.045, 3.1], [0.1, 3.15], [0.1, 3.22]], 8, BLACK); // prettier-ignore
    L.lathe(0, 0, [[0.1, 3.22], [0.17, 3.6]], 6, lit(6, 3.5, 1.5), true); // prettier-ignore
    L.lathe(
      0,
      0,
      [
        [0.23, 3.6],
        [0.05, 3.82],
        [0.03, 3.95],
        [0, 3.97],
      ],
      6,
      BLACK,
    );
    postAt(F, ctx, u, 10.5, 0.15);
  }

  // --- light and what the car runs into
  glowAt(F, ctx, -2.7, 7.4, 4, [150, 104, 58], 15);
  glowAt(F, ctx, -2.7, 5.6, -5, [60, 38, 20], 9);
  for (const m of sides) {
    glowAt(F, ctx, m(-15), 8, 6, [120, 74, 40], 18);
    glowAt(F, ctx, m(-27), 15, 7, [120, 76, 42], 20);
    glowAt(F, ctx, m(-12), 23, 6, [95, 56, 32], 14);
  }
  glowAt(F, ctx, N0 + nw / 2, 27.5, 3, [70, 8, 4], 11);
  block(F, ctx, -45, 45.5, BACK, 0);
  block(F, ctx, -42.5, -34, Z, BACK);
  wallOf(F, ctx, -45, X, 45, X);
}
