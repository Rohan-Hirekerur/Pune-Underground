// The cut of the second teaser (#107), as edit.mjs is for the first: which shot from which beat on, and where in the shot it starts (seconds).
// 120 beats a minute, so a beat is exactly 15 pictures. The only words are those of the old man, on the black in which he says them; the name stands on the board at the end.
// The opening breathes evenly, as trailers do: three seconds of picture, one of black, and a stroke on every cut out of the black, always four seconds after the last. So one waits for the sixth, and there the music comes in instead (48). Then the engine goes off (72), and the race starts (80).
export const TEMPO = 120,
  BEAT = 60 / TEMPO,
  END = 118,
  SCENES = 'tools/teaser/shots2.js',
  HOME = 'data/teaser/two',
  SOUND = 'data/teaser/two/teaser.wav',
  DROP = 48,
  OFF = 72,
  RACE = 80,
  PAN = 100,
  // the last stroke of the dhol, when the picture begins to go and how long it takes, in beats. It ends as it begins, in the black, because a reel starts again by itself
  STROKE = 115,
  GO = 116,
  FADE = 1.5,
  // engine and tyres as sounds of their own (sound.mjs)
  APART = ['launch', 'come', 'ring', 'slide', 'off'],
  // [beat, shot, from]. '' is black
  CUTS = [
    [0, '', 0],
    [8, 'start', 0.1],
    [14, '', 0],
    [16, 'launch', 0],
    [22, '', 0],
    [24, 'drone', 0.1],
    [30, '', 0],
    [32, 'cabin', 0.1],
    [38, '', 0],
    [40, 'come', 0.3],
    [46, '', 0],
    [48, 'ring', 0.1],
    [54, 'slide', 0.25],
    [58, 'zed', 1],
    [63, 'arches', 0.45],
    [67, 'neon', 0.2],
    [70, 'nose', 0.9],
    [71, 'stop', 0.2],
    [72, '', 0],
    [73, 'dark', 0.45],
    [80, 'off', 0],
    [83, 'front', 0.3],
    [85, 'needle', 0.5],
    [86, 'flank', 0.6],
    [88, 'behind', 0.1],
    [91, 'sky', 0.6],
    [94, 'past', 0.3],
    [96, 'split', 0],
    [99, 'tyre', 0.9],
    [100, 'race', 0],
  ],
  MOOD = {
    drops: [48, 80],
    fast: [52, 100],
    pulse: [
      [52, 72],
      [80, 100],
    ],
    flash: [
      [48, 0.8, 9],
      [80, 0.85, 8],
    ],
  };
export const FRAMES = Math.round(END * BEAT * 30);
// What the old man says, on the black, each half when he begins to say it (seconds): "Turn it down." "It is one o'clock." It stands until the first stroke
const LINE = [
  [0.36, 'आवाज कमी करा.'],
  [2.08, '१ वाजलाय.'],
];
// The digit is written in another font, because that of the words draws it like a Latin 1
export const FONTS = [['Digit', 'anekx']];
// The words in the opening, and at the end the picture goes to black after the stroke
export function paint(x, seconds, { W, H, T }) {
  if (seconds < CUTS[1][0] * BEAT - 0.01) {
    x.save();
    x.fillStyle = '#fff';
    for (const [i, [from, text]] of LINE.entries()) {
      if (seconds < from - 0.034) continue;
      const parts = text.split(/(१)/).filter(Boolean),
        font = (p) => (x.font = p === '१' ? `${182 * T}px Digit` : `700 ${172 * T}px Big`),
        wide = parts.map((p) => (font(p), x.measureText(p).width));
      x.globalAlpha = Math.min(1, (seconds - from) / 0.1 + 0.34) * 0.94;
      let at = W / 2 - wide.reduce((a, b) => a + b, 0) / 2;
      for (const [k, p] of parts.entries()) {
        font(p);
        x.fillText(p, at, H * 0.485 + i * 205 * T);
        at += wide[k];
      }
    }
    x.restore();
  }
  const k = (seconds / BEAT - GO) / FADE;
  if (k <= 0) return;
  x.globalAlpha = Math.min(1, k) ** 1.4;
  x.fillStyle = '#000';
  x.fillRect(0, 0, W, H);
  x.globalAlpha = 1;
}
