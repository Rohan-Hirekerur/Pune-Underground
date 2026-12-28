// Steering by tilting (src/game/tilt.js): which way is right, however the device is held, how calm and how quick it is, and when there is a sensor at all.
import test from 'node:test';
import assert from 'node:assert/strict';
import { lean, steering, Tilt, TILTS } from '../src/game/tilt.js';
const RAD = Math.PI / 180,
  near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} instead of ${b}`);
// What the browser says about a device whose picture is turned by `angle`, held with its face leaning back by `back` degrees (0: upright before the face, 90: flat in the lap, 150: over the head),
// and then turned to the right like a wheel by `right` degrees. Worked out from where down is, seen from the device
function held(back, right, angle) {
  // down in the picture: x to the right, y up, z towards the player
  const b = back * RAD,
    r = right * RAD,
    down = [Math.sin(r) * Math.cos(b), -Math.cos(r) * Math.cos(b), -Math.sin(b)],
    a = angle * RAD,
    x = down[0] * Math.cos(a) + down[1] * Math.sin(a),
    y = -down[0] * Math.sin(a) + down[1] * Math.cos(a),
    beta = Math.asin(-y) / RAD;
  // two pairs of angles mean the same; browsers differ in which one they give
  return [
    [beta, Math.atan2(x, -down[2]) / RAD],
    [180 - beta, Math.atan2(-x, down[2]) / RAD],
  ];
}
test('turned to the right is to the right, both ways round, upright, in the lap and over the head', () => {
  for (const angle of [90, 270, 0, 180])
    for (const back of [0, 20, 45, 60, 130])
      for (const right of [-35, -10, 0, 10, 35])
        for (const [beta, gamma] of held(back, right, angle)) {
          const l = lean(beta, gamma, angle),
            what = `angle ${angle}, back ${back}, right ${right}`;
          if (!right) near(l, 0, 0.01, what);
          else if (back <= 90) assert.equal(Math.sign(l), Math.sign(right), what);
          if (!back) near(l, right, 0.01, what);
        }
  // flat in the lap one lowers an edge instead of turning. angle 90: the top of the phone points to the left, so a raised top is a turn to the right
  near(lean(20, 0, 90), 20, 0.01, 'the right edge down, sideways');
  near(lean(-20, 0, 270), 20, 0.01, 'the right edge down, the other way round');
  near(lean(0, 20, 0), 20, 0.01, 'a tablet whose natural way is sideways');
});
test('two degrees do nothing, small angles are fine, and the strength says where full lock is', () => {
  for (const [id, , full] of TILTS) {
    assert.equal(steering(1.9, full), 0);
    assert.equal(Math.abs(steering(-2, full)), 0);
    near(steering(full, full), 1, 1e-9, id);
    near(steering(-full - 30, full), -1, 1e-9, id);
    assert.ok(steering(full / 2, full) < 0.5, id);
    for (let d = 3, was = 0; d <= full; d++) {
      const v = steering(d, full);
      assert.ok(v > was && v === -steering(-d, full), `${id} at ${d}`);
      was = v;
    }
  }
});
// A window with a sensor
function device({ asks = null, choices = { steer: 'tilt', tilt: 'normal' }, angle = 90 } = {}) {
  const heard = new Set();
  const win = {
    screen: { orientation: { angle } },
    addEventListener: (n, f) => n === 'deviceorientation' && heard.add(f),
    removeEventListener: (_, f) => heard.delete(f),
    setTimeout: (f) => (later(), f()),
    DeviceOrientationEvent: asks ? { requestPermission: asks } : {},
  };
  let found = 0,
    later = () => {};
  const t = new Tilt(win, choices, () => found++);
  return {
    t,
    choices,
    heard,
    found: () => found,
    during: (f) => (later = f),
    // held upright and turned to the right by this many degrees
    turn: (d, back = 20) => {
      const [beta, gamma] = held(back, d, angle)[0];
      for (const f of [...heard]) f({ beta, gamma });
    },
  };
}
test('the middle is how it is held when driving begins, and again after a pause', () => {
  const { t, turn } = device();
  turn(12, 0);
  assert.equal(t.update(1 / 60), 0);
  turn(42, 0);
  for (let i = 0; i < 60; i++) t.update(1 / 60);
  near(t.steer, 1, 0.01, '30 degrees more');
  t.rest();
  assert.equal(t.steer, 0);
  assert.equal(t.update(1 / 60), 0, 'no jump after the pause');
  turn(80, 0);
  t.rest();
  t.update(1 / 60);
  turn(5, 0);
  for (let i = 0; i < 60; i++) t.update(1 / 60);
  near(t.steer, -1, 0.01, 'held askew at the beginning, there is still a way to turn');
});
test('quick when the hands turn, calm when they tremble', () => {
  const { t, turn } = device();
  turn(0);
  t.update(1 / 60);
  turn(20);
  let ms = 0;
  const goal = steering(20 * Math.cos(20 * RAD), 30);
  while (t.update(1 / 120) < goal * 0.8) ms += 1000 / 120;
  assert.ok(ms < 50, `${ms} ms until it has followed`);
  // a tremble of a third of a degree, 10 times a second, while steering a little
  t.rest();
  let least = 1,
    most = -1;
  for (let i = 0; i < 240; i++) {
    turn((i ? 8 : 0) + Math.sin((i / 60) * 2 * Math.PI * 10) * 0.33);
    t.update(1 / 60);
    if (i > 60) [least, most] = [Math.min(least, t.steer), Math.max(most, t.steer)];
  }
  assert.ok(most - least < 0.01, `the wheel trembles by ${most - least}`);
});
test('it is offered only where a sensor answers, and listens only while it is chosen', async () => {
  const none = device();
  for (const f of [...none.heard]) f({ beta: null, gamma: null }); // what a laptop says
  assert.deepEqual([none.t.here, none.t.on, none.found(), none.t.update(1 / 60)], [false, false, 0, 0]);
  assert.equal(await none.t.ask(), false, 'chosen on another device, and there is no sensor on this one');
  const slide = device({ choices: { steer: 'slide', tilt: 'normal' } });
  slide.turn(20);
  assert.deepEqual([slide.t.here, slide.t.on, slide.found(), slide.heard.size], [true, false, 1, 0]);
  slide.choices.steer = 'tilt';
  assert.equal(await slide.t.ask(), true);
  assert.equal(slide.heard.size, 1);
  slide.choices.steer = 'slide';
  slide.turn(20);
  assert.equal(slide.heard.size, 0);
});
test('an iPhone is asked during a tap. Until it has answered, and when it says no, the thumb steers', async () => {
  let n = 0,
    says = 'denied';
  const { t, heard, turn, during } = device({ asks: async () => (n++, says) });
  assert.deepEqual([t.here, t.on, heard.size], [true, false, 0]);
  assert.equal(await t.ask(), false);
  assert.deepEqual([t.refused, t.on, heard.size], [true, false, 0]);
  says = 'granted';
  during(() => turn(0)); // the first answer comes a moment later
  assert.equal(await t.ask(), true);
  await t.ask();
  assert.deepEqual([n, t.refused, t.on], [2, false, true]);
  t.update(1 / 60);
  turn(-60);
  for (let i = 0; i < 60; i++) t.update(1 / 60);
  assert.ok(t.steer < -0.9);
  // it says yes, and then nothing comes
  const mute = device({ asks: async () => 'granted' });
  assert.equal(await mute.t.ask(), false);
  assert.deepEqual([mute.t.refused, mute.t.on], [true, false]);
  // not during a tap: nothing is lost, the next one asks again
  const early = device({ asks: () => Promise.reject(Error('NotAllowedError')) });
  assert.equal(await early.t.ask(), true);
  assert.deepEqual([early.t.refused, early.t.may], [false, false]);
});
