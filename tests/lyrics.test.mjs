// The times of the songs that the user marks by ear (#114): what is taken from the page, and the subtitles made of it
import test from 'node:test';
import assert from 'node:assert/strict';
import { rowsOf, srt } from '../tools/lyrics/sync.mjs';

test('a line ends where the key was let go, else with the next one, else after seven seconds', () => {
  const rows = rowsOf([
    { part: 'Intro', line: 'पहिली', t: 1.5, e: 3 },
    { line: 'दुसरी', t: 4 },
    { line: 'not sung', off: true },
    { line: 'तिसरी', t: 65.25 },
    { line: 'चौथी', t: 70, e: null },
  ]);
  assert.equal(
    srt(rows),
    '1\n00:00:01,500 --> 00:00:03,000\nपहिली\n\n2\n00:00:04,000 --> 00:00:11,000\nदुसरी\n\n3\n00:01:05,250 --> 00:01:10,000\nतिसरी\n\n4\n00:01:10,000 --> 00:01:17,000\nचौथी\n',
  );
});
test('anything that is not a list of lines with times is refused', () => {
  for (const bad of [null, {}, [{ line: 3 }], [{ line: 'a', t: -1 }], [{ line: 'a', t: 1, e: 'x' }]])
    assert.equal(rowsOf(bad), null);
});

test('a question about a line of a draft is kept until it is answered', () => {
  const [asked, sure] = rowsOf([{ line: 'अ', t: 1, ask: 'Is it?' }, { line: 'ब', t: 2 }]); // prettier-ignore
  assert.equal(asked.ask, 'Is it?');
  assert.ok(!('ask' in sure));
});
