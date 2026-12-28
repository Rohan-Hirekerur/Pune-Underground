import { execFileSync } from 'node:child_process';
import { logo } from './src/logo.js';
import { roll } from './src/roll.js';
import { watch } from './src/start.js';
import { found } from './tools/site.mjs';
// Builds the game, play.html. The website at the root is built by vite.site.js; the dev server here shows both.
// Which build this is (src/game/update.js). On GitHub GITHUB_REF_NAME is the tag of a release (.github/workflows/release.yml); elsewhere it is missing or the
// name of a branch, and then the game goes by the day and the commit and never asks for a newer version
const commit = () => {
    try {
      return execFileSync('git', ['rev-parse', '--short', 'HEAD'], { stdio: ['ignore', 'pipe', 'ignore'] })
        .toString()
        .trim();
    } catch {
      return '';
    }
  },
  build = {
    tag: globalThis.process.env.GITHUB_REF_NAME ?? '',
    day: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }),
    commit: commit(),
  };
// Before the stylesheet, which would hold it up
const start = {
  name: 'start',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html
        .replace('<!--start-->', () => `<script>(${watch})(window)</script>`)
        .replace('<!--logo-->', () => logo())
        .replace(
          '<!--reel-->',
          () =>
            `<video id="reel" muted loop playsinline disablepictureinpicture preload="auto" tabindex="-1" aria-hidden="true"></video><script>(${roll})(window)</script>`,
        ),
  },
};
export default {
  appType: 'mpa', // an address that does not exist is not answered with the website
  plugins: [start, found()],
  define: { __BUILD__: JSON.stringify(build) },
  server: { port: 5199, strictPort: true }, // work in progress
  preview: { port: 5210, strictPort: true }, // the finished game, at the same address as on the phone
  build: { target: 'esnext', chunkSizeWarningLimit: 4000, rollupOptions: { input: 'play.html' } },
};
