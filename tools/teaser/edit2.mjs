// The cut of the second teaser (#107), as edit.mjs is for the first: which shot from which beat on, and where in the shot it starts (seconds).
// 120 beats a minute, so a beat is exactly 15 pictures. No words over the picture and no title: the name stands on the board at the end.
// Pictures and blacks take turns, both ever shorter, until the car breaks out at the statue and the music comes in (44). Then the engine goes off (68), and the race starts (76).
export const TEMPO = 120,
  BEAT = 60 / TEMPO,
  END = 114,
  SCENES = 'tools/teaser/shots2.js',
  HOME = 'data/teaser/two',
  SOUND = 'data/teaser/two/teaser.wav',
  DROP = 44,
  OFF = 68,
  RACE = 76,
  PAN = 96,
  // the last stroke of the dhol, when the picture begins to go and how long it takes, in beats. It ends as it begins, in the black, because a reel starts again by itself
  STROKE = 111,
  GO = 112,
  FADE = 1.5,
  // engine and tyres as sounds of their own (sound.mjs)
  APART = ['launch', 'come', 'ring', 'off'],
  // [beat, shot, from]. '' is black
  CUTS = [
    [0, '', 0],
    [8, 'start', 0.1],
    [13, '', 0],
    [17, 'launch', 0],
    [23, '', 0],
    [26, 'drone', 0.1],
    [30, '', 0],
    [32, 'gear', 0.2],
    [34, '', 0],
    [35, 'needle', 0.35],
    [36, '', 0],
    [36.5, 'stop', 0.2],
    [37.5, 'tyre', 0.3],
    [38.5, 'nose', 0.2],
    [39, 'needle', 0.7],
    [39.5, 'tyre', 1.4],
    [40, 'come', 0.3],
    [46, 'ring', 0.1],
    [52, 'grip', 0.2],
    [54, 'zed', 1],
    [59, 'arches', 0.45],
    [63, 'neon', 0.2],
    [66, 'nose', 0.9],
    [67, 'gear', 0.35],
    [68, '', 0],
    [69, 'dark', 0.45],
    [76, 'off', 0],
    [79, 'front', 0.3],
    [81, 'needle', 0.5],
    [82, 'flank', 0.6],
    [84, 'behind', 0.1],
    [87, 'sky', 0.6],
    [90, 'past', 0.3],
    [92, 'split', 0],
    [95, 'tyre', 0.9],
    [96, 'race', 0],
  ],
  MOOD = {
    drops: [44, 76],
    fast: [36, 96],
    pulse: [
      [52, 68],
      [76, 96],
    ],
    flash: [
      [44, 0.8, 9],
      [76, 0.85, 8],
    ],
  };
export const FRAMES = Math.round(END * BEAT * 30);
// The picture goes to black after the stroke
export function paint(x, seconds, { W, H }) {
  const k = (seconds / BEAT - GO) / FADE;
  if (k <= 0) return;
  x.globalAlpha = Math.min(1, k) ** 1.4;
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  x.globalAlpha = 1;
}
