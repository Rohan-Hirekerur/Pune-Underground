// The film tools can work at another pace and size than those of the teasers (#114). Only what can be told without a browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { settings, used } from '../tools/teaser/frames.mjs';
import { CUTS, END, HEARD, TEXT } from '../tools/lyrics/one-to-four.mjs';
import { SHOTS } from '../tools/lyrics/scenes.js';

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
  for (const f of ['film.mjs', 'cut.mjs', 'picture.js', 'sound.mjs']) {
    assert.match(read(f), /from '\.\/frames\.mjs'|\/tools\/teaser\/frames\.mjs/, `${f} uses frames.mjs`);
    assert.doesNotMatch(read(f), /\* 30\b|\/ 30\b|'-framerate', '30'|'-g', '30'/, `${f} still counts 30 a second`);
  }
  assert.doesNotMatch(read('film.mjs'), /every: [^\n]*sub: 1, seed, send \}/, 'a quick look needs the pace too');
});
test('several can film at once: no fixed port for the pictures', () => {
  const film = fs.readFileSync(new URL('../tools/teaser/film.mjs', import.meta.url), 'utf8');
  assert.match(film, /\.listen\(0, '127\.0\.0\.1'\)/);
  assert.doesNotMatch(film, /127\.0\.0\.1:\d/);
});
test('the first music video: every clip exists, is long enough, and comes after the one before', () => {
  CUTS.forEach(([t, shot, from], i) => {
    const to = CUTS[i + 1]?.[0] ?? END;
    assert.ok(SHOTS[shot], `there is no shot ${shot}`);
    assert.ok(to > t, `the clip at ${t.toFixed(1)} s ends before it begins`);
    assert.ok(from + to - t <= SHOTS[shot].secs + 0.02, `${shot} at ${t.toFixed(1)} s is over before its clip is`);
  });
  for (const [shot] of HEARD)
    assert.ok(
      CUTS.some((c) => c[1] === shot),
      `${shot} is heard but not seen`,
    );
});
test('and every line on it has its English, and none lies over the next', () => {
  assert.ok(TEXT.length > 40);
  TEXT.forEach((l, i) => {
    assert.ok(l.en, `no English for ${l.mr}`);
    assert.ok(l.to > l.from, l.mr);
    if (i) assert.ok(l.from >= TEXT[i - 1].to - 1e-6, `${l.mr} begins too early`);
  });
});
