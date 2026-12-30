// The shots for the video of "डिपर मार" (#114): the black Maval all over the city, flashing its lamps whenever the song asks for it. Only the game itself.
// Filmed by tools/teaser/film.mjs, which takes this file from SCENES of tools/lyrics/dipper-maar.mjs
import { ease, mix } from '../teaser/rig.js';
// In every shot with `call` the lamps flash at this second and once more a beat later. The plan lays it under "डिपर मार!"
export const CALL = 1.9;
const BEAT = 60 / 140,
  sees = (R, p, t, fov = 58, roll = 0) => R.cam(R.at(p), R.at(t), fov, roll),
  // fixed to the car: from [behind to ahead, up, left to right], each as [first, last]
  rides = (p, t, fov, roll) => (_, k, R) => sees(R, p.map((v) => (Array.isArray(v) ? mix(v[0], v[1], ease(k)) : v)), t, fov, roll), // prettier-ignore
  // stands in the street where the car will come by, and looks at it
  stands =
    (p, up = 1, fov = 50, roll = 0) =>
    (_, k, R, s) => {
      if (!s.eye) {
        const [x, , z] = R.at(p);
        s.eye = R.on(x, p[1], z); // a street may climb on the way there
      }
      R.cam(s.eye, R.at([0, up, 0]), Array.isArray(fov) ? mix(fov[0], fov[1], k) : fov, roll);
    },
  flashes = (t) => (t > CALL && t < CALL + 0.15) || (t > CALL + BEAT && t < CALL + BEAT + 0.15);
// v: metres a second. cast: [kind, metres ahead, to the right, its speed]. side: where in the lane, or [before, after, when]. press: what is pressed besides
// lets one of the cast change its place in the lane: by so many metres, from this second on
export const moves = (by, from) => (t, R, s) =>
  (s.cast[0].lat = s.cast[0].want = s.own[0] + by * ease((t - from) / 0.9));
export const ride = ({
  v = 14,
  gear = v > 24 ? 4 : v > 14 ? 3 : 2,
  cast = [],
  room = 45,
  side = 0,
  call,
  press,
  act,
  ...o
}) => ({
  sub: 14,
  secs: 4.2,
  car: 'maval',
  paint: 5,
  traffic: 0.6,
  before: 0.8,
  lamps: call ? 0.16 : 0.35,
  set: (R, s) => {
    const { sim } = R.G;
    // a small crowd may be without a truck
    for (const [kind] of cast)
      if (cast.filter((c) => c[0] === kind).length > sim.traffic.filter((q) => q.kind === kind && q.d).length) {
        const q = sim._make(kind, sim.traffic.length);
        sim.traffic.push(q);
        sim.all = [...sim.traffic, sim.body];
        sim._spawn(q, false);
      }
    s.cast = cast.length || room > 45 ? R.stage(cast.map((c) => c.slice(0, 3)), room) : []; // prettier-ignore
    const way = R.ahead();
    s.go = [].concat(side).slice(0, 2).map((q) => R.follow(way, v, () => ({}), q)); // prettier-ignore
    if (v > 0) R.roll(v, gear);
  },
  drive: (t, R, s) => {
    // who drives as fast as the car keeps the distance
    s.cast.forEach((q, i) => {
      const [, ahead, , pace = 0] = cast[i],
        gap = (q.x - R.P.x) * Math.cos(R.P.h) + (q.z - R.P.z) * Math.sin(R.P.h);
      q.v = pace === v ? Math.max(0, R.P.speed + (ahead - gap) * 1.5) : pace;
      s.own ??= [];
      s.own[i] ??= q.lat;
    });
    act?.(t, R, s);
    const all = s.go.map((g) => g(t)),
      now = all[Array.isArray(side) && t > side[2] ? 1 : 0];
    return { ...now, ...(call && { dip: flashes(t) ? 1 : 0 }), ...press?.(t, R, s) };
  },
  ...o,
});
// Where: [area, x, z, heading]
export const at = (area, ...p) => ({ area, at: p }),
  KARVE = at('karve-road', -1308, 1166, 2.65),
  FLYOVER = at('karve-road', -1463.3, 1254.8, 2.647),
  METRO = at('karve-road', -872, 944, 2.66),
  PAUD = at('kothrud', -3042, 1129, 2.93),
  DP = at('kothrud', -3878, 2047, 3.13),
  LANE = at('kothrud', -3562, 1672, -1.73),
  SHOPS = at('kothrud', -3268, 2042, 1.6),
  LAKDI = at('shivajinagar', -385, 700, 0.92),
  UNDER = at('shivajinagar', 527, -1028, 0.36),
  PRASAD = at('shivajinagar', 655, -938, 2.19),
  GANESH = at('shivajinagar', 100, -1135, -2.88),
  KELKAR = at('shivajinagar', 176, 481, -0.04),
  PETH = at('shivajinagar', 61.1, 517.8, 2.763),
  CHAVAN = at('karve-road', -460, 1018, -2.24),
  RIVER = at('shivajinagar', -167.8, 738.6, -2.312),
  FERG = at('shivajinagar', -351, -864, -1.13);
// back, back, back... stop! The truck behind it says HORN OK PLEASE
const back = (cam, o = {}) => ride({ ...PAUD, v: 0, gear: 1, room: 60, traffic: 0.3, before: 1.6, lamps: 0.5, press: (t, R) => (t > 2.9 ? { brake: 0, throttle: R.P.vf < -0.1 ? 1 : 0, handbrake: 1, steer: 0 } : { throttle: 0, steer: 0, brake: R.P.vf > -1.7 ? 0.6 : 0 }), cam, ...o }); // prettier-ignore
const poem = (cam, o = {}) => ride({ ...PAUD, v: 7, cast: [['truck', 10, 0, 7]], room: 70, traffic: 0.5, lamps: 0.6, cam, ...o }); // prettier-ignore
const rick = (cam, o = {}) => ride({ ...KELKAR, v: 6, cast: [['auto', 8, 0, 6]], room: 50, traffic: 0.5, lamps: 0.5, cam, ...o }); // prettier-ignore
export { rides, stands };
export const SHOTS = {
  // the intro
  nal: ride({ ...KELKAR, seed: 6, v: 8, far: 900, fog: 0.0014, light: () => 1.5, cam: rides([[-28, -17], [17, 9], [3, 1]], [10, 0, 0], 60) }), // prettier-ignore
  rev: back(rides([[-6.4, -5.2], 0.75, [1.8, 1.1]], [0, 1.1, 0], 54), { secs: 4 }),
  revw: back(rides([[-3, -2.4], 0.5, -2.1], [0.6, 0.6, -0.9], 58), { secs: 4 }),
  revc: back(null, { view: 3, secs: 4 }),
  revt: back((t, k, R, s) => { s.eye ??= [R.at([-8.6, 1.1, 4.6]), R.at([-5.4, 1.3, 0])]; R.cam(...s.eye, 62); }, { secs: 4.5, cast: [['truck', -11.5, 0, 0]] }), // prettier-ignore
  // verse 1: behind the truck and its poetry
  truck: poem(rides([[-7.5, -6.5], 1.9, 1], [10, 1.4, 0], 52), { lamps: 0.03, light: () => 1.2 }), // prettier-ignore
  board: poem(rides([[2.8, 3.4], 1.1, [0.8, 0.2]], [8, 0.95, 0], 44), { lamps: 0.015, light: () => 1.2 }), // prettier-ignore
  stare: poem(rides([[5.2, 4.2], 0.85, [-0.9, 0]], [0, 1.05, 0], 46), { lamps: 0.7 }),
  temple: ride({
    ...at('kothrud', -3040, 1990, 0),
    v: 9,
    traffic: 0.4,
    cam: rides([[5.5, 4.5], 0.6, 2.4], [0, 1, -0.4], 60),
  }),
  stuck: poem(null, { view: 3, lamps: 0.1, cast: [['truck', 9, 0, 6.5]], v: 6.5 }), // prettier-ignore
  queue: poem(rides([[15, 13], [6, 4.6], [-8, -6.5]], [4, 1, 0], 58), { ...DP, light: () => 1.6, cast: [['truck', 9.5, 0, 6], ['auto', -6, 0, 6], ['scooter_r', -4, -1.8, 6]], v: 6 }), // prettier-ignore
  love: ride({ ...DP, v: 21, cam: rides([[1.5, -0.5], 0.9, -5.2], [0.3, 0.9, 0], 58) }),
  fifth: ride({ ...FLYOVER, v: 33, traffic: 0.2, view: 3, blur: true }),
  // left, right, no brakes, let go
  left: ride({ ...PAUD, v: 17, cast: [['auto', 34, 0.5, 6]], side: [0.6, -2.4, 0.2], room: 60, traffic: 0.4, cam: rides([-6.4, 1.7, [0.8, 1.6]], [9, 0.9, -0.6], 62) }), // prettier-ignore
  right: ride({ ...FERG, v: 19, cast: [['nano', 38, -1, 7]], side: [-1.4, 2, 0.2], room: 60, traffic: 0.4, cam: rides([7, 0.7, [-1.4, 1.2]], [0, 1, 0], 58, 0.05) }), // prettier-ignore
  nobrake: ride({ ...GANESH, seed: 6, v: 32, press: () => ({ nitro: 1 }), traffic: 0.2, cam: rides([[-3.1, -1.6], 0.45, 1.8], [2.6, 0.7, 0.8], 66, -0.06) }), // prettier-ignore
  free: ride({ ...LAKDI, v: 28, traffic: 0.2, light: () => 1.8, cam: rides([[-10, 2], [15, 9], 0.5], [4, 0, 0], 62) }), // prettier-ignore
  left2: ride({ ...KARVE, v: 18, cast: [['bus', 38, 1.3, 7]], side: [0.6, -1.7, 0.1], room: 60, cam: rides([-7, [2.6, 1.6], 1.4], [9, 1.3, -0.4], 62) }), // prettier-ignore
  right2: ride({ ...DP, v: 18, side: [-1.2, 1.9, 0.1], view: 3, cast: [['auto', 33, -1.1, 6]], room: 60 }),
  free2: ride({ ...FERG, v: 32, room: 110, press: () => ({ nitro: 1 }), traffic: 0.3, cam: stands([66, 0.5, 3.4], 1, [26, 60], -0.04) }), // prettier-ignore
  // the lamps: one place and one lens for each call
  fFront: ride({ ...GANESH, v: 18, call: 1, traffic: 0.3, cam: rides([[9, 7], 0.7, [-0.6, 0.4]], [0, 1.05, 0], 42) }),
  fTown: ride({ ...PETH, v: 9, call: 1, traffic: 0.2, cam: rides([[-7, -6], 1.6, 1.2], [9, 1.4, 0], 62) }),
  fAuto: ride({ ...KELKAR, v: 7, call: 1, cast: [['auto', 9, -0.3, 7]], cam: rides([[16, 15], 1.4, [1.5, 1.2]], [5, 1, 0], 46), act: moves(-0.9, CALL + 0.2) }), // prettier-ignore
  fTop: ride({ ...KELKAR, seed: 6, v: 9, call: 1, light: () => 1.5, cam: rides([[-6, -2], [15, 12], [2, 0]], [4, 0, 0], 58, 0.12) }), // prettier-ignore
  fCabin: ride({ ...GANESH, v: 14, call: 1, view: 3, room: 60, cast: [['sedan', 13, 0, 14]], act: moves(-2, CALL + 0.3) }), // prettier-ignore
  fBridge: ride({ ...LAKDI, v: 16, call: 1, traffic: 0.1, cam: stands([50, 0.6, 1.5], 1, [26, 44]) }), // prettier-ignore
  fRoad: ride({ ...PRASAD, v: 25, call: 1, traffic: 0.1, room: 90, cam: stands([80, 0.4, 2.7], 1, [24, 46], 0.04) }), // prettier-ignore
  fRiver: ride({
    ...RIVER,
    v: 13,
    side: -0.5,
    call: 1,
    light: () => 1.6,
    cam: rides(
      [
        [13, 9],
        [5, 2.4],
        [5, 3],
      ],
      [0, 0.9, 0],
      54,
    ),
  }),
  fTwo: ride({ ...METRO, v: 20, call: 1, traffic: 0, second: { car: 'retro', paint: 4, at: [-884.4, 950.4, 2.66], lamps: 0.4 }, set2: 1, cam: rides([[19, 17.5], 2.3, [5, 4.2]], [5, 0.8, 0], 50) }), // prettier-ignore
  fRain: ride({ ...SHOPS, v: 11, call: 1, rain: 1, cam: rides([[8, 6.4], 0.8, [2.2, 1.4]], [0, 1, 0], 50) }),
  fBus: ride({
    ...KARVE,
    v: 9,
    call: 1,
    cast: [['bus', 13, 0, 9]],
    cam: rides([[-6.6, -5.8], 1.8, -1.3], [10, 1.7, 0.4], 58),
  }),
  fUnder: ride({
    ...UNDER,
    seed: 6,
    v: 21,
    call: 1,
    traffic: 0.3,
    cam: rides([[8, 6.5], 0.55, 0.6], [0, 1.05, 0], 56),
  }),
  fMetro: ride({
    ...METRO,
    v: 17,
    call: 1,
    traffic: 0.3,
    seed: 3,
    cam: rides([[12, 10], [3.6, 2.2], -3.4], [0, 1, 0], 56, -0.05),
  }),
  fSide: ride({ ...DP, v: 17, call: 1, cam: rides([[5, 3.6], 0.8, 3.4], [0.6, 0.95, 0], 60) }),
  fLane: ride({ ...LANE, v: 10, call: 1, traffic: 0.2, cam: stands([42, 1, 1.4], 1, [26, 40]) }),
  fTruck: poem(rides([[-5.5, -4.5], 2.9, [4.6, 4]], [8, 1.1, 0], 58), { ...GANESH, call: 1, lamps: 0.16, v: 10, cast: [['truck', 9, 0, 10]] }), // prettier-ignore
  fNose: ride({ ...LAKDI, v: 12, call: 1, cam: rides([[3.7, 3.3], 0.9, [1.5, 1.2]], [1.4, 0.95, 0.4], 48) }),
  fHigh: ride({ ...LAKDI, v: 14, call: 1, far: 900, fog: 0.0012, light: () => 1.8, cam: rides([[26, 20], [16, 11], [14, 10]], [2, 0, 0], 52) }), // prettier-ignore
  // nobody sings: one drive in one piece
  drive: ride({ ...KARVE, seed: 3, secs: 11, v: 24, view: 0, traffic: 0.7, before: 1, blur: true }),
  // verse 2
  rick: rick(rides([[2.4, 4], 1.3, [0.8, 0.2]], [8, 1.2, 0], 42), { lamps: 0.12 }),
  meter: rick(rides([[13.6, 12.6], 1.2, [-1.7, -1.2]], [8, 1.1, 0], 48)),
  tempo: ride({
    ...SHOPS,
    v: 7,
    ...KELKAR,
    lamps: 0.2,
    cast: [['mini', 9, 0, 7]],
    room: 50,
    cam: rides([[1, 1.8], 1.6, -0.9], [9, 1.2, 0], 50),
  }),
  cuts: ride({ ...PAUD, v: 11, cast: [['auto', 9.5, 0, 11]], room: 60, view: 3, act: (t, R, s) => { s.cast[0].lat = s.cast[0].want = s.own[0] - 3.2 * (1 - ease((t - 0.3) / 1.1)); }, press: (t) => (t > 1.5 ? { brake: 0.7, throttle: 0 } : {}) }), // prettier-ignore
  dance: ride({ ...GANESH, v: 15, traffic: 0, rain: 0.6, press: (t) => ({ drift: t > -0.4 ? 1 : 0, throttle: 1, steer: Math.sin(t * 3.2) * 0.6 }), cam: rides([[-4.2, -3.4], 0.5, 2.3], [-0.8, 0.6, 0.4], 58) }), // prettier-ignore
  obeys: ride({ ...GANESH, v: 15, traffic: 0, rain: 0.6, press: (t) => ({ drift: t > -0.4 ? 1 : 0, throttle: 1, steer: Math.sin(t * 3.2) * 0.6 }), cam: rides([[4, 3.4], 0.5, 1.9], [1.2, 0.6, 0.7], 58) }), // prettier-ignore
  home: ride({ ...LANE, v: 6, traffic: 0.2, cam: rides([[7.4, 6], 1.4, -2.2], [-3, 1.6, 0.6], 60) }),
  chai: ride({ ...SHOPS, v: 7, cam: rides([[-3, -1], 1.5, 4.2], [1.5, 1.1, -4], 64) }),
  // the bridge: sign, night, high beam, low beam, one, two, three
  sign: poem(rides([[4.4, 3.4], 1, [-0.8, 0]], [8, 0.9, 0], 40), { ...PRASAD, v: 8, lamps: 0.015, light: () => 1.2, cast: [['truck', 10, 0, 8]] }), // prettier-ignore
  night: ride({ ...PRASAD, v: 8, traffic: 0.3, cam: rides([[1.5, 3], 1.2, -4.8], [0.2, 1, 0], 58) }),
  beams: ride({ ...FERG, v: 0, room: 60, traffic: 0, lamps: 0.12, before: 0.5, press: (t) => ({ throttle: 0, handbrake: 1, dip: [[0.3, 0.72], [1.34, 1.46], [1.58, 1.7], [1.8, 1.95]].some(([a, b]) => t > a && t < b) ? 1 : 0 }), cam: rides([[6.4, 5.6], 0.85, 0], [0, 1.05, 0], 44) }), // prettier-ignore
  horn: ride({ ...PRASAD, v: 0, room: 60, cast: [['truck', 9, 0, 0]], press: () => ({ throttle: 0, handbrake: 1 }), cam: rides([[16.5, 15.2], 1.1, -1.4], [9, 1.8, 0], 54) }), // prettier-ignore
  // the end: once more with the lamps, and gone
  jammed: ride({ ...KARVE, v: 0, room: 40, traffic: 1.4, cast: [['bus', 14, 0, 0], ['auto', 6.5, -0.9, 0], ['scooter_r', -4, 1.5, 0], ['auto', -7, 0, 0], ['nano', -12, 0, 0]], press: () => ({ throttle: 0, handbrake: 1 }), lamps: 0.06, light: () => 1.4, cam: rides([[-10, -8], [4.4, 3.6], [3.4, 2.6]], [4, 0.9, 0], 62) }), // prettier-ignore
  bye: ride({
    ...GANESH,
    secs: 6,
    v: 5,
    traffic: 0,
    press: (t) => ({ throttle: 1 }),
    cam: stands([9, 0.6, 3.2], 1, 46),
  }),
};
delete SHOTS.fTwo.set2;
const two = SHOTS.fTwo.set;
// the purple Dakkhan is ahead of it, and in its way
SHOTS.fTwo.at = [-872, 944, 2.66];
SHOTS.fTwo.set = async (R, s) => {
  await two(R, s);
  const Q = R.second.P,
    [x, , z] = R.at([11, 0, 0]);
  R.second.put(x, z, R.P.h);
  R.roll(20, 3, Q);
  const go = R.follow(R.ahead(), 20, () => ({}), 0, Q);
  s.lead = (t) => (R.second.input = go(t));
};
const drive = SHOTS.fTwo.drive;
SHOTS.fTwo.drive = (t, R, s) => (s.lead(t), drive(t, R, s));
for (const s of Object.values(SHOTS)) if (!s.cam) delete s.cam;
