// The sound of the second teaser (#107), made for the cut in edit2.mjs: the old man from the song, engines and tyres, silence in every black, and the music from the statue on.
//   node tools/teaser/mix2.mjs        needs data/teaser/<shot>.json and .wav (film.mjs, sound.mjs), writes data/teaser/two/teaser.wav and says how loud each cut became
// Every car is heard from where the lens stands: the sound needs its time to arrive, so it is higher while the car comes and lower when it goes.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  Mix,
  RATE,
  clap,
  dhol,
  drip,
  high,
  hz,
  kick,
  low,
  make,
  noise,
  ring,
  rnd,
  shout,
  tutari,
  zanj,
} from '../music/synth.mjs';
import { growl, hat, rise, stab, strings } from '../music/club.mjs';
import { feel, glide, load, passage, played, strokes } from '../music/real.mjs';
import { APART, BEAT, CUTS, DROP, END, OFF, PAN, RACE, SOUND, STROKE } from './edit2.mjs';
const HERE = import.meta.dirname,
  ROOT = path.join(HERE, '../..'),
  SHOTS = path.join(ROOT, 'data/teaser'),
  LONG = END * BEAT,
  BAR = 4 * BEAT,
  STEP = BEAT / 4,
  SA = 146.83,
  TAU = 2 * Math.PI,
  clamp = (v, a = 0, z = 1) => Math.min(z, Math.max(a, v)),
  // [[x, y], ...], straight lines between
  curve = (l, x) => {
    const i = clamp(l.findIndex((p) => p[0] > x) - 1, 0, l.length - 2),
      k = x >= l.at(-1)[0] ? l.length - 2 : i;
    return l[k][1] + (l[k + 1][1] - l[k][1]) * clamp((x - l[k][0]) / (l[k + 1][0] - l[k][0]));
  },
  pcm = (f, ch, ...more) => {
    const b = execFileSync(
      'ffmpeg',
      ['-v', 'fatal', ...more, '-i', f, '-ac', String(ch), '-ar', String(RATE), '-f', 'f32le', '-'],
      { maxBuffer: 1e9 },
    );
    return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  },
  // a piece of a sound, with soft edges
  part = (x, a, long, up = 0.004, down = 0.004) => {
    const b = x.slice(Math.round(a * RATE), Math.round((a + long) * RATE));
    return b.map((v, i) => v * Math.min(1, i / (up * RATE), (b.length - i) / (down * RATE)));
  },
  // The low notes of an engine are lost on a phone. Pressed hard, they get overtones that are not, and those are laid over it
  grit = (x, v = 0.35) => {
    const o = low(
      high(
        x.map((q) => Math.tanh(q * 9)),
        500,
      ),
      5000,
    );
    return x.map((q, i) => q + o[i] * v * 0.35);
  },
  shape = (b, f) => b.map((v, i) => v * f(i / RATE)),
  // the loudest 0.3 s of a sound in both ears, and the same sound with that moment at `db`
  loud = (ears) => {
    const w = Math.min(ears[0].length, Math.round(0.3 * RATE)),
      hop = Math.round(0.02 * RATE);
    let top = 0;
    for (let a = 0; a + w <= ears[0].length; a += hop) {
      let q = 0;
      for (const x of ears) for (let i = a; i < a + w; i += 4) q += x[i] * x[i];
      top = Math.max(top, q / ears.length / (w / 4));
    }
    return Math.sqrt(top) || 1;
  },
  at = (ears, db) => {
    const g = 10 ** (db / 20) / loud(ears);
    return ears.map((x) => x.map((v) => v * g));
  };
// voice, strokes and noises; the music, which can be stopped like a tape; the cars
const M = new Mix(LONG),
  drums = new Mix(LONG),
  tune = new Mix(LONG),
  cars = new Mix(LONG),
  both = (ears, t, v = 1, wet = 0.1, to = cars) => {
    to.add(ears[0], t, v * 0.707, -1, wet);
    to.add(ears[1], t, v * 0.707, 1, wet);
  };

// ---- the cuts: when a shot is on the screen, and the way from its own time to that of the film
const RUN = CUTS.map(([b, name, from], i) => ({ b, name, from, t: b * BEAT, z: (CUTS[i + 1]?.[0] ?? END) * BEAT, dark: !CUTS[i + 1]?.[1] })), // prettier-ignore
  // the first cut of a shot
  cut = (name) => RUN.find((c) => c.name === name),
  logs = new Map(),
  log = (name) => {
    if (!logs.has(name)) logs.set(name, JSON.parse(fs.readFileSync(path.join(SHOTS, `${name}.json`))).log);
    return logs.get(name);
  },
  wavs = new Map(),
  wav = (name) => {
    if (!wavs.has(name)) {
      const x = pcm(path.join(SHOTS, `${name}.wav`), 2);
      wavs.set(name, [0, 1].map((c) => Float32Array.from({ length: x.length / 2 }, (_, i) => x[i * 2 + c]))); // prettier-ignore
    }
    return wavs.get(name);
  },
  mono = (name) => {
    const [l, r] = wav(name);
    return l.map((v, i) => (v + r[i]) / 2);
  },
  // where things are at a moment of a shot, also a little before it begins and after it ends
  place = (name, get) => {
    const l = log(name);
    return (t) => {
      const f = t * 30 - 1,
        i = clamp(Math.floor(f), 0, l.length - 2),
        a = get(l[i]),
        b = get(l[i + 1]);
      return a.map((v, k) => v + (b[k] - v) * (f - i));
    };
  },
  RING = 0.1;
// A cut as it sounds from the seat or right beside the car: as the game plays it
const inside = (c, db, { name = c.name, from = c.from, by = () => 1, wet = 0.06 } = {}) => {
  const long = c.z - c.t + (c.dark ? 0 : RING),
    ears = wav(name).map((x) => shape(part(x, from, long, 0.006, c.dark ? 0.003 : RING), by));
  both(at(ears, db), c.t, 1, wet);
};
// A cut as it sounds from where the lens stands. x: another sound than the car's own; second: the other car; near: metres at which it is not louder any more; by: louder and softer, by the time of the shot
const heard = (
  c,
  db,
  { x, second = false, near = 4, far = 0.9, air = 45, wide = 0.8, by = () => 1, wet = 0.12, before = 0 } = {},
) => {
  // prettier-ignore
  const src = x ?? mono(c.name + (second ? '-2' : '')),
    car = place(c.name, second ? (l) => [l.other[0], l.cam[1], l.other[1]] : (l) => [l.x, l.y + 0.5, l.z]),
    lens = place(c.name, (l) => l.cam),
    from = c.from - before,
    long = c.z - c.t + before + (c.dark ? 0 : RING),
    n = Math.round(long * RATE),
    L = new Float32Array(n),
    R = new Float32Array(n),
    STEPS = 64;
  let y = 0,
    z = 0,
    last;
  for (let i = 0; i <= n; i += STEPS) {
    const t = from + i / RATE,
      ear = lens(t);
    let te = t,
      p,
      r;
    for (let k = 0; k < 6; k++) {
      p = car(te);
      r = Math.hypot(p[0] - ear[0], p[1] - ear[1], p[2] - ear[2]);
      te = t - r / 343;
    }
    const q = car(te + 0.05),
      go = [q[0] - p[0], q[2] - p[2]],
      v = Math.hypot(...go) || 1,
      // the exhaust is behind: a little louder and brighter once the car has passed
      back = v > 0.1 ? (go[0] * (p[0] - ear[0]) + go[1] * (p[2] - ear[2])) / v / Math.max(r, 1) : 0,
      side = ((p[0] - ear[0]) * ear[3] + (p[1] - ear[1]) * ear[4] + (p[2] - ear[2]) * ear[5]) / Math.max(r, 2.5),
      now = {
        s: Math.abs(te) * RATE,
        g: (near / Math.max(r, near)) ** far * (1 + 0.18 * back) * by(t),
        a: 1 - Math.exp((-TAU * (1300 + (12500 + 2500 * back) * Math.exp(-Math.max(0, r - near) / air))) / RATE),
        p: (clamp(side * wide, -1, 1) + 1) * (Math.PI / 4),
      };
    last ??= now;
    for (let k = 0; k < STEPS && i + k < n; k++) {
      const u = k / STEPS,
        s = last.s + (now.s - last.s) * u,
        j = Math.floor(s),
        w = (src[j] ?? 0) * (1 - s + j) + (src[j + 1] ?? 0) * (s - j),
        a = last.a + (now.a - last.a) * u,
        g = last.g + (now.g - last.g) * u,
        pan = last.p + (now.p - last.p) * u,
        o = i + k,
        edge = Math.min(1, o / (before ? 0.3 * RATE : 150), (n - o) / ((c.dark ? 0.003 : RING) * RATE));
      y += a * (w - y);
      z += a * (y - z);
      L[o] = z * g * edge * Math.cos(pan) * 1.414;
      R[o] = z * g * edge * Math.sin(pan) * 1.414;
    }
    last = now;
  }
  both(at([L, R], db), c.t - before, 1, wet);
};
// tyres and air on a wet road, for whatever comes past fast
const RUSH = (() => {
    const n = noise(12),
      a = ring(n, 900, 0.6),
      b = ring(n, 3200, 0.7),
      c = low(low(n.slice(), 140), 140);
    return n.map((_, i) => a[i] * 0.5 + b[i] * 0.35 + c[i] * 1.6);
  })(),
  rush = (c, db, more = {}) => heard(c, db, { x: RUSH, near: 3, far: 1.15, ...more });

// ---- one o'clock at night
{
  // the quiet syllables are brought closer, the loud ones held
  const line = pcm(path.join(ROOT, 'public/music/one-to-four.mp3'), 1, '-ss', '136.6', '-t', '3.1');
  let e = 0;
  const say = high(part(line, 0.27, 2.75, 0.05, 0.1), 90).map((v) => {
    e = Math.max(Math.abs(v), e * 0.9993);
    return Math.tanh((v * 4.2) / (1 + 3.2 * e)) * 0.95;
  });
  M.add(at([say], -6)[0], 0.27, 1, 0, 0.05);
}

// ---- the strokes at the end of each black, every one heavier than the one before, and the roll they run into
const CANE = (() => {
    const x = load('thane-open.mp3'),
      top = high(x.slice(), 3000);
    return high(high(x.slice(), 85), 85).map((v, i) => (v + top[i]) * 1.5);
  })(),
  BOOM = strokes('thane-a.mp3', 10).map((b) => high(low(low(b, 1300), 1300), 90).map((v) => v * 1.5)),
  CANES = [[5.795, 0.29], [4.047, 0.29], [9.917, 0.32], [7.497, 0.28], [8.317, 0.25]], // prettier-ignore
  cane = (t, i, v, players = 1, wet = 0.5) => {
    for (let k = 0; k < players; k++) {
      const [a, long] = CANES[(i * 2 + k) % 5];
      M.add(part(CANE, a, long, 0.002, 0.12), t + k * 0.011, v * (k ? 0.6 : 1), [0, -0.6, 0.6][k], wet);
    }
  },
  boom = (t, i, v, wet = 0.4) => M.add(BOOM[i % 10], t, v, 0, wet),
  // the big blow: a deep fall and all the dhols at once
  blow = (t, v, long = 2.2, wet = 0.55) => {
    const b = make(long);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      const s = i / RATE;
      p += (TAU * (38 + 70 * Math.exp(-s * 5))) / RATE;
      b[i] = Math.tanh(1.6 * Math.sin(p)) * Math.min(1, i / 60) * Math.exp(-s * (3.4 / long));
    }
    M.add(b, t, 0.5 * v, 0, 0.1);
    for (const [i, k] of [[0, -0.35], [3, 0.35], [6, 0]]) M.add(BOOM[i], t + i * 0.004, 0.85 * v, k, wet); // prettier-ignore
    M.add(
      low(high(noise(long), 500), 5200).map((q, i) => q * Math.exp((-i / RATE) * 4.5) * Math.min(1, i / 90)),
      t,
      0.12 * v,
      0,
      0.6,
    );
  };
// Trailers let one high note of a piano ring over each cut, always after the same time. Here it is a stroke of the tasha, and what rings is the bell that counts the drummers in on the same recording.
// The five of them are the first five notes of the tune, so that the music answers a question asked long before
const TOLL = high(high(part(load('thane-open.mp3'), 1.145, 0.85, 0.001, 0.4), 700), 700),
  toll = (t, k, v, wet = 0.7) => {
    // its loudest tone lies at 2060 Hz, a little under a Sa
    const f = (2 ** (k / 12) * SA * 16) / 2060,
      b = Float32Array.from({ length: Math.floor(TOLL.length / f) }, (_, i) => { const s = i * f, j = Math.floor(s); return TOLL[j] * (1 - s + j) + (TOLL[j + 1] ?? 0) * (s - j); }), // prettier-ignore
      // under it the same note two octaves down, as soft as the string of a piano
      deep = make(2.6);
    for (let i = 0; i < deep.length; i++) {
      const s = i / RATE,
        w = TAU * SA * 4 * 2 ** (k / 12) * s;
      deep[i] = (Math.sin(w) * Math.exp(-s / 0.9) + 0.4 * Math.sin(2.003 * w) * Math.exp(-s / 0.5) + 0.16 * Math.sin(3.01 * w) * Math.exp(-s / 0.25)) * Math.min(1, i / 120, (deep.length - i) / 9000); // prettier-ignore
    }
    M.add(at([b], -15)[0], t, v, 0.12, wet);
    M.add(at([deep], -21)[0], t, v, -0.12, wet);
  },
  // it comes back from the houses, each time softer and darker, until the car has the street for itself
  echo = (x, t, v) => [0.375, 0.75, 1.125, 1.5].forEach((d, i) => M.add(low(x.slice(), 4200 / (i + 1)), t + d, v * 0.4 ** (i + 1), i % 2 ? 0.6 : -0.6, 0.6)), // prettier-ignore
  ping = (beat, i, k, v, players) => {
    const t = beat * BEAT,
      [a, long] = CANES[(i * 2) % 5];
    cane(t, i, v, players, 0.55);
    echo(part(CANE, a, long, 0.002, 0.12), t, v);
    toll(t, k, 0.75 + 0.06 * i);
  },
  OPEN = RUN.filter((c) => c.name && c.b < DROP);
if (OPEN.length !== 5) throw Error('The opening has five strokes, one for each of its shots.');
for (const [i, k] of [0, 0, 3, 1, 0].entries()) {
  const b = OPEN[i].b;
  ping(b, i, k, [0.66, 1.3, 1.1, 0.9, 0.95][i], 1 + Math.min(2, i >> 1)); // the recorded strokes are not equally strong: measured, each cut is a little louder than the last
  if (i) boom(b * BEAT, i, 0.3 + 0.13 * i, 0.5);
  if (i > 1) blow(b * BEAT, 0.12 * i, 1 + 0.3 * i);
}
// From the third shot on a heart beats under the car, once a second, and a little nearer in each
const heart = (t, v) => {
  const b = make(0.42);
  let p = 0;
  for (let i = 0; i < b.length; i++) {
    const s = i / RATE;
    p += (TAU * (54 + 40 * Math.exp(-s / 0.02))) / RATE;
    b[i] = Math.tanh(2.2 * Math.sin(p)) * Math.exp(-s / 0.11) * Math.min(1, i / 60, (b.length - i) / 900);
  }
  M.add(b, t, v, 0, 0.12);
};
for (const [i, v] of [[2, 0.2], [3, 0.3]]) for (const b of [2, 4]) heart((OPEN[i].b + b) * BEAT, v); // prettier-ignore
// The last of them runs into the music. The group from Thane begins just like that: the tasha rolls alone, stops for a third of a second, and then all the dhols come in at once. So this is their own roll up to their own stop, from soft to loud and a little faster all the time.
// Single dhols fall in, on the accents of the tasha and nowhere else: first on the hard ones, in the end on each. Wind and a tone climb with it, and the deep end goes away. On the last picture everything is cut off at once
{
  const c = OPEN[4],
    t = (b) => (c.b + b) * BEAT,
    long = c.z - c.t,
    n = Math.round(long * RATE),
    from = 10.02 - long,
    // the seconds of the recording by the seconds of the film: from 0.85 of its speed to 1.3
    where = (s) => from + 0.85 * s + (0.45 * s ** 3) / (3 * long * long),
    roll = glide(CANE, (s) => Math.round(where(s) * RATE), n),
    HOP = Math.round(0.005 * RATE),
    // where a stick lands: suddenly much louder than just before
    e = Array.from({ length: Math.floor(n / HOP) }, (_, i) => { let q = 0; for (let k = i * HOP; k < (i + 1) * HOP; k++) q += roll[k] ** 2; return Math.sqrt(q / HOP); }), // prettier-ignore
    up = e.map((v, i) => v - Math.min(...e.slice(Math.max(0, i - 6), i + 1))),
    hits = up.map((v, i) => [i * 0.005, v]).filter(([, v], i) => v > 0.02 && v === Math.max(...up.slice(Math.max(0, i - 14), i + 15))), // prettier-ignore
    hard = hits.map((h) => h[1]).sort((p, q) => q - p);
  M.add(roll.map((v, i) => v * 1.2 * (0.05 + 0.95 * (i / n) ** 1.5) * Math.min(1, i / 9000, (n - i) / 60)), c.t, 1, 0, 0.25); // prettier-ignore
  let k = 0;
  for (const [s, v] of hits) {
    const u = s / long;
    if (u < 0.12 || v < hard[Math.min(hard.length - 1, Math.floor(hard.length * (0.25 + 0.75 * u * u)))]) continue;
    boom(c.t + s, k, 0.3 + 0.55 * u, 0.25);
    if (u > 0.6) cane(c.t + s, k, 0.35 * u, 2, 0.2);
    k++;
  }
  console.log(`the roll: ${hits.length} strokes of the tasha, ${k} dhols with it`);
  M.add(rise(long - 0.5), t(1), 0.85, 0, 0.12);
  for (const [ear, off] of [
    [-0.7, 1],
    [0.7, 1.006],
  ]) {
    const m = Math.round((long - 0.5) * RATE),
      b = make(long - 0.5);
    let p = 0;
    for (let i = 0; i < m; i++) {
      const k = i / m;
      p = (p + (SA * off * 2 ** (2 * k * k)) / RATE) % 1;
      b[i] = (p * 2 - 1 + ((p * 1.5) % 1) - 0.5) * k * k;
    }
    M.add(low(low(high(b, 260), 2600), 5200), t(1), 0.16, ear, 0.25);
  }
}
// Then nothing. Half a second before the music the drum of the drop is heard backwards, and just before it nothing once more
const BREATH = DROP * BEAT - 0.5,
  STILL = 0.08;
{
  const n = Math.round((0.5 - STILL) * RATE),
    back = zanj(0.9).slice(0, n).reverse(),
    drum = low(high(BOOM[0].slice(), 60), 900).reverse();
  M.add(
    back.map((v, i) => v * (i / n) ** 1.4 * Math.min(1, (n - i) / 80)),
    BREATH,
    0.75,
    0,
    0.12,
  );
  M.add(drum, DROP * BEAT - STILL - drum.length / RATE, 0.8, 0, 0.1);
}

// ---- small things made of noise: a click, a relay, a bang in the exhaust
const click = (f, long = 0.012, q = 3) => {
    const b = ring(noise(long * 6), f, q);
    return b.map((v, i) => v * Math.exp(-i / RATE / long) * 2.2);
  },
  // a key in its lock: two clicks and the little spring between them
  key = (t, v) => {
    M.add(click(2300, 0.006), t, 0.5 * v, 0.1, 0.25);
    M.add(click(3900, 0.004, 5), t + 0.018, 0.35 * v, 0.1, 0.2);
    M.add(click(1250, 0.012), t + 0.052, 0.7 * v, 0.1, 0.25);
    M.add(click(340, 0.016, 2), t + 0.053, 0.8 * v, 0.1, 0.2);
  },
  thump = (f, long) => {
    const b = make(long * 5);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      p += (TAU * f * (1 + 0.9 * Math.exp(-t / 0.012))) / RATE;
      b[i] = Math.sin(p) * Math.exp(-t / long) * Math.min(1, i / 40, (b.length - i) / 200);
    }
    return b;
  },
  pop = (t, v, pan = 0) => {
    const f = rnd(150, 230),
      n = noise(0.16),
      a = ring(n, f, 1.2),
      c = ring(n, f * 6.5, 0.8);
    cars.add(n.map((_, i) => Math.tanh((a[i] * 3.2 + c[i] * 1.6) * Math.exp(-i / RATE / 0.02) * 2.2) * Math.min(1, i / 20)), t, 0.5 * v, pan, 0.45); // prettier-ignore
    cars.add(thump(95, 0.03), t, 0.45 * v, pan, 0.2);
  },
  // what comes back from the houses across the road
  street = (b, t, v) => {
    [[0.023, -0.7, 0.3], [0.037, 0.8, 0.24], [0.061, -0.9, 0.18], [0.089, 0.6, 0.14]].forEach(([d, pan, g]) => cars.add(low(b.slice(), 2600), t + d, v * g, pan, 0.25)); // prettier-ignore
  };

// ---- the key is turned: a real starter that labours, a real engine that catches, and under it our own
{
  const c = cut('start'),
    film = (s) => c.t + s - c.from,
    CATCH = 1.45,
    FAST = 1.1255; // so that each push of the starter falls on the moment when the lamps are dimmest
  key(film(0.1), 0.8);
  M.add(thump(120, 0.035), film(0.13), 0.55, 0, 0.2);
  const raw = pcm(path.join(HERE, 'starter.mp3'), 1),
    n = Math.round((CATCH - 0.12) * RATE);
  let e = 0;
  const crank = low(high(high(Float32Array.from({ length: n }, (_, i) => { const s = 0.0428 * RATE + i * FAST, j = Math.floor(s); return (raw[j] ?? 0) * (1 - s + j) + (raw[j + 1] ?? 0) * (s - j); }), 75), 75), 6500).map((v) => { e = Math.max(Math.abs(v), e * 0.9996); return Math.tanh((v * 3) / (0.25 + e)) * Math.min(1, 1); }), // prettier-ignore
    starter = at([shape(crank, (t) => Math.min(1, t / 0.01, (n / RATE - t) / 0.03))], -15)[0];
  cars.add(starter, film(0.12), 1, 0, 0.12);
  street(starter, film(0.12), 0.7);
  for (let k = 0; 0.1442 + k / 5.2 < CATCH; k++) cars.add(thump(58, 0.045), film(0.1442 + k / 5.2), 0.22, 0, 0.05);
  // the first strokes come one by one, then it flares up
  const real = low(high(pcm(path.join(HERE, 'catch.mp3'), 1), 45), 9000),
    left = c.z - film(CATCH - 0.03),
    fire = at([part(real, 0.02, left, 0.004, 0.003)], -10)[0];
  cars.add(fire, film(CATCH - 0.03), 1, 0, 0.15);
  street(fire, film(CATCH - 0.03), 0.8);
  cars.add(
    low(fire.slice(), 130).map((v) => Math.tanh(v * 7) * 0.3),
    film(CATCH - 0.03),
    1,
    0,
    0.02,
  );
  const own = wav('start').map((x) => part(x, CATCH, c.z - film(CATCH), 0.12, 0.003));
  both(at(own, -14), film(CATCH), 1, 0.1);
}
// the first time it revs: the brakes hold, the engine climbs, and the rear tyres scream louder and louder until it may go
{
  const c = cut('launch'),
    l = log('launch'),
    rpm = (t) => {
      const f = clamp(t * 30 - 1, 0, l.length - 2),
        i = Math.floor(f);
      return l[i].rpm + (l[i + 1].rpm - l[i].rpm) * (f - i);
    },
    // which way the revs go: lifting the foot makes it quiet at once
    lift = (t) => (rpm(t + 0.05) - rpm(t - 0.05) < -250 && t < 1.7 ? 0.5 : 1),
    soft = Float32Array.from({ length: 700 }, (_, i) => { let s = 0; for (let k = -4; k <= 4; k++) s += lift(i / 200 + k / 200); return s / 9; }), // prettier-ignore
    power = (t) => clamp(rpm(t) / 7000, 0.12, 1.1) ** 1.25 * (soft[Math.round(t * 200)] ?? 1);
  heard(c, -11.5, { x: grit(mono('launch-engine')), by: power, near: 3 });
  const deep = low(low(mono('launch-engine'), 170), 170).map((v) => Math.tanh(v * 9) * 0.4);
  heard(c, -18, { x: deep, by: power, near: 3 });
  heard(c, -12, {
    x: mono('launch-tyres'),
    near: 3,
    by: (t) => curve([[0, 0], [0.38, 0.05], [0.7, 0.45], [1.1, 0.6], [1.75, 1], [2.2, 0.9], [3, 0.7]], t), // prettier-ignore
  });
  for (const [t, v] of [[0.21, 0.6], [0.27, 0.8], [0.33, 0.5], [0.68, 0.8], [0.76, 0.6], [1.17, 0.9], [1.24, 0.6], [1.32, 0.9], [1.86, 1]]) pop(c.t + t, v, 0.15); // prettier-ignore
  rush(c, -24, { by: (t) => clamp((t - 1.8) / 0.8) });
}
// it falls from above the trees to the bumper, and the sound with it
heard(cut('drone'), -11, { x: grit(mono('drone')), near: 8, far: 0.8, wide: 0.6, wet: 0.2 });
rush(cut('drone'), -19, { near: 8, wet: 0.2 });
inside(cut('cabin'), -10.5);
// it comes nearer, and its tail breaks out on the way into the roll. The low end is taken from the engine meanwhile, so that it can come back with the music
{
  const c = cut('come'),
    // from the second beat to the last
    k = (t) => clamp((t - c.from - 0.8) / (c.z - c.t - 1)),
    thin = (x) => { const y = high(high(x.slice(), 420), 420); return x.map((v, i) => { const q = k(i / RATE); return v * (1 - q) + y[i] * q * 1.25; }); }; // prettier-ignore
  heard(c, -11, { x: thin(mono('come-engine')), near: 5, wet: 0.2 });
  heard(c, -10.5, {
    x: thin(mono('come-tyres')),
    near: 5,
    wet: 0.25,
    by: (t) => curve([[0.3, 0], [1.2, 0.12], [2.1, 0.7], [2.3, 1], [3.4, 1]], t), // prettier-ignore
  });
  rush(c, -20, { near: 5 });
}

// ---- the music: the group from Thane at its own tempo, a bass that slides, and the tune on a bell in Bhairavi
const LEAD = 0.06,
  BARS = END / 4 + 1,
  FIRST = DROP / 4,
  AGAIN = RACE / 4,
  STOP = PAN / 4,
  TAKE = passage('thane-b.mp3', 119, 120, 1, 92, LEAD),
  LATE = feel(TAKE, 120, 92, LEAD),
  HITS = played(TAKE, LEAD).filter(([, v]) => v > 0.4),
  // which bar of the recording plays in which bar of the film
  FROM = Array(Math.ceil(BARS)).fill(null);
for (let i = FIRST; i < OFF / 4; i++) FROM[i] = 14 + i - FIRST;
for (let i = AGAIN; i < STOP; i++) FROM[i] = 4 + i - AGAIN;
// the group does not play like a clock, and everything else follows it
const live = (t) => {
    const b = Math.max(0, t / BEAT),
      k = Math.floor(b),
      l = (q) => (FROM[Math.floor(q / 4)] == null ? 0 : (LATE[FROM[Math.floor(q / 4)] * 4 + (q % 4)] ?? 0));
    return t + l(k) * (1 - b + k) + l(k + 1) * (b - k);
  },
  kicks = [],
  thud = (t, v = 1) => {
    drums.add(kick(50, 0.13, 3.2), live(t), 0.56 * v, 0, 0.01);
    kicks.push(live(t));
  };
{
  const top = high(TAKE.slice(), 3000),
    body = high(high(TAKE.slice(), 85), 85),
    group = (bar, bars) => {
      const a = Math.round((FROM[bar] * BAR + LEAD - 0.004) * RATE),
        n = Math.round(bars * BAR * RATE),
        b = Float32Array.from({ length: n }, (_, i) => (body[a + i] + top[a + i]) * 3 * Math.min(1, i / 150, (n - i) / 300)); // prettier-ignore
      drums.add(b, bar * BAR - 0.004, 0.74, 0, 0.18);
      drums.add(b, bar * BAR + 0.013, 0.2, -1, 0);
      drums.add(b, bar * BAR + 0.013, -0.2, 1, 0);
      for (const [t, k] of HITS)
        if (t >= FROM[bar] * BAR - 0.04 && t < (FROM[bar] + bars) * BAR - 0.04) {
          const to = (bar - FROM[bar]) * BAR + t;
          drums.add(BOOM[Math.round(t * 1000) % 10], to, 0.5 * k, 0, 0.1);
          drums.add(dhol(), to, 0.14 * k, 0, 0.1);
        }
    };
  group(FIRST, OFF / 4 - FIRST);
  group(AGAIN, STOP - AGAIN);
}
const S = 0,
  r = 1,
  g = 3,
  m = 5,
  P = 7,
  d = 8,
  n = 10,
  // [half tones, sixteenths], three and three and two
  TUNE = [
    [[S, 3], [S, 3], [g, 2], [r, 3], [S, 3], [n - 12, 2]],
    [[S, 3], [S, 3], [m, 2], [g, 3], [r, 3], [S, 2]],
    [[P, 3], [P, 3], [d, 2], [P, 3], [m, 3], [g, 2]],
    [[m, 3], [g, 3], [r, 2], [g, 2], [r, 2], [S, 2], [n - 12, 2]],
  ], // prettier-ignore
  // [sixteenth, half tones, sixteenths, slides to]
  BASS = [
    [[0, S, 6], [6, S, 4, g], [11, r, 5, S]],
    [[0, S, 6], [6, S, 4, m], [11, g, 5, r]],
    [[0, d - 12, 3], [3, d - 12, 3], [6, d - 12, 2], [8, d - 12, 3], [11, n - 12, 5]],
    [[0, n - 12, 3], [3, n - 12, 3], [6, r, 2], [8, r, 3], [11, g, 5, r]],
  ], // prettier-ignore
  CHORDS = [[S - 12, S, g, P], [S - 12, S, g, P], [d - 24, d - 12, S, g], [n - 24, n - 12, r, m]], // prettier-ignore
  // two tones that do not fit each other, as metal does
  bell = (f, s = 0.42) => {
    const b = make(s);
    let p = 0,
      q = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE;
      p = (p + f / RATE) % 1;
      q = (q + (f * 1.4815) / RATE) % 1;
      b[i] =
        ((p < 0.5 ? 1 : -1) + (q < 0.5 ? 0.8 : -0.8)) *
        (0.65 * Math.exp(-t / 0.035) + 0.35 * Math.exp(-t / 0.16)) *
        Math.min(1, (b.length - i) / 800);
    }
    const c = ring(b, f * 2.6, 0.8);
    return b.map((v, i) => Math.tanh((v * 0.35 + c[i]) * 1.8) * 0.5);
  },
  sub = (f, s, to = f) => {
    const b = make(s);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      const t = i / RATE,
        u = Math.max(0, (t / s - 0.55) / 0.45);
      p += (TAU * (f * (to / f) ** u + 60 * Math.exp(-t / 0.02))) / RATE;
      b[i] =
        (Math.tanh(Math.sin(p) * 4) * 0.55 + Math.tanh(Math.sin(p * 2) * 2) * 0.16) *
        Math.min(1, i / 90, (b.length - i) / 700) *
        Math.exp(-t / 1.4);
    }
    return low(b, 1900);
  },
  wide = (f, t, v, wet) => {
    tune.add(f(0), t, v, -0.75, wet);
    tune.add(f(1), t, v, 0.75, wet);
  },
  crowd = (t, v) => {
    drums.add(shout(195, [650, 1150, 2500], 0.27), t, 1.2 * v, -0.4, 0.35);
    drums.add(shout(220, [650, 1150, 2500], 0.27), t + 0.012, 1.05 * v, 0.4, 0.35);
    drums.add(shout(148, [600, 1000, 2400], 0.29), t + 0.021, 0.9 * v, 0, 0.35);
  },
  play = (bar, i, second) => {
    const t = bar * BAR,
      to = (s) => live(t + s * STEP);
    let s = 0;
    for (const [k, long] of TUNE[i]) {
      tune.add(bell(hz(k, SA * 4)), to(s), 0.5, -0.12, 0.25);
      tune.add(bell(hz(k, SA * 2)), to(s), 0.3, 0.2, 0.15);
      if (second) tune.add(bell(hz(k, SA * 8), 0.2), to(s), 0.12, 0.35, 0.3);
      s += long;
    }
    for (const [s, k, long, end] of BASS[i])
      tune.add(sub(hz(k, SA / 2), long * STEP * 0.98, hz(end ?? k, SA / 2)), to(s), 0.5, 0, 0.02);
    for (let s = 0; s < 16; s++) drums.add(hat(0.025), to(s), s % 4 === 2 ? 0.26 : 0.13, 0.4, 0.04);
  },
  // the street runs: a kick on every beat
  run = (bar, i, { second = false, horns = false } = {}) => {
    const t = bar * BAR,
      to = (s) => live(t + s * STEP);
    for (let b = 0; b < 4; b++) {
      thud(t + b * BEAT);
      drums.add(hat(0.08), to(b * 4 + 2), 0.32, -0.2, 0.05);
      if (b % 2) drums.add(clap(), to(b * 4), 1, 0, 0.2);
      else drums.add(zanj(0.25), to(b * 4 + 2), 0.45, -0.45, 0.2);
    }
    for (const s of [2, 5, 10, 13]) wide((ear) => stab(CHORDS[i], SA * 2, STEP * 1.6, { ear }), to(s), second ? 0.3 : 0.2, 0.25); // prettier-ignore
    if (second) for (const s of [2, 6, 10, 14]) tune.add(growl(hz(CHORDS[i][1], SA / 2), STEP * 1.25, 1.7), to(s), 0.24, 0, 0); // prettier-ignore
    if (horns) {
      const l = TUNE[i].map(([k, long]) => [k, long * STEP]);
      tune.add(tutari(SA, l), to(0), 0.3, -0.2, 0.3);
      tune.add(tutari(SA * 1.005, l), to(0) + 0.015, 0.2, 0.4, 0.3);
      wide((ear) => strings(CHORDS[i], SA, BAR, ear), to(0), 0.26, 0.3);
    }
  };
// the first bar round the statue has half as many kicks, because the blow needs room. Then it runs
{
  const t = FIRST * BAR;
  play(FIRST, 0, true);
  for (const s of [0, 6, 11, 14]) thud(t + s * STEP, s ? 0.85 : 1.2);
  drums.add(clap(), live(t + 2 * BEAT), 1.25, 0, 0.45);
  for (const [b, i] of [[0, 7], [0, 2], [2, 7], [3.5, 5]]) drums.add(BOOM[i], live(t + b * BEAT), 0.75, 0, 0.4); // prettier-ignore
  crowd(live(t + 3 * BEAT), 0.8);
}
for (let i = 1; i < 6; i++) {
  play(FIRST + i, i % 4, i > 3);
  run(FIRST + i, i % 4, { horns: i > 3 });
  if (i % 2) crowd(live((FIRST + i) * BAR + 3 * BEAT), 0.75);
}
// the blow they have waited for: deeper and longer than all before it, and the horns call once
blow(DROP * BEAT, 1.5, 3);
{
  // the moment when all the dhols of the group come in, as it was played
  const x = high(high(load('thane-open.mp3'), 38), 38),
    i = x.findIndex((v, k) => k > 10.4 * RATE && Math.abs(v) > 0.25) - 60;
  drums.add(part(x, i / RATE, 0.62, 0.001, 0.3), DROP * BEAT, 0.95, 0, 0.3);
}
toll(DROP * BEAT, 0, 1.1);
toll(DROP * BEAT, 7, 0.7);
tune.add(tutari(SA, [[S, 0.75], [P, 1.1]]), DROP * BEAT, 0.42, -0.2, 0.45); // prettier-ignore
tune.add(tutari(SA * 1.005, [[S, 0.75], [P, 1.1]]), DROP * BEAT + 0.015, 0.3, 0.4, 0.45); // prettier-ignore
M.add(zanj(0.9), DROP * BEAT, 0.7, 0, 0.5);
M.add(zanj(0.9), (DROP + 4) * BEAT, 0.4, 0.2, 0.4);
boom(live((DROP + 4) * BEAT), 3, 0.7);
// the race
for (let i = 0; i < 4; i++) {
  play(AGAIN + i, i, true);
  run(AGAIN + i, i, { second: true, horns: true });
  for (const b of i % 2 ? [2, 3] : [3]) crowd(live((AGAIN + i) * BAR + b * BEAT), 0.85);
}
{
  // the last bar holds its breath: the kicks run ever closer together, and one stroke ends it
  const t = (AGAIN + 4) * BAR;
  play(AGAIN + 4, 3, true);
  for (const s of [0, 4, 8, 10, 12, 13, 14, 15]) thud(t + s * STEP, 0.85);
  for (const s of [4, 10, 12, 13, 14, 15]) drums.add(clap(), live(t + s * STEP), 0.6 + s * 0.03, 0, 0.2);
  wide((ear) => strings(CHORDS[3], SA, BAR, ear), t, 0.36, 0.3);
  tune.add(rise(BAR), t, 0.55, 0, 0.15);
}
blow(RACE * BEAT, 1.15);
M.add(zanj(0.9), RACE * BEAT, 0.6, 0, 0.5);
crowd(RACE * BEAT, 0.7);
for (const k of ['l', 'r', 'room']) tune[k].set(high(tune[k].slice(), 42));
tune.duck(kicks, 0.45, 0.1);

// ---- the cars under the music
{
  const c = cut('ring');
  heard(c, -16, { x: mono('ring-engine'), near: 20, wide: 0.6 });
  heard(c, -14, { x: mono('ring-tyres'), near: 20, wide: 0.6 });
}
heard(cut('slide'), -16, { x: mono('slide-engine'), near: 12, wide: 0.7 });
heard(cut('slide'), -14, { x: mono('slide-tyres'), near: 12, wide: 0.7 });
heard(cut('zed'), -15, { near: 20, wide: 0.7 });
rush(cut('zed'), -22, { near: 20 });
heard(cut('arches'), -13, { near: 10, wet: 0.35 });
rush(cut('arches'), -18, { near: 10, wet: 0.3 });
heard(cut('neon'), -14);
heard(cut('nose'), -14, { near: 3 });
inside(cut('stop'), -12);

// ---- everything is off, and it rains
{
  const c = cut('dark'),
    film = (s) => c.t + s - c.from,
    from = OFF * BEAT,
    long = RACE * BEAT - from,
    fall = (s) => clamp((s + 0.02) / 0.35) * clamp((long - s) / 0.05),
    // a thin rain, not the same in both ears, and drops on the bonnet
    wet = () => {
      const n = noise(long + 0.1),
        a = high(low(n.slice(), 7500), 1800),
        b = ring(noise(long + 0.1), 520, 0.5);
      return shape(a, fall).map((v, i) => v * 0.6 + b[i] * 0.22 * fall(i / RATE));
    };
  both(at([wet(), wet()], -23), from, 1, 0.1, M);
  for (let t = from + 0.15; t < RACE * BEAT - 0.1; t += rnd(0.035, 0.16)) {
    if (rnd(1) < 0.45) M.add(drip(rnd(700, 1900)), t, rnd(0.05, 0.16), rnd(-0.9, 0.9), 0.3);
    else M.add(click(rnd(1100, 2900), 0.006, 6), t, rnd(0.03, 0.1), rnd(-0.6, 0.3), 0.15);
  }
  key(from + 0.02, 0.9);
  // the metal cools down
  for (const [t, v] of [[0.62, 1], [0.95, 0.7], [1.42, 0.9], [2.05, 0.5], [2.18, 0.6]]) M.add(click(3350 + 500 * v, 0.012, 14), from + t, 0.2 * v, -0.35, 0.3); // prettier-ignore
  // something idles in the dark behind it
  heard(c, -18, { x: grit(high(mono('dark-2'), 120), 0.9), second: true, near: 10, air: 22, by: (t) => curve([[0.45, 0], [1.4, 0.5], [2.6, 0.75], [2.85, 1], [3.9, 1]], t) }); // prettier-ignore
  // half, off, on
  M.add(click(1900, 0.006), film(2.6), 0.5, 0.25, 0.3);
  boom(film(2.6), 1, 0.35, 0.6);
  M.add(click(1700, 0.007), film(2.8), 0.7, 0.25, 0.3);
  blow(film(2.8), 0.5, 1);
  // and the purple one answers
  const raw = pcm(path.join(HERE, 'starter.mp3'), 1),
    turn = at([low(high(part(raw, 0.24, 0.42, 0.006, 0.02), 80), 7000)], -14)[0],
    real = at([low(high(part(pcm(path.join(HERE, 'catch.mp3'), 1), 0.3, 0.55, 0.01, 0.3), 45), 9000)], -13)[0];
  cars.add(turn, film(2.98), 1, -0.3, 0.15);
  street(turn, film(2.98), 0.7);
  cars.add(real, film(3.38), 1, -0.3, 0.2);
  M.add(click(2100, 0.006), film(3.4), 0.5, -0.3, 0.3);
  heard({ ...c, from: 3.4, t: film(3.4), dark: false }, -9.5, { near: 4, wet: 0.2, by: (t) => curve([[3.4, 0.5], [3.62, 0.55], [3.95, 1]], t) }); // prettier-ignore
  // the dipper, with the horn, as Maval drivers do
  const peep = [0, 1].map((k) => part(wav('face')[k], 0.13, 0.2, 0.006, 0.07));
  both(at(peep, -17), film(3.7), 1, 0.3);
  M.add(rise(film(3.98) - film(2.85)), film(2.85), 0.42, 0, 0.2);
}

// the dipper of the Maval in the shot from above: the relay is heard with each flash
for (const [beat, shot, from] of CUTS)
  if (shot === 'sky')
    for (const t of [1.1, 1.21, 1.35, 1.46]) M.add(click(1800, 0.007), beat * BEAT + t - from, 0.8, 0.25, 0.2);
// ---- the race
{
  const c = cut('off');
  heard(c, -13.5, { x: mono('off-engine'), near: 4 });
  heard(c, -14, { x: mono('off-tyres'), near: 4 });
  heard(c, -15, { second: true, near: 4 });
}
heard(cut('front'), -14);
heard(cut('front'), -15.5, { second: true });
inside(cut('needle'), -13.5);
heard(cut('flank'), -14);
heard(cut('flank'), -15, { second: true });
inside(cut('behind'), -13.5);
inside(cut('behind'), -17, { name: 'behind-2' });
{
  // the horn with the dipper there too: the log knows when
  const c = cut('behind'),
    k = log('behind').findIndex((l) => l.horn);
  if (k > 0 && k / 30 > c.from && k / 30 - c.from < c.z - c.t)
    both(at([0, 1].map((e) => part(wav('face')[e], 0.13, 0.2, 0.006, 0.07)), -15), c.t + k / 30 - c.from, 1, 0.2); // prettier-ignore
}
heard(cut('sky'), -14, { near: 14, wide: 0.6 });
heard(cut('sky'), -15, { second: true, near: 14, wide: 0.6 });
rush(cut('sky'), -20, { near: 14 });
heard(cut('past'), -14, { wet: 0.3 });
heard(cut('past'), -13, { second: true, wet: 0.3 });
rush(cut('past'), -17, { second: true });
heard(cut('split'), -11, { near: 3 });
heard(cut('split'), -11, { second: true, near: 3 });
rush(cut('split'), -14);
heard(cut('tyre'), -11.5, { near: 3 });

// ---- one stroke stops the music, and the two are heard from where the lens stands
blow(PAN * BEAT, 0.65, 1.1);
cane(PAN * BEAT, 2, 0.95, 3, 0.5);
{
  const c = cut('race'),
    end = END * BEAT - c.t,
    gone = (t) => clamp((6 - t) / 1.7);
  heard(c, -8, { x: grit(mono('race'), 0.8), by: gone, wet: 0.22, wide: 0.9 });
  heard(c, -9, { x: grit(mono('race-2'), 0.6), second: true, near: 4, by: gone, wet: 0.22, wide: 0.9 });
  rush(c, -14, { by: gone, wide: 0.9 });
  rush(c, -14.5, { second: true, by: gone, wide: 0.9 });
  // the board shakes in the wind that they leave behind
  const n = noise(1.6),
    a = ring(n, 640, 14),
    b = ring(n, 1490, 18);
  let p = 0;
  M.add(n.map((_, i) => { const t = i / RATE; p += (14 - 5 * t) / RATE; return (a[i] + b[i] * 0.7) * Math.exp(-(p % 1) * 7) * Math.exp(-t * 2.2) * Math.min(1, t / 0.08); }), c.t + 3.35, 0.4, 0.2, 0.3); // prettier-ignore
  // the night is there again: a little wind and crickets
  const air = (s) => clamp((s - 2.8) / 1.6) * clamp((end - 1.1 - s) / 0.6),
    wind = () => shape(low(low(high(noise(end), 120), 420), 420), (t) => air(t) * (0.8 + 0.2 * Math.sin(t * 2.3)));
  both(at([wind(), wind()], -36), c.t, 1, 0, M);
  const cricket = Float32Array.from({ length: Math.round(end * RATE) }, (_, i) => {
    const t = i / RATE,
      beat = (t * 2.6) % 1;
    return beat < 0.42 ? Math.sin(TAU * 4350 * t) * Math.max(0, Math.sin(TAU * 28 * t)) * Math.sin((Math.PI * beat) / 0.42) * air(t) : 0; // prettier-ignore
  });
  M.add(at([cricket], -42)[0], c.t, 1, -0.6, 0.4);
  // drawn towards the board, and the last stroke
  const PULL = PAN + 12;
  const pull = (STROKE - PULL) * BEAT,
    hum = make(pull);
  let q = 0;
  for (let i = 0; i < hum.length; i++) {
    const k = i / hum.length;
    q += (TAU * SA * 0.5 * (1 + 0.06 * k)) / RATE;
    hum[i] = (Math.sin(q) + 0.35 * Math.sin(2 * q)) * k * k * Math.min(1, (hum.length - i) / 400);
  }
  M.add(hum, PULL * BEAT, 0.2, 0, 0.2);
  M.add(rise(pull), PULL * BEAT, 0.45, 0, 0.2);
  cane(STROKE * BEAT, 0, 1.05, 3, 0.7);
  toll(STROKE * BEAT, 0, 1.1);
  blow(STROKE * BEAT, 0.9, 1.6);
  M.add(zanj(0.9), STROKE * BEAT, 0.3, 0, 0.6);
}

// ---- together. The music is brought to one loudness first, then it stops like a tape when the key is turned
const energy = (m, a, z) => {
    let q = 0;
    for (let i = Math.round(a * BEAT * RATE); i < Math.round(z * BEAT * RATE); i++) q += m.l[i] ** 2 + m.r[i] ** 2;
    return 10 * Math.log10(q / 2 / ((z - a) * BEAT * RATE) + 1e-9);
  },
  KEYS = ['l', 'r', 'room'],
  tape = (x, a, z) => {
    const from = Math.round(a * BEAT * RATE),
      n = Math.round((z - a) * BEAT * RATE),
      old = x.slice(from, from + n);
    for (let i = 0; i < n; i++) {
      const k = i / n,
        s = n * (k - k * k * 0.5),
        j = Math.floor(s);
      x[from + i] = (old[j] * (1 - s + j) + (old[j + 1] ?? 0) * (s - j)) * Math.min(1, (1 - k) * 3);
    }
  };
const band = new Mix(LONG);
for (const k of KEYS) for (let i = 0; i < band[k].length; i++) band[k][i] = drums[k][i] + tune[k][i];
const level = 10 ** ((-11 - energy(band, DROP + 8, OFF - 4)) / 20);
for (const k of KEYS) {
  tape(band[k], OFF - 1.25, OFF);
  tape(cars[k], OFF - 1, OFF);
}
const PARTS = CUTS.map(([a, name], i) => [a, name, energy(M, a, CUTS[i + 1]?.[0] ?? END), energy(cars, a, CUTS[i + 1]?.[0] ?? END), energy(band, a, CUTS[i + 1]?.[0] ?? END) + 20 * Math.log10(level)]); // prettier-ignore
for (const k of KEYS) for (let i = 0; i < M[k].length; i++) M[k][i] = M[k][i] * 0.8 + cars[k][i] + band[k][i] * level;
for (const k of ['l', 'r']) M[k].set(high(M[k].slice(), 32));
M.finish({ size: 0.85, decay: 0.74, dark: 6000, level: 0.6, peak: 0.89, gain: 0.7 });
// Black is silent: nothing rings on. Only the voice and the rain are heard in the dark
const quiet = (a, z, up = 40, down = 130) => {
  const s = Math.round(a * RATE),
    e = Math.min(M.n, Math.round(z * RATE));
  for (const x of [M.l, M.r]) {
    for (let i = s; i < e - up; i++) x[i] = 0;
    for (let i = 0; i < down; i++) x[s - 1 - i] *= i / down;
  }
};
for (const c of RUN) if (!c.name && c.b !== 0 && c.b !== OFF) quiet(c.t, c.z === DROP * BEAT ? BREATH : c.z);
quiet(DROP * BEAT - STILL, DROP * BEAT);
// it ends in silence and begins in silence, so that the start may follow the end
for (const x of [M.l, M.r]) {
  for (let i = 0; i < 0.25 * RATE; i++) x[i] *= i / (0.25 * RATE);
  for (let i = 0; i < 0.6 * RATE; i++) x[M.n - 1 - i] *= clamp((i / RATE - 0.05) / 0.55) ** 1.5;
}
M.save(path.join(ROOT, SOUND), 0);
// ---- how loud each cut is, and its parts before they were put together: Claude cannot hear it, so it has to read it
const line = (a, z) => {
  let top = 0;
  for (let i = Math.round(a * BEAT * RATE); i < Math.round(z * BEAT * RATE); i++) top = Math.max(top, Math.abs(M.l[i]), Math.abs(M.r[i])); // prettier-ignore
  return `${energy(M, a, z).toFixed(1).padStart(6)} dB, peak ${top.toFixed(2)}`;
};
for (const [i, [a, name, ...p]] of PARTS.entries())
  console.log(String(a).padStart(5), (name || '(black)').padEnd(8), line(a, CUTS[i + 1]?.[0] ?? END), `  strokes ${p[0].toFixed(0)}, cars ${p[1].toFixed(0)}, music ${p[2].toFixed(0)}`); // prettier-ignore
if (!APART.length) throw Error('The plan names no shots with engine and tyres apart.');
