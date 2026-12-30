// The film tools can work at another pace and size than those of the teasers (#114). Only what can be told without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { settings, used } from '../tools/teaser/frames.mjs';

test('a plan that says nothing is filmed as the teasers were: 30 pictures a second, 4K, in data/teaser', () => {
  assert.deepEqual(settings({}), { fps: 30, dpr: 2, shots: 'data/teaser' });
});
test('a plan can say how many pictures a second, how many lines, and where its shots lie', () => {
  assert.deepEqual(settings({ FPS: 60, LINES: 1440, SHOTS_AT: 'data/lyrics/shots' }), {
    fps: 60,
    dpr: 1440 / 1080,
    shots: 'data/lyrics/shots',
  });
});
test('only the pictures that the cut shows are filmed, and a few on either side', () => {
  const cuts = [
      [0, 'a', 0.5],
      [2, 'b', 0],
      [3, 'a', 2],
    ],
    from = (o) => used(cuts, 'a', 1000, { beat: 0.5, end: 4, ...o });
  // a: 0.5 to 1.5 s, and 2 to 2.5 s
  const at30 = from({ fps: 30, more: 1 });
  assert.deepEqual([at30[0], at30.at(-1), at30.length], [14, 76, 33 + 18]);
  const at60 = from({ fps: 60, more: 4 });
  assert.deepEqual([at60[0], at60.at(-1), at60.length], [26, 154, 69 + 39]);
  assert.equal(new Set(at60).size, at60.length);
  assert.deepEqual(used(cuts, 'b', 3, { beat: 0.5, end: 4, fps: 30, more: 4 }), [0, 1, 2], 'never outside the shot');
  assert.deepEqual(used(cuts, 'c', 100, { beat: 0.5, end: 4, fps: 30, more: 4 }), []);
});
test('the tools ask for these numbers, and have none of their own left', () => {
  const read = (f) => fs.readFileSync(new URL(`../tools/teaser/${f}`, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''); // prettier-ignore
  for (const f of ['film.mjs', 'cut.mjs', 'picture.js']) {
    assert.match(read(f), /from '\.\/frames\.mjs'|\/tools\/teaser\/frames\.mjs/, `${f} uses frames.mjs`);
    assert.doesNotMatch(read(f), /\* 30\b|\/ 30\b|'-framerate', '30'|'-g', '30'/, `${f} still counts 30 a second`);
  }
  assert.doesNotMatch(read('film.mjs'), /every: [^\n]*sub: 1, seed, send \}/, 'a quick look needs the pace too');
});
