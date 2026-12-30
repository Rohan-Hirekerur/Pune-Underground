// The shots for the music videos (#114): all of the game, nothing painted (user, 30 Dec 2026: "only use relevant in-game clips otherwise it will feel fake").
// Those of both teasers, with the Dakkhan in the same purple everywhere, and a few of their own. Filmed by tools/teaser/film.mjs, which takes this file from SCENES of a plan.
import { SHOTS as first } from '../teaser/shots.js';
import { SHOTS as second } from '../teaser/shots2.js';
import { ease, mix } from '../teaser/rig.js';
const PURPLE = 4,
  sees = (R, p, t, fov, roll) => R.cam(R.at(p), R.at(t), fov, roll),
  dressed = Object.fromEntries(
    Object.entries({ ...first, ...second }).map(([k, s]) => [k, s.car === 'retro' ? { paint: PURPLE, ...s } : s]),
  );
export const SHOTS = {
  ...dressed,
  // the long pause of the song: one drive down FC Road as the player sees it, in one piece
  long: { ...dressed.weave, secs: 16, traffic: 0.6 },
  // "Go slow, go slow": a walk's pace between the shops
  slow: {
    secs: 5,
    area: 'deccan',
    at: [-503, 280, -1.8],
    car: 'maval',
    traffic: 1,
    before: 2,
    lamps: 0.3,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 5);
      R.roll(5, 1);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(6.4, 5.4, ease(k)), 0.7, mix(-2.4, -1.6, k)], [0, 1.1, 0], 50),
  },
  // and from the driver's seat
  stroll: {
    ...dressed.cockpit,
    secs: 5,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 7);
      R.roll(7, 2);
    },
  },
  // an empty bridge. The car brushes the railing after 1.25 s, so the film begins later than that
  zed: { ...dressed.zed, traffic: 0 },
  // "Parking? No!": a walk's pace past scooters that found some, all of it
  parked: {
    secs: 3,
    area: 'deccan',
    at: [-138, -64.9, -2.8],
    car: 'maval',
    traffic: 0,
    before: 0.6,
    lamps: 0.35,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 5);
      R.roll(5, 1);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(6.6, 6, k), 1.25, 1.5], [0.4, 0.7, -1.7], 58),
  },
  // "The rickshaws say: not going there!": they stand and stay, and the Maval pulls past
  auto: {
    secs: 3,
    area: 'deccan',
    at: [-469, 448, -1.81],
    car: 'maval',
    traffic: 1,
    before: 0.6,
    lamps: 0.35,
    set: (R, s) => {
      s.cast = R.stage([['auto', 9, -2.1], ['auto', 5, -2.1]], 60); // prettier-ignore
      s.eye = R.at([12.2, 0.95, -3.5]);
      s.to = R.at([12.6, 1, -3.3]);
      s.look = R.at([8.6, 0.95, -1.7]);
      s.go = R.follow(R.ahead(), 5.5, () => ({}), 0.9);
      R.roll(5, 1);
    },
    drive: (t, R, s) => {
      for (const v of s.cast) v.v = 0;
      return s.go(t);
    },
    cam: (t, k, R, s) =>
      R.cam(
        s.eye.map((v, i) => mix(v, s.to[i], k)),
        s.look,
        62,
      ),
  },
  // "The signal is red, but the mood is green": first at the line, and off as it turns
  red: {
    ...dressed.jam,
    secs: 4,
    before: 65.5, // it turns green 1.5 s into the shot
    traffic: 1.5,
    drive: (t, R, s) => {
      if (t > -0.5) {
        s.queue ??= R.stage([['auto', -0.4, 3.3], ['scooter_r', 0.6, 1.9], ['auto', -9.6, 3.3], ['nano', -12, 0.2]], 45); // prettier-ignore
        if (t < 1.7) for (const v of s.queue) v.v = 0;
      }
      return t < 1.65 ? { handbrake: 1, brake: 1 } : { throttle: 1 };
    },
    cam: (t, k, R, s) => {
      if (t >= 0) s.eye ??= [R.at([-5.6, 0.6, 0.5]), R.at([8, 2.3, 0.5])];
      const [eye, to] = s.eye ?? [R.at([-5.6, 0.6, 0.5]), R.at([8, 2.3, 0.5])];
      R.cam(eye, to, 62);
    },
  },
  // "Lakdi Pul, the river below": from over the water
  river: {
    sub: 14,
    secs: 3,
    area: 'shivajinagar',
    at: [-385, 700, 0.92],
    car: 'maval',
    traffic: 0.8,
    fog: 0.0012,
    far: 900,
    light: () => 1.9,
    before: 0.6,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 17);
      R.roll(17, 3);
      s.y = R.G.sim.player.y;
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R, s) => {
      const way = (a, b, y) => [-385 + 0.606 * a + 0.795 * b, s.y + y, 700 + 0.795 * a - 0.606 * b]; // metres along the bridge, out over the river, up
      R.cam(way(mix(12, 21, k), mix(38, 34, k), mix(11, 7, k)), way(mix(44, 50, k), 2, -3), 60);
    },
  },
  // "Then I take the uncle to the Peths": where they begin
  peth: {
    secs: 4,
    area: 'shivajinagar',
    at: [61.1, 517.8, 2.763],
    car: 'maval',
    traffic: 1,
    before: 1,
    light: () => 1.5,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 12);
      R.roll(12, 2);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(-6.6, -5.8, k), 1.5, 0.9], [8, 1.5, -0.4], 62),
  },
  // "The old men? They watch": the one with the Gandhi topi, and who goes by
  kaka: {
    secs: 3,
    area: 'deccan',
    at: [-450.1, 505.5, -1.83],
    car: 'maval',
    traffic: 0,
    before: 0.3,
    lamps: 0.35,
    set: (R, s) => {
      s.go = R.follow(R.line([[-450.1, 505.5], [-468.1, 437.9]]), 9); // prettier-ignore
      R.roll(9, 2);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => R.cam(R.on(-453.6, 1.5, 482.6), R.on(-453, 1.4, 484.7), 60),
  },
  // and once more, as it drives away
  gone: {
    secs: 3,
    area: 'deccan',
    at: [-452.6, 495.9, -1.83],
    car: 'maval',
    traffic: 0,
    before: 0.3,
    lamps: 0.35,
    set: (R, s) => {
      s.go = R.follow(R.line([[-452.6, 495.9], [-468.1, 437.9]]), 9); // prettier-ignore
      R.roll(9, 2);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => R.cam(R.on(-452, 1.5, 487.3), R.on(-452.95, 1.35, 484.9), 62),
  },
};
