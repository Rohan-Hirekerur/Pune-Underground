// Draws one picture of the finished teaser after the other: the shot, the grain, the words. Runs in a browser, called by cut.mjs.
// What happens when is in a plan: edit.mjs for the teaser, tools/lyrics/ for the songs. A plan may paint over the picture by itself (paint),
// with more fonts: FONTS = [[name, file without -devanagari and -latin]]
// Everything is placed on a picture of 1080 x 1920, or 1920 x 1080, and drawn K times as large. A shadow does not grow with the rest by itself
import { settings } from './frames.mjs';
const LIME = '#8dff4f',
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  out = (k) => 1 - (1 - clamp(k)) ** 3;
let W = 1080,
  H = 1920,
  K = 1,
  BEAT,
  NOTE,
  TITLE,
  T = 1; // how large the letters are: in landscape there is less room above each other
// one lost connection must not cost the whole film: 8,500 pictures go back and forth
async function send(url, more) {
  for (let go = 1; ; go++)
    try {
      return await fetch(url, more);
    } catch (e) {
      if (go === 6) throw e;
      await new Promise((r) => setTimeout(r, 200 * go));
    }
}
export async function film({ look, want, size = 1, wide, plan }, part) {
  const loaded = await import(plan).then((p) => (({ BEAT, NOTE, TITLE } = p), p)),
    { CUTS, WORDS = [], MOOD, paint, FONTS = [] } = loaded,
    { fps, shots } = settings(loaded);
  const pulse = Array.isArray(MOOD.pulse[0]) ? MOOD.pulse : [MOOD.pulse];
  K = size;
  if (wide) [W, H, T] = [1920, 1080, 0.74];
  const from = `/${shots}/${wide ? 'wide/' : ''}`;
  await Promise.all([document.fonts.load('700 100px Big', 'पुणे'), document.fonts.load('700 100px Big', 'Pune'), ...FONTS.flatMap(([name, file]) => Object.entries({ devanagari: 'U+900-97F,U+200C-200D', latin: 'U+0-24F,U+2000-206F' }).map(([s, unicodeRange]) => new FontFace(name, `url(/data/models/signs/fonts/${file}-${s}.woff2)`, { unicodeRange }).load().then((f) => document.fonts.add(f))))]); // prettier-ignore
  const list = look ? want : Array.from({ length: want[1] - want[0] + 1 }, (_, i) => want[0] + i),
    c = new OffscreenCanvas(W * K, H * K),
    x = c.getContext('2d', { willReadFrequently: true }),
    // film grain: also hides the steps in a dark sky
    grain = new OffscreenCanvas(512, 512),
    g = grain.getContext('2d'),
    d = g.createImageData(512, 512);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (Math.random() + Math.random() + Math.random() - 1.5) * 90;
    d.data.set([v, v, v, 255], i);
  }
  g.putImageData(d, 0, 0);
  const long = {},
    get = async (name, i) => {
      // past the last picture of a shot it stands still, rather than going black
      for (let k = i; k > Math.max(0, i - 12); k--) {
        const r = await send(`${from}${name}/${String(k).padStart(4, '0')}.jpg`);
        if (r.ok) return createImageBitmap(await r.blob());
      }
      return null;
    };
  for (const [, name] of CUTS) {
    if (!name || long[name]) continue;
    const r = await send(`${from}${name}.json`);
    long[name] = r.ok ? (await r.json()).log.length : 0;
  }
  for (const [nth, f] of list.entries()) {
    const b = f / fps / BEAT,
      n = CUTS.findLastIndex((q) => q[0] <= b + 1e-3),
      [start, name, begin, closer = 1] = CUTS[n],
      age = (b - start) * BEAT,
      pic = name && long[name] ? await get(name, clamp(Math.round((begin + age) * fps) + 1, 1, long[name])) : null;
    x.setTransform(K, 0, 0, K, 0, 0);
    x.globalAlpha = 1;
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = '#000';
    x.fillRect(0, 0, W, H);
    if (pic) {
      // each cut lands with a small push, the two drops with a larger one that shakes
      const drop = MOOD.drops.includes(start),
        fast = start >= MOOD.fast[0] && start < MOOD.fast[1],
        push = 1 + (drop ? 0.09 : fast ? 0.035 : 0) * Math.exp(-age * 11),
        kick = pulse.some(([from, to]) => b >= from && b < to) ? 0.012 * Math.exp((-(b % 1) * BEAT) / 0.09) : 0,
        s = (push + kick) * closer,
        shake = drop ? 16 * Math.exp(-age * 7) : 0;
      x.translate(W / 2 + shake * Math.sin(age * 91), H / 2 + shake * Math.cos(age * 73));
      x.scale(s, s);
      x.filter = 'brightness(1.14) saturate(1.06)'; // a phone in daylight shows less than a dark room does; black stays black
      x.drawImage(pic, -W / 2, -H / 2, W, H);
      x.filter = 'none';
      x.setTransform(K, 0, 0, K, 0, 0);
      pic.close();
    }
    // out of the black, into the black, and white on the drops
    const flash = Math.max(0, ...MOOD.flash.map(([at, v, k]) => (b >= at - 0.02 && b < at + 4 ? v * Math.exp(-(b - at) * BEAT * k) : 0))); // prettier-ignore
    if (flash > 0.01) {
      x.globalAlpha = flash;
      x.fillStyle = '#fff';
      x.fillRect(0, 0, W, H);
      x.globalAlpha = 1;
    }
    for (const w of WORDS) if (b >= w[0] && b < w[1]) words(x, b, ...w);
    if (NOTE && b >= NOTE[0] && b < NOTE[1]) note(x, b);
    if (TITLE && b >= TITLE[0]) title(x, b);
    paint?.(x, b * BEAT, { W, H, K, T });
    if (pic) {
      x.globalCompositeOperation = 'overlay';
      x.globalAlpha = 0.1;
      const ox = -Math.floor(Math.random() * 512),
        oy = -Math.floor(Math.random() * 512);
      for (let i = ox; i < W; i += 512) for (let j = oy; j < H; j += 512) x.drawImage(grain, i, j);
    }
    const small = look ? new OffscreenCanvas(W / 4, H / 4) : c;
    if (look) {
      const s = small.getContext('2d');
      s.imageSmoothingQuality = 'high';
      s.drawImage(c, 0, 0, W / 4, H / 4);
    }
    await send(`/frame/${part}/${nth}`, {
      method: 'POST',
      body: await small.convertToBlob({ type: 'image/jpeg', quality: look ? 0.9 : 0.97 }),
    });
  }
}
const shade = (x, blur, alpha) => {
  x.shadowColor = `rgba(0,0,0,${alpha})`;
  x.shadowBlur = blur * K;
};
function words(x, b, from, to, big, small, at, size = 1, flat = at) {
  const age = (b - from) * BEAT,
    left = (to - b) * BEAT,
    k = out(age / 0.2),
    s = (1.22 - 0.22 * k) * (1 + age * 0.012); // lands, then drifts on very slowly
  x.save();
  x.globalAlpha = clamp(age / 0.07) * clamp(left / 0.07);
  x.translate(W / 2, H * (W > H ? flat : at));
  x.scale(s * T, s * T);
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  // a soft dark patch, or white words are lost on a white shop
  const dark = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  dark.addColorStop(0, 'rgba(0,0,0,.5)');
  dark.addColorStop(0.55, 'rgba(0,0,0,.3)');
  dark.addColorStop(1, 'rgba(0,0,0,0)');
  x.save();
  x.scale(640, 250);
  x.fillStyle = dark;
  x.fillRect(-1, -1, 2, 2);
  x.restore();
  let px = 190 * size;
  x.font = `700 ${px}px Big`;
  const wide = x.measureText(big).width;
  const most = W > H ? 1700 : 950;
  if (wide > most) px *= most / wide;
  x.font = `700 ${px}px Big`;
  x.fillStyle = '#fff';
  shade(x, 46, 0.9);
  x.fillText(big, 0, 0);
  x.fillText(big, 0, 0);
  shade(x, 16, 1);
  x.font = "700 62px 'Avenir Next Condensed'";
  x.letterSpacing = '2px';
  x.fillStyle = LIME;
  x.globalAlpha *= clamp((age - 0.1) / 0.12);
  for (let i = 0; i < 3; i++) x.fillText(small, 0, 86 + px * 0.1);
  x.restore();
}
function note(x, b) {
  x.save();
  x.globalAlpha = 0.85 * clamp((b - NOTE[0]) / 0.5) * clamp((NOTE[1] - b) / 0.5);
  x.textAlign = 'center';
  x.fillStyle = '#fff';
  shade(x, 14, 0.9);
  x.font = '700 50px Big';
  x.translate(W / 2, H * 0.165);
  x.fillText(NOTE[2], 0, 0);
  x.font = "600 36px 'Avenir Next Condensed'";
  x.fillText(NOTE[3], 0, 48);
  x.restore();
}
function title(x, b) {
  const age = (b - TITLE[0]) * BEAT,
    k = out(age / 0.28),
    s = (1.35 - 0.35 * k) * (1 + age * 0.006);
  x.save();
  x.globalAlpha = clamp(age / 0.08);
  x.translate(W / 2, H * (W > H ? 0.215 : 0.245));
  x.scale(s * T, s * T);
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  shade(x, 40, 0.75);
  x.font = "italic 800 330px 'Avenir Next Condensed'";
  x.letterSpacing = '-7px';
  x.fillStyle = '#fff';
  x.fillText('PUNE', -6, 0);
  x.font = "italic 800 128px 'Avenir Next Condensed'";
  x.letterSpacing = '15px';
  x.fillStyle = LIME;
  x.fillText('UNDERGROUND', 4, 128);
  x.restore();
}
