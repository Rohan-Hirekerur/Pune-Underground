// The music video of "एक ते चार बंद" (#114): which shot from which second on. Only the game itself, and the words as plain text.
//   export PLAN=tools/lyrics/one-to-four.mjs WIDE=1 NAME=one-to-four
//   node tools/teaser/film.mjs              films what is missing      node tools/teaser/cut.mjs look 0 142   a sheet, one picture for each second
//   node tools/teaser/sound.mjs long        engine and tyres           node tools/lyrics/mix.mjs              lays them under the song
//   SIZES=1440 node tools/teaser/cut.mjs    the film
// When a line is sung stands in times/one-to-four.json, which the user puts right on the page of sync.mjs.
import SUNG from './times/one-to-four.json' with { type: 'json' };
import { FONTS, clamp, corner, foot, line, name } from './look.js';
export { FONTS };
const TEMPO = 122.23, // measured, where 124 was asked for
  STEP = 60 / TEMPO,
  FIRST = 0.364,
  // to the nearest beat
  on = (t) => (t < FIRST ? 0 : FIRST + Math.round((t - FIRST) / STEP) * STEP);
export const BEAT = 1, // this plan counts in seconds
  FPS = 60,
  LINES = 1440,
  END = 141.9,
  FRAMES = Math.round(END * FPS),
  SHOTS_AT = 'data/lyrics/shots',
  SCENES = 'tools/lyrics/scenes.js',
  HOME = 'data/lyrics/one-to-four',
  SONG = 'data/lyrics/one-to-four.mp3',
  SOUND = 'data/lyrics/one-to-four/mixed.wav',
  // where engine and tyres of a shot are heard under the music: [shot, how loud]
  HEARD = [['long', 0.5]],
  // [from, shot, from where in the shot]
  CUTS = [
    // drums alone, then the old man: the shop is closed, can't you read the sign?
    [0, 'drone', 0.1],
    [2.8, 'neon', 0.2],
    [4.3, 'charge', 0.3],
    [6, 'gate', 0.1],
    [7.7, 'patya', 0.1],
    // midnight, the rain has stopped / neon on the wet road
    [10, 'rain', 0.2],
    [11.7, 'starpaisa', 0],
    [12.7, 'front', 0.3],
    // the signal is red, but the mood is green / round Goodluck Chowk
    [13.8, 'jam', 0],
    [15.8, 'good1', 0.2],
    // half a tea, bun maska / the engine says: enough already?
    [17.7, 'foodluck', 0],
    [18.7, 'idlishwar', 0],
    [19.7, 'revs', 0],
    [20.8, 'needle', 0.2],
    // FC to JM / mother asks when you are coming home
    [21.8, 'sferg', 1],
    [22.8, 'pass', 0.7],
    [23.7, 'cockpit', 0.2],
    // parking? the address? horn? the old men?
    [25.8, 'mcd', 0],
    [26.7, 'jam', 2],
    [27.8, 'naka', 0],
    [29.8, 'dash', 0],
    [30.7, 'face', 0],
    [31.8, 'kutra', 0],
    // by day it is closed, by night the car runs wild
    [33.4, 'patya', 0.9],
    [35.4, 'come', 1.2],
    [37.4, 'flank', 0.2],
    [39.6, 'gitale', 0],
    [40.6, 'checks', 0],
    [41.6, 'balg', 0],
    [43.5, 'vaishakhi', 0],
    [44.5, 'natya', 0],
    [45.5, 'slide', 0.2],
    [47.4, 'split', 0.4],
    [48.5, 'wheel', 0],
    // nobody sings: one drive in one piece
    [49.4, 'long', 0.3],
    // Lakdi Pul, an empty river / did you ever come home in time?
    [63.7, 'pul', 0],
    [65.6, 'stroll', 0.2],
    // advice is free, praise is not on sale / once wrong, no mercy
    [67.6, 'naka', 0.1],
    [69.5, 'tail', 0],
    [70.5, 'stop', 0.2],
    // the dhol beats in the chest / the tasha cracks, the wheel in the hands
    [71.5, 'launch', 0.4],
    [73.6, 'cabin', 0.3],
    // the rickshaws: not going there! / then I take the uncle to the Peths
    [75.6, 'jam', 1],
    [77.7, 'arches', 0.2],
    // the four questions again
    [80.9, 'mcd', 0],
    [81.9, 'jam', 2.4],
    [82.8, 'kutra', 0.1],
    [84.8, 'behind', 0.1],
    [86.8, 'hero', 0],
    // the chorus again
    [88.4, 'patya', 0.4],
    [90.4, 'ring', 0.3],
    [92.4, 'zed', 0.6],
    [94.2, 'idlishwar', 0.2],
    [95.2, 'gitale', 0.2],
    [96.2, 'sbalg', 1],
    [98.1, 'gate', 0],
    [100.1, 'deck', 0.4],
    [101.6, 'nose', 0.2],
    // go slow, go slow / Pune is not going anywhere
    [103.2, 'slow', 0.2],
    [107.6, 'stanp', 0.5],
    // in a hurry? in a hurry? / then why did you not leave yesterday?
    [111.5, 'jam', 1.4],
    [113.5, 'skarve', 1],
    [116.3, 'dark', 2.2],
    // the last chorus: Pune runs wild
    [119.6, 'patya', 0.6],
    [121.6, 'off', 0.1],
    [122.6, 'deck', 1.9],
    [123.6, 'race', 1.2],
    [125.6, 'past', 0.3],
    [127.4, 'vaishakhi', 0.2],
    [128.4, 'starpaisa', 0.2],
    [129.4, 'checks', 0.2],
    [130.4, 'foodluck', 0.2],
    [131.4, 'metro', 0.1],
    [133.4, 'wheel', 0.2],
    [134.9, 'sky', 0.4],
    // turn it down. It is one o'clock
    [136.7, 'hero', 1.4],
  ].map(([t, ...rest]) => [on(t), ...rest]),
  MOOD = { drops: [on(35.4), on(121.6)], fast: [on(33.4), on(103.2)], pulse: [0, 0], flash: [] }; // prettier-ignore
const NAME = { mr: 'एक ते चार बंद', en: 'CLOSED FROM ONE TO FOUR', at: on(2.8), to: on(6) },
  ENGLISH = {
    'दुकान बंद आहे. पाटी वाचता येत नाही का?': 'The shop is closed. Can’t you read the sign?',
    'रात्रीचे बारा, पाऊस थांबला': 'Midnight. The rain has stopped.',
    'ओल्या रस्त्यावर निऑन सांडला': 'Neon has spilled over the wet road.',
    'सिग्नल लाल, पण मूड हिरवा': 'The signal is red, but the mood is green.',
    'गुडलक चौकात गाडी फिरवा': 'Take the car round Goodluck Chowk.',
    'कटिंग चहा, बन मस्का': 'Half a tea, bun maska.',
    'इंजिन म्हणतं, आता बस का?': 'The engine says: enough already?',
    'एफसी ते जेएम, मारली फेरी': 'FC to JM, one round done.',
    'आई म्हणते, कधी येतोस घरी?': 'Mother asks: and when are you coming home?',
    'पार्किंग?': 'Parking?',
    'नाही! कधीच नव्हतं!': 'No! There never was!',
    'पत्ता?': 'The address?',
    'पाटी वाच, लिहिलं होतं!': 'Read the sign. It was written there!',
    'हॉर्न?': 'Horn?',
    'नको रे, सिग्नल बहिरा!': 'Don’t! The signal is deaf!',
    'काका?': 'The uncles?',
    'बघतात, देतात पहारा!': 'Watching. Standing guard!',
    'दुपारी एक ते चार, बंद! बंद!': 'One to four in the afternoon: closed! closed!',
    'रात्री एक ते चार, गाडी बेधुंद!': 'One to four at night: the car runs wild!',
    'रात्री एक ते चार, रस्ता स्वच्छंद!': 'One to four at night: the road is free!',
    'रात्री एक ते चार, पुणे बेधुंद!': 'One to four at night: Pune runs wild!',
    'लकडी पूल, खाली नदी': 'Lakdi Pul, the river below.',
    'घरी वेळेत गेलास कधी?': 'Did you ever get home in time?',
    'सल्ला मोफत, स्तुती नाही': 'Advice is free. Praise is not.',
    'चुकलास तर मग सुट्टी नाही': 'Get it wrong, and nobody lets you off.',
    'ढोल वाजतो छातीच्या आत': 'The dhol beats inside the chest.',
    'ताशा कडाडतो, स्टिअरिंग हातात': 'The tasha cracks, the wheel in my hands.',
    'रिक्षावाले म्हणतात, तिकडे नाही जाणार!': 'The rickshaw men say: not going there!',
    'मग मीच काकांना पेठेत नेणार!': 'Then I’ll take uncle to the Peths myself!',
    'हळू चालव, हळू चालव': 'Drive slowly, drive slowly.',
    'पुणे कुठेही जात नाही': 'Pune is not going anywhere.',
    'घाई आहे? घाई आहे?': 'In a hurry? In a hurry?',
    'मग कालच का निघाला नाहीस?': 'Then why didn’t you leave yesterday?',
    'आवाज कमी करा. एक वाजलाय.': 'Turn it down. It is one o’clock.',
  },
  ANSWER = 0.72; // seconds after the question
// What stands on the picture, and from when to when. A question and its answer come one after the other
export const TEXT = SUNG.filter((l) => !l.off && l.t !== null).flatMap(({ line: mr, t, e }, i, all) => {
  const to = Math.min(e ?? Infinity, (all[i + 1]?.t ?? END) - 0.02),
    [, asked, answer] = mr.match(/^(.*\?) \((.*)\)$/) ?? [];
  return (
    asked
      ? [
          [t, t + ANSWER, asked],
          [t + ANSWER, to, answer],
        ]
      : [[t, to, mr]]
  ).map(([from, until, mr]) => ({ from, to: until, mr, en: ENGLISH[mr] }));
});
export function paint(x, t, S) {
  const now = TEXT.find((l) => t >= l.from - 0.1 && t < l.to);
  if (now) foot(x, S, clamp((t - now.from + 0.1) / 0.1));
  corner(x, S);
  name(x, t, S, NAME);
  if (now) line(x, t, S, now);
  // to black with the last sound
  const k = clamp((t - END + 1.6) / 1.4);
  if (!k) return;
  x.globalAlpha = k;
  x.fillStyle = '#000';
  x.fillRect(0, 0, S.W, S.H);
  x.globalAlpha = 1;
}
