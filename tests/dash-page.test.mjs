// The page of the dashboard (tools/crew/dash.html): what can be told without a browser
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const page = fs.readFileSync(new URL('../tools/crew/dash.html', import.meta.url), 'utf8'),
  scripts = [...page.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);

test('the script of the page can be read', () => {
  assert.ok(scripts.length);
  for (const s of scripts) new vm.Script(`(async () => {${s}\n})`);
});
test('nothing comes from elsewhere, and texts of the record never become a part of the page', () => {
  assert.doesNotMatch(page, /https?:\/\/(?!127\.0\.0\.1|localhost|www\.w3\.org)/);
  assert.doesNotMatch(page, /innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\(/);
  assert.doesNotMatch(page, /sample\.json/);
});
test('it says what it should', () => {
  for (const t of [
    'Since your last visit',
    'Nothing needs you right now',
    'Nothing happened since your last visit.',
    'Nothing is running right now.',
    'Answer Claude in the chat.',
    'Earlier',
    'What was asked',
    'What was changed',
    'not recorded',
    'lost its connection',
  ])
    // prettier-ignore
    assert.ok(page.includes(t), t);
  for (const t of [
    '--vscode-editor-background',
    'prefers-color-scheme',
    'prefers-reduced-motion',
    'focus-visible',
    'visibilitychange',
    'localStorage',
  ])
    // prettier-ignore
    assert.ok(page.includes(t), t);
});
