// The shape of a house front: the line of its walls with rounded corners, the profiles of ledges and parapets that are drawn along it, and which part of a wall has windows.
// No three.js here: src/world/city/tile.js builds the houses with it in a worker.

// A line along walls, for drawn() in src/world/geo-core.js. p: x and z of its corners in turn, with the outside on the left hand of (x to the right, z up): the way of all houses of the map.
// r: how far corners that stick out are rounded, steps: in how many pieces. Each point: x, z, mx and mz (where one metre outwards leads to, also round a corner), nx and nz (the way it faces),
// s (metres along), side (which wall follows: its number, or -1 minus the number of the corner), hard (a sharp corner: nothing is drawn between this point and the next).
// cut: how much of the walls the rounding of each corner takes
export function bend(p, r = 0, steps = 2, closed = true) {
  const n = p.length / 2,
    line = [],
    cut = new Array(n).fill(0),
    walls = Array.from({ length: closed ? n : n - 1 }, (_, i) => {
      const j = (i + 1) % n,
        dx = p[j * 2] - p[i * 2],
        dz = p[j * 2 + 1] - p[i * 2 + 1],
        L = Math.hypot(dx, dz) || 1e-6;
      return { L, dx: dx / L, dz: dz / L, nx: dz / L, nz: -dx / L };
    });
  let s = 0;
  const put = (x, z, mx, mz, nx, nz, side, hard = false) => line.push({ x, z, mx, mz, nx, nz, s, side, hard });
  for (let v = 0; v < n; v++) {
    const x = p[v * 2],
      z = p[v * 2 + 1],
      a = walls[(v + walls.length - 1) % walls.length], // the wall that ends here, and the one that begins
      b = walls[v];
    if (!closed && (v === 0 || v === n - 1)) {
      const w = v ? walls[v - 1] : b;
      if (v) s += w.L - cut[v - 1];
      put(x, z, w.nx, w.nz, w.nx, w.nz, v ? NaN : v);
      continue;
    }
    if (v) s += a.L - cut[v - 1];
    const dot = a.nx * b.nx + a.nz * b.nz,
      out = a.nx * b.dx + a.nz * b.dz < 0, // sticks out
      half = Math.tan(Math.acos(Math.max(-1, Math.min(1, dot))) / 2);
    let t = out && dot < 0.94 && r > 0 ? Math.min(r * half, 0.4 * a.L, 0.4 * b.L) : 0;
    if (t < 0.02) {
      const k = 1 / Math.max(0.35, 1 + dot),
        [mx, mz] = [(a.nx + b.nx) * k, (a.nz + b.nz) * k];
      put(x, z, mx, mz, a.nx, a.nz, -1 - v, true);
      put(x, z, mx, mz, b.nx, b.nz, v);
      continue;
    }
    cut[v] = t;
    s -= t;
    const R = t / half,
      cx = x - a.dx * t - a.nx * R,
      cz = z - a.dz * t - a.nz * R,
      whole = Math.acos(Math.max(-1, Math.min(1, dot))),
      m = Math.max(1, Math.round((steps * whole) / (Math.PI / 2)));
    for (let k = 0; k <= m; k++) {
      const f = k / m,
        [u, w] = [Math.sin((1 - f) * whole) / Math.sin(whole), Math.sin(f * whole) / Math.sin(whole)],
        nx = a.nx * u + b.nx * w,
        nz = a.nz * u + b.nz * w;
      put(cx + nx * R, cz + nz * R, nx, nz, nx, nz, k === m ? v : -1 - v);
      if (k < m) s += (whole * R) / m;
    }
  }
  if (closed && cut[0]) for (const q of line) q.s += cut[0]; // nothing below 0
  return { line, cut };
}

// Draws a profile along the parts of a line that are wanted and closes its ends. want(i): along wall i? A corner is drawn between two walls that are.
export function along(g, { line }, y, prof, ex, want = () => true, closed = true) {
  const n = line.length,
    walls = line.filter((q) => q.side >= 0).length,
    on = line.map(({ side }) => (side >= 0 ? want(side) : want(-1 - side) && want((-2 - side + walls) % walls))),
    shown = (k) => on[k] && (closed || k < n - 1);
  if (!on.some(Boolean)) return;
  g.drawn(line, y, prof, ex, shown, closed);
  for (let k = 0; k < n; k++) {
    const before = closed ? shown((k + n - 1) % n) : k > 0 && shown(k - 1),
      after = closed || k < n - 1 ? shown(k) : false;
    if (after && !before) g.capped(line[k], y, prof, ex, -1);
    if (before && !after) g.capped(line[k], y, prof, ex, 1);
  }
}

// --- profiles, from the bottom outside over the top: see drawn()
const E = 0.03;
// a ledge: `out` metres deep, from h0 to h1, its lower edge rounded unless it is too high up to be seen. No top: it lies above everybody's eyes, and from a flyover one sees the other side of the bottom
export const ledge = (out, h0, h1, e = h0 < 8 ? E : 0) => [
  [[0, h0], [out - e, h0]],
  [[out, h0 + e], [out, h1]],
]; // prettier-ignore
// the wall round a roof with a coping on it. top: how high above the roof H
export const parapet = (H, top) => [
  [[0, H - 0.35], [0.15, H - 0.35]],
  [[0.15, H - 0.35], [0.15, H + top - 0.13]],
  [[0.21, H + top - 0.1], [0.21, H + top - E]],
  [[0.21 - E, H + top], [-0.18, H + top]],
  [[-0.18, H + top], [-0.18, H]],
]; // prettier-ignore
// the same with three lines round it, as on houses of the 1930s and 1940s
export const lined = (H, top) => [
  [[0, H - 0.5], [0.1, H - 0.5]],
  ...[0, 1, 2].flatMap((k) => [
    [[0.13, H - 0.47 + k * 0.3], [0.13, H - 0.32 + k * 0.3]],
    [[0.22, H - 0.3 + k * 0.3], [0.22, H - 0.22 + k * 0.3]],
  ]),
  [[0.19, H + top], [-0.18, H + top]],
  [[-0.18, H + top], [-0.18, H]],
]; // prettier-ignore
// for houses that nobody comes close to
export const plain = (H, top) => [
  [[0.12, H - 0.1], [0.12, H + top]],
  [[0.12, H + top], [-0.12, H + top]],
  [[-0.12, H + top], [-0.12, H]],
]; // prettier-ignore

// Windows stand in bays (src/world/city/walls.js). As many as fit are spread over the wall, each a little wider or narrower than usual, so none is cut off by a corner.
// free: metres of wall, usual: how wide a bay is by itself. n: how many, wide: how wide each is here, from: where the first begins
export function bays(free, usual) {
  if (free < usual * 0.5) return { n: 0, wide: usual, from: free };
  const n = Math.max(1, Math.round(free / usual)),
    wide = Math.min(free / n, usual * 1.18);
  return { n, wide, from: (free - n * wide) / 2 };
}

// How the ordinary houses are made, and how often: ledges that run round every floor, a sunshade over each window, ribs between the windows, or round corners and lines from the time of Art Deco
export const MAKES = ['ledges', 'ledges', 'ledges', 'shades', 'shades', 'shades', 'shades', 'ribs', 'ribs', 'deco'];
export const MAKE = {
  // round: metres at the corners, steps: in how many pieces, ledge: how deep and how thick
  ledges: { round: 0.12, steps: 1, ledge: [0.42, 0.13] },
  shades: { round: 0.2, steps: 2, ledge: [0.1, 0.12] },
  ribs: { round: 0.06, steps: 1, ledge: [0.3, 0.12] },
  deco: { round: 1.1, steps: 5, ledge: [0.38, 0.12] },
  glass: { round: 0.1, steps: 1, ledge: [0.12, 0.13] },
  wada: { round: 0, steps: 1, ledge: [0.3, 0.1] },
};
