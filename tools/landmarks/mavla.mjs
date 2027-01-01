// Sculpts a Maratha horseman as the two stand before Lal Mahal: the horse on all fours, the rider with the flat turban of the Marathas, his sword lowered in the right hand, the reins in the left.
// From photographs on Wikimedia Commons (CREDITS.md). Horse, dress and face are those of shivaji.mjs. Sword and reins are added in parts/x.js, where thin things cost less.
// node tools/landmarks/mavla.mjs [horse|rider|head]: all three, or only one of them
import { cap, ell, sculpt, smax, smin } from './sculpt.mjs';
import { HK, bare, horse, limb, moustache, rider } from './shivaji.mjs';
const { min, sin, atan2 } = Math,
  only = process.argv[2];

// in metres of life, front = +z, his own right = -x
function arms(x, y, z) {
  const fold = 0.0045 * sin((y - x * 0.4) * 92);
  // the right one hangs a little away from the body, the hilt in the fist
  let r = cap(x, y, z, [-0.215, 1.405, -0.012], [-0.345, 1.17, -0.03], 0.077, 0.06) + fold;
  r = smin(r, cap(x, y, z, [-0.345, 1.17, -0.03], [-0.43, 0.96, 0.11], 0.058, 0.04) + fold * 0.6, 0.03);
  r = smin(r, ell(x, y, z, [-0.445, 0.925, 0.14], [0.042, 0.048, 0.046]), 0.014);
  r = min(r, cap(x, y, z, [-0.418, 0.99, 0.09], [-0.426, 0.97, 0.103], 0.05, 0.048));
  // the left one: forearm across to the reins
  let l = cap(x, y, z, [0.215, 1.405, -0.012], [0.35, 1.17, -0.05], 0.077, 0.06) + fold;
  l = smin(l, cap(x, y, z, [0.35, 1.17, -0.05], [0.14, 1.07, 0.24], 0.058, 0.04) + fold * 0.6, 0.03);
  l = smin(l, ell(x, y, z, [0.1, 1.063, 0.285], [0.046, 0.042, 0.042]), 0.014);
  return min(r, cap(x, y, z, [0.17, 1.083, 0.2], [0.155, 1.077, 0.222], 0.05, 0.048), l);
}
function head(x, y, z) {
  const K = 1.14,
    X = x / K,
    Z = (z - 0.028) / K,
    Y = (y - 1.652) / K;
  let f = smin(bare(X, Y, Z), moustache(X, Y, Z), 0.004);
  f = smin(f, ell(X, Y, Z, [0, -0.079, 0.072], [0.026, 0.022, 0.024]), 0.016); // chin
  f = smin(f, ell(X, Y, Z, [0, -0.057, 0.094], [0.017, 0.006, 0.009]), 0.005); // lower lip
  // the turban: wound low round the head, then a flat wedge that runs out to a point over his right ear
  const yy = Y - 0.085 + Z * 0.14 + X * 0.1,
    an = atan2(X, Z + 0.01);
  let t = ell(X, yy, Z, [0, 0, -0.012], [0.103, 0.034, 0.119]) + 0.005 * sin(yy * 120 + an * 2.4);
  t = smin(t, ell(X, yy, Z, [-0.012, 0.032, -0.012], [0.118, 0.036, 0.128]) + 0.005 * sin(yy * 130 - an * 2.2), 0.012);
  t = smin(t, limb(X, yy, Z * 0.55, [[0.03, 0.05, 0, 0.034], [-0.08, 0.056, 0.006, 0.032], [-0.165, 0.062, 0.012, 0.012]], 0.02) + 0.003 * sin(Z * 130), 0.02); // prettier-ignore
  t = smax(t, yy - 0.078, 0.02);
  t = smin(t, ell(X, yy, Z, [0.02, 0.07, -0.02], [0.05, 0.028, 0.06]), 0.02);
  // the end of the cloth down the neck
  t = smin(t, limb(X * 0.55, yy, Z, [[0, -0.01, -0.095, 0.034], [0, -0.09, -0.108, 0.034], [0, -0.17, -0.12, 0.02]], 0.02) + 0.003 * sin(X * 130), 0.02); // prettier-ignore
  return smin(min(f, t) * K, cap(x, y, z, [0, 1.45, -0.008], [0, 1.58, 0.014], 0.072, 0.061), 0.03);
}
if (!only || only === 'horse')
  sculpt((x, y, z) => horse(x / HK, y / HK, z / HK, true) * HK, './mavla-horse.json', {
    bx: [-0.21, -0.03, -0.685],
    size: [0.42, 1.09, 1.36],
    neck: 9,
    head: 0,
    step: 0.0082,
    tris: 2000,
  });
if (!only || only === 'rider')
  sculpt((x, y, z) => rider(x, y, z, arms, false), './mavla-rider.json', {
    bx: [-0.55, 0.13, -0.42],
    size: [1.07, 1.84, 0.86],
    neck: 9,
    head: 0,
    step: 0.0098,
    tris: 1700,
  });
if (!only || only === 'head')
  sculpt(head, './mavla-head.json', {
    bx: [-0.23, 1.42, -0.2],
    size: [0.42, 0.44, 0.4],
    neck: 9,
    head: 0,
    step: 0.0036,
    tris: 1100,
    e: 0.003,
  });
