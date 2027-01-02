// --- Shaniwar Wada, the fort of the Peshwas: its gate Delhi Darwaza, the walls with their bastions, and the forecourt with Bajirao on his horse
const WADA = {
  OLD: [0.125, 0.105, 0.086], // black stone that went brown in three centuries
  PALE: [0.3, 0.245, 0.17], // the stones round the gate
  TEAK: [0.07, 0.036, 0.024],
  IRON: [0.045, 0.034, 0.034],
  LIME: [0.42, 0.35, 0.22],
  RUST: [0.085, 0.026, 0.016],
};
// where the ground is, seen from F
const footing = (F, ctx, u, w = 0) => {
  const p = F.P(u, 0, w);
  return ctx.y(p[0], p[2]) - F.o[1];
};
// the brick of its walls, which `stone` does not have: the last of the 32 walls round a compound (MIX in src/world/city/walls.js)
const brickwork = (F, ctx) => {
  const g = ctx.stone;
  if (!g) return F;
  const core = Object.create(g);
  core.v = (p, n, uv, o) => g.v(p, n, uv, { ...o, info: [0.985, 0, 0, 0] });
  return stone(F, { stone: core }, 'basalt');
};
// a moulding along u: its profile [[height, how far forward], ...] from the bottom up
const mould = (f, u0, u1, prof, t, ends = '') => {
  for (let i = 0; i + 1 < prof.length; i++) {
    const [[v0, w0], [v1, w1]] = [prof[i], prof[i + 1]],
      back = Math.min(...prof.map((p) => p[1]));
    f.q([u0, v0, w0], [u1, v0, w0], [u1, v1, w1], [u0, v1, w1], t);
    if (ends.includes('l')) f.q([u0, v0, back], [u0, v0, w0], [u0, v1, w1], [u0, v1, back], t);
    if (ends.includes('r')) f.q([u1, v0, w0], [u1, v0, back], [u1, v1, back], [u1, v1, w1], t);
  }
};
// a round or eight-sided head of iron or stone on a wall: [[radius, how far forward], ...] from the edge to the middle; flute: how deep the grooves are
const boss = (f, u, v, prof, n, t, flute = 0) => {
  const at = (i, k) => {
    const a = (i / n) * 2 * PI,
      [r, w] = prof[k];
    return [u + Math.cos(a) * r, v + Math.sin(a) * r, w - (k && k + 1 < prof.length && i % 2 ? flute : 0)];
  };
  for (let k = 0; k + 1 < prof.length; k++)
    for (let i = 0; i < n; i++)
      if (prof[k + 1][0] < 1e-3) f.tri(at(i, k), at(i + 1, k), at(i, k + 1), t);
      else f.q(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1), t);
};
// A bastion round the middle of F, which looks outwards: ten sides that lean in, slits for muskets, a double string course, and a parapet with arches to look through
// R: radius at the foot, top: height of its edge, open: how much of the circle can be seen, step: how wide the platform round its foot is, fine: a raised edge round the blind arches
const burj = (F, ctx, { R, top, open = 1.35 * PI, foot = -1.5, step = 0, fine = true }) => {
  const { OLD } = WADA,
    N = 10,
    one = (2 * PI) / N,
    n = Math.round(open / one),
    a0 = (-n * one) / 2,
    S = stone(F, ctx, 'basalt'),
    ring = (f, prof, t) => f.lathe(0, 0, prof, n, t, true, 0, a0, -a0),
    str = top - 2.5, // foot of the string course
    lean = 0.032,
    r = (v) => R - lean * Math.max(0, v),
    Rp = r(str),
    flat = Math.cos(one / 2);
  ring(S, [[r(0), foot], [r(1.2), 1.2], [r(5), 5], [Rp, str]], [mul(OLD, 0.8), mul(OLD, 1.12), mul(OLD, 0.85)]); // prettier-ignore
  ring(S, [[Rp, str], [Rp + 0.12, str + 0.1], [Rp + 0.14, str + 0.2], [Rp + 0.05, str + 0.28], [Rp + 0.05, str + 0.42], [Rp + 0.2, str + 0.54], [Rp + 0.22, str + 0.66], [Rp, str + 0.74]], mul(OLD, 1.15)); // prettier-ignore
  ring(S, [[Rp, top - 0.2], [Rp + 0.1, top - 0.14], [Rp + 0.11, top - 0.04], [Rp + 0.04, top], [Rp - 0.62, top]], mul(OLD, 1.2)); // prettier-ignore
  const ap = Rp * flat,
    hw = Rp * Math.sin(one / 2),
    v0 = str + 0.74;
  for (let i = 0; i < n; i++) {
    const f = F.at(0, 0, 0, a0 + (i + 0.5) * one),
      s = stone(f, ctx, 'basalt'),
      q = { u: 0, s: v0 + 0.1, sp: v0 + 0.72, hw: 0.33, k: 'p', pt: 1.35 };
    // the parapet with its opening, through which one sees the sky
    s.poly([[-hw, v0], [hw, v0], [hw, top - 0.2], [-hw, top - 0.2]], ap, OLD, [[[q.hw, q.s], ...arc(q, 0, fine ? 4 : 3).reverse(), [-q.hw, q.s]]]); // prettier-ignore
    s.reveal(q, 0.55, mul(OLD, 0.8), ap, fine ? 4 : 3);
    // blind arches and slits beside it
    for (const m of [-1, 1]) {
      const b = { u: m * 0.94, s: v0 + 0.16, sp: v0 + 0.72, hw: 0.24, k: 'p', pt: 1.3 };
      f.pane(b, ap + 0.014, mul(OLD, 0.45), mul(OLD, 0.34), 3);
      if (fine) s.band(b, 0.07, ap, ap + 0.05, mul(OLD, 1.2), undefined, 3);
      f.f(m * 0.53 - 0.03, m * 0.53 + 0.03, v0 + 0.2, v0 + 1, ap + 0.015, DARK);
    }
    // three long slits, each in a stone that was cut for it
    for (const u of [-1.07, 0, 1.07]) {
      const [b, t] = [str - 2.3, str - 0.95],
        w = (v, o) => r(v) * flat + o;
      for (const [k, d, o, c] of [[0.13, 0.1, 0.012, mul(OLD, 0.7)], [0.055, 0, 0.024, DARK]]) // prettier-ignore
        f.q([u - k, b - d, w(b - d, o)], [u + k, b - d, w(b - d, o)], [u + k, t + d, w(t + d, o)], [u - k, t + d, w(t + d, o)], c); // prettier-ignore
    }
  }
  if (step) {
    const o = R + step;
    ring(S, [[o + 0.06, foot], [o, 0.86], [o + 0.07, 0.9], [o + 0.08, 1.02], [o + 0.02, 1.08], [R - 0.2, 1.1]], mul(OLD, 1.1)); // prettier-ignore
  }
  const at = (i) => {
    const a = a0 + i * one,
      k = R + step;
    return [-Math.sin(a) * k, Math.cos(a) * k]; // a turn to the left is towards -u
  };
  for (let i = 0; i < n; i++) wallOf(F, ctx, ...at(i), ...at(i + 1));
};

// the two leaves of the gate, shut for the night: u from -H to H, from the sill up into the arch
const wadaDoor = (F, ctx, q, w) => {
  const { TEAK, IRON } = WADA,
    f = F.at(0, 0, w),
    K = near(f, ctx),
    top = crown(q),
    wide = (v) => half(q, v) - 0.1,
    lo = lerp(q.s, top, 0.27), // the spikes stand where the forehead of an elephant would be
    hi = lerp(q.s, top, 0.62);
  f.pane(q, 0, mul(TEAK, 0.8), TEAK, 8);
  // flat iron across, riveted
  const rows = range(13, (i) => lerp(q.s + 0.14, top - 0.75, i / 12));
  rows.forEach((v, i) => {
    for (const s of [-1, 1]) {
      const [a, b] = s < 0 ? [-wide(v + 0.1), -0.2] : [0.2, wide(v + 0.1)];
      f.bx(a, b, v, v + 0.1, 0, 0.035, IRON, 'klr');
      const n = Math.round((b - a) / 0.24);
      for (let j = 0; j < n; j++) boss(K, lerp(a, b, (j + 0.5) / n), v + 0.05, [[0.032, 0.035], [0, 0.075]], 4, mul(IRON, 2.2)); // prettier-ignore
      if (i < 12 && v > lo && v < hi)
        for (let j = 0; j < 6; j++) {
          // a spike as long as a forearm, a little upwards
          const u = lerp(a + 0.12, b - 0.12, j / 5),
            c = (v + rows[i + 1] + 0.1) / 2,
            p = range(4, (k) => [u + Math.cos((k * PI) / 2 + 0.78) * 0.045, c + Math.sin((k * PI) / 2 + 0.78) * 0.045, 0]), // prettier-ignore
            tip = [u, c + 0.05, 0.3];
          for (let k = 0; k < 4; k++) f.tri(p[k], p[(k + 1) % 4], tip, mul(IRON, k % 2 ? 1.5 : 2.4));
          boss(K, u, c, [[0.085, 0.006], [0.05, 0.03]], 6, IRON); // prettier-ignore
        }
    }
  });
  // the heavy strip where the leaves meet, with a row of large bosses
  f.bx(-0.2, 0.2, q.s, top - 0.12, 0, 0.09, mul(TEAK, 1.15), 'kb');
  f.f(-0.012, 0.012, q.s, top - 0.2, 0.094, DARK);
  for (let v = q.s + 0.2; v < top - 0.35; v += 0.36) boss(f, 0, v, [[0.15, 0.094], [0.13, 0.13], [0.085, 0.135], [0.07, 0.19], [0, 0.23]], 8, mul(IRON, 1.9)); // prettier-ignore
  // studs along the edge
  const rim = arc({ ...q, hw: q.hw - 0.12 }, 0, 9);
  for (const [u, v] of [...range(9, (i) => [q.hw - 0.12, lerp(q.s + 0.2, q.sp, i / 9)]), ...range(9, (i) => [0.12 - q.hw, lerp(q.s + 0.2, q.sp, i / 9)]), ...rim]) // prettier-ignore
    boss(f, u, v, [[0.085, 0.01], [0.05, 0.07], [0, 0.11]], 6, mul(IRON, 1.9)); // prettier-ignore
  // the small door in the right leaf, for one person who bends down
  f.bx(0.5, 0.58, q.s, q.s + 1.66, 0.03, 0.08, mul(TEAK, 1.5), 'kb');
  f.bx(1.36, 1.44, q.s, q.s + 1.66, 0.03, 0.08, mul(TEAK, 1.5), 'kb');
  f.bx(0.5, 1.44, q.s + 1.66, q.s + 1.75, 0.03, 0.08, mul(TEAK, 1.5), 'k');
};

// The gate. F stands on the ground before the door and looks north, so your right is the west
function shaniwarwada(g, l, ctx) {
  const F = frame(g, l, ctx, 0),
    { OLD, PALE, TEAK, LIME } = WADA,
    S = stone(F, ctx, 'basalt'),
    P = stone(F, ctx, 'painted'),
    K = near(F, ctx),
    SILL = 1.1,
    X = 4.45, // half the width of the pale front
    XR = 5.7, // and with the darker strips beside it, which end in the bastions
    BACK = -0.6, // how far those stand back
    C0 = 10.85, // the cornice, at the height of the string course of the bastions
    out = { u: 0, s: SILL, sp: 5.3, hw: 3.1, k: 'p', pt: 1.16 },
    inn = { u: 0, s: SILL, sp: 5.3, hw: 2.15, k: 'p', pt: 1.2 },
    DEEP = 1.15;
  // --- bastions, higher than the walls, each on its platform
  for (const s of [-1, 1])
    burj(F.at(s * 9.85, 0, 2.5, -s * 0.3), ctx, { R: 5.65, top: 13.3, open: 1.4 * PI, step: 1.5 });
  // --- the front: pale stones round a pointed arch, and a second arch set back in it
  P.wall(-X, X, -0.8, C0, { op: [out], t: PALE, course: 0.56, block: 1.25, vary: 0.42, joint: 0.86 });
  P.reveal(out, DEEP, mul(PALE, 0.8), 0, 9);
  P.band(out, 0.13, 0, 0.05, mul(PALE, 1.1), undefined, 9, 0);
  const B = P.at(0, 0, -DEEP);
  B.wall(-3.2, 3.2, SILL, crown(out) + 0.05, { op: [inn], t: mul(PALE, 1.15), course: 0.56, block: 1.1, vary: 0.24, joint: 0.9 }); // prettier-ignore
  B.reveal(inn, 0.85, mul(PALE, 0.62), 0, 9);
  B.band(inn, 0.1, 0, 0.1, PALE, undefined, 9, inn.sp - SILL);
  B.band({ ...inn, hw: inn.hw + 0.1, pt: (rise(inn) + 0.1) / (inn.hw + 0.1) }, 0.12, 0, 0.05, mul(PALE, 0.8), undefined, 9, inn.sp - SILL); // prettier-ignore
  for (const s of [-1, 1]) {
    const im = (a, b, w0, w1) => P.sb(Math.min(a, b), Math.max(a, b), 5.16, 5.34, w0, w1, mul(PALE, 1.05), 0.04, '');
    im(s * (out.hw - 0.09), s * (out.hw + 0.02), -DEEP, 0.07);
    im(s * (inn.hw - 0.08), s * (inn.hw + 0.24), -DEEP - 0.4, -DEEP + 0.14);
    // a stone bench on each side under the arch
    P.sb(Math.min(s * 2.3, s * 3.08), Math.max(s * 2.3, s * 3.08), SILL - 0.05, SILL + 0.62, -DEEP + 0.02, -0.12, mul(PALE, 0.9), 0.04); // prettier-ignore
  }
  // what is left of the painted flowers on the plaster between the arches
  {
    const mid = arc({ ...inn, hw: inn.hw + 0.55, pt: 1.15 }, 0, 11),
      INK = mul(PALE, 0.3);
    mid.forEach(([u, v], i) => {
      if (i % 7 === 3) return; // fallen off
      const a = Math.atan2(v - inn.sp, u) + (i % 2 ? 0.5 : -0.5),
        k = i % 2 ? 1 : -1,
        w = -DEEP + 0.008;
      for (const [d, r] of [
        [0, 0.24],
        [1.9 * k, 0.16],
        [-1.5 * k, 0.15],
      ]) {
        // prettier-ignore
        const [c, s] = [Math.cos(a + d), Math.sin(a + d)],
          p = [[0, 0], [0.5, 0.3], [1, 0], [0.5, -0.3]].map(([x, y]) => [u + (c * x - s * y) * r, v + (s * x + c * y) * r]); // prettier-ignore
        K.poly(p, w, INK);
      }
    });
  }
  // the sill and what lies behind the arch, if a leaf ever opens
  P.bx(-inn.hw, inn.hw, SILL - 0.1, SILL, -2.2, -DEEP, mul(PALE, 0.8), 'kblr');
  wadaDoor(F, ctx, { ...inn }, -DEEP - 0.72);
  // steps up to it
  for (let i = 0; i < 5; i++) {
    const v = (SILL / 5) * (5 - i);
    slab(F, ctx, 'slabs', -3.05 - i * 0.12, 3.05 + i * 0.12, v - 0.5, v - (i ? 0 : 0.012), i ? 0.05 + (i - 1) * 0.36 : -DEEP, 0.05 + i * 0.36, mul(PALE, 0.9), 0.025, 'kb'); // prettier-ignore
  }
  // --- name board, slits and shells
  {
    const f = F.at(0, 9.28, 0.22),
      BLUE = [0.015, 0.03, 0.3];
    f.bx(-1.12, 1.12, 0, 0.62, -0.06, 0, WHITE, '');
    f.f(-1.07, 1.07, 0.05, 0.57, 0.012, BLUE);
    f.txt('wadaN', 0, 0.2, 0.024, 0.42, [0.9, 0.9, 0.86], { fit: 1.9 });
    for (const s of [-1, 1]) F.bx(s * 0.8 - 0.02, s * 0.8 + 0.02, 9.84, 9.9, 0, 0.2, BLACK, '');
  }
  for (const u of [-3.7, -2.15, -0.66, 0.66, 2.15, 3.7]) {
    P.bx(u - 0.13, u + 0.13, 9.66, 10.52, 0, 0.015, mul(PALE, 0.8), 'kb');
    F.f(u - 0.05, u + 0.05, 9.74, 10.44, 0.024, DARK);
  }
  for (const s of [-1, 1]) {
    const c = [s * 3.35, 8.95];
    boss(P, ...c, [[0.36, 0.01], [0.34, 0.07], [0.3, 0.09]], 16, mul(PALE, 0.85)); // prettier-ignore
    boss(P, ...c, [[0.3, 0.09], [0.21, 0.24], [0.1, 0.3], [0, 0.31]], 24, mul(PALE, 0.95), 0.05); // prettier-ignore
  }
  // --- the darker strips beside the front
  for (const s of [-1, 1]) {
    const [a, b] = s < 0 ? [-XR, -X] : [X, XR];
    S.at(0, 0, BACK).f(a, b, -0.8, C0, 0, mul(OLD, 0.9), mul(OLD, 1.1));
    const c = F.at(s * X, 0, 0, (-s * PI) / 2), // the side of the pale front
      e = stone(c, ctx, 'painted');
    e.wall(s > 0 ? 0 : BACK, s > 0 ? -BACK : 0, -0.8, C0 + 2.4, {
      t: mul(PALE, 0.8),
      course: 0.56,
      block: 9,
      vary: 0.3,
    });
    const u = s * (X + 0.42);
    F.f(u - 0.05, u + 0.05, 8.7, 10.2, BACK + 0.014, DARK);
    mould(S.at(0, 0, BACK), a, b, [[C0, 0], [C0 + 0.1, 0.12], [C0 + 0.22, 0.14], [C0 + 0.3, 0.05], [C0 + 0.46, 0.05], [C0 + 0.58, 0.2], [C0 + 0.7, 0.22], [C0 + 0.78, 0.04], [C0 + 2.1, 0.04], [C0 + 2.2, 0.16], [C0 + 2.34, 0.18], [C0 + 2.4, 0]], mul(OLD, 1.15)); // prettier-ignore
  }
  // --- cornices, ten carved brackets, and the ledge they carry
  const L0 = C0 + 0.85, // foot of the brackets
    L1 = L0 + 0.95,
    FL = L1 + 0.55; // floor of the gallery
  mould(P, -X, X, [[C0, 0], [C0 + 0.08, 0.14], [C0 + 0.2, 0.16], [C0 + 0.27, 0.06], [C0 + 0.44, 0.06], [C0 + 0.54, 0.2], [C0 + 0.66, 0.24], [C0 + 0.72, 0.12], [C0 + 0.85, 0.12], [C0 + 0.85, 0]], mul(PALE, 1.05), 'lr'); // prettier-ignore
  P.f(-X, X, L0, L1, 0, mul(PALE, 0.42), mul(PALE, 0.28));
  // teeth under the cornice
  for (let i = 0; i < 40; i++) {
    const u = lerp(-X, X, (i + 0.5) / 40);
    K.bx(u - 0.055, u + 0.055, C0 + 0.3, C0 + 0.41, 0.06, 0.12, mul(PALE, 1.1), 'kb');
  }
  for (let i = 0; i < 10; i++) {
    const u = lerp(-4.12, 4.12, i / 9),
      curl = [[0, 0.1], [0.1, 0.19], [0.22, 0.2], [0.32, 0.13], [0.42, 0.2], [0.52, 0.38], [0.63, 0.44], [0.71, 0.4], [0.78, 0.56], [0.95, 0.68]], // prettier-ignore
      k = 0.13;
    for (let j = 0; j + 1 < curl.length; j++) {
      const [[v0, w0], [v1, w1]] = [curl[j], curl[j + 1]],
        [a, b] = [L0 + v0, L0 + v1],
        t = mul(PALE, w1 > w0 ? 0.95 : 1.15);
      P.q([u - k, a, w0], [u + k, a, w0], [u + k, b, w1], [u - k, b, w1], t);
      P.q([u - k, a, 0], [u - k, a, w0], [u - k, b, w1], [u - k, b, 0], mul(PALE, 0.7));
      P.q([u + k, a, w0], [u + k, a, 0], [u + k, b, 0], [u + k, b, w1], mul(PALE, 0.7));
    }
    boss(P, u, L0 + 0.02, [[0.1, 0.12], [0.07, 0.17], [0, 0.2]], 8, PALE); // prettier-ignore
    if (i < 9) boss(P, u + 4.12 / 9, L0 + 0.62, [[0.15, 0.02], [0.12, 0.1], [0, 0.15]], 10, mul(PALE, 0.8)); // prettier-ignore
  }
  mould(P, -X, X, [[L1, 0], [L1, 0.66], [L1 + 0.07, 0.72], [L1 + 0.18, 0.74], [L1 + 0.24, 0.66], [L1 + 0.34, 0.66], [L1 + 0.42, 0.78], [L1 + 0.52, 0.8], [FL, 0.76], [FL, 0]], mul(PALE, 1.05), 'lr'); // prettier-ignore
  // a border of carved leaves on the ledge
  for (let i = 0; i < 44; i++) {
    const u = lerp(-X, X, (i + 0.5) / 44);
    K.tri([u - 0.09, L1 + 0.335, 0.672], [u, L1 + 0.245, 0.672], [u + 0.09, L1 + 0.335, 0.672], mul(PALE, 0.55));
  }
  // --- the balustrade: a low stone lattice
  const E = 0.56,
    RAIL = FL + 0.5;
  P.bx(-X + 0.05, X - 0.05, FL, RAIL - 0.08, E - 0.1, E, mul(PALE, 0.62), 'b');
  P.sb(-X, X, RAIL - 0.08, RAIL, E - 0.14, E + 0.05, mul(PALE, 0.9), 0.02, '');
  for (let i = 0; i < 52; i++) {
    const u = lerp(-X + 0.1, X - 0.1, (i + 0.5) / 52),
      q = { u, s: FL + 0.08, sp: FL + 0.24, hw: 0.055, k: 'p', pt: 1.5 };
    K.pane(q, E + 0.012, DARK, DARK, 1);
  }
  // --- the gallery: six turned columns of dark wood and five cusped arches, an old room behind them
  const T0 = RAIL,
    SP = FL + 1.85, // where the arches spring
    BEAM = FL + 2.5,
    EAVE = FL + 3.55,
    GX = 3.95,
    WD = mul(TEAK, 1.3),
    step = (GX * 2) / 5;
  for (let i = 0; i < 6; i++) {
    const u = -GX + i * step,
      w = 0.34;
    F.sb(u - 0.13, u + 0.13, FL, T0 + 0.14, w - 0.13, w + 0.13, WD, 0.02);
    F.lathe(u, w, [[0.12, T0 + 0.14], [0.15, T0 + 0.2], [0.09, T0 + 0.28], [0.125, T0 + 0.42], [0.12, T0 + 0.6], [0.08, SP - 0.28], [0.13, SP - 0.2], [0.09, SP - 0.14], [0.17, SP]], 9, WD); // prettier-ignore
    F.sb(u - 0.18, u + 0.18, SP, SP + 0.12, w - 0.18, w + 0.18, WD, 0.02, '');
    F.bx(u - 0.09, u + 0.09, SP + 0.12, BEAM, w - 0.1, w + 0.16, WD, 'b');
    if (i < 5) cusp(F.at(0, 0, 0.3), u + 0.09, u + step - 0.09, SP + 0.02, 0.44, BEAM, mul(WD, 0.85), mul(WD, 1.5), { w: 0.06, d: 0.14, n: 6 }); // prettier-ignore
  }
  F.bx(-GX - 0.3, GX + 0.3, BEAM, BEAM + 0.16, 0.1, 0.56, mul(WD, 1.2), 'k');
  for (let i = 0; i < 27; i++) {
    const u = lerp(-GX - 0.2, GX + 0.2, i / 26);
    K.bx(u - 0.05, u + 0.05, BEAM + 0.16, BEAM + 0.28, 0.1, 0.62, mul(WD, 1.5), 'kb');
  }
  // the room: dark wood, and the last of the light from below
  F.bx(-GX - 0.35, GX + 0.35, FL, BEAM + 0.1, -2.6, -2.5, mul(TEAK, 0.9), 'klrtb');
  F.q([-GX - 0.3, BEAM, -2.5], [GX + 0.3, BEAM, -2.5], [GX + 0.3, BEAM, 0.1], [-GX - 0.3, BEAM, 0.1], mul(TEAK, 0.6), mul(TEAK, 1.6), [0, -1, 0]); // prettier-ignore
  for (const u of [-2.4, 0, 2.4]) {
    F.f(u - 0.5, u + 0.5, FL + 0.1, FL + 2.05, -2.48, DARK);
    for (const s of [-1, 1])
      F.bx(u + s * 0.5 - 0.05, u + s * 0.5 + 0.05, FL, FL + 2.1, -2.5, -2.42, mul(TEAK, 1.5), 'kb');
  }
  // --- white plaster beside it, with a small window and posts
  const W2 = 7.7;
  for (const s of [-1, 1]) {
    const c = F.at(0, 0, -0.35),
      p = stone(c, ctx, 'painted'),
      side = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)],
      [a, b] = side(GX + 0.1, W2),
      q = { u: s * 4.72, s: FL + 0.75, sp: FL + 1.95, hw: 0.36, k: 'f' };
    p.wall(a, b, FL - 0.4, EAVE - 0.2, { op: [q], t: LIME, course: 4, block: 9, vary: 0.1, joint: 0.85 });
    c.reveal(q, 0.22, TEAK);
    c.pane(q, -0.22, DARK);
    for (const o of [0.12, 0.24]) c.bx(q.u - q.hw, q.u + q.hw, q.s + o, q.s + o + 0.03, -0.16, -0.12, WD, 'klr');
    for (const o of [-0.18, 0, 0.18]) c.bx(q.u + o - 0.012, q.u + o + 0.012, q.s, q.s + 0.5, -0.15, -0.13, WD, 'klrtb');
    for (const u of [4.22, 5.22, 6.9]) c.bx(...side(u - 0.09, u + 0.09), FL - 0.1, EAVE - 0.3, -0.05, 0.06, WD, 'kb');
    c.bx(a, b, FL + 2.18, FL + 2.34, -0.05, 0.08, WD, 'kb');
    // the side wall, over the bastion
    const e = F.at(s * W2, 0, 0, (-s * PI) / 2);
    stone(e, ctx, 'painted').f(s > 0 ? 0.35 : -7, s > 0 ? 7 : -0.35, FL - 2, EAVE - 0.3, 0, mul(LIME, 0.7));
  }
  // --- the roofs: wide eaves, red-brown boards and rafters below, the one over the gallery higher and further out
  const eaves = (x, w1, v, wall, n, ridge) => {
    const back = -7.4,
      LEAF = [0.05, 0.062, 0.04],
      RED = [0.115, 0.042, 0.026],
      low = v - 0.95;
    // boards that rise from the wall to the edge in two steps, in front and at the sides
    for (const [i, [a, b, ta, tb]] of [
      [low, v - 0.5, 0, 0.55],
      [v - 0.46, v - 0.06, 0.55, 1],
    ].entries()) {
      // prettier-ignore
      const at = (k) => [lerp(x - w1 + wall, x - 0.06, k), lerp(wall, w1 - 0.06, k)],
        [xa, wa] = at(ta),
        [xb, wb] = at(tb),
        t = mul(RED, i ? 1 : 0.7);
      F.q([-xa, a, wa], [xa, a, wa], [xb, b, wb], [-xb, b, wb], mul(t, 0.8), t, [0, -0.77, 0.64]);
      for (const s of [-1, 1]) {
        const c = [[s * xa, a, back], [s * xa, a, wa], [s * xb, b, wb], [s * xb, b, back]]; // prettier-ignore
        F.q(...(s > 0 ? [c[1], c[0], c[3], c[2]] : c), mul(t, 0.8), t);
      }
      if (!i) F.bx(-xb, xb, b - 0.06, b + 0.04, wb - 0.1, wb + 0.03, mul(RED, 0.5), 'k');
    }
    for (let i = 0; i <= n; i++) {
      const u = lerp(-x + 0.5, x - 0.5, i / n);
      K.q([u - 0.045, low + 0.5, lerp(wall, w1, 0.55) + 0.03], [u + 0.045, low + 0.5, lerp(wall, w1, 0.55) + 0.03], [u + 0.045, v - 0.08, w1 - 0.03], [u - 0.045, v - 0.08, w1 - 0.03], mul(RED, 0.45), undefined, [0, -0.77, 0.64]); // prettier-ignore
    }
    F.sb(-x, x, v - 0.06, v + 0.07, back, w1, LEAF, 0.03, 'b');
    // tiles, hardly rising
    F.tiles([-x + 0.05, v + 0.075, w1 - 0.05], [x - 0.05, v + 0.075, w1 - 0.05], [x - 1.5, ridge, -3], [-x + 1.5, ridge, -3], 9, mul(TILE, 0.55), 0.6); // prettier-ignore
    F.tiles([x - 0.05, v + 0.075, back], [-x + 0.05, v + 0.075, back], [-x + 1.5, ridge, -3], [x - 1.5, ridge, -3], 6, mul(TILE, 0.55), 0.6); // prettier-ignore
    for (const s of [-1, 1]) {
      const c = [[s * (x - 0.05), v + 0.075, w1 - 0.05], [s * (x - 0.05), v + 0.075, back], [s * (x - 1.5), ridge, -3]]; // prettier-ignore
      F.tri(...(s > 0 ? c : [c[1], c[0], c[2]]), mul(TILE, 0.55), mul(TILE, 0.4));
    }
  };
  eaves(8.3, 0.75, EAVE - 0.38, -0.35, 22, EAVE + 0.45);
  eaves(5.55, 1.75, EAVE, 0.5, 15, EAVE + 1);
  F.lathe(0, -3, [[0.03, EAVE + 0.9], [0.02, EAVE + 2.6]], 5, STEEL); // prettier-ignore
  // --- behind: the back of the gatehouse, which only its roof shows over the walls
  {
    const f = F.at(0, 0, -7, PI),
      p = stone(f, ctx, 'painted');
    p.f(-W2, W2, FL - 2, EAVE - 0.3, 0, mul(LIME, 0.7));
    stone(f, ctx, 'basalt').f(-W2, W2, -0.8, FL - 2, 0.06, OLD);
    for (const u of [-5.2, -2.6, 0, 2.6, 5.2]) f.win({ u, s: FL + 0.4, sp: FL + 1.9, hw: 0.5, k: 'f' }, { ring: 0.1, stone: WD, bars: 2 }); // prettier-ignore
  }
  // --- the national flag on the eastern bastion, on a pole with four wires
  {
    const f = F.at(-9.85, 0, 2.5),
      v = 20.6;
    f.lathe(0, 0, [[0.07, 11.6], [0.055, 16.4], [0.04, v]], 8, [0.55, 0.56, 0.58]); // prettier-ignore
    f.ball(0, v + 0.06, 0, 0.09, [0.6, 0.6, 0.6], 8);
    for (const [a, b] of [[3.4, 2.6], [-3.4, 2.6], [3.4, -2.6], [-3.4, -2.6]]) pipe(f, [[0, 16.6, 0], [a, 13, b]], 0.012, STEEL, 3); // prettier-ignore
    tricolour(f, v, 1);
  }
  wadaStage(F, ctx);
  // lamps at the foot of the bastions, and two that hold the gate. Warm and low: on an ordinary night it is not lit as for a holiday
  for (const s of [-1, 1]) {
    for (const [u, w] of [
      [s * 7.2, 9.9],
      [s * 13.6, 9.2],
    ]) {
      // prettier-ignore
      F.sb(u - 0.2, u + 0.2, 1.1, 1.36, w - 0.14, w + 0.14, BLACK, 0.03);
      F.q([u + 0.16, 1.365, w - 0.1], [u - 0.16, 1.365, w - 0.1], [u - 0.16, 1.365, w + 0.1], [u + 0.16, 1.365, w + 0.1], lit(7, 4, 1.6)); // prettier-ignore
      glowAt(F, ctx, u, 2.4, w + 0.6, [150, 82, 34], 15);
    }
    glowAt(F, ctx, s * 2.9, 2.6, 4.2, [88, 66, 40], 13);
  }
  glowAt(F, ctx, 0, 9.4, 4.6, [84, 62, 38], 12);
  glowAt(F, ctx, 0, FL + 1.6, 1.6, [46, 27, 11], 9);
  wallOf(F, ctx, -6, 0, 6, 0);
}

// the national flag, its upper corner at the height v of a pole in the middle of f; k: how large
const tricolour = (f, v, k, glow = 0) => {
  const lamp = (t, x = 0.5) => (glow ? lit(...t.map((c) => c * glow * (1.15 + 0.35 * Math.cos(x * 6.5)))) : t),
    at = (x, y) => [x * 2.1 * k, v - 0.06 - ((1 - y) * 1.4 + x * 0.16) * k, Math.sin(x * 6.5 + y) * 0.16 * (0.3 + x) * k],
    bands = [[0, 0.333, [0.012, 0.17, 0.03]], [0.333, 0.667, [0.62, 0.6, 0.56]], [0.667, 1, [0.78, 0.2, 0.02]]]; // prettier-ignore
  for (const [a, b, t] of bands)
    f.sheet([range(9, (i) => at(i / 8, a)), range(9, (i) => at(i / 8, b))], glow ? (_, i) => lamp(t, i / 8) : t);
  for (const s of [-1, 1]) {
    const c = at(0.5, 0.5),
      R = lamp([0.02, 0.04, 0.3]);
    for (let i = 0; i < 14; i++) {
      const p = (a, r) => [c[0] + Math.cos((a / 14) * 2 * PI) * r * k, c[1] + Math.sin((a / 14) * 2 * PI) * r * k, at(0.5 + (Math.cos((a / 14) * 2 * PI) * r) / 2.1, 0.5)[2] + s * 0.012 * k], // prettier-ignore
        q = [p(i, 0.2), p(i + 1, 0.2), p(i + 1, 0.165), p(i, 0.165)];
      if (s > 0) f.q(q[0], q[1], q[2], q[3], R);
      else f.q(q[1], q[0], q[3], q[2], R);
    }
  }
};
// The stone stage before the gate: half a circle of slate with a pale strip to the door, and round steps down to it
const wadaStage = (F, ctx) => {
  const f = F.at(0, 0, 13.4), // its straight edge
    SL = [0.075, 0.08, 0.088],
    G = footing(f, ctx, 0, 5),
    TOP = G + 0.55,
    R = 11,
    IN = 3.1, // the round steps
    S = stone(f, ctx, 'slabs'),
    at = (r, a) => [Math.cos(a) * r, TOP, Math.sin(a) * r],
    dull = (i) => 0.62 + 0.75 * (Math.abs(Math.sin(i * 91.7 + 3.1) * 4375.5) % 1);
  const rings = [IN + 0.3, 4.9, 6.5, 8, 9.5, R - 0.3],
    strip = 1.0;
  for (let k = 0; k + 1 < rings.length; k++) {
    const n = [18, 20, 24, 32, 40][k];
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * PI, ((i + 1) / n) * PI];
      S.q(at(rings[k + 1], b), at(rings[k + 1], a), at(rings[k], a), at(rings[k], b), mul(SL, dull(k * 50 + i)), undefined, [0, 1, 0]); // prettier-ignore
    }
  }
  // the pale strip with its black borders lies on it
  f.sb(-strip, strip, TOP - 0.05, TOP + 0.012, IN + 0.3, R - 0.25, [0.3, 0.27, 0.21], 0.008);
  for (const s of [-1, 1]) f.sb(Math.min(s * strip, s * (strip + 0.22)), Math.max(s * strip, s * (strip + 0.22)), TOP - 0.05, TOP + 0.02, IN + 0.3, R - 0.25, [0.02, 0.021, 0.024], 0.008); // prettier-ignore
  // the edge, and the steps down
  const shell = (r, v0, v1, t, inwards, n = 30) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * PI, ((i + 1) / n) * PI],
        p = (x, v) => [Math.cos(x) * r, v, Math.sin(x) * r];
      if (inwards) S.q(p(a, v0), p(b, v0), p(b, v1), p(a, v1), t);
      else S.q(p(b, v0), p(a, v0), p(a, v1), p(b, v1), t);
    }
  };
  const flat = (r0, r1, v, t, n = 30) => {
    for (let i = 0; i < n; i++) {
      const [a, b] = [(i / n) * PI, ((i + 1) / n) * PI],
        p = (x, r) => [Math.cos(x) * r, v, Math.sin(x) * r];
      S.q(p(b, r1), p(a, r1), p(a, r0), p(b, r0), t, undefined, [0, 1, 0]);
    }
  };
  const CAP = [0.16, 0.14, 0.115];
  flat(IN, IN + 0.3, TOP + 0.06, CAP);
  shell(IN + 0.3, TOP, TOP + 0.06, CAP, false);
  flat(R - 0.3, R + 0.03, TOP + 0.06, CAP, 40);
  shell(R - 0.3, TOP, TOP + 0.06, CAP, true, 40);
  shell(R + 0.03, TOP - 0.05, TOP + 0.06, CAP, false, 40);
  shell(R, G - 0.6, TOP - 0.05, mul(CAP, 0.8), false, 40);
  for (let i = 0; i < 4; i++) {
    const r = IN - i * 0.52,
      v = TOP + 0.06 - i * 0.16;
    shell(r, v - 0.16, v, mul(SL, 1.5), true);
    flat(r - 0.52, r, v - 0.16, mul(SL, 1.1 + 0.15 * (i % 2)));
  }
  // the wings, and the straight edge towards the gate
  for (const s of [-1, 1]) {
    const c = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
    slab(f, ctx, 'slabs', ...c(R - 0.25, 13.1), G - 0.6, TOP - 0.004, 0, 3.6, mul(SL, 1.1), 0.03);
    slab(f, ctx, 'slabs', ...c(R - 0.25, 13.2), TOP - 0.06, TOP + 0.06, 3.3, 3.66, CAP, 0.03);
    slab(f, ctx, 'slabs', ...c(12.9, 13.22), TOP - 0.06, TOP + 0.055, 0, 3.3, CAP, 0.03);
    const e = f.at(0, 0, 0, PI),
      b = stone(e, ctx, 'basalt'),
      m = (v) => -v;
    b.f(...c(IN, 13.1).map(m).sort((x, y) => x - y), G - 0.6, TOP - 0.03, 0.004, CAP); // prettier-ignore
    slab(f, ctx, 'slabs', ...c(IN, 13.2), TOP - 0.05, TOP + 0.066, -0.06, 0.3, CAP, 0.03);
    // vents of crossed laths in it
    for (const u of [5, 9.8]) {
      const [x, y] = c(u, u + 1.7).map(m).sort((p, q) => p - q); // prettier-ignore
      e.f(x, y, G + 0.08, TOP - 0.12, 0.016, DARK);
      for (let i = 0; i <= 10; i++) near(e, ctx).f(lerp(x, y, i / 10) - 0.02, lerp(x, y, i / 10) + 0.02, G + 0.08, TOP - 0.12, 0.03, TEAK_LATH); // prettier-ignore
      for (const v of [0.14, 0.24, 0.34]) near(e, ctx).f(x, y, G + v, G + v + 0.03, 0.034, TEAK_LATH);
    }
    wallOf(f, ctx, s * IN, 0, s * 13.2, 0);
    wallOf(f, ctx, s * 13.2, 0, s * 13.2, 3.6);
    wallOf(f, ctx, s * 13.2, 3.6, s * R, 3.6);
  }
  for (let i = 0; i < 10; i++) {
    const [a, b] = [(i / 10) * PI, ((i + 1) / 10) * PI];
    wallOf(f, ctx, Math.cos(a) * R, Math.sin(a) * R, Math.cos(b) * R, Math.sin(b) * R);
  }
};
const TEAK_LATH = [0.1, 0.04, 0.025];

// A low wall of black stone with a pale coping, and a railing of iron on it. line: [[x, z], ...], the street on the left of who walks along it.
// kind: nothing for the railing along the street with its pillars of red brick, 'gate' for that railing alone, 'yard' for the one round the statue, with posts in pairs and crossed laths
const wadaFence = (g, ctx, line, kind) => {
  const gate = kind === 'gate',
    yard = kind === 'yard',
    way = (i) => {
      const [a, b] = [line[i], line[i + 1]];
      return a && b ? Math.atan2(a[0] - b[0], b[1] - a[1]) : null;
    },
    // how far a corner has to be drawn out for every metre in front of the line, so that two pieces meet
    mitre = (h0, h1) =>
      h0 === null || h1 === null ? 0 : Math.tan(Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) / 2);
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]),
      h = way(i),
      o = new Fr(g, a[0], ctx.y(...a), a[1], h, ctx.rnd);
    // seen from the street the line runs to the left: u from 0 down to -L
    const n = Math.max(1, Math.round(L / 6)),
      S = stone(o, ctx, 'basalt'),
      C = stone(o, ctx, 'slabs'),
      P = brickwork(o, ctx),
      K = near(o, ctx),
      [m0, m1] = [mitre(way(i - 1), h), mitre(h, way(i + 1))],
      IRON = yard ? BLACK : [0.03, 0.026, 0.024],
      CAP = [0.2, 0.18, 0.15];
    for (let k = 0; k < n; k++) {
      const [u0, u1] = [(-(k + 1) / n) * L, (-k / n) * L],
        [y0, y1] = [footing(o, ctx, u0), footing(o, ctx, u1)],
        end = (w) => [u0 - (k + 1 === n ? m1 * w : 0), u1 + (k ? 0 : m0 * w)],
        strip = (f, v0, w0, v1, w1, t) => {
          const [[p, q], [r, s]] = [end(w0), end(w1)];
          f.q([p, y0 + v0, w0], [q, y1 + v0, w0], [s, y1 + v1, w1], [r, y0 + v1, w1], t);
        };
      if (!gate) {
        strip(S, -0.3, 0.16, 0.56, 0.15, [0.12, 0.11, 0.1]);
        strip(C, 0.56, 0.2, 0.62, 0.21, CAP);
        strip(C, 0.62, 0.21, 0.66, 0.16, CAP);
        strip(C, 0.66, 0.16, 0.67, -0.2, CAP);
        strip(C, 0.67, -0.2, 0.3, -0.2, mul(CAP, 0.6));
      }
      // a pillar of brick with a cap where two lengths meet
      if (!gate && !yard) {
        const y = y1 + 0.64;
        // its back is turned to the fort, so it has three sides, and the edges of the brick towards the street are broken
        const sides = (f, c, r, v0, q, v1, t) => {
          const at = (r, v) => (c ? [[-r, -r], [-r, r - c], [c - r, r], [r - c, r], [r, r - c], [r, -r]] : [[-r, -r], [-r, r], [r, r], [r, -r]]).map(([u, w]) => [u1 + u, v, w]), // prettier-ignore
            [a, b] = [at(r, v0), at(q, v1)];
          for (let i = 0; i + 1 < a.length; i++) f.q(a[i], a[i + 1], b[i + 1], b[i], t);
          return b;
        };
        sides(P, 0.04, 0.19, y, 0.19, y + 1.12, [0.2, 0.062, 0.04]);
        sides(C, 0, 0.17, y + 1.12, 0.25, y + 1.13, mul(CAP, 0.4));
        sides(C, 0, 0.25, y + 1.13, 0.25, y + 1.2, mul(CAP, 0.9));
        C.q(...sides(C, 0, 0.25, y + 1.2, 0.2, y + 1.25, CAP), CAP);
      }
      const m = Math.max(1, Math.round((u1 - u0) / (yard ? 2.3 : 3)));
      for (let j = 0; j < m; j++) {
        const [a0, a1] = [lerp(u0, u1, j / m), lerp(u0, u1, (j + 1) / m)],
          y = (u) => lerp(y0, y1, (u - u0) / (u1 - u0)) + (gate ? 0.1 : 0.67),
          rail = (v, d = 0.04) => K.q([a0, y(a0) + v, 0.02], [a1, y(a1) + v, 0.02], [a1, y(a1) + v + d, 0.02], [a0, y(a0) + v + d, 0.02], IRON); // prettier-ignore
        for (const d of yard ? [-0.07, 0.07] : [0]) {
          const c = a0 + d;
          K.bx(c - 0.032, c + 0.032, y(c) - 0.02, y(c) + 1.16, -0.032, 0.032, IRON, yard ? 'kb' : 'kbt');
        }
        rail(0.08);
        rail(0.86);
        if (yard) rail(0.68);
        const bars = yard ? 10 : 8,
          d = (a1 - a0) / bars;
        for (let q = 1; q < bars; q++) {
          const u = a0 + d * q,
            v = y(u);
          K.q([u - 0.013, v, 0.012], [u + 0.013, v, 0.012], [u + 0.013, v + 0.97, 0.012], [u - 0.013, v + 1.07, 0.012], IRON); // prettier-ignore
        }
        // the crossed laths between the two upper rails
        if (yard)
          for (let q = 0; q < bars / 2; q++)
            for (const s of [0, 1]) {
              const [u, w] = [a0 + d * 2 * (q + s), a0 + d * 2 * (q + 1 - s)],
                [v, x] = [y(u) + 0.7, y(w) + 0.87],
                e = [[u - 0.014, v, 0.016], [u + 0.014, v, 0.016], [w + 0.014, x, 0.016], [w - 0.014, x, 0.016]]; // prettier-ignore
              K.q(...e, IRON);
            }
      }
    }
    wallOf(o, ctx, 0, 0, -L, 0);
  }
};

// One piece of the walls. l.burj: bastions [x, z, radius, where it looks, how much of the circle is seen], l.walls: [x, z, x, z] with the street on the left,
// l.top: how high the walls are, l.fence: lines of the low wall before them, l.gates: of a railing alone, l.doors: [x, z, where it looks] of small gates
function wadakot(g, l, ctx) {
  const { OLD, LIME, TEAK } = WADA;
  for (const [x, z, R, h, open] of l.burj ?? []) burj(frame(g, { x, z }, ctx, 0, h), ctx, { R, top: l.high ?? 11.4, open, foot: -2.2, fine: false }); // prettier-ignore
  for (const [x0, z0, x1, z1] of l.walls ?? []) {
    const L = Math.hypot(x1 - x0, z1 - z0),
      h = Math.atan2(x0 - x1, z1 - z0),
      o = new Fr(g, x0, ctx.y(x0, z0), z0, h, ctx.rnd),
      S = stone(o, ctx, 'basalt'),
      B = brickwork(o, ctx),
      n = Math.max(1, Math.round(L / 7.5)),
      y1 = footing(o, ctx, -L),
      base = (u) => (y1 * -u) / L, // a line from end to end: the courses of brick do not follow every bump
      H = l.top ?? 8.6;
    for (let k = 0; k < n; k++) {
      const [u0, u1] = [(-(k + 1) / n) * L, (-k / n) * L],
        [a, b] = [base(u0), base(u1)],
        strip = (f, v0, w0, v1, w1, t, t2) => f.q([u0, a + v0, w0], [u1, b + v0, w0], [u1, b + v1, w1], [u0, a + v1, w1], t, t2), // prettier-ignore
        luck = ctx.rnd(),
        red = mul([0.15, 0.085, 0.055], 0.85 + 0.35 * luck);
      strip(S, -1.4, 0.16, 3.1, 0.06, mul(OLD, 0.7), OLD);
      strip(S, 3.1, 0.06, 3.1, 0.12, mul(LIME, 0.35));
      strip(S, 3.1, 0.12, 3.24, 0.12, mul(LIME, 0.6));
      strip(S, 3.24, 0.12, 3.3, 0, mul(LIME, 0.7));
      strip(B, 3.3, 0, 6.2, -0.05, mul(red, 0.9), red);
      strip(S, 6.2, -0.05, 6.2, 0.03, mul(LIME, 0.3));
      strip(S, 6.2, 0.03, 6.3, 0.03, mul(LIME, 0.55));
      strip(S, 6.3, 0.03, 6.34, -0.06, mul(LIME, 0.6));
      strip(B, 6.34, -0.06, H - 0.12, -0.1, red, mul(red, 0.8));
      strip(S, H - 0.12, -0.1, H - 0.12, -0.02, mul(OLD, 0.6));
      strip(S, H - 0.12, -0.02, H - 0.03, -0.02, mul(OLD, 1.2));
      strip(S, H - 0.03, -0.02, H, -0.12, mul(OLD, 1.2));
      strip(S, H, -0.12, H - 0.02, -1.5, OLD);
      for (let j = 0; j < 4; j++) {
        const u = lerp(u0, u1, (j + 0.5) / 4),
          y = base(u);
        o.f(u - 0.055, u + 0.055, y + 6.75, y + 7.75, -0.05, DARK);
      }
    }
    wallOf(o, ctx, 0, 0.1, -L, 0.1);
  }
  // the small gates, one pointed arch and two plain leaves of wood each
  for (const [x, z, h] of l.doors ?? []) {
    const f = frame(g, { x, z }, ctx, 0, h),
      q = { u: 0, s: 0.3, sp: 2.5, hw: 1.05, k: 'p', pt: 1.15 },
      P = stone(f, ctx, 'basalt');
    P.wall(-1.75, 1.75, -1.4, 4.5, {
      w: 0.34,
      op: [q],
      t: mul(OLD, 1.3),
      course: 0.5,
      block: 0.9,
      vary: 0.4,
      joint: 0.85,
    });
    mould(P, -1.75, 1.75, [[4.5, 0.34], [4.56, 0.46], [4.7, 0.48], [4.78, 0]], mul(OLD, 1.4), 'lr'); // prettier-ignore
    for (const s of [-1, 1]) {
      const e = stone(f.at(s * 1.75, 0, 0, (-s * PI) / 2), ctx, 'basalt');
      e.f(s > 0 ? -0.34 : 0, s > 0 ? 0 : 0.34, -1.4, 4.5, 0, OLD);
    }
    P.reveal(q, 0.24, OLD, 0.34, 6);
    f.pane(q, 0.1, mul(TEAK, 0.8), TEAK, 6);
    P.band(q, 0.16, 0.34, 0.4, mul(OLD, 1.5), undefined, 6, 2.2);
    f.bx(-0.06, 0.06, 0.3, crown(q) - 0.1, 0.1, 0.15, mul(TEAK, 1.6), 'kb');
    for (const v of [0.6, 1.3, 2, 2.7]) for (const s of [-1, 1]) f.bx(Math.min(s * 0.1, s * 0.98), Math.max(s * 0.1, s * 0.98), v, v + 0.07, 0.1, 0.13, WADA.IRON, 'klr'); // prettier-ignore
    slab(f, ctx, 'slabs', -1.3, 1.3, -0.5, 0.3, 0.1, 0.75, OLD, 0.03);
  }
  for (const p of l.fence ?? []) wadaFence(g, ctx, p);
  for (const p of l.gates ?? []) wadaFence(g, ctx, p, 'gate');
  for (const [x, z] of l.glow ?? []) ctx.light(x, ctx.y(x, z) + 1.5, z, [110, 60, 26], 14);
}

// Bajirao I on horseback before the gate (bajirao.mjs), on his pedestal of white marble in a yard with a railing. Behind him the tall pole of the national flag,
// beside him the small temple of Maruti. He looks away from the fort, at the traffic that comes from Shivaji bridge
// a clipped bush: a round dark heart with leaves all over it, or with flowers; r: how wide, h: how high
const bush = (F, ctx, u, v, w, r, h, flower) => {
  const green = [0.035, 0.1, 0.028],
    n = flower ? 16 : 46;
  F.lathe(u, w, [[r * 0.6, v], [r * 0.84, v + h * 0.3], [r * 0.74, v + h * 0.65], [r * 0.4, v + h * 0.88], [0, v + h * 0.93]], 9, mul(green, 0.45)); // prettier-ignore
  for (let i = 0; i < n; i++) {
    // evenly over the round, each leaf a little out of line; tipped upwards
    const y = (i + 0.5) / n,
      a = i * 2.4 + ctx.rnd() * 0.5,
      up = y * 1.5 - 0.15,
      c = Math.cos(up),
      N = [Math.sin(a) * c, Math.sin(up), Math.cos(a) * c],
      U = [Math.cos(a), 0, -Math.sin(a)],
      V = [-Math.sin(a) * N[1], c, -Math.cos(a) * N[1]],
      k = flower ? 0.055 : 0.075 + ctx.rnd() * 0.035,
      lift = ctx.rnd() * 0.06,
      at = (x, y, out) => [0, 1, 2].map((j) => [u, v + h * 0.36, w][j] + N[j] * (j === 1 ? h * 0.6 : r * 0.88) + N[j] * (lift + out) + U[j] * x * k + V[j] * y * k); // prettier-ignore
    if (flower) {
      const e = range(6, (j) => at(Math.cos((j / 6) * 2 * PI), Math.sin((j / 6) * 2 * PI), 0.02)),
        t = mul(flower, 0.7 + ctx.rnd() * 0.5);
      for (let j = 0; j < 6; j++) F.tri(e[j], e[(j + 1) % 6], at(0, 0, 0.05), mul(t, 0.8 + 0.1 * (j % 3)));
    } else F.q(at(-0.55, 0, 0.02), at(0, -1, 0), at(0.55, 0, 0.02), at(0, 1.25, 0.05), mul(green, 0.55 + y * 0.6 + ctx.rnd() * 0.45)); // prettier-ignore
  }
};
let bajiraoCache = null;
function bajirao(g, l, ctx) {
  const F = frame(g, l, ctx),
    COPPER = [0.2, 0.085, 0.05],
    MARBLE = [0.4, 0.37, 0.32],
    PAVE = [0.13, 0.12, 0.105],
    INK = [0.12, 0.1, 0.08],
    TP = 5.8, // top of the pedestal: 5.7 m beside the people on a photo, the rider 4.1 m from hoof to helmet
    S = 1.5, // half as large again as life
    Y0 = 0.3,
    Y1 = 5.1, // the body of the pedestal: from, to
    half = (v) => lerp(1.4, 0.95, (v - Y0) / (Y1 - Y0)), // half its width
    long = (v) => half(v) + 0.55,
    M = stone(F, ctx, 'slabs'),
    row = (v, k, r = 0.04) => [v, half(Math.min(v, Y1)) + k, long(Math.min(v, Y1)) + k, r];
  // the yard: a floor one step up, its railing on a low wall, an opening to the fort
  slab(F, ctx, 'slabs', -4.5, 4.5, -0.5, 0.14, -4.6, 4.6, PAVE, 0.04, 'b');
  slab(F, ctx, 'slabs', -2.1, 2.1, 0.14, Y0, -2.7, 2.7, mul(MARBLE, 0.7), 0.04, 'b');
  {
    const c = (u, w) => [F.P(u, 0, w)[0], F.P(u, 0, w)[2]];
    wadaFence(
      g,
      ctx,
      [c(0.9, -4.9), c(4.85, -4.9), c(4.85, 4.9), c(-4.85, 4.9), c(-4.85, -4.9), c(-0.9, -4.9)],
      'yard',
    );
  }
  // the pedestal: slabs of marble that lean in, a neck, a cap, and the copper plate he rides on
  M.loft([row(Y0, 0), row(1.6, 0)], [mul(MARBLE, 0.72), MARBLE], 3); // prettier-ignore
  M.loft([row(1.6, 0), row(3.3, 0), row(Y1, 0)], MARBLE, 3);
  M.loft([row(Y1, 0), row(Y1 + 0.03, -0.06), row(Y1 + 0.14, -0.06), row(Y1 + 0.17, 0.04)], mul(MARBLE, 0.8), 3);
  M.loft([row(Y1 + 0.17, 0.04), row(Y1 + 0.19, 0.06), row(Y1 + 0.42, 0.06), row(Y1 + 0.45, 0.03)], MARBLE, 3, 't');
  F.loft([row(Y1 + 0.45, -0.08), row(TP - 0.02, -0.08), row(TP, -0.1)], COPPER, 3, 't');
  // joints between the slabs, a long inscription behind and on both sides, his portrait in copper above it
  for (const [turn, w, h] of [
    [0, long, half],
    [PI, long, half],
    [PI / 2, half, long],
    [-PI / 2, half, long],
  ]) {
    const f = near(F.at(0, 0, 0, turn), ctx),
      on = (u0, u1, v0, v1, t) => f.q([u0, v0, w(v0) + 0.008], [u1, v0, w(v0) + 0.008], [u1, v1, w(v1) + 0.008], [u0, v1, w(v1) + 0.008], t); // prettier-ignore
    for (const v of [1.28, 2.25, 3.22, 4.19]) on(-h(v) + 0.03, h(v) - 0.03, v, v + 0.014, mul(MARBLE, 0.4));
    if (!turn) continue;
    const wide = turn === PI ? 0.62 : 0.8;
    for (let i = 0; i < 11; i++) {
      const v = 2.72 - i * 0.125 - (i > 1 ? 0.08 : 0);
      let u = i < 2 ? -wide * 0.7 : -wide;
      const end = i < 2 ? wide * 0.7 : wide * (0.7 + 0.3 * ctx.rnd());
      while (u < end - 0.08) {
        const word = Math.min(end - u, 0.2 + ctx.rnd() * 0.36);
        on(u, u + word, v, v + 0.042, INK);
        u += word + 0.05;
      }
    }
    if (turn !== PI) {
      const e = F.at(0, 0, 0, turn),
        c = 3.85,
        lean = (half(c - 0.5) - half(c + 0.5)) / 1;
      const ring = (r, d) => range(24, (i) => {
        const [x, y] = [Math.cos((i / 24) * 2 * PI) * r * 0.78, Math.sin((i / 24) * 2 * PI) * r];
        return [x, c + y, half(c) - y * lean + d];
      }); // prettier-ignore
      const [A, B, C, D] = [ring(0.55, 0), ring(0.52, 0.06), ring(0.46, 0.06), ring(0.43, 0.025)];
      for (let i = 0; i < 24; i++) {
        const j = (i + 1) % 24;
        e.q(A[i], A[j], B[j], B[i], COPPER);
        e.q(B[i], B[j], C[j], C[i], mul(COPPER, 1.3));
        e.q(C[i], C[j], D[j], D[i], mul(COPPER, 0.6));
        e.tri(D[i], D[j], [0, c, half(c) + 0.025], mul(COPPER, 0.7));
      }
      // head and shoulders in low relief
      e.ball(0.02, c + 0.1, half(c) - 0.03, 0.14, COPPER, 10, 1.25, 6);
      e.ball(0, c - 0.26, half(c) - 0.02, 0.2, COPPER, 10, 0.75, 6);
    }
  }
  // the figure
  const T = F.at(0, TP + 0.02, 0.08),
    fig = (bajiraoCache ??= [
      unpackFigure(BAJIRAO_HORSE, S / 0.47),
      unpackFigure(BAJIRAO_RIDER, S * 1.12),
      unpackFigure(BAJIRAO_HEAD, S * 1.12),
    ]),
    R = T.at(0, 0.63 * S, -0.16 * S),
    hk = (p) => p.map((v) => v * S),
    rk = (p) => p.map((v) => v * S * 1.12),
    hull = (P, pts, r, t, n = 6) => P.tube(pts.map(([a, b, c, k = 1]) => [...(P === T ? hk : rk)([a, b, c]), r * k]), n, t); // prettier-ignore
  placeFigure(T, fig[0], COPPER);
  placeFigure(R, fig[1], COPPER);
  placeFigure(R, fig[2], COPPER);
  // the spear, level over his shoulder: shaft, two rings, a leaf of steel
  hull(R, [[-0.5, 1.9, -1.1], [-0.5, 1.9, 0.94]], 0.027, mul(COPPER, 0.8), 7); // prettier-ignore
  for (const z of [0.8, 0.94]) R.ball(...rk([-0.5, 1.9, z]), 0.05, COPPER, 8);
  {
    const t = [0.32, 0.17, 0.1],
      leaf = [[0, 0.95, 0.012], [0, 1.0, 0.05], [0, 1.06, 0.062], [0, 1.18, 0.04], [0, 1.34, 0.001]]; // prettier-ignore
    for (let i = 0; i + 1 < leaf.length; i++) {
      const [[, a, p], [, b, q]] = [leaf[i], leaf[i + 1]],
        at = (x, y, z) => rk([-0.5 + x, 1.9 + y, z]);
      for (const [s, o] of [
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
      ]) {
        const k = [at(s * 0.014 * (p > 0.02 ? 1 : 0.5), 0, a), at(s * 0.014 * (q > 0.02 ? 1 : 0.1), 0, b), at(0, o * q, b), at(0, o * p, a)]; // prettier-ignore
        R.q(...(s * o > 0 ? k : k.reverse()), t);
      }
    }
  }
  // the plume on the helmet, its tip curled back; the sword on his left
  hull(R, [[0, 1.91, 0.15, 0.6], [0, 2.0, 0.165, 1.5], [0, 2.1, 0.155, 1.3], [0, 2.18, 0.12, 0.7], [0, 2.2, 0.09, 0.2]], 0.03, COPPER); // prettier-ignore
  hull(R, [[0.2, 1.12, 0.16, 0.9], [0.25, 1.02, 0.02, 1], [0.34, 0.84, -0.22, 1], [0.4, 0.68, -0.48, 0.9], [0.42, 0.57, -0.72, 0.7], [0.42, 0.55, -0.78, 0.1]], 0.05, mul(COPPER, 0.8), 7); // prettier-ignore
  R.ball(...rk([0.185, 1.16, 0.2]), 0.075, COPPER, 8, 0.6);
  // reins from the bit to his fist, straps and plates of the stirrups
  for (const s of [-1, 1]) {
    hull(T, [[s * 0.06, 2.24, 1.15], [s * 0.13, 2.17, 0.9], [s * 0.19, 2.1, 0.62], [s * 0.15 + 0.02, 2.07, 0.35], [0.11, 2.05, 0.15]], 0.02, mul(COPPER, 0.7), 5); // prettier-ignore
    T.ball(...hk([s * 0.062, 2.24, 1.15]), 0.05, COPPER, 8);
    hull(
      R,
      [
        [s * 0.33, 0.66, 0.232],
        [s * 0.41, 0.4, 0.26],
        [s * 0.42, 0.235, 0.29],
      ],
      0.02,
      mul(COPPER, 0.7),
      5,
    );
    R.at(...rk([s * 0.37, 0, 0.3])).sb(-0.1, 0.1, 0.19 * S * 1.12, 0.215 * S * 1.12, -0.2, 0.2, COPPER, 0.01, '');
  }
  // the long tassel under the horse's throat
  hull(
    T,
    [
      [0, 2.16, 1.1],
      [0, 2.06, 1.09],
      [0, 1.95, 1.07],
    ],
    0.028,
    COPPER,
  );
  T.at(...hk([0, 0, 1.06])).lathe(0, 0, [[0.02, 1.5], [0.07, 1.5], [0.075, 1.56], [0.06, 1.7], [0.03, 1.85], [0.045, 1.9], [0.045, 1.94], [0, 1.97]].map(([r, v]) => [r * S, v * S]), 9, COPPER); // prettier-ignore
  // the pole of the flag on two steps
  {
    const f = F.at(0, 0, -7),
      v = 33; // against the statue on a photo of 2022
    slab(f, ctx, 'slabs', -2.7, 2.7, -0.5, 0.2, -1.4, 1.5, PAVE, 0.04, 'b');
    slab(f, ctx, 'slabs', -2.1, 2.1, 0.2, 0.4, -0.8, 1.5, mul(PAVE, 1.15), 0.04, 'b');
    slab(f, ctx, 'slabs', -0.42, 0.42, 0.4, 0.96, -0.42, 0.42, [0.16, 0.165, 0.165], 0.03, 'b');
    f.lathe(0, 0, [[0.3, 0.96], [0.3, 1.02], [0.2, 1.06], [0.17, 12], [0.12, 24], [0.08, v]], 10, [0.5, 0.5, 0.48]); // prettier-ignore
    f.ball(0, v + 0.14, 0, 0.2, GOLD, 10);
    tricolour(f, v, 3, 1); // at night this flag has to be lit
    wallOf(f, ctx, -1.2, 0, 1.2, 0);
  }
  // --- Batatya Maruti: a small grey room with one window of red lattice to the fort, a frieze of arches, and a spire in ribs of orange and maroon
  {
    const f = F.at(-10.7, 0, -14.2),
      GREY = [0.17, 0.165, 0.155],
      RED = [0.3, 0.035, 0.022],
      ORANGE = [0.56, 0.2, 0.05],
      MAROON = [0.22, 0.04, 0.05],
      W = 1.6,
      H = 2.9;
    slab(f, ctx, 'slabs', -W - 0.28, W + 0.28, -0.6, 0.2, -W - 0.28, W + 0.28, GREY, 0.04, 'b');
    for (let k = 0; k < 4; k++) {
      const e = f.at(0, 0, 0, (k * PI) / 2),
        P = stone(e, ctx, 'slabs'),
        n = near(e, ctx),
        // the door looks east, where no photograph was taken
        o = k === 2 ? { u: 0, s: 1.1, sp: 1.75, hw: 0.3, k: 'f' } : k === 1 ? { u: 0, s: 0.2, sp: 2.15, hw: 0.5, k: 'f' } : null; // prettier-ignore
      P.wall(-W, W, 0.18, H, { w: W, op: o ? [o] : [], t: GREY });
      if (o) {
        P.reveal(o, W - 0.14, mul(GREY, 0.8), W);
        P.band(o, 0.07, W, W + 0.03, RED);
        e.pane(o, W - 0.15, lit(1.6, 0.8, 0.3), lit(2.8, 1.4, 0.55));
        for (let i = 1; i < (k === 2 ? 4 : 6); i++) {
          const u = lerp(-o.hw, o.hw, i / (k === 2 ? 4 : 6));
          n.f(u - 0.016, u + 0.016, o.s, o.sp, W - 0.05, RED);
        }
        for (let i = 1; i < (k === 2 ? 4 : 7); i++) {
          const v = lerp(o.s, o.sp, i / (k === 2 ? 4 : 7));
          n.f(-o.hw, o.hw, v - 0.016, v + 0.016, W - 0.045, RED);
        }
      }
      // the frieze: small arches in maroon over the cornice, little merlons above
      for (let i = 0; i < 9; i++) {
        const c = ((i + 0.5) / 9 - 0.5) * 2 * (W + 0.02),
          r = 0.13;
        n.poly([[c - r, H + 0.26], [c + r, H + 0.26], [c + r, H + 0.42], [c + r * 0.72, H + 0.54], [c, H + 0.62], [c - r * 0.72, H + 0.54], [c - r, H + 0.42]], W + 0.03, MAROON); // prettier-ignore
      }
    }
    const G = stone(f, ctx, 'slabs');
    G.loft([[H, W, W, 0.04], [H + 0.04, W + 0.2, W + 0.2, 0.04], [H + 0.16, W + 0.24, W + 0.24, 0.04], [H + 0.2, W + 0.2, W + 0.2, 0.04]], GREY, 2, 't'); // prettier-ignore
    f.loft([[H + 0.2, W + 0.02, W + 0.02, 0.04], [H + 0.66, W + 0.02, W + 0.02, 0.04], [H + 0.7, W + 0.14, W + 0.14, 0.04], [H + 0.8, W + 0.14, W + 0.14, 0.04], [H + 0.84, W + 0.06, W + 0.06, 0.04]], ORANGE, 2, 't'); // prettier-ignore
    const b = f.at(0, 0, 0, PI);
    b.sb(-1.15, 1.15, H + 0.84, H + 1.2, W - 0.06, W, [0.02, 0.07, 0.28], 0.012, '');
    b.txt('wadaM', 0, H + 0.95, W + 0.008, 0.18, [0.85, 0.8, 0.62], { fit: 2.14 });
    // the spire: a foot of maroon petals, a body of flutes that bends in, a lotus turned down, a round cushion, the kalash
    const y = H + 0.84,
      N = 48,
      ribs = (rows, t) => {
        for (let k = 0; k + 1 < rows.length; k++)
          for (let i = 0; i < N; i++) {
            const p = (j, q) => {
              const a = (j / N) * 2 * PI,
                r = rows[q][0] * (1 + 0.045 * Math.cos(j * (PI / 2)));
              return [Math.sin(a) * r, rows[q][1], Math.cos(a) * r];
            };
            f.q(p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), t(i));
          }
      };
    f.loft([[y, 1.36, 1.36, 0.3], [y + 0.16, 1.36, 1.36, 0.3], [y + 0.3, 1.22, 1.22, 0.4], [y + 0.42, 1.2, 1.2, 0.5]], MAROON, 4, 't'); // prettier-ignore
    ribs([[1.14, y + 0.4], [1.12, y + 1.1], [1, y + 1.9], [0.8, y + 2.6], [0.66, y + 2.95]], (i) => (i % 8 < 2 ? MAROON : ORANGE)); // prettier-ignore
    ribs([[0.74, y + 2.9], [0.62, y + 3.12], [0.42, y + 3.3], [0.3, y + 3.36]], () => MAROON); // prettier-ignore
    f.lathe(0, 0, [[0.3, y + 3.34], [0.46, y + 3.44], [0.52, y + 3.58], [0.46, y + 3.72], [0.26, y + 3.84], [0.22, y + 3.92], [0.33, y + 4.02], [0.35, y + 4.12], [0.2, y + 4.24], [0.1, y + 4.3]], 18, [ORANGE, ORANGE, ORANGE, ORANGE, MAROON, MAROON, ORANGE, ORANGE, MAROON]); // prettier-ignore
    kalash(f, 0, 0, y + 4.26, 0.7, GOLD);
    for (const u of [-1.3, 1.3])
      for (const w of [-1.3, 1.3]) f.lathe(u, w, [[0.2, y], [0.22, y + 0.3], [0.16, y + 0.5], [0.2, y + 0.58], [0.16, y + 0.68], [0.05, y + 0.78], [0, y + 0.92]], 9, [MAROON, ORANGE, MAROON, ORANGE, ORANGE, GOLD]); // prettier-ignore
    f.flag(2.3, -0.4, 0, 11.5, 1.1);
    for (const s of [-1, 1]) {
      wallOf(f, ctx, -1.88, s * 1.88, 1.88, s * 1.88);
      wallOf(f, ctx, s * 1.88, -1.88, s * 1.88, 1.88);
    }
    glowAt(f, ctx, 0.4, 2, -3.2, [56, 31, 13], 8);
  }
  // old lamp posts of cast iron at the two corners towards the fort
  for (const s of [-1, 1]) {
    const f = F.at(s * 5.3, 0, -5.4),
      y = footing(F, ctx, s * 5.3, -5.4),
      V = y + 3.1;
    f.lathe(0, 0, [[0.2, y - 0.1], [0.2, y + 0.12], [0.13, y + 0.2], [0.11, y + 0.75], [0.14, y + 0.8], [0.06, y + 0.95], [0.045, V - 0.25], [0.09, V - 0.18], [0.04, V - 0.08], [0.12, V]], 10, BLACK); // prettier-ignore
    for (let k = 0; k < 4; k++) {
      const e = f.at(0, 0, 0, (k * PI) / 2);
      e.q(
        [-0.12, V, 0.12],
        [0.12, V, 0.12],
        [0.2, V + 0.46, 0.2],
        [-0.2, V + 0.46, 0.2],
        lit(5, 3, 1.3),
        lit(7, 4.4, 2),
      );
      for (const c of [-1, 1]) near(e, ctx).q([c * 0.12 - 0.014, V, 0.125], [c * 0.12 + 0.014, V, 0.125], [c * 0.2 + 0.014, V + 0.46, 0.205], [c * 0.2 - 0.014, V + 0.46, 0.205], BLACK); // prettier-ignore
      e.q([-0.25, V + 0.46, 0.25], [0.25, V + 0.46, 0.25], [0.07, V + 0.66, 0.07], [-0.07, V + 0.66, 0.07], BLACK);
    }
    f.ball(0, V + 0.72, 0, 0.08, BLACK, 8);
    glowAt(f, ctx, 0, V + 0.3, 0, [30, 18, 8], 9);
    wallOf(F, ctx, s * 5.3 - 0.15, -5.4, s * 5.3 + 0.15, -5.4);
  }
  // two posts with floodlights behind the yard, turned at him; green in the corners of the yard
  for (const [u, w] of [
    [5.9, 6.2],
    [-5.9, -6.4],
  ]) {
    // prettier-ignore
    const y = footing(F, ctx, u, w),
      f = F.at(u, 0, w, Math.atan2(u, -w)),
      V = 5.2;
    f.lathe(
      0,
      0,
      [
        [0.11, y],
        [0.1, y + 0.5],
        [0.06, y + 0.6],
        [0.045, V],
      ],
      8,
      [0.1, 0.105, 0.1],
    );
    f.sb(-0.3, 0.3, V, V + 0.4, -0.06, 0.1, BLACK, 0.03, '');
    f.q([-0.26, V + 0.04, 0.105], [0.26, V + 0.04, 0.105], [0.26, V + 0.36, 0.105], [-0.26, V + 0.36, 0.105], lit(12, 8.5, 5)); // prettier-ignore
    wallOf(F, ctx, u - 0.12, w, u + 0.12, w);
  }
  for (const s of [-1, 1])
    for (const w of [-3.7, 3.7]) {
      for (let i = 0; i < 3; i++) bush(F, ctx, s * (3.7 - i * 0.72), 0.06, w + Math.sign(w) * 0.1 * (i % 2), 0.46 - i * 0.05, 0.8 - i * 0.14); // prettier-ignore
      for (let i = 0; i < 2; i++) bush(F, ctx, s * (1.6 - i * 0.52), 0.06, w, 0.25, 0.34, [0.8, 0.36, 0.015]);
    }
  for (const s of [-1, 1]) glowAt(F, ctx, s * 3.9, TP + 0.9, 1.2, [58, 41, 25], 12);
  glowAt(F, ctx, 0, TP + 0.6, 5.6, [60, 42, 25], 12);
  glowAt(F, ctx, 0, TP + 3, -5, [44, 31, 18], 12);
}
