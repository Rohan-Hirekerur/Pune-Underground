// The sound of a music video: the whole song, and under it engine and tyres of the shots that the plan names in HEARD (from tools/teaser/sound.mjs).
//   PLAN=tools/lyrics/one-to-four.mjs WIDE=1 node tools/lyrics/mix.mjs
// Writes the plan's SOUND, and the English subtitles beside the Marathi ones: times/<song>.en.srt
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { pathToFileURL } from 'node:url';
import { srt } from './sync.mjs';
const ROOT = path.join(import.meta.dirname, '../..'),
  PLAN = process.env.PLAN ?? 'tools/lyrics/one-to-four.mjs',
  { CUTS, END, HEARD, SHOTS_AT, SONG, SOUND, TEXT } = await import(pathToFileURL(path.join(ROOT, PLAN)).href),
  heard = CUTS.flatMap(([at, shot, from], i) => {
    const loud = HEARD.find((h) => h[0] === shot)?.[1];
    return loud ? [{ at, shot, from, loud, long: (CUTS[i + 1]?.[0] ?? END) - at }] : [];
  }),
  files = heard.map((h) => path.join(ROOT, SHOTS_AT, process.env.WIDE ? 'wide' : '', `${h.shot}.wav`)),
  lanes = heard.map(({ at, from, loud, long }, i) => `[${i + 1}]atrim=${from}:${from + long},asetpts=PTS-STARTPTS,aresample=48000,volume=${loud},afade=in:d=0.25,afade=out:st=${long - 0.5}:d=0.5,adelay=${Math.round(at * 1000)}:all=1[s${i}]`); // prettier-ignore
execFileSync('ffmpeg', [
  '-y',
  '-v',
  'error',
  '-i',
  path.join(ROOT, SONG),
  ...files.flatMap((f) => ['-i', f]),
  '-filter_complex',
  `[0]aresample=48000[m];${lanes.map((l) => `${l};`).join('')}[m]${heard.map((_, i) => `[s${i}]`).join('')}amix=inputs=${heard.length + 1}:duration=first:normalize=0,alimiter=limit=0.95:level=0`,
  '-c:a',
  'pcm_s24le',
  path.join(ROOT, SOUND),
]);
fs.writeFileSync(
  path.join(import.meta.dirname, 'times', `${path.basename(SONG, '.mp3')}.en.srt`),
  srt(TEXT.map((l) => ({ line: l.en || l.mr, t: l.from, e: l.to }))),
);
console.log(
  `${path.relative(ROOT, path.join(ROOT, SOUND))}: ${heard.map((h) => `${h.shot} from ${h.at.toFixed(1)} s for ${h.long.toFixed(1)} s`).join(', ')}`,
);
