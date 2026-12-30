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
};
