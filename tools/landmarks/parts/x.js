// ===== Lal Mahal: the house where Shivaji grew up, built anew in 1988 on a part of its old ground, south-east of Shaniwar Wada =====
// The footprint is OSM way 217271041, its plot way 217271037. Seen from the west: u = south, w = west. Wall of basalt with slits all round, and two horsemen of bronze in the yard.
const LAL = {
  WHITE: [0.5, 0.46, 0.4],
  RED: [0.135, 0.034, 0.025],
  POST: [0.15, 0.078, 0.042],
  LEAF: [0.17, 0.09, 0.045],
  STONE: [0.15, 0.137, 0.12],
  TILE: [0.36, 0.14, 0.075],
  IRON: [0.085, 0.022, 0.02],
  COPPER: [0.21, 0.092, 0.044],
};
// the maroon field in every bay: straight sides, a neck, and a head of scallops that ends in a point. Counter-clockwise from its foot, u from the middle
const foil = (u, v0, H) => {
  const k = H / 3.52,
    head = [[0.56, 2.36], [0.71, 2.72], [0.66, 3.05], [0.45, 3.28], [0.17, 3.42], [0, 3.52]], // prettier-ignore
    side = [[0.72, 0], [0.72, 2.18], [0.66, 2.31], head[0]]; // prettier-ignore
  head.slice(1).forEach(([a, b], i) => {
    const [x, y] = head[i],
      L = Math.hypot(a - x, b - y);
    for (let j = 1; j <= 3; j++) {
      const t = j / 3,
        out = j < 3 ? Math.sin(t * PI) * 0.2 * L : 0;
      side.push([lerp(x, a, t) + ((b - y) / L) * out, lerp(y, b, t) - ((a - x) / L) * out]);
    }
  });
  const right = side.map(([a, b]) => [u + a, v0 + b * k]);
  return [...right, ...right.slice(0, -1).reverse().map(([a, b]) => [2 * u - a, b])]; // prettier-ignore
};
// what closes an outline p towards the wall behind it
const rimOf = (P, p, w, d, t) => p.forEach((a, i) => P.q([...a, w], [...p[(i + 1) % p.length], w], [...p[(i + 1) % p.length], w - d], [...a, w - d], t)); // prettier-ignore
// one of these fields with its two shutters of wood and the small lattice above them; lamp: light behind the lattice
const lalBay = (F, ctx, u, v0, H, lamp) => {
  const P = stone(F, ctx, 'painted'),
    N = near(F, ctx),
    p = foil(u, v0, H),
    d = 0.09,
    { RED, LEAF } = LAL,
    [s0, s1, c] = [v0 + 0.42, v0 + H * 0.57, v0 + H * 0.69];
  P.poly(p, -d, RED);
  rimOf(P, p, 0, d, mul(RED, 0.8));
  F.sb(u - 0.52, u + 0.52, s0 - 0.07, s1 + 0.07, -d, -0.02, mul(LEAF, 0.75), 0.015, 'kb');
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * 0.02, s * 0.46), Math.max(s * 0.02, s * 0.46)].map((q) => q + u);
    F.sb(a, b, s0, s1, -0.03, 0.02, LEAF, 0.012, 'kb');
    for (const [e, f] of [[0.06, 0.47], [0.53, 0.94]]) N.sb(a + 0.07, b - 0.07, lerp(s0, s1, e), lerp(s0, s1, f), 0.01, 0.034, mul(LEAF, 1.25), 0.01, 'kb'); // prettier-ignore
  }
  F.sb(u - 0.21, u + 0.21, c - 0.21, c + 0.21, -d, -0.01, mul(LEAF, 0.8), 0.015, 'kb');
  F.f(u - 0.13, u + 0.13, c - 0.13, c + 0.13, -0.005, lamp ?? DARK);
  for (const k of [-0.045, 0.045]) {
    N.f(u + k - 0.01, u + k + 0.01, c - 0.13, c + 0.13, 0.002, LEAF);
    N.f(u - 0.13, u + 0.13, c + k - 0.01, c + k + 0.01, 0.002, LEAF);
  }
};
// one storey of white wall: bays at us, other holes, and the posts of wood between them
const lalWall = (F, ctx, u0, u1, v0, v1, us, H, posts, { holes = [], foot, lamps = 0 } = {}) => {
  const P = stone(F, ctx, 'painted');
  P.poly([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], 0, LAL.WHITE, [...us.map((u) => foil(u, v0 + 0.12, H)), ...holes]); // prettier-ignore
  us.forEach((u, i) => lalBay(F, ctx, u, v0 + 0.12, H, (lamps >> i) & 1 ? lit(1.5, 0.8, 0.28) : undefined));
  for (const u of posts) {
    F.sb(u - 0.14, u + 0.14, v0, v1, -0.02, 0.1, mul(LAL.POST, 0.8 + 0.4 * ctx.rnd()), 0.025, 'kbt');
    if (foot) stone(F, ctx, 'slabs').loft([[v0, 0.24, 0.17, 0.03, u], [v0 + 0.2, 0.22, 0.16, 0.03, u], [v0 + 0.34, 0.15, 0.12, 0.03, u]], mul(LAL.STONE, 1.4), 2, 't'); // prettier-ignore
  }
};
// courses that step out round a whole block, a and b: half its sides; prof: [[height, how far out], ...]
const beltOf = (M, a, b, prof, t) => prof.slice(1).forEach(([v, k], i) => M.loft([[prof[i][0], a + prof[i][1], b + prof[i][1], 0.03], [v, a + k, b + k, 0.03]], t, 1)); // prettier-ignore
const LAL_BELT = [[0, 0], [0, 0.12], [0.16, 0.13], [0.17, 0.24], [0.35, 0.26], [0.36, 0.38], [0.62, 0.42], [0.68, 0.36], [0.72, 0]]; // prettier-ignore
// roof of clay tiles round a block: from the eaves (out metres before the wall) up to a flat top
const lalRoof = (M, a, b, v0, v1, out, run, ctx) => {
  const { TILE, POST } = LAL;
  for (const [turn, h, d] of [
    [0, a, b],
    [PI, a, b],
    [PI / 2, b, a],
    [-PI / 2, b, a],
  ]) {
    const f = M.at(0, 0, 0, turn),
      e = h + out;
    ribbed(f, -e, e, [v0, d + out], [v1, d + out - run], run, run, () => mul(TILE, 0.72 + 0.5 * ctx.rnd()), 0.3); // prettier-ignore
    f.q([-h, v0 - 0.02, d], [h, v0 - 0.02, d], [e, v0 - 0.2, d + out], [-e, v0 - 0.2, d + out], mul(POST, 0.55));
    f.q([-e, v0 - 0.22, d + out], [e, v0 - 0.22, d + out], [e, v0 + 0.03, d + out + 0.03], [-e, v0 + 0.03, d + out + 0.03], POST); // prettier-ignore
    roofCap(f, [e, v0 + 0.05, d + out], [e - run, v1 + 0.05, d + out - run], TILE, 0.1);
    roofCap(f, [-(e - run), v1 + 0.05, d + out - run], [e - run, v1 + 0.05, d + out - run], mul(TILE, 0.5), 0.08);
  }
  const [x, y] = [a + out - run, b + out - run];
  M.q([-x, v1, y], [x, v1, y], [x, v1, -y], [-x, v1, -y], mul(LAL.RED, 0.7));
};
// low round dome of maroon plaster with a finial
const lalDome = (F, ctx, u, v, w, r) => {
  const P = stone(F, ctx, 'painted'),
    t = [0.27, 0.075, 0.05];
  P.lathe(u, w, [[r * 1.16, v - 0.05], [r * 1.2, v + 0.04], [r * 1.2, v + 0.14], [r, v + 0.2]], 24, mul(t, 0.7)); // prettier-ignore
  P.lathe(u, w, range(9, (i) => [Math.cos((i / 8) * (PI / 2)) * r, v + 0.2 + Math.sin((i / 8) * (PI / 2)) * r * 0.68]), 24, t); // prettier-ignore
  F.lathe(
    u,
    w,
    [
      [r * 0.3, v + 0.17 + r * 0.66],
      [r * 0.26, v + 0.27 + r * 0.68],
      [0.08, v + 0.3 + r * 0.68],
    ],
    14,
    t,
  );
  kalash(F, u, w, v + 0.27 + r * 0.68, 0.42, [0.34, 0.27, 0.13]);
};
// a balcony on corbels of maroon plaster, its white underside, four posts of wood and a small tiled roof of its own
const lalBalcony = (F, ctx, c) => {
  const f = F.at(c, 0, 0),
    P = stone(f, ctx, 'painted'),
    N = near(f, ctx),
    { RED, WHITE, POST, TILE, LEAF } = LAL,
    V = 6.62;
  for (const [v0, v1, a, w] of [[5.92, 6.12, 1.76, 1.02], [6.12, 6.36, 1.94, 1.2], [6.36, V, 2.12, 1.38]]) P.sb(-a, a, v0, v1, -0.1, w, RED, 0.03, 'k'); // prettier-ignore
  P.q([-1.7, 4.75, 0.01], [1.7, 4.75, 0.01], [1.7, 5.93, 0.96], [-1.7, 5.93, 0.96], mul(WHITE, 0.9), WHITE);
  for (const s of [-1, 1]) {
    const a = [s * 1.7, 4.75, 0.01],
      b = [s * 1.7, 5.93, 0.96],
      d = [s * 1.7, 5.93, 0];
    s > 0 ? P.tri(a, d, b, WHITE) : P.tri(a, b, d, WHITE);
    P.sb(s * 1.45 - 0.13, s * 1.45 + 0.13, 5.35, 5.93, 0.3, 0.98, WHITE, 0.03, 'kt');
  }
  // rail, posts, beam
  for (const v of [V + 0.05, V + 0.3]) {
    f.bx(-1.9, 1.9, v, v + 0.09, 1.18, 1.27, POST, '');
    for (const s of [-1, 1]) f.bx(s * 1.92 - 0.045, s * 1.92 + 0.045, v, v + 0.09, 0, 1.2, POST, '');
  }
  for (const s of [-1, 1]) {
    f.sb(s * 1.92 - 0.14, s * 1.92 + 0.14, V, 8.8, 1.08, 1.36, mul(POST, 0.8), 0.025, 'b');
    f.sb(s * 1.92 - 0.18, s * 1.92 + 0.18, V, V + 0.72, 1.04, 1.4, LEAF, 0.025, 'b');
    f.sb(s * 0.66 - 0.07, s * 0.66 + 0.07, V, 8.8, 1.15, 1.29, POST, 0.015, 'b');
    f.sb(s * 1.92 - 0.08, s * 1.92 + 0.08, V, 8.8, 0, 0.14, POST, 0.015, 'b');
    for (const v of [7.3, 8]) N.bx(s * 1.92 - 0.02, s * 1.92 + 0.02, v, v + 0.04, 0.1, 1.1, POST, '');
  }
  f.sb(-2.06, 2.06, 8.72, 8.92, 1.06, 1.38, mul(POST, 0.8), 0.02, '');
  // the roof, and the broad board along its eaves
  const [E, B, top] = [2.45, 1.95, 9.42];
  ribbed(f, -E, E, [8.95, B], [top, 0.6], 1.35, 1.35, () => mul(TILE, 0.7 + 0.5 * ctx.rnd()), 0.3);
  f.sb(-E, E, 8.72, 8.98, B - 0.06, B + 0.02, POST, 0.015, '');
  f.q([-E, 8.8, 0], [E, 8.8, 0], [E, 8.74, B], [-E, 8.74, B], mul(POST, 0.5));
  for (const s of [-1, 1]) {
    const e = f.at(0, 0, 0, (-s * PI) / 2),
      tone = () => mul(TILE, 0.7 + 0.5 * ctx.rnd());
    s > 0 ? ribbed(e, -B, 0, [8.95, E], [top, E - 1.35], 1.35, 0, tone, 0.3) : ribbed(e, 0, B, [8.95, E], [top, E - 1.35], 0, 1.35, tone, 0.3); // prettier-ignore
    e.sb(s > 0 ? -B : 0, s > 0 ? 0 : B, 8.72, 8.98, E - 0.06, E + 0.02, POST, 0.015, '');
    roofCap(f, [s * E, 9, B], [s * (E - 1.35), top + 0.05, 0.6], TILE, 0.08);
  }
  // the door behind it, and a red lantern
  const q = foil(0, V - 0.02, 2.12).map(([a, b]) => [a * 0.72, b]);
  f.poly(q, 0.012, lit(0.34, 0.17, 0.06));
  rimOf(P, q, 0.05, 0.05, mul(WHITE, 0.8));
  f.tube([[0, 8.75, 0.75, 0.008], [0, 8.42, 0.75, 0.008]], 3, BLACK); // prettier-ignore
  f.lathe(
    0,
    0.75,
    [
      [0.03, 8.02],
      [0.1, 8.08],
      [0.13, 8.22],
      [0.1, 8.36],
      [0.03, 8.42],
    ],
    10,
    lit(1.9, 0.32, 0.12),
  );
  glowAt(f, ctx, 0, 8, 0.8, [17, 9.5, 5], 6);
};
// the wall round the plot. pts: [x, z], the street on the right-hand side on the way; top: how high above the ground; slits: none with 0
const lalYard = (g, ctx, pts, top = 3, slits = 1.45) => {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [[x0, z0], [x1, z1]] = [pts[i], pts[i + 1]],
      L = Math.hypot(x1 - x0, z1 - z0),
      f = new Fr(g, x0, ctx.y(x0, z0), z0, Math.atan2(x1 - x0, z0 - z1), ctx.rnd),
      S = stone(f, ctx, 'basalt', 0),
      { STONE } = LAL,
      up = footing(f, ctx, L),
      T = (u) => top + (up * u) / L,
      D = 0.46,
      n = slits ? Math.max(0, Math.round(L / slits)) : 0,
      at = range(n, (j) => ((j + 0.5) * L) / n).filter((u) => u > 0.3 && u < L - 0.3),
      cut = at.map((u) => [[u - 0.1, T(u) - 1.05], [u + 0.1, T(u) - 1.05], [u + 0.1, T(u) - 0.3], [u - 0.1, T(u) - 0.3]]); // prettier-ignore
    S.poly([[0, -1.2], [L, up - 1.2], [L, T(L) - 0.05], [0, T(0) - 0.05]], 0, STONE, cut); // prettier-ignore
    S.q([0, T(0) - 0.05, 0], [L, T(L) - 0.05, 0], [L, T(L), -0.05], [0, T(0), -0.05], mul(STONE, 1.15));
    S.q([0, T(0), -0.05], [L, T(L), -0.05], [L, T(L), -D], [0, T(0), -D], mul(STONE, 1.1));
    S.q([L, up - 1.2, -D], [0, -1.2, -D], [0, T(0), -D], [L, T(L), -D], mul(STONE, 0.9));
    S.q([0, -1.2, -D], [0, -1.2, 0], [0, T(0), 0], [0, T(0), -D], STONE);
    S.q([L, up - 1.2, 0], [L, up - 1.2, -D], [L, T(L), -D], [L, T(L), 0], STONE);
    cut.forEach((p, j) => {
      // a small lamp in the head of each slit shines down its back
      rimOf(S, p, 0, 0.3, STONE);
      f.f(p[0][0], p[1][0], p[0][1], p[2][1], -0.3, lit(0.05, 0.02, 0.006), lit(1.1, 0.5, 0.15));
      near(f, ctx).sb(at[j] - 0.04, at[j] + 0.04, p[2][1] - 0.07, p[2][1], -0.2, -0.08, lit(7, 4, 1.5), 0.01, 't');
    });
    wallOf(f, ctx, 0, -D / 2, L, -D / 2);
  }
};
let mavlaCache = null;
// a rider of the Mavals on a horse that stands on all fours, sword in hand (mavla.mjs); S: 1 is life size
const mavla = (F, ctx, S) => {
  const { COPPER } = LAL,
    fig = (mavlaCache ??= [
      unpackFigure(MAVLA_HORSE, S / 0.47),
      unpackFigure(MAVLA_RIDER, S * 1.12),
      unpackFigure(MAVLA_HEAD, S * 1.12),
    ]),
    R = F.at(0, 0.51 * S, 0),
    hk = (p) => p.map((v) => v * S),
    rk = (p) => p.map((v) => v * S * 1.12);
  placeFigure(F, fig[0], COPPER);
  placeFigure(R, fig[1], COPPER);
  placeFigure(R, fig[2], COPPER);
  for (const s of [-1, 1]) {
    pipe(F, [[s * 0.055 - 0.034, 1.49, 1.2], [s * 0.15 - 0.03, 1.6, 0.92], [s * 0.19 + 0.01, 1.7, 0.66], [0.112 + s * 0.02, 1.7, 0.33]].map(hk), 0.014, BLACK, 4); // prettier-ignore
    pipe(R, [rk([s * 0.335, 0.62, 0.17]), rk([s * 0.41, 0.36, 0.13]), rk([s * 0.41, 0.17, 0.13])], 0.016, mul(COPPER, 0.6), 4); // prettier-ignore
    pipe(R, [rk([s * 0.41, 0.17, 0.13]), rk([s * 0.3, 0.17, 0.13])], 0.02, mul(COPPER, 0.6), 4);
  }
  // the sword in his right hand, its curved blade pointing at the ground
  const n = 6,
    p = (i) => [-0.447 - 0.02 * (i / n), 0.9 - 0.7 * (i / n), 0.14 + 0.03 * (i / n) - 0.2 * (i / n) ** 2],
    wide = [0.02, 0.023, 0.024, 0.025, 0.025, 0.018, 0.002],
    t = [0.42, 0.3, 0.2];
  for (let i = 0; i < n; i++)
    for (const s of [-1, 1]) {
      const o = (j, k) => rk([p(j)[0] + s * 0.005, p(j)[1], p(j)[2] + k * wide[j]]),
        q = [o(i, -1), o(i, 1), o(i + 1, 1), o(i + 1, -1)];
      R.q(...(s < 0 ? q : q.reverse()), t);
    }
  pipe(R, [rk([-0.445, 0.99, 0.14]), rk([-0.447, 0.88, 0.14])], 0.024, COPPER, 5);
  pipe(R, [rk([-0.447, 0.885, 0.08]), rk([-0.447, 0.885, 0.2])], 0.018, COPPER, 4);
  R.ball(...rk([-0.445, 1, 0.14]), 0.055, COPPER, 7, 0.45);
};
function lalmahal(g, l, ctx) {
  const F = frame(g, l, ctx),
    { WHITE, RED, POST, LEAF, STONE, IRON } = LAL,
    FL = 1,
    W = F.at(3.1, 0, 8.9), // the front, to the west
    S = F.at(9, 0, -0.15, -PI / 2), // the long side on Ganesh Path
    M = F.at(3.1, 0, -0.15), // the middle of the main block: 11.8 x 18.1 m
    T = F.at(-6.3, 0, -2.1), // and of the lower wing to the north: 7 x 14.2 m
    paint = (f) => stone(f, ctx, 'painted');
  // --- the plinth and the courses between the storeys
  for (const [m, a, b, tops] of [
    [M, 5.9, 9.05, [5.6]],
    [T, 3.5, 7.1, [5.1, 8.75]],
  ]) {
    const P = paint(m);
    beltOf(P, a, b, [[-1.6, 0.22], [-0.1, 0.22], [0.02, 0.1], [0.68, 0.1], [0.7, 0.22], [0.94, 0.24], [FL - 0.012, 0.18], [FL, 0]], RED); // prettier-ignore
    for (const v of tops) beltOf(P, a, b, LAL_BELT.map(([y, k]) => [v + y, k]), RED); // prettier-ignore
  }
  // --- the front
  const door = [[-0.95, FL], [0.95, FL], [0.95, 3.68], [-0.95, 3.68]]; // prettier-ignore
  lalWall(W, ctx, -5.9, 5.9, FL, 5.62, [-4.72, -2.72, 2.72, 4.72], 3.45, [-5.76, -3.72, 3.72, 5.76], { holes: [door], foot: 1 }); // prettier-ignore
  lalWall(W, ctx, -5.9, 5.9, 6.3, 9.75, [-4.72, -2.9, 2.9, 4.72], 3.1, [-5.76, -3.81, 3.81, 5.76], { lamps: 9 });
  lalBalcony(W, ctx, 0);
  // the maroon field round a door: two torches; on the front also its name, the seal and two shields
  const field = (f, v1, hole) => {
    const P = paint(f);
    P.poly([[-1.86, FL], [1.86, FL], [1.86, v1], [-1.86, v1]], 0.03, RED, [hole]); // prettier-ignore
    for (const s of [-1, 1]) {
      const e = f.at(s * 1.35, 0, 0.12);
      P.q(...(s > 0 ? [[1.86, FL, 0.03], [1.86, FL, 0], [1.86, v1, 0], [1.86, v1, 0.03]] : [[-1.86, FL, 0], [-1.86, FL, 0.03], [-1.86, v1, 0.03], [-1.86, v1, 0]]), RED); // prettier-ignore
      e.lathe(
        0,
        0,
        [
          [0.02, 3.1],
          [0.035, 3.5],
          [0.07, 3.72],
          [0.085, 3.8],
          [0.05, 3.82],
        ],
        8,
        [0.3, 0.2, 0.08],
      );
      e.lathe(
        0,
        0,
        [
          [0.045, 3.82],
          [0.07, 3.9],
          [0.05, 4.02],
          [0, 4.14],
        ],
        8,
        lit(8, 4.2, 1.3),
      );
      near(e, ctx).bx(-0.02, 0.02, 3.45, 3.5, -0.1, 0, BLACK, '');
    }
  };
  field(W, 4.68, door);
  {
    // the hall behind the open door: warm walls, a chandelier
    const d = 2.4,
      dim = lit(0.16, 0.085, 0.035),
      far = lit(0.3, 0.16, 0.06);
    W.f(-0.95, 0.95, FL, 3.68, -d, far, dim);
    W.q([-0.95, FL, 0.03], [-0.95, FL, -d], [-0.95, 3.68, -d], [-0.95, 3.68, 0.03], dim);
    W.q([0.95, FL, -d], [0.95, FL, 0.03], [0.95, 3.68, 0.03], [0.95, 3.68, -d], dim);
    W.q([-0.95, FL, 0], [0.95, FL, 0], [0.95, FL, -d], [-0.95, FL, -d], lit(0.12, 0.07, 0.035));
    W.q([-0.95, 3.68, -d], [0.95, 3.68, -d], [0.95, 3.68, 0.03], [-0.95, 3.68, 0.03], dim);
    for (const r of [0.34, 0.2]) for (let i = 0; i < (r > 0.3 ? 8 : 5); i++) near(W, ctx).ball(Math.cos((i / (r > 0.3 ? 8 : 5)) * 2 * PI) * r, r > 0.3 ? 3.2 : 3.34, -1.2 + Math.sin((i / (r > 0.3 ? 8 : 5)) * 2 * PI) * r, 0.05, lit(6, 3.6, 1.4), 6); // prettier-ignore
    W.lathe(
      0,
      -1.2,
      [
        [0.02, 3.05],
        [0.08, 3.12],
        [0.03, 3.25],
        [0.02, 3.68],
      ],
      7,
      [0.35, 0.22, 0.07],
    );
    for (const s of [-1, 1]) W.sb(s * 1.02 - 0.09, s * 1.02 + 0.09, FL, 3.84, -0.05, 0.13, LEAF, 0.02, 'kb');
    W.sb(-1.11, 1.11, 3.68, 3.85, -0.05, 0.14, LEAF, 0.02, 'k');
    const oct = (r) => range(8, (i) => [Math.cos(((i + 0.5) / 8) * 2 * PI) * r, 4.45 + Math.sin(((i + 0.5) / 8) * 2 * PI) * r]); // prettier-ignore
    W.poly(oct(0.17), 0.07, [0.5, 0.42, 0.26]);
    rimOf(W, oct(0.17).reverse(), 0.07, 0.04, [0.3, 0.24, 0.14]);
    W.poly(oct(0.135), 0.076, [0.05, 0.035, 0.025]);
    W.txt('lal1', 0, 3.96, 0.1, 0.44, lit(1.5, 0.24, 0.03), { fit: 2.05 });
    W.txt('lal1', 0.008, 3.95, 0.06, 0.44, [0.25, 0.04, 0.01], { fit: 2.05 });
    for (const s of [-1, 1]) {
      // shield and crossed swords in relief, on a foot of stone
      const e = W.at(s * 1.55, 1.62, 0.03);
      paint(e).sb(-0.27, 0.27, -0.27, 0.27, 0, 0.06, mul(RED, 0.8), 0.02, 'k');
      for (const k of [-1, 1]) near(e, ctx).bar([-0.2 * k, -0.2], [0.2 * k, 0.2], 0.03, 0.06, 0.085, mul(RED, 1.9));
      boss(e, 0, 0, [[0.14, 0.06], [0.12, 0.1], [0.05, 0.12], [0, 0.14]], 14, mul(RED, 1.5)); // prettier-ignore
      paint(W).loft([[FL, 0.42, 0.2, 0.03, s * 1.55], [FL + 0.16, 0.38, 0.17, 0.03, s * 1.55], [FL + 0.3, 0.3, 0.11, 0.03, s * 1.55]], RED, 2, 't'); // prettier-ignore
    }
    glowAt(W, ctx, 0, 3, 1.1, [32, 19, 8], 9);
  }
  // steps of grey stone up to it, and two low ones before the yard
  range(9, (i) => slab(W, ctx, 'slabs', -2.5 - i * 0.13, 2.5 + i * 0.13, -1.6, FL - 0.02 - i * 0.18, 0.1, 1.5 + i * 0.32, mul(STONE, 1.5 + 0.25 * (i % 2)), 0.03, 'bk')); // prettier-ignore
  // --- the side on Ganesh Path
  const south = [-8.05, -6.05, 0.15, 2.15, 4.15, 6.15, 8.05],
    low = foil(-3, FL, 2.7).map(([u, v]) => [-3 + (u + 3) * 0.9, v]);
  lalWall(S, ctx, -9.05, 9.05, FL, 5.62, south, 3.45, [-8.91, -7.05, -5.05, -0.95, 1.15, 3.15, 5.15, 7.1, 8.91], { holes: [low] }); // prettier-ignore
  lalWall(S, ctx, -9.05, 9.05, 6.3, 9.75, [-8.05, -6.05, 0.15, 2.15, 8.1], 3.1, [-8.91, -7.05, -5.2, -0.85, 1.15, 3, 7.25, 8.91], { lamps: 20 }); // prettier-ignore
  lalBalcony(S, ctx, -3);
  lalBalcony(S, ctx, 5.1);
  field(
    S.at(-3, 0, 0),
    4.68,
    low.map(([u, v]) => [u + 3, v]),
  );
  S.poly(low, -0.3, lit(0.3, 0.15, 0.055));
  rimOf(S, low, 0.03, 0.33, mul(LEAF, 0.8));
  for (const s of [-1, 1]) S.at(-3 + s * 0.72, 0, 0.03, s * 1.1).sb(s > 0 ? 0 : -0.62, s > 0 ? 0.62 : 0, FL, 3.3, 0, 0.05, LEAF, 0.015, 'b'); // prettier-ignore
  range(5, (i) => slab(S, ctx, 'slabs', -4.2, -1.8, -1, FL - 0.02 - i * 0.18, 0.1, 0.5 + i * 0.28, mul(STONE, 1.6), 0.03, 'bk')); // prettier-ignore
  // --- the two sides that no picture shows stay plain
  for (const [f, a, v] of [
    [F.at(3.1, 0, -9.2, PI), 5.9, [FL, 9.75]],
    [F.at(-6.3, 0, -9.2, PI), 3.5, [FL, 8.8]],
    [F.at(-9.8, 0, -2.1, PI / 2), 7.1, [FL, 8.8]],
    [F.at(-2.8, 0, -0.15, PI / 2), 9.05, [5, 9.75]],
  ]) {
    // prettier-ignore
    paint(f).f(-a, a, v[0], v[1], 0, WHITE);
    for (const u of [-1, -0.5, 0, 0.5, 1]) f.sb(u * (a - 0.14) - 0.14, u * (a - 0.14) + 0.14, v[0], v[1], -0.02, 0.1, POST, 0.025, 'kbt'); // prettier-ignore
  }
  paint(F.at(-2.8, 0, 6.95, PI / 2)).f(-1.95, 1.95, FL, 5.1, 0, WHITE); // where the front stands before the wing
  // --- the wing: two bays on each floor, a third floor only above its front, and the eight-sided room with the dome
  {
    const f = F.at(-6.3, 0, 5);
    lalWall(f, ctx, -3.5, 3.5, FL, 5.15, [-1.75, 1.75], 3.3, [-3.36, 0, 3.36], { foot: 1 });
    lalWall(f, ctx, -3.5, 3.5, 5.8, 8.8, [-1.75, 1.75], 2.75, [-3.36, 0, 3.36], { lamps: 2 });
    paint(T).q([-3.5, 9.46, 7.1], [3.5, 9.46, 7.1], [3.5, 9.46, -7.1], [-3.5, 9.46, -7.1], mul(RED, 0.6));
    const m = F.at(-6.3, 0, 1.9);
    for (const [turn, a, d] of [
      [0, 3.3, 3],
      [PI, 3.3, 3],
      [PI / 2, 3, 3.3],
      [-PI / 2, 3, 3.3],
    ]) {
      // prettier-ignore
      const e = m.at(0, 0, 0, turn),
        o = e.at(0, 0, d);
      paint(o).f(-a, a, 9.4, 11.6, 0, WHITE);
      for (const u of [-1, 0, 1]) o.sb(u * (a - 0.13) - 0.13, u * (a - 0.13) + 0.13, 9.4, 11.6, -0.02, 0.09, POST, 0.025, 'kbt'); // prettier-ignore
      if (turn === PI) continue;
      for (const u of [-1.6, 1.6]) {
        o.sb(u - 0.42, u + 0.42, 9.62, 10.85, -0.02, 0.05, LEAF, 0.015, 'k');
        o.sb(u - 0.03, u + 0.03, 9.66, 10.81, 0.03, 0.07, mul(LEAF, 0.7), 0.01, 'kb');
        o.sb(u - 0.16, u + 0.16, 11.0, 11.3, -0.02, 0.05, LEAF, 0.015, 'k');
        o.f(u - 0.1, u + 0.1, 11.06, 11.24, 0.056, DARK);
      }
    }
    beltOf(paint(m), 3.3, 3, LAL_BELT.map(([y, k]) => [11.55 + y * 0.8, k * 1.1]), RED); // prettier-ignore
    const P = paint(m);
    P.q([-3.3, 12.13, 3], [3.3, 12.13, 3], [3.3, 12.13, -3], [-3.3, 12.13, -3], mul(RED, 0.6));
    for (let i = 0; i < 8; i++) {
      const e = m.at(0, 0, 0, (i * PI) / 4),
        r = 2.05,
        a = r * Math.tan(PI / 8);
      paint(e).f(-a, a, 12.1, 14.1, r, mul(RED, 1.1));
      e.sb(-0.6, 0.6, 12.75, 13.65, r - 0.03, r + 0.04, mul(RED, 0.6), 0.015, 'k');
      for (const u of [-0.37, 0, 0.37]) {
        e.f(u - 0.15, u + 0.15, 12.82, 13.58, r + 0.045, i % 3 ? [0.1, 0.085, 0.07] : lit(0.5, 0.27, 0.1));
      }
      const [A, B] = [2.95 * Math.tan(PI / 8), 2.95];
      e.q([-a, 14.1, r], [a, 14.1, r], [A, 13.86, B], [-A, 13.86, B], mul(POST, 0.5));
      paint(e).q([-A, 13.86, B], [A, 13.86, B], [A, 14.02, B + 0.02], [-A, 14.02, B + 0.02], RED);
      paint(e).q([-A, 14.02, B + 0.02], [A, 14.02, B + 0.02], [a * 1.06, 14.42, r * 1.06], [-a * 1.06, 14.42, r * 1.06], mul(RED, 1.2)); // prettier-ignore
    }
    lalDome(m, ctx, 0, 14.35, 0, 1.95);
    m.tube([[1.9, 12.1, -2.4, 0.05], [1.9, 20.5, -2.4, 0.03]], 7, [0.5, 0.5, 0.47]); // prettier-ignore
    glowAt(f, ctx, 0, 0.9, 3.4, [48, 30, 15], 13);
  }
  // --- the roof with its three small domes
  lalRoof(M, 5.9, 9.05, 9.75, 13.2, 1.5, 3.9, ctx);
  for (const [u, w] of [
    [1.9, 5],
    [1.9, -5],
    [-1.9, 5],
  ])
    lalDome(M, ctx, u, 13.2, w, 1.35);
  // --- two riders on blocks of stone, one on each side of the steps, looking at the gate
  for (const s of [-1, 1]) {
    const e = W.at(s * 3.25, 0, 8.2);
    slab(e, ctx, 'slabs', -0.72, 0.72, -1.6, 0.18, -1.5, 1.5, mul(STONE, 1.5), 0.05, 'b');
    mavla(e.at(0, 0.18, -0.1), ctx, 1.15);
    glowAt(W, ctx, s * 2.2, 0.5, 10.4, [20, 12.5, 6.5], 8);
    wallOf(e, ctx, -0.72, 1.5, 0.72, 1.5);
    glowAt(W, ctx, s * 4.6, 0.4, 4.6, [50, 32, 17], 13);
  }
  for (const u of [-7, 1.2, 7.4]) glowAt(S, ctx, u, 1.6, 1.55, [34, 21.5, 11.5], 11);
  // --- the wall: the niche with the name stands back between two ends of it, beside the way in
  const yard = (pts, top, slits) => lalYard(g, ctx, pts, top, slits),
    way = l.z + 3.1; // the middle of the steps
  yard([[1082.2, 186], [1055.1, 185.2]], 3.1, 0); // prettier-ignore
  yard([[1055.1, 185.2], [1055.1, 193.5]], 3.3); // prettier-ignore
  yard([[1055.1, 193.5], [1056.3, 193.5]], 3.3, 0); // prettier-ignore
  yard([[1056.3, 197], [1055.1, 197]], 3.3, 0); // prettier-ignore
  yard([[1055.1, 197], [1055.1, way - 1.6]], 3.3, 0); // prettier-ignore
  yard([[1055.1, way + 1.6], [1055.3, 202.6]], 3.3, 0); // prettier-ignore
  yard([[1055.3, 202.6], [1058, 204.5], [1062.3, 206.7], [1066.6, 208.2], [1072, 208.5], [1088, 208.4]], 3.1); // prettier-ignore
  yard([[1088, 207.5], [1089.4, 207.5]], 2.9); // prettier-ignore
  yard([[1092.4, 207.4], [1093.8, 207.4]], 2.9); // prettier-ignore
  yard([[1093.8, 207.75], [1105.4, 207.75]], 3.1); // prettier-ignore
  yard([[1105.4, 207.75], [1105.4, 187]], 2.9, 0); // prettier-ignore
  {
    const y = ctx.y(1056, 195.25),
      n = new Fr(g, 1056, y, 195.25, PI, ctx.rnd),
      B = stone(n, ctx, 'basalt', 0),
      a = range(17, (i) => {
        // round shoulders that meet in a point
        const k = (i / 16) * PI;
        return [0.66 * Math.cos(k), 2.28 + 0.5 * Math.sin(k) ** 0.8 + 0.13 * Math.max(0, 1 - Math.abs(Math.cos(k)) * 2)];
      }),
      q = [[-0.76, 1.3], [0.76, 1.3], [0.76, 2.12], [0.66, 2.2], ...a, [-0.66, 2.2], [-0.76, 2.12]]; // prettier-ignore
    B.poly([[-1.76, -1], [1.76, -1], [1.76, 3.5], [-1.76, 3.5]], 0, STONE, [q]); // prettier-ignore
    B.f(-0.8, 0.8, 1.25, 2.95, -0.2, mul(STONE, 1.15));
    rimOf(B, q, 0, 0.2, mul(STONE, 0.8));
    a.slice(1).forEach((p, i) => {
      const c = a[i],
        o = ([x, v]) => [x * 1.34, 2.2 + (v - 2.2) * 1.42, 0.012];
      B.q([...c, 0.012], [...p, 0.012], o(p), o(c), mul(STONE, i % 2 ? 1.35 : 1.15));
    });
    B.q([-1.76, 3.5, 0], [1.76, 3.5, 0], [1.76, 3.5, -0.46], [-1.76, 3.5, -0.46], STONE);
    // the seal of Shivaji: its verse is too small to read from a street, so the plate stays empty
    const plate = (r) => range(8, (i) => [Math.cos(((i + 0.5) / 8) * 2 * PI) * r, 2.52 + Math.sin(((i + 0.5) / 8) * 2 * PI) * r]); // prettier-ignore
    n.poly(plate(0.16), -0.13, [0.42, 0.06, 0.02]);
    rimOf(n, plate(0.16).reverse(), -0.13, 0.06, [0.3, 0.04, 0.015]);
    n.poly(plate(0.135), -0.125, [0.02, 0.02, 0.024]);
    for (const [key, v, size] of [
      ['lal2', 2.02, 0.44],
      ['lal3', 1.62, 0.44],
    ]) {
      // prettier-ignore
      n.txt(key, 0, v, -0.1, size, [0.75, 0.03, 0.025]);
      n.txt(key, 0.012, v - 0.012, -0.14, size, [0.2, 0.012, 0.01]);
    }
    near(n, ctx).sb(-0.06, 0.06, 2.72, 2.78, -0.16, -0.06, lit(6, 4, 2), 0.01, 't');
    glowAt(n, ctx, 0, 2.5, 1, [15, 9.5, 5], 5);
    wallOf(n, ctx, -1.76, -0.2, 1.76, -0.2);
  }
  // --- gates of iron bars, shut for the night: one before the steps, one on Ganesh Path
  for (const [x, z, h, hw] of [
    [1055.35, way, PI, 1.6],
    [1090.9, 207.3, PI / 2, 1.5],
  ]) {
    // prettier-ignore
    const f = frame(g, { x, z }, ctx, 0, h);
    leaves(f, ctx, hw, 2.05, IRON, 0.16, 0);
    wallOf(f, ctx, -hw, 0, hw, 0);
  }
}

// ===== Kasba Ganpati: the gramadaivat of Pune. The front of its wooden wada in the lane, two galleries of dark carved wood over the door =====
// The footprint is OSM way 1161954595. Seen from the lane, to the west: u = south. The god himself is not shown: behind the doors there is only warm light.
const KASBA = {
  WOOD: [0.045, 0.025, 0.019],
  WORN: [0.092, 0.045, 0.031],
  LIME: [0.5, 0.465, 0.4],
  BRICK: [0.17, 0.125, 0.1],
  TILE: [0.085, 0.052, 0.04],
  BRASS: [0.29, 0.175, 0.068],
  STONE: [0.17, 0.16, 0.145],
  MARI: [
    [0.95, 0.3, 0.01],
    [0.95, 0.52, 0.02],
  ],
};
// marigolds on a thread: pts, n of them, r: how large one is
const marigolds = (f, pts, n, r) => {
  for (let i = 0; i < n; i++) {
    const t = (i / n) * (pts.length - 1),
      a = Math.floor(t);
    f.ball(...range(3, (j) => lerp(pts[a][j], pts[a + 1][j], t - a)), r, KASBA.MARI[i % 7 < 4 ? 0 : 1], 5, 0.8, 3); // prettier-ignore
  }
};
// two leaves of a panelled door in their frame; n: panels one above the other
const kasbaDoor = (F, ctx, u, v, hw, h, w, n, t) => {
  const N = near(F, ctx);
  F.sb(u - hw - 0.1, u + hw + 0.1, v, v + h + 0.1, w - 0.1, w + 0.03, mul(t, 0.7), 0.015, 'kb');
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * 0.015, s * hw), Math.max(s * 0.015, s * hw)];
    F.sb(u + a, u + b, v, v + h, w, w + 0.06, t, 0.012, 'kb');
    for (let i = 0; i < n; i++) N.sb(u + a + 0.07, u + b - 0.07, v + (h * (i + 0.12)) / n, v + (h * (i + 0.88)) / n, w + 0.05, w + 0.085, mul(t, 1.35), 0.012, 'kb'); // prettier-ignore
  }
};
// turned balusters between two rails
const kasbaRail = (F, ctx, u0, u1, v, h, w, t) => {
  const N = near(F, ctx),
    n = Math.round((u1 - u0) / 0.135);
  F.sb(u0, u1, v + h - 0.1, v + h, w - 0.06, w + 0.06, t, 0.02, '');
  F.sb(u0, u1, v + 0.03, v + 0.11, w - 0.05, w + 0.05, t, 0.02, '');
  for (let i = 0; i < n; i++) N.lathe(lerp(u0, u1, (i + 0.5) / n), w, [[0.03, 0.1], [0.018, 0.26], [0.04, 0.42], [0.016, 0.62], [0.032, 0.9]].map(([r, y]) => [r, v + y * h]), 5, mul(t, 1.2)); // prettier-ignore
};
// a weeping ashoka: a narrow cone of long leaves that hang down
const weeping = (F, ctx, u, w, v, h, r) => {
  const green = [0.034, 0.07, 0.022],
    n = 640;
  F.tube([[u, ground(F, ctx, u, w) - 0.2, w, 0.1], [u, v + 0.6, w, 0.085]], 7, [0.1, 0.08, 0.06]); // prettier-ignore
  F.lathe(u, w, [[0, v + 0.5], [r * 0.5, v + 0.8], [r * 0.58, v + h * 0.35], [r * 0.34, v + h * 0.72], [0, v + h * 0.94]], 9, mul(green, 0.45)); // prettier-ignore
  for (let i = 0; i < n; i++) {
    const y = ((i + 0.5) / n) ** 1.1,
      a = i * 2.39996 + ctx.rnd() * 0.6,
      R = r * (y < 0.15 ? 0.66 + y * 2.3 : 1 - ((y - 0.15) / 0.85) ** 1.7) * (0.78 + 0.36 * ctx.rnd()) + 0.06,
      long = 0.55 + 0.45 * ctx.rnd(),
      [x, z] = [Math.cos(a), Math.sin(a)],
      at = (k, d, side) => [u + x * (R * 0.55 + k) - z * side, v + 0.5 + y * (h - 0.5) - d * long, w + z * (R * 0.55 + k) + x * side], // prettier-ignore
      t = mul(green, 0.5 + 0.6 * y + ctx.rnd() * 0.9),
      q = [at(0, 0, -0.02), at(0, 0, 0.02), at(R * 0.4, 0.35, 0.065), at(R * 0.4, 0.35, -0.065), at(R * 0.47, 1, (ctx.rnd() - 0.5) * 0.1)]; // prettier-ignore
    F.q(q[0], q[1], q[2], q[3], t, mul(t, 1.35));
    F.tri(q[3], q[2], q[4], mul(t, 1.15));
  }
};
// one of the two lamp posts of brass: a turned shaft with small oil lamps, a lantern on the arm towards the door, a little house on top
const kasbaLamp = (F, ctx, u, w, s) => {
  const f = F.at(u, 0, w),
    N = near(f, ctx),
    { BRASS, STONE } = KASBA,
    v = ground(F, ctx, u, w),
    at = (p) => p.map(([r, y]) => [r, v + y]);
  slab(f, ctx, 'slabs', -0.42, 0.42, v - 0.4, v + 0.78, -0.42, 0.42, mul(STONE, 1.15), 0.05, 'b');
  for (const a of [0, s * PI * -0.5]) near(f.at(0, 0, 0, a), ctx).rose(0, v + 0.4, 0.12, mul(STONE, 1.5), mul(STONE, 0.6), 0.44, 8); // prettier-ignore
  f.lathe(0, 0, at([[0.27, 0.78], [0.27, 0.86], [0.18, 0.98], [0.15, 1.06], [0.19, 1.12], [0.14, 1.2], [0.135, 1.75], [0.18, 1.82], [0.18, 1.92], [0.13, 2], [0.15, 2.5], [0.17, 2.56], [0.12, 2.68], [0.1, 3.1], [0.085, 5.05], [0.13, 5.12], [0.17, 5.3]]), 14, BRASS); // prettier-ignore
  for (const y of [1.3, 2.1, 2.3]) N.lathe(0, 0, at([[0.14, y], [0.165, y + 0.03], [0.14, y + 0.06]]), 14, mul(BRASS, 1.25)); // prettier-ignore
  // the cups of oil lamps on both sides of the shaft
  for (let i = 0; i < 6; i++)
    for (const k of [-1, 1]) {
      const y = v + 3 + i * 0.3;
      N.tube([[k * 0.07, y - 0.05, 0, 0.012], [k * 0.19, y, 0, 0.012]], 4, BRASS); // prettier-ignore
      N.lathe(
        k * 0.2,
        0,
        [
          [0.015, y - 0.03],
          [0.05, y + 0.02],
          [0.035, y + 0.025],
        ],
        7,
        mul(BRASS, 1.2),
      );
    }
  // two arms that curl back on themselves, each with a flower
  for (const k of [-1, 1]) {
    const arm = range(15, (i) => {
      const a = (i / 14) * 1.75 * PI;
      return [k * (0.42 - Math.cos(a) * 0.3 * (1 - i / 30)), v + 4.72 + Math.sin(a) * 0.26 * (1 - i / 30), 0, 0.02];
    });
    f.tube([[k * 0.08, v + 4.3, 0, 0.028], [k * 0.1, v + 4.6, 0, 0.026], ...arm], 6, BRASS);
    f.tube([[k * 0.1, v + 4.72, 0, 0.026], [k * 0.3, v + 5.04, 0, 0.026], [k * 0.62, v + 5.08, 0, 0.026], [k * 0.86, v + 4.9, 0, 0.024], [k * 0.9, v + 4.66, 0, 0.022]], 6, BRASS); // prettier-ignore
    boss(near(f, ctx), k * 0.44, v + 4.72, [[0.07, 0.01], [0.05, 0.04], [0, 0.05]], 9, mul(BRASS, 1.3), 0.015); // prettier-ignore
  }
  const g = f.at(-s * 0.9, v + 4.66, 0); // s: on which side of the door it stands
  g.lathe(
    0,
    0,
    [
      [0.19, -0.3],
      [0.17, -0.2],
      [0.07, -0.1],
      [0.05, -0.04],
      [0.02, 0],
    ],
    8,
    BRASS,
  );
  g.lathe(
    0,
    0,
    [
      [0.08, -0.72],
      [0.155, -0.3],
    ],
    6,
    lit(3.6, 2.3, 1.05),
    true,
  );
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * PI; g.tube([[Math.cos(a) * 0.082, -0.72, Math.sin(a) * 0.082, 0.009], [Math.cos(a) * 0.158, -0.3, Math.sin(a) * 0.158, 0.009]], 3, BRASS); } // prettier-ignore
  g.lathe(
    0,
    0,
    [
      [0, -0.95],
      [0.03, -0.9],
      [0.04, -0.82],
      [0.1, -0.74],
      [0.09, -0.7],
    ],
    8,
    BRASS,
  );
  // the little house: a pointed niche on each side, battlements
  f.sb(-0.2, 0.2, v + 5.28, v + 5.36, -0.2, 0.2, BRASS, 0.015, '');
  f.sb(-0.23, 0.23, v + 5.36, v + 5.84, -0.23, 0.23, mul(BRASS, 0.85), 0.02, 'b');
  f.sb(-0.27, 0.27, v + 5.84, v + 5.91, -0.27, 0.27, BRASS, 0.015, '');
  for (let k = 0; k < 4; k++) {
    const e = f.at(0, 0, 0, (k * PI) / 2),
      q = { u: 0, s: v + 5.45, sp: v + 5.59, hw: 0.075, k: 'p' };
    e.pane(q, 0.234, mul(BRASS, 0.2), undefined, 4);
    near(e, ctx).band(q, 0.03, 0.23, 0.25, mul(BRASS, 1.3), undefined, 4, 0.14);
    for (let i = 0; i < 6; i++) e.tri([-0.27 + i * 0.09, v + 5.91, 0.26], [-0.18 + i * 0.09, v + 5.91, 0.26], [-0.225 + i * 0.09, v + 6.01, 0.25], BRASS); // prettier-ignore
  }
  glowAt(f, ctx, -s * 0.9, v + 3.9, 0.2, [17, 11, 5.5], 8);
  postAt(f, ctx, 0, 0, 0.55);
};
// a stall for flowers or coconuts under a sheet of plastic against the wall; u0..u1
const kasbaStall = (F, ctx, u0, u1, sheet, what) => {
  const N = near(F, ctx),
    r = ctx.rnd,
    c = (u0 + u1) / 2,
    v = ground(F, ctx, c, 0.9),
    n = Math.round((u1 - u0) / 0.3),
    D = 1.45,
    dip = (i) => 0.05 * Math.abs(Math.sin((i / n) * PI * 2));
  F.sheet([[D + 0.2, 2.16], [D, 2.28], [0.7, 2.6], [0, 2.85]].map(([w, y], j) => range(n + 1, (i) => [lerp(u0, u1, i / n), v + y - dip(i) * (j < 3 ? 1 : 0) - (j ? 0 : 0.05 * (i % 2)), w])), (j, i) => mul(sheet, (j ? 1 : 0.8) * (i % 2 ? 0.9 : 1.1))); // prettier-ignore
  for (const u of [u0 + 0.06, u1 - 0.06]) F.tube([[u, v - 0.2, D - 0.03, 0.025], [u, v + 2.27, D - 0.03, 0.022]], 5, [0.2, 0.13, 0.07]); // prettier-ignore
  // table with a cloth, and a step of boxes behind it
  F.sb(u0 + 0.12, u1 - 0.12, v - 0.2, v + 0.72, 0.62, 1.28, what === 'nut' ? [0.5, 0.17, 0.03] : mul(sheet, 0.5), 0.03, 'b'); // prettier-ignore
  F.sb(u0 + 0.12, u1 - 0.12, v - 0.2, v + 1.05, 0.1, 0.62, [0.14, 0.085, 0.045], 0.03, 'b');
  const places = Math.floor((u1 - u0 - 0.3) / 0.36);
  for (let i = 0; i < places; i++)
    for (const [w, y] of [
      [0.95, 0.72],
      [0.36, 1.05],
    ]) {
      const u = lerp(u0 + 0.3, u1 - 0.3, places > 1 ? i / (places - 1) : 0.5);
      if (what === 'nut' && (w > 0.9 || i % 2))
        for (const [a, b, h] of [[-0.085, 0.07, 0.07], [0.085, 0.07, 0.07], [0, -0.08, 0.07], [0, 0.02, 0.19]]) N.ball(u + a, v + y + h, w + b, 0.082, mul([0.15, 0.085, 0.04], 0.7 + r() * 0.7), 7, 1.1, 4); // prettier-ignore
      else {
        // a flat basket with a heap of flowers
        N.lathe(
          u,
          w,
          [
            [0.11, y + v],
            [0.165, y + v + 0.09],
            [0.15, y + v + 0.09],
          ],
          9,
          [0.25, 0.15, 0.06],
        );
        const t = [...KASBA.MARI, [0.6, 0.02, 0.03], [0.75, 0.7, 0.55]][Math.floor(r() * 4)];
        for (let j = 0; j < 9; j++) N.ball(u + Math.cos(j * 2.4) * 0.036 * Math.sqrt(j) * 1.15, v + y + 0.15 - j * 0.007, w + Math.sin(j * 2.4) * 0.036 * Math.sqrt(j) * 1.15, 0.042, mul(t, 0.75 + r() * 0.4), 5, 0.8, 3); // prettier-ignore
      }
    }
  // garlands on a line under the front edge
  F.tube([[u0 + 0.06, v + 2.08, D - 0.03, 0.01], [u1 - 0.06, v + 2.08, D - 0.03, 0.01]], 3, BLACK); // prettier-ignore
  const m = Math.floor((u1 - u0) / (what === 'nut' ? 0.5 : 0.24));
  for (let i = 0; i < m; i++) {
    const u = lerp(u0 + 0.2, u1 - 0.2, i / (m - 1)),
      L = 0.45 + 0.25 * r(),
      t = i % 4 === 3 ? [0.72, 0.68, 0.55] : KASBA.MARI[i % 2];
    for (let j = 0; j < 9; j++) N.ball(u, v + 2.05 - (L * j) / 9, D - 0.03, 0.036, t, 5, 0.9, 3);
  }
  N.ball(c, v + 1.98, 0.8, 0.045, lit(11, 7, 3), 7);
  glowAt(F, ctx, c, v + 1.9, 0.95, [16, 10.3, 5], 6);
  wallOf(F, ctx, u0 + 0.1, 1.3, u1 - 0.1, 1.3);
};
function kasba(g, l, ctx) {
  const F = frame(g, l, ctx),
    N = near(F, ctx),
    { WOOD, WORN, LIME, BRICK, TILE, STONE } = KASBA,
    P = stone(F, ctx, 'painted'),
    HW = 3.15,
    posts = [-3, -1.22, 1.22, 3],
    bays = [[-3, -1.22], [-1.22, 1.22], [1.22, 3]], // prettier-ignore
    [V1, V2, V3] = [4.05, 7.1, 10], // the floors of the two galleries, and the beam under the roof
    DEEP = 1.35;
  // --- the front of the ground floor: a floor of stone, the door between painted strips, a panel on each side
  slab(F, ctx, 'slabs', -3.3, 3.3, -0.8, 0.1, -0.2, 0.75, STONE, 0.04, 'b');
  slab(F, ctx, 'slabs', -1.5, 1.5, -0.8, -0.02, 0.7, 1.7, mul(STONE, 0.9), 0.04, 'b');
  P.f(-HW, HW, 0, V1, -0.24, mul(WOOD, 1.2));
  kasbaDoor(F, ctx, 0, 0.16, 0.6, 2.5, -0.2, 6, mul(WORN, 0.8));
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) for (const k of [0.16, 0.44]) N.ball(s * k, 0.16 + (2.5 * (i + 0.5)) / 6, -0.11, 0.022, [0.12, 0.1, 0.08], 6, 1, 3); // prettier-ignore
    N.lathe(
      s * 0.1,
      -0.08,
      [
        [0.045, 1.28],
        [0.055, 1.32],
        [0.045, 1.36],
      ],
      8,
      KASBA.BRASS,
    );
    // orange with a red scroll, dark green with flowers
    F.sb(s * 0.86 - 0.11, s * 0.86 + 0.11, 0.1, 2.95, -0.22, -0.1, [0.72, 0.28, 0.025], 0.015, 'kb');
    F.sb(s * 1.05 - 0.07, s * 1.05 + 0.07, 0.1, 3.5, -0.22, -0.07, [0.03, 0.09, 0.055], 0.015, 'kb');
    const wave = range(30, (i) => [s * 0.86 + Math.sin(i * 0.72) * 0.065, 0.2 + i * 0.093]);
    wave.slice(1).forEach(([a, b], i) => {
      const [x, y] = wave[i],
        L = Math.hypot(a - x, b - y),
        [p, q] = [(-(b - y) / L) * 0.011, ((a - x) / L) * 0.011];
      N.q([x - p, y - q, -0.094], [a - p, b - q, -0.094], [a + p, b + q, -0.094], [x + p, y + q, -0.094], [0.5, 0.025, 0.02]); // prettier-ignore
      if (i % 4 === 1) N.poly(range(6, (j) => [s * 0.86 - Math.sign(Math.sin(i * 0.72)) * 0.035 + Math.cos(j * 1.05) * 0.026, b + Math.sin(j * 1.05) * 0.026]), -0.093, [0.5, 0.025, 0.02]); // prettier-ignore
    });
    for (let i = 0; i < 17; i++) {
      N.poly(range(8, (j) => [s * 1.05 + Math.cos(j * 0.785) * (j % 2 ? 0.03 : 0.046), 0.26 + i * 0.19 + Math.sin(j * 0.785) * (j % 2 ? 0.03 : 0.046)]), -0.064, i % 2 ? [0.6, 0.58, 0.5] : [0.12, 0.3, 0.5]); // prettier-ignore
    }
    // the panel: white with a cusped head on yellow, a red frame, brown below. The painted figures on it stay out
    const [a, b] = [s > 0 ? 1.36 : -2.86, s > 0 ? 2.86 : -1.36];
    F.sb(a, b, 0.1, 3.1, -0.24, -0.12, [0.42, 0.028, 0.022], 0.02, 'kb');
    F.f(a + 0.09, b - 0.09, 1.02, 3.01, -0.11, [0.55, 0.3, 0.04]);
    F.f(a + 0.09, b - 0.09, 0.14, 1.02, -0.11, [0.16, 0.05, 0.035]);
    F.poly(foil((a + b) / 2, 1.02, 1.85).map(([u, v]) => [(a + b) / 2 + (u - (a + b) / 2) * 0.86, v]), -0.104, [0.44, 0.42, 0.37]); // prettier-ignore
    // benches of stone beside the steps
    slab(F, ctx, 'slabs', Math.min(s * 1.5, s * 3.1), Math.max(s * 1.5, s * 3.1), -0.8, 0.42, 0.12, 0.62, mul(STONE, 0.85), 0.05, 'b'); // prettier-ignore
  }
  // lintel painted blue with a garland, the sill with a strip of brass
  F.sb(-0.75, 0.75, 2.78, 3.02, -0.22, -0.08, [0.05, 0.16, 0.24], 0.015, 'k');
  for (const s of [-1, 1]) for (let i = 1; i < 4; i++) N.poly(range(8, (j) => [s * i * 0.18 + Math.cos(j * 0.785) * 0.05, 2.9 + Math.sin(j * 0.785) * 0.05]), -0.074, i % 2 ? [0.5, 0.42, 0.2] : [0.4, 0.06, 0.04]); // prettier-ignore
  F.sb(-0.74, 0.74, 0.1, 0.17, -0.22, -0.04, KASBA.BRASS, 0.015, 'b');
  marigolds(N, [[-0.78, 3.0, -0.02], [-0.5, 2.78, 0], [-0.2, 2.66, 0], [0, 2.63, 0], [0.2, 2.66, 0], [0.5, 2.78, 0], [0.78, 3.0, -0.02]], 30, 0.036); // prettier-ignore
  for (const s of [-1, 1]) marigolds(N, [[s * 0.78, 3, -0.02], [s * 0.78, 1.9, -0.02]], 19, 0.036); // prettier-ignore
  // the posts, and on each a carved head that carries the gallery
  for (const u of posts) {
    F.sb(u - 0.13, u + 0.13, 0.1, V1 - 0.4, -0.2, 0.06, WORN, 0.025, 'b');
    slab(F, ctx, 'slabs', u - 0.19, u + 0.19, -0.3, 0.28, -0.25, 0.13, STONE, 0.03, 'b');
    for (const [v0, v1, a, w] of [[3.05, 3.13, 0.16, 0.12], [3.13, 3.3, 0.13, 0.2], [3.3, 3.37, 0.19, 0.28], [3.37, 3.58, 0.15, 0.36], [3.58, 3.66, 0.22, 0.44]]) F.sb(u - a, u + a, v0, v1, -0.2, w, WOOD, 0.025, 'k'); // prettier-ignore
    N.ball(u, 3.45, 0.32, 0.13, mul(WOOD, 1.3), 10, 0.9, 7);
    for (const s of [-1, 1]) {
      N.ball(u + s * 0.1, 3.53, 0.31, 0.055, mul(WOOD, 1.4), 7, 1, 5);
      N.ball(u + s * 0.05, 3.38, 0.42, 0.04, mul(WOOD, 1.4), 6, 1, 4);
    }
  }
  // the black board with the name, two lamps on arms above it
  F.sb(-0.95, 0.95, 2.98, 3.88, 0.3, 0.37, [0.012, 0.011, 0.012], 0.015, '');
  for (const [key, v, size] of [['kas1', 3.62, 0.24], ['kas2', 3.35, 0.24], ['kas3', 3.09, 0.24]]) F.txt(key, 0, v, 0.376, size, lit(0.85, 0.82, 0.74), { fit: 1.7 }); // prettier-ignore
  for (const s of [-1, 1]) {
    N.tube([[s * 0.72, V1 - 0.02, 0.3, 0.014], [s * 0.72, V1 + 0.2, 0.55, 0.014], [s * 0.72, V1 + 0.14, 0.72, 0.014]], 4, BLACK); // prettier-ignore
    N.sb(s * 0.72 - 0.11, s * 0.72 + 0.11, V1 + 0.02, V1 + 0.12, 0.66, 0.8, lit(4.5, 3.4, 2), 0.015, '');
  }
  glowAt(F, ctx, 0, V1 - 0.1, 1.35, [17, 11, 5.6], 8);
  // --- the galleries
  for (const [v, top, upper] of [
    [V1, V2 - 0.35, false],
    [V2, V3 - 0.1, true],
  ]) {
    // prettier-ignore
    // the beam in front of the floor, moulded
    mould(F, -HW - 0.05, HW + 0.05, [[v - 0.42, 0.1], [v - 0.38, 0.3], [v - 0.24, 0.32], [v - 0.22, 0.42], [v - 0.1, 0.44], [v - 0.06, 0.34], [v + 0.02, 0.32], [v + 0.02, 0.1]], WOOD, 'lr'); // prettier-ignore
    F.q([-HW, v, 0.32], [HW, v, 0.32], [HW, v, -DEEP], [-HW, v, -DEEP], mul(WORN, 0.6));
    F.q([-HW, v - 0.42, -0.24], [HW, v - 0.42, -0.24], [HW, v - 0.42, 0.12], [-HW, v - 0.42, 0.12], WOOD);
    P.f(-HW, HW, v, top + 0.15, -DEEP, LIME);
    F.q(
      [-HW, top + 0.02, -DEEP],
      [HW, top + 0.02, -DEEP],
      [HW, top + 0.02, 0.05],
      [-HW, top + 0.02, 0.05],
      mul(WORN, 0.9),
    );
    for (const s of [-1, 1])
      P.at(s * HW, 0, 0, (s * PI) / 2).f(s > 0 ? -DEEP : 0, s > 0 ? 0 : DEEP, v, top, 0.06, LIME);
    F.sb(-HW, HW, top, top + 0.3, -0.1, 0.16, WOOD, 0.025, '');
    for (const u of posts) {
      const w = 0.06;
      if (upper)
        F.lathe(u, w, [[0.1, v], [0.1, v + 0.85], [0.07, v + 0.95], [0.085, v + 1.2], [0.065, v + 1.55], [0.11, v + 1.68], [0.07, v + 1.8], [0.13, v + 1.95], [0.13, top]], 12, WORN); // prettier-ignore
      else F.sb(u - 0.1, u + 0.1, v, top, w - 0.1, w + 0.1, WORN, 0.025, 'b');
      F.sb(u - 0.12, u + 0.12, v, v + 0.95, w - 0.12, w + 0.13, WOOD, 0.02, 'b');
      N.ball(u, v + 1.01, w, 0.065, WORN, 8, 1.2, 5);
    }
    bays.forEach(([a, b], i) => {
      const c = (a + b) / 2,
        mid = i === 1;
      cusp(F, a + 0.08, b - 0.08, top - 0.72, 0.62, top + 0.02, WOOD, mul(WORN, 1.1), { w: 0.1, d: 0.16, n: 9, back: 0 }); // prettier-ignore
      // hanging buds where the arch meets the posts
      for (const s of [-1, 1]) {
        const u = s < 0 ? a + 0.17 : b - 0.17;
        F.sb(u - 0.09, u + 0.09, top - 1.0, top - 0.68, -0.02, 0.14, WOOD, 0.03, '');
        N.ball(u, top - 1.04, 0.06, 0.075, WORN, 8, 1.2, 5);
      }
      kasbaRail(F, ctx, a + 0.11, b - 0.11, v, 0.85, 0.06, mul(WORN, 0.85));
      if (upper) F.bx(a, b, v + 1.28, v + 1.34, 0.03, 0.09, WOOD, '');
      const e = F.at(c, 0, -DEEP);
      if (mid && !upper) {
        // the middle door stands open, with a cusped head: warm light behind it
        e.sb(-0.68, 0.68, v, v + 2.05, -0.05, 0.1, mul(WORN, 0.7), 0.02, 'kb');
        e.f(-0.5, 0.5, v, v + 1.9, 0.105, lit(0.5, 0.25, 0.075), lit(1.15, 0.62, 0.2));
        cusp(e, -0.5, 0.5, v + 1.4, 0.35, v + 1.92, mul(WORN, 0.7), WORN, { w: 0.12, d: 0.02, n: 7 });
        for (const s of [-1, 1]) e.at(s * 0.68, 0, 0.1, s * 1.05).sb(s > 0 ? 0 : -0.5, s > 0 ? 0.5 : 0, v, v + 1.9, 0, 0.05, WORN, 0.015, 'b'); // prettier-ignore
      } else {
        kasbaDoor(e, ctx, 0, v, 0.47, upper ? 1.75 : 1.85, 0.02, 4, mul(WORN, 0.7));
        if (upper) {
          e.sb(-0.24, 0.24, v + 2, v + 2.38, -0.03, 0.05, WOOD, 0.015, 'k');
          e.f(-0.16, 0.16, v + 2.06, v + 2.32, 0.056, mid ? lit(0.9, 0.48, 0.16) : DARK);
        }
      }
    });
    glowAt(F, ctx, -1.6, top - 0.45, -0.45, [8.5, 5.2, 2.5], 5);
    glowAt(F, ctx, 1.6, top - 0.45, -0.45, [8.5, 5.2, 2.5], 5);
  }
  // --- the roof: dark tiles on deep eaves, a long pale beam under its edge
  {
    const M = F.at(0, 0, -4.9), // the house is 6.3 x 9.8 m
      [a, b, out, run] = [HW, 4.9, 1.2, 4.3],
      [v0, v1] = [10, 12];
    for (const [turn, h, d] of [
      [0, a, b],
      [PI, a, b],
      [PI / 2, b, a],
      [-PI / 2, b, a],
    ]) {
      // prettier-ignore
      const f = M.at(0, 0, 0, turn),
        e = h + out;
      ribbed(f, -e, e, [v0, d + out], [v1, d + out - run], run, run, () => mul(TILE, 0.65 + 0.7 * ctx.rnd()), 0.27);
      f.q([-h, v0 + 0.42, d], [h, v0 + 0.42, d], [e, v0 - 0.06, d + out], [-e, v0 - 0.06, d + out], mul(WOOD, 0.8));
      f.sb(-e, e, v0 - 0.08, v0 + 0.03, d + out - 0.05, d + out + 0.02, WOOD, 0.015, '');
      roofCap(f, [e, v0 + 0.05, d + out], [e - run, v1 + 0.05, d + out - run], mul(TILE, 1.2), 0.1);
      if (turn) brickwork(f.at(0, 0, d), ctx).f(-h, h, turn === PI ? 0 : 4.5, v0 + 0.45, 0, mul(BRICK, 0.7), BRICK);
      if (turn && turn !== PI) f.sb(-h, h, V2 - 0.2, V2 + 0.02, d - 0.02, d + 0.08, LIME, 0.02, 'k');
    }
    roofCap(M, [0, v1 + 0.05, b + out - run], [0, v1 + 0.05, -(b + out - run)], mul(TILE, 1.2), 0.11);
    F.sb(-HW - 0.35, HW + 0.35, v0 - 0.22, v0 - 0.02, 0.78, 0.92, [0.22, 0.13, 0.09], 0.02, '');
    for (let i = 0; i <= 12; i++) { const u = lerp(-HW, HW, i / 12); N.tube([[u, v0 + 0.34, 0, 0.035], [u, v0 - 0.04, 1.08, 0.035]], 4, WORN); } // prettier-ignore
    // small bulbs along the eaves and down both corners, as in the photos taken in the evening
    N.string([[-HW, v0 - 0.12, 0.2], [HW, v0 - 0.12, 0.2]], 0.16, 0, lit(6, 3.5, 1.2), 0.018); // prettier-ignore
    for (const s of [-1, 1]) N.string([[s * 3.06, v0 - 0.2, 0.2], [s * 3.06, V2 + 0.1, 0.24]], 0.16, 0, lit(6, 3.5, 1.2), 0.018); // prettier-ignore
    for (const s of [-1, 1]) N.string([[s * 3.06, V2 - 0.45, 0.2], [s * 3.06, V1 + 0.1, 0.24]], 0.16, 0, lit(6, 3.5, 1.2), 0.018); // prettier-ignore
  }
  // --- the two long wings of brick with pale bands, lower than the front
  for (const [u0, u1, s] of [
    [-9.45, -HW, -1],
    [HW, 9.55, 1],
  ]) {
    // prettier-ignore
    const w = -0.45,
      f = F.at(0, 0, w),
      B = brickwork(f, ctx),
      L = stone(f, ctx, 'painted'),
      wins = s > 0 ? [5, 6.75, 8.5] : [-5.1, -8.1],
      top = 5.75;
    B.poly([[u0, -0.8], [u1, -0.8], [u1, top], [u0, top]], 0, BRICK, wins.map((u) => [[u - 0.42, 3.55], [u + 0.42, 3.55], [u + 0.42, 5.05], [u - 0.42, 5.05]])); // prettier-ignore
    for (const v of [3.2, 5.2]) L.sb(u0, u1, v, v + 0.17, -0.02, 0.05, mul(LIME, 0.7), 0.015, 'k');
    plinth(f, ctx, 'basalt', u0, u1, -0.9, 0.55, -0.1, 0.07, STONE, 0.03);
    wins.forEach((u, i) => {
      const q = [[u - 0.42, 3.55], [u + 0.42, 3.55], [u + 0.42, 5.05], [u - 0.42, 5.05]]; // prettier-ignore
      rimOf(f, q, 0, 0.2, mul(BRICK, 0.8));
      f.f(u - 0.42, u + 0.42, 3.55, 5.05, -0.2, i === 1 ? lit(0.55, 0.29, 0.1) : DARK);
      for (const k of [-1, 1]) {
        // a broad yellow surround on the right-hand wing
        if (s > 0) L.sb(u + k * 0.53 - 0.11, u + k * 0.53 + 0.11, 3.45, 5.16, -0.02, 0.06, [0.56, 0.4, 0.13], 0.015, 'k'); // prettier-ignore
        f.sb(u + k * 0.38 - 0.04, u + k * 0.38 + 0.04, 3.55, 5.05, -0.19, -0.1, WOOD, 0.012, 'k');
      }
      for (let j = 1; j < 6; j++) near(f, ctx).bx(u - 0.42 + j * 0.14 - 0.012, u - 0.42 + j * 0.14 + 0.012, 3.55, 5.05, -0.13, -0.1, WOOD, 'ktb'); // prettier-ignore
      f.sb(u - 0.42, u + 0.42, 4.25, 4.32, -0.17, -0.09, WOOD, 0.012, 'k');
    });
    // a small pointed niche for a lamp
    const q = { u: s * 3.75, s: 1.5, sp: 1.72, hw: 0.13, k: 'p' };
    near(f, ctx).pane(q, 0.008, mul(BRICK, 0.25));
    near(f, ctx).band(q, 0.06, 0, 0.03, mul(STONE, 1.3), undefined, 5, 0.22);
    // the tiled roof of the wing, its eaves and the ends
    const tone = () => mul(TILE, 0.65 + 0.7 * ctx.rnd());
    ribbed(f, u0 - (s < 0 ? 0.3 : 0), u1 + (s > 0 ? 0.3 : 0), [top - 0.02, 0.65], [7.75, -4], 0, 0, tone, 0.27);
    f.q([u0, top + 0.18, 0], [u1, top + 0.18, 0], [u1, top - 0.1, 0.65], [u0, top - 0.1, 0.65], mul(WOOD, 0.8));
    f.sb(u0, u1, top - 0.1, top + 0.02, 0.6, 0.67, WOOD, 0.015, '');
    const back = F.at(0, 0, -9.3, PI);
    brickwork(back, ctx).f(-u1, -u0, -0.8, top, 0, mul(BRICK, 0.8), BRICK);
    ribbed(back, -u1, -u0, [top - 0.02, 0.4], [7.75, -4.85], 0, 0, tone, 0.27);
    roofCap(F, [u0, 7.8, -4.45], [u1, 7.8, -4.45], mul(TILE, 1.2), 0.11);
    const e = F.at(s > 0 ? u1 : u0, 0, -4.875, (-s * PI) / 2);
    brickwork(e, ctx).poly([[-4.425, -0.8], [4.425, -0.8], [4.425, s > 0 ? 5.84 : 5.97], [-s * 0.425, 7.7], [-4.425, s > 0 ? 5.97 : 5.84]], 0, BRICK); // prettier-ignore
    wallOf(F, ctx, u0, w, u1, w);
    wallOf(F, ctx, s > 0 ? u1 : u0, w, s > 0 ? u1 : u0, -9.3);
  }
  wallOf(F, ctx, -HW, 0.1, HW, 0.1);
  wallOf(F, ctx, -9.45, -9.3, 9.55, -9.3);
  // --- before it: the lamp posts, low railings of iron, the two trees, the stalls
  for (const s of [-1, 1]) {
    kasbaLamp(F, ctx, s * 3.55, 1.3, s);
    weeping(F, ctx, s * 4.1, 0.4, 1.9, 8.4, 1.05);
    const [a, b] = [Math.min(s * 1.62, s * 3.12), Math.max(s * 1.62, s * 3.12)];
    slab(F, ctx, 'slabs', a, b, -0.8, 0.06, 1.18, 1.42, mul(STONE, 0.9), 0.04, 'b');
    F.rail(a, b, 0.06, 0.78, 1.3, [0.018, 0.018, 0.02], 0.11, 0.018, 0.04);
    for (const u of [a, b]) {
      F.lathe(u, 1.3, [[0.04, 0], [0.032, 0.86], [0.05, 0.9], [0.05, 0.94], [0, 1.02]], 9, [0.018, 0.018, 0.02]); // prettier-ignore
    }
    for (let i = 0; i < 6; i++) N.rose(lerp(a, b, (i + 0.5) / 6), 0.42, 0.085, [0.03, 0.03, 0.033], DARK, 0, 8);
    wallOf(F, ctx, a, 1.3, b, 1.3);
  }
  const G = F.at(0, 0, -0.45);
  kasbaStall(G, ctx, 5.2, 7.2, [0.04, 0.11, 0.42], 'flower');
  kasbaStall(G, ctx, 7.4, 9.3, [0.42, 0.045, 0.035], 'flower');
  kasbaStall(G, ctx, -7.4, -5.5, [0.6, 0.2, 0.03], 'nut');
}
