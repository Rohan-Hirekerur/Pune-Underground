// The music of the teaser, made for its cuts: a hundred beats at 124, the drop at 24, a stop at 52, on again at 64, the last stroke at 88.
//   node tools/teaser/score.mjs out.wav
// The drums are the group from Thane (tools/music/real.mjs), as in the songs for driving; the tune is that of "एक ते चार बंद", so film and game belong together.
import { Mix, RATE, hz, low, high, deep, kick, clap, dhol, zanj, tutari, shout, noise, make } from '../music/synth.mjs';
import { sanai, stab, strings, growl, hat, rise, shutter } from '../music/club.mjs';
import { load, glide, passage, feel, played, strokes } from '../music/real.mjs';
const out = process.argv[2] ?? 'score.wav',
  TEMPO = 124,
  BEAT = 60 / TEMPO,
  BAR = 4 * BEAT,
  STEP = BEAT / 4,
  SA = 174.61,
  BARS = 28, // three bars more than the film, for whatever still rings
  DROP = 6,
  STOP = 13,
  AGAIN = 16,
  END = 22;
// Bhairavi: Sa, flat Re, flat Ga, Ma, Pa, flat Dha, flat Ni
const S = 0,
  r = 1,
  g = 3,
  M = 5,
  P = 7,
  d = 8,
  n = 10, // prettier-ignore
  LINE = [
    [[S, 1], [S, 1], [r, 1], [S, 1], [g, 2], [r, 2], [S, 2], [n - 12, 2], [S, 3], [null, 1]],
    [[S, 1], [S, 1], [r, 1], [S, 1], [g, 2], [M, 2], [P, 5], [null, 3]],
    [[P, 1], [P, 1], [d, 1], [P, 1], [M, 2], [g, 2], [r, 2], [g, 2], [S, 3], [null, 1]],
    [[n - 12, 2], [S, 2], [g, 2], [r, 2], [S, 5], [null, 3]],
  ], // prettier-ignore
  CHORDS = [[S - 12, S, g, P], [S - 12, S, g, P], [d - 24, d - 12, S, g], [n - 24, n - 12, r, M]], // prettier-ignore
  ROOTS = [S, S, d - 12, n - 12];
// ---- the group: which bar of the recording plays in which bar of the film
const LEAD = 0.06,
  TAKE = passage('thane-b.mp3', 119, TEMPO, 1, 92, LEAD),
  LATE = feel(TAKE, TEMPO, 92, LEAD),
  STROKES = played(TAKE, LEAD).filter(([, v]) => v > 0.4),
  FROM = Array(BARS).fill(null);
for (let i = 0; i < 7; i++) FROM[DROP + i] = 4 + i;
FROM[14] = 12; // the tasha alone
FROM[15] = 13; // and everybody comes in again
for (let i = 0; i < 6; i++) FROM[AGAIN + i] = 14 + i;
const live = (t) => {
  const b = Math.max(0, t / BEAT),
    k = Math.floor(b),
    at = (q) => (FROM[Math.floor(q / 4)] == null ? 0 : (LATE[FROM[Math.floor(q / 4)] * 4 + (q % 4)] ?? 0));
  return t + at(k) * (1 - b + k) + at(k + 1) * (b - k);
};
class Band extends Mix {
  add(b, t, ...rest) {
    super.add(b, live(t), ...rest);
  }
}
const drums = new Band(BARS * BAR),
  music = new Band(BARS * BAR),
  kicks = [],
  BOOM = strokes('thane-a.mp3', 10).map((b) => high(low(low(b, 1300), 1300), 90).map((v) => v * 1.5)),
  hit = (row, bar, f) =>
    [...row].forEach((c, i) => {
      if (c !== '.') f(bar * BAR + i * STEP, c === 'X' ? 1 : c === 'x' ? 0.6 : 0.3, i);
    }),
  thud = (t, v = 1) => {
    drums.add(kick(52, 0.11, 2.8), t, 0.6 * v, 0, 0.01);
    kicks.push(live(t));
  },
  double = (bar, v) => {
    const from = FROM[bar] * BAR;
    for (const [at, k] of STROKES)
      if (at >= from - 0.04 && at < from + BAR - 0.04) {
        const t = bar * BAR + at - from;
        Mix.prototype.add.call(drums, BOOM[Math.round(at * 1000) % BOOM.length], t, 0.55 * k * v, 0, 0.1);
        Mix.prototype.add.call(drums, dhol(), t, 0.15 * k * v, 0, 0.1);
      }
  },
  wide = (make, t, v, wet) => {
    music.add(make(0), t, v, -0.75, wet);
    music.add(make(1), t, v, 0.75, wet);
  },
  deepest = (s) => {
    let f = hz(s, SA);
    while (f > 125) f /= 2;
    while (f < 65) f *= 2;
    return f;
  },
  reed = (bar, i, v, wet = 0.22, up = 2) => {
    const l = LINE[i % 4].map(([s, k]) => [s, k * STEP]);
    music.add(sanai(SA * up, l), bar * BAR, v, 0.08, wet);
    music.add(sanai(SA * up * 1.003, l), bar * BAR + 0.014, v * 0.45, -0.5, wet);
  },
  crowd = (t, v = 1) => {
    drums.add(shout(195, [650, 1150, 2500], 0.27), t, 1.2 * v, -0.4, 0.35);
    drums.add(shout(220, [650, 1150, 2500], 0.27), t + 0.012, 1.05 * v, 0.4, 0.35);
    drums.add(shout(148, [600, 1000, 2400], 0.29), t + 0.021, 0.9 * v, 0, 0.35);
  },
  // the big blow of a film: a deep fall, horns far down, all the dhols at once
  blow = (t, v = 1, long = 2.2) => {
    const b = make(long);
    let p = 0;
    for (let i = 0; i < b.length; i++) {
      const s = i / RATE;
      p += (2 * Math.PI * (38 + 70 * Math.exp(-s * 5))) / RATE;
      b[i] = Math.tanh(1.6 * Math.sin(p)) * Math.min(1, i / 60) * Math.exp(-s * (3.4 / long));
    }
    drums.add(b, t, 0.5 * v, 0, 0.1);
    for (const [i, k] of [[0, -0.35], [3, 0.35], [6, 0]]) drums.add(BOOM[i], t + i * 0.004, 0.85 * v, k, 0.55); // prettier-ignore
    const air = low(high(noise(long), 500), 5200).map((q, i) => q * Math.exp((-i / RATE) * 4.5) * Math.min(1, i / 90));
    drums.add(air, t, 0.16 * v, 0, 0.7);
  },
  brass = (t, long, v) => {
    for (const [s, k] of [[S - 12, -0.5], [S - 5, 0.5], [S - 24, 0]]) music.add(low(tutari(hz(s, SA), [[0, long]]), 1500), t, v, k, 0.5); // prettier-ignore
  };
// the recording itself, louder and softer: [value, bar]
const group = (loud) => {
  const top = high(TAKE.slice(), 3000),
    body = high(high(TAKE.slice(), 85), 85),
    line = (at) => {
      let k = 0;
      while (k < loud.length - 2 && at >= loud[k + 1][1]) k++;
      const [v, a] = loud[k],
        [w, z] = loud[k + 1];
      return v + (w - v) * (z > a ? Math.min(1, Math.max(0, (at - a) / (z - a))) : 1);
    },
    wideBy = Math.round(0.017 * RATE);
  for (let a = 0, z; a < BARS; a = z) {
    z = a + 1;
    if (FROM[a] === null) continue;
    while (z < BARS && FROM[z] === FROM[z - 1] + 1) z++;
    const fresh = (FROM[a - 1] ?? null) === null,
      s = Math.round((a * BAR - (fresh ? 0.004 : 0.034)) * RATE),
      e = Math.round((z * BAR - 0.006) * RATE),
      edge = (fresh ? 0.004 : 0.028) * RATE,
      from = Math.round((FROM[a] * BAR + LEAD - a * BAR) * RATE);
    for (let i = s; i < e; i++) {
      const v =
          (body[i + from] + top[i + from]) *
          3 *
          line(i / RATE / BAR) *
          Math.sqrt(Math.min(1, (i - s) / edge, (e - i) / edge)),
        q = i + wideBy;
      drums.l[i] += v;
      drums.r[i] += v;
      drums.room[i] += v * 0.18;
      drums.l[q] += v * 0.3;
      drums.r[q] -= v * 0.3;
    }
  }
};
group([[0.78, 0], [0.78, 13], [0.42, 14], [0.42, 15], [0.8, 16], [0.82, 16.1], [0.92, 22], [0.92, BARS]]); // prettier-ignore

// ---- the opening: canes that strike with the cuts, a roll, a breath
{
  const x = load('thane-open.mp3'),
    top = high(x.slice(), 3000),
    real = high(high(x.slice(), 85), 85).map((v, i) => (v + top[i]) * 1.5),
    cut = (a, z, up = 0.004, down = 0.03) => {
      const b = real.slice(Math.round(a * RATE), Math.round(z * RATE));
      return b.map((v, i) => v * Math.min(1, i / (up * RATE), (b.length - i) / (down * RATE)));
    },
    say = (b, beat, v, pan = 0, wet = 0.3) => {
      drums.add(b, beat * BEAT, v, pan, wet);
      drums.add(b, beat * BEAT + 0.017, v * 0.3, -1, 0);
      drums.add(b, beat * BEAT + 0.017, v * -0.3, 1, 0);
    },
    CANES = [[5.795, 0.29], [4.047, 0.29], [9.917, 0.32], [7.497, 0.28], [8.317, 0.25]], // prettier-ignore
    canes = (b, i, v, players) => {
      for (let k = 0; k < players; k++) {
        const [t, long] = CANES[(i * 2 + k) % 5];
        say(cut(t, t + long, 0.002, 0.12), b + (k * 0.011) / BEAT, v * (k ? 0.6 : 1), [0, -0.6, 0.6][k], 0.55);
      }
    };
  [0, 2, 6, 8, 10, 12, 13, 14, 15, 16, 16.75, 17.5].forEach((b, i) => canes(b, i, 0.6 + i * 0.02, 3));
  const roll = 18,
    long = 4.75 * BEAT,
    at = (s) => Math.round((5.9 + s * (0.98 + (0.12 * s) / long)) * RATE);
  say(glide(real, at, Math.round(long * RATE)).map((v, i, b) => v * (0.5 + 1 * (i / b.length) ** 1.6) * Math.min(1, i / 200, (b.length - i) / 500)), roll, 1, 0, 0.25); // prettier-ignore
  const drop = 10.702;
  for (const bar of [DROP, AGAIN, END])
    drums.add(cut(10.27, 11.06, 0.02, 0.12), bar * BAR - (drop - 10.27), 0.5, 0, 0.3);
  say(cut(drop - 0.01, 11.6, 0.004, 0.4), END * 4, 0.7, 0, 0.7);
}
for (const [b, v] of [[2, 0.62], [8, 0.42], [12, 0.42], [14, 0.5]]) blow(b * BEAT, v, 2.6); // prettier-ignore
drums.add(shutter(), 0.4 * BEAT, 0.22, 0.5, 0.6);
// a deep Sa that never moves, and strings that open slowly over it
for (let i = 0; i < 5; i++) music.add(deep(SA / 4, BAR * 1.04), i * BAR + 2 * BEAT, 0.1 + i * 0.035, 0, 0);
[[1.5, 0, 0.16], [2.5, 0, 0.24], [3.5, 2, 0.34], [4.5, 3, 0.5]].forEach(([b, c, v]) => wide((ear) => strings(CHORDS[c], SA / 2, BAR * 1.02, ear), b * BAR, v, 0.45)); // prettier-ignore
// the tune, far away and at half the speed
{
  const slow = (l) => l.map(([s, k]) => [s, k * BEAT]);
  music.add(sanai(SA * 2, slow([[P, 2], [d, 1], [P, 1], [M, 1], [g, 1], [r, 2]])), 8 * BEAT, 0.24, -0.2, 0.9); // prettier-ignore
  music.add(sanai(SA * 2, slow([[g, 1], [r, 1], [S, 1.5], [null, 0.5], [S, 0.5], [r, 0.5], [g, 0.5], [M, 0.5], [P, 0.8]])), 16 * BEAT, 0.34, 0.1, 0.7); // prettier-ignore
}
brass(14 * BEAT, 1.6, 0.2);
music.add(rise(9 * BEAT), 13.75 * BEAT, 0.75, 0, 0.2);

// ---- the two drops
const OFF = '..X...X...X...X.';
for (let bar = 0; bar < BARS; bar++) {
  const first = bar >= DROP && bar < STOP,
    second = bar >= AGAIN && bar < END,
    i = bar - (first ? DROP : AGAIN);
  if (first || second) {
    const t = bar * BAR;
    hit('X...X...X...X...', bar, thud);
    double(bar, 1);
    for (const b of [1, 3]) drums.add(clap(), t + b * BEAT, 0.95, 0, 0.2);
    hit(OFF, bar, (a, v) => drums.add(hat(0.09), a, 0.3 * v, -0.2, 0.06));
    if (second) hit('x.o.x.o.x.o.x.o.', bar, (a, v) => drums.add(hat(0.03), a, 0.3 * v, 0.45, 0.05));
    for (const b of [0.5, 2.5]) drums.add(zanj(0.25), t + b * BEAT, 0.6, -0.45, 0.2);
    hit('..X...X...X...Xx', bar, (a, k, at) => music.add(growl(deepest(ROOTS[i % 4]) * (at % 8 === 7 ? 2 : 1), STEP * 1.25, second ? 1.8 : 1.5), a, 0.4 * (0.55 + 0.45 * k), 0, 0)); // prettier-ignore
    hit('..X..X....X..X..', bar, (a, k) =>
      wide((ear) => stab(CHORDS[i % 4], SA * 2, STEP * 1.6, { ear }), a, 0.36 * k, 0.25),
    );
    reed(bar, i, 0.72);
    if (second) {
      // horns with the reed, an octave below it
      const l = LINE[i % 4].filter(([s]) => s !== null).map(([s, k]) => [s, k * STEP]);
      music.add(tutari(SA, l), t, 0.3, -0.2, 0.3);
      music.add(tutari(SA * 1.005, l), t + 0.015, 0.2, 0.4, 0.3);
      wide((ear) => strings(CHORDS[i % 4], SA, BAR, ear), t, 0.3, 0.3);
    }
    if (first ? i % 2 : true) for (const b of i % 2 ? [2, 3] : [3]) crowd(t + b * BEAT, first ? 0.8 : 0.95);
    if (i % 4 === 0) drums.add(zanj(0.9), t, 0.55, 0, 0.4);
  }
}
for (const bar of [DROP, AGAIN]) {
  blow(bar * BAR, 0.95);
  brass(bar * BAR, 1.3, 0.3);
}
// the stop: one stroke, and then the street is heard
blow(STOP * BAR, 0.6, 1.2);
crowd(STOP * BAR, 0.8);
music.add(rise(7 * BEAT), AGAIN * BAR - 7 * BEAT, 0.7, 0, 0.2);
// ---- the end: everybody together, and it rings
blow(END * BAR, 1.15, 4.2);
brass(END * BAR, 2.6, 0.42);
drums.add(zanj(0.9), END * BAR, 0.6, 0, 0.7);
crowd(END * BAR, 1);
wide((ear) => strings(CHORDS[0], SA / 2, BAR * 1.6, ear), END * BAR, 0.34, 0.5);
music.add(sanai(SA * 2, [[P, 1.5 * BEAT], [M, 0.5 * BEAT], [g, BEAT], [r, BEAT], [S, 3 * BEAT]]), (END * 4 + 2) * BEAT, 0.2, 0.1, 1); // prettier-ignore

music.duck(kicks, 0.45, 0.1);
for (const k of ['l', 'r', 'room']) music[k].forEach((v, i) => (drums[k][i] += v));
for (const k of ['l', 'r']) drums[k].set(high(drums[k].slice(), 36));
drums.finish({ size: 0.85, decay: 0.76, dark: 6000, level: 0.7, peak: 0.89, drive: 1.9 }).save(out, 0);
