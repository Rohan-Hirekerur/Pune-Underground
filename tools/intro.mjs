// Makes the film behind the first screen, public/intro/wide.mp4 for screens that lie and tall.mp4 for phones held upright, out of the shots that
// tools/teaser/film.mjs has filmed (data/teaser/, not in git). The order is in src/game/reel.js. Without words: the page writes them, so they stay sharp.
//   node tools/intro.mjs            both, in less than a minute (needs ffmpeg)
//   node tools/intro.mjs site       only the sharper one for the website on a large screen, public/site/wide.mp4
//   node tools/intro.mjs 26         finer (a lower number, 7 MB each) or smaller (a higher one). 30 if nothing is said: 4.5 MB each, and hardly to be told apart
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { SCENES } from '../src/game/reel.js';
const ROOT = path.join(import.meta.dirname, '..'),
  OUT = path.join(ROOT, process.argv[2] === 'site' ? 'public/site' : 'public/intro'),
  SITE = process.argv[2] === 'site',
  FINE = SITE ? '27' : (process.argv[2] ?? '30'),
  FPS = 30,
  // Which part of a shot, in pictures from its first one. Without an entry it begins at the first picture
  FROM = { hero: 20, jam: 0 };
fs.mkdirSync(OUT, { recursive: true });
const make = (name, dir, size) => {
  const list = SCENES.flatMap(([shot, secs]) => {
    const at = path.join(ROOT, 'data/teaser', dir, shot),
      all = fs.readdirSync(at).filter((f) => f.endsWith('.jpg')),
      n = Math.round(secs * FPS),
      from = Math.min(FROM[shot] ?? 0, all.length - n);
    if (from < 0) throw new Error(`${dir}/${shot} has ${all.length} pictures, and ${n} are wanted`);
    return all.sort().slice(from, from + n).map((f) => `file '${path.join(at, f)}'\nduration ${1 / FPS}`); // prettier-ignore
  });
  const txt = path.join(os.tmpdir(), `pune-intro-${name}.txt`);
  fs.writeFileSync(txt, list.join('\n'));
  // H.264 and nothing newer: every phone plays it with a part of its chip that has nothing else to do, while the game needs the rest
  const args = ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', txt, '-an', '-vf', `scale=${size}:flags=area:out_color_matrix=bt709:out_range=tv,format=yuv420p,fps=${FPS}`, '-c:v', 'libx264', '-preset', SITE ? 'medium' : 'slow', '-crf', FINE, '-maxrate', SITE ? '3200k' : '2200k', '-bufsize', '4400k', '-g', '60', '-threads', '4', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', path.join(OUT, `${name}.mp4`)]; // prettier-ignore
  return new Promise((yes, no) => {
    spawn('ffmpeg', args, { stdio: ['ignore', 'inherit', 'inherit'] }).on('close', (code) => {
      fs.unlinkSync(txt);
      if (code) return no(new Error(`ffmpeg stopped with ${code}`));
      yes(
        `${name}.mp4  ${(fs.statSync(path.join(OUT, `${name}.mp4`)).size / 1e6).toFixed(1)} MB, ${list.length} pictures`,
      );
    });
  });
};
console.log(
  (
    await Promise.all(
      SITE ? [make('wide', 'wide', '1920:1080')] : [make('wide', 'wide', '1280:720'), make('tall', '', '720:1280')],
    )
  ).join('\n'),
);
