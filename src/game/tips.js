// The hints in the pause menu (#102): one line each time it opens. What is new in this version comes first, until it was seen, then the others in turn.
// say: the same words for everybody, or its own for 'sony', 'other', 'keys' and 'touch'. A device that is not named does not get the hint. {name}: a button, by its name in keys.js.
// A new feature gets a line here with fresh: true, and with each release the ones of the version before lose theirs (skill finish-change).
export const TIPS = [
  {
    id: 'sights',
    fresh: true,
    mr: 'पुणे दर्शन',
    say: {
      pad: 'Near a famous place, hold {sight}: the city shows it to you. Progress, one tab further, counts them.',
      keys: 'Near a famous place, hold {sight}: the city shows it to you. Progress, one tab further, counts them.',
      touch: 'Near a famous place its name comes up on the right. Hold it, and the city shows it to you.',
    },
  },
  {
    id: 'progress',
    fresh: true,
    mr: 'नवा फोन? काळजी नको',
    say: 'Settings, About saves your progress in a small file. Load it on another device, and your cars and places are there.',
  },
  {
    id: 'tilt',
    fresh: true,
    mr: 'फोन हेच स्टिअरिंग',
    say: {
      touch:
        'Settings, Controls lets you steer by turning the phone like a wheel. The brake then waits under your left thumb.',
    },
  },
  {
    id: 'triggers',
    mr: 'बोटांनाही कळतं',
    say: {
      sony: 'The triggers of this controller push back: the brake gets stiff, and the tyres can be felt. Settings, Gameplay says how strong.',
      keys: 'A PS5 controller works here, with adaptive triggers. Your fingers feel the brakes.',
      touch: 'A PS5 controller works here, with adaptive triggers. Your fingers feel the brakes.',
    },
  },
  {
    id: 'dipper',
    mr: 'डिपर म्हणजे नमस्कार',
    say: {
      pad: 'Flash the headlamps with {dip}, and the traffic answers. Hold it for full beam.',
      keys: 'Flash the headlamps with {dip}, and the traffic answers. Hold it for full beam.',
      touch: 'Tap the lamp below the round map, and the traffic answers. Hold it for full beam.',
    },
  },
  {
    id: 'cockpit',
    mr: 'आत बसून बघा',
    say: {
      pad: 'Tap {camera} until you sit inside. Every car has a cockpit of its own.',
      keys: 'Press {camera} until you sit inside. Every car has a cockpit of its own.',
      touch: 'Tap the camera until you sit inside. Every car has a cockpit of its own.',
    },
  },
  {
    id: 'songs',
    mr: 'गाणं बदला',
    say: {
      pad: 'Not your song? {songs} brings another one.',
      keys: 'Not your song? {songs} brings another one.',
      touch: 'Not your song? The two arrows beside the round map bring another one.',
    },
  },
  { id: 'real', mr: 'खरं की खेळ?', say: 'Arcade forgives. Realistic does not. Settings, Gameplay lets you choose.' },
  {
    id: 'handling',
    mr: 'गाडी तुमची, सवय तुमची',
    say: 'Every car remembers its own Handling: grip, drift, brakes, gears by hand.',
  },
  {
    id: 'idle',
    mr: 'जरा थांबा, बघा',
    say: 'Stand still for half a minute and touch nothing. The camera goes for a walk round your car.',
  },
  {
    id: 'map',
    mr: 'थेट तिथेच',
    say: 'The city map takes you anywhere at once. No other way crosses Pune in three seconds.',
  },
  { id: 'things', mr: 'खांब पडतो, झाड नाही', say: 'Lamps, boards and bins give way. Trees and walls never do.' },
  {
    id: 'reset',
    mr: 'अडकलात?',
    say: {
      pad: 'Stuck? {reset} puts you back on the road. Nobody saw it.',
      keys: 'Stuck? {reset} puts you back on the road. Nobody saw it.',
      touch: 'Stuck? The round arrow at the top puts you back on the road. Nobody saw it.',
    },
  },
];
const wordsOf = (t, kind) =>
  typeof t.say === 'string' ? t.say : (t.say[kind] ?? (/sony|other/.test(kind) ? t.say.pad : undefined));
export class Tips {
  // choices: remembers which ones were shown. name(what, kind): how a button is written
  constructor(choices, name, list = TIPS) {
    Object.assign(this, { choices, name, list });
  }
  // The next one for this kind of controls: { id, mr, text, fresh }
  next(kind) {
    const mine = this.list.filter((t) => wordsOf(t, kind));
    let seen = this.choices.tips;
    if (mine.every((t) => seen.includes(t.id))) seen = seen.filter((id) => !mine.some((t) => t.id === id)); // all of them once more
    const left = mine.filter((t) => !seen.includes(t.id)),
      t = left.find((q) => q.fresh) ?? left[0];
    this.choices.set({ tips: [...seen, t.id] });
    return {
      id: t.id,
      mr: t.mr,
      fresh: !!t.fresh,
      text: wordsOf(t, kind).replace(/\{(\w+)\}/g, (_, what) => this.name(what, kind)),
    };
  }
}
