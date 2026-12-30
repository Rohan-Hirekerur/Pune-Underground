// The dashboard of the crew (tools/crew/dash.mjs): what it makes of the record. Also the rules for giving a piece of work (give.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { outside, readTask } from '../tools/crew/give.mjs';
import { onePiece, serve, state } from '../tools/crew/dash.mjs';
const at = (m) => new Date(Date.UTC(2027, 0, 4, 10, m)).toISOString(),
  e = (m, piece, what, by, more) => ({ at: at(m), piece, what, by, ...more }),
  given = (m, n) => e(m, n, 'given', 'Claude', { title: `Title ${n}`, wish: `Wish ${n}` }),
  log = [
    given(0, 1),
    e(1, 1, 'working', 'Glimmer', { round: 1 }),
    e(5, 1, 'review', 'Claude', { round: 1, files: ['a.js'] }),
    e(6, 1, 'taken', 'Claude', { why: 'It works' }),
    given(10, 2),
    e(11, 2, 'working', 'Glimmer', { round: 1 }),
    e(20, 2, 'stuck', 'Glimmer', { why: 'Three rounds' }),
    given(21, 3),
    e(22, 3, 'review', 'Claude'),
    e(23, 3, 'question', 'Claude', { why: 'Red or blue?' }),
    given(30, 4),
    e(31, 4, 'working', 'Glimmer', { round: 1 }),
    e(35, 4, 'failed', 'program', { round: 1, why: 'A test' }),
    e(36, 4, 'working', 'Glimmer', { round: 2 }),
    given(37, 5),
    e(38, 5, 'dropped', 'Claude', { why: 'Not needed' }),
  ];

test('each piece stands in exactly one list, by its last event', () => {
  const s = state(log, at(0), at(40));
  assert.equal(s.now, at(40));
  assert.equal(s.lastVisit, at(0));
  assert.deepEqual(s.waiting, [
    { piece: 3, title: 'Title 3', wish: 'Wish 3', question: 'Red or blue?', since: at(23) },
  ]);
  assert.deepEqual(s.stuck, [
    { piece: 2, title: 'Title 2', wish: 'Wish 2', by: 'Glimmer', why: 'Three rounds', at: at(20) },
  ]);
  assert.deepEqual(s.running, [
    { piece: 4, title: 'Title 4', wish: 'Wish 4', by: 'Glimmer', station: 'working', round: 2, since: at(36) },
  ]);
  // newest first
  assert.deepEqual(s.finished, [
    { piece: 5, title: 'Title 5', wish: 'Wish 5', result: 'dropped', why: 'Not needed', at: at(38) },
    { piece: 1, title: 'Title 1', wish: 'Wish 1', result: 'taken', why: 'It works', at: at(6) },
  ]);
});

test('finished pieces from before the last visit are left out; open ones never are', () => {
  const s = state(log, at(30), at(40));
  assert.deepEqual(s.finished.map((p) => p.piece), [5]); // prettier-ignore
  assert.equal(s.waiting.length, 1);
  assert.equal(s.stuck.length, 1, 'stuck stays until somebody deals with it');
  assert.equal(state(log, undefined, at(40)).finished.length, 2, 'the first visit shows everything');
  assert.equal(state(log, 'nonsense', at(40)).finished.length, 2);
});

test('what was finished before the last visit stands under earlier, newest first, at most 30', () => {
  const s = state(log, at(39), at(40));
  assert.deepEqual(s.finished, []);
  assert.deepEqual(s.earlier.map((p) => p.piece), [5, 1]); // prettier-ignore
  assert.deepEqual(s.earlier[1], { piece: 1, title: 'Title 1', wish: 'Wish 1', result: 'taken', why: 'It works', at: at(6) }); // prettier-ignore
  assert.deepEqual(state(log, at(30), at(40)).earlier.map((p) => p.piece), [1]); // prettier-ignore
  assert.deepEqual(state(log, undefined, at(40)).earlier, [], 'the first visit has nothing earlier');
  const many = Array.from({ length: 40 }, (_, i) => [given(i, i + 1), e(i, i + 1, 'taken', 'Claude')]).flat(),
    all = state(many, at(50), at(55)).earlier;
  assert.equal(all.length, 30);
  assert.equal(all[0].piece, 40);
});

test('an empty record is no fault', () => {
  const s = state([], undefined, at(40));
  assert.deepEqual([s.waiting, s.finished, s.stuck, s.running], [[], [], [], []]);
});

test('one piece with everything that happened to it', () => {
  const p = onePiece(log, 4);
  assert.equal(p.title, 'Title 4');
  assert.equal(p.wish, 'Wish 4');
  assert.deepEqual(p.events.map((x) => x.what), ['given', 'working', 'failed', 'working']); // prettier-ignore
  assert.equal(onePiece(log, 99), null);
});

test('the server answers on this computer only, and only what it should', async () => {
  const s = await serve(0),
    { address, port } = s.address(),
    get = (p, o) => fetch(`http://127.0.0.1:${port}${p}`, o);
  try {
    assert.equal(address, '127.0.0.1');
    const r = await get('/state');
    assert.equal(r.status, 200);
    assert.ok(Array.isArray((await r.json()).running));
    assert.equal((await get('/piece?n=999999')).status, 404);
    for (const bad of ['/piece?n=../../x', '/piece', '/log.jsonl', '/..%2f..%2fetc/passwd'])
      assert.equal((await get(bad)).status, 404, bad);
    assert.equal((await get('/state', { method: 'POST' })).status, 405);
  } finally {
    s.closeAllConnections();
    s.close();
  }
});

test('a task says what may be changed, and nothing outside the project', () => {
  const head = (touch) => `title: A\nwish: B\ntouch: ${touch}\ncheck: node --test\n\nThe text.\n\nMore.`,
    t = readTask(head('a.js, tests/b.mjs'));
  assert.deepEqual(t.touch, ['a.js', 'tests/b.mjs']);
  assert.equal(t.text, 'The text.\n\nMore.');
  for (const bad of ['../x', '/etc/passwd', 'a/../../x', 'a.js,,']) assert.throws(() => readTask(head(bad)), bad);
  assert.throws(() => readTask('title: A\n\nText'), /wish/);
  assert.deepEqual(outside(['a.js', 'package.json'], t.touch), ['package.json']);
});
