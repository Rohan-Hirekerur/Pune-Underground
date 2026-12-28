// What is wrong with the rules of the crew: its process, limits and recipes (docs/crew.md, #116). An empty list means that they fit together.
// Asked by tests/crew.test.mjs, and later by the guard before it installs a proposal: rules that contradict each other must never come into force, whoever confirmed them.
import fs from 'node:fs';
import path from 'node:path';
const HERE = import.meta.dirname,
  ROOT = path.join(HERE, '../..');
export const GATES = ['answer', 'facts', 'touch', 'size', 'layout', 'tests', 'sanity', 'breaks', 'sources'],
  MODELS = ['local', 'haiku', 'sonnet'],
  PARTS = ['Goal', 'You get', 'Steps', 'Rules', 'Stop', 'Answer', 'Example'], // of a recipe, in this order. Only Rules may be missing
  LONGEST = 6000; // characters of a recipe, about 1,500 tokens
// What a worker may be shown. Nothing here comes from another worker in words
const SEES = {
  maker: ['recipe', 'wish', 'facts', 'project', 'own gates', 'answer of the session'],
  tester: ['recipe', 'wish', 'facts', 'project before', 'number of breaks missed', 'answer of the session'],
  inspector: ['recipe', 'wish', 'project after', 'pictures', 'answer of the session'],
};
const WHO = ['worker', 'guard', 'session', 'user'],
  list = (t) => (!t || t === 'none' ? [] : t.split(',').map((s) => s.trim())),
  // where a station leads. "waits for" is no way out: a station that has it begins only when all of those are through
  targets = (step) => Object.entries(step).flatMap(([why, to]) => (why === 'waits for' ? [] : to));

export function readRecipe(name, text) {
  const head = /^---\n([\s\S]+?)\n---\n/.exec(text)?.[1] ?? '',
    f = Object.fromEntries(
      head.split('\n').map((l) => [l.slice(0, l.indexOf(':')), l.slice(l.indexOf(':') + 1).trim()]),
    );
  return { file: name, text, ...f, way: list(f.way), models: list(f.models), gates: list(f.gates) };
}
export function readRules(dir = HERE) {
  const json = (f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')),
    recipes = fs.readdirSync(path.join(dir, 'recipes')).filter((f) => f.endsWith('.md'));
  return {
    process: json('process.json'),
    limits: json('limits.json'),
    recipes: recipes.map((f) => readRecipe(f.slice(0, -3), fs.readFileSync(path.join(dir, 'recipes', f), 'utf8'))),
  };
}
// Every station that can be reached from the wish, without passing through `without`
function reach(way, without) {
  const seen = new Set(),
    waits = (s) => way[s]?.['waits for']?.some((w) => !seen.has(w) || !targets(way[w] ?? {}).includes(s));
  for (let more = ['wish'], late = []; more.length;) {
    for (const s of more.splice(0)) {
      if (seen.has(s) || s === without) continue;
      if (waits(s)) late.push(s);
      else {
        seen.add(s);
        if (way[s]) more.push(...targets(way[s]));
      }
    }
    if (!more.length) {
      more = late.filter((s) => !waits(s));
      late = late.filter((s) => !more.includes(s));
    }
  }
  return seen;
}

function processFaults({ stations, ways }) {
  const out = [];
  for (const [n, s] of Object.entries(stations)) {
    if (!WHO.includes(s.who)) out.push(`station "${n}": nobody called "${s.who}" works here`);
    if (s.who === 'worker')
      for (const v of s.sees ?? ['nothing named'])
        if (!SEES[s.role]?.includes(v)) out.push(`station "${n}": a ${s.role} must not see "${v}"`);
  }
  for (const [name, way] of Object.entries(ways)) {
    const say = (t) => out.push(`way "${name}": ${t}`),
      all = reach(way);
    if (!way.wish) say('does not begin with a wish');
    for (const [n, step] of Object.entries(way)) {
      for (const w of step['waits for'] ?? [])
        if (!way[w] || !targets(way[w]).includes(n)) say(`"${n}" waits for "${w}", which never comes`);
      if (!stations[n]) say(`there is no station "${n}"`);
      if (!all.has(n)) say(`nothing leads to "${n}"`);
      for (const t of targets(step)) {
        if (!stations[t]) say(`"${n}" leads to "${t}", which does not exist`);
        else if (!way[t] && !stations[t].end) say(`a piece gets stuck in "${t}"`);
        if (stations[n]?.who === 'worker' && stations[t]?.who === 'worker')
          say(`"${n}" hands over to "${t}": two workers without anybody between them`);
      }
      // from every station there is a way to an end
      const on = new Set(),
        next = [n];
      while (next.length) {
        const s = next.pop();
        if (!on.has(s)) on.add(s) && way[s] && next.push(...targets(way[s]));
      }
      if (![...on].some((s) => stations[s]?.end)) say(`no way leads out of "${n}"`);
    }
    // Whatever changes the game gets past the session and the user, and through every gate, before it comes to main. Not only up to the gate: a piece that failed there must not find another way
    if (all.has('commit') || all.has('main')) {
      if (!all.has('main')) say('is committed and never comes to main');
      for (const must of ['review', 'commit', 'judge'])
        if (reach(way, must).has('main')) say(`something can come to main without "${must}"`);
      for (const must of ['gates', 'batch', ...(way.tests ? ['test gates', 'join'] : [])]) {
        const { pass, ...failed } = way[must] ?? {};
        if (!pass || reach({ ...way, [must]: failed }).has('main'))
          say(`something can come to main without passing "${must}"`);
      }
      // and what failed, or got a no from the user, goes through the gates again before anybody can accept it
      for (const [n, step] of Object.entries(way))
        for (const why of ['fail', 'stuck', 'no']) {
          const on = new Set(),
            next = targets({ [why]: step[why] ?? [] });
          while (next.length) {
            const s = next.pop();
            if (!on.has(s) && !stations[s]?.gate) on.add(s) && way[s] && next.push(...targets(way[s]));
          }
          if (on.has('commit') || on.has('main')) say(`what gets "${why}" at "${n}" can be accepted all the same`);
        }
    }
    for (const [n, step] of Object.entries(way))
      for (const [why, t] of Object.entries(step))
        if (
          why !== 'waits for' &&
          ['commit', 'main'].includes(t) &&
          !['session', 'user'].includes(stations[n]?.who) &&
          n !== t
        )
          say(`"${n}" lets a piece through to "${t}" (${why}), but only the session and the user may`);
    if (way.review && way.commit && stations[way.review['accept what shows']]?.who !== 'user')
      say('what a player notices does not come to the user');
  }
  return out;
}

// Does a pattern of files reach into a closed one? Both may hold stars, so files that exist are compared as well
const inside = (a, b, files) =>
  path.matchesGlob(a.replaceAll('*', 'x'), b) || files(a).some((f) => path.matchesGlob(f, b));

function limitFaults(l, files) {
  const out = [],
    n = (name, v, from, to) =>
      (v >= from && v <= to) || out.push(`limit "${name}" is ${v}, not between ${from} and ${to}`);
  n('message', l.message?.characters, 100, 500);
  n('waiting for review', l['waiting for review'], 1, 10);
  n('rounds', l.work?.['rounds for each model'], 1, 5);
  n('minutes', l.work?.['minutes for a run'], 1, 60);
  n('Haiku a day', l.work?.['a day']?.haiku, 0, 50);
  n('Sonnet a day', l.work?.['a day']?.sonnet, 0, 10);
  n('breaks', l.tests?.breaks, 10, 100);
  n('breaks noticed', l.tests?.['noticed at least'], 0.6, 1);
  n('unhappy tests', l.tests?.['unhappy at least'], 0.5, 1);
  n('accepted unchanged', l.trust?.['accepted unchanged at least'], 0.5, 1);
  n('fps', l.floor?.fps, 55, 60);
  for (const m of l.work?.climb ?? []) if (!MODELS.includes(m)) out.push(`nobody climbs to "${m}" by themselves`);
  // what guards the crew must be closed to it
  for (const f of [
    'tools/crew/process.json',
    'tools/check.mjs',
    'tools/stamp.mjs',
    '.claude/skills/x',
    '.githooks/pre-commit',
    'CLAUDE.md',
    'src/render/look.js',
  ])
    if (!l.never?.some((p) => path.matchesGlob(f, p))) out.push(`"${f}" is open to the workers`);
  for (const p of [...(l.never ?? []), ...(l.shows?.files ?? [])])
    if (!files(p).length) out.push(`no file matches "${p}"`);
  return out;
}

function recipeFaults(r, { process: p, limits: l }, files) {
  const out = [],
    say = (t) => out.push(`recipe "${r.file}": ${t}`),
    open = r.touch?.split('>')[0].trim(),
    has = (g) => r.gates.includes(g);
  if (r.name !== r.file) say(`calls itself "${r.name}"`);
  if (!/^[1-9]\d*$/.test(r.version ?? '')) say('has no version');
  if (!SEES[r.role]) say(`there is no role "${r.role}"`);
  for (const w of r.way) if (!p.ways[w]) say(`there is no way "${w}"`);
  if (!r.way.length) say('belongs to no way');
  else if (!r.way.every((w) => Object.keys(p.ways[w] ?? {}).some((s) => p.stations[s]?.role === r.role)))
    say(`no ${r.role} works on that way`);
  for (const m of r.models) if (!MODELS.includes(m)) say(`"${m}" is not a model for workers`);
  if (r.models[0] !== 'local') say('does not begin with the local model');
  for (const g of r.gates) if (!GATES.includes(g)) say(`there is no gate "${g}"`);
  if (!has('answer')) say('nobody checks the form of its answer');
  if (!['always', 'never', 'by files'].includes(r.shows)) say('does not say whether its work shows');
  if (r.web === 'yes' && r.project !== 'no') say('sees the web and the project at once');
  if (r.web === 'yes' && !has('sources')) say('nobody checks its sources');
  if (open && open !== 'none') {
    for (const g of ['touch', 'size', 'layout', 'tests']) if (!has(g)) say(`changes files without the gate "${g}"`);
    if (!(r.files > 0 && r.files <= 5) || !(r.lines > 0 && r.lines <= 200))
      say('may change too much, or does not say how much');
    if (open.includes('/'))
      for (const c of l.never ?? []) if (inside(open, c, files)) say(`may touch "${open}", but "${c}" is closed`);
  }
  if (r.role === 'maker' && open !== 'none' && open?.startsWith('tests/')) say('builds and tests at the same time');
  if (r.role === 'tester' && !has('breaks')) say('nobody plants breaks for its tests');
  if (r.role === 'tester' && !open?.startsWith('tests/')) say('a tester changes more than tests');
  const parts = [...r.text.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
  if (parts.join() !== PARTS.filter((q) => q !== 'Rules' || parts.includes('Rules')).join())
    say(`its parts are ${parts.join(', ')}`);
  if (r.text.length > LONGEST) say(`is ${r.text.length} characters long, more than a small model keeps in mind`);
  for (const [, j] of r.text.matchAll(/```json\n([\s\S]+?)```/g))
    try {
      JSON.parse(j);
    } catch {
      say('shows an answer that is not JSON');
    }
  return out;
}
const looked = new Map(), // the same patterns are asked for again and again
  onDisk = (p) =>
    looked.get(p) ?? looked.set(p, fs.globSync(p, { cwd: ROOT, exclude: (f) => /(^|\/)node_modules$/.test(f) })).get(p);
export const faults = (rules, files = onDisk) => [
  ...processFaults(rules.process),
  ...limitFaults(rules.limits, files),
  ...rules.recipes.flatMap((r) => recipeFaults(r, rules, files)),
];
if (import.meta.main) {
  const f = faults(readRules());
  console.log(f.join('\n') || 'The rules of the crew fit together.');
  process.exit(f.length ? 1 : 0);
}
