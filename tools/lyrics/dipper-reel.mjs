// The short film for Instagram and YouTube Shorts that leads to the video of "डिपर मार" (#114): 18 seconds, upright, 30 pictures a second.
//   export PLAN=tools/lyrics/dipper-reel.mjs NAME=dipper-reel
//   node tools/teaser/film.mjs
//   ffmpeg -ss 29.25 -t 16.62 -i data/lyrics/dipper-maar.mp3 -af "afade=in:d=0.005,afade=out:st=16.59:d=0.03,apad=whole_dur=18" -ar 48000 -c:a pcm_s24le data/lyrics/dipper-reel/sound.wav
//   SIZES=1080 node tools/teaser/cut.mjs
// It starts in the middle of a shout and stops dead behind the fourth flash, so that it also runs in a circle
import { clamp, corner, foot, LIME, line } from './look.js';
export { FONTS } from './look.js';
const CALL = 1.9, // when the lamps flash in a shot, as in maval.js
  STEP = 60 / 140,
  FROM = 29.25, // where in the song it starts
  STOP = 45.87, // and where the music is cut off, just before the next beat
  on = (t) => +Math.max(0, 0.034 + Math.round((t - 0.034) / STEP) * STEP - FROM).toFixed(3),
  // when "डिपर मार!" is shouted
  CALLS = [38.92, 41.08, 42.8, 44.62],
  lamps = (t, shot, i) => [on(t), shot, +(CALL - (CALLS[i] - FROM) + on(t)).toFixed(3)];
export const BEAT = 1,
  FPS = 30,
  LINES = 1080,
  END = 18,
  FRAMES = END * FPS,
  SHOTS_AT = 'data/lyrics/shots/dipper-reel',
  SCENES = 'tools/lyrics/maval-upright.js',
  HOME = 'data/lyrics/dipper-reel',
  SONG = 'data/lyrics/dipper-maar.mp3',
  SOUND = 'data/lyrics/dipper-reel/sound.wav',
  CUTS = [
    [0, 'left', 0],
    [on(31.7), 'right', 0],
    [on(33.4), 'nobrake', 0.9],
    [on(34.8), 'free', 0.4],
    lamps(37.32, 'fFront', 0),
    lamps(39.88, 'fAuto', 1),
    lamps(41.88, 'fTwo', 2),
    lamps(43.66, 'fNose', 3),
    [+(STOP - FROM).toFixed(3), null, 0],
  ],
  MOOD = { drops: [on(37.32)], fast: [on(33.4), on(34.8)], pulse: [0, 0], flash: [] };
// in seconds of the song
const SAID = [
  [29.36, 'डावीकडे घे!', 'Take it left!'],
  [30.86, 'घे! घे!', 'Take it! Take it!'],
  [31.78, 'उजवीकडे घे!', 'Take it right!'],
  [32.82, 'घे! घे!', 'Take it! Take it!'],
  [33.46, 'ब्रेक नको रे!', 'No brakes now!'],
  [34.22, 'नको! नको!', 'No! No!'],
  [34.86, 'सोड, सोड, सोड...', 'Let go, let go, let go...'],
  [36.5, 'बास!', 'Enough!'],
  [37.32, 'हॉर्न नको, प्लीज!', 'No horn, please!'],
  [38.92, 'डिपर मार!', 'Flash your lights!'],
  [39.88, 'झोपलंय शहर!', 'The city is asleep!'],
  [41.08, 'डिपर मार!', 'Flash your lights!'],
  [41.88, 'साइड दे, भावा!', 'Let me past, brother!'],
  [42.8, 'डिपर मार!', 'Flash your lights!'],
  [43.66, 'रात है अपनी!', 'The night is ours!'],
  [44.62, 'डिपर मार!', 'Flash your lights!'],
].map(([t, mr, en], i, all) => ({ mr, en, from: t - FROM, to: (all[i + 1]?.[0] ?? STOP) - FROM }));
// The buttons of Instagram lie over the lowest fifth and the right edge, its name over the top: everything stands between them
export function paint(x, t, S) {
  const over = t >= STOP - FROM;
  x.save();
  x.translate(S.W / 2 - 145, over ? 560 : 210);
  corner(x, S);
  x.restore();
  if (!over) {
    const now = SAID.findLast((l) => t >= l.from - 0.1);
    if (!now) return;
    foot(x, S, clamp((t - now.from + 0.1) / 0.1), 0.56);
    line(x, t, S, { ...now, y: 0.745, px: 150 });
    return;
  }
  x.save();
  x.globalAlpha = clamp((t - STOP + FROM) / 0.08);
  x.textAlign = 'center';
  x.fillStyle = LIME;
  x.font = '700 210px Khand';
  x.fillText('डिपर मार', S.W / 2, 940);
  x.fillStyle = '#fff';
  x.font = '700 104px Khand';
  x.fillText('पूर्ण गाणं YouTube वर', S.W / 2, 1110);
  x.font = '48px Latin';
  x.fillText('Full song on YouTube', S.W / 2, 1190);
  x.restore();
}
