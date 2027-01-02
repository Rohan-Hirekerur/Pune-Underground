// Shrimant Dagdusheth Ganpati himself, seated, after photographs on Wikimedia Commons (see CREDITS.md): a cream body, crown, ears and ornaments of gold, the trunk to his left, a lotus in each of the
// raised hands, one hand that blesses, one with a modak. f: the middle of his seat, looking out; 1.9 m from there to the tip of the crown. Light comes from the lamps before and above him, so
// light and shade are in the colours: what glows has none of its own
const MURTI_LIGHT = [-0.28, 0.58, 0.765];
function murti(f, ctx) {
  const n2 = near(f, ctx),
    CREAM = [2.0, 1.45, 1.0],
    GOLD2 = [2.1, 1.25, 0.34],
    CLOTH = [0.05, 0.06, 0.27],
    SILK = [1.9, 0.72, 0.1],
    WHITE2 = [2.3, 2.1, 1.7],
    ROSE = [1.5, 0.08, 0.1],
    PINK = [2.0, 0.55, 0.6],
    dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    unit = (a) => a.map((v) => v / (Math.hypot(...a) || 1)),
    cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    // how much of its colour a place shows that looks along m; metal has a highlight
    tone = (t, m, metal = 0) => {
      const d = Math.max(0, dot(m, MURTI_LIGHT)),
        k = 0.24 + 0.82 * d,
        s = metal * d ** 14;
      return lit(t[0] * k + s * 2.2, t[1] * k + s * 1.7, t[2] * k + s * 0.9);
    },
    // a limb or body along pts [u, v, w, half across, half deep], round and smooth, closed where it gets thin; t may be (place along, angle) => colour
    skin = (F, pts, n, t, metal = 0) => {
      const ring = pts.map(([u, v, w, a, b], j) => {
        const p = pts[Math.max(0, j - 1)],
          q = pts[Math.min(pts.length - 1, j + 1)],
          T = unit([q[0] - p[0], q[1] - p[1], q[2] - p[2]]),
          B = unit([0, 0, 1].map((z, i) => z - T[i] * T[2])),
          A = cross(T, B);
        return range(n + 1, (i) => {
          const g = (i / n) * 2 * PI,
            [c, s] = [Math.cos(g), Math.sin(g)];
          return { p: [0, 1, 2].map((k) => [u, v, w][k] + A[k] * c * a + B[k] * s * b), A, B, c, s, a, b };
        });
      });
      const m = (j, i) => {
        const { p, A, B, c, s, a, b } = ring[j][i],
          [x, y] = [ring[Math.max(0, j - 1)][i].p, ring[Math.min(pts.length - 1, j + 1)][i].p],
          out = unit([0, 1, 2].map((k) => A[k] * c * Math.max(b, 1e-3) + B[k] * s * Math.max(a, 1e-3))),
          al = unit([0, 1, 2].map((k) => y[k] - x[k])),
          d = dot(out, al);
        return [unit([0, 1, 2].map((k) => out[k] - al[k] * d)), p];
      };
      const all = ring.map((r, j) =>
        r.map((_, i) => tone(typeof t === 'function' ? t(j, i / n) : t, m(j, i)[0], metal)),
      );
      F.sheet(ring.map((r) => r.map(({ p }) => p)).map((r) => r.slice().reverse()), (j, i) => all[j][n - i]); // prettier-ignore
    },
    blob = (F, u, v, w, r, t, metal = 0, [x, y, z] = [1, 1, 1], n = 10, k = 6) =>
      skin(F, range(k + 1, (i) => { const a = (PI * (i + 0.02)) / (k + 0.04); return [u, v - Math.cos(a) * r * y, w, Math.sin(a) * r * x, Math.sin(a) * r * z]; }), n, t, metal), // prettier-ignore
    // how far out his chest and belly are at a place
    BODY = [[0.12, 0.02, 0.3, 0.24], [0.3, 0.05, 0.38, 0.31], [0.48, 0.05, 0.4, 0.32], [0.61, 0.026, 0.383, 0.28], [0.64, 0.02, 0.38, 0.27], [0.8, -0.02, 0.36, 0.21], [0.93, -0.04, 0.28, 0.17], [1.02, -0.04, 0.16, 0.14], [1.1, -0.02, 0.14, 0.13]], // prettier-ignore
    chest = (u, v) => {
      const j = Math.min(BODY.length - 2, Math.max(0, BODY.findIndex((q) => q[0] > v) - 1)),
        k = (v - BODY[j][0]) / (BODY[j + 1][0] - BODY[j][0]),
        [w, a, b] = [1, 2, 3].map((i) => lerp(BODY[j][i], BODY[j + 1][i], k));
      return w + b * Math.sqrt(Math.max(0.12, 1 - (u / a) ** 2));
    },
    // small balls along a hanging line: a garland, or pearls
    beads = (F, a, b, sag, n, r, t, metal = 0) => {
      for (let i = 0; i <= n; i++) {
        const k = i / n,
          h = 4 * k * (1 - k);
        const [u, v] = [lerp(a[0], b[0], k), lerp(a[1], b[1], k) - sag * h];
        blob(F, u, v, a[2] ?? chest(u, v) + r * 0.5, r, typeof t === 'function' ? t(i) : t, metal, [1, 1, 1], 6, 4); // prettier-ignore
      }
    };
  // the seat: a cushion of red silk with a golden edge
  skin(f, [[0, -0.02, 0, 0.72, 0.4], [0, 0.03, 0, 0.78, 0.46], [0, 0.09, 0, 0.75, 0.43], [0, 0.11, 0, 0.3, 0.2]], 20, ROSE); // prettier-ignore
  // legs folded in yellow silk, a hem of gold, the feet before him
  for (const s of [-1, 1]) {
    skin(f, [[s * 0.1, 0.24, 0.0, 0.13, 0.15], [s * 0.34, 0.24, 0.1, 0.16, 0.18], [s * 0.57, 0.21, 0.2, 0.14, 0.16], [s * 0.66, 0.19, 0.25, 0.08, 0.1], [s * 0.69, 0.18, 0.26, 0.01, 0.01]], 12, SILK); // prettier-ignore
    skin(f, [[s * 0.62, 0.17, 0.26, 0.09, 0.1], [s * 0.42, 0.14, 0.36, 0.1, 0.1], [s * 0.2, 0.13, 0.42, 0.075, 0.07]], 10, SILK); // prettier-ignore
    skin(
      n2,
      [
        [s * 0.23, 0.13, 0.42, 0.083, 0.078],
        [s * 0.18, 0.13, 0.425, 0.083, 0.078],
      ],
      10,
      GOLD2,
      1,
    );
    skin(f, [[s * 0.2, 0.125, 0.425, 0.06, 0.055], [s * 0.08, 0.12 - s * 0.01, 0.45, 0.055, 0.06], [-s * 0.03, 0.115 - s * 0.01, 0.46, 0.03, 0.05], [-s * 0.05, 0.115, 0.46, 0.005, 0.01]], 10, CREAM); // prettier-ignore
  }
  // the body: cream belly below, a dark blue cloth with gold over chest and shoulders
  skin(
    f,
    BODY.map((q) => [0, ...q]),
    20,
    (j) => (j < 1 ? SILK : j < 4 ? CREAM : CLOTH),
  );
  skin(
    n2,
    [
      [0, 0.235, 0.04, 0.37, 0.305],
      [0, 0.29, 0.05, 0.4, 0.33],
    ],
    20,
    GOLD2,
    1,
  ); // the belt
  for (const [a, sag, r] of [[0.17, 0.1, 0.02], [0.24, 0.22, 0.024], [0.3, 0.36, 0.021]]) beads(n2, [-a, 0.98 - a * 0.4], [a, 0.98 - a * 0.4], sag, 16, r, GOLD2, 1.2); // prettier-ignore
  blob(n2, 0, 0.5, 0.36, 0.05, ROSE, 1, [1, 1, 0.5]);
  // garland of jasmine with roses, from both shoulders into his lap
  beads(f, [-0.3, 0.86], [0.3, 0.86], 0.52, 26, 0.042, (i) => (i % 6 === 3 ? ROSE : WHITE2));
  // four arms: the back pair raised with a lotus, the front pair: a blessing, and a bowl with a modak
  for (const s of [-1, 1]) {
    skin(f, [[s * 0.28, 0.88, -0.06, 0.1, 0.1], [s * 0.43, 0.76, -0.05, 0.088, 0.088], [s * 0.53, 0.68, 0.0, 0.07, 0.07], [s * 0.57, 0.78, 0.1, 0.06, 0.06], [s * 0.57, 0.87, 0.15, 0.05, 0.05]], 10, (j) => (j < 2 ? CLOTH : CREAM)); // prettier-ignore
    skin(
      n2,
      [
        [s * 0.57, 0.83, 0.13, 0.066, 0.066],
        [s * 0.57, 0.87, 0.15, 0.066, 0.066],
      ],
      10,
      GOLD2,
      1,
    );
    blob(f, s * 0.57, 0.94, 0.17, 0.066, CREAM, 0, [0.9, 1.1, 0.8]);
    for (let i = 0; i < 4; i++) skin(n2, [[s * 0.6, 0.905 + i * 0.027, 0.2, 0.017, 0.017], [s * 0.565, 0.905 + i * 0.027, 0.24, 0.018, 0.018], [s * 0.525, 0.905 + i * 0.027, 0.22, 0.014, 0.014]], 6, CREAM); // prettier-ignore
    n2.tube(
      [
        [s * 0.57, 0.8, 0.2, 0.012],
        [s * 0.565, 1.06, 0.2, 0.012],
      ],
      5,
      tone(GOLD2, [0, 0.3, 0.95]),
    );
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * 2 * PI;
      skin(n2, [[s * 0.565, 1.04, 0.2, 0.012, 0.012], [s * 0.565 + Math.cos(a) * 0.05, 1.09, 0.2 + Math.sin(a) * 0.05, 0.026, 0.014], [s * 0.565 + Math.cos(a) * 0.045, 1.15, 0.2 + Math.sin(a) * 0.045, 0.003, 0.003]], 5, GOLD2, 1); // prettier-ignore
    }
    blob(f, s * 0.565, 1.09, 0.2, 0.045, GOLD2, 1, [1, 1.2, 1], 8, 5);
  }
  skin(f, [[-0.3, 0.84, 0.04, 0.09, 0.09], [-0.42, 0.6, 0.12, 0.082, 0.082], [-0.43, 0.47, 0.22, 0.066, 0.066], [-0.4, 0.54, 0.34, 0.052, 0.052], [-0.39, 0.6, 0.38, 0.045, 0.045]], 10, (j) => (j < 1 ? CLOTH : CREAM)); // prettier-ignore
  blob(f, -0.39, 0.67, 0.395, 0.07, CREAM, 0, [0.85, 1, 0.45]);
  for (let i = 0; i < 4; i++) skin(n2, [[-0.432 + i * 0.028, 0.71, 0.395, 0.016, 0.016], [-0.438 + i * 0.031, 0.8 - Math.abs(i - 1.4) * 0.012, 0.395, 0.013, 0.013], [-0.438 + i * 0.031, 0.82 - Math.abs(i - 1.4) * 0.012, 0.395, 0.002, 0.002]], 6, CREAM); // prettier-ignore
  skin(
    n2,
    [
      [-0.33, 0.66, 0.4, 0.018, 0.018],
      [-0.305, 0.735, 0.4, 0.013, 0.013],
      [-0.3, 0.75, 0.4, 0.002, 0.002],
    ],
    6,
    CREAM,
  );
  blob(n2, -0.385, 0.67, 0.425, 0.02, [2, 0.3, 0.05], 0, [1, 1, 0.5], 8, 4);
  skin(f, [[0.3, 0.84, 0.04, 0.09, 0.09], [0.42, 0.6, 0.12, 0.082, 0.082], [0.4, 0.44, 0.24, 0.066, 0.066], [0.29, 0.42, 0.38, 0.052, 0.052], [0.22, 0.43, 0.42, 0.05, 0.05]], 10, (j) => (j < 1 ? CLOTH : CREAM)); // prettier-ignore
  blob(f, 0.2, 0.44, 0.44, 0.072, CREAM, 0, [1.1, 0.6, 1]);
  skin(
    f,
    [
      [0.2, 0.475, 0.45, 0.05, 0.05],
      [0.2, 0.52, 0.45, 0.085, 0.085],
      [0.2, 0.53, 0.45, 0.02, 0.02],
    ],
    12,
    GOLD2,
    1,
  );
  skin(f, [[0.2, 0.52, 0.45, 0.06, 0.06], [0.2, 0.56, 0.45, 0.058, 0.058], [0.2, 0.6, 0.45, 0.022, 0.022], [0.2, 0.63, 0.45, 0.002, 0.002]], 10, WHITE2); // prettier-ignore
  for (const [u, v, w, r] of [[-0.43, 0.49, 0.25, 0.078], [-0.395, 0.585, 0.37, 0.058], [0.385, 0.435, 0.27, 0.076], [0.255, 0.425, 0.4, 0.062]]) blob(n2, u, v, w, r, GOLD2, 1, [1, 0.42, 1], 12, 5); // prettier-ignore
  // ears: fans of beaten gold in front of the crown's halo
  for (const s of [-1, 1]) {
    const edge = [[0.17, 1.47], [0.27, 1.5], [0.37, 1.46], [0.44, 1.37], [0.43, 1.24], [0.37, 1.12], [0.29, 1.06], [0.2, 1.1], [0.15, 1.2]], // prettier-ignore
      c = [0.2, 1.31],
      rows = [1, 0.94, 0.86, 0.6, 0.55, 0.28, 0.02].map((k, j) => [...edge, edge[0]].map(([u, v]) => [s * lerp(c[0], u, k), lerp(c[1], v, k), 0.06 + [0, 0.03, 0.0, 0.03, 0.05, 0.03, 0.03][j]])), // prettier-ignore
      shine = [1.1, 1.5, 0.55, 0.85, 1.4, 0.7, 1.1];
    f.sheet(s < 0 ? rows : rows.map((r) => r.slice().reverse()), (j, i) => { const k = shine[j] * (0.55 + 0.1 * (i % 2) + 0.35 * (rows[j][i][1] - 1)); return lit(GOLD2[0] * k, GOLD2[1] * k, GOLD2[2] * k); }); // prettier-ignore
    for (let i = 0; i < 8; i++) blob(n2, s * lerp(c[0], edge[i][0], 0.73), lerp(c[1], edge[i][1], 0.73), 0.085, 0.018, i % 3 ? GOLD2 : ROSE, 1.3, [1, 1, 0.6], 6, 4); // prettier-ignore
    blob(n2, s * 0.25, 1.29, 0.11, 0.032, GOLD2, 1.6, [1, 1, 0.6], 8, 4);
  }
  // the head, the trunk down and round to his left, the whole tusk and the broken one
  skin(f, [[0, 1.02, 0.02, 0.1, 0.1], [0, 1.1, 0.06, 0.17, 0.15], [0, 1.22, 0.08, 0.205, 0.18], [0, 1.34, 0.07, 0.22, 0.19], [0, 1.45, 0.05, 0.215, 0.185], [0, 1.54, 0.02, 0.17, 0.15], [0, 1.6, 0, 0.02, 0.02]], 18, CREAM); // prettier-ignore
  skin(f, [[0, 1.36, 0.16, 0.1, 0.1], [0, 1.26, 0.21, 0.115, 0.105], [-0.01, 1.14, 0.25, 0.103, 0.1], [-0.01, 1.03, 0.29, 0.092, 0.09], [0.02, 0.94, 0.33, 0.082, 0.082], [0.08, 0.875, 0.35, 0.075, 0.075], [0.16, 0.86, 0.36, 0.068, 0.068], [0.225, 0.895, 0.36, 0.06, 0.06], [0.245, 0.955, 0.36, 0.052, 0.052], [0.215, 0.995, 0.36, 0.046, 0.046], [0.19, 1.0, 0.36, 0.01, 0.01]], 14, CREAM); // prettier-ignore
  blob(n2, 0.255, 0.95, 0.395, 0.035, PINK, 0, [0.7, 1, 0.6]);
  for (const [s, l] of [[-1, 1], [1, 0.5]]) skin(f, [[s * 0.11, 1.12, 0.19, 0.03, 0.03], [s * (0.11 + 0.05 * l), 1.08 - 0.03 * l, 0.19 + 0.09 * l, 0.024, 0.024], [s * (0.11 + 0.06 * l), 1.08 - 0.02 * l, 0.19 + 0.17 * l, l < 1 ? 0.022 : 0.004, l < 1 ? 0.022 : 0.004]], 8, l < 1 ? GOLD2 : WHITE2); // prettier-ignore
  // eyes: long and calm, with a dark brow
  for (const s of [-1, 1]) {
    blob(f, s * 0.145, 1.3, 0.212, 0.036, WHITE2, 0, [1.05, 0.55, 0.6], 12, 6);
    blob(f, s * 0.145, 1.3, 0.227, 0.018, [0.03, 0.02, 0.015], 0, [1, 1, 0.6], 8, 4);
    skin(f, [[s * 0.085, 1.345, 0.232, 0.003, 0.004], [s * 0.125, 1.372, 0.226, 0.009, 0.008], [s * 0.165, 1.362, 0.196, 0.008, 0.008], [s * 0.185, 1.33, 0.172, 0.002, 0.002]], 6, [0.05, 0.03, 0.025]); // prettier-ignore
  }
  // a net of gold over the forehead and down the trunk, the tilak in orange and red on it
  const line = [[1.47, 0.15, 0.226], [1.4, 0.1, 0.262], [1.3, 0.076, 0.306], [1.2, 0.064, 0.34], [1.1, 0.045, 0.366], [1.02, 0.012, 0.386]], // prettier-ignore
    strip2 = (k, out, t) => f.sheet(line.slice().reverse().map(([v, a, w]) => range(5, (i) => { const x = (i - 2) / 2; return [x * a * k, v, w + out - x * x * a * k * a * k * 4.5]; })), (j, i) => t(5 - j, i)); // prettier-ignore
  strip2(1, 0.004, (j, i) => tone(GOLD2, unit([(i - 2) * 0.3, 0.3, 1]), 0.3));
  strip2(0.34, 0.012, (j) => lit(2.6, j < 3 ? 0.6 : 0.16, 0.03));
  // the crown: a band with a red stone, a dome in ribs, and a tip like a water pot; behind it a round halo of gold
  {
    const rows = [0.305, 0.28, 0.265, 0.19, 0.18, 0.02].map((r, j) => range(33, (i) => [Math.cos((i / 32) * 2 * PI) * r, 1.6 + Math.sin((i / 32) * 2 * PI) * r, -0.08 + [0, 0.03, 0, 0.0, 0.03, 0.03][j]])); // prettier-ignore
    f.sheet(rows, (j, i) => { const k = [0.9, 1.4, 0.5, 0.6, 1.2, 0.8][j] * (0.62 + 0.14 * (i % 2)); return lit(GOLD2[0] * k, GOLD2[1] * k, GOLD2[2] * k); }); // prettier-ignore
  }
  const rib = (j, g) => [1, 0.82][Math.round(g * 24) % 2] && GOLD2.map((v) => v * [1, 0.72][Math.round(g * 24) % 2]);
  skin(f, [[0, 1.43, 0.045, 0.235, 0.205], [0, 1.455, 0.045, 0.262, 0.23], [0, 1.5, 0.045, 0.262, 0.23], [0, 1.52, 0.045, 0.245, 0.215]], 24, GOLD2, 1.2); // prettier-ignore
  skin(f, [[0, 1.52, 0.045, 0.25, 0.22], [0, 1.58, 0.04, 0.248, 0.215], [0, 1.65, 0.035, 0.2, 0.175], [0, 1.69, 0.03, 0.14, 0.13], [0, 1.7, 0.03, 0.12, 0.11]], 24, rib, 1); // prettier-ignore
  skin(f, [[0, 1.69, 0.03, 0.12, 0.11], [0, 1.715, 0.03, 0.155, 0.14], [0, 1.745, 0.03, 0.15, 0.135], [0, 1.77, 0.03, 0.09, 0.085], [0, 1.79, 0.03, 0.055, 0.055], [0, 1.815, 0.03, 0.07, 0.07], [0, 1.85, 0.03, 0.062, 0.062], [0, 1.88, 0.03, 0.022, 0.022], [0, 1.91, 0.03, 0.003, 0.003]], 16, GOLD2, 1.4); // prettier-ignore
  for (let i = -6; i <= 6; i++)
    blob(
      n2,
      Math.sin(i * 0.2) * 0.264,
      1.478,
      0.045 + Math.cos(i * 0.2) * 0.232,
      0.016,
      i % 2 ? WHITE2 : ROSE,
      1,
      [1, 1, 1],
      6,
      4,
    );
  blob(f, 0, 1.56, 0.262, 0.05, GOLD2, 1.4, [1.1, 1.25, 0.4], 12, 5);
  blob(f, 0, 1.55, 0.282, 0.031, ROSE, 1.6, [1, 1, 0.5], 10, 5);
}
// The temple of Shrimant Dagdusheth Halwai Ganpati on Shivaji Road, from photographs on Wikimedia Commons (see CREDITS.md), OSM way 264276391.
// An octagon of white marble and honey-coloured sandstone: a storey with the name over a portal, three tiers with little pavilions, a crown that opens like a flower, balustrades, a dome. In front
// of it stands the wall of the street with the way in. Origin: middle of that wall on the side of the road. All sizes in metres; the widths come from the map, the heights were worked out from
// three photos taken from different places, which agree within a metre. The light is that of an ordinary night in May 2025: white lamps, none of the colours of a festival
function dagdusheth(g, l, ctx) {
  const F = frame(g, l, ctx),
    C = F.at(0, 0, -8.75), // the axis of the tower
    gr = (u, w) => ground(F, ctx, u, w),
    T8 = Math.tan(PI / 8),
    FOOT = [26.2, 23.2, 20.1, 17, 14.3, 11.4, 8.6, 4.6],
    // Lamps stand on every ledge and shine upwards: bright at the foot of a storey, weaker towards the next one
    beam = (v) => {
      const foot = FOOT.find((y) => v >= y - 0.02) ?? 0;
      return 0.6 + 0.5 * Math.exp(-(v - foot) / 1.5);
    },
    tint = (r, gg, b) => (v, k) => lit(r * beam(v) * k, gg * beam(v) * k, b * beam(v) * k),
    MARBLE = tint(0.78, 0.67, 0.5),
    SAND = tint(0.66, 0.37, 0.12),
    BROWN2 = tint(0.27, 0.125, 0.04),
    HOLE = tint(0.1, 0.055, 0.022),
    GILT = tint(0.95, 0.58, 0.19),
    // the eight sides, the front first, then round to the left; how much light each gets, so that the corners can be seen
    SIDES = range(8, (k) => ({ k, f: C.at(0, 0, 0, (k * PI) / 4), s: [1, 0.78, 0.92, 0.6, 0.6, 0.6, 0.92, 0.78][k] })),
    FRONT = SIDES.filter(({ k }) => k < 3 || k > 5), // those that can be seen from Shivaji Road
    // a: from the axis to the front, m: half the front. The slanting sides are as long as what is left of the corner
    side = (k, a, m) => (k % 2 ? [(a + m) / Math.SQRT2, (a - m) / Math.SQRT2] : [a, m]),
    // mouldings round the octagon, from below: [how far out, height, tone]
    girdle = (a, m, rows, only = SIDES) => {
      for (const { k, f, s } of only)
        for (let i = 0; i + 1 < rows.length; i++) {
          const [o, v] = rows[i],
            [p, y, t] = rows[i + 1],
            [d, h] = side(k, a + o, m + o * T8),
            [e, j] = side(k, a + p, m + p * T8),
            c = s * (y - v < 0.03 ? 0.45 : p > o + 0.01 ? 1.2 : p < o - 0.01 ? 0.7 : 1);
          f.q([-h, v, d], [h, v, d], [j, y, e], [-j, y, e], t(v, c), t(y, c));
        }
    },
    // a carved flower, flat on a wall
    flower = (f, u, v, r, t, hole, w, n = 8) => {
      const at = (R, m) =>
        range(m, (i) => [u + Math.cos(((i + 0.5) / m) * 2 * PI) * R(i), v + Math.sin(((i + 0.5) / m) * 2 * PI) * R(i)]);
      f.poly(
        at(() => r, n),
        w,
        t,
      );
      f.poly(
        at((i) => r * (i % 2 ? 0.3 : 0.78), n),
        w + 0.012,
        hole,
      );
    },
    // a screen of white marble in an opening, cut through in a pattern; the holes are only there from near
    holes = (f, w, v0, v1, half2, v, k, dx = v > 11 ? 0.32 : 0.27, dy = dx * 0.64) => {
      const n = near(f, ctx),
        t = HOLE(v, k);
      for (let j = 0, y = v0 + dy * 0.9; y < v1 - dy * 0.6; j++, y += dy) {
        const h = half2(y) - dx * 0.42;
        for (let i = -12; i <= 12; i++) {
          const u = (i + (j % 2) / 2) * dx;
          if (Math.abs(u) <= h) n.q([u - dx * 0.34, y, w], [u, y - dy * 0.72, w], [u + dx * 0.34, y, w], [u, y + dy * 0.72, w], t); // prettier-ignore
        }
      }
    },
    screen = (f, q, w, v, k) => {
      f.pane(q, w, MARBLE(v, k * 0.9), MARBLE(v, k * 0.9), 4);
      holes(f.at(q.u, 0, 0), w + 0.012, q.s, crown(q), (y) => half(q, y), v, k);
    },
    // a stretch of wall with round arches: marble up to where they spring, carved brown stone above
    arcade = (f, h, w, v0, v1, qs, k, trim, { deep = 0.16, head = SAND, foot = SAND } = {}) => {
      const { s, sp } = qs[0],
        xs = [-h, ...qs.flatMap((q) => [q.u - q.hw, q.u + q.hw]), h];
      f.f(-h, h, v0, s, w, foot(v0, k), foot(s, k));
      for (let i = 0; i < xs.length; i += 2) f.f(xs[i], xs[i + 1], s, sp, w, foot(s, k), foot(sp, k));
      f.poly([[-h, sp], ...qs.flatMap((q) => arc(q, 0, 4)), [h, sp], [h, v1], [-h, v1]], w, head(sp, k));
      for (const q of qs) {
        f.reveal(q, deep, SAND(sp, k * 0.5), w, 4);
        screen(f, q, w - deep, sp, k);
        if (trim) f.band(q, 0.07, w, w + 0.05, SAND(sp, k * 1.25), undefined, 4, (sp - s) * 0.98);
      }
    },
    // a dome with ribs, light and shade between them. open: without the ribs that only the wall behind it sees
    ribbed = (f, u, w, rows, n, tone, k = 1, open = false) => {
      for (let i = 0; i < n; i++) {
        const turn = ((i + 0.5) / n) * 2 * PI;
        if (open && Math.cos(turn) < -0.55) continue;
        const e = f.at(u, 0, w, turn),
          t = Math.tan(PI / n),
          s = k * (i % 2 ? 0.72 : 1.08);
        for (let j = 0; j + 1 < rows.length; j++) {
          const [r, v] = rows[j],
            [p, y] = rows[j + 1];
          e.q([-r * t, v, r], [r * t, v, r], [p * t, y, p], [-p * t, y, p], tone(v, s), tone(y, s));
        }
      }
    },
    bulb = (v, r, h) =>
      [
        [0.86, 0],
        [1, 0.22],
        [0.92, 0.5],
        [0.58, 0.8],
        [0.12, 1],
      ].map(([x, y]) => [x * r, v + y * h]),
    finial = (f, u, w, v, s) => f.lathe(u, w, [[0.12 * s, v], [0.36 * s, v + 0.22 * s], [0.12 * s, v + 0.55 * s], [0.2 * s, v + 0.68 * s], [0, v + 1.25 * s]], 6, SAND(v, 1.25)), // prettier-ignore
    // a stone eave that slopes outwards on three sides
    eave = (f, u0, u1, w0, w1, v, out, drop, tone, k) => {
      const lo = [[u0, v, w0], [u0, v, w1], [u1, v, w1], [u1, v, w0]], // prettier-ignore
        hi = [[u0 - out, v - drop, w0], [u0 - out, v - drop, w1 + out], [u1 + out, v - drop, w1 + out], [u1 + out, v - drop, w0]], // prettier-ignore
        up = (p, d) => [p[0], p[1] + d, p[2]];
      for (let i = 0; i < 3; i++) {
        const [a, b, c, d] = [lo[i], lo[i + 1], hi[i + 1], hi[i]];
        f.q(a, b, c, d, tone(v, k * 1.3), tone(v, k * 0.9));
        f.q(d, c, up(c, 0.07), up(d, 0.07), tone(v, k * 1.5));
        f.q(up(d, 0.07), up(c, 0.07), up(b, 0.16), up(a, 0.16), tone(v, k * 0.5));
      }
      f.q(up(lo[1], 0.16), up(lo[2], 0.16), up(lo[3], 0.16), up(lo[0], 0.16), tone(v, k * 0.5));
    },
    // the little pavilion that stands at both ends of a side, on every tier
    kiosk = (f, u, v, w, s, k) => {
      const e = f.at(u, v, w),
        [b, d, H] = [0.5 * s, 0.95 * s, 1.9 * s],
        V = (y) => v + y;
      e.q(
        [-b * 0.55, -0.35 * s, 0],
        [b * 0.55, -0.35 * s, 0],
        [b, 0, d],
        [-b, 0, d],
        BROWN2(V(0), k * 1.4),
        SAND(V(0), k),
      );
      for (const x of [-1, 1])
        e.tri([x * b * 0.55, -0.35 * s, 0], x > 0 ? [b, 0, 0] : [-b, 0, d], x > 0 ? [b, 0, d] : [-b, 0, 0], BROWN2(V(0), k)); // prettier-ignore
      const E = (fr, hw, at, kk) => {
        const q = { u: 0, s: 0.3 * s, sp: 1.2 * s, hw: hw * 0.7, k: 'r' },
          at2 = fr.at(0, 0, 0);
        at2.f(-hw, hw, 0, q.s, at, SAND(V(0), kk), SAND(V(q.s), kk));
        for (const x of [-1, 1])
          at2.f(
            Math.min(x * hw, x * q.hw),
            Math.max(x * hw, x * q.hw),
            q.s,
            q.sp,
            at,
            SAND(V(q.s), kk),
            SAND(V(q.sp), kk),
          );
        at2.poly([[-hw, q.sp], ...arc(q, 0, 3), [hw, q.sp], [hw, H], [-hw, H]], at, SAND(V(q.sp), kk * 1.1));
        screen(at2, q, at - 0.08, V(q.sp), kk * 1.05);
      };
      E(e, b, d, k);
      E(e.at(0, 0, d / 2, PI / 2), d / 2, b, k * 0.75);
      E(e.at(0, 0, d / 2, -PI / 2), d / 2, b, k * 0.75);
      eave(f, u - b, u + b, w, w + d, v + H, 0.24 * s, 0.14 * s, BROWN2, k);
      ribbed(f, u, w + d * 0.55, bulb(v + H + 0.1 * s, 0.5 * s, 0.7 * s), 12, SAND, k * 1.25, true);
      finial(f, u, w + d * 0.55, v + H + 0.78 * s, 0.42 * s);
    };

  // ---- the storey over the street, behind the wall
  const A = 7.6,
    M = 3.55,
    L0 = 4.6;
  girdle(A, M, [[0, 2.9], [0, 4.1, MARBLE], [0.55, 4.34, MARBLE], [0.55, L0, MARBLE], [0, L0 + 0.02, MARBLE]], FRONT); // prettier-ignore
  for (const { k, f, s } of FRONT) {
    const [d, h] = side(k, A, M);
    if (k) f.f(-h, h, L0, 8, d, MARBLE(L0, s), MARBLE(8, s));
    else
      for (const x of [-1, 1])
        f.f(Math.min(x * h, x * 1.5), Math.max(x * h, x * 1.5), L0, 8, d, MARBLE(L0, s), MARBLE(8, s));
    // carved panels, a little lighter than the wall, with a flower in the lower ones
    for (const [a, b] of k
      ? [[-h + 0.35, h - 0.35]]
      : [
          [-h + 0.35, -2.3],
          [2.3, h - 0.35],
        ]) {
      // prettier-ignore
      f.bx(a - 0.1, b + 0.1, 5.62, 5.7, d, d + 0.06, MARBLE(4.8, s * 1.05), 'kb');
      const n = Math.max(1, Math.round((b - a) / 0.95)),
        e = near(f, ctx);
      for (let i = 0; i < n; i++) {
        const [u0, u1] = [lerp(a, b, i / n) + 0.05, lerp(a, b, (i + 1) / n) - 0.05];
        for (const [v0, v1] of k
          ? [
              [4.8, 5.52],
              [5.82, 7.5],
            ]
          : [[4.8, 5.52]]) {
          // prettier-ignore
          e.f(u0, u1, v0, v0 + 0.04, d + 0.02, MARBLE(v0, s * 0.72));
          e.f(u0, u1, v1 - 0.04, v1, d + 0.02, MARBLE(v0, s * 0.72));
          e.f(u0, u0 + 0.04, v0 + 0.04, v1 - 0.04, d + 0.02, MARBLE(v0, s * 0.72));
          e.f(u1 - 0.04, u1, v0 + 0.04, v1 - 0.04, d + 0.02, MARBLE(v0, s * 0.72));
        }
        flower(e, (u0 + u1) / 2, 5.16, 0.24, MARBLE(4.8, s * 0.76), MARBLE(4.8, s), d + 0.03, 10);
      }
    }
    // slender pilasters at the corners
    for (const x of [-1, 1])
      f.bx(x * (h - 0.16) - 0.14, x * (h - 0.16) + 0.14, L0, 7.6, d, d + 0.1, MARBLE(5.4, s * 1.06), 'kbt');
    // the lower edge of the ledge is cut into scallops
    const [e, j] = side(k, A + 0.56, M + 0.56 * T8),
      n = Math.round(j / 0.22);
    for (let i = 0; i < n; i++) near(f, ctx).poly(arc({ u: lerp(-j, j, (i + 0.5) / n), sp: 0, hw: (j / n) * 0.9, k: 'r' }, 0, 4).map(([x, y]) => [x, 4.36 - y]).reverse(), e + 0.01, MARBLE(4.7, s)); // prettier-ignore
  }
  girdle(A, M, [[0, 7.55], [0.1, 7.62, MARBLE], [0.1, 8.0, MARBLE], [0.5, 8.22, MARBLE], [0.62, 8.34, MARBLE], [0.62, 8.44, MARBLE], [0.1, 8.56, MARBLE], [-0.7, 8.6, MARBLE]], FRONT); // prettier-ignore
  for (const { k, f, s } of FRONT) {
    const [d, h] = side(k, A, M),
      n = Math.round(h / 0.24);
    for (let i = 0; i < n; i++) {
      const u = lerp(-h, h, (i + 0.5) / n);
      if (i % 2 || (k % 2 && Math.abs(u) > h - 0.3)) continue;
      f.bx(u - 0.07, u + 0.07, 7.72, 8.0, d + 0.1, d + 0.24, MARBLE(7, s * 1.35), 'kt');
      f.bx(u - 0.07, u + 0.07, 8.0, 8.28, d + 0.1, d + 0.46, MARBLE(7, s * 1.35), 'kt');
    }
  }
  // the portal in the middle of the front, with the name over a round arch
  {
    const { f } = SIDES[0],
      W = A + 0.45,
      q = { u: 0, s: L0 + 0.35, sp: 6.75, hw: 1.2, k: 'r' },
      X = 2.05;
    f.bx(-X, X, L0, L0 + 0.35, A, W + 0.1, MARBLE(L0, 1.1), 'kb');
    for (const s of [-1, 1]) {
      // pilasters in three steps, with rings
      for (const [u, r, w] of [
        [1.84, 0.2, W],
        [1.53, 0.13, W - 0.08],
      ]) {
        // prettier-ignore
        f.bx(s * u - r, s * u + r, L0 + 0.35, 7.3, A, w, SAND(5.4, 1), 'kb', SAND(7.3, 1));
        for (const v of [L0 + 0.55, 5.5, 6.5, 7.15])
          f.bx(s * u - r - 0.04, s * u + r + 0.04, v, v + 0.1, A, w + 0.05, GILT(v, 0.55), 'k');
      }
    }
    cusp(f, -1.5, 1.5, 6.62, 0.95, 8.2, SAND(6, 1), GILT(5.6, 0.95), { w: W - 0.14, d: 0.42, n: 8 });
    f.band({ u: 0, sp: 6.62, hw: 1.42, k: 's' }, 0.13, W - 0.14, W - 0.06, SAND(5, 1.15), undefined, 10);
    for (const s of [-1, 1]) flower(f, s * 1.35, 7.95, 0.16, GILT(7.4, 0.8), BROWN2(7.4, 1), W - 0.1, 8);
    for (const s of [-1, 1])
      f.f(Math.min(s * 1.24, s * 1.5), Math.max(s * 1.24, s * 1.5), q.s, 6.62, W - 0.3, SAND(5.4, 0.7));
    // behind the glass: a pale blue light. The gods who sit there are not modelled
    f.f(-1.5, 1.5, q.s, 7.75, W - 0.56, lit(0.3, 0.55, 0.7), lit(0.1, 0.24, 0.38));
    f.fan({ u: 0, s: q.s, sp: 5.75, hw: 0.95, k: 'r' }, W - 0.54, lit(0.62, 0.86, 0.95), 12, lit(0.26, 0.48, 0.64));
    // the plate with the name between two rosettes
    f.bx(-X - 0.1, X + 0.1, 8.2, 8.34, A, W + 0.16, SAND(7, 1.2), 'k');
    f.bx(-X, X, 8.34, 9.14, A, W, SAND(8.7, 1.02), 'kb');
    f.f(-X + 0.16, X - 0.16, 8.46, 9.02, W + 0.012, lit(0.15, 0.06, 0.02));
    f.bx(-X - 0.14, X + 0.14, 9.14, 9.3, A, W + 0.2, SAND(8.7, 1.2), 'k');
    f.bx(-X + 0.06, X - 0.06, 8.4, 8.45, W, W + 0.03, GILT(8.7, 0.9), 'kb');
    f.bx(-X + 0.06, X - 0.06, 9.03, 9.08, W, W + 0.03, GILT(8.7, 0.9), 'kb');
    f.txt('dagN', 0, 8.62, W + 0.04, 0.42, lit(2.3, 1.55, 0.6), { fit: 3.3 });
    for (const s of [-1, 1]) flower(f, s * 1.78, 8.74, 0.13, GILT(8.7, 1), lit(0.3, 0.1, 0.03), W + 0.03, 8);
    ribbed(f, 0, W - 0.72, bulb(9.3, 0.95, 1.05), 20, SAND, 1.35, true);
    finial(f, 0, W - 0.72, 10.33, 0.55);
    for (const s of [-1, 1]) {
      ribbed(f, s * 1.66, W - 0.3, bulb(9.3, 0.3, 0.45), 10, SAND, 1.25, true);
      finial(f, s * 1.66, W - 0.3, 9.72, 0.3);
    }
    // white niches left and right of it
    for (const s of [-1, 1]) {
      const n = { u: s * 2.8, s: 5.6, sp: 6.7, hw: 0.36, k: 'r' };
      f.pane(n, A + 0.02, lit(0.5, 0.28, 0.1), lit(0.26, 0.13, 0.05), 5);
      f.band(n, 0.13, A, A + 0.14, MARBLE(6, 1.15), undefined, 5, 1.1);
      f.bx(n.u - 0.5, n.u + 0.5, 5.44, 5.6, A, A + 0.24, MARBLE(5.4, 1.1), 'k');
      flower(f, n.u, 5.1, 0.2, MARBLE(5, 1.2), SAND(5, 0.7), A + 0.05, 8);
      flower(f, n.u, 7.42, 0.16, SAND(7, 1.2), MARBLE(7, 1), A + 0.05, 8);
    }
  }
  // two bays to a side, each coming to a corner: a stepped foot, a balcony, two arches with a bent eave, a dome
  const bay = (f, U, d, s, k) => {
    const plan = (x) => [[-0.7, 0], [-0.7, 0.2], [0, 0.8], [0.7, 0.2], [0.7, 0]].map(([u, w]) => [U + u * x, d + w * x]), // prettier-ignore
      belt = (x, v0, y, v1, t, t2 = t) => {
        const [a, b] = [plan(x), plan(y)];
        for (let i = 0; i < 4; i++) {
          const c = [0.7, 1, 0.84, 0.7][i];
          f.q([a[i][0], v0, a[i][1]], [a[i + 1][0], v0, a[i + 1][1]], [b[i + 1][0], v1, b[i + 1][1]], [b[i][0], v1, b[i][1]], t(v0, s * c), t2(v1, s * c)); // prettier-ignore
        }
      };
    for (let i = 0; i < 5; i++) {
      const [x, y] = [0.16 + i * 0.17, 0.3 + i * 0.17];
      belt(x, 4.86 + i * 0.17, y, 4.95 + i * 0.17, BROWN2, SAND);
      belt(y, 4.95 + i * 0.17, y, 5.03 + i * 0.17, SAND);
    }
    belt(1.06, 5.71, 1.06, 5.79, SAND);
    belt(1, 5.79, 1, 6.2, SAND);
    belt(1.06, 6.2, 1.06, 6.27, SAND);
    belt(
      0.8,
      6.27,
      0.8,
      7.5,
      (v) => HOLE(v, 1),
      (v) => BROWN2(v, 0.9),
    );
    for (const x of [-1, 1]) {
      const e = f.at(U + x * 0.35, 0, d + 0.5, -x * Math.atan2(0.6, 0.7)),
        c = x < 0 ? s : s * 0.84,
        L = 0.46,
        q = { u: 0, s: 6.27, sp: 6.86, hw: 0.36, k: 'r' };
      for (const y of [-1, 1]) e.bx(y * L - 0.055, y * L + 0.055, 6.27, 6.9, -0.1, 0.02, SAND(5.6, c), 'kbt');
      e.poly([[-L, 6.86], ...arc(q, 0, 6), [L, 6.86], [L, 7.55], [-L, 7.55]], 0, SAND(6.2, c * 0.95));
      e.band(q, 0.06, 0, 0.03, SAND(5.4, c), undefined, 6);
      e.band({ u: 0, sp: 6.98, hw: 0.45, k: 'r' }, 0.05, 0, 0.3, SAND(5.2, c * 1.05), BROWN2(6, c), 7);
      holes(e, 0.022, 5.8, 6.2, () => 0.44, 5.5, c, 0.16, 0.13);
    }
    belt(1, 7.55, 1.1, 7.65, SAND);
    belt(1.1, 7.65, 0.75, 7.78, SAND);
    ribbed(f, U, d + 0.2, bulb(7.76, 0.66, 0.78), 16, SAND, s * 1.25, true);
    finial(f, U, d + 0.2, 8.5, 0.5);
  };
  for (const k of [1, 2, 6, 7]) {
    const { f, s } = SIDES[k],
      [d, h] = side(k, A, M);
    for (const x of [-1, 1]) bay(f, x * h * 0.5, d, s, k);
  }

  // ---- three tiers, each with three screens to a side and a pavilion at both ends of every straight side
  const tier = (a, m, v0, v1, ku, ks, inner, low, wide) => {
    girdle(a, m, [[0.16, v0], [0.16, v0 + 0.12, SAND], [0.05, v0 + 0.22, SAND], [0, v0 + 0.3, SAND]]); // prettier-ignore
    for (const { k, f, s } of SIDES) {
      const [d, h] = side(k, a, m),
        hw = h * wide,
        qs = [-1, 0, 1].map((i) => ({ u: i * h * 0.62, s: v0 + 0.4, sp: v0 + low, hw: i ? hw * 0.86 : hw, k: 'r' })),
        top = crown(qs[1]);
      arcade(f, h, d, v0 + 0.3, v1 - 0.4, qs, s * 0.8, k < 3 || k > 5);
      // round shafts between them, and a lattice carved above
      for (const u of [-0.97, -0.33, 0.33, 0.97]) {
        f.bx(
          u * h - 0.09,
          u * h + 0.09,
          v0 + 0.3,
          v1 - 0.4,
          d,
          d + 0.1,
          SAND(v0 + 0.3, s),
          'kb',
          SAND(v1 - 0.4, s * 1.15),
        );
        for (const v of [v0 + 0.42, v0 + low, v1 - 0.6])
          near(f, ctx).bx(u * h - 0.12, u * h + 0.12, v, v + 0.08, d, d + 0.14, SAND(v0 + 0.3, s), 'k');
      }
      if (k < 3 || k > 5) {
        for (const q of qs)
          holes(f.at(q.u, 0, 0), d + 0.012, top + 0.08, v1 - 0.42, () => h * 0.22, v0 + 1, s * 1.5, 0.25, 0.19);
        for (let i = 0, n = Math.round(h / 0.3); i < n; i++) {
          const u = lerp(-h, h, (i + 0.5) / n);
          near(f, ctx).bx(u - 0.05, u + 0.05, v1 - 0.42, v1 - 0.18, d, d + 0.34, SAND(v0 + 0.5, s), 'kt');
        }
      }
      if (k % 2 === 0) for (const x of [-1, 1]) kiosk(f, x * ku, v0 + 0.35, d, ks, s);
    }
    girdle(a, m, [[0, v1 - 0.42], [0.06, v1 - 0.3, SAND], [0.46, v1 - 0.16, BROWN2], [0.54, v1 - 0.06, SAND], [0.08, v1 + 0.03, BROWN2], [inner - a, v1 + 0.04, BROWN2]]); // prettier-ignore
  };
  tier(6.9, 3.0, 8.6, 11.4, 2.95, 1.05, 5.5, 1.0, 0.25);
  tier(5.5, 2.3, 11.4, 14.3, 2.2, 0.95, 4.1, 1.35, 0.22);
  tier(4.1, 1.75, 14.3, 17.0, 1.5, 0.78, 2.3, 1.4, 0.21);

  // ---- the crown: it opens upwards like a flower, ribs of sandstone with white screens between them
  const cup = [[2.6, 17.0], [2.68, 17.7], [2.95, 18.5], [3.45, 19.55]], // prettier-ignore
    ring = (rows) => girdle(0, 0, rows),
    wide = (v) => {
      const n = Math.max(
        1,
        cup.findIndex((c) => c[1] >= v),
      );
      return lerp(cup[n - 1][0], cup[n][0], (v - cup[n - 1][1]) / (cup[n][1] - cup[n - 1][1]));
    };
  ring([cup[0], ...cup.slice(1).map(([a, v]) => [a, v, MARBLE])]);
  for (const { k, f, s } of SIDES) {
    for (const x of [-1, -0.36, 0.36])
      for (let i = 0; i < 3; i++) {
        const [[a, v], [b, y]] = [cup[i], cup[i + 1]],
          p = (e, z, w, o) => [x * e * T8 + z, w, e + o],
          [m, n] = [0.07 + i * 0.03, 0.1 + i * 0.03];
        f.q(
          p(a, -m, v, 0.07),
          p(a, m, v, 0.07),
          p(b, n, y, 0.07),
          p(b, -n, y, 0.07),
          SAND(v, s * 1.05),
          SAND(y, s * 1.2),
        );
        f.q(p(a, m, v, 0.07), p(a, m, v, 0), p(b, n, y, 0), p(b, n, y, 0.07), BROWN2(v, s));
        f.q(p(a, -m, v, 0), p(a, -m, v, 0.07), p(b, -n, y, 0.07), p(b, -n, y, 0), BROWN2(v, s));
      }
    // the pattern of the screens
    if (k < 3 || k > 5)
      for (let j = 0; j < 15; j++) {
        const v = 17.45 + j * 0.135,
          h = wide(v) * T8,
          n = 2 + (j % 2);
        for (const c of [-0.68, 0, 0.68])
          for (let i = 0; i < n; i++) {
            const u = c * h + (i - (n - 1) / 2) * h * 0.17,
              at = (y) => wide(y) + 0.02;
            near(f, ctx).q([u - 0.065, v, at(v)], [u, v - 0.075, at(v - 0.075)], [u + 0.065, v, at(v)], [u, v + 0.075, at(v + 0.075)], HOLE(v, s)); // prettier-ignore
          }
      }
    ribbed(f, 0, 2.95, bulb(17.02, 0.55, 0.6), 12, SAND, s * 1.2, true);
  }
  // balustrades of white marble, one above the other, with drums and little domes behind them
  const fence = (a, v, h) => {
      for (const { k, f, s } of SIDES) {
        const x = a * T8,
          n = Math.max(3, Math.round(x / 0.42));
        f.f(-x, x, v, v + h, a, MARBLE(v, s), MARBLE(v, s * 0.95));
        f.bx(-x - 0.03, x + 0.03, v + h, v + h + 0.09, a - 0.08, a + 0.06, MARBLE(v, s * 1.1), 'k');
        for (let i = 0; i < n; i++)
          f.bx(
            lerp(-x, x, i / n) - 0.06,
            lerp(-x, x, i / n) + 0.06,
            v,
            v + h,
            a - 0.04,
            a + 0.05,
            MARBLE(v, s * 1.1),
            'kbt',
          );
        if (k < 3 || k > 5) holes(f, a + 0.012, v + 0.1, v + h - 0.02, () => x, v, s, 0.24, 0.18);
      }
    },
    // brackets under an eave
    teeth = (a, v, t) => {
      for (const { k, f, s } of SIDES)
        if (k < 3 || k > 5)
          for (let i = 0, n = Math.round((a * T8) / 0.2); i < n; i++) {
            const u = lerp(-a * T8, a * T8, (i + 0.5) / n);
            near(f, ctx).bx(u - 0.045, u + 0.045, v, v + 0.16, a, a + 0.24, t(v, s * 1.25), 'kt');
          }
    };
  ring([cup[3], [3.5, 19.72, SAND], [3.5, 19.9, SAND], [3.84, 20.0, BROWN2], [3.86, 20.1, MARBLE], [3.6, 20.14, BROWN2], [2.8, 20.15, BROWN2]]); // prettier-ignore
  teeth(3.5, 19.8, MARBLE);
  fence(3.66, 20.12, 1.0);
  ring([[3.0, 20.1], [2.9, 21.5, SAND], [2.96, 21.56, SAND], [2.96, 21.7, SAND], [2.76, 21.8, SAND], [2.68, 22.7, SAND], [2.9, 22.95, SAND], [2.96, 23.1, BROWN2], [2.96, 23.2, MARBLE], [2, 23.24, BROWN2]]); // prettier-ignore
  fence(2.82, 23.2, 0.85);
  ring([[2.16, 23.2], [2.1, 25.6, SAND], [2.16, 25.66, SAND], [2.16, 25.8, SAND], [2.42, 25.98, BROWN2], [2.46, 26.1, SAND], [1.4, 26.2, BROWN2]]); // prettier-ignore
  teeth(2.16, 25.72, SAND);
  fence(2.26, 26.12, 0.78);
  ring([[1.5, 26.1], [1.5, 28.2, SAND], [1.66, 28.34, SAND], [1.66, 28.5, SAND], [1.45, 28.56, BROWN2]]); // prettier-ignore
  for (const { k, f, s } of SIDES) {
    // panels of white lattice in the drums, and the little domes on the balustrades
    for (const [a, v0, v1, h] of [
      [2.14, 24.3, 25.4, 0.55],
      [1.5, 27.2, 28.05, 0.4],
    ]) {
      // prettier-ignore
      f.f(-h, h, v0, v1, a + 0.02, MARBLE(v0 - 0.3, s), MARBLE(v1, s));
      if (k < 3 || k > 5) holes(f, a + 0.032, v0 + 0.04, v1, () => h, v0, s, 0.18, 0.13);
      for (const x of [-1, 1])
        f.bx(
          x * (h + 0.09) - 0.07,
          x * (h + 0.09) + 0.07,
          v0 - 0.1,
          v1 + 0.1,
          a - 0.02,
          a + 0.08,
          SAND(v0 - 0.3, s * 1.1),
          'kb',
        );
    }
    const e = near(f, ctx);
    if (k < 3 || k > 5)
      for (let i = 0; i < 5; i++)
        flower(e, (i - 2) * 0.42, 22.25, 0.17, SAND(21.9, s * 1.35), BROWN2(21.9, s), 2.78, 8);
    for (const [w, v, r] of [
      [3.28, 20.95, 0.4],
      [2.5, 23.9, 0.33],
      [1.92, 26.7, 0.27],
    ]) {
      // prettier-ignore
      ribbed(f, 0, w, [[r * 0.7, v - 0.7], [r * 0.75, v], ...bulb(v, r, r * 1.5)], 10, SAND, s * 1.2, true); // prettier-ignore
      if (k < 3 || k > 5) finial(f, 0, w, v + r * 1.45, r * 0.7);
    }
  }
  ribbed(C, 0, 0, [[1.45, 28.5], [1.52, 28.8], [1.4, 29.3], [1.14, 29.8], [0.82, 30.3], [0.56, 30.7], [0.36, 30.85]], 24, SAND, 1.1); // prettier-ignore
  for (const [r, v] of [[1.5, 28.75], [1.3, 29.52], [0.92, 30.18]]) C.lathe(0, 0, [[r, v], [r + 0.09, v + 0.04], [r + 0.09, v + 0.12], [r - 0.08, v + 0.16]], 16, SAND(28.9, 1.3)); // prettier-ignore
  ribbed(C, 0, 0, [[0.34, 30.85], [0.62, 31.05], [0.66, 31.2], [0.4, 31.42], [0.3, 31.45]], 14, SAND, 1.3); // prettier-ignore
  ribbed(C, 0, 0, [[0.28, 31.45], [0.42, 31.62], [0.4, 31.82], [0.2, 31.96]], 10, MARBLE, 1.1); // prettier-ignore
  kalash(C, 0, 0, 31.92, 0.95, lit(1.5, 0.9, 0.26));
  // the spiral stair behind it, which leads up to the lamp and the flag
  {
    const IRON = [0.13, 0.07, 0.045],
      [X, Z] = [0, -4.95],
      turn = (i) => (i / 14) * 2 * PI,
      foot = 17,
      n = 92,
      up = 0.16,
      rim = (i, o) => [X + Math.cos(turn(i)) * 0.95, foot + i * up + o, Z + Math.sin(turn(i)) * 0.95];
    C.tube([[X, foot, Z, 0.09], [X, foot + n * up + 1, Z, 0.09]], 6, IRON); // prettier-ignore
    for (let i = 0; i < n; i++) {
      const [a, b] = [rim(i, 0), rim(i + 1, -up)];
      C.tri([X, a[1], Z], b, a, IRON);
      if (i % 3 === 0) C.tube([[...rim(i, 0), 0.018], [...rim(i, 1), 0.018]], 3, IRON); // prettier-ignore
    }
    C.tube(
      range(n / 2 + 1, (i) => [...rim(i * 2, 1), 0.03]),
      3,
      IRON,
    );
    for (const [v, w] of [
      [20.1, -3.7],
      [23.2, -2.9],
      [26.1, -2.3],
      [foot + n * up, -1.2],
    ]) {
      // prettier-ignore
      C.bx(-0.55, 0.55, v - 0.07, v, Z + 0.1, w, IRON, '');
      for (const u of [-0.55, 0.55]) C.tube([[u, v + 0.95, Z + 0.1, 0.025], [u, v + 0.95, w, 0.025]], 3, IRON); // prettier-ignore
    }
    C.tube([[0.5, 29, -1.6, 0.05], [0.5, 33.4, -1.6, 0.04], [0.5, 34.0, -1.1, 0.04]], 5, IRON); // prettier-ignore
    C.ball(0.5, 33.9, -0.95, 0.15, lit(9, 3.6, 0.7), 8);
    C.flag(-0.35, -1.7, 29, 8.4, 1.25);
  }

  // ---- the houses behind the wall, as far as the map shows them: plain, because no photograph shows them
  {
    const roof = 4.42,
      body = stone(F, ctx, 'painted'),
      t = [0.5, 0.42, 0.32],
      plan = [[10.35, -0.3], [10.35, -15.5], [-1.6, -15.5], [-1.6, -20.9], [-10.35, -20.9], [-10.35, -0.3]]; // prettier-ignore
    plan.forEach(([u, w], i) => {
      const [x, y] = plan[(i + 1) % plan.length];
      if (i === 5) return;
      body.q([u, gr(u, w) - 0.2, w], [x, gr(x, y) - 0.2, y], [x, roof + 0.5, y], [u, roof + 0.5, w], t);
      const L = Math.hypot(x - u, y - w),
        [a, b] = [((y - w) / L) * 0.2, ((u - x) / L) * 0.2]; // towards the inside of the roof
      F.q(
        [x + a, roof, y + b],
        [u + a, roof, w + b],
        [u + a, roof + 0.5, w + b],
        [x + a, roof + 0.5, y + b],
        [0.2, 0.17, 0.14],
      );
      F.q(
        [u, roof + 0.5, w],
        [x, roof + 0.5, y],
        [x + a, roof + 0.5, y + b],
        [u + a, roof + 0.5, w + b],
        [0.3, 0.26, 0.2],
      );
      wallOf(F, ctx, u, w, x, y);
    });
    F.q(
      [-10.35, roof, -15.5],
      [10.35, roof, -15.5],
      [10.35, roof, -0.3],
      [-10.35, roof, -0.3],
      [0.1, 0.085, 0.07],
      [0.1, 0.085, 0.07],
    );
    F.q(
      [-10.35, roof, -20.9],
      [-1.6, roof, -20.9],
      [-1.6, roof, -15.5],
      [-10.35, roof, -15.5],
      [0.1, 0.085, 0.07],
      [0.1, 0.085, 0.07],
    );
    // the white storey goes on behind, and the back of the octagon ends in it
    for (const [u0, u1, w0] of [
      [-1.8, 7.6, -15.45],
      [-7.6, -1.8, -20.5],
    ]) {
      // prettier-ignore
      const e = (v, k) => MARBLE(v, k * 0.62);
      F.bx(u0, u1, roof, 8.03, w0, -12.25, e(5.2, 1), 'tb');
      F.bx(u0 - 0.45, u1 + 0.45, 8.03, 8.58, w0 - 0.45, -12.3, e(7.4, 1.2), '');
    }
  }

  // ---- the wall on the street. Below: panels of carved sandstone (as in 2016 to 2021), above: the pale band with the water pots (as in 2025)
  const E = 10.35,
    D = 1.95, // half the way in
    DOWN = (v) => 0.55 + 0.75 * Math.min(1, Math.max(0, (v - 0.4) / 2.6)) ** 1.6, // lamps under the band shine down the wall
    OCHRE = (v, k = 1) => lit(0.5 * DOWN(v) * k, 0.285 * DOWN(v) * k, 0.1 * DOWN(v) * k),
    PALE = (v, k = 1) => { const b = (0.62 + 0.2 * (v - 3.1)) * k; return lit(0.66 * b, 0.47 * b, 0.31 * b); }, // prettier-ignore
    MAROON = lit(0.2, 0.018, 0.03),
    // something flat that stands out of a wall: its upper edges are light, its lower ones dark
    raised = (f, pts, w, d, t, k = 1) => {
      f.poly(pts, w + d, t(k));
      pts.forEach(([a, b], i) => {
        const [x, y] = pts[(i + 1) % pts.length],
          up = (a - x) / (Math.hypot(x - a, y - b) || 1);
        f.q([a, b, w], [x, y, w], [x, y, w + d], [a, b, w + d], t(k * (0.95 + 0.45 * up)));
      });
    },
    turned = (pts, x, y, s, sx = 1, a = 0) => {
      const r = pts.map(([p, q]) => [x + sx * s * (p * Math.cos(a) - q * Math.sin(a)), y + s * (p * Math.sin(a) + q * Math.cos(a))]);
      return sx < 0 ? r.reverse() : r;
    },
    LEAF = [[0, 0], [0.09, 0.08], [0.15, 0.2], [0.17, 0.34], [0.14, 0.52], [0.08, 0.69], [0, 0.86], [-0.08, 0.69], [-0.14, 0.52], [-0.17, 0.34], [-0.15, 0.2], [-0.09, 0.08]], // prettier-ignore
    ELEPHANT = [[0, 0], [0.17, 0], [0.19, 0.25], [0.42, 0.25], [0.43, 0], [0.6, 0], [0.63, 0.3], [0.72, 0.36], [0.86, 0.3], [0.99, 0.42], [1.01, 0.66], [0.95, 0.84], [0.87, 0.78], [0.91, 0.66], [0.89, 0.5], [0.83, 0.48], [0.8, 0.62], [0.7, 0.77], [0.55, 0.77], [0.42, 0.7], [0.2, 0.73], [0.04, 0.6], [-0.03, 0.34]]; // prettier-ignore
  for (const s of [-1, 1]) plinth(F, ctx, 'granite', Math.min(s * (D + 0.7), s * E), Math.max(s * (D + 0.7), s * E), gr(s * 6, 0.1) - 0.2, 0.5, -0.3, 0.1, [0.42, 0.36, 0.3], 0.06); // prettier-ignore
  const panel = (F, u, w) => {
    const n = near(F, ctx),
      t = (k) => OCHRE(1.5, k);
    F.f(u - w, u + w, 0.5, 3.0, -0.12, OCHRE(0.5, 0.72), OCHRE(3.0, 0.72));
    cusp(F, u - w, u + w, 2.05, 0.62, 3.0, OCHRE(2.6), OCHRE(3, 1.15), { w: 0, d: 0.12, n: 7 });
    F.f(u - w, u - w + 0.1, 0.5, 2.05, 0, OCHRE(0.5), OCHRE(2.05));
    F.f(u + w - 0.1, u + w, 0.5, 2.05, 0, OCHRE(0.5), OCHRE(2.05));
    for (const s of [-1, 1]) F.q([u + s * (w - 0.1), 0.5, s > 0 ? -0.12 : 0], [u + s * (w - 0.1), 0.5, s > 0 ? 0 : -0.12], [u + s * (w - 0.1), 2.05, s > 0 ? 0 : -0.12], [u + s * (w - 0.1), 2.05, s > 0 ? -0.12 : 0], OCHRE(0.5, 0.5), OCHRE(2, 0.5)); // prettier-ignore
    // a lotus in a pot between two elephants
    for (const s of [-1, 1]) {
      raised(n, turned(ELEPHANT, u - s * 0.66, 0.62, 0.62, s), -0.12, 0.07, t, 1.0);
      for (const [a, y, r] of [[0.95, 1.38, 0.5], [0.5, 1.5, 0.58], [1.35, 1.3, 0.42]]) raised(n, turned(LEAF, u, y, r, 1, s * a), -0.12, 0.05, t, 1.1); // prettier-ignore
    }
    raised(n, arc({ u, s: 0, sp: 0.9, hw: 0.15, k: 'r' }, 0, 7).concat([[u - 0.1, 0.66], [u + 0.1, 0.66]]), -0.12, 0.08, t, 1.1); // prettier-ignore
    n.bx(u - 0.03, u + 0.03, 1.02, 1.6, -0.12, -0.07, t(1.1), 'kb');
    raised(n, turned(LEAF, u, 1.52, 0.66), -0.12, 0.08, t, 1.25);
  };
  F.f(-E, E, 2.98, 3.12, 0.01, OCHRE(3, 0.6));
  const strip = (F, u0, u1) => {
    F.bx(u0, u1, 0.5, 3.0, -0.12, 0.05, OCHRE(0.5), 'kb', OCHRE(3));
    const n = Math.round(2.4 / 0.2);
    for (let i = 0; i < n; i++)
      flower(near(F, ctx), (u0 + u1) / 2, 0.62 + i * 0.205, 0.085, OCHRE(0.7 + i * 0.2, 1.3), OCHRE(0.5, 0.5), 0.06);
  };
  const P0 = D + 0.72,
    step = (E - P0 - 0.05) / 4;
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const u = s * (P0 + (i + 0.5) * step);
      strip(F, s > 0 ? u - step / 2 : u + step / 2 - 0.3, s > 0 ? u - step / 2 + 0.3 : u + step / 2);
      if (s < 0 && i === 2) {
        // the window in the wall, left of the way in
        const [a, b] = [u - step / 2, u + step / 2 - 0.3];
        F.f(a, b, 0.5, 1.15, 0, OCHRE(0.5), OCHRE(1.15));
        F.f(a, b, 2.25, 3.0, 0, OCHRE(2.25), OCHRE(3));
        F.bx(a, b, 1.1, 1.18, -0.3, 0.14, OCHRE(1.5, 1.1), 'k');
        F.f(a, b, 1.15, 2.25, -0.3, lit(0.5, 0.33, 0.15), lit(0.9, 0.62, 0.3));
        for (let j = 1; j < 8; j++)
          near(F, ctx).bx(lerp(a, b, j / 8) - 0.012, lerp(a, b, j / 8) + 0.012, 1.18, 2.25, -0.06, -0.03, STEEL, 'kbt');
      } else panel(F, s > 0 ? u + 0.15 : u - 0.15, (step - 0.3) / 2);
    }
  for (const s of [-1, 1])
    F.bx(
      Math.min(s * (E - 0.06), s * (E + 0.02)),
      Math.max(s * (E - 0.06), s * (E + 0.02)),
      0.5,
      3.1,
      -0.3,
      0.06,
      OCHRE(0.5),
      'kb',
      OCHRE(3),
    );

  // the way in: pilasters in two steps, a flat arch of scallops, and behind it the hall with the light of the shrine
  for (const s of [-1, 1])
    for (const [u, r, w] of [
      [D + 0.46, 0.25, 0.16],
      [D + 0.13, 0.14, 0.08],
    ]) {
      // prettier-ignore
      F.bx(s * u - r, s * u + r, gr(s * u, 0.1) - 0.1, 3.05, -0.3, w, OCHRE(0.5, 1.05), 'kb', OCHRE(3, 1.05));
      for (const v of [0.34, 0.52, 2.35, 2.72])
        F.bx(s * u - r - 0.04, s * u + r + 0.04, v, v + 0.09, -0.3, w + 0.05, OCHRE(v, 1.35), 'k');
      for (let i = 0; i < 8; i++)
        flower(near(F, ctx), s * u, 0.82 + i * 0.2, r * 0.42, OCHRE(1 + i * 0.2, 1.35), OCHRE(0.5, 0.5), w + 0.02);
    }
  cusp(F, -D, D, 2.42, 0.42, 3.05, OCHRE(2.9), OCHRE(3, 1.5), { w: 0.03, d: 0.33, n: 9 });
  {
    const [B, H0, H1, w1] = [2.9, 0.3, 3.3, -5.2],
      warm = (v, k = 1) => lit(0.62 * k * (0.6 + v * 0.16), 0.4 * k * (0.6 + v * 0.16), 0.17 * k * (0.6 + v * 0.16)),
      GOLDEN = (k) => lit(1.35 * k, 0.82 * k, 0.24 * k),
      e = F.at(0, 0, w1);
    slab(F, ctx, 'granite', -D - 0.1, D + 0.1, gr(0, 0.2) - 0.2, 0.15, -0.3, 0.42, [0.5, 0.43, 0.36]);
    F.q([-B, H0, 0], [B, H0, 0], [B, H0, w1], [-B, H0, w1], lit(0.3, 0.19, 0.08), lit(0.55, 0.36, 0.14));
    F.f(-D, D, 0.15, H0, -0.02, lit(0.3, 0.2, 0.1));
    F.q([-B, H1, w1], [B, H1, w1], [B, H1, -0.3], [-B, H1, -0.3], warm(3, 0.75), warm(3, 0.5));
    F.q([-B, H0, 0], [-B, H0, w1], [-B, H1, w1], [-B, H1, 0], warm(0.3), warm(3));
    F.q([B, H0, w1], [B, H0, 0], [B, H1, 0], [B, H1, w1], warm(0.3), warm(3));
    for (const s of [-1, 1]) F.f(Math.min(s * D, s * B), Math.max(s * D, s * B), H0, H1, -0.31, OCHRE(1, 0.4));
    for (const u of [-1.4, 1.4])
      near(F, ctx).bx(u - 0.5, u + 0.5, H1 - 0.05, H1 - 0.02, -2.6, -1.6, lit(3, 2.3, 1.3), 't');
    // the shrine: a carved wall of silver, a golden arch on square pillars, and the god on his seat
    e.f(-B, B, H0, H1, 0, lit(0.5, 0.42, 0.28), lit(0.85, 0.72, 0.48));
    const q = { u: 0, s: 1.15, sp: 2.05, hw: 0.86, k: 'r' };
    // behind him silver, beaten into flowers
    e.pane(q, 0.1, lit(0.42, 0.37, 0.29), lit(0.7, 0.62, 0.48), 10);
    for (let i = 0; i < 9; i++)
      for (let j = 0; j < 12; j++) {
        const [u, v] = [(i - 4) * 0.19 + (j % 2 ? 0.095 : 0), 1.2 + j * 0.15];
        if (Math.abs(u) > 0.78 || Math.hypot(u, Math.max(0, v - 2.05)) > 0.78) continue;
        flower(near(e, ctx), u, v, 0.07, lit(1.1, 0.98, 0.78), lit(0.35, 0.3, 0.22), 0.11, 6);
      }
    murti(e.at(0, 0.95, 0.5), ctx);
    e.band(q, 0.2, 0.02, 0.3, GOLDEN(1), undefined, 14);
    e.band({ ...q, hw: 1.08 }, 0.06, 0.02, 0.36, GOLDEN(1.5), undefined, 14);
    for (const s of [-1, 1]) {
      e.bx(s * 1.0 - 0.17, s * 1.0 + 0.17, 0.95, 2.05, 0.02, 0.34, GOLDEN(0.75), 'kb', GOLDEN(1.1));
      for (const v of [0.95, 1.14, 1.86, 1.98])
        e.bx(s * 1.0 - 0.22, s * 1.0 + 0.22, v, v + 0.08, 0.02, 0.4, GOLDEN(1.5), 'k');
      for (const u of [1.55, 2.05, 2.55])
        for (const v of [1.0, 1.6, 2.2, 2.8]) {
          const o = near(e, ctx);
          o.pane({ u: s * u, s: v - 0.14, sp: v + 0.06, hw: 0.13, k: 'r' }, 0.03, GOLDEN(0.9), GOLDEN(1.3), 4);
          o.bx(s * u - 0.18, s * u + 0.18, v - 0.2, v - 0.14, 0, 0.1, lit(1, 0.86, 0.6), 'k');
        }
    }
    e.bx(-1.3, 1.3, H0, 0.95, 0.02, 0.9, GOLDEN(0.5), 'kb', GOLDEN(1.0));
    for (let i = 0; i < 6; i++) flower(near(e, ctx), (i - 2.5) * 0.4, 0.64, 0.14, GOLDEN(1.5), GOLDEN(0.4), 0.92, 8);
    for (const u of [-0.9, 0.9]) e.lathe(u, 1.2, [[0.14, H0], [0.05, H0 + 0.08], [0.04, 1.1], [0.14, 1.2], [0.1, 1.25]], 8, GOLDEN(1)); // prettier-ignore
    for (const u of [-0.9, 0.9]) e.spark(u, 1.32, 1.2, 0.05, DIYA);
    glowAt(F, ctx, 0, 2.1, 0.9, [70, 43, 15], 13);
  }

  // the band above: pots with leaves and a coconut, in relief on pale panels; a thin red line and a golden moulding along the top
  {
    const [V0, V1, W] = [3.1, 5.2, 0.4];
    F.bx(-E, E, V0, V1, 0, W, PALE(V0), 'kbt', PALE(V1));
    F.q([-E, V0, -0.3], [E, V0, -0.3], [E, V0, W], [-E, V0, W], lit(0.16, 0.12, 0.08), lit(0.3, 0.22, 0.14));
    F.bx(-E - 0.03, E + 0.03, V0 - 0.05, V0 + 0.04, W - 0.06, W + 0.03, lit(0.14, 0.05, 0.03), '');
    F.bx(-E - 0.03, E + 0.03, V1, V1 + 0.1, -0.06, W + 0.05, lit(0.6, 0.36, 0.13), 'k');
    F.bx(-E - 0.03, E + 0.03, V1 + 0.1, V1 + 0.15, -0.06, W + 0.08, MAROON, 'k');
    for (let i = 0; i < 40; i++)
      flower(
        near(F, ctx),
        lerp(-E, E, (i + 0.5) / 40),
        V1 + 0.05,
        0.05,
        lit(0.9, 0.58, 0.24),
        lit(0.3, 0.16, 0.05),
        W + 0.06,
      );
    const pot = (u) => {
      const t = (k) => PALE(4.3, k * 1.08),
        ring = (r, n) =>
          range(n, (i) => [u + Math.cos((i / n) * 2 * PI) * r, 3.86 + Math.sin((i / n) * 2 * PI) * r * 0.96]),
        n = near(F, ctx);
      raised(F, ring(0.56, 24), W, 0.05, t, 0.9);
      raised(F, ring(0.46, 20), W + 0.05, 0.04, t, 1.08);
      F.bx(u - 0.24, u + 0.24, 4.36, 4.46, W, W + 0.09, t(1.15), 'kb');
      for (const s of [-1, 1]) for (const [a, r] of [[0.95, 0.44], [0.5, 0.5]]) raised(F, turned(LEAF, u + s * 0.08, 4.44, r, 1, -s * a), W, 0.06, t, 1); // prettier-ignore
      raised(F, turned(LEAF, u, 4.44, 0.66), W, 0.09, t, 1.15);
      for (let i = 0; i < 22; i++)
        n.ball(
          u + Math.cos((i / 22) * 2 * PI) * 0.51,
          3.86 + Math.sin((i / 22) * 2 * PI) * 0.49,
          W + 0.045,
          0.035,
          t(1.25),
          4,
          1,
          2,
        );
      if (u + step / 2 < E - 0.2)
        for (const a of [-0.6, 0, 0.6]) raised(n, turned(LEAF, u + step / 2, 3.35, 0.26, 1, a), W, 0.03, t, 1.1);
    };
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pot(s * (P0 + 0.55 + (i + 0.35) * step));
    // the name over the way in
    F.bx(-2.95, 2.95, 3.55, 4.75, W, W + 0.06, PALE(4, 1.25), 'kb', PALE(5, 1.25));
    for (const v of [3.5, 4.75]) F.bx(-3, 3, v, v + 0.06, W, W + 0.1, lit(0.62, 0.38, 0.14), 'k');
    for (const u of [-3, 2.94]) F.bx(u, u + 0.06, 3.5, 4.81, W, W + 0.1, lit(0.62, 0.38, 0.14), 'k');
    F.txt('dagN', 0, 3.98, W + 0.075, 0.62, MAROON, { fit: 5.5 });
    // small lamps under the band, floodlights on top of it
    for (let i = 0; i < 10; i++)
      F.bx(
        lerp(-9.4, 9.4, i / 9) - 0.07,
        lerp(-9.4, 9.4, i / 9) + 0.07,
        V0 - 0.1,
        V0 - 0.05,
        0.14,
        0.26,
        lit(5, 3.9, 2.4),
        't',
      );
    for (const u of [-8.2, -3.4, 3.4, 8.2]) {
      F.bx(u - 0.03, u + 0.03, V1 + 0.15, V1 + 0.42, 0.06, 0.12, BLACK, 'b');
      F.sb(u - 0.24, u + 0.24, V1 + 0.34, V1 + 0.66, -0.02, 0.12, BLACK, 0.03, '');
      F.f(u + 0.2, u - 0.2, V1 + 0.38, V1 + 0.62, -0.035, lit(5, 4.6, 3.8));
    }
    for (const u of [-6.2, 6.2]) glowAt(F, ctx, u, 2.9, 1.1, [26, 17, 8], 9);
  }

  // the rail for those who wait, close to the wall on both sides of the way in
  for (const [a, b] of [
    [-7.6, -2.5],
    [2.5, 7.6],
  ]) {
    // prettier-ignore
    const n = Math.round((b - a) / 1.27);
    for (let i = 0; i <= n; i++) {
      const u = lerp(a, b, i / n),
        y = gr(u, 0.92);
      F.lathe(u, 0.92, [[0.09, y], [0.09, y + 0.02], [0.03, y + 0.05], [0.03, y + 1.02]], 8, STEEL); // prettier-ignore
    }
    for (const v of [0.36, 0.7, 1.03]) F.tube([[a, gr(a, 0.92) + v, 0.92, 0.024], [b, gr(b, 0.92) + v, 0.92, 0.024]], 6, STEEL); // prettier-ignore
    wallOf(F, ctx, a, 0.95, b, 0.95, 'rail');
  }
  wallOf(F, ctx, -E, 0.3, E, 0.3);

  // the red sign at the southern end, turned to those who come from the north
  {
    const e = F.at(-9.25, 0, -0.75, -PI / 4.5),
      top = { u: 0, s: 5.75, sp: 9.1, hw: 0.86 };
    e.bx(-1.02, 1.02, 4.42, 9.3, -0.36, 0.1, PALE(4.6, 0.95), 'b', PALE(4.6, 1.15));
    e.bx(-0.62, 0.62, 9.3, 9.52, -0.36, 0.1, PALE(4.6, 1.15), 'b');
    const red = lit(1.05, 0.05, 0.07);
    e.poly([[-0.86, top.s], [0.86, top.s], [0.86, top.sp], [0.62, 9.14], [0.52, 9.3], [0.3, 9.34], [0, 9.46], [-0.3, 9.34], [-0.52, 9.3], [-0.62, 9.14], [-0.86, top.sp]], 0.13, red); // prettier-ignore
    for (let i = 0; i < 5; i++) e.txt(`dag${i + 1}`, 0, 8.5 - i * 0.58, 0.15, 0.44, lit(3.2, 2.7, 2.4), { fit: 1.5 });
    glowAt(e, ctx, 0, 7.4, 1.4, [16, 2.2, 2], 8);
  }

  // the way round the northern corner, under a glass roof on bent steel
  {
    const e = F.at(E, 0, 0, -PI / 2), // u: towards the back
      STEELW = [0.5, 0.48, 0.44];
    e.bx(0, 5.6, 3.1, 5.2, 0, 0.16, PALE(3.1, 0.75), 'kt', PALE(5.2, 0.75));
    e.bx(0, 5.6, 5.2, 5.3, 0, 0.2, MAROON, 'k');
    // the carved wall goes on round the corner
    const c = e.at(0, 0, 0.14);
    plinth(e, ctx, 'granite', 0, 5.6, gr(E + 0.2, -3) - 0.2, 0.5, -0.1, 0.24, [0.42, 0.36, 0.3], 0.06);
    c.f(0, 5.6, 2.98, 3.12, 0.01, OCHRE(3, 0.6));
    for (let i = 0; i < 3; i++) {
      strip(c, i * 1.767, 0.3 + i * 1.767);
      panel(c, 1.033 + i * 1.767, 0.733);
    }
    strip(c, 5.3, 5.6);
    glowAt(e, ctx, 2.9, 2.9, 1.1, [26, 17, 8], 9);
    for (const u of [0.7, 2.9, 5.1]) e.tube(range(7, (i) => [u, 2.85 + Math.sin((i / 6) * PI * 0.5) * 0.45 - (i / 6) * 0.2, 0.1 + (i / 6) * 1.5, 0.04]), 6, STEELW); // prettier-ignore
    e.q([0.4, 3.12, 1.6], [5.4, 3.12, 1.6], [5.4, 3.3, 0.1], [0.4, 3.3, 0.1], [0.2, 0.22, 0.24], [0.2, 0.22, 0.24]);
  }
}
