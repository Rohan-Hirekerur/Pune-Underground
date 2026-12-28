// The player's progress as a small file, to take it to another device or to keep it when the browser forgets (#103): what is in it, whether a file can be read, and how it joins what is here.
// No interface here: src/game/settings.js shows it. The values themselves are checked by Choices, for a file as for the store.
import { Choices } from './choices.js';
import { carById } from '../vehicle/cars.js';
const GAME = 'Pune Underground',
  FORM = 1, // a higher number only when an older game would misread the file. New fields need none
  LIMIT = 5e5; // bytes. A real one has about two thousand
// What belongs to the device and not to the player stays out of the file, and is not taken from one: a laptop's choice may be wrong for a phone.
// The graphics level too, which has a place of its own in the store (`gfx`, quality.js), and so have the version somebody skipped and the note for the next start.
// Everything else goes along, volumes and controller included, because it is a matter of taste
const DEVICE = ['full'];
const CARS = ['paints', 'setups'], // something for each car
  LISTS = ['found', 'tips'], // only ever grow
  plain = (o) => !!o && typeof o === 'object' && !Array.isArray(o),
  own = (o) => Object.fromEntries(Object.entries(o).filter(([k]) => !DEVICE.includes(k))),
  checked = (o, places) => new Choices(places, { get: () => o, set: () => {} }),
  two = (n) => String(n).padStart(2, '0');

export const fileName = (d = new Date()) =>
  `pune-underground-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}.json`;
// saved: everything in the store, also what this version does not know
export const pack = (saved, version, now = new Date()) =>
  `${JSON.stringify({ game: GAME, form: FORM, version, saved: now.toISOString(), progress: own(saved) }, null, 2)}\n`;

// What is in a file, as text: { progress, car, found, day }, or { fault } with a sentence for the player. car: its name, '' when this version does not have it. day: when it was saved, or null
export function unpack(text, places) {
  let o;
  const no = (t) => ({ fault: `${t} Nothing was changed.` });
  if (!text.trim()) return no('This file is empty.');
  try {
    o = JSON.parse(text);
  } catch {
    return no('This file is damaged, or it is something else.');
  }
  if (!plain(o) || o.game !== GAME) return no('This file is not from Pune Underground.');
  if (!plain(o.progress)) return no('There is no progress in this file.');
  const progress = own(o.progress),
    c = checked(progress, places),
    day = new Date(typeof o.saved === 'string' ? o.saved : NaN);
  return {
    progress,
    car: c.car === progress.car ? carById(c.car).name : '',
    found: c.found,
    day: Number.isNaN(day.getTime()) ? null : day,
  };
}
// The same for a file from the device, which may be a film of two gigabytes
export async function read(file, places) {
  if (file.size > LIMIT) return { fault: 'This file is far too large for saved progress. Nothing was changed.' };
  try {
    return unpack(await file.text(), places);
  } catch {
    return { fault: 'This file could not be opened. Nothing was changed.' };
  }
}
// What the store holds after loading. saved: the store of now. The file wins, but a value that means nothing here, such as a car that was taken out, leaves the player's own as it is
export function join(saved, progress, places) {
  const mine = checked(saved, places),
    theirs = checked(progress, places),
    out = { ...saved };
  for (const [k, v] of Object.entries(own(progress))) {
    if (LISTS.includes(k)) out[k] = [...new Set([...mine[k], ...theirs[k]])];
    else if (CARS.includes(k)) out[k] = { ...(plain(saved[k]) && saved[k]), ...(plain(v) && v) };
    else if (k === 'seen') {
      // which parts were open when the map was last looked at: true counts more
      const s = plain(saved.seen) ? saved.seen : {};
      if (plain(v)) out.seen = Object.fromEntries(Object.keys({ ...s, ...v }).map((a) => [a, !!(s[a] || v[a])]));
    }
    // the place may be in another part of the city, whose places are not known here. The start checks it
    else if (k === 'place' || !Object.hasOwn(theirs, k) || theirs[k] === v) out[k] = v;
  }
  return out;
}
