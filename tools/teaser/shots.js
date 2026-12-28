// What the teaser shows, shot by shot. Lengths are in beats of the music (score.mjs).
import { placed } from '../../src/game/sights.js';
import { clamp, curve, ease, mix, wrap } from './rig.js';
const BEAT = 60 / 124,
  beats = (n) => n * BEAT + 0.2, // a little more than is needed, to cut where the beat is really heard
  sees = (R, p, t, fov, roll) => R.cam(R.at(p), R.at(t), fov, roll),
  // a tripod that turns after the car. ahead: metres before the car that it looks at
  pan =
    (x, y, z, fov, ahead = 0, up = 0.9) =>
    (t, k, R) =>
      R.cam(R.on(x, y, z), R.at([ahead, up, 0]), typeof fov === 'function' ? fov(k) : fov);
// The statue of Maharshi Karve stands on the tip of an island: three quarters of a circle around it
const putla = (R, s, v, from = 10, to = 80) => {
  s.line = R.line([
    [-3345, 2036.5],
    [-3292, 2034.5],
    [-3282, 2037],
    [-3276.5, 2044],
    [-3278, 2053],
    [-3288, 2063],
    [-3340, 2092],
  ]);
  s.go = R.follow(s.line, v, (t, i) => (i > from && i < to ? { drift: 1, throttle: 1 } : {}));
  R.roll(v, 3);
};
// One of the notices on the walls: [x, z, the way it faces]
const notice = ([x, z, f]) => ({
  wide: 0.46,
  secs: beats(4),
  area: 'deccan',
  at: [x + Math.cos(f) * 8, z + Math.sin(f) * 8, f + Math.PI],
  car: 'maval',
  traffic: 0.2,
  lamps: 0.12,
  cam: (t, k, R) => {
    const d = mix(3, 2.4, ease(k)),
      y = R.y(x + Math.cos(f) * 2, z + Math.sin(f) * 2);
    R.cam([x + Math.cos(f) * d, y + 1.2, z + Math.sin(f) * d], [x, y + 1.36, z], 40);
  },
});
// A shop board: [x, z, the way it faces], how far away, from which side
const board = ([x, z, f], far = 9, side = 2, fov = 42) => ({
  secs: beats(3),
  area: 'deccan',
  at: [x + Math.cos(f) * 30, z + Math.sin(f) * 30 + 40, f],
  car: 'maval',
  traffic: 0.5,
  sub: 4,
  drive: (t, R, s) => void (s.clear ??= R.stage([], 110)), // nobody drives through between the lens and the shop
  cam: (t, k, R) => {
    const d = far - 0.8 * k,
      q = side * (1 - 0.5 * k),
      c = Math.cos(f),
      s = Math.sin(f),
      y = R.y(x + c * 1.5, z + s * 1.5);
    R.cam([x + c * d - s * q, y + 1.5, z + s * d + c * q], [x, y + 3.3, z], fov);
  },
});
// A famous place for the website, filmed along the same path as in the game (areas/<id>/sights.json, shot n). at: where the car stands, out of the picture
const sight = (area, id, n, secs, at, more = {}) => ({
  wide: 1,
  secs,
  area,
  at,
  car: 'maval',
  traffic: 0.35,
  lamps: 0,
  sub: 4,
  drive: () => ({ handbrake: 1 }),
  cam: (t, k, R) => {
    const s = R.areas.find((a) => a.id === area).sights.find((q) => q.id === id),
      p = placed(s, s.shots[n], mix(k, ease(k), 0.4)),
      foot = s.foot ?? R.y(s.x, s.z);
    R.cam([p.x, p.y + foot, p.z], [p.lx, p.ly + foot, p.lz], p.fov);
  },
  ...more,
});
export const SHOTS = {
  patya: {
    wide: 0.5,
    secs: beats(6),
    area: 'deccan',
    at: [451.25 + Math.cos(0.58) * 8, -684.09 + Math.sin(0.58) * 8, 0.58 + Math.PI],
    car: 'maval',
    traffic: 0.2,
    cam: (t, k, R) => {
      const f = 0.58,
        d = mix(3.4, 2.5, ease(k)),
        s = k * beats(6);
      R.lamps(s < 0.12 || (s > 0.42 && s < 0.56) || s > 0.97 ? 0.2 : 0);
      R.cam(
        [
          451.25 + Math.cos(f) * d,
          R.y(451.25 + Math.cos(f) * 2, -684.09 + Math.sin(f) * 2) + 1.2,
          -684.09 + Math.sin(f) * d,
        ],
        [451.25, R.y(451.25 + Math.cos(f) * 2, -684.09 + Math.sin(f) * 2) + 1.36, -684.09],
        40,
      );
    },
  },
  // sideways past the statue, slower than life
  putla: {
    sub: 14,
    wide: 0.5,
    secs: beats(6),
    area: 'kothrud',
    at: [-3325, 2035.8, 0],
    car: 'retro',
    traffic: 0,
    lamps: 0.5,
    before: 2.7,
    rate: (k) => mix(0.6, 0.3, ease(k * 3)),
    set: (R, s) => putla(R, s, 15),
    drive: (t, R, s) => s.go(t + 1.55),
    cam: (t, k, R) =>
      R.cam(
        R.on(-3257, mix(0.5, 0.75, k), 2038),
        [mix(-3300, R.P.x, 0.8), R.y(-3290, 2046) + 1.7, mix(2047, R.P.z, 0.8)],
        50,
      ),
  },
  putlb: {
    sub: 14,
    secs: beats(4),
    area: 'kothrud',
    at: [-3325, 2035.8, 0],
    car: 'retro',
    traffic: 0,
    before: 2.75,
    set: (R, s) => putla(R, s, 15),
    drive: (t, R, s) => s.go(t + 2.2),
    cam: (t, k, R) => sees(R, [-5.6, 1.5, mix(-2.4, -3.4, k)], [1.2, 0.8, 0.2], 62, 0.05),
  },
  good1: {
    sub: 14,
    secs: beats(6),
    area: 'deccan',
    at: [-484.3, 395, -1.75],
    car: 'maval',
    traffic: 0,
    lamps: 0.4,
    before: 2.3,
    set: (R, s) => {
      s.line = R.line([
        [-484, 395],
        [-488.5, 352],
        [-485, 339],
        [-476, 332.5],
        [-462, 332.5],
        [-430, 337],
        [-400, 342],
      ]);
      s.go = R.follow(s.line, 14, (t, i) => (i > 18 && i < 50 ? { drift: 1, throttle: 1 } : {}));
      R.roll(14, 3);
    },
    drive: (t, R, s) => s.go(t),
    cam: pan(-475.8, 0.6, 341.8, 40, 0.4),
  },
  weave: {
    secs: beats(6),
    area: 'deccan',
    at: [-503, 280, -1.8],
    car: 'retro',
    traffic: 1,
    before: 1.5,
    blur: true,
    set: (R, s) => {
      s.line = R.route([
        ['FC Road', -503, 280],
        ['FC Road', -567, -204],
      ]);
      s.go = R.follow(s.line, 27, () => ({ nitro: 1 }));
      R.roll(24, 4);
    },
    drive: (t, R, s) => s.go(t),
  },
  wheel: {
    sub: 14,
    secs: beats(4),
    area: 'deccan',
    at: [231.6, -306.2, 2.081],
    car: 'retro',
    traffic: 0.3,
    clock: 1015,
    before: 0.5,
    set: (R, s) => {
      s.line = R.route([
        ['JM Road', 200, -290],
        ['JM Road', 7, -20],
      ]);
      s.go = R.follow(s.line, 34, () => ({ nitro: 1 }));
      R.roll(28, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(-2.9, -1.2, k), 0.42, 1.75], [2.6, 0.62, 0.7], 66, -0.06),
  },
  charge: {
    sub: 14,
    wide: 0.55,
    secs: beats(4),
    area: 'deccan',
    at: [231.6, -306.2, 2.081],
    car: 'maval',
    traffic: 0.15,
    before: 0.3,
    lamps: 0.12,
    set: (R, s) => {
      s.line = R.route([
        ['JM Road', 200, -290],
        ['JM Road', 7, -20],
      ]);
      s.go = R.follow(s.line, 34, () => ({ nitro: 1 }));
      R.roll(25, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) =>
      sees(
        R,
        [mix(9.5, 5.4, ease(k)), mix(0.55, 0.8, k), mix(-2.6, 1.2, ease(k))],
        [0, 1.05, 0],
        56,
        mix(-0.05, 0.03, k),
      ),
  },
  deck: {
    secs: beats(6),
    area: 'karve-road',
    at: [-1463.3, 1254.8, 2.647],
    car: 'retro',
    traffic: 0.2,
    before: 0.3,
    set: (R, s) => {
      R.G.city.current?.place?.(0, 0, 0);
      R.G.sim.place(-1380, 1200, Math.atan2(1427.7 - 1178.4, -1802 + 1339.8), true);
      s.line = R.line([
        [-1339.8, 1178.4],
        [-1802, 1427.7],
      ]);
      s.go = R.follow(s.line, 36, () => ({ nitro: 1 }), -3.4);
      R.P.reset(R.P.x, R.P.z, R.P.h);
      R.roll(28, 4);
    },
    drive: (t, R, s) => s.go(t),
  },
  cockpit: {
    secs: beats(6),
    area: 'deccan',
    at: [231.6, -306.2, 2.081],
    car: 'maval',
    traffic: 0.3,
    clock: 1015,
    view: 3,
    blur: true,
    set: (R, s) => {
      s.line = R.route([
        ['JM Road', 200, -290],
        ['JM Road', 7, -20],
      ]);
      s.go = R.follow(s.line, 20);
      R.roll(20, 4);
    },
    drive: (t, R, s) => s.go(t),
  },
  chase: {
    secs: beats(6),
    area: 'deccan',
    at: [131, -180, 2.1],
    car: 'retro',
    traffic: 0.3,
    view: 0,
    blur: true,
    set: (R, s) => {
      s.line = R.route([
        ['JM Road', 131, -180],
        ['JM Road', -7, -1],
        ['JM Road', -150, 200],
      ]);
      s.go = R.follow(s.line, 30, () => ({ nitro: 1 }));
      R.roll(24, 4);
    },
    drive: (t, R, s) => s.go(t),
  },
  // under the metro
  metro: {
    sub: 14,
    secs: beats(4),
    area: 'karve-road',
    at: [-560.5, 797.9, 2.588],
    car: 'maval',
    traffic: 0.6,
    clock: 1009,
    before: 0.8,
    lamps: 0.6,
    set: (R, s) => {
      s.go = R.follow(
        R.route([
          ['Karve Road', -560, 798],
          ['Karve Road', -1000, 985],
        ]),
        26,
        () => ({ nitro: 1 }),
      );
      R.roll(22, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(-7.5, -6, k), mix(0.6, 0.9, k), mix(1.5, 0.9, k)], [9, 3.6, -0.6], 66, 0.05),
  },
  zbr: {
    secs: beats(4),
    area: 'shivajinagar',
    at: [-167.8, 738.6, -2.312],
    car: 'retro',
    traffic: 0.2,
    before: 1,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 24, () => ({ nitro: 1 }));
      R.roll(20, 4);
    },
    drive: (t, R, s) => s.go(t),
  },
  pul: {
    sub: 14,
    secs: beats(4),
    area: 'shivajinagar',
    at: [-268.1, 875.7, -1.681],
    car: 'maval',
    traffic: 0.5,
    before: 1.2,
    lamps: 0.3,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 24);
      R.roll(20, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(7.8, 6.2, k), 0.8, mix(1.4, -1.6, k)], [0, 1.2, 0], 54, -0.04),
  },
  natya: {
    secs: beats(3),
    area: 'kothrud',
    at: [-3641.8, 2033, -0.151],
    car: 'retro',
    traffic: 0.2,
    cam: (t, k, R) => R.cam(R.on(mix(-3606.5, -3604, k), 2, mix(2031, 2029, k)), R.on(-3597, 8, 1982), 42),
  },
  // rush hour is always
  // the last seconds of a red light, and everybody creeping to the front
  // first at the red light, with half the city behind
  jam: {
    secs: beats(7),
    area: 'deccan',
    at: [-484, 381, -1.72],
    car: 'maval',
    traffic: 3.5,
    before: 62.4,
    clock: 1023,
    lamps: 0.35,
    drive: (t, R, s) => {
      // the same jam in every take: a rickshaw by the footpath, and everybody on two wheels creeping up between it and the Maval
      if (t > -0.5) {
        s.queue ??= R.stage(
          [
            ['auto', -6.6, 3.3],
            ['classic_r', -3.9, 1.45],
            ['scooter_r', -6.9, 1.75],
            ['pulsar_r', -9.6, 1.85],
            ['scooter_r', -12.4, 2.1],
            ['auto', -11.6, -0.1],
            ['nano', -16.4, 0.3],
            ['sedan', -21.6, 0.5],
            ['auto', -17.5, 3.5],
            ['bus', -30, 3.4],
            ['pulsar_r', -14.5, 1.9],
            ['auto', -27, 0],
          ],
          45,
        );
        for (const v of s.queue) v.v = 0;
      }
      return {
        handbrake: 1,
        horn: t > 1.7 && t < 1.95 ? 1 : t > 2.15 && t < 2.9 ? 1 : 0,
        dip: t > 2.15 && t < 2.6 ? 1 : 0,
      };
    },
    cam: (t, k, R) => sees(R, [mix(7, 6.2, k), mix(1.7, 2.2, k), 2.2], [-7, 0.9, 0.7], 62),
  },
  // horn, headlamps and gears by hand
  dash: {
    secs: beats(4),
    area: 'deccan',
    at: [-503, 280, -1.8],
    car: 'maval',
    traffic: 0.6,
    view: 3,
    before: 1,
    drive: (t) => ({
      handbrake: 1,
      horn: t > 0.15 && t < 0.4 ? 1 : 0,
      dip: t > 0.15 && t < 0.25 ? 1 : 0,
      brake: t > 0.4 ? 1 : 0,
      throttle: t > 0.5 ? 1 : 0,
    }),
  },
  donut: {
    sub: 14,
    secs: beats(5),
    area: 'kothrud',
    at: [-3268, 2042, 1.6],
    car: 'retro',
    traffic: 0,
    before: 1.4,
    lamps: 0.5,
    set: (R) => R.roll(9, 2),
    drive: () => ({ throttle: 1, steer: 1, drift: 1 }),
    cam: (t, k, R) => {
      const a = 2.6 - k * 1.2;
      R.cam(R.on(R.P.x + Math.cos(a) * 7.5, 0.6, R.P.z + Math.sin(a) * 7.5), R.at([0, 0.75, 0]), 56, 0.05);
    },
  },
  foodluck: board([-502.3, 372.59, -0.22]),
  mcd: {
    wide: 0.9,
    secs: beats(3),
    area: 'deccan',
    at: [-196, 262, -1.6],
    car: 'maval',
    traffic: 0.3,
    cam: (t, k, R) =>
      R.cam(R.on(mix(-196.5, -193, k), 1.4, mix(231, 233, k)), R.on(-181, R.lens < 1 ? 6.3 : 5, 246), 50),
  },
  starpaisa: board([-547.99, -214.96, -3.1], 9, 2),
  idlishwar: board([-497.47, 230.43, 2.99]),
  gitale: board([-471.41, 540.42, -1.59]),
  vaishakhi: board([-539.34, -39.02, 3.06], 9, -2.6),
  checks: board([-505.14, 469.11, -1.81]),
  naka: notice([397.67, -517.9, 1.67]),
  kutra: notice([-299.89, -563.51, -1.37]),
  // past a camera that lies on the road, with everything the lamps have
  flash: {
    sub: 14,
    secs: beats(4),
    area: 'deccan',
    at: [-503, 280, -1.8],
    car: 'maval',
    traffic: 0.2,
    before: 1.2,
    lamps: 0.12,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 27, () => ({ nitro: 1 }));
      R.roll(24, 4);
    },
    drive: (t, R, s) => ({ ...s.go(t), dip: t > 0.55 && t < 0.65 ? 1 : 0 }),
    cam: (t, k, R, s) => {
      if (!s.p) {
        const [x, , z] = R.at([34, 0, 1.9]);
        s.p = R.on(x, 0.5, z);
      }
      R.cam(s.p, R.at([0, 1.1, 0]), mix(34, 60, k), 0.04);
    },
  },
  pass: {
    sub: 14,
    secs: beats(4),
    area: 'deccan',
    at: [231.6, -306.2, 2.081],
    car: 'retro',
    traffic: 0.2,
    before: 1,
    lamps: 0.2,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 32, () => ({ nitro: 1 }));
      R.roll(28, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R, s) => {
      if (!s.p) {
        const [x, , z] = R.at([34, 0, -2]);
        s.p = R.on(x, 0.45, z);
      }
      R.cam(s.p, R.at([0, 0.7, 0]), mix(36, 70, k), -0.05);
    },
  },
  // the needles, before anything moves
  revs: {
    secs: beats(3),
    area: 'deccan',
    at: [-481.8, 404.2, -1.804],
    car: 'retro',
    traffic: 0.3,
    view: 3,
    before: 0.5,
    drive: (t) => ({ handbrake: 1, brake: t > 0 ? 1 : 0, throttle: t < 0.02 ? 0 : t < 0.3 ? 1 : t < 0.5 ? 0 : 1 }),
  },
  tail: {
    secs: beats(3),
    area: 'deccan',
    at: [-503, 280, -1.8],
    car: 'retro',
    traffic: 0.2,
    before: 0.4,
    set: (R) => R.roll(7, 2),
    drive: (t) => ({ brake: t > 0.15 ? 0.5 : 0, throttle: t > 0.15 ? 0 : 0.3 }),
    cam: (t, k, R) => sees(R, [mix(-6, -5.2, k), 0.36, mix(2.3, 1.6, k)], [-0.5, 0.75, 0.1], 46),
  },
  gate: {
    wide: 0.55,
    secs: beats(4),
    area: 'deccan',
    at: [-560, -215, -1.7],
    car: 'maval',
    traffic: 0.4,
    // the lens stands on the road: nobody may drive through it
    sub: 4,
    drive: (t, R, s) => void (s.clear ??= R.stage([], 80)),
    cam: (t, k, R) =>
      R.cam(R.on(mix(-549.5, -553.5, k), mix(0.7, 1.5, ease(k)), mix(-236.5, -238.2, k)), R.on(-578, 5.2, -242), 58),
  },
  balg: {
    wide: 0.5,
    secs: beats(5),
    area: 'deccan',
    at: [231.6, -306.2, 2.081],
    car: 'maval',
    traffic: 0.4,
    cam: (t, k, R) => R.cam(R.on(mix(219, 226, ease(k)), 1.1, -240), R.on(mix(250, 253, k), 8, -165), 46),
  },
  tanpura: {
    wide: 0.8,
    secs: beats(4),
    area: 'shivajinagar',
    at: [346, 103.9, -1.718],
    car: 'maval',
    traffic: 0.4,
    cam: (t, k, R) =>
      // right of the lamps, which stand along the middle since the bridge was made anew (#91)
      R.cam([mix(192.5, 176.5, ease(k)), mix(1.6, 3.1, k), mix(167.9, 158.9, ease(k))], [100, mix(7, 9, k), 126], 58),
  },
  face: {
    secs: beats(4),
    area: 'deccan',
    at: [-509, 238, -1.8],
    car: 'maval',
    traffic: 0,
    before: 0.4,
    lamps: 0.1,
    drive: (t) => ({ dip: t > 0.1 && t < 0.2 ? 1 : 0, horn: t > 0.1 && t < 0.95 ? 1 : 0, handbrake: 1 }),
    cam: (t, k, R) => sees(R, [mix(7.6, 6.4, ease(k)), 0.55, mix(-1.2, -0.5, k)], [0, 1.3, 0], 42),
  },
  hero: {
    wide: 0.68,
    secs: beats(13),
    area: 'deccan',
    at: [230, -228, -1.25],
    car: 'maval',
    traffic: 0.1,
    before: 0.4,
    lamps: 0.12,
    drive: (t) => ({ handbrake: 1, dip: t > beats(11.6) - 0.2 ? 1 : 0 }),
    cam: (t, k, R) =>
      R.cam(
        R.on(mix(225.8, 226.6, ease(k)), 1.1, mix(-240.4, -238.2, ease(k))),
        R.on(mix(234, 234.5, k), R.lens < 1 ? 5.8 : 4.6, -218), // in landscape the title needs more of the sky
        54,
      ),
  },
  rain: {
    sub: 14,
    secs: beats(4),
    area: 'deccan',
    at: [-520, 163, -1.7],
    car: 'retro',
    traffic: 0, // the lens is low and close: a scooter once drove right through it
    before: 1,
    rain: true,
    lamps: 0.25,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 24);
      R.roll(20, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(6.6, 5.2, k), 0.55, mix(-1.9, 1.2, k)], [0, 0.75, 0], 54, 0.05),
  },
  sbalg: sight('deccan', 'balgandharva', 0, 7, [214, -290, -1.2], { wide: 0.72 }),
  sferg: sight('deccan', 'fergusson', 0, 7, [-560, -300, -1.7]),
  skarve: sight('kothrud', 'karve', 0, 7, [-3220, 2030, 3.1]),
  stanp: sight('shivajinagar', 'tanpura', 1, 7, [346, 103.9, -1.718]),
};
