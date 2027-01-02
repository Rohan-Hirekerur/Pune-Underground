// What the dashboard shows of Glimmer while it works (tools/crew/live.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { live } from '../tools/crew/live.mjs';

test('thinking, words and tools are told apart, letters cut in two stay whole, and the speed is measured', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'live-')),
    file = path.join(dir, 'live.json');
  let t = 1000;
  const l = live(file, { piece: 3, title: 'x' }, () => t),
    take = l.answer(),
    say = (delta, more) => Buffer.from(`1a\r\ndata: ${JSON.stringify({ choices: [{ delta }], ...more })}\n\n\r\n`);
  l.asked();
  for (const d of [{ reasoning_content: 'hm ' }, { reasoning_content: 'पुणे' }, { content: 'a' }])
    for (const b of say(d)) take(Buffer.from([b]));
  take(
    say(
      { tool_calls: [{ function: { name: 'edit', arguments: '{}' } }] },
      { timings: { predicted_per_second: 31.27 } },
    ),
  );
  take(Buffer.from('data: {broken\n'));
  l.end();
  const s = JSON.parse(fs.readFileSync(file, 'utf8'));
  assert.deepEqual(
    s.parts.map((p) => [p.kind, p.text]),
    [
      ['think', 'hm पुणे'],
      ['say', 'a'],
      ['tool', '\nedit {}'],
    ],
  );
  assert.equal(s.average, 31.3);
  assert.equal(s.tokens, 4);
  assert.equal(s.phase, 'over');
  // only the newest is kept
  const long = l.answer();
  for (let i = 0; i < 30; i++) long(say({ content: 'b'.repeat(1000) }));
  l.end();
  assert.equal(
    JSON.parse(fs.readFileSync(file, 'utf8')).parts.reduce((n, p) => n + p.text.length, 0),
    12000,
  );
  fs.rmSync(dir, { recursive: true });
});
