// Famous places to discover (#100). Near one, a sign beside the road says so; holding a button plays a short film of it with a line or two on why it matters, and the place counts as found.
// The places are in areas/<id>/sights.json and come to the game with the list of areas. The camera of each film goes round the place, as seen from its front.
import { $, both } from './dom.js';
import { DIP } from './idle.js';
export const HOLD = 0.6, // seconds the button is held
  AGAIN = 2.5, // so long the car stands before a place that was found already offers its film once more
  DARK = 0.3; // before the first picture, in which the car comes to a stop where it is
const mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => mix(t, t * t * (3 - 2 * t), 0.7),
  pair = (v) => (Array.isArray(v) ? v : [v, v]);
export const digits = (n) => String(n).replace(/\d/g, (d) => '०१२३४५६७८९'[d]);

// Where the camera of a shot is at the time t from 0 to 1. s: the place, shot: { secs, d, a, y, up, fov, to }. Each of these is one number, or two for the beginning and the end:
// d: metres from the place (on the map), a: the angle to its front in radians, positive to the left as one looks at it, y: how high the camera is and up: how high it looks, both above the foot of the place: the ground there, or its field `foot`, a height in the city, for a bridge.
// to: [x, z], the point it looks at in the end, for bridges and long fronts. The camera goes along with it when with is true
export function placed(s, shot, t) {
  const at = (k, other) => {
      const [a, b] = pair(shot[k] ?? other);
      return mix(a, b, t);
    },
    [tx, tz] = shot.to ?? [s.x, s.z],
    lx = mix(shot.from?.[0] ?? s.x, tx, t),
    lz = mix(shot.from?.[1] ?? s.z, tz, t),
    [ox, oz] = shot.with ? [lx, lz] : (shot.from ?? [s.x, s.z]),
    w = s.h + at('a', 0),
    d = at('d', 30);
  return {
    x: ox + Math.cos(w) * d,
    y: at('y', 2),
    z: oz + Math.sin(w) * d,
    lx,
    ly: at('up', 4),
    lz,
    fov: at('fov', 45),
  };
}

// Whether a vehicle is so close to the camera of a film that one would look into it
export function within(t, p) {
  const c = Math.cos(t.h),
    s = Math.sin(t.h),
    x = p.x - t.x,
    z = p.z - t.z;
  return p.y < t.y + 4 && Math.abs(x * c + z * s) < t.half + 1.3 && Math.abs(z * c - x * s) < t.wide + 1;
}

// One film: all shots of a place, one after the other, dark for a moment in between. Before the first one the picture of the street goes dark, and `stop` is called
export class Film {
  constructor(sight, { foot, stop = () => {}, still = false }) {
    Object.assign(this, { sight, foot, stop, still });
    this.t = -DARK;
    this.n = 0;
  }
  get secs() {
    return this.sight.shots.reduce((n, q) => n + q.secs, 0);
  }
  // Whether the camera comes this close to a point somewhere on its way
  passes(x, z, far) {
    return this.sight.shots.some((shot) => {
      for (let t = 0; t <= 1; t += 0.05) {
        const p = placed(this.sight, shot, t);
        if (Math.hypot(p.x - x, p.z - z) < far) return true;
      }
      return false;
    });
  }
  // The camera of now, with y as heights in the city. { light: 0 } without a place while the street goes dark, null when it is over
  update(dt) {
    const was = this.t;
    this.t += dt;
    if (this.t < 0) return { light: 0 };
    if (was < 0) this.stop();
    const { shots } = this.sight;
    if (this.t >= shots[this.n].secs) {
      this.t -= shots[this.n].secs;
      if (++this.n >= shots.length) return null;
    }
    const shot = shots[this.n],
      p = placed(this.sight, shot, this.still ? 0.5 : ease(this.t / shot.secs));
    p.y += this.foot;
    p.ly += this.foot;
    p.light = Math.min(1, this.t / DIP, (shot.secs - this.t) / DIP);
    return p;
  }
}

// Which place the car is near, and how long the button has been held
export class Sights {
  // areas: the list of all parts of the city. choices: remembers what was found
  constructor(areas, choices) {
    this.choices = choices;
    this.areas = areas
      .filter((a) => a.sights?.length)
      .map((a) => ({ id: a.id, mr: a.mr, en: a.title, list: a.sights.map((s) => ({ ...s, area: a.id })) }));
    this.all = this.areas.flatMap((a) => a.list);
    this.near = null; // the place the car is at
    this.on = null; // the one whose sign is shown
    this.held = 0;
    this.stood = 0;
    this.used = false; // the button was held to the end, and has not been let go since
  }
  get(id) {
    return this.all.find((s) => s.id === id);
  }
  has(s) {
    return this.choices.found.includes(s.id);
  }
  // Only places of today: one that was found and has gone from the list since does not count
  get count() {
    return this.all.filter((s) => this.has(s)).length;
  }
  // true when it is new
  find(s) {
    if (this.has(s)) return false;
    this.choices.set({ found: [...this.choices.found, s.id] });
    return true;
  }
  // The nearest one, measured by how far each can be seen: r metres around it, or around the places in `from`, such as the gate on the main road. Who is there already stays there a little
  // longer, so that the sign does not come and go
  at(x, z) {
    let best = null,
      low = 1;
    for (const s of this.all) {
      const d = Math.min(...(s.from ?? [[s.x, s.z, s.r]]).map(([a, b, r]) => Math.hypot(a - x, b - z) / r)) / (s === this.near ? 1.2 : 1); // prettier-ignore
      if (d < low) [best, low] = [s, d];
    }
    return best;
  }
  // For every picture while driving. held: the button is pressed. Gives the place whose film begins now, otherwise null
  update(dt, { x, z, speed, held }) {
    this.near = this.at(x, z);
    this.stood = speed < 1 ? this.stood + dt : 0;
    const s = this.near;
    this.on = s && (!this.has(s) || this.stood > AGAIN) ? s : null;
    if (!held) this.used = false;
    this.held = held && this.on && !this.used ? this.held + dt : 0;
    if (this.held < HOLD) return null;
    this.rest();
    return this.on;
  }
  // From now on the button has to be let go first
  rest() {
    this.held = 0;
    this.used = true;
  }
}

const RING =
  '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21"/><circle class="fill" cx="24" cy="24" r="21" pathLength="100"/></svg>';
// The sign beside the road. It can be held itself, by a finger or the mouse
export class SightSign {
  constructor(glyph) {
    this.glyph = glyph; // glyph(kind): what to hold, for 'sony', 'other', 'keys' or 'touch'
    this.held = false;
    this.last = '';
    this.el = $(
      `<div class="sight" role="status" hidden><div class="ring">${RING}<i></i></div><p><span lang="mr"></span><b></b><small>Hold to know more</small></p></div>`,
    );
    this.fill = this.el.querySelector('.fill');
    this.el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.held = true;
    });
    for (const n of ['pointerup', 'pointercancel', 'pointerleave'])
      this.el.addEventListener(n, () => (this.held = false));
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  // s: the place, or null. part: how much of the time the button has been held
  show(s, part = 0, kind = 'keys') {
    const now = s ? `${s.id} ${kind}` : '';
    if (now !== this.last) {
      this.last = now;
      this.el.hidden = !s;
      if (!s) this.held = false;
      else {
        this.el.querySelector('span').textContent = s.mr;
        this.el.querySelector('b').textContent = s.en;
        this.el.querySelector('i').innerHTML = this.glyph(kind);
      }
    }
    if (s && part !== this.part) this.fill.style.strokeDasharray = `${Math.round(part * 100)} 100`;
    this.part = part;
  }
}

// What is written beside the film: name, the lines, and how many places are found. A screen like the others: anything pressed leads back to the car
export class FilmScreen {
  constructor() {
    this.el = $(
      '<section class="screen film" aria-label="A famous place" hidden><div class="tale" role="status"></div><button class="on first" data-back data-raw></button></section>',
    );
    this.hints = [];
    // The finger that held the sign is still down when the film begins, and letting it go is a click on whatever is under it by then. It counts only for one that came down here
    this.el.addEventListener('pointerdown', () => (this.down = true));
    this.el.addEventListener('click', (e) => e.detail && !this.down && e.stopPropagation());
  }
  // fresh: found just now
  tell(s, { count, all, fresh, kind }) {
    this.el.querySelector('.tale').innerHTML =
      `<h2>${both(s)}</h2><p class="say" lang="mr">${s.say[0]}</p><p class="say">${s.say[1]}</p><p class="tally">${fresh ? '<b lang="mr">नवीन!</b> ' : ''}<span lang="mr">पुणे दर्शन</span> ${count} / ${all}</p>`;
    this.el.querySelector('button').textContent = kind === 'touch' ? 'Tap to drive on' : 'Any button to drive on';
  }
  enter() {
    this.el.hidden = false;
    this.down = false;
  }
  leave() {
    this.el.hidden = true;
  }
}
