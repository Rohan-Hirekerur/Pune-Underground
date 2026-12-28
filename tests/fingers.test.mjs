// Fingers on the city map (#87): pins and signs take taps only, and whatever drags or pinches moves the map, wherever it began. And the arrow of the car
// is drawn with the streets (src/game/atlas.js). Made-up events on a made-up page, which hands them on as a browser does: a finger stays with what it
// landed on until the map takes it, and a click goes to where it was lifted.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

// a 2D context that remembers where the arrow was drawn
const context = () => {
  let m = [1, 0, 0, 1, 0, 0];
  const g = {
    drawn: null,
    setTransform: (...a) => (m = a),
    translate: (x, y) => (m = [m[0], m[1], m[2], m[3], m[4] + m[0] * x, m[5] + m[3] * y]),
    rotate() {},
    scale() {},
    clearRect: () => (g.drawn = null),
    stroke() {},
    fill: (path) => path && (g.drawn = { x: m[4], y: m[5] }),
    measureText: () => ({ width: 40 }),
  };
  return new Proxy(g, { get: (o, k) => (k in o ? o[k] : () => {}) });
};
class El {
  constructor(tag, parent, dataset = {}) {
    Object.assign(this, { tag, parent, dataset, on: {}, style: {}, hidden: false, offsetWidth: 80, offsetHeight: 40 });
    this.classList = { toggle() {}, add() {}, remove() {} };
  }
  addEventListener(n, f) {
    (this.on[n] ??= []).push(f);
  }
  fire(n, e) {
    for (let el = this; el; el = el.parent) for (const f of el.on[n] ?? []) f(e);
  }
  contains(o) {
    for (; o; o = o.parent) if (o === this) return true;
    return false;
  }
  closest(tag) {
    for (let el = this; el; el = el.parent) if (el.tag === tag) return el;
    return null;
  }
  setPointerCapture(id) {
    page.held.set(id, this);
  }
  getBoundingClientRect() {
    return { left: 750, right: 796, top: 80, bottom: 280, width: 46, height: 200 };
  }
  getContext() {
    return (this.g ??= context());
  }
}
const page = { held: new Map(), watch: null };
function build() {
  const f = new El('section'),
    box = new El('div', f),
    canvases = [0, 1, 2].map(() => new El('canvas', f)),
    pin = new El('button', box, { p: 'a/one' }),
    pin2 = new El('button', box, { p: 'a/two' }),
    sign = new El('button', box, { area: 'a' }),
    arrow = new El('canvas', f),
    one = {};
  for (const b of [pin, pin2]) b.lastElementChild = new El('span', b);
  Object.assign(f, { clientWidth: 800, clientHeight: 360 });
  f.querySelector = (s) => {
    if (s === '.pins') return box;
    const e = (one[s] ??= new El('div', f));
    if (s === '.top') e.getBoundingClientRect = () => ({ bottom: 60 });
    if (s === '.card') e.getBoundingClientRect = () => ({ top: 290 });
    return e;
  };
  f.querySelectorAll = (s) =>
    s === 'canvas' ? [...canvases, arrow] : s === '.pins [data-p]' ? [pin, pin2] : s === '.part' ? [sign] : [];
  return { f, pin, pin2, sign, ink: canvases[2], arrow };
}
let made;
globalThis.document = {
  createElement: () => ({ content: {}, set innerHTML(_) { this.content.firstElementChild = made.f; } }), // prettier-ignore
};
Object.assign(globalThis, {
  innerWidth: 800,
  innerHeight: 360,
  devicePixelRatio: 3,
  addEventListener() {},
  cancelAnimationFrame() {},
  requestAnimationFrame: () => 1,
  Path2D: class {
    moveTo() {}
    lineTo() {}
    closePath() {}
    rect() {}
    addPath() {}
  },
  ResizeObserver: class {
    constructor(f) {
      page.watch = f;
    }
    observe() {}
  },
});
const { Atlas } = await import('../src/game/atlas.js');

function map() {
  made = build();
  page.held.clear();
  const area = { id: 'a', title: 'A', ready: true, play: [[-2000, -1000], [2000, -1000], [2000, 1000], [-2000, 1000]], places: [] }, // prettier-ignore
    atlas = new Atlas({ streets: { area: { x0: -2000, x1: 2000, z0: -1000, z1: 1000 } }, areas: [area], here: area, at: { x: 100, z: 50, h: 1 } }), // prettier-ignore
    V = atlas.V,
    did = [];
  Object.assign(V, { s: 0.5, x: 0, z: 0, cx: 400, cy: 180, w: 800, h: 230, whole: 0.1 });
  atlas.later = () => {};
  atlas.touch = () => did.push('street');
  atlas.spots = [{ id: 'a/one' }, { id: 'a/two' }];
  atlas.pick = (p) => did.push(p.id);
  atlas.showPart = () => did.push('part');
  const down = new Map(); // the finger: what it landed on, and what lies under it now
  let t = 1000;
  const ev = (id, x, y, target) => ({ pointerId: id, clientX: x, clientY: y, timeStamp: (t += 16), target, button: 0, detail: 1 }); // prettier-ignore
  const hand = {
    down(id, el, x, y) {
      down.set(id, { el, x, y });
      page.held.delete(id);
      el.fire('pointerdown', ev(id, x, y, el));
    },
    move(id, x, y) {
      const d = down.get(id);
      Object.assign(d, { x, y });
      const to = page.held.get(id) ?? d.el;
      to.fire('pointermove', ev(id, x, y, to));
    },
    up(id, x, y) {
      const d = down.get(id),
        to = page.held.get(id) ?? d.el,
        e = ev(id, x ?? d.x, y ?? d.y, to);
      down.delete(id);
      to.fire('pointerup', e);
      to.fire('click', { ...e, target: to });
    },
  };
  return { atlas, V, hand, did, ...made };
}
const where = (V) => [V.x, V.z, V.s].map((v) => +v.toFixed(3));

for (const what of ['pin', 'sign'])
  test(`a drag that begins on a ${what} moves the map, as a drag on the map does, and picks nothing`, () => {
    const plain = map();
    plain.hand.down(1, plain.ink, 300, 150);
    for (const x of [330, 360, 400]) plain.hand.move(1, x, 150);
    plain.hand.up(1);
    const m = map();
    m.hand.down(1, m[what], 300, 150);
    for (const x of [330, 360, 400]) m.hand.move(1, x, 150);
    m.hand.up(1);
    assert.notDeepEqual(where(plain.V), [0, 0, 0.5]);
    assert.deepEqual(where(m.V), where(plain.V));
    assert.deepEqual(m.did, []);
  });
for (const [name, first, second] of [
  ['two signs', 'sign', 'sign'],
  ['a pin and a sign', 'pin', 'sign'],
  ['a sign and the map', 'sign', 'ink'],
  ['the map and a pin', 'ink', 'pin'],
  ['two pins', 'pin', 'pin2'],
])
  // prettier-ignore
  test(`a pinch on ${name} zooms about the point between the fingers, and picks nothing`, () => {
    const m = map();
    m.hand.down(1, m[first], 300, 150);
    m.hand.down(2, m[second], 500, 150);
    for (const k of [20, 60, 100]) {
      m.hand.move(1, 300 - k, 150);
      m.hand.move(2, 500 + k, 150);
    }
    m.hand.up(2);
    m.hand.up(1);
    assert.ok(Math.abs(m.V.s - 1) < 1e-9, `zoom ${m.V.s}`);
    assert.ok(Math.abs(m.V.x) < 1e-9, `the middle stays: ${m.V.x}`);
    assert.deepEqual(m.did, []);
  });
for (const what of ['pin', 'sign', 'ink'])
  test(`a second finger that comes later, and one that leaves first, do not make the map jump: first on the ${what}`, () => {
    const m = map();
    m.hand.down(1, m[what], 300, 150);
    m.hand.move(1, 340, 150);
    let was = where(m.V);
    m.hand.down(2, m.sign, 500, 200);
    assert.deepEqual(where(m.V), was, 'as it lands');
    m.hand.move(2, 500, 200);
    assert.deepEqual(where(m.V), was, 'and rests');
    m.hand.move(2, 560, 220);
    was = where(m.V);
    m.hand.up(1);
    assert.deepEqual(where(m.V), was, 'as the first leaves');
    m.hand.move(2, 560, 220);
    assert.deepEqual(where(m.V), was, 'and the second rests');
    const { x, s } = m.V;
    m.hand.move(2, 570, 220);
    assert.ok(Math.abs(m.V.x - (x - 10 / s)) < 1e-9, 'then it drags');
    m.hand.up(2);
    assert.deepEqual(m.did, []);
  });
test('a tap on a pin or a sign does what it did, with a trembling finger too, also after a drag', () => {
  const m = map();
  m.hand.down(1, m.pin, 300, 150);
  m.hand.move(1, 370, 150);
  m.hand.up(1);
  const was = where(m.V);
  m.hand.down(1, m.pin, 300, 150);
  m.hand.move(1, 308, 156);
  m.hand.up(1);
  m.hand.down(1, m.sign, 300, 150);
  m.hand.up(1);
  assert.deepEqual(m.did, ['a/one', 'part']);
  assert.deepEqual(where(m.V), was);
});
test('a tap on the map still picks a street, and a key or a screen reader still reaches a pin', () => {
  const m = map();
  m.hand.down(1, m.ink, 300, 150);
  m.hand.up(1);
  m.pin2.fire('click', { target: m.pin2, timeStamp: 9000, detail: 0 });
  assert.deepEqual(m.did, ['street', 'a/two']);
});
test('the wheel over a pin zooms as over the map', () => {
  const m = map();
  let stopped = false;
  m.pin.fire('wheel', { target: m.pin, clientX: 400, clientY: 180, deltaY: -200, preventDefault: () => (stopped = true) }); // prettier-ignore
  assert.ok(m.V.s > 0.6, `zoom ${m.V.s}`);
  assert.ok(stopped, 'or the page itself would zoom');
});
test('pins and signs leave a finger that moves to the game, not to the browser', () => {
  const css = fs.readFileSync(new URL('../src/style.css', import.meta.url), 'utf8');
  assert.match(/\n\.pins button \{[^}]*\}/.exec(css)[0], /touch-action: none;/);
});
test('the arrow is drawn on the canvas of its own with the streets, wherever the map is', () => {
  const m = map(),
    { V, atlas } = m;
  for (const [s, x, z] of [
    [0.1, 0, 0],
    [0.19, -300, 80],
    [0.5, 90, -40],
    [1.3, 100, 50],
    [3, 140, 20],
  ]) {
    // prettier-ignore
    Object.assign(V, { s, x, z, d: 2, W: 800, H: 360 });
    atlas.arrow();
    const p = m.arrow.g.drawn;
    assert.ok(Math.abs(p.x / 2 - (400 + (100 - x) * s)) < 1e-6 && Math.abs(p.y / 2 - (180 + (50 - z) * s)) < 1e-6, `at ${s}`); // prettier-ignore
  }
});
test('the canvases take the size of the screen itself, not of the window, and follow it when it changes', () => {
  const m = map();
  let drawn = 0;
  m.atlas.draw = () => drawn++;
  Object.assign(m.f, { clientWidth: 360, clientHeight: 700 });
  page.watch();
  assert.deepEqual([m.ink.width, m.ink.height, m.arrow.width, drawn], [720, 1400, 720, 1]);
});
