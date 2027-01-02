// The lock on helpers (user, 2 Jan 2027: "This CANNOT be repeated", after five Opus helpers at once). Runs before Agent and SendMessage, see .claude/settings.json.
// Haiku and Sonnet start freely. Everything else, also what only inherits the model of the session, needs the user's yes, and a second one is refused while one is at work.
import fs from 'node:fs';
import path from 'node:path';

const SMALL = /haiku|sonnet/i,
  QUIET = 10 * 60e3; // a helper that wrote nothing for so long is not at work any more

// the model a helper last ran on, and whether it has finished
function last(file) {
  const all = fs.readFileSync(file, 'utf8').split('\n');
  for (let i = all.length - 1; i >= 0; i--) {
    if (!all[i].includes('"assistant"')) continue;
    try {
      const m = JSON.parse(all[i]).message;
      if (m?.model) return { model: m.model, done: m.stop_reason === 'end_turn' };
    } catch {}
  }
  return { model: '', done: false };
}

export function decide({ tool_name, tool_input: q = {}, transcript_path = '', cwd = '.' }, now = Date.now()) {
  const dir = path.join(transcript_path.replace(/\.jsonl$/, ''), 'subagents'),
    of = (id) => path.join(dir, `agent-${id}.jsonl`);
  let model = '',
    who = '';
  if (tool_name === 'SendMessage') {
    who = String(q.to ?? '');
    if (who === 'main') return null;
    if (fs.existsSync(of(who))) model = last(of(who)).model;
  } else {
    who = q.subagent_type ?? 'general-purpose';
    const own = path.join(cwd, '.claude/agents', `${who}.md`);
    if (who !== 'fork')
      model = q.model ?? (fs.existsSync(own) ? (/^model:\s*(\S+)/m.exec(fs.readFileSync(own, 'utf8'))?.[1] ?? '') : '');
  }
  if (SMALL.test(model)) return null;
  const busy = (fs.existsSync(dir) ? fs.readdirSync(dir) : []).filter((f) => {
    if (!f.endsWith('.jsonl') || f === `agent-${who}.jsonl` || now - fs.statSync(path.join(dir, f)).mtimeMs > QUIET)
      return false;
    const l = last(path.join(dir, f));
    return !SMALL.test(l.model) && !l.done;
  });
  if (busy.length)
    return [
      'deny',
      `An expensive helper is at work or was within ten minutes (${busy[0]}). Only one at a time. Use Glimmer, haiku or sonnet, or wait.`,
    ];
  return [
    'ask',
    `EXPENSIVE HELPER on ${model || 'the model of the session'}: ${q.description ?? who}. Its expected share of the 5-hour limit must have been told to you before. Start it?`,
  ];
}

if (process.argv[1]?.endsWith('helpers.mjs')) {
  const r = decide(JSON.parse(fs.readFileSync(0, 'utf8')));
  if (r)
    console.log(
      JSON.stringify({
        hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: r[0], permissionDecisionReason: r[1] },
      }),
    );
}
