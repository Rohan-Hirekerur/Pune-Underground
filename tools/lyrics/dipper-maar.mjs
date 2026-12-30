// The music video of "डिपर मार" (#114): which shot from which second on. Made like one-to-four.mjs, where the commands stand, with
//   export PLAN=tools/lyrics/dipper-maar.mjs WIDE=1 NAME=dipper-maar
// The shots are in maval.js. Wherever they shout "डिपर मार!", the lamps on the picture flash.
import SUNG from './times/dipper-maar.json' with { type: 'json' };
import { FONTS, clamp, corner, foot, line, name } from './look.js';
export { FONTS };
const CALL = 1.9, // as in maval.js, which the page that draws cannot load
  TEMPO = 140, // measured, where 108 was asked for
  STEP = 60 / TEMPO,
  FIRST = 0.034,
  // to the nearest beat
  on = (t) => (t < FIRST ? 0 : FIRST + Math.round((t - FIRST) / STEP) * STEP),
  // when "डिपर मार!" is shouted in each line of the three choruses
  CALLS = [38.92, 41.08, 42.8, 44.62, 47.4, 48.86, 50.56, 52.4, 92.06, 94.22, 95.94, 97.76, 100.54, 102, 103.7, 105.54, 119.48, 121.64, 123.38, 125.18, 127.96, 129.4, 131.1, 133], // prettier-ignore
  CHORUS = SUNG.filter((l) => l.line.endsWith('(डिपर मार!)')),
  LAMPS = [
    ['fFront', 'fTown', 'fAuto', 'fTop', 'fCabin', 'fBridge', 'fRoad', 'fHigh'],
    ['fTwo', 'fRain', 'fTruck', 'fUnder', 'fBus', 'fLane', 'fMetro', 'fNose'],
    ['fRoad', 'fRiver', 'fAuto', 'fTwo', 'fCabin', 'fTruck', 'fSide', 'fHigh'],
  ].flat();
export const BEAT = 1, // this plan counts in seconds
  FPS = 60,
  LINES = 1440,
  END = 139.4,
  FRAMES = Math.round(END * FPS),
  SHOTS_AT = 'data/lyrics/shots/dipper-maar',
  SCENES = 'tools/lyrics/maval.js',
  HOME = 'data/lyrics/dipper-maar',
  SONG = 'data/lyrics/dipper-maar.mp3',
  SOUND = 'data/lyrics/dipper-maar/mixed.wav',
  HEARD = [['drive', 0.5]],
  CUTS = [
    // come on back, come on back... stop!
    [0, 'nal', 0.1],
    [3.6, 'revw', 0.3],
    [6.1, 'rev', 0.2],
    [8.2, 'revc', 0.6],
    [10.1, 'revt', 1.5],
    // a truck ahead, and the poetry on its back
    [12.3, 'truck', 0.3],
    [14, 'board', 0.3],
    [15.8, 'stare', 0.3],
    [17.7, 'temple', 0.3],
    [19.3, 'stuck', 0.4],
    [21.7, 'queue', 0.2],
    [25, 'love', 0.3],
    [27.2, 'fifth', 0.4],
    // left, right, no brakes, let go
    [29.3, 'left', 0],
    [31.7, 'right', 0],
    [33.4, 'nobrake', 0.4],
    [34.8, 'free', 0.4],
    // nobody sings: one drive in one piece
    [53.8, 'drive', 0.5],
    // a mother's blessing on the rickshaw
    [62.6, 'rick', 0.1],
    [65.5, 'meter', 0.4],
    [67.9, 'tempo', 0.4],
    [69.9, 'cuts', 0.2],
    // the rear wheel dances, the front one obeys
    [72, 'dance', 0.05],
    [74.5, 'obeys', 0], // both end before the pillar that they slide towards
    // they are waiting at home / the morning tea
    [77.1, 'home', 0.3],
    [79.7, 'chai', 0.3],
    [82.3, 'left2', 0],
    [84.9, 'right2', 0],
    [86.5, 'nobrake', 2.1],
    [88.2, 'free2', 0],
    // keep your distance / the night is mine / high beam, low beam: one, two, three
    [107.4, 'sign', 0.2],
    [110.8, 'night', 0.4],
    [113, 'beams', 0],
    [115.1, 'horn', 0.4],
    // hey! We said no horn!
    [133.9, 'jammed', 0.3],
    [136.1, 'bye', 1.2],
  ]
    .map(([t, ...rest]) => [on(t), ...rest])
    .concat(CHORUS.map((l, i) => [on(l.t), LAMPS[i], +(CALL - CALLS[i] + on(l.t)).toFixed(3)]))
    .sort((a, b) => a[0] - b[0]),
  MOOD = { drops: [on(37.3), on(90.4), on(118.3)], fast: [on(33.4), on(86.5)], pulse: [0, 0], flash: [] };
export const NAME = { mr: 'डिपर मार', en: 'FLASH YOUR LIGHTS', at: on(0.8), to: on(3.6) },
  ENGLISH = {
    'येऊ दे... येऊ दे...': 'Come on back... come on back...',
    'येऊ दे, येऊ दे, येऊ दे, येऊ दे!': 'Keep coming, keep coming, keep coming!',
    'थांब, थांब, थांब... बास!': 'Stop, stop, stop... enough!',
    'आगे है ट्रक, पीछे लिखी शायरी': 'A truck ahead, poetry on its back.',
    'पढ़ते-पढ़ते भर गई मेरी डायरी': 'I’ve read so much, my diary is full.',
    '"बुरी नज़र वाले, तेरा मुँह काला"': '“You with the evil eye, may your face turn black.”',
    'मैंने भी नींबू-मिर्ची का हार डाला': 'I’ve hung up my lemon and chillies too.',
    '"जगह मिलने पर साइड दी जाएगी"': '“You will be let past when there is room.”',
    'भाई, वो जगह किस जनम में आएगी?': 'Brother, in which lifetime will that be?',
    'तेरह मेरा सात, यही गिनती प्यार की': 'Thirteen, mine, seven: that’s how love is counted.',
    'पाँचवें गियर में धड़कन सुन कार की': 'In fifth gear, listen to the heartbeat of the car.',
    'डावीकडे घे!': 'Take it left!',
    'उजवीकडे घे!': 'Take it right!',
    'घे! घे!': 'Take it! Take it!',
    'ब्रेक नको रे!': 'No brakes now!',
    'नको! नको!': 'No! No!',
    'सोड, सोड, सोड...': 'Let go, let go, let go...',
    'बास!': 'Enough!',
    'डिपर मार!': 'Flash your lights!',
    'हॉर्न नको, प्लीज!': 'No horn, please!',
    'झोपलंय शहर!': 'The city is asleep!',
    'साइड दे, भावा!': 'Let me past, brother!',
    'रात है अपनी!': 'The night is ours!',
    'रस्ता मोकळा!': 'The road is clear!',
    'थांबू नको रे!': 'Don’t stop now!',
    'रिक्षाच्या मागे "आईचा आशीर्वाद"': 'On the back of the rickshaw: “Mother’s blessing.”',
    'मीटर म्हटलं की सुरू होतो वाद': 'Say “meter”, and the argument begins.',
    '"पाहा पण प्रेमाने", म्हणतो टेम्पोवाला': '“Look, but with love,” says the tempo driver.',
    'पाहिलं प्रेमाने, तरी आडवा आला': 'I looked with love, and he still cut across me.',
    'ओल्या रस्त्यावर मागचं चाक नाचतं': 'On the wet road the rear wheel dances.',
    'पुढचं मात्र माझं सगळं ऐकतं': 'But the front one does everything I say.',
    '"घरी वाट पाहतात, सावकाश जा"': '“They are waiting at home, go slowly.”',
    'सांग त्यांना, टाका सकाळचा चहा': 'Tell them to put the morning tea on.',
    'तेरह मेरा सात!': 'Thirteen, mine, seven!',
    'चहा टाक, आई!': 'Put the tea on, mother!',
    'Horn?': '',
    'Not OK!': '',
    '...Please.': '',
    'अरे! हॉर्न नको म्हटलं ना!': 'Hey! We said no horn, didn’t we!',
  },
  // when the crowd answers in the other lines, and when the last word comes
  ANSWERS = { 29.36: [30.86], 31.78: [32.82], 33.46: [34.22], 34.86: [36.5], 82.4: [83.94], 84.96: [85.78], 86.56: [87.38], 88.32: [90], 115.12: [116.18, 117.5] }; // prettier-ignore
// What stands on the picture, and from when to when. A call and its answer come one after the other
export const TEXT = SUNG.filter((l) => !l.off && l.t !== null).flatMap(({ line: mr, t, e }, i, all) => {
  const to = Math.min(e ?? Infinity, (all[i + 1]?.t ?? END) - 0.02),
    n = CHORUS.findIndex((l) => l.t === t),
    starts = [t, ...(n < 0 ? (ANSWERS[t] ?? []) : [CALLS[n]])],
    parts = starts.length < 2 ? [mr.replace(/^\((.*)\)$/, '$1')] : mr.split(/[()]/).map((p) => p.trim()).filter(Boolean); // prettier-ignore
  return parts.map((p, k) => ({ from: starts[k], to: starts[k + 1] ?? to, mr: p, en: ENGLISH[p] }));
});
export function paint(x, t, S) {
  const now = TEXT.find(
    (l) => t >= l.from - 0.1 && t < l.to && !(t >= l.to - 0.1 && TEXT.some((n) => n.from === l.to)),
  );
  if (now) foot(x, S, clamp((t - now.from + 0.1) / 0.1));
  corner(x, S);
  name(x, t, S, NAME);
  if (now && t >= NAME.to) line(x, t, S, now);
  // to black with the last sound
  const k = clamp((t - END + 1.6) / 1.4);
  if (!k) return;
  x.globalAlpha = k;
  x.fillStyle = '#000';
  x.fillRect(0, 0, S.W, S.H);
  x.globalAlpha = 1;
}
