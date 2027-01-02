// The songs in the settings lead to their music videos (#120): one list with the website, and only what has a video.
import test from 'node:test';
import assert from 'node:assert/strict';
import { videos } from '../src/game/videos.js';
import { VIDEOS } from '../src/site/links.js';

test('every song that has a video is offered once, with its address and both names', () => {
  const list = videos();
  assert.deepEqual(list.map((v) => v.id).sort(), Object.keys(VIDEOS).filter((k) => VIDEOS[k]).sort()); // prettier-ignore
  for (const v of list) {
    assert.ok(v.mr && v.en, v.id);
    assert.equal(v.href, `https://www.youtube.com/watch?v=${VIDEOS[v.id]}`);
  }
});
