// Shivajinagar railway station, the way in from the street: a low front of grey panels on square pillars, a canopy of ribbed sheet in pale blue and white, the name in red light above it.
// Origin in the middle of the building, h = the way the front looks, towards the forecourt. OSM has no outline of it, only the long building beside it (way 151720278), the forecourt
// (way 838145984) and the path through the hall to the platform (way 815403421): it stands across that path, with its back to the platform (way 217725241). Measured on photographs of 2023 and 2024
// one side of a roof of ribbed sheet: eave from u0 to u1 at (v0, w0), upper edge at (v1, w1) and shorter by l and r where a hip cuts it. tone: (metres along the eave) => colour
const ribbed = (F, u0, u1, [v0, w0], [v1, w1], l, r, tone, step = 0.34) => {
  const n = Math.round((u1 - u0) / step),
    s = (u1 - u0) / n,
    H = 0.05,
    p = (x, up) => {
      const k = Math.max(0, Math.min(1, l ? (x - u0) / l : 1, r ? (u1 - x) / r : 1));
      return [
        [x, v0 + up, w0],
        [x, lerp(v0, v1, k) + up, lerp(w0, w1, k)],
      ];
    };
  for (let i = 0; i < n; i++) {
    const a = u0 + i * s,
      t = tone(a + s / 2 - u0),
      // the flat part, up the rib, its back, down again
      x = [0, 0.62, 0.72, 0.9, 1].map((k, j) => p(a + s * k, j === 2 || j === 3 ? H : 0));
    x.slice(1).forEach((b, j) => F.q(x[j][0], b[0], b[1], x[j][1], mul(t, [0.9, 0.62, 1.12, 0.74][j]), mul(t, [0.72, 0.5, 0.95, 0.6][j]))); // prettier-ignore
  }
};
// the cap along a hip or a ridge
const roofCap = (F, a, b, t, r = 0.075) =>
  F.tube(
    [
      [...a, r],
      [...b, r],
    ],
    6,
    t,
  );
// a beam or a wall of metal panels with soft edges and the dark joints between them
const panelled = (F, u0, u1, v0, v1, w0, w1, t, step = 1.25, skip = 'k') => {
  F.sb(u0, u1, v0, v1, w0, w1, t, 0.025, skip);
  const n = Math.max(1, Math.round((u1 - u0) / step));
  for (let i = 1; i < n; i++) {
    const u = lerp(u0, u1, i / n);
    F.f(u - 0.012, u + 0.012, v0 + 0.03, v1 - 0.03, w1 + 0.012, mul(t, 0.25));
  }
};
// a pillar of the front: polished black stone below, pale panels above, a cap of bright metal
const railPillar = (F, ctx, u, w, a, top) => {
  const P = F.at(u, 0, w),
    box = (v0, v1, k, t) => P.sb(-a - k, a + k, v0, v1, -a - k, a + k, t, 0.03, 'bt');
  slab(P, ctx, 'granite', -a, a, -0.05, 1.02, -a, a, [0.05, 0.052, 0.056], 0.03, 'bt');
  box(1.02, 1.05, -0.02, DARK);
  box(1.05, top - 0.42, -0.005, [0.5, 0.51, 0.52]);
  box(top - 0.42, top - 0.39, -0.02, DARK);
  box(top - 0.39, top - 0.17, -0.005, [0.5, 0.51, 0.52]);
  P.sb(-a - 0.06, a + 0.06, top - 0.17, top, -a - 0.06, a + 0.06, [0.72, 0.72, 0.7], 0.03, 't');
  F.f(u - 0.011, u + 0.011, 1.1, top - 0.45, w + a + 0.012, [0.2, 0.2, 0.21]);
  postAt(F, ctx, u, w, a);
};
// a window of the offices: black frame, a grille of diamonds, a curtain behind it with a little light
const railWindow = (F, ctx, u, s, hw, h, glass) => {
  const q = { u, s, sp: s + h, hw, k: 'f' },
    d = 0.2,
    N = near(F, ctx),
    B = [0.03, 0.03, 0.033];
  F.reveal(q, d, [0.16, 0.16, 0.16]);
  range(6, (i) => {
    const a = lerp(u - hw, u + hw, i / 6),
      b = lerp(u - hw, u + hw, (i + 1) / 6),
      k = i % 2 ? 0.62 : 1,
      c = (m) => glass.map((x) => GLOW + (x - GLOW) * k * m);
    F.f(a, b, s, s + h, -d, c(0.5), c(1));
  });
  for (const x of [-hw, hw - 0.07]) F.bx(u + x, u + x + 0.07, s, s + h, -0.1, 0.03, B, 'k');
  for (const y of [0, h * 0.72, h - 0.07]) F.bx(u - hw + 0.07, u + hw - 0.07, s + y, s + y + 0.07, -0.1, 0.02, B, 'k');
  // the grille, cut where it meets the frame
  const g = 0.17,
    [A, E] = [u - hw + 0.07, u + hw - 0.07],
    [C, D] = [s + 0.07, s + h * 0.72];
  for (const way of [1, -1])
    for (let c = -(D - C); c < E - A; c += g) {
      const x0 = Math.max(0, c),
        x1 = Math.min(E - A, c + D - C);
      if (x1 - x0 < 0.05) continue;
      const on = (x) => [way > 0 ? A + x : E - x, C + x - c],
        [a, b] = way > 0 ? [on(x0), on(x1)] : [on(x1), on(x0)];
      N.q([a[0], a[1] - 0.009, -0.05 - way * 0.008], [b[0], b[1] - 0.009, -0.05 - way * 0.008], [b[0], b[1] + 0.009, -0.05 - way * 0.008], [a[0], a[1] + 0.009, -0.05 - way * 0.008], [0.09, 0.09, 0.095]); // prettier-ignore
    }
};
// the wall behind the arcade: small broken pieces of black and white tile
const railMosaic = (F, ctx, u0, u1, v0, v1, w, op) => {
  const W = stone(F.at(0, 0, w), ctx, 'painted'),
    N = near(F.at(0, 0, w), ctx),
    free = (u, v) => !op.some((q) => Math.abs(u - q.u) < q.hw + 0.09 && v > q.s - 0.09 && v < q.sp + 0.09);
  W.wall(u0, u1, v0, v1, { t: [0.47, 0.47, 0.46], op, course: 0.31, block: 0.6, vary: 0.22, joint: 0.94 });
  for (let i = 0; i < (u1 - u0) * (v1 - v0) * 52; i++) {
    const u = lerp(u0 + 0.1, u1 - 0.1, ctx.rnd()),
      v = lerp(v0 + 0.1, v1 - 0.1, ctx.rnd()),
      a = ctx.rnd() * PI,
      [r, k] = [0.03 + ctx.rnd() * 0.035, 0.35 + ctx.rnd() * 0.5];
    if (!free(u, v)) continue;
    const e = [0, 1, 2].map((j) => a + j * 2.1).map((b, j) => [u + Math.cos(b) * r, v + Math.sin(b) * r * (j ? 1 : k), 0.012]); // prettier-ignore
    N.tri(...e, i % 4 ? [0.05, 0.052, 0.06] : [0.68, 0.68, 0.67]);
  }
};
// the red machine that sells tickets
const ticketMachine = (F, u, v, w) => {
  const P = F.at(u, v, w),
    R = [0.55, 0.025, 0.02];
  P.loft(
    [
      [0, 0.34, 0.27, 0.04],
      [0.95, 0.34, 0.27, 0.04],
    ],
    R,
    2,
  );
  P.loft(
    [
      [0.95, 0.34, 0.27, 0.04],
      [1.6, 0.34, 0.15, 0.04],
      [1.66, 0.31, 0.12, 0.04],
    ],
    R,
    2,
    't',
  );
  // it leans back
  const on = (x, y) => [x, 0.95 + y, lerp(0.27, 0.15, y / 0.65) + 0.014];
  P.q(on(-0.24, 0.12), on(0.24, 0.12), on(0.24, 0.52), on(-0.24, 0.52), lit(0.25, 0.5, 0.75), lit(0.5, 0.8, 1));
  P.f(-0.25, 0.25, 0.2, 0.62, 0.284, [0.3, 0.31, 0.32]);
  P.f(-0.2, -0.02, 0.7, 0.84, 0.284, DARK);
  P.f(0.06, 0.2, 0.7, 0.84, 0.284, DARK);
};
function railway(g, l, ctx) {
  const G = frame(g, l, ctx, 0.15),
    FL = 0.3, // the floor above the forecourt
    F = G.at(0, FL, 0),
    gr = (u, w) => ground(G, ctx, u, w),
    PAN = [0.15, 0.155, 0.165],
    BEIGE = [0.46, 0.34, 0.24],
    L = 14.4, // half the length
    [BACK, WALL, WING, PORCH] = [-5.75, 1.2, 3.4, 5.75], // the back, the wall behind the arcade, its pillars, those of the porch
    PL = 2.85, // pillars up to here
    HALL = 2.95; // half the way in

  // --- the forecourt: pale paving with a compass in red
  const pave = (a, b) => [a, gr(a, b) + 0.03, b],
    lay = (a, b, up) => [a, gr(a, b) + 0.03 + up, b];
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 7; j++) {
      const [a, b] = [lerp(-16, 16, i / 16), lerp(-16, 16, (i + 1) / 16)],
        [c, d] = [lerp(4, 20, j / 7), lerp(4, 20, (j + 1) / 7)];
      G.q(pave(a, d), pave(b, d), pave(b, c), pave(a, c), mul([0.27, 0.235, 0.18], 0.86 + ctx.rnd() * 0.28));
    }
  const [cu, cw, cr] = [-0.6, 12.4, 4.6],
    REDP = [0.25, 0.165, 0.125],
    ring = (r, a) => [cu + Math.cos(a) * r, cw + Math.sin(a) * r];
  for (let i = 0; i < 48; i++) {
    const [a, b] = [(i / 48) * 2 * PI, ((i + 1) / 48) * 2 * PI];
    G.q(lay(...ring(cr - 0.2, a), 0.02), lay(...ring(cr - 0.2, b), 0.02), lay(...ring(cr, b), 0.02), lay(...ring(cr, a), 0.02), REDP, REDP, [0, 1, 0]); // prettier-ignore
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 2 * PI,
      r = i % 2 ? 2.6 : cr - 0.45,
      mid = lay(cu, cw, 0.02),
      tip = lay(...ring(r, a), 0.02);
    for (const s of [-1, 1]) {
      const e = lay(...ring(0.95, a + (s * PI) / 8), 0.02),
        t = s > 0 ? REDP : mul(REDP, 0.85);
      if (s > 0) G.tri(mid, e, tip, t);
      else G.tri(mid, tip, e, t);
    }
  }

  // --- two low steps and the polished floor
  const foot = Math.min(gr(-L, WING), gr(L, WING), gr(0, PORCH)) - 0.4 - FL,
    DARKST = [0.09, 0.09, 0.095];
  for (const [u0, u1, w0, w1] of [
    [-L - 0.25, L + 0.25, BACK, WING + 0.45],
    [-8.2, 8.2, WING + 0.46, PORCH + 0.45],
  ]) {
    slab(F, ctx, 'granite', u0, u1, foot, 0, w0, w1, DARKST, 0.03, 'bk');
    slab(F, ctx, 'granite', u0 - 0.38, u1 + 0.38, foot, -0.15, w0 + 0.385, w1 + 0.38, DARKST, 0.03, 'bk');
  }
  // the floor shines pale under the tubes
  const FLOOR = [0.4, 0.36, 0.31];
  for (const [a, b, c, d] of [
    [-L + 0.1, L - 0.1, WALL, WING + 0.1],
    [-7.9, 7.9, WING + 0.1, PORCH + 0.1],
    [-HALL, HALL, BACK, WALL],
  ])
    F.q([a, 0.015, d], [b, 0.015, d], [b, 0.015, c], [a, 0.015, c], FLOOR);

  // --- pillars, and the beam of grey panels they carry
  for (const u of [-7.05, -2.7, 2.7, 7.05]) railPillar(F, ctx, u, PORCH - 0.74, 0.74, PL);
  for (const u of [-13.75, -10.6, 10.6, 13.75]) railPillar(F, ctx, u, WING - 0.5, 0.5, PL);
  panelled(F, -7.85, 7.85, PL, 3.72, PORCH - 0.5, PORCH + 0.06, PAN, 1.55, 't');
  for (const s of [-1, 1]) {
    const S = F.at(s * 7.85, 0, 0, s > 0 ? -PI / 2 : PI / 2),
      x = [-s * (WING - 0.5), -s * (PORCH - 0.5)].sort((a, b) => a - b),
      E = F.at(s * L, 0, 0, s > 0 ? -PI / 2 : PI / 2),
      y = [-s * WALL, -s * (WING - 0.5)].sort((a, b) => a - b);
    panelled(S, x[0], x[1], PL, 3.72, -0.4, 0, PAN, 1.2, 'tlr');
    panelled(F, ...(s > 0 ? [7.9, L] : [-L, -7.9]), PL, 3.66, WING - 0.5, WING + 0.04, PAN, 1.55, 't');
    panelled(E, y[0], y[1], PL, 3.66, -0.4, 0, PAN, 1.2, 'tlr');
  }
  // ceilings, seen from below
  const ceiling = (a, b, c, d, v, t) => F.q([a, v, c], [b, v, c], [b, v, d], [a, v, d], t, t, [0, -1, 0]);
  ceiling(-7.5, 7.5, WING - 0.4, PORCH - 0.4, 3.3, [0.45, 0.46, 0.47]);
  ceiling(-L + 0.1, L - 0.1, WALL, WING - 0.4, 3.25, [0.45, 0.46, 0.47]);

  // --- the wall behind, with windows, doors and the way into the hall
  const wins = [
      [-11.9, 0.95, 0.6, 1.75, lit(0.2, 0.17, 0.12)],
      [-8.75, 0.95, 0.6, 1.75, lit(0.34, 0.1, 0.06)],
      [-5.15, 0.95, 0.68, 1.75, lit(0.42, 0.34, 0.22)],
      [5.35, 0.95, 0.62, 1.75, lit(0.62, 0.66, 0.62)],
      [9.45, 0.95, 0.62, 1.75, lit(0.7, 0.74, 0.7)],
    ],
    op = wins.map(([u, s, hw, h]) => ({ u, s, sp: s + h, hw, k: 'f' })),
    W = F.at(0, 0, WALL);
  railMosaic(F, ctx, -L + 0.05, -HALL, 0, 3.3, WALL, op.filter((q) => q.u < 0)); // prettier-ignore
  railMosaic(F, ctx, HALL, L - 0.05, 0, 3.3, WALL, op.filter((q) => q.u > 0)); // prettier-ignore
  for (const q of wins) railWindow(W, ctx, ...q);
  // doors and boarded bays in beige, with a pale head
  for (const [u, hw, t] of [
    [-3.65, 0.6, BEIGE],
    [3.65, 0.6, BEIGE],
    [12.35, 0.6, [0.34, 0.15, 0.05]],
  ]) {
    W.sb(u - hw, u + hw, 0, 2.45, -0.1, 0.07, t, 0.02, 'b');
    W.f(u - 0.01, u + 0.01, 0.05, 2.4, 0.084, mul(t, 0.45));
    W.sb(u - hw - 0.08, u + hw + 0.08, 2.45, 2.62, -0.1, 0.14, [0.58, 0.58, 0.56], 0.03, '');
  }

  // --- the hall: open from the forecourt to the platform. Black pillars in front, arches behind them, tubes at the ceiling
  const SPECK = [0.52, 0.52, 0.5],
    IN = F.at(0, 0, -2.3),
    arches = [-1.97, 0, 1.97].map((u) => ({ u, s: 0, sp: 2.05, hw: 0.72, k: 'r' }));
  for (const s of [-1, 1]) {
    slab(F, ctx, 'granite', s * 1.35 - 0.33, s * 1.35 + 0.33, 0, 2.45, WALL - 0.66, WALL, [0.06, 0.062, 0.068], 0.03, 'bt'); // prettier-ignore
    F.sb(s * 1.35 - 0.42, s * 1.35 + 0.42, 2.45, 2.66, WALL - 0.75, WALL + 0.06, SPECK, 0.03, '');
    postAt(F, ctx, s * 1.35, WALL - 0.33, 0.33);
    // the sides of the hall
    const H = F.at(s * HALL, 0, 0, s > 0 ? PI / 2 : -PI / 2),
      x = [s * WALL, s * BACK].sort((a, b) => a - b);
    H.f(x[0], x[1], 0, 3.3, 0, lit(0.3, 0.25, 0.18), lit(0.46, 0.42, 0.34));
    H.f(x[0], x[1], 0, 1.0, 0.014, lit(0.12, 0.075, 0.045));
  }
  F.sb(-HALL, HALL, 2.9, 3.4, WALL - 0.5, WALL - 0.02, SPECK, 0.03, 'tklr');
  F.q([-HALL, 3.2, BACK], [HALL, 3.2, BACK], [HALL, 3.2, WALL - 0.5], [-HALL, 3.2, WALL - 0.5], lit(0.34, 0.35, 0.34), lit(0.55, 0.57, 0.55), [0, -1, 0]); // prettier-ignore
  stone(IN, ctx, 'painted').wall(-HALL, HALL, 0, 3.2, { t: SPECK, op: arches, course: 0.31, block: 0.45, vary: 0.22 });
  for (const q of arches) {
    IN.reveal(q, 0.45, SPECK, 0, 6);
    IN.band(q, 0.13, 0, 0.05, [0.6, 0.58, 0.54], undefined, 6, 0.3);
  }
  for (const s of [-1, 1]) IN.sb(s * 0.985 - 0.2, s * 0.985 + 0.2, 0, 1.3, -0.1, 0.06, BEIGE, 0.02, 'b');
  for (const [u, w] of [
    [-1.6, -0.6],
    [1.2, -0.6],
    [0, -4.2],
  ]) {
    F.sb(u - 0.62, u + 0.62, 3.12, 3.19, w - 0.06, w + 0.06, [0.5, 0.5, 0.5], 0.02, 't');
    F.bx(u - 0.6, u + 0.6, 3.07, 3.115, w - 0.022, w + 0.022, COOL, '');
  }

  // --- the platform behind, as far as one sees it through the hall: its floor, its edge in red and white, its roof on posts
  const PW = -10.6;
  slab(F, ctx, 'concrete', -11, 11, foot, -0.02, PW, BACK, [0.3, 0.29, 0.27], 0.03, 'bf');
  for (let i = 0; i < 22; i++) F.q([i - 11, 0.0, PW + 0.5], [i - 10, 0.0, PW + 0.5], [i - 10, 0.0, PW + 0.1], [i - 11, 0.0, PW + 0.1], i % 2 ? [0.5, 0.03, 0.025] : WHITE); // prettier-ignore
  for (const u of [-9, -4.5, 0.985, 4.5, 9]) {
    F.tube(
      [
        [u, 0, -8.6, 0.085],
        [u, 3.75, -8.6, 0.085],
      ],
      8,
      [0.05, 0.2, 0.11],
    );
    F.sb(u - 0.05, u + 0.05, 3.72, 3.86, PW + 0.1, BACK - 0.5, [0.05, 0.2, 0.11], 0.02, '');
  }
  F.q([-11, 3.87, PW - 0.2], [11, 3.87, PW - 0.2], [11, 3.87, BACK - 0.05], [-11, 3.87, BACK - 0.05], [0.3, 0.32, 0.32], undefined, [0, -1, 0]); // prettier-ignore
  ribbed(F.at(0, 0, 0, PI), -11, 11, [3.89, -PW + 0.2], [4.0, -BACK + 0.05], 0, 0, () => [0.3, 0.33, 0.35], 0.5);
  for (const u of [-6.6, -1.4, 3, 8]) F.bx(u - 0.6, u + 0.6, 3.6, 3.65, -8.02, -7.97, COOL, '');

  // --- the sides and the back of the house: no photograph shows them, so they are plain
  const PLAIN = [0.4, 0.39, 0.36];
  for (const s of [-1, 1]) {
    const S = stone(F.at(s * (L - 0.05), 0, 0, s > 0 ? -PI / 2 : PI / 2), ctx, 'painted'),
      x = [-s * BACK, -s * WALL].sort((a, b) => a - b);
    S.f(x[0], x[1], 0, 3.75, 0, PLAIN);
    stone(F.at(0, 0, BACK, PI), ctx, 'painted').f(...(s > 0 ? [-L + 0.05, -HALL] : [HALL, L - 0.05]), 0, 3.75, 0, PLAIN); // prettier-ignore
  }
  stone(F.at(0, 0, BACK, PI), ctx, 'painted').f(-HALL, HALL, 3.2, 3.75, 0, PLAIN);

  // --- the canopy: ribbed sheet in stripes, hipped. The one of the porch lies over the one along the front
  const BLUE = [0.1, 0.33, 0.54],
    PALE = [0.6, 0.6, 0.57],
    worn = range(64, () => 0.82 + ctx.rnd() * 0.32),
    stripe = (from) => (x) =>
      mul(Math.floor(x / 1.02 + from) % 2 ? PALE : BLUE, worn[Math.floor(x / 1.02 + from * 7) % 64]),
    [E0, E1, TOP] = [3.7, 3.82, 5.6],
    [UP, MID] = [1.6, 2.7]; // the walls of the storey above, at the sides and in the middle
  ribbed(F, -L - 0.8, L + 0.8, [E0, WING + 0.6], [TOP, UP], 2.4, 2.4, stripe(0));
  ribbed(F, -8.6, 8.6, [E1, PORCH + 0.6], [TOP + 0.06, MID], 3.8, 3.8, stripe(3));
  const DK = [0.1, 0.105, 0.115];
  for (const s of [-1, 1]) {
    const turn = s > 0 ? -PI / 2 : PI / 2,
      side = (u) => F.at(s * u, 0, 0, turn),
      // from the back to the front of one end, in the frame of that end
      span = (b, f) => (s > 0 ? [-f, -b] : [b, f]),
      hip = (k) => (s > 0 ? [k, 0] : [0, k]);
    ribbed(side(0), ...span(BACK - 0.04, WING + 0.6), [E0, L + 0.8], [TOP, L - 1.6], ...hip(2.4), stripe(1));
    ribbed(side(0), ...span(UP, PORCH + 0.6), [E1, 8.6], [TOP + 0.06, 4.8], ...hip(3.65), stripe(2));
    roofCap(F, [s * (L + 0.8), E0 + 0.04, WING + 0.6], [s * (L - 1.6), TOP + 0.04, UP], BLUE);
    roofCap(F, [s * 8.6, E1 + 0.04, PORCH + 0.6], [s * 4.8, TOP + 0.1, MID], BLUE);
    // the edge below the sheet, along the front and round the corners
    F.sb(...(s > 0 ? [8.2, L + 0.76] : [-L - 0.76, -8.2]), E0 - 0.17, E0 - 0.02, WING + 0.4, WING + 0.55, DK, 0.03, '');
    side(L + 0.76).sb(...span(BACK - 0.02, WING + 0.4), E0 - 0.17, E0 - 0.02, -0.15, 0, DK, 0.03, '');
    side(8.55).sb(...span(WING - 0.3, PORCH + 0.4), E1 - 0.17, E1 - 0.02, -0.15, 0, DK, 0.03, '');
    // and closed where it ends at the back
    const low = [-s * (L + 0.72), E0 - 0.02, 0],
      wall = [-s * (L - 1.1), E0 - 0.02, 0];
    F.at(0, 0, BACK - 0.03, PI).tri(...(s > 0 ? [low, wall] : [wall, low]), [-s * (L - 1.1), TOP - 0.43, 0], DK);
    // below the overhang
    const ov = s > 0 ? [7.8, L + 0.7] : [-L - 0.7, -7.8];
    F.q([ov[0], E0 - 0.08, WING - 0.4], [ov[1], E0 - 0.08, WING - 0.4], [ov[1], E0 - 0.08, WING + 0.5], [ov[0], E0 - 0.08, WING + 0.5], PAN, PAN, [0, -1, 0]); // prettier-ignore
    const en = s > 0 ? [L - 0.1, L + 0.7] : [-L - 0.7, -L + 0.1];
    F.q([en[0], E0 - 0.08, BACK - 0.02], [en[1], E0 - 0.08, BACK - 0.02], [en[1], E0 - 0.08, WING - 0.4], [en[0], E0 - 0.08, WING - 0.4], PAN, PAN, [0, -1, 0]); // prettier-ignore
    const po = s > 0 ? [7.7, 8.5] : [-8.5, -7.7];
    F.q([po[0], E1 - 0.08, WING + 0.5], [po[1], E1 - 0.08, WING + 0.5], [po[1], E1 - 0.08, PORCH + 0.5], [po[0], E1 - 0.08, PORCH + 0.5], PAN, PAN, [0, -1, 0]); // prettier-ignore
  }
  F.sb(-8.55, 8.55, E1 - 0.17, E1 - 0.02, PORCH + 0.4, PORCH + 0.55, DK, 0.03, '');
  F.q([-7.7, E1 - 0.08, PORCH - 0.5], [7.7, E1 - 0.08, PORCH - 0.5], [7.7, E1 - 0.08, PORCH + 0.5], [-7.7, E1 - 0.08, PORCH + 0.5], PAN, PAN, [0, -1, 0]); // prettier-ignore

  // --- the storey above: grey panels, and roofs of weathered sheet
  const [V0, V1, RID] = [5.3, 7.0, 8.65],
    [US, UM] = [L - 1.1, 4.75],
    OLD = (x) => mul([0.31, 0.275, 0.21], worn[(Math.floor(x / 1.02) * 5 + 11) % 64]);
  panelled(F, -US, US, V0, V1, UP - 0.3, UP, PAN, 1.55, 'bt');
  panelled(F, -UM, UM, V0, V1, UP + 0.05, MID, mul(PAN, 0.85), 1.55, 'kbt');
  for (const s of [-1, 1]) {
    const x = [-s * BACK, -s * (UP - 0.3)].sort((a, b) => a - b);
    panelled(F.at(s * US, 0, 0, s > 0 ? -PI / 2 : PI / 2), x[0], x[1], 3.7, V1, -0.3, 0, PAN, 1.55, 'kbtlr');
  }
  F.at(0, 0, BACK, PI).f(-US, US, 3.75, V1, 0, PAN);
  const [RF, RB] = [UP + 0.75, BACK - 0.6],
    RM = (RF + RB) / 2,
    RH = RF - RM,
    RU = US + 0.75;
  ribbed(F, -RU, RU, [V1, RF], [RID, RM], RH, RH, OLD);
  ribbed(F.at(0, 0, 0, PI), -RU, RU, [V1, -RB], [RID, -RM], RH, RH, OLD);
  const MF = MID + 0.75,
    MT = RID + 0.12;
  ribbed(F, -5.5, 5.5, [V1 + 0.1, MF], [MT, RM], 3.4, 3.4, OLD);
  for (const s of [-1, 1]) {
    const S = F.at(0, 0, 0, s > 0 ? -PI / 2 : PI / 2);
    ribbed(S, ...(s > 0 ? [-RF, -RB] : [RB, RF]), [V1, RU], [RID, RU - RH], RH, RH, OLD);
    ribbed(S, ...(s > 0 ? [-MF, -RM] : [RM, MF]), [V1 + 0.1, 5.5], [MT, 2.1], ...(s > 0 ? [MF - RM, 0] : [0, MF - RM]), OLD); // prettier-ignore
    const CAP = [0.27, 0.25, 0.2];
    for (const w of [RF, RB]) roofCap(F, [s * RU, V1 + 0.04, w], [s * (RU - RH), RID + 0.04, RM], CAP);
    roofCap(F, [s * 5.5, V1 + 0.14, MF], [s * 2.1, MT + 0.04, RM], CAP);
    S.sb(...(s > 0 ? [-RF + 0.2, -RB - 0.05] : [RB + 0.05, RF - 0.2]), V1 - 0.17, V1 - 0.02, RU - 0.2, RU - 0.04, DK, 0.03, ''); // prettier-ignore
    S.sb(...(s > 0 ? [-MF + 0.2, -UP] : [UP, MF - 0.2]), V1 - 0.07, V1 + 0.08, 5.3, 5.46, DK, 0.03, '');
  }
  roofCap(F, [-RU + RH, RID + 0.04, RM], [RU - RH, RID + 0.04, RM], [0.27, 0.25, 0.2]);
  F.sb(-RU + 0.04, RU - 0.04, V1 - 0.17, V1 - 0.02, RF - 0.2, RF - 0.05, DK, 0.03, '');
  F.sb(-RU + 0.04, RU - 0.04, V1 - 0.17, V1 - 0.02, RB + 0.05, RB + 0.2, DK, 0.03, '');
  F.sb(-5.46, 5.46, V1 - 0.07, V1 + 0.08, MF - 0.2, MF - 0.05, DK, 0.03, '');
  F.q([-RU + 0.1, V1 - 0.1, RB + 0.1], [RU - 0.1, V1 - 0.1, RB + 0.1], [RU - 0.1, V1 - 0.1, RF - 0.1], [-RU + 0.1, V1 - 0.1, RF - 0.1], PAN, PAN, [0, -1, 0]); // prettier-ignore
  F.q([-5.4, V1 - 0.02, RF - 0.1], [5.4, V1 - 0.02, RF - 0.1], [5.4, V1 - 0.02, MF - 0.1], [-5.4, V1 - 0.02, MF - 0.1], PAN, PAN, [0, -1, 0]); // prettier-ignore

  // --- the board: the name twice, in Marathi and in Hindi, and once in English, in red light on white
  const [B0, B1, BW] = [5.0, 6.42, 4.9],
    B = F.at(0, 0, BW),
    HALF = 4.1,
    ON = 2.95; // what the letters light up, between two blank ends
  B.sb(-HALF, HALF, B0, B1, -0.26, -0.02, [0.4, 0.4, 0.39], 0.02, 'f');
  const sees = (u, v) => {
    const d = (a, b, m) => Math.hypot(Math.max(0, Math.abs(u - m) - a), (v - b) * 1.6),
      k = Math.max(0, 1 - Math.min(d(0.95, 6.05, -1.52), d(0.95, 6.05, 1.52), d(1.75, 5.38, 0)) / 0.85);
    return lit(0.1 + 0.5 * k * k, 0.085 - 0.045 * k, 0.08 - 0.05 * k);
  };
  const [NU, NV] = [30, 8];
  for (let i = 0; i < NU; i++)
    for (let j = 0; j < NV; j++) {
      const at = (x, y) => [lerp(-ON, ON, x / NU), lerp(B0 + 0.05, B1 - 0.05, y / NV)],
        [a, b] = [at(i, j), at(i + 1, j + 1)],
        m = (a[0] + b[0]) / 2;
      B.f(a[0], b[0], a[1], b[1], 0, sees(m, a[1]), sees(m, b[1]));
    }
  for (const s of [-1, 1]) {
    const [a, b] = s > 0 ? [ON + 0.03, HALF - 0.05] : [-HALF + 0.05, -ON - 0.03];
    // weathered: paint gone in patches
    B.f(a, b, B0 + 0.05, B1 - 0.05, 0, [0.38, 0.375, 0.36], [0.46, 0.455, 0.44]);
    for (let i = 0; i < 9; i++) {
      const [u, v] = [lerp(a + 0.16, b - 0.16, ctx.rnd()), lerp(B0 + 0.2, B1 - 0.2, ctx.rnd())],
        r = 0.05 + ctx.rnd() * 0.09;
      near(B, ctx).poly(range(7, (k) => [u + Math.cos(k * 0.9) * r * (0.6 + ctx.rnd() * 0.5), v + Math.sin(k * 0.9) * r * (0.6 + ctx.rnd() * 0.6)]), 0.012 + i * 0.001, [0.2, 0.195, 0.185]); // prettier-ignore
    }
    // a small flood light on each end; only the right one works
    F.sb(s * 3.6 - 0.03, s * 3.6 + 0.03, B1, B1 + 0.12, BW - 0.2, BW - 0.14, STEEL, 0.01, 'b');
    F.sb(s * 3.6 - 0.15, s * 3.6 + 0.15, B1 + 0.12, B1 + 0.34, BW - 0.24, BW - 0.1, [0.2, 0.2, 0.21], 0.02, '');
    F.f(s * 3.6 - 0.12, s * 3.6 + 0.12, B1 + 0.15, B1 + 0.31, BW - 0.085, s > 0 ? lit(9, 9.6, 10) : [0.25, 0.26, 0.27]);
  }
  for (const [u0, u1, v0, v1] of [
    [-HALF, HALF, B0, B0 + 0.05],
    [-HALF, HALF, B1 - 0.05, B1],
    [-HALF, -HALF + 0.05, B0 + 0.05, B1 - 0.05],
    [HALF - 0.05, HALF, B0 + 0.05, B1 - 0.05],
  ])
    B.bx(u0, u1, v0, v1, -0.02, 0.035, [0.3, 0.3, 0.31], 'k');
  for (const u of [-3.95, 0, 3.95]) F.sb(u - 0.04, u + 0.04, 4.3, B0, BW - 0.18, BW - 0.1, STEEL, 0.01, 'bt');
  const name = (dx, dy, w, t) => {
    B.txt('rail', -1.52 + dx, 5.88 + dy, w, 0.66, t, { fit: 2.45 });
    B.txt('rail', 1.52 + dx, 5.88 + dy, w, 0.66, t, { fit: 2.45 });
    B.txt('railE', dx, 5.2 + dy, w, 0.64, t, { fit: 4.1 });
  };
  // the letters stand out from the board: their red sides, then the face
  name(0.022, -0.022, 0.03, lit(1.5, 0.03, 0.02));
  name(0, 0, 0.07, lit(6.6, 1.05, 0.55));

  // --- lamps and small things
  for (const u of [-2.6, 2.6]) {
    F.sb(u - 0.68, u + 0.68, 3.5, 3.57, PORCH + 0.065, PORCH + 0.15, [0.55, 0.55, 0.55], 0.015, 'k');
    F.bx(u - 0.65, u + 0.65, 3.44, 3.49, PORCH + 0.09, PORCH + 0.14, lit(6.5, 7.2, 7.6), '');
  }
  for (const u of [-5.3, -0.9, 0.9, 5.3]) F.bx(u - 0.14, u + 0.14, E1 - 0.125, E1 - 0.095, PORCH + 0.15, PORCH + 0.35, lit(1.5, 1.05, 0.5), 't'); // prettier-ignore
  for (const u of [-9.1, 9.1, 12.2]) F.bx(u - 0.6, u + 0.6, 3.16, 3.21, 2.1, 2.15, COOL, '');
  ticketMachine(F, 8.35, 0.015, WALL + 0.5);
  ticketMachine(F, 11.35, 0.015, WALL + 0.5);
  const NB = lit(0.03, 0.05, 0.3);
  // the notice on the left black pillar, and the sign of the machines
  F.sb(-1.95, -0.75, 1.55, 2.4, WALL + 0.02, WALL + 0.07, [0.05, 0.06, 0.2], 0.015, 'k');
  F.f(-1.93, -0.77, 1.57, 2.38, WALL + 0.084, NB);
  for (const [k, v, s] of [
    ['rail1', 2.2, 0.15],
    ['rail2', 2.0, 0.15],
    ['rail1E', 1.82, 0.12],
    ['rail2E', 1.67, 0.12],
  ])
    near(F, ctx).txt(k, -1.35, v, WALL + 0.1, s, INKW, { fit: 1.05 });
  W.sb(3.2, 4.1, 2.02, 2.38, 0.09, 0.12, [0.05, 0.06, 0.2], 0.01, 'k');
  W.f(3.22, 4.08, 2.04, 2.36, 0.134, NB);
  near(W, ctx).txt('rail3', 3.65, 2.22, 0.15, 0.14, INKW, { fit: 0.76 });
  near(W, ctx).txt('rail3E', 3.65, 2.07, 0.15, 0.15, INKW, { fit: 0.76 });
  // sheets of paper on the pillars, yellow and white
  for (const [u, v, w, hw, h, t] of [
    [-2.55, 1.95, PORCH + 0.02, 0.13, 0.33, [0.75, 0.56, 0.04]],
    [-2.55, 1.56, PORCH + 0.02, 0.13, 0.33, WHITE],
    [2.55, 1.95, PORCH + 0.02, 0.11, 0.3, [0.75, 0.56, 0.04]],
    [1.35, 1.5, WALL + 0.014, 0.15, 0.42, WHITE],
    [-10.3, 1.2, WALL + 0.02, 0.36, 1.05, [0.6, 0.4, 0.05]],
  ])
    F.f(u - hw, u + hw, v, v + h, w, t);
  // the white pickets at the right end, the barrier in yellow and red at the left
  for (let i = 0; i < 15; i++) {
    const u = L + 0.75 + i * 0.17,
      y = gr(u, 3.2);
    G.bx(u, u + 0.085, y, y + 0.92, 3.18, 3.21, [0.6, 0.59, 0.55], 'bt');
    G.tri([u, y + 0.92, 3.21], [u + 0.085, y + 0.92, 3.21], [u + 0.042, y + 1.0, 3.2], [0.6, 0.59, 0.55]);
  }
  for (const v of [0.28, 0.68]) G.bx(L + 0.6, L + 3.3, gr(L + 2, 3.2) + v, gr(L + 2, 3.2) + v + 0.07, 3.13, 3.17, [0.55, 0.54, 0.5], ''); // prettier-ignore
  for (let i = 0; i < 6; i++) {
    const u = -L - 3.4 + i * 0.5,
      y = gr(-L - 2, 4.2);
    G.tube([[u, y + 0.62, 4.2, 0.04], [u + 0.5, y + 0.62, 4.2, 0.04]], 6, i % 2 ? [0.55, 0.03, 0.02] : [0.7, 0.45, 0.03]); // prettier-ignore
    if (i % 2 === 0) G.tube([[u + 0.25, y - 0.1, 4.2, 0.04], [u + 0.25, y + 0.6, 4.2, 0.04]], 6, [0.7, 0.45, 0.03]); // prettier-ignore
  }

  // --- people come and go
  const who = (k, u, w, a, on = true) => {
    const p = F.P(u, 0, w);
    ctx.prop(k, p[0], p[2], F.h + a, 1, ctx.rnd(), on ? F.o[1] + 0.02 : ctx.y(p[0], p[2]) + 0.05);
  };
  who('person2', -0.3, 2.6, 0.2);
  who('person1', 0.35, -0.9, PI);
  who('person4', 5.9, WALL + 0.55, -0.3);
  who('person3', 1.6, 8.3, PI + 0.3, false);
  who('person5', 2.5, 8.6, PI + 0.1, false);

  // --- what one cannot drive through
  wallOf(F, ctx, -L, WALL, -HALL, WALL);
  wallOf(F, ctx, HALL, WALL, L, WALL);
  for (const s of [-1, 1]) {
    wallOf(F, ctx, s * L, WALL, s * L, BACK);
    wallOf(F, ctx, s * HALL, WALL, s * HALL, BACK);
    wallOf(F, ctx, s * HALL, BACK, s * L, BACK);
  }

  // --- light: white from the tubes, red from the letters onto the canopy
  glowAt(F, ctx, -2.6, 2.9, PORCH + 1.3, [46, 52, 56], 11);
  glowAt(F, ctx, 2.6, 2.9, PORCH + 1.3, [46, 52, 56], 11);
  for (const u of [-9.5, 9.5]) glowAt(F, ctx, u, 2.5, 2.7, [26, 28, 27], 8);
  glowAt(F, ctx, 0, 2.5, -0.4, [44, 46, 44], 8);
  glowAt(F, ctx, 0, 2.9, -7.8, [26, 30, 30], 9);
  glowAt(F, ctx, -0.6, 5.2, BW + 1.5, [70, 4, 2], 7);
  glowAt(F, ctx, 3.6, B1 + 0.2, BW + 1.2, [26, 28, 30], 7);
}
