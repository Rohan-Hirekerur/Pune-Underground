// Gives one small piece of work to Glimmer, the local model, and writes down what happens (docs/crew.md).
//   node tools/crew/give.mjs task.md     a new piece: works on a copy in a sealed box, checks it, at most three rounds
//   node tools/crew/give.mjs again 4 "what is wrong"     sends piece 4 back with a correction
//   node tools/crew/give.mjs ask 4 "question"     waits for the user      answer 4 "what they said"
//   node tools/crew/give.mjs take 4 "why it is good"     brings piece 4 into the project, without a commit
//   node tools/crew/give.mjs drop 4 "why"
// A task begins with lines "title:", "wish:", "touch: file, file" and "check: command", if needed also "with: file, file" (files of the project that are not committed yet), then an empty line, then the text.
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { live } from './live.mjs';
const HERE = path.dirname(fileURLToPath(import.meta.url)),
  PROJECT = path.resolve(HERE, '../..'),
  HOME = process.env.CREW_HOME ?? path.join(os.homedir(), 'pune-crew'), // the record and the copies, outside the project
  AGENT = path.join(os.homedir(), 'pune-exam/qwen'),
  LOG = path.join(HOME, 'log.jsonl'),
  ROUNDS = 3,
  MINUTES = 20,
  MODEL = 5290;

export const readTask = (text) => {
  const [head, ...rest] = text.replaceAll('\r', '').split('\n\n'),
    t = Object.fromEntries(head.split('\n').map((l) => [l.split(':')[0].trim(), l.slice(l.indexOf(':') + 1).trim()]));
  for (const k of ['title', 'wish', 'touch', 'check']) if (!t[k]) throw new Error(`The task has no line "${k}:"`);
  t.touch = t.touch.split(',').map((f) => f.trim());
  if (t.touch.some((f) => !f || path.isAbsolute(f) || f.split('/').includes('..')))
    throw new Error('"touch:" names files inside the project');
  t.with = t.with ? t.with.split(',').map((f) => f.trim()) : [];
  return { ...t, text: rest.join('\n\n').trim() };
};
// What was changed although it is not part of the task
export const outside = (changed, touch) => changed.filter((f) => !touch.includes(f));

const events = () =>
  fs.existsSync(LOG) ? fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []; // prettier-ignore
const note = (piece, what, by, more = {}) => {
  fs.mkdirSync(HOME, { recursive: true });
  fs.appendFileSync(LOG, JSON.stringify({ at: new Date().toISOString(), piece, what, by, ...more }) + '\n');
  console.log(`piece ${piece}: ${what}${more.why ? ` (${more.why.slice(0, 300)})` : ''}`);
};
const folder = (n) => path.join(HOME, 'pieces', String(n));
// The history of the copy lies outside the box, so that nothing in it can be changed from within
const git = (n, ...args) =>
  execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'core.fsmonitor=false', `--git-dir=${folder(n)}/base.git`, `--work-tree=${folder(n)}/work`, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }); // prettier-ignore

function lay(n, more) {
  const d = folder(n);
  fs.mkdirSync(d + '/work', { recursive: true });
  fs.mkdirSync(d + '/me/.qwen', { recursive: true });
  execFileSync('bash', ['-c', 'set -o pipefail; git -C "$1" archive HEAD | tar -x -C "$2"', '_', PROJECT, d + '/work']);
  for (const f of more) fs.cpSync(path.join(PROJECT, f), path.join(d, 'work', f));
  fs.mkdirSync(d + '/work/node_modules', { recursive: true });
  execFileSync('git', ['init', '-q', '--bare', d + '/base.git']);
  git(n, 'add', '-A');
  git(n, '-c', 'user.name=crew', '-c', 'user.email=crew@localhost', 'commit', '-q', '-m', 'start');
  const model = { name: 'local', generationConfig: { contextWindowSize: 65536, timeout: 1800000, samplingParams: { max_tokens: 16000 } } }; // prettier-ignore
  fs.writeFileSync(
    d + '/me/.qwen/settings.json',
    JSON.stringify({
      security: { auth: { selectedType: 'openai' } },
      privacy: { usageStatisticsEnabled: false },
      model,
    }),
  );
}
// One command in the sealed box: it sees the copy and the programs, no network and nothing else of this computer
function box(n, out, command, extra = [], env = {}) {
  const d = folder(n),
    node = path.dirname(path.dirname(process.execPath)),
    ro = (a, b = a) => ['--ro-bind', a, b],
    args = ['--unshare-all', '--die-with-parent', '--new-session', '--clearenv', ...ro('/usr'), '--symlink', 'usr/bin', '/bin', '--symlink', 'usr/lib', '/lib', '--symlink', 'usr/lib64', '/lib64', ...ro('/etc'), '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp', ...ro(node, '/node'), '--bind', d + '/work', '/work', ...ro(PROJECT + '/node_modules', '/work/node_modules'), ...extra, '--chdir', '/work']; // prettier-ignore
  for (const [k, v] of Object.entries({ HOME: '/tmp', PATH: '/node/bin:/usr/bin', LANG: 'C.UTF-8', ...env }))
    args.push('--setenv', k, v);
  const file = fs.openSync(out, 'w'),
    p = spawn('bwrap', [...args, ...command], { stdio: ['ignore', file, file] }),
    stop = setTimeout(() => p.kill('SIGKILL'), MINUTES * 60000);
  return new Promise((yes, no) => {
    p.on('error', no);
    p.on('close', (code) => {
      clearTimeout(stop);
      fs.closeSync(file);
      yes(code);
    });
  });
}
async function work(n, task, wrong) {
  const d = folder(n),
    sock = d + '/net.sock',
    before = events().filter((e) => e.piece === n && e.what === 'working').length,
    show = live(HOME + '/live.json', { piece: n, title: task.title });
  fs.rmSync(sock, { force: true });
  const door = net.createServer((c) => {
    const s = net.connect(MODEL, '127.0.0.1');
    c.pipe(s).pipe(c);
    c.on('data', show.asked);
    s.on('data', show.answer());
    c.on('error', () => s.destroy());
    s.on('error', () => c.destroy());
  });
  await new Promise((yes) => door.listen(sock, yes));
  try {
    for (let round = before + 1; round <= before + ROUNDS; round++) {
      note(n, 'working', 'Glimmer', { round });
      const say = `${task.text}\n\nYou may change or create only: ${task.touch.join(', ')}. The project lies in the current folder, /work.\nThis check must pass: ${task.check}\nRun it yourself. Then answer with one line: DONE and what you made, or BLOCKED and why.${wrong ? `\n\nYour earlier work is still there. What is wrong with it:\n${wrong}` : ''}`,
        code = await box(
          n,
          `${d}/round-${round}.json`,
          ['node', '/inner.mjs'],
          ['--ro-bind', AGENT, '/qwen', '--ro-bind', HERE + '/inner.mjs', '/inner.mjs', '--bind', sock, '/net.sock', '--bind', d + '/me', '/me'], // prettier-ignore
          { HOME: '/me', TASK: say, OPENAI_API_KEY: 'none', OPENAI_BASE_URL: `http://127.0.0.1:${MODEL}/v1`, OPENAI_MODEL: 'local' }, // prettier-ignore
        );
      git(n, 'add', '-A');
      const changed = git(n, 'diff', '--cached', '--name-only', '--no-renames', 'HEAD').trim().split('\n').filter(Boolean), // prettier-ignore
        extra = outside(changed, task.touch);
      if (extra.length)
        wrong = `You changed files that are not yours: ${extra.join(', ')}. Put them back as they were.`;
      else if (!changed.length)
        wrong = code === 0 ? 'Nothing was changed.' : `You ran out of time or stopped (${code}).`; // prettier-ignore
      else {
        note(n, 'checking', 'program', { round });
        const out = `${d}/check-${round}.txt`;
        if ((await box(n, out, ['bash', '-c', task.check])) === 0) {
          fs.writeFileSync(d + '/patch.diff', git(n, 'diff', '--cached', '--binary', '--no-ext-diff', 'HEAD'));
          return note(n, 'review', 'Claude', {
            round,
            files: changed,
            ...(code === 0 ? {} : { why: 'Glimmer ran out of time, but the check passes' }),
          });
        }
        wrong = `The check failed:\n${fs.readFileSync(out, 'utf8').slice(-2500)}`;
      }
      note(n, 'failed', 'program', { round, why: wrong });
    }
    note(n, 'stuck', 'Glimmer', { why: `${ROUNDS} rounds, and it still does not pass. Last: ${wrong}`.slice(0, 600) });
  } finally {
    door.close();
    show.end();
  }
}
// A piece that is over keeps its task, rounds, checks and patch. The copy of the project goes
const tidy = (n) => {
  for (const f of ['work', 'base.git', 'me', 'net.sock'])
    fs.rmSync(path.join(folder(n), f), { recursive: true, force: true });
};
async function main([word, number, why]) {
  if (!word) return console.log('node tools/crew/give.mjs task.md | again, ask, answer, take or drop <piece> "why"');
  const all = events(),
    n = Number(number),
    last = all.findLast((e) => e.piece === n)?.what,
    busy = () => all.some((e) => ['working', 'checking'].includes(all.findLast((x) => x.piece === e.piece).what)),
    ready = async () => {
      const ok = await fetch(`http://127.0.0.1:${MODEL}/health`).then((r) => r.ok).catch(() => false); // prettier-ignore
      if (!ok) throw new Error('Glimmer is not running');
      if (busy()) throw new Error('Glimmer is still at another piece'); // if it was cut off: drop that piece
    };
  if (!['again', 'ask', 'answer', 'take', 'drop'].includes(word)) {
    const text = fs.readFileSync(word, 'utf8'),
      task = readTask(text),
      piece = Math.max(0, ...all.map((e) => e.piece)) + 1;
    await ready();
    lay(piece, task.with);
    fs.writeFileSync(folder(piece) + '/task.md', text);
    note(piece, 'given', 'Claude', { title: task.title, wish: task.wish });
    return work(piece, task);
  }
  if (!last) throw new Error(`There is no piece ${number}`);
  if (['taken', 'dropped'].includes(last)) throw new Error(`Piece ${n} is already ${last}`);
  if (!why) throw new Error('Say why: it goes into the record');
  if (word === 'again') {
    await ready();
    note(n, 'returned', 'Claude', { why });
    return work(n, readTask(fs.readFileSync(folder(n) + '/task.md', 'utf8')), why);
  }
  if (word === 'ask') return note(n, 'question', 'Claude', { why });
  if (word === 'answer') return note(n, 'review', 'the user', { why });
  if (word === 'drop') {
    note(n, 'dropped', 'Claude', { why });
    return tidy(n);
  }
  if (last !== 'review') throw new Error(`Piece ${n} is at "${last}", not ready to be taken`);
  execFileSync('git', ['-C', PROJECT, 'apply', folder(n) + '/patch.diff'], { stdio: 'inherit' });
  note(n, 'taken', 'Claude', { why });
  tidy(n);
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
