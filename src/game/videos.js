// The songs that have a music video, for the settings (#120). The addresses are in src/site/links.js, one list for the website and the game.
import { TRACKS } from './music.js';
import { VIDEOS } from '../site/links.js';
export const videos = () =>
  [TRACKS.menu, ...TRACKS.drive]
    .map((t) => ({
      id: t.file
        .split('/')
        .at(-1)
        .replace(/\.mp3$/, ''),
      t,
    }))
    .filter(({ id }) => VIDEOS[id])
    .map(({ id, t }) => ({ id, mr: t.mr, en: t.en, href: `https://www.youtube.com/watch?v=${VIDEOS[id]}` }));
