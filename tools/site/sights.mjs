// Which famous places the website shows on film, chosen by hand: [id in areas/<area>/sights.json, shot in tools/teaser/shots.js, where the middle of the upright cut is, from 0 to 1, and after how many pictures the upright film ends, if not after all].
// The words come from the game. Filming one takes some minutes: ALL=1 WIDE=1 DPR=1 node tools/teaser/film.mjs sbalg, then node tools/site/pictures.mjs sights
export const SIGHTS = [
  ['balgandharva', 'sbalg', 0.48, 178],
  ['fergusson', 'sferg', 0.56],
  ['tanpura', 'stanp', 0.5],
  ['karve', 'skarve', 0.5],
];
