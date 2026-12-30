// The whole video of "डिपर मार" once more for a phone held upright (#114): the same cuts, words and sound as dipper-maar.mjs, 1080 x 1920 and 30 pictures a second.
//   export PLAN=tools/lyrics/dipper-reel.mjs NAME=dipper-reel
//   node tools/teaser/film.mjs && SIZES=1080 node tools/teaser/cut.mjs
// Nothing is cropped: every shot is filmed again, and maval-upright.js holds the cameras that had to change
import { CUTS as WIDE, END, FONTS, MOOD, NAME, SOUND, TEXT } from './dipper-maar.mjs';
import { clamp, corner, foot, line, name } from './look.js';
export { END, FONTS, MOOD, SOUND };
export const BEAT = 1,
  FPS = 30,
  LINES = 1080,
  FRAMES = Math.round(END * FPS),
  SHOTS_AT = 'data/lyrics/shots/dipper-reel',
  SCENES = 'tools/lyrics/maval-upright.js',
  HOME = 'data/lyrics/dipper-reel',
  // a kerb hides the corner of this lens in its first moment
  CUTS = WIDE.map(([t, shot, from]) => [t, shot, shot === 'nobrake' ? Math.max(from, 0.9) : from]);
// The buttons of Instagram lie over the lowest fifth and the right edge, its name over the top: everything stands between them
export function paint(x, t, S) {
  const now = TEXT.find(
    (l) => t >= l.from - 0.1 && t < l.to && !(t >= l.to - 0.1 && TEXT.some((n) => n.from === l.to)),
  );
  if (now) foot(x, S, clamp((t - now.from + 0.1) / 0.1));
  x.save();
  x.translate(S.W / 2 - 145, 210);
  corner(x, S);
  x.restore();
  name(x, t, S, { ...NAME, y: 0.73 });
  if (now && t >= NAME.to) line(x, t, S, { ...now, y: 0.745, px: 150 });
  // to black with the last sound
  const k = clamp((t - END + 1.6) / 1.4);
  if (!k) return;
  x.globalAlpha = k;
  x.fillStyle = '#000';
  x.fillRect(0, 0, S.W, S.H);
  x.globalAlpha = 1;
}
