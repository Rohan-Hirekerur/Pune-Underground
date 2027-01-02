// The lock on expensive helpers, .claude/hooks/helpers.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { decide } from '../.claude/hooks/helpers.mjs';

test('small models start freely, a large one asks, and a second large one is refused', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'helpers-')),
    dir = path.join(home, 's', 'subagents'),
    ask = (tool_input, tool_name = 'Agent') =>
      decide({ tool_name, tool_input, transcript_path: path.join(home, 's.jsonl'), cwd: '.' })?.[0];
  const put = (id, model, stop_reason) =>
    fs.writeFileSync(
      path.join(dir, `agent-${id}.jsonl`),
      JSON.stringify({ type: 'assistant', message: { model, stop_reason } }),
    );
  fs.mkdirSync(dir, { recursive: true });
  assert.equal(ask({ subagent_type: 'scout' }), undefined);
  assert.equal(ask({ subagent_type: 'builder' }), undefined);
  for (const q of [{ subagent_type: 'builder', model: 'opus' }, { subagent_type: 'fork', model: 'haiku' }, {}])
    assert.equal(ask(q), 'ask');
  put('a', 'claude-sonnet-5-6', 'tool_use');
  put('b', 'claude-opus-5-6', 'end_turn');
  assert.equal(ask({ model: 'opus' }), 'ask');
  assert.equal(ask({ to: 'a' }, 'SendMessage'), undefined);
  assert.equal(ask({ to: 'b' }, 'SendMessage'), 'ask');
  put('c', 'claude-opus-5-6', 'tool_use');
  assert.equal(ask({ model: 'opus' }), 'deny');
  assert.equal(ask({ to: 'b' }, 'SendMessage'), 'deny');
  assert.equal(ask({ subagent_type: 'scout' }), undefined);
  fs.rmSync(home, { recursive: true });
});
