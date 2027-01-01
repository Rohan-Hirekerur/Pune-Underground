// ===== COEP, the old College of Engineering: the main building of 1865, black rubble with a square tower under a wide tiled hat =====
// OSM way 69684427. Origin: middle of the front, which looks north over the lawn to COEP Road. The tower stands at its west end, to your right.
// Measured on the photos of about 1875, 2009, 2012 and 2019 (Commons, "College of Engineering, Pune").
function coep(g, l, ctx) {
  const F = frame(g, l, ctx),
    r = ctx.rnd,
    RUB = [0.2, 0.18, 0.156], // rubble with pale joints: lighter as a whole than its stones
    DRESS = [0.17, 0.146, 0.122], // the dressed stone of edges and arches
    DRESS2 = [0.215, 0.187, 0.158],
    DARKST = [0.105, 0.092, 0.08],
    RED = [0.13, 0.036, 0.026], // the wood of doors and windows
    IRON = [0.016, 0.022, 0.024],
    FLOOR = [0.16, 0.15, 0.135],
    HALL = lit(1.5, 0.86, 0.34),
    DIM = lit(0.55, 0.3, 0.11),
    L1 = 4.7, // the ledges between the storeys
    L2 = 9.2,
    L3 = 13.6,
    L4 = 17.75,
    EAVE = 20.45,
    W = 16.55,
    D = 37.3,
    AX = -7.75, // where the third storey begins, and where the tower does
    TX = 6.45,
    TR = 13.85,
    BACK = -6.8, // the third storey is one room deep
    LOW = -2.2; // below the ground, wherever that is
  const some = (p) => (r() < p ? (r() < 0.55 ? ROOM : WARM) : r() < 0.35 ? DIM : DARK);
  const rubble = (f, out, t = RUB, holes = []) => stone(f, ctx, 'basalt', F.o[1]).poly(out, 0, t, holes),
    rect = (a, b, c, d) => [[a, c], [b, c], [b, d], [a, d]], // prettier-ignore
    face = (f, a, b, c, d, holes = [], t) => rubble(f, rect(a, b, c, d), t, holes);
  const ledge = (f, a, b, v, out = 0.13, h = 0.2, t = DRESS) => {
    f.bx(a, b, v - h, v, 0, out, t, 'k');
    f.bx(a, b, v - h - 0.1, v - h, 0, out * 0.5, t, 'kt');
  };
  // dressed blocks up a corner, long and short by turns. way: to which side of u they go
  const quoins = (f, u, way, v0, v1, w = 0.018) => {
    const n = Math.round((v1 - v0) / 0.46);
    for (let i = 0; i < n; i++) {
      const b = u + way * (i % 2 ? 0.42 : 0.74),
        t = mixT(DRESS, DRESS2, r()),
        [p, q] = [lerp(v0, v1, i / n) + 0.016, lerp(v0, v1, (i + 1) / n) - 0.016];
      f.f(Math.min(u, b), Math.max(u, b), p, q, w, t, mul(t, 1.1));
    }
  };
  // the stones of an arch, level with the wall
  const ring = (f, q, wd, w, t, t2, n) => {
    const a = arc(q, 0, n),
      b = arc(q, wd, n);
    for (let i = 0; i + 1 < a.length; i++)
      f.q([...a[i], w], [...a[i + 1], w], [...b[i + 1], w], [...b[i], w], i % 2 ? t2 : t);
  };
  // --- openings. us: the middles of those that share a sill, with columns between them. Gives back the hole in the wall
  const opening = (us, o, n = o.hw < 0.6 ? 3 : 5) => {
    const q = (u) => ({ u, k: 'p', pt: 1.3, ...o }),
      over = [...us].reverse().flatMap((u) => arc(q(u), 0, n).reverse());
    return [[us[0] - o.hw, o.s], [us.at(-1) + o.hw, o.s], ...over];
  };
  // o: s, sp, hw as in a.js. d: how deep, glass: colours, stones: width of the arch stones, cols: columns between them, over: an arch of rubble-long stones over all of them
  const windows = (f, us, { d = 0.34, glass, stones = 0.3, cols = true, over = 0, sill = true, shut, full, ...o }) => {
    const Q = us.map((u) => ({ u, k: 'p', pt: 1.3, ...o })),
      gap = us.length > 1 ? us[1] - us[0] - 2 * o.hw : 9,
      a = us[0] - o.hw,
      b = us.at(-1) + o.hw,
      fine = near(f, ctx),
      ST = mul(DRESS, 0.62);
    f.q([a, o.s, 0], [a, o.s, -d], [a, o.sp, -d], [a, o.sp, 0], DRESS);
    f.q([b, o.s, -d], [b, o.s, 0], [b, o.sp, 0], [b, o.sp, -d], DRESS);
    f.q([a, o.s, 0], [b, o.s, 0], [b, o.s, -d], [a, o.s, -d], DRESS2);
    Q.forEach((q, i) => {
      const e = arc(q, 0, 3),
        x0 = q.u - q.hw,
        x1 = q.u + q.hw,
        c = glass ?? some(0.6);
      for (let k = 0; k + 1 < e.length; k++) f.q([...e[k + 1], 0], [...e[k], 0], [...e[k], -d], [...e[k + 1], -d], ST);
      f.f(x0, x1, q.s, q.sp, -d, c[0] >= 32 ? c.map((v) => GLOW + (v - GLOW) * 0.6) : c, c);
      // above the window the arch is closed with stone
      if (full) f.fan(q, -d, c, 3);
      else if (q.k !== 'f') {
        f.fan(q, -d + 0.02, mul(DRESS, 0.85), 3);
        f.bx(x0, x1, q.sp - 0.12, q.sp + 0.06, -d, -d + 0.09, DRESS, 'klr');
      }
      const top = full ? q.sp + 0.06 : q.k === 'f' ? q.sp : q.sp - 0.12,
        w = -d + 0.05;
      f.f(x0, x0 + 0.07, q.s, top, w, RED);
      f.f(x1 - 0.07, x1, q.s, top, w, RED);
      f.f(x0 + 0.07, x1 - 0.07, q.s, q.s + 0.09, w, RED);
      f.f(x0 + 0.07, x1 - 0.07, top - 0.08, top, w, RED);
      f.f(q.u - 0.045, q.u + 0.045, q.s + 0.09, top - 0.08, w, RED);
      // the lattice: a line down each side of a leaf and a zigzag between them
      if (!shut)
        for (const s of q.hw > 0.34 ? [-1, 1] : []) {
          const m = q.u + s * q.hw * 0.52,
            h = q.hw * 0.27,
            v0 = q.s + 0.09,
            v1 = top - 0.08,
            n = Math.max(2, Math.round((v1 - v0) / (h * 2.6))),
            x = 0.012;
          for (const k of [-1, 1]) fine.f(m + k * h - x, m + k * h + x, v0, v1, w - 0.012, RED);
          for (let j = 0; j < n; j++)
            for (const k of [-1, 1]) {
              const [p, e] = [lerp(v0, v1, j / n), lerp(v0, v1, (j + 1) / n)];
              fine.q([m - k * h, p, w - 0.008], [m - k * h + 2 * x, p, w - 0.008], [m + k * h, e, w - 0.008], [m + k * h - 2 * x, e, w - 0.008], RED); // prettier-ignore
            }
        }
      if (stones && q.k !== 'f') ring(f, q, Math.min(stones, gap / 2), 0.02, DRESS, DRESS2, 3);
      if (stones && q.k === 'f') f.bx(x0 - 0.12, x1 + 0.12, q.sp, q.sp + 0.3, 0, 0.035, DRESS2, 'k');
      if (i) {
        const m = (Q[i - 1].u + q.u) / 2,
          y = q.sp;
        f.f(m - gap / 2, m + gap / 2, q.s, y, -d, DRESS);
        f.q([m - gap / 2, y, 0], [m + gap / 2, y, 0], [m + gap / 2, y, -d], [m - gap / 2, y, -d], ST);
        if (cols) {
          const R = Math.min(0.13, gap * 0.36),
            z = -d * 0.42;
          f.lathe(m, z, [[R * 1.7, q.s + 0.08], [R * 1.05, q.s + 0.24], [R * 0.95, y - 0.42], [R * 1.1, y - 0.34], [R * 1.75, y - 0.1]], 6, DRESS2); // prettier-ignore
          f.bx(m - gap / 2 - 0.03, m + gap / 2 + 0.03, y - 0.1, y + 0.02, -d + 0.06, 0.05, DRESS2, 'k');
        }
      }
    });
    if (sill) f.bx(a - 0.16, b + 0.16, o.s - 0.17, o.s, 0, 0.12, DRESS2, 'k');
    if (over) {
      const q = { u: (a + b) / 2, sp: o.sp + 0.15, hw: (b - a) / 2 + 0.34, k: 's', fl: over };
      ring(f, q, 0.4, 0.012, DRESS2, mul(DRESS2, 0.9), 5);
    }
    return opening(us, o);
  };
  // an open archway into the dark of a passage, with a lamp somewhere inside
  const arch = (f, q, { d = 1.3, ring = 0.42, back = DIM, t = DRESS, t2 = DRESS2, door = true } = {}) => {
    f.reveal(q, d, mul(t, 0.8), 0, 6);
    f.pane(q, -d, mul(back, 1), back[0] >= 32 ? back.map((v) => GLOW + (v - GLOW) * 1.5) : back, 6);
    f.band(q, ring, 0, 0.04, t, t2, 6, 0);
    if (door) {
      const x = Math.min(0.62, q.hw * 0.55);
      f.f(q.u - x, q.u + x, q.s, q.sp, -d + 0.03, mul(RED, 0.7));
      f.f(q.u - x * 0.8, q.u - 0.05, q.s + 1.1, q.sp - 0.12, -d + 0.045, WARM);
      f.f(q.u + 0.05, q.u + x * 0.8, q.s + 1.1, q.sp - 0.12, -d + 0.045, WARM);
    }
    return opening([q.u], q);
  };
  // --- the edge of a roof (bk: what its brackets are drawn with): small brackets, a cornice, and a row of pointed stones like fingers
  const merlons = (f, a, b, v, { w = 0.14, d = 0.24, h = 0.62, t = DRESS2, wall = 0.38, bk = f, few } = {}) => {
    ledge(f, a, b, v + 0.06, 0.3, 0.16);
    if (bk) {
      const n = Math.round((b - a) / 0.52);
      for (let i = 0; i < n; i++) {
        const u = lerp(a, b, (i + 0.5) / n);
        bk.bx(u - 0.09, u + 0.09, v - 0.4, v - 0.2, 0, 0.22, DRESS, 'kt');
      }
    }
    const y = v + 0.06 + wall;
    stone(f, ctx, 'slabs', F.o[1]).f(a, b, v + 0.06, y, w, DRESS2);
    stone(f.at(0, 0, 0, PI), ctx, 'slabs', F.o[1]).f(-b, -a, v + 0.06, y, d - w, DRESS2);
    const n = Math.round((b - a) / 0.56),
      s = (b - a) / n;
    f.q([a, y, w], [b, y, w], [b, y, w - d], [a, y, w - d], DRESS);
    for (let i = 0; i < n; i++) {
      const u = a + (i + 0.5) * s,
        k = s * 0.43,
        e = [[-k, 0], [-k, h * 0.45], [-k * 0.72, h * 0.78], [0, h], [k * 0.72, h * 0.78], [k, h * 0.45], [k, 0]].map(([x, z]) => [u + x, y + z]), // prettier-ignore
        c = mul(t, 0.9 + r() * 0.2);
      f.poly([...e].reverse(), w, c);
      if (few) continue;
      for (const [p, q] of [[0, 2], [2, 3], [3, 4], [4, 6]]) f.q([...e[p], w], [...e[q], w], [...e[q], w - d], [...e[p], w - d], mul(c, 0.8)); // prettier-ignore
    }
  };
  const fleuron = (f, u, w, v, k = 1) => {
    f.lathe(u, w, [[0.07 * k, v], [0.07 * k, v + 0.2 * k], [0.15 * k, v + 0.26 * k], [0.08 * k, v + 0.33 * k], [0.12 * k, v + 0.55 * k], [0.06 * k, v + 0.75 * k], [0.09 * k, v + 0.85 * k], [0, v + 1 * k]], 5, DRESS); // prettier-ignore
    for (let i = 0; i < 4; i++) {
      const c = Math.cos((i * PI) / 2),
        s = Math.sin((i * PI) / 2);
      f.tube([[u + c * 0.08 * k, v + 0.42 * k, w + s * 0.08 * k, 0.06 * k], [u + c * 0.17 * k, v + 0.66 * k, w + s * 0.17 * k, 0.055 * k], [u + c * 0.3 * k, v + 0.74 * k, w + s * 0.3 * k, 0.015 * k]], 3, DRESS); // prettier-ignore
    }
  };
  // a slim round turret on a square foot, at the corners of the third storey
  const turret = (u, w, v) => {
    const f = F.at(u, 0, w),
      s = stone(f, ctx, 'slabs', F.o[1]);
    s.loft([[v, 0.5, 0.5, 0.03], [v + 0.95, 0.5, 0.5, 0.03]], DRESS2, 2); // prettier-ignore
    s.loft([[v + 0.95, 0.5, 0.5, 0.03], [v + 1.22, 0.36, 0.36, 0.25], [v + 1.34, 0.34, 0.34, 0.33]], DRESS2, 4, ''); // prettier-ignore
    f.lathe(0, 0, [[0.38, v + 1.32], [0.31, v + 1.4], [0.3, v + 2.05], [0.41, v + 2.13], [0.41, v + 2.24], [0.33, v + 2.28], [0.33, v + 2.38]], 10, DRESS2); // prettier-ignore
    f.lathe(
      0,
      0,
      [
        [0.38, v + 2.38],
        [0.24, v + 2.62],
        [0.12, v + 2.95],
        [0.06, v + 3.1],
      ],
      10,
      DRESS,
    );
    for (let i = 0; i < 6; i++) {
      const q = f.at(0, 0, 0, (i * PI) / 3);
      q.f(-0.06, 0.06, v + 1.5, v + 2, 0.312, DARK);
      q.tri([-0.13, v + 2.38, 0.4], [0.13, v + 2.38, 0.4], [0, v + 2.66, 0.34], DRESS2);
    }
    fleuron(f, 0, 0, v + 3.02, 0.45);
  };
  // a domed pavilion on the low roof: two open arches with a column in the middle on each side
  const cupola = (u, w, v) => {
    const f = F.at(u, 0, w),
      H = 0.86,
      a0 = v + 1,
      sp = v + 2.02,
      top = v + 2.72,
      ST = [0.2, 0.166, 0.135];
    for (let i = 0; i < 4; i++) {
      const q = f.at(0, 0, 0, (i * PI) / 2).at(0, 0, H),
        us = [-0.27, 0.27],
        o = { s: a0, sp, hw: 0.21, k: 'p', pt: 1.6 };
      stone(q, ctx, 'slabs', F.o[1]).poly(rect(-H, H, v, top), 0, ST, [opening(us, o)]);
      const e = us.map((m) => arc({ u: m, ...o }, 0, 3));
      for (const c of e)
        for (let k = 0; k + 1 < c.length; k++) q.q([...c[k + 1], 0], [...c[k], 0], [...c[k], -0.3], [...c[k + 1], -0.3], mul(ST, 0.6)); // prettier-ignore
      q.q([-0.48, a0, 0], [-0.48, a0, -0.3], [-0.48, sp, -0.3], [-0.48, sp, 0], ST);
      q.q([0.48, a0, -0.3], [0.48, a0, 0], [0.48, sp, 0], [0.48, sp, -0.3], ST);
      q.q([-0.48, a0, 0], [0.48, a0, 0], [0.48, a0, -0.3], [-0.48, a0, -0.3], ST);
      q.lathe(0, -0.15, [[0.11, a0], [0.06, a0 + 0.14], [0.055, sp - 0.2], [0.11, sp - 0.02]], 6, mul(ST, 1.3)); // prettier-ignore
      q.bx(-H, -0.48, sp - 0.05, sp + 0.03, 0, 0.05, ST, 'kr');
      q.bx(0.48, H, sp - 0.05, sp + 0.03, 0, 0.05, ST, 'kl');
      q.bx(-H - 0.1, H + 0.1, top, top + 0.1, -0.1, 0.1, mul(ST, 0.8), 'k');
      q.bx(-H - 0.04, H + 0.04, top + 0.1, top + 0.4, -0.2, 0.04, ST, 'kb');
      for (let j = 0; j < 7; j++) {
        const x = -0.75 + j * 0.25;
        near(q, ctx).f(x - 0.04, x + 0.04, top + 0.27, top + 0.35, 0.052, DARK);
      }
    }
    f.q([-H, top + 0.4, H], [H, top + 0.4, H], [H, top + 0.4, -H], [-H, top + 0.4, -H], ST);
    f.q([-H, a0 - 0.02, H], [H, a0 - 0.02, H], [H, a0 - 0.02, -H], [-H, a0 - 0.02, -H], ST);
    stone(f, ctx, 'slabs', F.o[1]).lathe(0, 0, [[0.79, top + 0.38], [0.8, top + 0.6], [0.73, top + 0.95], [0.57, top + 1.25], [0.34, top + 1.48], [0.12, top + 1.62], [0.08, top + 1.76]], 12, ST); // prettier-ignore
    fleuron(f, 0, 0, top + 1.72, 0.72);
  };
  const drain = (f, u, v0, v1) => {
    f.tube([[u, v0, 0.14, 0.055], [u, v1, 0.14, 0.055]], 6, IRON); // prettier-ignore
    f.bx(u - 0.12, u + 0.12, v1, v1 + 0.25, 0.02, 0.28, IRON, 'k');
  };

  // ================= the front
  const LX = -W + 4.1, // the middle of the three windows of the low part
    PX = -0.9, // and of the porch
    GR = { s: 0.1, sp: 2.35, hw: 1.2, k: 'p', pt: 1.35 };
  {
    const low = [
      windows(F, [-1.14, 0, 1.14].map((u) => LX + u), { s: 1.05, sp: 2.75, hw: 0.4, pt: 1.2, over: 0.62, glass: WARM }), // prettier-ignore
      windows(F, [-1.24, 0, 1.24].map((u) => LX + u), { s: 5.75, sp: 7.5, hw: 0.45 }), // prettier-ignore
    ];
    face(F, -W, AX, LOW, L2, low);
    // their heads have small cusps
    for (const u of [-1.14, 0, 1.14])
      for (const k of [-1, 1]) F.ball(LX + u + k * 0.26, 3.06, -0.06, 0.1, DRESS, 6, 1, 3);
    const mid = [
      arch(F, { ...GR, u: -5.5 }),
      arch(F, { ...GR, u: 4.55 }),
      arch(F, { s: 0.1, sp: 2.5, hw: 1.35, k: 'p', pt: 1.3, u: PX }, { d: 0.5, back: lit(1.0, 0.56, 0.21) }),
      windows(F, [-5.45], { s: 5.75, sp: 7.5, hw: 0.45 }),
      windows(F, [PX - 1.24, PX, PX + 1.24], { s: 5.75, sp: 7.5, hw: 0.45, glass: HALL }),
      windows(F, [3.95, 5.15], { s: 5.75, sp: 7.5, hw: 0.43 }),
      windows(F, [-6.0, -4.9], { s: 10.35, sp: 12.15, hw: 0.42, k: 'f', over: 0.3 }),
      windows(F, [-1.84, -0.6, 0.64], { s: 10.35, sp: 11.75, hw: 0.44, over: 0.34 }),
      windows(F, [4, 5.1], { s: 10.35, sp: 12.15, hw: 0.42, k: 'f', over: 0.3 }),
    ];
    face(F, AX, TX, LOW, L3, mid);
    ledge(F, -W - 0.13, TX, L1);
    ledge(F, AX, TX, L2, 0.12);
    quoins(F, -W, 1, 0.2, L1 - 0.35);
    quoins(F, -W, 1, L1 + 0.05, L2 - 0.5);
    quoins(F, AX, 1, L2 + 0.05, L3 - 0.5);
    merlons(F, -W - 0.14, AX, L2);
    merlons(F, AX - 0.14, TX + 0.05, L3);
    drain(F, TX - 0.22, 0, L3 - 0.55);
    drain(F, 1.65, L1 + 1.5, L3 - 0.55);
  }
  // ================= the tower
  const T0 = 0.22, // it stands a little before the front
    TH = (TR - TX) / 2,
    TC = (TX + TR) / 2,
    TM = T0 - TH,
    sides = range(4, (i) => F.at(TC, 0, TM, (i * PI) / 2).at(0, 0, TH)); // front, your left, back, your right
  {
    const [f, lf, bk, rt] = sides;
    const fr = [
      windows(f, [-0.52, 0.52], { s: 0.95, sp: 2.45, hw: 0.36, k: 'f', over: 0.5, glass: ROOM }),
      windows(f, [-1.55], { s: 5.5, sp: 7.5, hw: 0.2, stones: 0.24 }),
      windows(f, [0], { s: 5.5, sp: 7.5, hw: 0.2, stones: 0.24 }),
      windows(f, [1.55], { s: 5.5, sp: 7.5, hw: 0.2, stones: 0.24 }),
      windows(f, [-1.35, 0, 1.35], { s: 9.66, sp: 11.55, hw: 0.48, sill: false, glass: WARM, over: 0.5 }),
      windows(f, [-0.45, 0.45], { s: 14.55, sp: 15.85, hw: 0.25, k: 'f' }),
    ];
    face(f, -TH, TH, LOW, L4, fr);
    const two = (q) => windows(q, [-0.45, 0.45], { s: 14.55, sp: 15.85, hw: 0.25, k: 'f' });
    face(rt, -TH, TH, LOW, L4, [two(rt), windows(rt, [0.9, 1.9], { s: 10.3, sp: 12, hw: 0.36, k: 'f' })]);
    face(lf, -TH, TH, L3 - 0.6, L4, [two(lf)]);
    F.q([TX, LOW, 0], [TX, LOW, T0], [TX, L3 - 0.6, T0], [TX, L3 - 0.6, 0], DRESS); // below that only the step before the front
    face(bk, -TH, TH, L2 - 0.6, L4, [two(bk)]);
    for (const q of sides) {
      const from = q === lf ? L3 : q === bk ? L2 : 0.2;
      for (const s of [-1, 1]) {
        if (from < L1) {
          quoins(q, s * TH, -s, from, L1 - 0.32);
          quoins(q, s * TH, -s, L1 + 0.03, L2 - 0.32);
        }
        if (from < L3) quoins(q, s * TH, -s, L2 + 0.03, L3 - 0.32);
        quoins(q, s * TH, -s, L3 + 0.03, L4 - 0.05);
      }
      if (from < L1) ledge(q, -TH, TH + 0.13, L1);
      if (from < L3) ledge(q, -TH - 0.13, TH + 0.13, L2);
      ledge(q, -TH - 0.13, TH + 0.13, L3);
    }
    // the date, cut into a round stone over the lower window: "5TH 1865 AUG"
    const DM = 3.78;
    f.poly(range(24, (i) => [Math.cos((i / 12) * PI) * 0.5, DM + Math.sin((i / 12) * PI) * 0.5]), 0.05, DRESS2); // prettier-ignore
    f.band({ u: 0, sp: DM, hw: 0.5, k: 'r' }, 0.1, 0, 0.09, DRESS, DRESS, 8);
    for (let i = 0; i < 12; i++) {
      const [a, b] = [PI + (i * PI) / 12, PI + ((i + 1) * PI) / 12],
        p = (t, R, w) => [Math.cos(t) * R, DM + Math.sin(t) * R, w];
      f.q(p(a, 0.6, 0.09), p(b, 0.6, 0.09), p(b, 0.5, 0.09), p(a, 0.5, 0.09), DRESS);
      f.q(p(b, 0.6, 0.09), p(a, 0.6, 0.09), p(a, 0.6, 0), p(b, 0.6, 0), DRESS);
    }
    near(f, ctx).txt('coepY', 0, DM - 0.09, 0.056, 0.3, mul(DARKST, 0.35), { fit: 0.8 });
    near(f, ctx).txt('coepD', 0, DM + 0.2, 0.056, 0.17, mul(DARKST, 0.35), { fit: 0.5 });
    near(f, ctx).txt('coepM', 0, DM - 0.33, 0.056, 0.17, mul(DARKST, 0.35), { fit: 0.5 });

    // the stone balcony of the second floor, under a thin sheet on wooden posts
    const B = 2.3,
      O = 1.25,
      y = 9.55;
    f.sb(-B - 0.08, B + 0.08, y - 0.2, y + 0.06, 0.13, O + 0.08, DARKST, 0.04, '');
    for (const u of [-B + 0.25, -B / 3 + 0.05, B / 3 - 0.05, B - 0.25]) {
      // brackets in two curves, side on
      const p = [[0, y - 0.2], [1.12, y - 0.2], [1.1, y - 0.42], [0.86, y - 0.55], [0.72, y - 0.75], [0.5, y - 0.86], [0.4, y - 1.1], [0.14, y - 1.24], [0, y - 1.4]]; // prettier-ignore
      for (const s of [-1, 1]) f.at(u + s * 0.13, 0, 0, s < 0 ? PI / 2 : -PI / 2).poly(p.map(([w, v]) => [s < 0 ? w : -w, v]), 0, DARKST); // prettier-ignore
      for (let i = 1; i + 1 < p.length; i++)
        f.q([u - 0.13, p[i + 1][1], p[i + 1][0]], [u + 0.13, p[i + 1][1], p[i + 1][0]], [u + 0.13, p[i][1], p[i][0]], [u - 0.13, p[i][1], p[i][0]], DARKST); // prettier-ignore
    }
    const PALE = [0.3, 0.265, 0.22],
      urns = (q, a, b) => {
        const n = Math.round((b - a) / 0.27);
        for (let i = 0; i < n; i++) q.lathe(lerp(a, b, (i + 0.5) / n), 0, [[0.07, y + 0.12], [0.045, y + 0.2], [0.095, y + 0.38], [0.045, y + 0.66], [0.075, y + 0.78]], 5, PALE); // prettier-ignore
        q.bx(a, b, y + 0.06, y + 0.13, -0.09, 0.09, PALE, 'blr');
        q.bx(a, b, y + 0.78, y + 0.92, -0.11, 0.11, PALE, 'lr');
      };
    urns(f.at(0, 0, O - 0.06), -B + 0.13, B - 0.13);
    urns(f.at(-B, 0, O / 2, PI / 2), -O / 2 + 0.05, O / 2 - 0.19);
    urns(f.at(B, 0, O / 2, -PI / 2), -O / 2 + 0.19, O / 2 - 0.05);
    for (const u of [-B, -B / 3, B / 3, B]) f.bx(u - 0.13, u + 0.13, y + 0.06, y + 0.97, O - 0.19, O + 0.07, PALE, 'b');
    for (const u of [-B + 0.05, -B / 3, B / 3, B - 0.05]) f.bx(u - 0.045, u + 0.045, y + 0.97, 12.35, O - 0.1, O - 0.01, RED, 'tb'); // prettier-ignore
    const X = B + 0.25;
    f.q([-X, 12.36, O + 0.25], [X, 12.36, O + 0.25], [X, 12.95, 0.02], [-X, 12.95, 0.02], [0.05, 0.055, 0.062]);
    f.bx(-X, X, 12.27, 12.34, O - 0.1, O - 0.01, RED, '');
    for (let i = 0, n = 26; i < n; i++) {
      const [a, b] = [lerp(-X, X, i / n), lerp(-X, X, (i + 1) / n)];
      f.q([(a * 3 + b) / 4, 12.2, O + 0.25], [(a + b * 3) / 4, 12.2, O + 0.25], [b, 12.37, O + 0.25], [a, 12.37, O + 0.25], [0.07, 0.075, 0.08]); // prettier-ignore
    }
    glowAt(f, ctx, 0, 11.9, 0.9, [70, 42, 17], 6);
  }
  // --- its top storey: five windows on every side, an iron balcony on heavy brackets, and the hat
  const OUT = 1.95,
    PEAK = 23.9;
  for (const [i, f] of sides.entries()) {
    const us = range(5, (k) => (k - 2) * 1.02),
      B = TH - 0.42,
      y = L4 + 0.08;
    face(f, -TH, TH, L4, EAVE + 0.3, [
      windows(f, us, { s: L4 + 0.1, sp: 19.35, hw: 0.36, pt: 1, cols: false, sill: false, glass: [HALL, WARM, HALL, WARM][i], stones: 0.15, full: true }), // prettier-ignore
    ]);
    for (const s of [-1, 1]) quoins(f, s * TH, -s, L4 + 0.15, EAVE);
    f.sb(-B, B, y - 0.24, y, 0.02, 1.02, DARKST, 0.03, 'k');
    for (const u of [-B + 0.28, 0, B - 0.28]) {
      const p = [[0, y - 0.24], [0.96, y - 0.24], [0.94, y - 0.5], [0.66, y - 0.62], [0.52, y - 0.95], [0.2, y - 1.1], [0, y - 1.4]]; // prettier-ignore
      for (const s of [-1, 1]) f.at(u + s * 0.17, 0, 0, s < 0 ? PI / 2 : -PI / 2).poly(p.map(([w, v]) => [s < 0 ? w : -w, v]), 0, DARKST); // prettier-ignore
      for (let k = 1; k + 1 < p.length; k++)
        f.q([u - 0.17, p[k + 1][1], p[k + 1][0]], [u + 0.17, p[k + 1][1], p[k + 1][0]], [u + 0.17, p[k][1], p[k][0]], [u - 0.17, p[k][1], p[k][0]], DARKST); // prettier-ignore
    }
    for (const u of [-B + 0.04, -B / 2, 0, B / 2, B - 0.04])
      f.bx(u - 0.03, u + 0.03, y, y + 1.02, 0.93, 0.99, IRON, 'b');
    for (const v of [0.38, 0.7, 1]) {
      f.bx(-B, B, y + v - 0.02, y + v + 0.02, 0.94, 0.98, IRON, 'lr');
      for (const s of [-1, 1]) f.bx(s * (B - 0.04) - 0.02, s * (B - 0.04) + 0.02, y + v - 0.02, y + v + 0.02, 0.03, 0.94, IRON, 'kf'); // prettier-ignore
    }
    // curved struts under the eaves
    const E = TH + OUT;
    for (const u of [-3.35, -2.04, -0.68, 0.68, 2.04, 3.35])
      for (const [a, b] of [
        [
          [0.02, 19.0],
          [0.55, 19.55],
        ],
        [
          [0.55, 19.55],
          [OUT - 0.25, EAVE - 0.16],
        ],
      ])
        // prettier-ignore
        for (const s of [-1, 1]) {
          f.q([u + s * 0.06, a[1], a[0]], [u + s * 0.06, b[1], b[0]], [u + s * 0.06, b[1] + 0.15, b[0]], [u + s * 0.06, a[1] + 0.19, a[0]], WOOD); // prettier-ignore
          f.q([u - 0.06, a[1], a[0]], [u + 0.06, a[1], a[0]], [u + 0.06, b[1], b[0]], [u - 0.06, b[1], b[0]], WOOD);
        }
    // the underside, the scalloped board and the green gutter
    f.q([-TH, EAVE + 0.28, 0], [TH, EAVE + 0.28, 0], [E, EAVE - 0.02, OUT], [-E, EAVE - 0.02, OUT], [0.055, 0.03, 0.02]); // prettier-ignore
    const n = 32;
    for (let k = 0; k < n; k++) {
      const [a, b] = [lerp(-E, E, k / n), lerp(-E, E, (k + 1) / n)],
        m = (a + b) / 2,
        h = b - a;
      f.poly([[a, EAVE], [a, EAVE - 0.14], [m - h * 0.25, EAVE - 0.25], [m + h * 0.25, EAVE - 0.25], [b, EAVE - 0.14], [b, EAVE]], OUT - 0.03, WOOD); // prettier-ignore
    }
    f.bx(-E - 0.06, E + 0.06, EAVE - 0.03, EAVE + 0.11, OUT - 0.02, OUT + 0.1, [0.02, 0.05, 0.045], 'k');
    f.tiles(
      [-E - 0.05, EAVE + 0.1, OUT + 0.05],
      [E + 0.05, EAVE + 0.1, OUT + 0.05],
      [0, PEAK, -TH],
      [0, PEAK, -TH],
      13,
    );
  }
  {
    const f = F.at(TC, 0, TM);
    for (let i = 0; i < 4; i++) {
      const s = [[1, 1], [1, -1], [-1, -1], [-1, 1]][i], // prettier-ignore
        e = TH + OUT + 0.02;
      f.tube([[s[0] * e, EAVE + 0.12, s[1] * e, 0.1], [0, PEAK + 0.03, 0, 0.1]], 6, mul(TILE, 1.25)); // prettier-ignore
    }
    f.lathe(0, 0, [[0.26, PEAK - 0.1], [0.24, PEAK + 0.15], [0.1, PEAK + 0.25], [0.05, PEAK + 0.7], [0.19, PEAK + 0.9], [0.05, PEAK + 1.05], [0.03, PEAK + 2.2], [0, PEAK + 2.3]], 8, IRON); // prettier-ignore
    for (const a of [0, PI / 2]) f.at(0, 0, 0, a).bx(-0.4, 0.4, PEAK + 1.5, PEAK + 1.54, -0.02, 0.02, IRON, '');
    f.at(0, 0, 0, 0.6).poly([[-0.5, PEAK + 1.9], [-0.1, PEAK + 1.95], [0.5, PEAK + 1.99], [0.1, PEAK + 2.1], [-0.5, PEAK + 2.15], [-0.34, PEAK + 2.02]], 0, IRON); // prettier-ignore
  }
  // ================= the lean-to beside the tower
  const SH = 7.5,
    SD = -TH * 2 + T0; // as deep as the tower
  {
    const s = [windows(F, [15.1], { s: 5.5, sp: 7.0, hw: 0.24, k: 'f' }), windows(F, [15.1], { s: 1.2, sp: 2.6, hw: 0.24, k: 'f' })]; // prettier-ignore
    rubble(F, [[TR, LOW], [W, LOW], [W, SH], [TR, L2 - 0.1]], RUB, s); // prettier-ignore
    ledge(F, TR + 0.01, W + 0.13, L1);
    quoins(F, W, -1, 0.2, L1 - 0.32);
    quoins(F, W, -1, L1 + 0.03, SH);
    F.bar([TR, L2 - 0.12], [W + 0.25, SH - 0.27], 0.16, SD - 0.1, 0.14, mul(TILE, 0.9));
    const q = F.at(W, 0, 0, -PI / 2);
    face(q, 0, -SD, LOW, SH, [
      windows(q, [3.2, 4.0], { s: 5.6, sp: 6.8, hw: 0.27, k: 'f' }),
      windows(q, [3.2, 4.0], { s: 1.2, sp: 2.7, hw: 0.27, k: 'f' }),
    ]);
    quoins(q, 0, 1, 0.2, L1 - 0.32);
  }
  {
    // and a low room on the roof behind it, whose red eaves look round the corner of the tower
    const [u, w0, w1, e, t] = [10.8, SD - 5.2, SD, 11.55, 12.9],
      o = 0.55,
      q = F.at(W, 0, 0, -PI / 2),
      m = (u + W) / 2,
      k = (t - e) / (m - u);
    face(q, -w1, -w0, L2 - 0.2, e, [windows(q, [1.6, 2.6, 3.6].map((d) => d - w1), { s: L2 + 0.75, sp: 10.9, hw: 0.36, k: 'f' })]); // prettier-ignore
    face(F.at(u, 0, 0, PI / 2), w0, w1, L2, e);
    for (const [f, s] of [[F.at(m, 0, w1 - 0.01), 1], [F.at(m, 0, w0, PI), -1]])
      rubble(f, [[u - m, L2], [W - m, L2], [W - m, e], [0, t - 0.03], [u - m, e]].map(([a, v]) => [a, v]), RUB, s > 0 ? [windows(f, [2], { s: 9.95, sp: 11, hw: 0.3, k: 'f' })] : []); // prettier-ignore
    F.tiles([m, t, w1], [m, t, w0 - 0.4], [W + o, e - o * k, w0 - 0.4], [W + o, e - o * k, w1], 8);
    F.tiles([u - o, e - o * k, w1], [u - o, e - o * k, w0 - 0.4], [m, t, w0 - 0.4], [m, t, w1], 8);
    F.bx(W + o - 0.08, W + o, e - o * k - 0.2, e - o * k, w0 - 0.4, w1, WOOD, 'k');
  }
  // ================= the two long sides
  // an arcade below, tall arches with balustrades above; f looks outwards, from a to b
  const loggia = (f, a, b, n, canopy) => {
    const m = (b - a) / n,
      holes = range(n, (i) => {
        const u = a + (i + 0.5) * m,
          up = { u, s: L1 + 0.05, sp: 7.35, hw: m * 0.35, k: 'p', pt: 1.05 };
        f.reveal(up, 1.2, mul(DRESS, 0.8), 0, 5);
        f.pane(up, -1.2, r() < 0.5 ? DIM : DARK, r() < 0.5 ? ROOM : DIM, 5);
        f.band(up, 0.3, 0, 0.035, DRESS, DRESS2, 5);
        f.rail(u - up.hw, u + up.hw, L1 + 0.02, 0.95, -0.12, mul(DRESS2, 1.1), 0.24, 0.11, 0.12);
        if (canopy) f.q([u - up.hw - 0.1, 7.1, 0.75], [u + up.hw + 0.1, 7.1, 0.75], [u + up.hw + 0.1, 7.75, 0.05], [u - up.hw - 0.1, 7.75, 0.05], [0.11, 0.1, 0.085]); // prettier-ignore
        return [
          arch(f, { u, s: 0.1, sp: 2.4, hw: m * 0.31, k: 'p', pt: 1.05 }, { ring: 0.3, door: i % 2 > 0 }),
          opening([u], up),
        ];
      });
    face(f, a, b, LOW, L2, holes.flat());
  };
  const pavilion = (f, a, b, us) => {
    face(f, a, b, LOW, L2, us.flatMap((u) => (Array.isArray(u) ? [u] : [[u]])).flatMap((u) => [
      windows(f, u, { s: 1.15, sp: 3, hw: 0.36, pt: 1.5 }),
      windows(f, u, { s: 5.75, sp: 7.55, hw: 0.36, pt: 1.5 }),
    ])); // prettier-ignore
    for (const [u, s] of [[a, 1], [b, -1]]) {
      quoins(f, u, s, 0.2, L1 - 0.32);
      quoins(f, u, s, L1 + 0.03, L2 - 0.5);
    } // prettier-ignore
  };
  const east = F.at(-W, 0, 0, PI / 2), // its u runs from the back to the front
    west = F.at(W, 0, 0, -PI / 2), // and here from the front to the back
    WG = [-42.9, -36.5, -17.7]; // the wing: its far end, back and front
  pavilion(east, -8.8, 0, [[-4.9, -3.9]]);
  loggia(east, -15.6, -8.8, 2);
  face(east, WG[2] - 0.1, -15.6, LOW, L2);
  face(east, -D, WG[2] - 0.1, 7, L2);
  ledge(east, WG[2], 0.13, L1);
  merlons(east, -D, 0.14, L2, { bk: near(east, ctx) });
  {
    const a = -SD;
    face(west, a, a + 2.6, LOW, L2, [
      windows(west, [a + 1.3], { s: 0.1, sp: 2.3, hw: 0.45, sill: false, shut: true }),
      windows(west, [a + 1.3], { s: 5.9, sp: 7.5, hw: 0.2, stones: 0.2 }),
    ]);
    loggia(west, a + 2.6, a + 18.4, 4, true);
    pavilion(west, a + 18.4, D, [[a + 21, a + 22], a + 26.6]);
    ledge(west, -0.13, D + 0.13, L1);
    merlons(west, a + 5.2, D + 0.14, L2, { bk: near(west, ctx) });
    face(F.at(0, 0, SD), TR, W, SH - 1, L2); // above the lean-to
  }
  // the back: no photo shows it, so it is plain
  {
    const f = F.at(0, 0, -D, PI),
      us = range(5, (i) => -13.2 + i * 6.6);
    face(f, -W, W, LOW, L2, us.flatMap((u) => [windows(f, [u], { s: 1.15, sp: 3, hw: 0.42 }), windows(f, [u], { s: 5.75, sp: 7.5, hw: 0.42 })])); // prettier-ignore
    ledge(f, -W - 0.13, W + 0.13, L1);
    for (const s of [-1, 1]) quoins(f, s * W, -s, 0.2, L2 - 0.5);
    merlons(f, -W - 0.14, W + 0.14, L2, { bk: false, few: true });
  }
  // ================= the roofs
  const RF = L2 + 0.12;
  F.q([-W, RF, 0], [AX, RF, 0], [AX, RF, -D], [-W, RF, -D], FLOOR);
  F.q([AX, RF, BACK], [W, RF, BACK], [W, RF, -D], [AX, RF, -D], FLOOR);
  F.q([AX, L3 + 0.12, 0], [TX, L3 + 0.12, 0], [TX, L3 + 0.12, BACK], [AX, L3 + 0.12, BACK], FLOOR);
  {
    // the room of the third storey, as one sees it from the terrace
    const e = F.at(AX, 0, 0, PI / 2),
      b = F.at(0, 0, BACK, PI),
      tall = { s: RF + 0.02, sp: 11.3, hw: 0.5, sill: false };
    face(e, BACK, 0, L2 - 0.3, L3, [windows(e, [BACK / 2], tall)]);
    face(b, -TX, -AX, L2 - 0.3, L3, [windows(b, [-AX - 2.2], { ...tall, hw: 0.75, sp: 11.1, glass: WARM })]);
    merlons(e, BACK, 0.14, L3);
    merlons(b, -TX, -AX + 0.14, L3, { bk: false, few: true });
    quoins(e, 0, -1, RF + 0.1, L3 - 0.5);
    quoins(e, BACK, 1, RF + 0.1, L3 - 0.5);
    quoins(b, -AX, -1, RF + 0.1, L3 - 0.5);
    drain(e, -0.95, RF, L3 - 0.55);
    turret(AX + 0.42, -0.34, L3 + 0.1);
    turret(AX + 0.42, BACK + 0.34, L3 + 0.1);
  }
  {
    // the great hall: a steep roof of red tiles from behind the front to the back
    const a = -6.1,
      b = 8.1,
      m = (a + b) / 2,
      y = 10.9,
      top = 14.5,
      o = 0.9,
      z = -D + 1.6,
      k = (top - y) / ((b - a) / 2 + o);
    for (const [f, L] of [
      [F.at(a, 0, 0, PI / 2), 1],
      [F.at(b, 0, 0, -PI / 2), -1],
    ]) {
      const [p, q] = L > 0 ? [z, BACK] : [-BACK, -z],
        us = range(5, (i) => lerp(p, q, (i + 0.5) / 5));
      face(f, p, q, RF - 0.1, y + o * k, us.map((u) => windows(f, [u], { s: RF + 0.5, sp: 10.75, hw: 0.45, k: 'f', stones: 0, sill: false, glass: HALL }))); // prettier-ignore
    }
    F.tiles([a - o, y, BACK], [a - o, y, z + 0.5], [m, top, z + 0.5], [m, top, BACK], 18);
    F.tiles([b + o, y, z + 0.5], [b + o, y, BACK], [m, top, BACK], [m, top, z + 0.5], 18);
    F.bx(a - o, a - o + 0.1, y - 0.24, y, z, BACK, WOOD, 'kf');
    F.bx(b + o - 0.1, b + o, y - 0.24, y, z, BACK, WOOD, 'kf');
    F.bx(m - 0.16, m + 0.16, top - 0.06, top + 0.12, z + 0.5, BACK, mul(TILE, 1.25), 'bk');
    const f = F.at(m, 0, z + 0.7, PI),
      h = (b - a) / 2;
    rubble(f, [[-h, RF - 0.1], [h, RF - 0.1], [h, y + o * k], [0, top - 0.02], [-h, y + o * k]], RUB, [windows(f, [-1.5, 0, 1.5], { s: 10.5, sp: 11.9, hw: 0.45, glass: HALL })]); // prettier-ignore
  }
  const cu = -W + 1;
  for (const w of [-1, -7.8, -27.2, -D + 1]) cupola(cu, w, L2 + 0.1);
  for (const w of [-27.2, -D + 1]) cupola(-cu, w, L2 + 0.1);
  // ================= the wing behind, as the map has it. No photo shows it either
  {
    const [x, w0, w1] = WG,
      H = 7.1,
      m = (w0 + w1) / 2,
      f = F.at(0, 0, w1),
      us = range(7, (i) => lerp(x, -W, (i + 0.5) / 7)),
      two = (q, u) => [windows(q, [u], { s: 1.2, sp: 2.8, hw: 0.42, k: 's' }), windows(q, [u], { s: 4.9, sp: 6.3, hw: 0.42, k: 's' })]; // prettier-ignore
    face(f, x, -W, LOW, H, us.flatMap((u) => two(f, u))); // prettier-ignore
    ledge(f, x - 0.1, -W, 4.2);
    const b = F.at(0, 0, w0, PI);
    face(b, W, -x, LOW, H, us.filter((_, i) => i % 4 === 1).flatMap((u) => two(b, -u))); // prettier-ignore
    const e = F.at(x, 0, m, PI / 2),
      h = (w1 - w0) / 2;
    rubble(e, [[-h, LOW], [h, LOW], [h, H], [0, H + 2.6], [-h, H]], RUB, [-4, 4].flatMap((u) => two(e, u))); // prettier-ignore
    for (const s of [-1, 1]) quoins(e, s * h, -s, 0.2, H - 0.2);
    quoins(f, x, 1, 0.2, H - 0.2);
    const k = 2.6 / h;
    F.tiles(
      [x - 0.5, H - 0.7 * k, w1 + 0.7],
      [-W, H - 0.7 * k, w1 + 0.7],
      [-W, H + 2.62, m],
      [x - 0.5, H + 2.62, m],
      12,
    );
    F.tiles([-W, H - 0.7 * k, w0 - 0.7], [x - 0.5, H - 0.7 * k, w0 - 0.7], [x - 0.5, H + 2.62, m], [-W, H + 2.62, m], 12); // prettier-ignore
    F.bx(x - 0.5, -W, H - 0.7 * k - 0.2, H - 0.7 * k, w1 + 0.58, w1 + 0.69, WOOD, 'k');
  }
  // ================= the porch, of dark dressed stone, where the carriages stopped
  {
    const P = 4.6,
      H = 3.25,
      A = L1 + 0.1, // its roof
      B = A + 1.35,
      f = F.at(PX, 0, P),
      o = { s: 0.06, sp: 2.35, hw: 1.16, k: 'p', pt: 1.42 },
      smooth = (q) => stone(q, ctx, 'slabs', F.o[1]),
      PS = [0.19, 0.164, 0.14],
      hole = (q) => [[q.u - q.hw, LOW + 0.02], [q.u + q.hw, LOW + 0.02], ...arc(q, 0, 7).reverse()], // prettier-ignore
      walls = [
        [f, H, [{ ...o, u: -1.5 }, { ...o, u: 1.5 }]],
        [F.at(PX - H, 0, P / 2, PI / 2), P / 2, [{ ...o, u: 0, hw: 1.42, pt: 1.25 }]],
        [F.at(PX + H, 0, P / 2, -PI / 2), P / 2, [{ ...o, u: 0, hw: 1.42, pt: 1.25 }]],
      ]; // prettier-ignore
    for (const [i, [q, h, arches]] of walls.entries()) {
      const end = i ? 0 : 0.14;
      smooth(q).poly(rect(-h, h, LOW, L1), 0, PS, arches.map(hole));
      smooth(q.at(0, 0, -0.62, PI)).poly(rect(-h, h, LOW, L1), 0, PS, arches.map((a) => hole({ ...a, u: -a.u }))); // prettier-ignore
      for (const a of arches) {
        q.reveal({ ...a, s: LOW }, 0.62, DARKST, 0, 7);
        q.band(a, 0.34, 0, 0.05, DARKST, mul(DARKST, 1.25), 7);
        q.band(a, 0.09, 0.05, 0.1, DRESS, DRESS, 7);
      }
      // where the arches rest
      const rest = arches.length > 1 ? [[-h, -2.66], [-0.34, 0.34], [2.66, h]] : [[-h, -1.42], [1.42, h]]; // prettier-ignore
      for (const [a, b] of rest) {
        q.bx(a - 0.02, b + 0.02, o.sp - 0.13, o.sp + 0.02, -0.62, 0.06, DARKST, 'k');
        q.bx(a - 0.02, b + 0.02, -0.4, 0.42, -0.62, 0.06, DARKST, 'kb');
      }
      ledge(q, -h - 0.16 * !i, h + 0.16 * !i, A, 0.16, 0.24, DARKST);
      // the parapet: solid ends with a shield in a wreath, pierced stone between them
      const e = i ? 0.95 : 1.15,
        n = i ? 2 : 4,
        s = (2 * (h - e)) / n,
        y = (A + B) / 2 + 0.02,
        flower = (u, k) => range(20, (j) => {
          const [l, t] = [Math.floor(j / 5) * (PI / 2), (-106 + (j % 5) * 53) * (PI / 180)]; // four round leaves
          return [u + (Math.cos(l) * 0.55 + Math.cos(l + t) * 0.45) * k, y + (Math.sin(l) * 0.55 + Math.sin(l + t) * 0.45) * k]; // prettier-ignore
        }), // prettier-ignore
        holes = range(n, (j) => flower(-h + e + (j + 0.5) * s, Math.min(0.46, s * 0.42)));
      smooth(q).poly(rect(-h, h, A, B), 0, PS, holes);
      smooth(q.at(0, 0, -0.26, PI)).poly(rect(-h, h, A, B), 0, PS, holes.map((c) => c.map(([u, v]) => [-u, v]).reverse())); // prettier-ignore
      for (const c of holes)
        c.forEach((a, j) => {
          const b = c[(j + 1) % c.length];
          q.q([...a, 0], [...b, 0], [...b, -0.26], [...a, -0.26], mul(DARKST, 0.8));
        });
      for (const k of [-1, 1]) {
        const u = k * (h - e / 2);
        const ring = (R, w) => range(16, (j) => [u + Math.cos((j / 8) * PI) * R, y + Math.sin((j / 8) * PI) * R, w]),
          [a, b] = [ring(0.5 * Math.min(1, e), 0.05), ring(0.41 * Math.min(1, e), 0.05)];
        a.forEach((p, j) => q.q(p, a[(j + 1) % 16], b[(j + 1) % 16], b[j], DRESS2));
        q.poly([[u - 0.22, y + 0.26], [u - 0.22, y - 0.06], [u - 0.12, y - 0.22], [u, y - 0.31], [u + 0.12, y - 0.22], [u + 0.22, y - 0.06], [u + 0.22, y + 0.26]], 0.04, DRESS2); // prettier-ignore
        for (const x of [-1, 1])
          for (const z of [-1, 1]) q.poly(range(8, (j) => [u + x * 0.43 * e + Math.cos((j * PI) / 4) * 0.08, y + z * 0.47 + Math.sin((j * PI) / 4) * 0.08]), 0.014, DARK); // prettier-ignore
      }
      q.bx(-h - 0.14 - end, h + 0.14 + end, B, B + 0.12, -0.34, 0.14, DARKST, '');
      q.bx(-h - 0.24 - end, h + 0.24 + end, B + 0.12, B + 0.26, -0.38, 0.24, DRESS, '');
      const m = Math.round((h * 2) / 0.3);
      for (let j = 0; j < m; j++) near(q, ctx).ball(lerp(-h, h, (j + 0.5) / m), B + 0.06, 0.16, 0.05, DRESS2, 5, 1, 3);
    }
    f.q([-H, A - 0.02, 0], [H, A - 0.02, 0], [H, A - 0.02, -P], [-H, A - 0.02, -P], FLOOR); // roof
    f.q([-H, L1 - 0.5, -P], [H, L1 - 0.5, -P], [H, L1 - 0.5, 0], [-H, L1 - 0.5, 0], [0.3, 0.25, 0.19]); // ceiling
    f.q([-H, 0.04, 0], [H, 0.04, 0], [H, 0.04, -P], [-H, 0.04, -P], FLOOR);
    F.steps(PX - 1.7, PX + 1.7, -1, 0.1, 0.02, 0.75, 2, DRESS2);
    // a lamp under the vault
    f.tube([[0, L1 - 0.5, -P / 2, 0.015], [0, 3.75, -P / 2, 0.015]], 4, IRON); // prettier-ignore
    f.lathe(
      0,
      -P / 2,
      [
        [0.16, 3.3],
        [0.2, 3.42],
        [0.17, 3.68],
        [0.05, 3.78],
      ],
      8,
      lit(6, 3.4, 1.2),
    );
    glowAt(f, ctx, 0, 3.1, -P / 2, [150, 88, 36], 12);
    // the winged beasts at its corners, which spit the rain
    for (const s of [-1, 1]) {
      const q = f.at(s * H, 0, 0, (-s * PI) / 4),
        y = A - 0.12,
        t = [0.24, 0.2, 0.155];
      q.bx(-0.16, 0.16, y - 0.42, y - 0.02, -0.1, 0.3, DARKST, 'k');
      q.tube([[0, y - 0.05, 0.1, 0.13], [0, y + 0.06, 0.4, 0.17], [0, y + 0.22, 0.66, 0.13], [0, y + 0.3, 0.82, 0.13]], 8, t); // prettier-ignore
      q.ball(0, y + 0.33, 0.92, 0.15, t, 8, 0.9, 5);
      q.tube([[0, y + 0.36, 0.98, 0.1], [0, y + 0.34, 1.16, 0.07]], 7, t); // prettier-ignore
      q.tube([[0, y + 0.24, 0.95, 0.07], [0, y + 0.18, 1.1, 0.05]], 6, t); // prettier-ignore
      for (const k of [-1, 1]) {
        q.tri([k * 0.08, y + 0.44, 0.86], [k * 0.14, y + 0.42, 0.9], [k * 0.13, y + 0.58, 0.85], t);
        q.sheet([[[k * 0.14, y + 0.02, 0.5], [k * 0.2, y + 0.0, 0.3], [k * 0.22, y - 0.02, 0.12]], [[k * 0.15, y + 0.24, 0.58], [k * 0.26, y + 0.22, 0.34], [k * 0.28, y + 0.14, 0.12]], [[k * 0.15, y + 0.36, 0.6], [k * 0.22, y + 0.4, 0.4], [k * 0.24, y + 0.32, 0.2]]], t); // prettier-ignore
      }
    }
  }
  // ================= in front of it: the planted bed at the tower, and the edge of the lawn across the drive
  const bed = (a, b, w0, w1) => {
    const y = ground(F, ctx, (a + b) / 2, (w0 + w1) / 2);
    F.sb(a, b, y - 0.6, y + 0.2, w0, w1, [0.2, 0.17, 0.14], 0.04);
    const n = Math.round((b - a) / 0.75);
    for (let i = 0; i < n; i++) {
      const s = 0.36 + r() * 0.2;
      shrub(
        F,
        ctx,
        lerp(a + 0.3, b - 0.3, (i + 0.5) / n),
        y + 0.15,
        lerp(w0, w1, 0.35 + r() * 0.3),
        s,
        s * 1.7,
        40,
        mul(GREEN, 0.5 + r() * 0.7),
      );
    }
  };
  bed(TX + 0.4, W - 0.2, 0.75, 1.85);
  for (const u of [-15.9, -14.7, -13.3, -11.7, -10.2, -9]) {
    const y = ground(F, ctx, u, 0.6),
      k = 0.8 + r() * 0.5;
    F.lathe(u, 0.6, [[0.12, y - 0.05], [0.19, y + 0.3], [0.21, y + 0.32], [0.17, y + 0.33]], 8, [0.2, 0.075, 0.04]); // prettier-ignore
    shrub(F, ctx, u, y + 0.3, 0.6, 0.27 * k, 0.62 * k, 24, mul(GREEN, 0.7 + r() * 0.6));
  }
  {
    // the name on a low wall of the same stone: so it can be read from the drive. Not in the photos
    const q = F.at(9.6, 0, 9.6),
      y = ground(F, ctx, 9.6, 9.6),
      H = 3.3;
    slab(q, ctx, 'basalt', -H, H, y - 0.6, y + 1.5, -0.22, 0.22, RUB, 0.04);
    slab(q, ctx, 'slabs', -H - 0.08, H + 0.08, y + 1.5, y + 1.64, -0.3, 0.3, DRESS2, 0.03);
    q.sb(-H + 0.22, H - 0.22, y + 0.2, y + 1.36, 0.2, 0.25, [0.02, 0.019, 0.021], 0.015, 'k');
    q.txt('coepN', 0, y + 0.75, 0.262, 0.58, lit(0.95, 0.72, 0.36), { fit: 5.7 });
    q.txt('coepE', 0, y + 0.36, 0.262, 0.27, lit(0.8, 0.62, 0.32), { fit: 5.6 });
    wallOf(F, ctx, 9.6 - H, 9.6, 9.6 + H, 9.6);
    glowAt(F, ctx, 9.6, y + 0.9, 11.4, [26, 17, 8], 6);
  }
  for (const [a, b] of [[-16, -4.4], [13.6, 20]]) {
    const n = Math.round((b - a) / 1.5),
      at = (k, v) => [lerp(a, b, k / n), ground(F, ctx, lerp(a, b, k / n), 9) + v, 9];
    for (let i = 0; i <= n; i++) {
      const p = at(i, 0);
      F.tube([at(i, -0.3).concat(0.05), at(i, 0.86).concat(0.05)], 6, BLACK);
      F.ball(p[0], p[1] + 0.9, p[2], 0.07, BLACK, 6, 1, 3);
      if (i < n && i % 2 === 0) for (const v of [0.3, 0.72]) F.tube([at(i, v).concat(0.028), at(i + 1, v).concat(0.028)], 4, BLACK); // prettier-ignore
    }
    wallOf(F, ctx, a, 9, b, 9);
  } // prettier-ignore
  // ================= light: warm lamps in the beds, so that the tower stands out of the dark up to its hat
  for (const [u, v, w, c, far] of [
    [TC, 2.2, 7, 1, 20],
    [TC, 11, 7.5, 0.8, 18],
    [TC, 19.3, TM + TH + 1.7, 0.16, 7],
    [-12.4, 2.4, 6, 0.75, 18],
    [-5.5, 8.5, 7.5, 0.6, 17],
    [-W - 6, 2.4, -9, 0.6, 18],
    [W + 5.5, 2.6, -15, 0.6, 20],
  ])
    glowAt(F, ctx, u, v, w, [155 * c, 100 * c, 50 * c], far);
  // ================= where a car cannot go
  const line = [[-W, 0], [W, 0], [W, -D], [-W, -D], [-W, WG[1]], [WG[0], WG[1]], [WG[0], WG[2]], [-W, WG[2]], [-W, 0]]; // prettier-ignore
  line.slice(1).forEach((p, i) => wallOf(F, ctx, ...line[i], ...p));
  for (const u of [PX - 2.95, PX, PX + 2.95]) postAt(F, ctx, u, 4.3, 0.4);
}
