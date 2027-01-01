// Sculpts Bajirao I on horseback, the copper statue in front of Shaniwar Wada: the horse rising, its left foreleg lifted, the rider with helmet and plume, his right arm up with the spear, the reins in the left.
// From photographs on Wikimedia Commons (CREDITS.md). Head of the horse, dress and face are those of shivaji.mjs. Spear, sword, reins and plume are added in parts/u.js, where thin things cost less.
// node tools/landmarks/bajirao.mjs [horse|rider|head]: all three, or only one of them
import { cap, ell, sculpt, smax, smin, ss } from './sculpt.mjs';
import { HK, HOOF, bare, horseHead, limb, moustache, rider } from './shivaji.mjs';
const { hypot: H, max, min, abs, sin, cos, atan2 } = Math,
  only = process.argv[2];

// ===== the horse, in metres of life, front = +z, his own right = -x. Trunk, neck and head are written level and tipped up by RISE round the hips; the legs stand as they are =====
const RISE = 0.27,
  HIP = [1.0, -0.55];
function trunk(x, y, z) {
  const A = abs(x);
  let d = ell(x, y, z, [0, 1.12, 0.0], [0.285, 0.31, 0.6]);
  d = smin(d, ell(x, y, z, [0, 1.13, 0.42], [0.25, 0.315, 0.32]), 0.12);
  d = smin(d, ell(x, y, z, [0, 1.185, -0.52], [0.265, 0.285, 0.36]), 0.14);
  d = smin(d, ell(A, y, z, [0.13, 1.17, -0.58], [0.155, 0.25, 0.27]), 0.08);
  d = smin(d, cap(x, y, z, [0, 1.36, 0.34], [0, 1.33, 0.02], 0.1, 0.09), 0.12);
  d = smin(d, ell(A, y, z, [0.155, 1.12, 0.42], [0.105, 0.26, 0.2]), 0.05); // shoulder
  d = smin(d, ell(A, y, z, [0.085, 1.09, 0.67], [0.1, 0.14, 0.1]), 0.05); // breast, in two halves
  // the neck, high and arched
  const n = limb(
    x * 1.45,
    y,
    z,
    [
      [0, 1.2, 0.42, 0.31],
      [0, 1.5, 0.58, 0.25],
      [0, 1.76, 0.7, 0.185],
      [0, 1.93, 0.86, 0.128],
    ],
    0.1,
  );
  d = smin(d, n * 0.8, 0.1);
  // mane: locks along the crest, blown back
  const lock = 0.014 * sin((y * 0.5 - z * 0.8 + x * 0.4) * 58) + 0.006 * sin((y + z) * 90);
  let m = limb(x, y, z, [
    [0.0, 1.45, 0.3, 0.04],
    [0.01, 1.72, 0.4, 0.06],
    [0.015, 1.95, 0.6, 0.065],
    [0.01, 2.03, 0.86, 0.035],
  ]);
  m = smin(
    m,
    limb(A * 1.6, y, z, [
      [0.15, 1.45, 0.42, 0.05],
      [0.165, 1.66, 0.52, 0.09],
      [0.145, 1.86, 0.68, 0.08],
      [0.09, 1.99, 0.9, 0.04],
    ]) * 0.8,
    0.05,
  );
  d = smin(d, m + lock, 0.02);
  // the head stretched forwards: turned out round the poll
  {
    const t = 0.62,
      v = y - 1.97,
      w = z - 1.0;
    d = smin(d, horseHead(x, 1.97 + v * cos(t) - w * sin(t), 1.0 + w * cos(t) + v * sin(t)), 0.03);
  }
  // saddle cloth with a scalloped border
  {
    const scallop = (u) => 0.035 * abs(sin(u * 21)),
      cloth = max(abs(z + 0.14) - 0.42 - scallop(y), 0.84 + scallop(z) - y),
      edge = max(cloth, -(cloth + 0.06));
    d = min(d, smax(d - 0.02, cloth, 0.012), smax(d - 0.034 - 0.004 * sin((z + y) * 120), edge, 0.008));
    // the collar across the breast, with a row of drops
    const st = y - (1.36 - 0.38 * (z - 0.28)) - 0.02 * cos(x * 9),
      drop = 0.022 * abs(sin((x + z * 0.8) * 42));
    d = min(d, max(d - 0.018, st - 0.04, -0.045 - drop - st, 0.3 - z));
  }
  return d;
}
function horse(x, y, z) {
  const v = y - HIP[0],
    w = z - HIP[1];
  let d = trunk(x, HIP[0] + v * cos(RISE) - w * sin(RISE), HIP[1] + w * cos(RISE) + v * sin(RISE));
  const leg = (X, hip, k, shin, foot, tip, join) => {
    let l = limb(X, y, z, hip, k);
    l = smin(l, limb(X, y, z, shin), 0.022);
    d = smin(d, smin(l, HOOF(X, y, z, ...foot, tip), 0.012), join);
  };
  // his left foreleg lifted, the shin hanging from the knee
  leg(
    x,
    [
      [0.15, 1.2, 0.45, 0.135],
      [0.155, 1.25, 0.72, 0.1],
      [0.155, 1.36, 1.0, 0.062],
      [0.155, 1.35, 1.035, 0.062],
    ],
    0.05,
    [
      [0.155, 1.33, 1.03, 0.052],
      [0.155, 1.07, 0.985, 0.039],
      [0.155, 0.99, 0.98, 0.052],
      [0.155, 0.92, 0.935, 0.039],
    ],
    [0.155, 0.835, 0.885],
    -0.6,
    0.05,
  );
  // the right one carries, set well forwards
  leg(
    x,
    [
      [-0.15, 1.18, 0.4, 0.14],
      [-0.15, 0.95, 0.47, 0.096],
      [-0.15, 0.62, 0.585, 0.06],
      [-0.15, 0.58, 0.605, 0.06],
    ],
    0.05,
    [
      [-0.15, 0.56, 0.6, 0.05],
      [-0.15, 0.26, 0.69, 0.039],
      [-0.15, 0.18, 0.715, 0.052],
      [-0.15, 0.1, 0.76, 0.039],
    ],
    [-0.15, 0.0, 0.785],
    0,
    0.05,
  );
  // hind legs bent, the left one far under him
  for (const [s, k] of [
    [1, 0.17],
    [-1, -0.03],
  ])
    leg(
      s * x,
      [
        [0.145, 1.06, -0.58, 0.2],
        [0.17, 0.82, -0.44 + k * 0.4, 0.145],
        [0.16, 0.66, -0.56 + k * 0.6, 0.09],
        [0.15, 0.53, -0.72 + k * 0.7, 0.057],
        [0.15, 0.5, -0.725 + k * 0.72, 0.055],
      ],
      0.07,
      [
        [0.15, 0.56, -0.77 + k * 0.7, 0.045],
        [0.15, 0.25, -0.62 + k * 1.1, 0.042],
        [0.15, 0.16, -0.585 + k * 1.15, 0.053],
        [0.15, 0.1, -0.53 + k * 1.2, 0.04],
      ],
      [0.15, 0.0, -0.51 + k * 1.2],
      0,
      0.06,
    );
  // tail: arched out from the croup, thick, its end swept back
  let t = limb(
    x,
    y,
    z,
    [
      [0, 1.17, -0.85, 0.06],
      [0, 1.24, -1.05, 0.075],
      [0.01, 1.13, -1.25, 0.1],
      [0.02, 0.86, -1.31, 0.12],
      [0.03, 0.58, -1.31, 0.105],
      [0.04, 0.4, -1.36, 0.06],
      [0.05, 0.28, -1.44, 0.012],
    ],
    0.07,
  );
  t += 0.012 * sin(x * 75 + y * 9 + sin(y * 14) * 1.2) + 0.008 * sin((z * 0.95 + y * 0.32) * 80);
  return smin(d, t, 0.03);
}

// ===== the rider: seat and legs follow the rising horse, the chest stays upright =====
function arms(x, y, z) {
  const fold = 0.005 * sin((y - x * 0.5) * 90);
  // the right one: out from the shoulder, the forearm up, the fist round the spear
  let r = cap(x, y, z, [-0.21, 1.41, -0.012], [-0.45, 1.53, -0.05], 0.08, 0.063) + fold;
  r = smin(r, cap(x, y, z, [-0.45, 1.53, -0.05], [-0.49, 1.83, 0.02], 0.062, 0.042) + fold * 0.6, 0.03);
  r = smin(r, ell(x, y, z, [-0.495, 1.895, 0.03], [0.044, 0.052, 0.05]), 0.014);
  r = min(r, cap(x, y, z, [-0.486, 1.79, 0.01], [-0.489, 1.825, 0.018], 0.053, 0.05));
  // the left one: forearm across the chest, the reins in the fist
  let l = cap(x, y, z, [0.215, 1.405, -0.012], [0.365, 1.19, 0.0], 0.078, 0.062) + fold;
  l = smin(l, cap(x, y, z, [0.365, 1.19, 0.0], [0.15, 1.25, 0.225], 0.06, 0.042) + fold * 0.6, 0.03);
  l = smin(l, ell(x, y, z, [0.105, 1.265, 0.265], [0.048, 0.044, 0.044]), 0.014);
  return min(r, cap(x, y, z, [0.185, 1.24, 0.19], [0.165, 1.246, 0.21], 0.053, 0.051), l);
}
function bajirao(x, y, z) {
  const t = 0.2 * (1 - ss(0.86, 1.12, y)),
    v = y - 0.95;
  // rider() takes the arms at their place above the bend
  let d = rider(x, 0.95 + v * cos(t) - z * sin(t), z * cos(t) + v * sin(t), arms);
  // the shirt of mail: short sleeves and rows of scales on the chest
  if (y > 1.1 && y < 1.5 && z > 0) d -= 0.0035 * abs(sin(y * 105)) * ss(0.2, 0.12, abs(x));
  return d;
}
function head(x, y, z) {
  const K = 1.14,
    X = x / K,
    Z = (z - 0.028) / K,
    Y = (y - 1.652) / K,
    a = abs(X);
  let f = smin(bare(X, Y, Z), moustache(X, Y, Z), 0.004);
  f = smin(f, ell(X, Y, Z, [0, -0.079, 0.072], [0.026, 0.022, 0.024]), 0.016); // chin
  f = smin(f, ell(X, Y, Z, [0, -0.057, 0.094], [0.017, 0.006, 0.009]), 0.005); // lower lip
  let d = f;
  // helmet: a round crown, and a broad brim that is turned up and stands like a rim round it, higher in front
  const yy = Y - 0.07 - Z * 0.3,
    R = H(X, (Z + 0.012) * 0.9);
  let h = ell(X, yy, Z, [0, 0.03, -0.014], [0.094, 0.078, 0.108]);
  const bow = yy - 0.006 - (R - 0.09) * 0.75;
  h = smin(h, max(abs(bow) - 0.011, R - 0.145, 0.06 - R), 0.016);
  h = smin(h, max(abs(R - 0.144) - 0.011, abs(yy - 0.048) - 0.014), 0.01);
  h += 0.0016 * sin(atan2(X, Z) * 26);
  // the ornament on its right side, a stem for the plume in front
  h = smin(h, ell(X, yy, Z, [-0.128, 0.075, -0.03], [0.022, 0.05, 0.026]) + 0.003 * sin(yy * 200), 0.01);
  h = smin(h, cap(X, yy, Z, [0, 0.07, 0.09], [0, 0.13, 0.1], 0.02, 0.012), 0.015);
  d = min(d, h);
  // the cloth under it, over the ears and down to the shoulders
  let c = limb(
    a,
    Y,
    Z,
    [
      [0.085, 0.045, -0.03, 0.016],
      [0.096, -0.04, -0.035, 0.02],
      [0.115, -0.12, -0.03, 0.022],
      [0.135, -0.175, -0.02, 0.012],
    ],
    0.02,
  );
  c = smin(
    c,
    limb(
      X * 0.5,
      Y,
      Z,
      [
        [0, 0.03, -0.095, 0.035],
        [0, -0.08, -0.112, 0.045],
        [0, -0.17, -0.128, 0.03],
      ],
      0.02,
    ),
    0.05,
  );
  d = smin(d, c + 0.0035 * sin((X + Z) * 120), 0.008);
  return smin(d * K, cap(x, y, z, [0, 1.45, -0.008], [0, 1.58, 0.014], 0.072, 0.061), 0.03);
}
if (!only || only === 'horse')
  sculpt((x, y, z) => horse(x / HK, y / HK, z / HK) * HK, './bajirao-horse.json', {
    bx: [-0.21, -0.03, -0.69],
    size: [0.42, 1.36, 1.42],
    neck: 9,
    head: 0,
    step: 0.0082,
    tris: 2500,
  });
if (!only || only === 'rider')
  sculpt(bajirao, './bajirao-rider.json', {
    bx: [-0.6, 0.1, -0.45],
    size: [1.15, 1.9, 0.9],
    neck: 9,
    head: 0,
    step: 0.0098,
    tris: 2200,
  });
if (!only || only === 'head')
  sculpt(head, './bajirao-head.json', {
    bx: [-0.2, 1.42, -0.2],
    size: [0.4, 0.5, 0.4],
    neck: 9,
    head: 0,
    step: 0.0036,
    tris: 1500,
    e: 0.003,
  });
