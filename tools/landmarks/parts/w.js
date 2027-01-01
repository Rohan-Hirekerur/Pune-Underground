// ===== Mahatma Phule Mandai, the vegetable market of 1886: eight wings of black stone and tiles round a tower with eight sides =====
// Measured from the footprint in the map and from five photos together. Origin: the middle of the tower; w runs out along the front wing (north-west, the one with the clock).
// The other wings follow every 45 degrees and are all alike. A side of the tower and of the gallery looks along each wing, their corners stand over the valleys between the roofs
function mandai(g, l, ctx) {
  const F = frame(g, l, ctx, 0.4), // the street rises 1.3 m from its north side to its south side
    K = Math.tan(PI / 8), // half a side of an octagon, for each metre from its middle
    PALE = [0.33, 0.3, 0.245], // dressed stone, weathered
    INK = [0.055, 0.052, 0.052],
    LIME = [0.5, 0.45, 0.35],
    CLAY = [0.34, 0.115, 0.06],
    RED = [0.18, 0.07, 0.045],
    ROSY = [0.15, 0.105, 0.085], // the darker stones in the arches,
    FRET = [0.2, 0.25, 0.27], // the cut boards along the eaves, once blue
    TIMBER = [0.38, 0.36, 0.31],
    LEAD = [0.27, 0.28, 0.27],
    FRAME = [0.16, 0.075, 0.035],
    [END, WIDE, SIDE] = [38.4, 9.0, 8.7], // where a wing ends, half its width, the line of its open sides
    EAVE = [9.35, 4.62], // [from the middle, height] of the main roof, and below and above its step
    STEP = [2.7, 8.2],
    CAP = [3.05, 8.45],
    RIDGE = 9.95,
    roofAt = (u) => lerp(EAVE[1], STEP[1], (EAVE[0] - u) / (EAVE[0] - STEP[0])),
    [TR, T0, T1] = [7.4, 15.4, 21.9], // tower: from its middle to a side, foot, top of the wall
    [GR, G0, G1] = [13.1, 8.7, 12.05], // gallery: the same, and its eave
    SKIRT = [14.3, G1, 7.3, 15.85],
    SPIRE = [[5.9, 21.7], [5.2, 22.9], [4.15, 24.9], [3.1, 27], [2.15, 29.1], [1.35, 31.05]], // prettier-ignore
    spireAt = (v) => {
      const i = Math.max(1, SPIRE.findIndex((p) => p[1] >= v)), // prettier-ignore
        [a, b] = [SPIRE[i - 1], SPIRE[i]];
      return lerp(a[0], b[0], (v - a[1]) / (b[1] - a[1]));
    },
    rnd = ctx.rnd,
    pick = (A) => A[Math.floor(rnd() * A.length)],
    side = (i) => F.at(0, 0, 0, (i * PI) / 4),
    // a roof of clay tiles: every course a little different, and not the same along its length either. a-b is the lower edge, d-c the upper one
    clay = (f, a, b, c, d, rows, cols, t = CLAY) => {
      const at = (i, j) => range(3, (k) => lerp(lerp(a[k], b[k], i / cols), lerp(d[k], c[k], i / cols), j / rows));
      for (let j = 0; j < rows; j++)
        for (let i = 0; i < cols; i++) {
          const k = 0.82 + 0.34 * rnd();
          f.q(at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1), mul(t, 1.08 * k), mul(t, 0.6 * k));
        }
    },
    // a cut board under an eave, from a to b as seen from outside: [u, w]
    fret = (f, a, b, v, h, pitch, t = FRET) => {
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / pitch)),
        p = (k, y) => [lerp(a[0], b[0], k), v + y, lerp(a[1], b[1], k)];
      f.q(p(0, -h), p(1, -h), p(1, 0), p(0, 0), t, mul(t, 1.2));
      for (let i = 0; i < n; i++) f.tri(p(i / n, -h), p((i + 0.5) / n, -h * 2.1), p((i + 1) / n, -h), t, mul(t, 0.7));
    },
    // a ledge round an octagon, one side of it, mitred at the corners. r: how far its wall is from the middle
    ledge = (f, r, v0, v1, out, t, u = 0) => {
      const [a, b] = [r * K, (r + out) * K];
      for (const s of u ? [-1, 1] : [0]) {
        const [x0, x1, y0, y1] = s ? (s > 0 ? [u, a, u, b] : [-a, -u, -b, -u]) : [-a, a, -b, b];
        f.f(y0, y1, v0, v1, r + out, t);
        f.q([y0, v1, r + out], [y1, v1, r + out], [x1, v1, r], [x0, v1, r], mul(t, 1.15));
        f.q([x0, v0, r], [x1, v0, r], [y1, v0, r + out], [y0, v0, r + out], mul(t, 0.6));
        if (s) f.q(...((c) => (s > 0 ? c : c.reverse()))([[u, v0, r], [u, v0, r + out], [u, v1, r + out], [u, v1, r]]), t); // prettier-ignore
      }
    },
    slat = (f, [a, b], [c, d], th, w, t) => {
      const L = Math.hypot(c - a, d - b) * 2,
        [x, y] = [((b - d) / L) * th, ((c - a) / L) * th];
      f.q([a - x, b - y, w], [c - x, d - y, w], [c + x, d + y, w], [a + x, b + y, w], t);
    },
    hole = (q, n) => [[q.u - q.hw, q.s], ...arc(q, 0, n), [q.u + q.hw, q.s]],
    // a heap of vegetables, piece by piece, one row resting on the other: each piece round, bright towards the bulb and dark at its foot
    heap = (f, u, v, w, r, t, rows) => {
      for (const [j, n] of rows.entries())
        for (let i = 0; i < n; i++) {
          const k = (0.5 + (0.5 * (j + 1)) / rows.length) * (0.8 + 0.4 * rnd()),
            [x, y, z] = [u + (i - (n - 1) / 2) * r * 1.9 + (rnd() - 0.5) * r * 0.3, v + r * (0.85 + j * 1.5), w - j * r * 0.9 + (i % 2) * 0.01], // prettier-ignore
            e = r * (0.94 + 0.16 * rnd()),
            at = (c, d) => [x + c * e, y + d * e, z],
            tone = (q) => lit(...mul(t, q * k));
          f.q(at(-0.5, -0.87), at(0.5, -0.87), at(1, 0), at(-1, 0), tone(0.1), tone(0.5));
          f.q(at(-1, 0), at(1, 0), at(0.5, 0.87), at(-0.5, 0.87), tone(0.5), tone(1));
        }
    },
    bulb = (f, u, v, w, r, t) => f.ball(u, v, w, r, t, 5, 1.2, 3),
    // the flower on a gable: a turned stem, a bud, and leaves that curl outwards
    fleur = (f, v, k, t, leaves = 4) => {
      f.lathe(0, 0, [[0.34, 0], [0.34, 0.22], [0.19, 0.4], [0.31, 0.7], [0.12, 0.86], [0.2, 1.3], [0.17, 1.6], [0, 1.85]].map(([r, y]) => [r * k, v + y * k]), 9, t); // prettier-ignore
      for (let i = 0; i < leaves; i++)
        f.at(0, v, 0, (i * 2 * PI) / leaves).tube([[0, 1.02, 0.06, 0.07], [0, 1.38, 0.28, 0.12], [0, 1.34, 0.48, 0.12], [0, 1.1, 0.5, 0.04]].map((p) => p.map((q) => q * k)), 6, t); // prettier-ignore
    };

  // --- the end of a wing: a gable between two lower halves, all of black stone with pale dressings. w = 0 is its wall
  const gable = (f, clock) => {
    const S = stone(f, ctx, 'basalt'),
      C = stone(f, ctx, 'concrete'),
      arches = [-1, 1].map((s) => ({ u: s * 1.55, s: 1.05, sp: 4.75, hw: 1.28, k: 'p', pt: 1.45 })),
      [A, B] = arches,
      n = 5,
      top = (x) => {
        const R = (1.28 ** 2 + rise(A) ** 2) / 2.56;
        return A.sp + Math.sqrt(Math.max(0, R * R - (Math.abs(x) + R - 1.28) ** 2));
      };
    S.poly([[-3.35, -1.5], [3.35, -1.5], [3.35, 9.1], [0, 10.9], [-3.35, 9.1]], 0, BASALT, [[[A.u - A.hw, A.s], ...arc(A, 0, n), ...arc(B, 0, n), [B.u + B.hw, B.s]]]); // prettier-ignore
    // its back, over the roof
    f.poly([[-4.3, 5], [4.3, 5], [4.3, 9.1], [0, 10.9], [-4.3, 9.1]], -0.5, mul(BASALT, 0.5)); // prettier-ignore
    for (const q of arches) {
      // the head is closed with boards; below them a grille, and the light of the stalls behind it
      const s = Math.sign(q.u),
        x = q.u + s * q.hw,
        c = arc(q, 0, n);
      for (let i = 0; i + 1 < c.length; i++) f.q([...c[i + 1], 0], [...c[i], 0], [...c[i], -0.34], [...c[i + 1], -0.34], mul(PALE, 0.7)); // prettier-ignore
      f.q(...((p) => (s < 0 ? p : p.reverse()))([[x, q.s, 0], [x, q.s, -0.42], [x, q.sp, -0.42], [x, q.sp, 0]]), mul(BASALT, 0.9)); // prettier-ignore
      for (let i = 0; i < 9; i++) {
        const [a, b] = [lerp(-1.28, 1.28, i / 9), lerp(-1.28, 1.28, (i + 1) / 9)],
          t = mul([0.42, 0.39, 0.32], 0.75 + 0.35 * ((i * 5) % 3) * 0.5);
        f.q([q.u + a, 4.62, -0.3 + 0.03 * (i % 2)], [q.u + b, 4.62, -0.3 + 0.03 * (i % 2)], [q.u + b, top(b), -0.3 + 0.03 * (i % 2)], [q.u + a, top(a), -0.3 + 0.03 * (i % 2)], mul(t, 0.8), t); // prettier-ignore
      }
      f.bx(q.u - q.hw, q.u + q.hw, 4.5, 4.64, -0.36, -0.2, FRAME, 'klr');
      for (let i = 1; i < 8; i++) slat(f, [q.u + lerp(-1.28, 1.28, i / 8), 2.6], [q.u + lerp(-1.28, 1.28, i / 8), 4.5], 0.035, -0.28, INK); // prettier-ignore
      for (let i = 1; i < 6; i++) f.f(q.u - 1.28, q.u + 1.28, lerp(2.6, 4.5, i / 6) - 0.017, lerp(2.6, 4.5, i / 6) + 0.017, -0.29, INK); // prettier-ignore
      // the parapet below the grille, with three blind arches
      f.f(q.u - 1.28, q.u + 1.28, 1.05, 2.5, -0.16, mul(LIME, 0.62));
      C.bx(q.u - 1.28, q.u + 1.28, 2.48, 2.62, -0.4, -0.06, PALE, 'klr');
      for (const k of [-0.82, 0, 0.82]) {
        const p = { u: q.u + k, s: 1.22, sp: 1.9, hw: 0.32, k: 'p', pt: 1.2 };
        f.pane(p, -0.145, mul(LIME, 0.3), mul(LIME, 0.16), 3);
      }
      f.band(q, 0.4, 0, s > 0 ? 0.062 : 0.05, PALE, ROSY, 5);
      C.bx(x - (s > 0 ? 0.02 : 0.42), x + (s > 0 ? 0.42 : 0.02), 4.58, 4.76, -0.02, 0.1, PALE, 'k');
    }
    f.f(-2.84, 2.84, 1.05, 6.7, -0.62, lit(0.85, 0.42, 0.13), lit(0.2, 0.09, 0.03));
    C.bx(-2.9, 2.9, 0.93, 1.06, -0.4, 0.1, PALE, 'kb');
    // the round column between the two arches
    C.lathe(0, -0.16, [[0.3, 1.05], [0.3, 1.25], [0.2, 1.36], [0.19, 4.12], [0.25, 4.18], [0.36, 4.62], [0.36, 4.78]], 8, PALE); // prettier-ignore
    f.rose(0, 7.05, 0.46, LIME, DARK, 0.08, 10);
    // corbels, the ledges over them, broad pilasters with their caps
    for (let i = 0; i < 9; i++) f.bx(lerp(-3.05, 3.05, i / 8) - 0.18, lerp(-3.05, 3.05, i / 8) + 0.18, 7.82, 8.18, 0, 0.17, RED, 'kt'); // prettier-ignore
    C.bx(-3.3, 3.3, 8.18, 8.32, 0, 0.22, PALE, 'klr');
    C.bx(-3.3, 3.3, 8.92, 9.06, 0, 0.14, PALE, 'klr');
    if (clock) {
      const ring = (r, w, t) => f.poly(range(28, (i) => [Math.cos((i / 14) * PI) * r, 9.72 + Math.sin((i / 14) * PI) * r]), w, t); // prettier-ignore
      ring(0.74, 0.07, INK);
      ring(0.68, 0.085, lit(0.72, 0.68, 0.56));
      for (let i = 0; i < 12; i++) {
        const [c, s] = [Math.cos((i * PI) / 6), Math.sin((i * PI) / 6)];
        slat(f, [c * 0.5, 9.72 + s * 0.5], [c * 0.62, 9.72 + s * 0.62], i % 3 ? 0.045 : 0.085, 0.095, INK);
      }
      slat(f, [0.04, 9.66], [-0.24, 10.02], 0.07, 0.1, INK); // eight minutes past ten
      slat(f, [-0.06, 9.63], [0.38, 10.05], 0.05, 0.105, INK);
    } else f.rose(0, 9.72, 0.6, LIME, DARK, 0.08, 10);
    for (const s of [-1, 1]) {
      const at = (a, b) => (s > 0 ? [a, b] : [-b, -a]),
        u = s * 3.83,
        cap = f.at(u, 0, -0.14);
      S.sb(...at(3.3, 4.36), -1.5, 9.06, -0.55, 0.27, BASALT, 0.035, 'b');
      C.bx(...at(3.24, 4.42), 4.26, 4.4, -0.3, 0.31, PALE, 'k');
      C.bx(...at(3.2, 4.46), 8.78, 8.9, -0.62, 0.35, PALE, '');
      C.bx(...at(3.1, 4.56), 9.04, 9.3, -0.72, 0.46, PALE, '');
      stone(cap, ctx, 'concrete').loft([[9.3, 0.58, 0.48, 0.1], [9.9, 0.22, 0.2, 0.1]], PALE, 1); // prettier-ignore
      cap.lathe(0, 0, [[0.19, 9.88], [0.13, 10.02], [0.21, 10.17], [0.26, 10.34], [0.21, 10.52], [0.1, 10.66], [0, 10.72]], 12, mul(PALE, 0.9)); // prettier-ignore
      C.bar(...((p) => (s > 0 ? p.reverse() : p))([[s * 3.5, 9.04], [0, 10.92]]), 0.27, -0.56, 0.24, PALE); // prettier-ignore
      // the lower half: a window with its striped arch, and a sloping coping
      const q = { u: s * 6.3, s: 1.95, sp: 4.2, hw: 0.72, k: 's', fl: 0.42 };
      S.poly([[s * 4.3, -1.5], [s * 8.3, -1.5], [s * 8.3, 5.1], [s * 4.3, 7.3]], 0, BASALT, [hole(q, 3)]); // prettier-ignore
      f.poly([[s * 4.3, 3], [s * 8.3, 3], [s * 8.3, 5.1], [s * 4.3, 7.3]], -0.5, mul(BASALT, 0.5)); // prettier-ignore
      f.win(q, { d: 0.3, glass: lit(0.5, 0.25, 0.08), frame: FRAME, stone: PALE, stripe: ROSY, bars: 2, ring: 0.42, n: 5, out: 0.05 }); // prettier-ignore
      for (const k of [-0.36, 0.36]) f.f(q.u + k - 0.29, q.u + k + 0.29, 2.02, 2.66, -0.235, FRAME, mul(FRAME, 1.5)); // the lower half of its doors is wood
      C.bx(q.u - 0.95, q.u + 0.95, 1.78, 1.94, -0.02, 0.15, PALE, 'k');
      for (const [a, b] of [[4.36, 5.45], [7.15, 8.15]]) C.bx(...at(a, b), 4.22, 4.34, 0, 0.07, PALE, 'klr'); // prettier-ignore
      C.bar(...((p) => (s > 0 ? p.reverse() : p))([[s * 8.45, 5.02], [s * 4.3, 7.3]]), 0.32, -0.56, 0.16, PALE); // prettier-ignore
      // the pier at the corner, with a stone bud on it
      const pier = f.at(s * 8.6, 0, -0.35);
      stone(pier, ctx, 'basalt').sb(-0.45, 0.45, -1.5, 5.35, -0.55, 0.55, BASALT, 0.05);
      stone(pier, ctx).bx(-0.5, 0.5, 4.95, 5.05, -0.6, 0.6, PALE, '');
      stone(pier, ctx, 'concrete').bx(-0.6, 0.6, 5.33, 5.56, -0.7, 0.7, PALE, '');
      stone(pier, ctx, 'concrete').loft([[5.55, 0.46, 0.5, 0.16], [5.74, 0.49, 0.52, 0.26], [5.94, 0.44, 0.46, 0.3], [6.14, 0.3, 0.31, 0.25], [6.32, 0.13, 0.13, 0.12], [6.66, 0.05, 0.05, 0.045]], PALE, 2, 't'); // prettier-ignore
    }
    S.sb(-3.3, 3.3, -1.5, 0.5, -0.1, 0.12, BASALT, 0.05, 'bk');
    const fin = f.at(0, 0, -0.16);
    stone(fin, ctx, 'concrete').loft([[10.8, 0.58, 0.36, 0.05], [11.2, 0.5, 0.34, 0.05], [11.24, 0.6, 0.42, 0.06], [11.38, 0.56, 0.4, 0.06], [11.5, 0.3, 0.3, 0.1]], PALE, 1, 't'); // prettier-ignore
    fleur(fin, 11.45, 1.08, mul(PALE, 0.85));
  };

  // --- a wing: roof in two steps, open on both sides under its eaves, stalls and bulbs inside
  const GREENS = [[0.5, 0.05, 0.02], [0.1, 0.26, 0.04], [0.55, 0.36, 0.03], [0.34, 0.1, 0.12], [0.13, 0.05, 0.13], [0.36, 0.22, 0.1], [0.62, 0.2, 0.02], [0.2, 0.34, 0.06], [0.56, 0.52, 0.42]]; // prettier-ignore
  const wing = (i) => {
    const f = side(i),
      out = END - 0.45, // the roof ends behind the gable
      eave = END - 0.91, // and its eave behind the pier at the corner
      deep = 12.85, // and runs in under the gallery
      bays = 6,
      bay = (k) => lerp(END - 0.95, SIDE / K + 0.05, k / bays);
    f.q([-SIDE, 0.06, END - 0.6], [SIDE, 0.06, END - 0.6], [SIDE, 0.06, SIDE / K], [-SIDE, 0.06, SIDE / K], [0.12, 0.1, 0.08]); // prettier-ignore
    f.q([-SIDE, 0.06, SIDE / K], [SIDE, 0.06, SIDE / K], [3, 0.06, 7.24], [-3, 0.06, 7.24], [0.12, 0.1, 0.08]);
    // what closes the view along the middle: the backs of the stalls, and the dark under the roof
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [END - 0.6, 6] : [6, END - 0.6], // a face to each side, or half of the halls are open to the far street
        at = (y0, y1) => [[s * 0.02, y0, b], [s * 0.02, y0, a], [s * 0.02, y1, a], [s * 0.02, y1, b]]; // prettier-ignore
      f.q(...at(0, 2.5), lit(0.1, 0.05, 0.02), lit(0.27, 0.125, 0.043));
      f.q(...at(2.5, 8.9), lit(0.27, 0.125, 0.043), lit(0.01, 0.005, 0.003));
    }
    for (const s of [-1, 1]) {
      const P = (u, v, w) => [s * u, v, w],
        // a patch of this side, given as outer end, inner end below and above, turned so that it faces outwards
        way = (a, b, c, d) => (s > 0 ? [a, b, c, d] : [b, a, d, c]),
        flank = f.at(s * SIDE, 0, 0, (-s * PI) / 2), // u along the side, outwards w
        fine = near(flank, ctx),
        along = (w) => -s * w; // where a place along the wing is there
      // tiles
      const m = deep * K;
      clay(f, ...way(P(EAVE[0], EAVE[1], eave), P(EAVE[0], EAVE[1], EAVE[0] / K), P(m, roofAt(m), deep), P(m, roofAt(m), out)), 9, 2); // prettier-ignore
      clay(f, ...way(P(m, roofAt(m), out), P(m, roofAt(m), deep), P(...STEP, deep), P(...STEP, out)), 5, 2);
      f.q(...way(P(STEP[0], STEP[1], out), P(STEP[0], STEP[1], deep), P(STEP[0], 8.62, deep), P(STEP[0], 8.62, out)), mul(WOOD, 0.5)); // prettier-ignore
      clay(f, ...way(P(...CAP, out), P(...CAP, 14.6), P(0, RIDGE, 14.6), P(0, RIDGE, out)), 5, 2);
      const ends = (u, a, b) => (s > 0 ? [[u, a], [u, b]] : [[-u, b], [-u, a]]); // prettier-ignore
      fret(f, ...ends(EAVE[0] + 0.02, eave, (EAVE[0] + 0.02) / K), EAVE[1] + 0.05, 0.17, 0.34);
      fret(f, ...ends(CAP[0] + 0.02, out, 14.6), CAP[1] + 0.03, 0.12, 0.8, mul(FRET, 0.8));
      // the gutter in the valley
      if (s > 0) f.tube([P(EAVE[0], EAVE[1] + 0.03, EAVE[0] / K), P(m, roofAt(m) + 0.02, deep)].map((p) => [...p, 0.13]), 5, [0.16, 0.16, 0.16]); // prettier-ignore
      // posts with brackets, the beam on them, a parapet with a sloping shelf of vegetables behind it
      const [a, b] = [along(bay(0)), along(bay(bays))].sort((x, y) => x - y);
      flank.bx(a, b, 4.12, 4.36, -0.1, 0.08, TIMBER, 'tlr');
      stone(flank, ctx, 'basalt').f(a, b, -1.5, 0.82, 0.05, BASALT);
      stone(flank, ctx, 'concrete').bx(a, b, 0.8, 0.92, -0.2, 0.14, PALE, 'blr');
      flank.q([a, 0.86, -0.2], [b, 0.86, -0.2], [b, 1.35, -1.2], [a, 1.35, -1.2], [0.2, 0.12, 0.07]);
      for (let k = 1; k < bays + (s > 0); k++) {
        const u = along(bay(k));
        flank.bx(u - 0.08, u + 0.08, 0.86, 4.12, -0.1, 0.06, TIMBER, 'tb');
        for (const d of k < bays ? [-1, 1] : [s]) slat(flank, [u + d * 0.05, 3.3], [u + d * 0.75, 4.1], 0.09, 0, TIMBER); // prettier-ignore
      }
      for (let k = 0; k < bays; k++) {
        const at = (q) => along(lerp(bay(k), bay(k + 1), q));
        // three heaps to a bay, each of its own kind, lit by the bulbs over them; from afar only their colour is left
        for (let q = 0; q < 3; q++) {
          const [u, t] = [at(0.19 + q * 0.31), GREENS[(i * 5 + k * 3 + q + (s > 0) * 4 + (k % 2) * 4) % 9]];
          heap(fine, u, 0.92, -0.3, 0.092, t, [5, 4, 3, 2]);
          flank.f(u - 0.2, u + 0.2, 0.96, 1.3, -0.6, lit(...mul(t, 0.3)), lit(...mul(t, 0.6)));
        }
        // the second row further in: crates and sacks, and a bulb over every stall
        flank.bx(...[at(0.12), at(0.84)].sort((x, y) => x - y), 0.06, 1.1 + 0.25 * rnd(), -5.2, -4.2, pick([[0.07, 0.15, 0.06], [0.24, 0.05, 0.03], [0.22, 0.14, 0.07]]), 'bklr'); // prettier-ignore
        for (const q of [0.32, 0.64]) heap(fine, at(q), 1.1, -4.15, 0.12, pick(GREENS), [3, 2, 1]);
        bulb(flank, at(0.5), 2.95, -1.15, 0.085, lit(11, 6.6, 2.4));
        if (k % 2) bulb(fine, at(0.3), 2.7, -4.4, 0.07, lit(8, 4.7, 1.7));
        if (k % 3 === 1) flank.f(...[at(0.2), at(0.5)].sort((x, y) => x - y), 3.7, 3.77, -0.5, COOL);
      }
      // inner posts
      for (let k = 2; k < bays; k += 2) flank.bx(along(bay(k)) - 0.09, along(bay(k)) + 0.09, 0.06, 7.1, -4.45, -4.27, WOOD, 'tb'); // prettier-ignore
      // a lean-to of sheet iron over the traders in the yard, not on every side
      if ((i * 2 + (s > 0)) % 3) {
        const [p0, p1] = [along(bay(0.35)), along(bay(3))].sort((x, y) => x - y),
          n = 16;
        for (let k = 0; k < n; k++) {
          const [x, y] = [lerp(p0, p1, k / n), lerp(p0, p1, (k + 1) / n)],
            t = mul([0.24, 0.25, 0.26], (k % 2 ? 0.75 : 1.1) * (0.85 + 0.3 * rnd())),
            h = (j) => (j % 2 ? 0.05 : 0);
          flank.q([x, 3.16 + h(k), 1.95], [y, 3.16 + h(k + 1), 1.95], [y, 3.72 + h(k + 1), 0.06], [x, 3.72 + h(k), 0.06], t); // prettier-ignore
        }
        flank.bx(p0, p1, 3.07, 3.15, 1.8, 1.88, WOOD, 'lr');
        for (const u of [p0 + 0.1, (p0 + p1) / 2, p1 - 0.1]) {
          flank.tube([[u, ground(flank, ctx, u, 1.84) - 0.2, 1.84, 0.04], [u, 3.1, 1.84, 0.04]], 4, WOOD); // prettier-ignore
          postAt(flank, ctx, u, 1.84, 0.1);
        }
      }
    }
    f.tube([[0, RIDGE + 0.04, out, 0.14], [0, RIDGE + 0.04, 14.55, 0.14]], 6, mul(CLAY, 1.15)); // prettier-ignore
    f.tri([CAP[0], CAP[1], 14.6], [-CAP[0], CAP[1], 14.6], [0, RIDGE, 14.6], WOOD);
    f.lathe(0, 14.7, [[0.13, RIDGE], [0.13, RIDGE + 0.2], [0, RIDGE + 1]], 5, LIME); // prettier-ignore
    gable(f.at(0, 0, END), i === 0);
    // a car stops at the stone ends, at the parapets, and cannot get under the roof
    wallOf(f, ctx, -WIDE - 0.05, END + 0.2, WIDE + 0.05, END + 0.2);
    for (const s of [-1, 1]) wallOf(f, ctx, s * (WIDE + 0.05), END + 0.2, s * (SIDE + 0.15), (SIDE + 0.15) / K);
  };

  // --- the gallery round the upper floor, one side of it: timber posts in pairs, a railing, crossed bars in the upper lights
  const gallery = (i) => {
    const f = side(i),
      fine = near(f, ctx),
      a = GR * K,
      [r0, v0, r1, v1] = SKIRT,
      wallR = 11.4,
      c = wallR * K;
    f.f(-12.85 * K, 12.85 * K, 6.4, 8.4, 12.85, [0.03, 0.028, 0.026]);
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) {
        const [x, y] = [s * lerp(a - 0.1, 2.7, k / 3), s * lerp(a - 0.1, 2.7, (k + 1) / 3)];
        slat(f, [Math.min(x, y), 7.3], [Math.max(x, y), 8.3], 0.07, 12.9, TIMBER);
        slat(f, [Math.min(x, y), 8.3], [Math.max(x, y), 7.3], 0.07, 12.915, TIMBER);
      }
    ledge(f, 12.9, 8.3, 8.46, 0.25, LIME);
    ledge(f, 12.9, 8.5, 8.72, 0.45, LIME);
    for (let k = 0; k < 7; k++) f.bx(lerp(-4.9, 4.9, k / 6) - 0.09, lerp(-4.9, 4.9, k / 6) + 0.09, 8.3, 8.5, 13.1, 13.3, mul(LIME, 0.8), 'ktb'); // prettier-ignore
    f.q([-a, G0, GR], [a, G0, GR], [c, G0, wallR], [-c, G0, wallR], WOOD);
    // the rooms behind it
    f.f(-c, c, G0, 13.2, wallR, [0.3, 0.235, 0.16], [0.12, 0.09, 0.06]);
    for (const k of [-1, 0, 1]) {
      const u = k * 2.9,
        on = (i * 3 + k + 4) % 5 === 0;
      f.f(u - 0.62, u + 0.62, G0, 11.2, wallR + 0.02, mul(FRAME, 0.8), FRAME);
      for (const x of [-0.29, 0.29]) {
        f.f(u + x - 0.23, u + x + 0.23, 9.9, 11.05, wallR + 0.04, on ? lit(0.9, 0.48, 0.17) : mul(DARK, 1.6));
        f.f(u + x - 0.23, u + x + 0.23, G0 + 0.15, 9.7, wallR + 0.04, mul(FRAME, 1.5));
      }
    }
    f.spark(0, 11.5, 12.3, 0.1, lit(6, 3.7, 1.5));
    const posts = [-a + 0.1, -a + 0.42, -1.98, -1.66, 1.66, 1.98, a - 0.42, a - 0.1];
    for (const u of posts) f.bx(u - 0.065, u + 0.065, G0, G1 + 0.2, GR - 0.13, GR, TIMBER, 'tbk');
    for (const [v, h, w] of [
      [9.62, 0.08, 0],
      [11.18, 0.12, -0.012],
      [12.0, 0.18, -0.012],
    ])
      f.bx(-a, a, v, v + h, GR - 0.1, GR - 0.02 + w, TIMBER, 'klr');
    for (const [x, y] of [
      [posts[1], posts[2]],
      [posts[3], posts[4]],
      [posts[5], posts[6]],
    ])
      for (let k = 0; k < 3; k++) {
        const [p, q] = [lerp(x, y, k / 3) + 0.06, lerp(x, y, (k + 1) / 3) - 0.06];
        if (k) f.f(p - 0.09, p - 0.03, 9.68, 12.0, GR - 0.06, TIMBER);
        f.f(p - 0.03, q + 0.03, 11.28, 12.0, GR - 0.09, [0.09, 0.085, 0.075]);
        slat(fine, [p, 11.32], [q, 11.98], 0.04, GR - 0.07, TIMBER);
        slat(fine, [p, 11.98], [q, 11.32], 0.04, GR - 0.08, TIMBER);
      }
    // scrolled iron, drawn as upright bars with rings between them
    for (let k = 0; k < 26; k++) {
      const u = lerp(-a + 0.2, a - 0.2, k / 25);
      fine.f(u - 0.018, u + 0.018, G0 + 0.12, 9.62, GR - 0.05, INK);
      if (k < 25) slat(fine, [u + 0.05, k % 2 ? 9.0 : 9.36], [u + 0.36, k % 2 ? 9.36 : 9.0], 0.035, GR - 0.055, INK);
    }
    f.bx(-a, a, G0 + 0.06, G0 + 0.12, GR - 0.07, GR - 0.03, INK, 'klr');
    // the roof over it, up to the wall of the tower
    clay(f, [-r0 * K, v0, r0], [r0 * K, v0, r0], [r1 * K, v1, r1], [-r1 * K, v1, r1], 10, 3);
    fret(f, [-r0 * K, r0 + 0.02], [r0 * K, r0 + 0.02], v0 + 0.06, 0.14, 0.55, mul(TIMBER, 0.75));
    const e = F.at(0, 0, 0, ((i + 0.5) * PI) / 4),
      z = Math.hypot(1, K);
    e.tube([[0, v0 + 0.05, r0 * z, 0.13], [0, v1 + 0.05, r1 * z, 0.13]], 6, mul(CLAY, 1.15)); // prettier-ignore
    e.lathe(0, r0 * z - 0.02, [[0, v0 - 0.6], [0.09, v0 - 0.35], [0.06, v0]], 5, TIMBER); // prettier-ignore
  };

  // --- the tower, one side of it
  const tower = (i) => {
    const f = side(i).at(0, 0, TR),
      m = side(i),
      S = stone(f, ctx, 'basalt'),
      a = TR * K,
      low = i === 1 ? 18.3 : 16.3, // behind the board the window is shorter
      q = { u: 0, s: low, sp: 20.3, hw: 1.38, k: 'p', pt: 1.06 },
      lights = [-1, 1].map((s) => ({ u: s * 0.59, s: low + 0.16, sp: 19.95, hw: 0.4, k: 'p', pt: 1.45 })),
      eye = range(12, (k) => {
        const t = (k * PI) / 6,
          r = k % 3 ? 0.235 : 0.15; // four leaves
        return [Math.cos(t + PI / 4) * r, 21.02 + Math.sin(t + PI / 4) * r];
      }),
      gab = 1.8;
    S.poly([[-a, T0], [a, T0], [a, T1], [gab, T1], [0, 23.15], [-gab, T1], [-a, T1]], 0, BASALT, [hole(q, 6)]); // prettier-ignore
    f.reveal(q, 0.14, LIME, 0, 6);
    f.poly(hole(q, 6), -0.14, LIME, [...lights.map((p) => hole(p, 4)), eye]);
    f.poly(eye, -0.3, DARK);
    for (const p of lights) {
      f.reveal(p, 0.2, mul(LIME, 0.8), -0.14, 4);
      f.pane(p, -0.34, lit(0.3, 0.155, 0.055), lit(0.07, 0.035, 0.014), 4);
      f.f(p.u - 0.022, p.u + 0.022, p.s, crown(p) - 0.05, -0.3, FRAME);
      for (let k = 1; k < 7; k++) {
        const v = lerp(p.s, p.sp, k / 6);
        f.f(p.u - 0.4, p.u + 0.4, v - (k === 3 ? 0.06 : 0.016), v + (k === 3 ? 0.06 : 0.016), -0.295, FRAME);
      }
      for (const s of [-1, 1]) f.f(...[p.u + s * 0.37 - 0.03, p.u + s * 0.37 + 0.03], p.s, p.sp, -0.29, FRAME);
    }
    f.band(q, 0.17, 0, 0.1, LIME, LIME, 5);
    for (const s of [-1, 1]) {
      const at = (x, y) => (s > 0 ? [x, y] : [-y, -x]);
      f.bx(...at(1.38, 1.5), low, 20.3, 0, 0.06, LIME, 'ktb');
      f.bar(...((p) => (s > 0 ? p.reverse() : p))([[s * (gab + 0.05), 21.85], [0, 23.13]]), 0.24, -0.25, 0.3, PALE); // prettier-ignore
      for (let k = 0; k < 2; k++) f.bx(...at(2.08 + k * 0.48, 2.28 + k * 0.48), 21.63, 21.85, 0, 0.2, PALE, 'kt');
      // the little roof behind the gable, back to the spire
      f.q(...((p) => (s > 0 ? p : p.reverse()))([[s * gab, 21.9, 0], [s * gab, 21.9, -2], [0, 23.2, -2.9], [0, 23.2, 0]]), mul(CLAY, 0.55)); // prettier-ignore
    }
    f.bx(-1.62, 1.62, low - 0.2, low, 0, 0.2, LIME, 'k');
    ledge(m, TR, 20.28, 20.44, 0.1, LIME, 1.56);
    ledge(m, TR, 21.85, 22.15, 0.3, PALE, gab);
    ledge(m, TR, T0, 16.05, 0.07, LEAD);
    m.q([-(TR + 0.1) * K, 22.08, TR], [(TR + 0.1) * K, 22.08, TR], [5.2 * K, 22.08, 5.2], [-5.2 * K, 22.08, 5.2], LEAD);
    f.rose(0, 22.36, 0.19, LIME, INK, 0.05, 6);
    const top = f.at(0, 0, 0.03);
    top.lathe(0, 0, [[0.24, 23.2], [0.24, 23.43], [0.1, 23.6], [0.18, 24.1], [0, 24.5]], 6, PALE); // prettier-ignore
    top.bx(-0.27, 0.27, 23.86, 23.98, -0.07, 0.07, PALE, 'k'); // prettier-ignore
    const e = F.at(0, 0, 0, ((i + 0.5) * PI) / 4),
      z = Math.hypot(1, K);
    e.bx(-0.07, 0.07, T0, 21.85, TR * z - 0.1, TR * z + 0.03, mul(PALE, 0.75), 'ktb');
    // the spire: a side, its hip, and a small dormer with a spike
    for (let k = 0; k + 1 < SPIRE.length; k++) {
      const [[r0, v0], [r1, v1]] = [SPIRE[k], SPIRE[k + 1]];
      clay(m, [-r0 * K, v0, r0], [r0 * K, v0, r0], [r1 * K, v1, r1], [-r1 * K, v1, r1], 4, k < 3 ? 2 : 1);
    }
    e.tube(SPIRE.map(([r, v]) => [0, v, r * z, 0.11]), 4, mul(CLAY, 1.2)); // prettier-ignore
    const [d0, d1, dw] = [28.55, 29.75, spireAt(28.55) + 0.08],
      back = spireAt(d1) - 0.05;
    m.tri([-0.5, d0, dw], [0.5, d0, dw], [0, d1, dw], WOOD);
    for (const s of [-1, 1]) {
      m.q(...((p) => (s > 0 ? p : p.reverse()))([[s * 0.6, d0 - 0.12, dw + 0.14], [s * 0.6, d0 - 0.12, dw - 0.35], [0, d1 + 0.1, back], [0, d1 + 0.1, dw + 0.14]]), LEAD); // prettier-ignore
      m.bar(...((p) => (s > 0 ? p.reverse() : p))([[s * 0.6, d0 - 0.24], [0, d1 - 0.02]]), 0.1, dw + 0.06, dw + 0.15, FRAME); // prettier-ignore
    }
    m.lathe(0, dw + 0.1, [[0.05, d1], [0.08, d1 + 0.45], [0, d1 + 0.85]], 4, FRAME); // prettier-ignore
  };

  for (let i = 0; i < 8; i++) {
    wing(i);
    gallery(i);
    tower(i);
  }

  // --- what stands on the spire: a scalloped cap of lead, a turned stem, four iron leaves and a rod
  F.lathe(0, 0, [[1.56, 31.0], [1.1, 31.5], [0.72, 32.0]], 16, LEAD); // prettier-ignore
  for (let i = 0; i < 16; i++) {
    const p = (k, r, v) => [Math.sin((k * PI) / 8) * r, v, Math.cos((k * PI) / 8) * r];
    F.tri(p(i, 1.56, 31), p(i + 0.5, 1.68, 30.74), p(i + 1, 1.56, 31), LEAD);
  }
  F.lathe(0, 0, [[0.72, 31.98], [0.72, 32.12], [0.44, 32.25], [0.5, 32.48], [0.34, 32.65], [0.34, 32.9], [0.52, 33.1], [0.8, 33.32], [0.74, 33.5], [0.32, 33.74], [0.13, 33.95], [0.12, 34.15], [0.24, 34.3], [0.1, 34.46], [0.09, 35.3]], 12, mul(LEAD, 0.9)); // prettier-ignore
  for (let i = 0; i < 4; i++)
    F.at(0, 0, 0, (i * PI) / 2 + PI / 4).tube([[0, 34.66, 0.05, 0.08], [0, 35.02, 0.36, 0.17], [0, 34.96, 0.64, 0.16], [0, 34.66, 0.8, 0.03]], 6, mul(INK, 1.4)); // prettier-ignore
  F.ball(0, 35.42, 0, 0.2, mul(LEAD, 0.9), 8);
  F.tube([[0, 35.5, 0, 0.04], [0, 36.6, 0, 0.02]], 5, INK); // prettier-ignore

  // --- the name, on the side of the tower that looks north, on the roof before a small dormer
  {
    const f = side(1),
      [w, v0, v1] = [9.35, 15.6, 17.6];
    for (const s of [-1, 1]) {
      f.q(...((p) => (s > 0 ? p : p.reverse()))([[s * 1.9, 16.6, 9.0], [s * 1.9, 16.6, TR - 0.05], [0, 18.25, TR - 0.05], [0, 18.25, 9.0]]), mul(CLAY, 1.1), mul(CLAY, 0.6)); // prettier-ignore
      f.bx(s * 2.4 - 0.05, s * 2.4 + 0.05, 14.6, v1 - 0.2, w - 0.16, w - 0.1, INK, 'tb');
    }
    f.tri([-1.8, 16.6, 8.9], [1.8, 16.6, 8.9], [0, 18.15, 8.9], WOOD);
    f.bx(-3.15, 3.15, v0, v1, w - 0.1, w, TIMBER, '');
    f.f(-3.11, 3.11, v0 + 0.04, v1 - 0.04, w + 0.012, lit(0.78, 0.75, 0.68));
    for (const u of [-1.9, 1.9]) f.f(u - 0.008, u + 0.008, v0 + 0.04, v1 - 0.04, w + 0.02, [0.3, 0.3, 0.28]);
    f.txt('pmcM', 0, 16.92, w + 0.035, 0.62, lit(0.02, 0.035, 0.1), { fit: 3.6 });
    f.txt('mandai', 0, 16.02, w + 0.035, 0.95, lit(0.24, 0.01, 0.014), { fit: 5.1 });
  }

  // --- light: the bulbs of the stalls in the yards and under the roofs, a little of it on the gallery and the tower
  for (let i = 0; i < 8; i++) {
    const f = side(i),
      e = F.at(0, 0, 0, ((i + 0.5) * PI) / 4);
    glowAt(f, ctx, 0, 3.4, 31, [52, 30, 12], 13);
    glowAt(e, ctx, 0, 3.3, 25.5, [62, 37, 16], 15);
    if (i % 2) glowAt(e, ctx, 0, 11.2, 12.4, [24, 14, 6], 9);
    else glowAt(e, ctx, 0, 18.5, 13, [85, 48, 20], 15);
  }
  for (const i of [0, 1]) glowAt(side(i), ctx, 0, 7.2, END + 5, [40, 26, 13], 12); // the front and the side with the name
}
