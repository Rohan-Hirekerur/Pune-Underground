// Is the exam for the models fair? Every task in exam.json comes from the history of the project. Its tests must fail on the project as it was before, and pass on it as it was afterwards:
//   npm run turn -- node tools/crew/exam.mjs [task ...]
// The crew uses lay() and judge() for the exam itself (docs/crew.md, #116).
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const ROOT = path.join(import.meta.dirname, '../..');
export const readExam = () => JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'exam.json'), 'utf8')).tasks;
const git = (...a) => execFileSync('git', a, { cwd: ROOT, maxBuffer: 2 ** 31 - 1 });
const unpack = (tar, dir) => execFileSync('tar', ['-xf', '-', '-C', dir], { input: tar });
// The project at one moment as plain files. Never a clone: its history holds the answers
export function lay(rev, dir) {
  fs.mkdirSync(dir, { recursive: true });
  unpack(git('archive', rev), dir);
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(dir, 'node_modules'));
}
// Puts the tests of the real commit into a folder and runs them. Whatever a worker did to the tests there is overwritten
export async function judge(task, dir) {
  unpack(git('archive', task.commit, ...task.judge), dir);
  const t = Date.now(),
    out = [],
    p = spawn(process.execPath, ['--test', '--test-reporter=tap', ...task.judge], { cwd: dir, env: { ...process.env, NODE_TEST_CONTEXT: undefined } }); // prettier-ignore
  p.stdout.on('data', (d) => out.push(d));
  p.stderr.on('data', (d) => out.push(d));
  const stop = setTimeout(() => p.kill('SIGKILL'), 240_000),
    code = await new Promise((r) => p.on('close', r));
  clearTimeout(stop);
  const text = Buffer.concat(out).toString(),
    failed = [...text.matchAll(/^not ok \d+ - (.+)$/gm)].map((m) => m[1]);
  return { pass: code === 0, failed, secs: (Date.now() - t) / 1000, text };
}
if (import.meta.main) {
  const only = process.argv.slice(2),
    tasks = readExam().filter((t) => !only.length || only.includes(t.id)),
    base = fs.mkdtempSync(path.join(os.tmpdir(), 'pune-exam-'));
  let bad = 0;
  try {
    // two at a time: more would only fight for the processor
    const queue = [...tasks],
      hand = async () => {
        for (let t; (t = queue.shift());) {
          const [before, after] = ['before', 'after'].map((w) => path.join(base, `${t.id}-${w}`));
          lay(`${t.commit}^`, before);
          lay(t.commit, after);
          const b = await judge(t, before),
            a = await judge(t, after),
            fair = !b.pass && a.pass;
          if (!fair) bad++;
          console.log(
            `${fair ? 'fair' : 'NOT FAIR'}  ${t.id.padEnd(8)} ${t.level.padEnd(6)} before: ${b.failed.length || 'none'} failed, after: ${a.failed.length || 'none'} failed, ${Math.round(a.secs)} s`,
          );
          if (!a.pass) console.log(a.failed.join('\n') || a.text.slice(-600));
          for (const d of [before, after]) fs.rmSync(d, { recursive: true, force: true });
        }
      };
    await Promise.all([hand(), hand()]);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
  process.exit(bad ? 1 : 0);
}
