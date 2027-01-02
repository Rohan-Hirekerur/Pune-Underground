// The graphics levels (#126): which one a device gets, which ones the settings offer, and what is said when it is too much
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PRO_SHOWN, levelOf, offered, struggling } from '../src/levels.js';
const keys = (...a) => offered(...a).map((q) => q[0]);

test('a computer gets the level it asks for', () => {
  for (const wish of ['light', 'full', 'pro', 'ultra']) assert.equal(levelOf({ wish }), wish);
});
test('phones and tablets end at Full, and a browser without WebGPU gets Light', () => {
  for (const wish of ['full', 'pro', 'ultra']) assert.equal(levelOf({ wish, touch: true }), 'full');
  assert.equal(levelOf({ wish: 'light', touch: true }), 'light');
  for (const wish of ['light', 'full', 'pro', 'ultra']) assert.equal(levelOf({ wish, webgl: true }), 'light');
});
test('a level that nobody knows is Full', () => {
  for (const wish of ['', 'high', 'ULTRA', null, undefined, 'constructor']) assert.equal(levelOf({ wish }), 'full');
});
test('Pro stays out of the settings until it is shown', () => {
  assert.deepEqual(keys(false, false), ['ultra', 'full', 'light']);
  assert.deepEqual(keys(false, true), ['ultra', 'pro', 'full', 'light']);
  for (const shown of [true, false]) assert.deepEqual(keys(true, shown), ['full', 'light']);
  assert.deepEqual(keys(false), keys(false, PRO_SHOWN));
  for (const q of offered(false, true)) assert.ok(q.length === 3 && q.every((t) => typeof t === 'string' && t), q[0]);
});
test('who struggles is told of the next level below that the settings offer', () => {
  assert.match(struggling('ultra', false), /Ultra graphics\. Full will/);
  assert.match(struggling('ultra', true), /Ultra graphics\. Pro will/);
  assert.match(struggling('pro', true), /Pro graphics\. Full will/);
  assert.match(struggling('full', true), /Full graphics\. Light will/);
  assert.equal(struggling('light', true), null);
});
test('the game uses these and keeps no list of its own', () => {
  const read = (f) => fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
  assert.match(read('quality.js'), /levelOf\(/);
  assert.match(read('quality.js'), /PRO = /);
  assert.match(read('game/settings.js'), /offered\(TOUCH\)/);
  assert.match(read('main.js'), /struggling\(LEVEL\)/);
  assert.doesNotMatch(read('main.js') + read('game/settings.js'), /struggling with Ultra|\['ultra', 'Ultra'/);
});
