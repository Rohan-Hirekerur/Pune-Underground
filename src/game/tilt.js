// Steering by turning the phone or tablet like a wheel (#83). The sensor says how the device is held, the middle is how it was held when driving began, and the rest is a curve.
// Only for devices with a touch screen. What the player chose is in Choices: steer 'slide' or 'tilt', and tilt, how strongly it answers.
export const STEERS = [
  ['slide', 'Slide', 'The left thumb steers, from wherever it lands'],
  ['tilt', 'Tilt', 'Turn it in your hands like a wheel. The way you hold it when you drive off is the middle'],
];
// How far to turn for full lock, in degrees
export const TILTS = [
  ['gentle', 'Gentle', 42, 'Large turns of the hands, for a calm drive'],
  ['normal', 'Normal', 30, 'Thirty degrees turn the front wheels all the way'],
  ['strong', 'Strong', 20, 'A small turn goes a long way'],
];
const DEAD = 2, // degrees around the middle that do nothing
  FINE = 1.35, // small angles steer finely, as with the thumb (touch.js)
  WIDEST = 40, // degrees. Whoever holds the device more askew than this when driving begins gets this as the middle, or there would be no way left to turn
  RAD = Math.PI / 180,
  within = (v, m) => Math.max(-m, Math.min(m, v));
// How far the right edge of the picture is lower than the left one, in degrees. beta, gamma: from the browser. angle: how the picture is turned on the device (screen.orientation).
// It goes by where down is, so it is the same for a device held upright, lying in the lap or held over the head
export function lean(beta, gamma, angle) {
  const x = Math.cos(beta * RAD) * Math.sin(gamma * RAD),
    y = -Math.sin(beta * RAD),
    a = angle * RAD;
  return Math.asin(within(x * Math.cos(a) - y * Math.sin(a), 1)) / RAD;
}
// From degrees away from the middle to the wheel, -1 to 1
export const steering = (d, full) =>
  Math.sign(d) * Math.max(0, Math.min(1, (Math.abs(d) - DEAD) / (full - DEAD))) ** FINE;
export class Tilt {
  // win: the window. choices: what the player chose. found(): called once, when the sensor has answered for the first time
  constructor(win, choices, found = () => {}) {
    Object.assign(this, { win, choices, found });
    this.steer = 0;
    this.raw = null; // degrees, as the sensor says it. null: it has never answered
    this.now = null; // the same, smoothed
    this.middle = null;
    this.refused = false; // it was asked and gave nothing: the player said no, or there is none
    this.heard = (e) => {
      if (!Number.isFinite(e.beta) || !Number.isFinite(e.gamma)) return; // a laptop answers with nothing in it
      const first = this.raw === null;
      this.raw = lean(e.beta, e.gamma, win.screen?.orientation?.angle ?? win.orientation ?? 0);
      if (first) this.found();
      if (!this.on) this.listen(false); // one answer is enough to know that there is a sensor
    };
    // an iPhone gives the angles only when it is asked during a tap, and again after each opening of the page
    this.asks = typeof win.DeviceOrientationEvent?.requestPermission === 'function';
    this.may = !this.asks;
    if (this.may) this.listen(true);
  }
  // Whether it is worth offering
  get here() {
    return this.raw !== null || this.asks;
  }
  // Only a sensor that has answered takes the steering away from the thumb
  get on() {
    return this.raw !== null && this.choices.steer === 'tilt';
  }
  listen(yes) {
    this.win[yes ? 'addEventListener' : 'removeEventListener']('deviceorientation', this.heard);
  }
  // When tilting was chosen, and on an iPhone with the first tap of each visit. Gives back false when nothing answers
  async ask() {
    if (this.choices.steer !== 'tilt') return true;
    if (!this.may)
      try {
        this.may = (await this.win.DeviceOrientationEvent.requestPermission()) === 'granted';
      } catch {
        return true; // not during a tap: the next one asks again
      }
    if (this.may) {
      this.listen(true); // twice does no harm: it is the same function
      for (let i = 0; this.raw === null && i < 15; i++) await new Promise((r) => this.win.setTimeout(r, 100));
    }
    this.refused = this.raw === null;
    return !this.refused;
  }
  // The way it is held now is straight ahead. When driving begins, and after every pause
  rest() {
    this.middle = this.now = null;
    this.steer = 0;
  }
  // Once for each picture while driving
  update(dt) {
    if (!this.on) return (this.steer = 0);
    this.middle ??= within(this.raw, WIDEST);
    this.now ??= this.raw;
    // calm while the hands only tremble, and quick when they turn: 55 ms at rest, 15 ms and less from 8 degrees behind
    const gap = this.raw - this.now;
    this.now += gap * (1 - Math.exp(-dt * (18 + Math.abs(gap) * 6)));
    const full = TILTS.find((q) => q[0] === this.choices.tilt)[2];
    return (this.steer = steering(this.now - this.middle, full));
  }
}
