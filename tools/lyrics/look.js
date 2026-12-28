// What the lyric videos paint over the pictures: the line that is sung, its English, boards with the answers of the crowd, a shutter, the name of the song.
// Runs in the browser of tools/teaser/cut.mjs. A song calls it from its own plan (one-to-four.mjs). Everything is placed on 1920 x 1080
export const LIME = '#8dff4f',
  AMBER = '#ffc23c',
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  out = (k) => 1 - (1 - clamp(k)) ** 3,
  FONTS = [
    ['Khand', 'khand7'],
    ['Paint', 'baloo8'],
  ];
const LATIN = "'Avenir Next Condensed'",
  shade = (x, K, blur, alpha) => {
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
// One line as it is sung: white, and lime from the left as far as the voice has got.
// words: when each word begins, in seconds of the song. to: when the line leaves
export function line(x, t, { W, H, K }, { mr, en, words, to, y = 0.845, px = 118, colour = LIME, font = 'Khand' }) {
  const at = words[0],
    age = t - at + 0.12, // the line stands there a moment before the voice
    list = mr.split(' '),
    k = out(age / 0.16);
  if (age < 0 || t >= to) return;
  x.save();
  x.globalAlpha = clamp(age / 0.08) * clamp((to - t) / 0.06);
  x.textBaseline = 'alphabetic';
  x.textAlign = 'left';
  x.font = `700 ${px}px ${font}`;
  const most = W * 0.9,
    full = x.measureText(mr).width;
  if (full > most) x.font = `700 ${(px *= most / full)}px ${font}`;
  const all = Math.min(full, most),
    left = -all / 2;
  x.translate(W / 2, H * y + 14 * (1 - k));
  shade(x, K, 26, 0.95);
  x.fillStyle = '#fff';
  x.fillText(mr, left, 0);
  x.fillText(mr, left, 0);
  // how far: whole words that are over, and the share of the one that is being sung
  let far = 0;
  for (let i = 0; i < list.length; i++) {
    if (t < words[i]) break;
    const a = x.measureText(list.slice(0, i).join(' ') + (i ? ' ' : '')).width,
      b = x.measureText(list.slice(0, i + 1).join(' ')).width,
      long = Math.min(0.32, (words[i + 1] ?? to) - words[i]);
    far = a + (b - a) * clamp((t - words[i]) / long);
  }
  x.save();
  x.beginPath();
  x.rect(left - 20, -px * 1.3, far + 20 + (far >= all - 1 ? 20 : 0), px * 2);
  x.clip();
  shade(x, K, 22, 0.55);
  x.shadowColor = colour === LIME ? 'rgba(90,255,40,.55)' : 'rgba(255,170,40,.6)';
  x.fillStyle = colour;
  x.fillText(mr, left, 0);
  x.restore();
  x.textAlign = 'center';
  x.font = `600 43px ${LATIN}`;
  x.letterSpacing = '1px';
  x.fillStyle = 'rgba(255,255,255,.88)';
  shade(x, K, 12, 1);
  x.fillText(en, 0, 72);
  x.fillText(en, 0, 72);
  x.restore();
}
// A painted tin board, as on the walls of Pune, that is slammed into the picture: the answer of the crowd. look: colours of ground, letters and rim
export const TIN = {
  blue: ['#1443a8', '#fff', '#fff'],
  white: ['#efece2', '#b3121d', '#1a1a1a'],
  yellow: ['#f4bf17', '#161616', '#161616'],
  black: ['#15181c', '#ffd95a', '#8a5a2b'],
};
export function board(x, t, { W, H, K }, { mr, en, at, to, look = 'blue', px = 104, where = [0.5, 0.4], tilt = -3 }) {
  if (t < at || t >= to) return;
  const age = t - at,
    k = out(age / 0.13),
    s = 1.5 - 0.5 * k,
    [ground, ink, rim] = TIN[look];
  x.save();
  x.globalAlpha = clamp(age / 0.05) * clamp((to - t) / 0.05);
  x.translate(W * where[0], H * where[1]);
  x.rotate(((tilt + 5 * Math.exp(-age * 14) * Math.sin(age * 60)) * Math.PI) / 180);
  x.scale(s, s);
  x.font = `800 ${px}px Paint`;
  const w = Math.max(x.measureText(mr).width + 130, 420),
    h = px * 1.95 + (en ? 40 : 0);
  shade(x, K, 50, 0.85);
  x.fillStyle = ground;
  x.beginPath();
  x.roundRect(-w / 2, -h / 2, w, h, 14);
  x.fill();
  x.shadowBlur = 0;
  x.shadowColor = 'transparent';
  x.strokeStyle = rim;
  x.lineWidth = 5;
  x.beginPath();
  x.roundRect(-w / 2 + 14, -h / 2 + 14, w - 28, h - 28, 8);
  x.stroke();
  // rust at the screws
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    // prettier-ignore
    const cx = a * (w / 2 - 9),
      cy = b * (h / 2 - 9),
      g = x.createRadialGradient(cx, cy, 2, cx, cy, 34);
    g.addColorStop(0, 'rgba(96,44,14,.95)');
    g.addColorStop(0.5, 'rgba(120,58,20,.5)');
    g.addColorStop(1, 'rgba(120,58,20,0)');
    x.fillStyle = g;
    x.fillRect(cx - 34, cy - 34, 68, 68);
  }
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  x.fillStyle = ink;
  x.fillText(mr, 0, px * 0.34 - (en ? 22 : 0));
  if (en) {
    x.font = `600 38px ${LATIN}`;
    x.fillText(en, 0, h / 2 - 34);
  }
  x.restore();
}
// The shutter of a shop, down to a share k of the picture. mr is painted on it
export function shutter(x, { W, H, K }, k, mr = '', ink = '#c8141e', shake = 0) {
  if (k <= 0) return;
  const h = H * k + 6,
    slat = 54;
  x.save();
  x.translate(0, shake);
  shade(x, K, 60, 0.9);
  x.fillStyle = '#5d6a70';
  x.fillRect(-10, -40, W + 20, h + 40);
  x.shadowColor = 'transparent';
  x.beginPath();
  x.rect(0, -40, W, h + 40);
  x.clip();
  // it comes down as a whole: the slats hang from its foot
  for (let y = h - slat; y > -slat * 2; y -= slat) {
    const g = x.createLinearGradient(0, y, 0, y + slat);
    g.addColorStop(0, '#2b3236');
    g.addColorStop(0.12, '#6f7d84');
    g.addColorStop(0.45, '#8d9aa0');
    g.addColorStop(0.8, '#566268');
    g.addColorStop(1, '#23292c');
    x.fillStyle = g;
    x.fillRect(0, y, W, slat + 1);
  }
  // lit by a street lamp from one side, dirty towards the foot
  const lamp = x.createRadialGradient(W * 0.28, h - H * 0.75, 40, W * 0.28, h - H * 0.75, W * 0.85);
  lamp.addColorStop(0, 'rgba(255,176,84,.42)');
  lamp.addColorStop(0.5, 'rgba(60,30,10,.35)');
  lamp.addColorStop(1, 'rgba(0,0,0,.82)');
  x.fillStyle = lamp;
  x.fillRect(0, -40, W, h + 40);
  x.fillStyle = 'rgba(12,14,15,.95)';
  x.fillRect(0, h - 22, W, 22);
  x.fillStyle = '#9aa5aa';
  x.fillRect(0, h - 24, W, 4);
  if (mr) {
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.font = '800 330px Paint';
    x.globalAlpha = 0.9;
    x.fillStyle = ink;
    x.fillText(mr, W / 2, h - H * 0.45);
    // paint keeps the shadow of every slat
    x.globalAlpha = 0.35;
    x.fillStyle = '#000';
    for (let y = h - slat; y > -slat; y -= slat) x.fillRect(0, y - 3, W, 7);
  }
  x.restore();
}
// The name of the song in the beginning
export function name(x, t, { W, H, K }, { mr, en, at, to }) {
  if (t < at || t >= to) return;
  const age = t - at,
    k = out(age / 0.3),
    s = (1.18 - 0.18 * k) * (1 + age * 0.01);
  x.save();
  x.globalAlpha = clamp(age / 0.1) * clamp((to - t) / 0.12);
  x.translate(W / 2, H * 0.8);
  x.scale(s, s);
  x.textAlign = 'center';
  shade(x, K, 40, 0.95);
  x.font = '700 200px Khand';
  x.fillStyle = LIME;
  x.fillText(mr, 0, 0);
  x.fillText(mr, 0, 0);
  x.font = `700 54px ${LATIN}`;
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
  x.textAlign = 'left';
  shade(x, K, 12, 0.8);
  x.font = `italic 800 58px ${LATIN}`;
  x.letterSpacing = '-1px';
  x.fillStyle = '#fff';
  x.fillText('PUNE', 60, 92);
  x.font = `italic 800 22.5px ${LATIN}`;
  x.letterSpacing = '2.6px';
  x.fillStyle = LIME;
  x.fillText('UNDERGROUND', 60, 116);
  x.restore();
}
