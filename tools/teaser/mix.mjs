// The sound of the teaser: the music of score.mjs, and under it what the cars and the street sound like in each shot (sound.mjs).
//   node tools/teaser/mix.mjs        needs data/teaser/score.wav and <shot>.wav, writes data/teaser/teaser.wav
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { BEAT, CUTS, END } from './edit.mjs';
const OUT = path.join(import.meta.dirname, '../../data/teaser', process.env.WIDE ? 'wide' : ''),
  RATE = 44100,
  N = Math.round(END * BEAT * RATE),
  read = (f) => {
    const b = execFileSync(
      'ffmpeg',
      ['-v', 'error', '-i', path.join(OUT, f), '-f', 'f32le', '-ac', '2', '-ar', String(RATE), '-'],
      { maxBuffer: 1 << 28 },
    );
    return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  },
  music = read(process.env.WIDE ? '../score.wav' : 'score.wav'),
  street = new Float32Array(N * 2),
  // how loud a shot is: by the part of the film, and by hand where it should stand out
  GAIN = {
    patya: 0.8,
    face: 1.05,
    tail: 1.5,
    revs: 1.35,
    putla: 1,
    putlb: 0.9,
    jam: 1.05,
    dash: 1.8,
    pass: 1.4,
    flash: 1.5,
    hero: 0.8,
    donut: 0.9,
  },
  // places without a car in the picture: the idling engine beside the camera stays out
  SILENT = [
    'balg',
    'gate',
    'tanpura',
    'natya',
    'naka',
    'kutra',
    'mcd',
    'foodluck',
    'gitale',
    'starpaisa',
    'vaishakhi',
    'checks',
    'idlishwar',
  ],
  // the music makes room: [beat, gain], straight lines between
  ROOM = [[0, 0.9], [5.9, 0.9], [6, 0.7], [8, 0.9], [18, 0.9], [20, 0.72], [22.7, 0.72], [22.8, 0.9], [24, 0.92], [52, 0.92], [53, 0.75], [61.5, 0.75], [62, 0.7], [63.8, 0.8], [64, 0.95], [100, 0.95]], // prettier-ignore
  line = (b) => {
    let i = 0;
    while (i < ROOM.length - 2 && b >= ROOM[i + 1][0]) i++;
    const [[a, v], [z, w]] = [ROOM[i], ROOM[i + 1]];
    return v + (w - v) * Math.min(1, Math.max(0, (b - a) / (z - a)));
  };
CUTS.forEach(([b, name, from], i) => {
  if (!name || SILENT.includes(name) || !fs.existsSync(path.join(OUT, `${name}.wav`))) return;
  const x = read(`${name}.wav`),
    o = Math.round(b * BEAT * RATE),
    s = Math.round(from * RATE),
    // rings on for a moment under the next picture
    long = Math.min(x.length / 2 - s, Math.round(((CUTS[i + 1]?.[0] ?? END) - b) * BEAT * RATE) + 0.12 * RATE, N - o),
    v = (GAIN[name] ?? 1) * (b < 24 || (b >= 52 && b < 64) ? 0.9 : 0.62);
  for (let k = 0; k < long; k++) {
    const g = v * Math.min(1, k / (0.012 * RATE), (long - k) / (0.12 * RATE));
    street[(o + k) * 2] += x[(s + k) * 2] * g;
    street[(o + k) * 2 + 1] += x[(s + k) * 2 + 1] * g;
  }
});
// "do not disturb", and the Maval honks twice, with its lamps: [beat, seconds]
const peep = read('face.wav');
for (const [b, long] of [
  [98.27, 0.13],
  [98.77, 0.2],
]) {
  // prettier-ignore
  const o = Math.round(b * BEAT * RATE),
    s = Math.round(0.13 * RATE),
    n = Math.round((long + 0.08) * RATE);
  for (let k = 0; k < n; k++) {
    const g = 0.85 * Math.min(1, k / (0.008 * RATE), (n - k) / (0.08 * RATE));
    for (const c of [0, 1]) street[(o + k) * 2 + c] += peep[(s + k) * 2 + c] * g;
  }
}
// both together, and a limiter that looks 4 ms ahead
const mix = new Float32Array(N * 2),
  need = new Float32Array(N),
  TOP = 0.85,
  AHEAD = Math.round(0.004 * RATE);
for (let i = 0; i < N; i++) {
  const g = line(i / RATE / BEAT),
    fade = Math.min(1, (N - i) / (0.35 * RATE));
  for (const c of [0, 1]) mix[i * 2 + c] = (music[i * 2 + c] * g + street[i * 2 + c]) * fade * 0.96;
  need[i] = Math.min(1, TOP / Math.max(1e-6, Math.abs(mix[i * 2]), Math.abs(mix[i * 2 + 1])));
}
let g = 1;
const b = Buffer.alloc(44 + N * 4);
b.write('RIFF', 0);
b.writeUInt32LE(36 + N * 4, 4);
b.write('WAVEfmt ', 8);
b.writeUInt32LE(16, 16);
b.writeUInt16LE(1, 20);
b.writeUInt16LE(2, 22);
b.writeUInt32LE(RATE, 24);
b.writeUInt32LE(RATE * 4, 28);
b.writeUInt16LE(4, 32);
b.writeUInt16LE(16, 34);
b.write('data', 36);
b.writeUInt32LE(N * 4, 40);
for (let i = 0; i < N; i++) {
  let low = 1;
  for (let k = i; k < Math.min(N, i + AHEAD); k += 4) low = Math.min(low, need[k]);
  g = low < g ? g + (low - g) * 0.06 : g + (low - g) * 0.0003;
  for (const c of [0, 1])
    b.writeInt16LE(Math.round(Math.min(TOP, Math.max(-TOP, mix[i * 2 + c] * g)) * 32767), 44 + (i * 2 + c) * 2);
}
fs.writeFileSync(path.join(OUT, 'teaser.wav'), b);
// how loud each stretch is, music and street apart: Claude cannot hear it, so it has to read it
const db = (x, a, z) => {
  let s = 0;
  for (let i = Math.round(a * BEAT * RATE) * 2; i < Math.round(z * BEAT * RATE) * 2; i++) s += (x[i] ?? 0) ** 2;
  return (10 * Math.log10(s / ((z - a) * BEAT * RATE * 2) + 1e-9)).toFixed(0);
};
console.log(
  CUTS.map(
    ([a, name], i) =>
      `${a} ${name || '(black)'}: music ${db(music, a, CUTS[i + 1]?.[0] ?? END)}, street ${db(street, a, CUTS[i + 1]?.[0] ?? END)}`,
  ).join('\n'),
);
