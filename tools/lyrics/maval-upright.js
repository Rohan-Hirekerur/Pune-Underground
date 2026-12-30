// The shots of the short upright film of "डिपर मार" (#114): four places, each seen twice, once while the crowd shouts where to go and once with the lamps.
// Same car and same tricks as in maval.js, with cameras for a picture that is higher than wide. Filmed from SCENES of tools/lyrics/dipper-reel.mjs
import { CALL, FERG, GANESH, KARVE, LAKDI, METRO, moves, ride, rides } from './maval.js';
export const SHOTS = {
  // left, right, no brakes, let go
  left: ride({ ...KARVE, v: 17, cast: [['auto', 34, 0.6, 6]], side: [0.6, -1.9, 0.2], room: 60, traffic: 0.3, cam: rides([-6.6, 2.1, [0.4, 0.9]], [9, 0.7, -0.3], 66) }), // prettier-ignore
  right: ride({ ...FERG, v: 19, cast: [['nano', 38, -1, 7]], side: [-1.4, 2, 0.2], room: 60, traffic: 0.4, cam: rides([7.4, 0.8, [-1.2, 1]], [0, 1.2, 0], 58, 0.05) }), // prettier-ignore
  nobrake: ride({ ...GANESH, seed: 6, v: 32, press: () => ({ nitro: 1 }), traffic: 0.2, cam: rides([[-3.8, -2.4], 0.5, 1.9], [2.6, 0.9, 0.5], 74, -0.06) }), // prettier-ignore
  free: ride({ ...LAKDI, v: 28, traffic: 0.3, light: () => 2.4, cam: rides([[-10, -5.5], [5.5, 2.4], [2.6, 0.6]], [10, 0.9, 0], 64) }), // prettier-ignore
  // the lamps
  fFront: ride({ ...GANESH, v: 18, call: 1, traffic: 0.3, cam: rides([[9.5, 7.2], 0.7, [-0.6, 0.4]], [0, 1.25, 0], 44) }), // prettier-ignore
  fAuto: ride({ ...FERG, v: 8, call: 1, traffic: 0.3, cast: [['auto', 9, -0.3, 8]], cam: rides([[17, 16], 1.5, [1.7, 1.4]], [5, 1.1, 0], 42), act: moves(-0.9, CALL + 0.2) }), // prettier-ignore
  fTwo: ride({ ...METRO, v: 17, call: 1, traffic: 0, second: { car: 'retro', paint: 4, at: [-884.4, 950.4, 2.66], lamps: 0.4 }, cam: rides([[-6.4, -5.6], [3.3, 2.9], [0.5, 0]], [9, 0.5, 0.2], 58) }), // prettier-ignore
  fNose: ride({ ...LAKDI, v: 12, call: 1, cam: rides([[4.1, 3.6], 0.95, [1.5, 1.2]], [1.2, 1.05, 0.35], 54) }),
};
// the purple Dakkhan is in its way, and moves over when the lamps have flashed
const { set, drive } = SHOTS.fTwo;
SHOTS.fTwo.set = async (R, s) => {
  await set(R, s);
  const Q = R.second.P,
    [x, , z] = R.at([10, 0, 0]);
  R.second.put(x, z, R.P.h);
  R.roll(17, 3, Q);
  s.lead = [0, 2.6].map((side) => R.follow(R.ahead(), 17, () => ({}), side, Q));
};
SHOTS.fTwo.drive = (t, R, s) => {
  const both = s.lead.map((go) => go(t));
  R.second.input = both[t > CALL + 0.3 ? 1 : 0];
  return drive(t, R, s);
};
