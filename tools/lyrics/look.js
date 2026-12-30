// What the music videos write over the pictures: the line that is sung, its English, the name of the song, and which game this is. Plain words, nothing else.
// Runs in the browser of tools/teaser/cut.mjs. A song calls it from its own plan (one-to-four.mjs). Everything is placed on 1920 x 1080
import { LOGO } from '../../src/logo.js';
export const LIME = '#8dff4f',
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  out = (k) => 1 - (1 - clamp(k)) ** 3,
  FONTS = [
    ['Khand', 'khand7'],
    ['Latin', 'raj'],
  ];
const shade = (x, K, blur, alpha) => {
  x.shadowColor = `rgba(0,0,0,${alpha})`;
  x.shadowBlur = blur * K;
};
// The foot of the picture gets darker, or white words are lost on a white shop
export function foot(x, { W, H }, k = 1, from = 0.56) {
  const g = x.createLinearGradient(0, H * from, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, `rgba(0,0,0,${0.5 * k})`);
  g.addColorStop(1, `rgba(0,0,0,${0.78 * k})`);
  x.fillStyle = g;
  x.fillRect(0, H * from, W, H * (1 - from));
}
// One line while it is sung, with its English under it
export function line(x, t, { W, H, K }, { mr, en, from, to, y = 0.865, px = 104 }) {
  const age = t - from + 0.1, // it stands there a moment before the voice
    most = W * 0.9;
  x.save();
  x.globalAlpha = clamp(age / 0.08) * clamp((to - t) / 0.06);
  x.textBaseline = 'alphabetic';
  x.textAlign = 'center';
  x.font = `700 ${px}px Khand`;
  const full = x.measureText(mr).width;
  if (full > most) x.font = `700 ${(px * most) / full}px Khand`;
  x.translate(W / 2, H * y);
  shade(x, K, 24, 0.95);
  x.fillStyle = '#fff';
  x.fillText(mr, 0, 0);
  x.fillText(mr, 0, 0);
  if (en) {
    x.font = '44px Latin';
    shade(x, K, 12, 1);
    x.fillText(en, 0, 64);
    x.fillText(en, 0, 64);
  }
  x.restore();
}
// The name of the song in the beginning
export function name(x, t, { W, H, K }, { mr, en, at, to, y = 0.8 }) {
  if (t < at || t >= to) return;
  const age = t - at,
    k = out(age / 0.3),
    s = (1.18 - 0.18 * k) * (1 + age * 0.01);
  x.save();
  x.globalAlpha = clamp(age / 0.1) * clamp((to - t) / 0.12);
  x.translate(W / 2, H * y);
  x.scale(s, s);
  x.textAlign = 'center';
  shade(x, K, 40, 0.95);
  x.font = '700 200px Khand';
  x.fillStyle = LIME;
  x.fillText(mr, 0, 0);
  x.fillText(mr, 0, 0);
  x.font = '56px Latin';
  x.letterSpacing = '3px';
  x.fillStyle = '#fff';
  shade(x, K, 14, 1);
  x.fillText(en, 0, 84);
  x.restore();
}
// Small, in the corner, all the time: which game this is
export function corner(x, { K }) {
  x.save();
  x.globalAlpha = 0.85;
  shade(x, K, 12, 0.8);
  x.translate(56, 48);
  x.scale(0.16, 0.16);
  for (const [d, colour] of [
    [LOGO.pune, '#fff'],
    [LOGO.underground, LIME],
  ]) {
    x.fillStyle = colour;
    x.fill(new Path2D(d));
  }
  x.restore();
}
