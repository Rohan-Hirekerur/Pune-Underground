// The lyric video of "एक ते चार बंद" (#114): what is sung when, what is seen, and what is painted over it. Drawn by tools/teaser/cut.mjs:
//   PLAN=tools/lyrics/one-to-four.mjs WIDE=1 node tools/teaser/cut.mjs look 0 48     a sheet, one picture for each second
// All times are seconds of the user's whole take, data/lyrics/one-to-four.mp3 (not in git; the one in the game is cut to repeat).
import { FONTS, board, clamp, corner, foot, line, name, shutter } from './look.js';
export { FONTS };
const TEMPO = 122.23, // measured, where 124 was asked for
  BAR = 240 / TEMPO,
  FIRST = 0.364,
  bar = (n) => FIRST + n * BAR; // the drums begin with bar 4, the rap with 5, the questions with 13, the chorus with 17
export const BEAT = 1, // this plan counts in seconds
  END = 47.5,
  FRAMES = Math.round(END * 30),
  HOME = 'data/lyrics/one-to-four',
  SOUND = 'data/lyrics/one-to-four.mp3',
  NAME = { mr: 'एक ते चार बंद', en: 'CLOSED FROM ONE TO FOUR', at: 1.5, to: bar(3.5) },
  // [from, shot, from where in the shot]
  CUTS = [
    // drums alone, behind a shutter that goes up. Then the old man
    [0, 'sbalg', 0.2],
    [bar(2), 'weave', 0.3],
    [bar(3), 'gate', 0.2],
    [bar(3.5), 'charge', 0.4],
    [7.85, 'patya', 0.3],
    // रात्रीचे बारा, पाऊस थांबला / ओल्या रस्त्यावर निऑन सांडला
    [bar(5), 'rain', 0.2],
    [bar(5.8), 'starpaisa', 0.1],
    [bar(6), 'donut', 0.2],
    [bar(6.85), 'flash', 0],
    // सिग्नल लाल, पण मूड हिरवा / गुडलक चौकात गाडी फिरवा
    [bar(7), 'jam', 0],
    [bar(8.1), 'good1', 0.22],
    // कटिंग चहा, बन मस्का / इंजिन म्हणतं, आता बस का?
    [bar(9), 'foodluck', 0.1],
    [bar(9.38), 'idlishwar', 0.1],
    [bar(9.7), 'gitale', 0.1],
    [bar(10), 'revs', 0],
    [bar(10.7), 'tail', 0.1],
    // एफसी ते जेएम, मारली फेरी / आई म्हणते, कधी येतोस घरी?
    [bar(11), 'sferg', 1],
    [bar(12), 'cockpit', 0.2],
    [bar(12.6), 'pass', 0.3],
    // पार्किंग? पत्ता? हॉर्न? काका?
    [bar(13), 'jam', 1.9],
    [bar(13.6), 'natya', 0.07],
    [bar(14), 'naka', 0],
    [bar(15), 'face', 0],
    [bar(15.55), 'flash', 0.2],
    [bar(16), 'mcd', 0],
    [bar(16.6), 'sbalg', 5],
    // the chorus: by day a notice behind the shutter, by night the car
    [bar(17), 'patya', 0.6],
    [bar(18), 'putla', 0],
    [bar(19), 'vaishakhi', 0.1],
    [bar(19.4), 'checks', 0.1],
    [bar(20), 'deck', 0.5],
    [bar(20.88), 'dash', 0],
    [bar(21), 'mcd', 0],
    [bar(22), 'putlb', 0.25],
    [bar(22.62), 'metro', 0.1],
    [bar(23), 'hero', 0.55],
  ],
  MOOD = { drops: [bar(18)], fast: [bar(2), END], pulse: [0, 0], flash: [] }; // prettier-ignore
// [when each word begins, Marathi, English]. The times come from matching the words to the recording; what the user hears differently is put right here by hand
export const LINES = [
    [
      [7.96, 8.4, 8.6, 8.85, 9.1, 9.4, 9.6, 9.8],
      'दुकान बंद आहे. पाटी वाचता येत नाही का?',
      'The shop is closed. Can’t you read the sign?',
    ],
    [[10.2, 10.73, 11.19, 11.49], 'रात्रीचे बारा, पाऊस थांबला', 'Midnight. The rain has stopped.'],
    [[12.19, 12.55, 13.13, 13.47], 'ओल्या रस्त्यावर निऑन सांडला', 'Neon has spilled over the wet road.'],
    [[14.09, 14.55, 14.81, 15.07, 15.47], 'सिग्नल लाल, पण मूड हिरवा', 'The signal is red, but the mood is green.'],
    [[16.05, 16.57, 17.13, 17.45], 'गुडलक चौकात गाडी फिरवा', 'Take the car round Goodluck Chowk.'],
    [[18.07, 18.53, 19.07, 19.41], 'कटिंग चहा, बन मस्का', 'Half a tea, bun maska.'],
    [[20.09, 20.53, 21.17, 21.45, 21.69], 'इंजिन म्हणतं, आता बस का?', 'The engine says: enough already?'],
    [[21.95, 22.25, 22.45, 23.03, 23.37], 'एफसी ते जेएम, मारली फेरी', 'FC to JM, one round done.'],
    [[23.97, 24.3, 24.75, 25.05, 25.4], 'आई म्हणते, कधी येतोस घरी?', 'Mother asks: and when are you coming home?'],
  ],
  // The rapper asks, the crowd answers on a board: [when each word of the question begins, question, English, when the answer begins, answer, English, board, tilt]
  ASKED = [
    [[25.9], 'पार्किंग?', 'Parking?', 26.68, 'नाही! कधीच नव्हतं!', 'No! There never was!', 'yellow', -3],
    [
      [27.88],
      'पत्ता?',
      'The address?',
      28.64,
      'पाटी वाच, लिहिलं होतं!',
      'Read the sign. It was written there!',
      'blue',
      2,
    ],
    [[29.86], 'हॉर्न?', 'Horn?', 30.4, 'नको रे, सिग्नल बहिरा!', 'Don’t! The signal is deaf!', 'white', -2],
    [[31.78], 'काका?', 'The old men?', 32.3, 'बघतात, देतात पहारा!', 'Watching. Standing guard!', 'black', 3],
  ],
  // The chorus. By day the shutter comes down, a push with each बंद!, by night it flies up: [when each word begins, Marathi, English]
  CHORUS = [
    [
      [33.39, 33.84, 34.1, 34.24, 34.74, 35.24],
      'दुपारी एक ते चार, बंद! बंद!',
      'One to four in the afternoon: closed! closed!',
    ],
    [
      [35.36, 35.81, 36.07, 36.21, 36.71, 37.21],
      'रात्री एक ते चार, गाडी बेधुंद!',
      'One to four at night: the car runs wild!',
    ],
    [
      [37.32, 37.77, 38.03, 38.17, 38.67, 39.17],
      'दुपारी एक ते चार, बंद! बंद!',
      'One to four in the afternoon: closed! closed!',
    ],
    [
      [39.63, 40.08, 40.33, 40.48, 40.93, 41.18],
      'रात्री एक ते चार, रस्ता स्वच्छंद!',
      'One to four at night: the road is free!',
    ],
    [
      [41.6, 42.05, 42.3, 42.45, 42.9, 43.15],
      'दुपारी एक ते चार, बंद! बंद!',
      'One to four in the afternoon: closed! closed!',
    ],
    [
      [43.56, 44.01, 44.26, 44.41, 44.86, 45.11],
      'रात्री एक ते चार, गाडी बेधुंद!',
      'One to four at night: the car runs wild!',
    ],
    [
      [45.52, 45.97, 46.22, 46.37, 46.82, 47.07],
      'रात्री एक ते चार, रस्ता स्वच्छंद!',
      'One to four at night: the road is free!',
    ],
  ];
const all = [...LINES, ...ASKED, ...CHORUS].map((l) => l[0][0]).sort((a, b) => a - b),
  // a line stays until just before the next one
  until = (at) => Math.min((all.find((v) => v > at + 0.01) ?? END) - 0.13, at + 5);
export function paint(x, t, S) {
  const low = CHORUS.findLast((l) => t >= l[0][0] - 0.12),
    day = low && low[1].startsWith('दुपारी'),
    end = low && until(low[0][0]) + 0.13;
  if (t > 0.4) foot(x, S);
  if (day && t < end) {
    // down to the middle with the first बंद!, shut with the second
    const [one, two] = low[0].slice(-2),
      fall = (at, from, to) => from + (to - from) * Math.min(1, ((t - at + 0.09) / 0.09) ** 2),
      k = t < one - 0.09 ? 0 : t < two - 0.09 ? fall(one, 0, 0.5) : fall(two, 0.5, 1),
      hit = t >= two ? t - two : t >= one ? t - one : 9;
    shutter(x, S, k, 'बंद', '#c8141e', 16 * Math.exp(-hit * 13) * Math.cos(hit * 70));
    foot(x, S, 0.7);
  } else if (low && t < end) {
    const before = CHORUS[CHORUS.indexOf(low) - 1],
      up = (t - low[0][0] + 0.12) / 0.3;
    if (before && up < 1) shutter(x, S, 1 - up * up, 'बंद');
  }
  if (t < 1.3) shutter(x, S, 1 - clamp((t - FIRST) / 0.8) ** 2, 'बंद');
  corner(x, S);
  name(x, t, S, NAME);
  for (const [words, mr, en] of LINES) line(x, t, S, { words, mr, en, to: until(words[0]) });
  for (const [words, mr, en] of CHORUS) line(x, t, S, { words, mr, en, to: until(words[0]), px: 138, colour: mr.startsWith('दुपारी') ? '#ff5147' : undefined }); // prettier-ignore
  for (const [words, mr, en, at, answer, meaning, look, tilt] of ASKED) {
    const to = until(words[0]);
    line(x, t, S, { words, mr, en, to: Math.min(to, at + 0.05), px: 150 });
    board(x, t, S, { at, to, mr: answer, en: meaning, look, tilt, where: [0.5, 0.79], px: 96 });
  }
}
