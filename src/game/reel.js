// What the first screen shows while the city loads: scenes from the game, one after the other, and what is written under each. The film itself is
// made from this list by tools/intro.mjs, out of the shots of the teaser, so after a change here run that again.
// [shot of tools/teaser/shots.js, seconds, Marathi, English]. A scene without words of its own keeps those of the one before.
// Where a notice hangs in the picture, only the English is written: the Marathi can be read on the wall
export const SCENES = [
  ['putla', 3, 'कर्वे पुतळा, कोथरूड', 'Karve Putala, Kothrud'],
  ['balg', 2.1, 'बालगंधर्व रंगमंदिर', 'Bal Gandharva, JM Road'],
  ['weave', 2.7, 'फर्ग्युसन रस्ता', 'FC Road, for once without a jam'],
  ['kutra', 1.7, '', 'Beware of the dog! And even more of the owner.'],
  ['jam', 3, 'रिकामा रस्ता? पुण्यात?', 'An empty road? In Pune?'],
  ['gitale', 0.8, 'खरे रस्ते. खोटी दुकानं.', 'Real streets. Fake shops.'],
  ['starpaisa', 0.8],
  ['idlishwar', 0.8],
  ['deck', 1.7, 'कर्वे रस्ता', 'Karve Road, under the metro'],
  ['tanpura', 2.1, 'तानपुरा पूल', 'The Tanpura Bridge over the Mutha'],
  ['gate', 1.2, 'फर्ग्युसन महाविद्यालय', 'Fergusson College'],
  ['donut', 1.7, 'रस्ता ओला आहे. मजा करा.', 'The road is wet. Enjoy it.'],
  ['cockpit', 1.2, 'आत बसूनही चालवता येते.', 'You can drive from the inside, too.'],
  ['naka', 2.1, '', 'Do not ask for directions here. We are not a map.'],
  ['rain', 1.7, 'अधूनमधून पाऊस.', 'It drizzles now and then.'],
  ['zbr', 1.1, 'झेड ब्रिज', 'Z Bridge'],
  ['good1', 1.7, 'गुडलक चौक', 'Goodluck Chowk'],
  ['patya', 3, '', 'Do not disturb between 1 and 4 in the afternoon.'],
  ['flash', 1.2, 'डिपर म्हणजे नमस्कार.', 'A flash of the lamps means hello.'],
  ['hero', 5, 'रात्री पुणे आपलं असतं.', 'At night, Pune is ours.'],
];
export const LENGTH = SCENES.reduce((s, [, secs]) => s + secs, 0);
// The words that belong to a moment of the film, in seconds: [Marathi, English, how long they still hold]
export function words(t) {
  let start = 0,
    say = ['', ''];
  const at = ((t % LENGTH) + LENGTH) % LENGTH;
  for (const [, secs, mr, en] of SCENES) {
    if (en) {
      if (at < start - 1e-6) return [...say, start - at];
      say = [mr, en];
    }
    start += secs;
  }
  return [...say, LENGTH - at];
}
