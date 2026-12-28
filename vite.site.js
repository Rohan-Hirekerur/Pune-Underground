// Builds the website: the page at the root and what it needs, beside the game that vite.config.js has built before (npm run build). Apart from it, so that a new
// sentence on the website is not a new version of the game, which every player would have to fetch.
// PUNE_PLAY=soon (npm run build:soon) builds the website alone: /play says that the game is coming, and nothing of the game is uploaded but what the page shows.
import fs from 'node:fs';
import path from 'node:path';
import { found, SOON } from './tools/site.mjs';
import { soon } from './tools/site/home.mjs';
const OUT = path.join(import.meta.dirname, 'dist'),
  // of public/, what the page itself uses
  NEEDS = ['_headers', 'licences.txt', 'share.jpg', 'icons', 'site', 'intro', 'music', 'car/maval.glb', 'car/retro.glb', 'areas/index.json']; // prettier-ignore
const alone = {
  name: 'alone',
  writeBundle() {
    if (!SOON) return;
    for (const f of NEEDS) fs.cpSync(path.join(import.meta.dirname, 'public', f), path.join(OUT, f), { recursive: true }); // prettier-ignore
    fs.writeFileSync(path.join(OUT, 'play.html'), soon());
    console.log('The website alone: /play says that the game is coming.');
  },
};
export default {
  plugins: [found({ emit: true }), alone],
  publicDir: false,
  build: {
    target: 'esnext',
    emptyOutDir: SOON,
    assetsDir: 'site/assets',
    chunkSizeWarningLimit: 4000,
    rollupOptions: { input: 'index.html' },
  },
};
