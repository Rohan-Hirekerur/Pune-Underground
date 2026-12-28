// The rules of the crew of local workers (tools/crew, docs/crew.md, #116): that they fit together, and that contradictions are found. The crew itself comes later.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { faults, readRecipe, readRules } from '../tools/crew/rules.mjs';
import { readExam } from '../tools/crew/exam.mjs';
const real = readRules(),
  // a copy with one thing changed for the worse, and what has to be said about it
  spoilt = (change) => {
    const r = structuredClone(real);
    change(r);
    return faults(r);
  },
  finds = (what, change) => {
    const f = spoilt(change);
    assert.ok(
      f.some((l) => l.includes(what)),
      `should have said "${what}", but said: ${f.join(' | ') || 'nothing'}`,
    );
  },
  recipe = (r, name) => r.recipes.find((q) => q.file === name);

test('process, limits and recipes fit together', () => {
  assert.deepEqual(faults(real), []);
  assert.ok(real.recipes.length >= 9, 'all recipes were read');
});

test('workers never hand anything to each other', () => {
  finds('two workers without anybody between them', (r) => (r.process.ways.code.work.next = 'tests'));
  finds('two workers without anybody between them', (r) => (r.process.ways.map.work.next = 'inspect'));
  finds('must not see "project after"', (r) => r.process.stations.tests.sees.push('project after'));
  finds('must not see "message of the tester"', (r) => r.process.stations.work.sees.push('message of the tester'));
  finds('must not see "nothing named"', (r) => delete r.process.stations.inspect.sees);
});

test('nothing comes into the game past the gates, the session, the phone and the user', () => {
  finds('without "review"', (r) => (r.process.ways.map.inspect.next = 'commit'));
  finds('only the session and the user may', (r) => (r.process.ways.map.inspect.next = 'commit'));
  finds('without passing "batch"', (r) => (r.process.ways.map.commit.next = 'judge'));
  finds('without "judge"', (r) => (r.process.ways.code.batch.pass = 'main'));
  finds('without passing "gates"', (r) => (r.process.ways.map.wish.next = 'review'));
  finds('without passing "test gates"', (r) => {
    r.process.ways.code.tests.next = 'join';
    r.process.ways.code.join['waits for'] = ['gates', 'tests'];
  });
  // what failed must not be accepted all the same: the first version of the process allowed that
  finds('without passing "gates"', (r) => (r.process.ways.map.gates.stuck = 'review'));
  finds('without passing "join"', (r) => (r.process.ways.code.join.fail = 'review'));
  finds('without passing "batch"', (r) => (r.process.ways.code.batch.fail = 'judge'));
  finds('"no" at "show" can be accepted', (r) => (r.process.ways.map.show.no = 'review'));
  finds('"stuck" at "test gates" can be accepted', (r) => (r.process.ways.code['test gates'].stuck = 'review'));
  finds('does not come to the user', (r) => (r.process.ways.code.review['accept what shows'] = 'commit'));
});

test('no piece gets lost on its way', () => {
  finds('which does not exist', (r) => (r.process.ways.sort.review.drop = 'nowhere'));
  finds('gets stuck in "show"', (r) => delete r.process.ways.map.show);
  finds('no way leads out of', (r) => (r.process.ways.ask.gates = { fail: 'work' }));
  finds('which never comes', (r) => r.process.ways.code.join['waits for'].push('judge'));
  finds('nothing leads to "inspect"', (r) => (r.process.ways.map.gates.pass = 'review'));
  finds('nobody called "robot"', (r) => (r.process.stations.review.who = 'robot'));
});

test('limits stay where they mean something, and what guards the crew is closed to it', () => {
  finds('limit "message" is 5000', (r) => (r.limits.message.characters = 5000));
  finds('limit "fps" is 30', (r) => (r.limits.floor.fps = 30));
  finds('limit "breaks noticed" is 0', (r) => (r.limits.tests['noticed at least'] = 0));
  finds('limit "waiting for review" is undefined', (r) => delete r.limits['waiting for review']);
  finds('climbs to "opus"', (r) => r.limits.work.climb.push('opus'));
  finds('"tools/check.mjs" is open', (r) => (r.limits.never = r.limits.never.filter((f) => f !== 'tools/check.mjs')));
  finds(
    '"tools/crew/process.json" is open',
    (r) => (r.limits.never = r.limits.never.filter((f) => !f.includes('crew'))),
  );
  finds('no file matches "src/gone.js"', (r) => r.limits.never.push('src/gone.js'));
});

test('a recipe asks for nothing that it must not have', () => {
  finds('sees the web and the project at once', (r) => (recipe(r, 'research').project = 'yes'));
  finds('nobody checks its sources', (r) => (recipe(r, 'research').gates = ['answer']));
  finds('"src/render/**" is closed', (r) => (recipe(r, 'street').touch = 'src/render/look.js'));
  finds('"src/main.js" is closed', (r) => (recipe(r, 'street').touch = 'src/**'));
  finds(
    'changes files without the gate "tests"',
    (r) => (recipe(r, 'street').gates = ['answer', 'touch', 'size', 'layout']),
  );
  finds('may change too much', (r) => (recipe(r, 'build').lines = '2000'));
  finds('a tester changes more than tests', (r) => (recipe(r, 'test').touch = 'src/game/hud.js'));
  finds('builds and tests at the same time', (r) => (recipe(r, 'build').touch = 'tests/*.test.mjs'));
  finds(
    'nobody plants breaks',
    (r) => (recipe(r, 'test').gates = recipe(r, 'test').gates.filter((g) => g !== 'breaks')),
  );
  finds('not a model for workers', (r) => recipe(r, 'build').models.push('opus'));
  finds('does not say whether its work shows', (r) => (recipe(r, 'place').shows = ''));
});

test('a recipe is short, whole, and shows an answer that works', () => {
  const add = (r, text) => r.recipes.push(readRecipe('new', text));
  finds('its parts are', (r) => (recipe(r, 'look').text = recipe(r, 'look').text.replace('## Stop', '## Hints')));
  finds('more than a small model keeps in mind', (r) => (recipe(r, 'look').text += 'x'.repeat(9000)));
  finds(
    'not JSON',
    (r) => (recipe(r, 'words').text = recipe(r, 'words').text.replace('"sure": true }] }', '"sure": }] }')),
  );
  finds('calls itself "undefined"', (r) => add(r, 'No head at all'));
  finds('there is no way "party"', (r) => (recipe(r, 'look').way = ['party']));
});

// Whether its tests really judge the tasks needs the whole history, which GitHub does not fetch: node tools/crew/exam.mjs
test('the exam has twelve tasks that a worker can understand and is allowed to do', () => {
  const tasks = readExam();
  assert.equal(tasks.length, 12);
  assert.equal(new Set(tasks.map((t) => t.id)).size, 12);
  assert.deepEqual(['easy', 'medium', 'hard'].map((l) => tasks.filter((t) => t.level === l).length), [4, 5, 3]); // prettier-ignore
  for (const t of tasks) {
    assert.match(t.commit, /^[0-9a-f]{7,}$/, t.id);
    assert.ok(t.files.length && t.judge.length, t.id);
    assert.ok(t.judge.every((f) => f.startsWith('tests/')) && !t.files.some((f) => f.startsWith('tests/')), t.id);
    // what it may change is named in the task or is where the change shows, and nobody tells it which test will judge
    assert.ok(t.files.some((f) => t.task.includes(f)), `${t.id} names none of its files`); // prettier-ignore
    for (const f of t.judge) assert.ok(!t.task.includes(path.basename(f)), `${t.id} gives its test away`);
    assert.ok(t.task.length < 1300, `${t.id} is ${t.task.length} characters long`);
  }
});
