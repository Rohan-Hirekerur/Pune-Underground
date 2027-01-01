// When drawing fails during the drive (#112): the player is told, with a way to go on, instead of a still picture with sound. No browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { showGone, watchDrawing } from '../src/game/gone.js';

const bad = () => {
  throw new Error('no memory');
};
const watched = () => {
  const said = [];
  return [watchDrawing((why) => said.push(why)), said];
};
test('a picture that fails now and then is nothing to speak of', () => {
  const [w, said] = watched();
  for (let i = 0; i < 600; i++) w.draw(i % 3 ? () => {} : bad);
  assert.deepEqual(said, []);
});
test('30 failed pictures among the last 60: it is said once, with the reason, and nothing is thrown', () => {
  const [w, said] = watched();
  for (let i = 0; i < 29; i++) w.draw(bad);
  assert.deepEqual(said, []);
  for (let i = 0; i < 100; i++) w.draw(bad);
  assert.deepEqual(said, ['no memory']);
});
test('a fault that the graphics chip reports by itself counts for the picture that is drawn next, however many come at once', () => {
  const [w, said] = watched();
  for (let i = 0; i < 50; i++) w.fault('a');
  w.draw(() => {});
  assert.deepEqual(said, []);
  for (let i = 0; i < 29; i++) {
    w.fault('buffer too large');
    w.draw(() => {});
  }
  assert.deepEqual(said, ['buffer too large']);
});
test('a fault in the work before the picture does not stop the loop, and is said like one in the drawing', () => {
  const [w, said] = watched();
  let drawn = 0;
  for (let i = 0; i < 40; i++) {
    w.work(bad);
    w.draw(() => drawn++);
  }
  assert.equal(drawn, 30);
  assert.deepEqual(said, ['no memory']);
});
test('a lost chip is said at once, and after that nothing is drawn any more', () => {
  const [w, said] = watched();
  let drawn = 0;
  w.lost('device lost');
  w.lost('again');
  w.draw(() => drawn++);
  assert.deepEqual(said, ['device lost']);
  assert.equal(drawn, 0);
  assert.equal(w.over, true);
});

// As much of a page as the message needs
class El {
  constructor(tag) {
    Object.assign(this, { tag, kids: [], on: {}, textContent: '', className: '', attributes: {} });
  }
  append(...l) {
    this.kids.push(...l);
  }
  setAttribute(k, v) {
    this.attributes[k] = v;
  }
  addEventListener(n, f) {
    this.on[n] = f;
  }
  focus() {
    El.focused = this;
  }
  all() {
    return [this, ...this.kids.flatMap((k) => k.all())];
  }
}
const page = (options) => {
  const body = new El('body'),
    did = [],
    doc = { body, createElement: (t) => new El(t) };
  El.focused = null;
  const box = showGone(doc, { why: 'no memory', simpler: () => did.push('simpler'), again: () => did.push('again'), ...options }); // prettier-ignore
  return { body, box, did, buttons: body.all().filter((e) => e.tag === 'button') };
};
test('the message: Marathi first, English second, the reason small, simpler graphics as the first way on', () => {
  const { body, box, did, buttons } = page();
  assert.deepEqual(body.kids, [box]);
  assert.equal(box.className, 'halt gone');
  assert.equal(box.attributes.role, 'alert');
  const p = box.kids[0];
  assert.deepEqual([p.tag, ...p.kids.map((k) => k.tag)], ['p', 'b', 'span']);
  assert.equal(p.kids[0].lang, 'mr');
  assert.equal(p.kids[0].textContent, 'चित्र थांबलं. गाडी नाही, ग्राफिक्स दमले.');
  assert.equal(p.kids[1].textContent, 'The picture has stopped. Not the car, the graphics are worn out.');
  assert.deepEqual(
    buttons.map((b) => [b.className, ...b.kids.map((k) => k.textContent)]),
    [
      ['go', 'साध्या ग्राफिक्सवर चालू ठेवा', 'Go on with simpler graphics'],
      ['go', 'पुन्हा सुरू करा', 'Start again'],
    ],
  );
  assert.equal(El.focused, buttons[0]);
  const small = box.kids.at(-1);
  assert.deepEqual([small.tag, small.textContent], ['small', 'no memory']);
  for (const b of buttons) b.on.click({ stopPropagation() {} });
  assert.deepEqual(did, ['simpler', 'again']);
});
test('where the graphics are the simplest already, only the new start is offered', () => {
  const { buttons, did } = page({ simpler: null });
  assert.equal(buttons.length, 1);
  assert.equal(El.focused, buttons[0]);
  buttons[0].on.click({ stopPropagation() {} });
  assert.deepEqual(did, ['again']);
});
