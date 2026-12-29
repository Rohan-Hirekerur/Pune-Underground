// What the second teaser shows (#107), shot by shot. The plan is in edit2.mjs, the wish in docs/music.md, section 8.
// One o'clock at night: the streets are empty in all of them. The Dakkhan in Paithani purple is the star, the black Maval comes in the second half.
import { clamp, curve, ease, mix, wrap } from './rig.js';
const BEAT = 60 / 120,
  beats = (n) => n * BEAT + 0.2,
  PURPLE = 4,
  STATUE = [-438.4, 529],
  // when the engine catches, and how fast it turns before and after (start). When the brakes let go, and what the foot does before (launch)
  CATCH = 1.45,
  ANSWER = 3.4, // the same in the rain (dark)
  CRANK = [[0, 0], [0.12, 0], [0.2, 230], [CATCH - 0.1, 260], [CATCH, 500], [CATCH + 0.3, 1100], [CATCH + 0.57, 3600], [CATCH + 0.8, 3100], [CATCH + 1.15, 1700], [CATCH + 1.75, 950]], // prettier-ignore
  GO = 1.75,
  REV = [[0, 950], [0.16, 4300], [0.36, 1900], [0.62, 6900], [0.8, 6400], [1.1, 7300], [1.4, 6700], [GO, 7400]], // prettier-ignore
  FC = [[-530.4, -417], [-548, -339], [-561.3, -280], [-568.3, -240], [-567.3, -189], [-566.1, -160], [-564.6, -140], [-561.4, -110], [-558.2, -80], [-553.3, -40], [-547.7, 0], [-545, 20], [-539.6, 60], [-534.9, 90], [-531.7, 109], [-524.1, 156]], // prettier-ignore
  // the middle of FC Road, which is 12 m wide
  fc = (z) => {
    const i = clamp(
        FC.findIndex((p) => p[1] > z),
        1,
        FC.length - 1,
      ),
      [a, b] = [FC[i - 1], FC[i]];
    return mix(a[0], b[0], (z - a[1]) / (b[1] - a[1]));
  },
  sees = (R, p, t, fov, roll) => R.cam(R.at(p), R.at(t), fov, roll),
  star = (more) => ({ area: 'deccan', car: 'retro', paint: PURPLE, traffic: 0, ...more });
// Three quarters round the statue, always about 12 m from its middle: the road is free there from 9.5 m to 13.75 m at its narrowest, so the car never comes near the island.
// The hands hold the circle as a driver does: more wheel when it goes wide, less when it comes close. r: how far from the middle, v: how fast
const round = (R, s, v, r = 12) => {
  const [x, z] = STATUE,
    a = 0.55, // where the line of JM Road touches the circle
    far = (t) => [x + Math.cos(a) * r + Math.cos(a - Math.PI / 2) * t, z + Math.sin(a) * r + Math.sin(a - Math.PI / 2) * t]; // prettier-ignore
  s.line = [...R.line([far(46), far(0)]), ...R.arc(x, z, r, a, a + 7)];
  const come = R.follow(s.line, v + 1.5);
  s.go = (t, P = R.P) => {
    const dx = P.x - x,
      dz = P.z - z,
      far = Math.hypot(dx, dz),
      out = (P.vx * dx + P.vz * dz) / far; // metres a second away from the middle
    s.on ||= wrap(Math.atan2(dz, dx) - a) > -0.62;
    if (!s.on) return come(t);
    return {
      drift: 1,
      steer: clamp(((P.speed * P.speed) / r / 10.3 - 0.24) / 0.76 + 0.22 * (far - r) + 0.3 * out, 0.2, 1),
      throttle: clamp(0.62 + (v - P.speed) * 0.4, 0.32, 1),
      brake: P.speed > v + 1.6 ? 0.25 : 0,
    };
  };
};
// from the middle of the statue: angle, metres, height
const about = (R, a, r, y) => {
  const x = STATUE[0] + Math.cos(a) * r,
    z = STATUE[1] + Math.sin(a) * r;
  return [x, R.y(...STATUE) + y, z];
};
// The line of a bridge or flyover from the point nearest to x, z on, and the car on top of it instead of on the ground below
const raised = (R, x, z, h, side = 0) => {
  let best = 1e9,
    l = [];
  for (const d of R.G.sim.net.dirs)
    if (d.up && d.live)
      for (let i = 0; i < d.n; i++) {
        const far = Math.hypot(d.x[i] - x, d.z[i] - z) + 20 * (1 - Math.cos(Math.atan2(d.tz[i], d.tx[i]) - h));
        if (far < best) ((best = far), (l = [d, i]));
      }
  const [d, i] = l,
    line = [];
  for (let k = i; k < d.n; k++) line.push({ x: d.x[k] - d.tz[k] * side, z: d.z[k] + d.tx[k] * side, h: Math.atan2(d.tz[k], d.tx[k]) }); // prettier-ignore
  const q = line[0];
  R.P.reset(q.x, q.z, q.h);
  R.G.sim.player.y = R.G.ground.height(q.x, q.z, 30);
  return line;
};
// Both cars on the street that the purple one stands on. lead, side: where the Maval is, metres ahead and to the right. v, v2: how fast each of them goes. lamps2, lens2: the headlamps of the Maval and their glass
const two = ({ lead = 0, side = 3.2, v = 58, v2 = v, gear = 5, up, revs2, lamps2 = 0.5, lens2, ...more }) =>
  star({
    sub: 28, // at 58 m a second fewer exposures than that would stand beside each other as lines
    open: 0.6, // a longer shutter: more blur, more speed
    at: [185.6, -237.4, 2.27], // from here JM Road is straight for 600 m
    before: 0.6,
    lamps: 0.55,
    second: { car: 'maval', at: [0, 0, 0], lamps: lamps2, lens: lens2, revs: revs2 },
    set: (R, s) => {
      const l = up ? raised(R, ...up) : R.ahead(),
        [x, , z] = R.at([lead, 0, side]);
      s.go = R.follow(l, v, () => ({ nitro: 1 }));
      R.second.put(x, z, R.P.h);
      s.other = R.follow(l, v2, () => ({ nitro: 1 }), side, R.second.P);
      R.roll(v * 0.96, gear);
      R.roll(v2 * 0.96, gear, R.second.P);
    },
    drive: (t, R, s) => ((R.second.input = s.other(t)), s.go(t)),
    ...more,
  });
export const SHOTS = {
  // Straight down on JM Road. At the one place where the crowns open the lens dives after the car, down between the trees and behind its tail
  drone: star({
    sub: 14,
    secs: beats(6),
    revs: [[0, 4600], [1.2, 7400], [1.32, 5300], [3.2, 7300]], // prettier-ignore
    at: [-239, 288, 2.27],
    fog: 0.0012,
    before: 2.45,
    light: (t) => mix(1.7, 1.25, ease((t - 1) / 1.4)),
    set: (R, s) => {
      s.go = R.follow(R.route([['JM Road', -239, 288], ['JM Road', -404, 494]]), 27, () => ({ nitro: 1 })); // prettier-ignore
      R.roll(21.5, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => {
      const e = ease((t - 0.05) / 1.75);
      R.cam(R.at([mix(-1.5, -7, e), mix(36, 1.7, e), mix(0, 0.9, e)]), R.at([mix(0, 5, e), mix(0, 0.8, e), 0]), mix(56, 66, e), 0.05 * e); // prettier-ignore
    },
  }),
  // silence, and the car comes past the lens to the statue. After two seconds its tail breaks out, and the music drops
  come: star({
    smoke: { many: 110, a: 0.2, wild: 1.8 },
    sub: 14,
    secs: beats(8),
    at: [-404.6, 495, 2.3],
    before: 0.75,
    lamps: 0.6,
    set: (R, s) => {
      round(R, s, 11);
      const q = s.line[0];
      R.P.reset(q.x, q.z, q.h);
      R.roll(13, 3);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => {
      const mid = about(R, 0, 0, 3.2),
        to = R.at([0, 0.8, 0]),
        w = curve([[0, 0.97], [0.4, 0.93], [0.62, 0.72], [1, 0.45]], k); // prettier-ignore
      R.cam(about(R, mix(0.46, 0.56, k), 18.4, 0.55), mid.map((v, i) => mix(v, to[i], w)), mix(50, 60, ease(k * 1.6)), 0.03); // prettier-ignore
    },
  }),
  // and from straight above, while it draws its ring round him
  ring: star({
    smoke: { many: 170, a: 0.13, wild: 2.6, carry: 0.3 },
    sub: 14,
    secs: beats(8),
    at: [-404.6, 495, 2.3],
    fog: 0.0016,
    before: 4,
    rate: () => 1.5,
    set: (R, s) => {
      round(R, s, 11);
      const q = s.line[0];
      R.P.reset(q.x, q.z, q.h);
      R.roll(13, 3);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => {
      // the car stays at the top of the picture, and the city turns under it
      const a = Math.atan2(R.P.z - STATUE[1], R.P.x - STATUE[0]) + Math.PI + mix(0.35, -0.2, k),
        e = ease(k);
      R.cam(about(R, a, mix(1, 4, e), mix(44, 30, e)), about(R, a, mix(-1, -3, e), 0), 50);
    },
  }),
  // the starter turns, the lamps give way to it each time, and then the engine catches
  start: star({
    sub: 6,
    secs: beats(6),
    at: [231.6, -306.2, 2.081],
    lamps: 0.5,
    drive: () => ({ handbrake: 1, brake: 1 }),
    slip: (t) => ({ rpm: Math.max(0, curve(CRANK, t)) }),
    cam: (t, k, R) => sees(R, [mix(4.3, 3.7, ease(k)), 0.46, mix(-1.75, -1.45, k)], [1.7, 0.6, mix(-0.1, 0, k)], 42, 0.03), // prettier-ignore
    tick: (t, k, R) => {
      const on = clamp((t - CATCH) / 0.12),
        turn = Math.sin(t * 2 * Math.PI * 5.2), // the pistons push back about five times a second
        dim = t < 0.12 ? 0.55 : 0.2 + 0.16 * turn;
      R.lamps(mix(dim * 0.3, 0.6, on));
      R.G.car.lamps.head(mix(dim * 0.16, 1 + 1.4 * Math.exp(-(t - CATCH) * 5), on));
      const rock = t < 0.12 ? 0 : on < 1 ? 0.006 * turn : 0.016 * Math.exp(-(t - CATCH) * 2.6) * Math.sin((t - CATCH) * 34); // prettier-ignore
      R.G.car.body.rotation.x += rock;
      R.G.car.body.rotation.z += rock * 0.4;
    },
  }),
  // low at its right side: the brakes hold the car, the rear tyres scream and smoke, and it goes
  launch: star({
    sub: 14,
    secs: beats(6),
    at: [231.6, -306.2, 2.081],
    before: 0.4,
    lamps: 0.6,
    drive: (t) => (t < GO ? { handbrake: 1, brake: 1, throttle: t > 0.05 ? 1 : 0 } : { throttle: 1, nitro: t > GO + 0.5 ? 1 : 0 }), // prettier-ignore
    slip: (t) => {
      const k = curve([[0.3, 0], [0.55, 1], [GO + 0.35, 1], [GO + 1.1, 0]], clamp(t, 0.3, GO + 1.1)); // prettier-ignore
      return t < GO
        ? { rpm: curve(REV, Math.max(0, t)), skid: [0, k], wheelspin: 4 * k, turns: [0, 26 * k] }
        : { skid: [0, Math.max(k, 0)], wheelspin: 2.5 * k };
    },
    cam: (t, k, R, s) => {
      s.p ??= R.at([-2.9, 0.34, 2.1]);
      R.cam(s.p, R.at([mix(0.9, 0.2, k), 0.62, 0.55]), 62, 0.05);
    },
    smoke: { many: 60, a: 0.2, wild: 1.1 },
  }),
  // both cars from the statue to Fergusson College, and the camera only turns. It comes to rest on a board by the road, and goes there
  race: star({
    sub: 14,
    fine: (t) => (t > 1.7 && t < 3.6 ? 28 : 14), // while they are near
    open: 0.55,
    secs: beats(18),
    revs: [[0, 5500], [2.6, 7500], [2.73, 5400], [4.5, 7400], [4.63, 5700], [9.2, 7500]], // prettier-ignore
    at: [fc(80) - 3, 80, -1.74],
    before: 0.5,
    second: {
      car: 'maval',
      at: [fc(84) + 0.2, 84, -1.74],
      lamps: 0.5,
      revs: [[0, 3000], [2.9, 4500], [3.05, 3200], [5, 4400], [5.15, 3300], [9.2, 4500]], // prettier-ignore
    },
    lamps: 0.6,
    set: async (R, s) => {
      const l = R.line([...FC].reverse());
      s.go = R.follow(l, 58, () => ({ nitro: 1 }), -3.2);
      s.other = R.follow(l, 58.8, () => ({ nitro: 1 }), 0.1, R.second.P);
      R.roll(56, 5);
      R.roll(56, 5, R.second.P);
      s.from = R.on(fc(-95) + 4.6, 1.35, -95);
      const at = await R.board(
        fc(-132.6) - 6.7,
        -132.6,
        [fc(-108.6) + 2, -108.6],
        [
          ['पुणे अंडरग्राउंड', 'PUNE UNDERGROUND', 0.45, 0.19],
          ['लवकरच', 'COMING SOON', 0.62, 0.37],
        ],
      );
      s.sign = [at.x, at.y + 2.28, at.z];
      s.to = [at.x + (fc(-108.6) + 2 - at.x) * 0.2, at.y + 2.1, at.z + 24 * 0.2];
    },
    // out of the picture they brake: the road bends there
    drive: (t, R, s) => {
      const stop = t > 4.6 ? { throttle: 0, nitro: 0, brake: 0.7 } : {};
      R.second.input = { ...s.other(t), ...stop };
      return { ...s.go(t), ...stop };
    },
    cam: (t, k, R, s) => {
      const Q = R.second.P,
        way = (p, o) => {
          const d = p.map((v, i) => v - o[i]),
            l = Math.hypot(...d);
          return d.map((v) => v / l);
        },
        fly = ease((t - 4.3) / 2.9),
        o = s.from.map((v, i) => mix(v, s.to[i], fly)),
        cars = way([(R.P.x + Q.x) / 2, s.from[1] - 0.45, (R.P.z + Q.z) / 2], o),
        sign = way(s.sign, o),
        w = ease((t - 2.9) / 1.3);
      R.cam(o, o.map((v, i) => v + mix(cars[i], sign[i], w) * 10), mix(46, 44, ease((t - 3.4) / 3.6))); // prettier-ignore
    },
  }),
  // Snaps for the last blacks, each shorter than a second: the needle at the red line, the tail as it squats, the rear wheel, the front of the car as it comes
  needle: star({
    secs: beats(3),
    at: [185.6, -237.4, 2.27],
    view: 3,
    seat: true,
    before: 0.4,
    set: (R) => R.roll(50, 5),
    drive: () => ({ throttle: 1, nitro: 1 }),
    slip: (t) => ({ rpm: curve([[0, 4200], [0.75, 7500], [0.86, 7250], [1, 7500], [1.7, 7450]], Math.max(0, t)) }), // prettier-ignore
    cam: (t, k, R) => R.cam(R.inside([mix(0.2, 0.24, k), 0.99, 0.41]), R.inside([0.579, 0.8, 0.395]), 48, 0.06),
  }),
  // From the driver's seat, as the game shows it: the neon of FC Road comes in, the needle climbs, and it takes the next gear
  cabin: star({
    sub: 18,
    secs: beats(6),
    revs: [[0, 4300], [1.5, 7450], [1.62, 5200], [3.2, 7300]], // prettier-ignore
    at: [-468, 453.9, -1.81],
    view: 3,
    before: 0.6,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 48, () => ({ nitro: 1 }));
      R.roll(24, 3);
    },
    drive: (t, R, s) => s.go(t),
  }),
  stop: star({
    sub: 14,
    secs: beats(4),
    at: [-103, 121, 2.2],
    before: 0.6,
    set: (R) => R.roll(26, 4),
    drive: (t) => (t < 0.2 ? { throttle: 1 } : { brake: 1 }),
    cam: (t, k, R) => sees(R, [mix(-4.6, -3.9, k), 0.42, mix(1.6, 1.2, k)], [-1.4, 0.72, 0.35], 46, -0.04),
  }),
  tyre: star({
    sub: 28,
    open: 0.55,
    secs: beats(4),
    revs: [[0, 5200], [0.95, 7400], [1.07, 5600], [2, 7300]], // prettier-ignore
    at: [185.6, -237.4, 2.27],
    before: 0.5,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 56, () => ({ nitro: 1 }));
      R.roll(46, 5);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(-0.2, -0.5, k), 0.32, 2.0], [-1.35, 0.36, 0.8], 50, 0.08),
  }),
  nose: star({
    sub: 28,
    open: 0.55,
    secs: beats(4),
    revs: [[0, 6000], [0.62, 7400], [0.74, 5700], [1.6, 7300], [2.2, 7400]], // prettier-ignore
    at: [185.6, -237.4, 2.27],
    before: 0.8,
    lamps: 0, // the glass glows, the road stays black
    lens: 0.5,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 54, () => ({ nitro: 1 }));
      R.roll(48, 5);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(5.2, 4.2, k), 0.3, mix(1.5, 0.6, k)], [0.4, 0.72, 0], 58, -0.07),
  }),
  // Everything is off, it rains, and behind the purple car two white lamps come on. It answers: its starter turns, its own lamps come on
  dark: star({
    secs: beats(11),
    at: [-354, 429, 2.27],
    light: (t) => (t < 2.62 ? 0.62 : 0.8),
    rain: true,
    lamps: 0,
    second: { car: 'maval', at: [-345.2, 420.1, 2.27], lamps: 0 },
    drive: (t, R) => ((R.second.input = { handbrake: 1 }), { handbrake: 1 }),
    slip: (t) => ({ rpm: curve([[0, 0], [2.98, 0], [3.03, 240], [3.36, 270], [3.5, 3200], [3.62, 2600], [4, 6900]], Math.max(0, t)) }), // prettier-ignore
    cam: (t, k, R) => sees(R, [mix(6.2, 5.2, ease(k)), mix(0.55, 0.7, k), mix(-2.5, -2.05, k)], [-3, 1.1, -1.04], 52),
    tick: (t, k, R) => {
      const own = clamp((t - ANSWER) / 0.07);
      R.lamps(0.55 * own);
      R.G.car.lamps.head(own * (1 + 1.2 * Math.exp(-(t - ANSWER) * 6)));
      R.G.car.body.rotation.x += t < 2.98 ? 0 : own < 1 ? 0.005 * Math.sin(t * 2 * Math.PI * 5.2) : 0.014 * Math.exp(-(t - ANSWER) * 3) * Math.sin((t - ANSWER) * 34); // prettier-ignore
      const on = t < 2.6 ? 0 : t < 2.68 ? 0.5 : t < 2.8 ? 0.05 : 1,
        twice = t > 3.7 && t < 3.86; // and the dipper, as Maval drivers do
      R.second.glow(twice ? 2 : on);
    },
  }),
  // The same from the road: it comes sideways at a lens that lies there, and its smoke goes over it
  slide: star({
    smoke: { many: 150, a: 0.17, wild: 2.2, carry: 0.3 },
    sub: 14,
    secs: beats(5),
    at: [-404.6, 495, 2.3],
    before: 5.2,
    rate: () => 1.3,
    lamps: 0.35,
    set: (R, s) => {
      round(R, s, 11);
      const q = s.line[0];
      R.P.reset(q.x, q.z, q.h);
      R.roll(13, 3);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R, s) => {
      s.p ??= about(R, Math.atan2(R.P.z - STATUE[1], R.P.x - STATUE[0]) + 1.25, 17, 0.32);
      R.cam(s.p, R.at([0.2, 0.75, 0]), 54, -0.05);
    },
  }),
  // the bend of the Z bridge from above
  zed: star({
    sub: 14,
    secs: beats(7),
    revs: [[0, 5200], [1, 5900], [1.25, 4300], [2.2, 4500], [3.7, 7000]], // prettier-ignore
    area: 'shivajinagar',
    at: [-232, 470, -1.05],
    fog: 0.0012,
    far: 900,
    before: 0.2,
    lamps: 0.7,
    set: (R, s) => {
      const l = raised(R, -176, 394, -0.8),
        bend = l.findIndex((q) => Math.hypot(q.x + 155, q.z - 372) < 9);
      s.go = R.follow(l, (i) => (i < bend - 13 ? 24 : i < bend + 9 ? 12.5 : 26));
      R.roll(21, 3);
      s.y = R.G.sim.player.y;
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R, s) => {
      const a = -2.2 + 0.7 * k,
        x = mix(-168, -160, k),
        z = mix(380, 361, k);
      R.cam([x, s.y + mix(40, 30, ease(k)), z], [x + Math.cos(a) * 0.6, s.y, z + Math.sin(a) * 0.6], 58);
    },
  }),
  // along Sambhaji Bridge, and out over the river until its blue arches are in the picture
  arches: star({
    sub: 14,
    secs: beats(6),
    revs: [[0, 5000], [1.1, 7400], [1.22, 5300], [3.2, 7400]], // prettier-ignore
    area: 'shivajinagar',
    at: [-385, 700, 0.92],
    fog: 0.002,
    far: 900,
    light: () => 1.6,
    before: 0.6,
    set: (R, s) => {
      const l = raised(R, -384, 701, 0.92);
      s.y = R.G.sim.player.y;
      s.go = R.follow(l, 30, () => ({ nitro: 1 }));
      R.roll(24, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R, s) => {
      const e = ease(k * 1.15),
        way = (a, b) => [-385 + 0.606 * a + 0.795 * b, 700 + 0.795 * a - 0.606 * b], // metres along the bridge, and out over the river
        [x, z] = way(mix(38, 92, e), mix(7, 44, e)),
        [u, w] = way(mix(24, 84, e), mix(0, 6, e)),
        y = (v) => s.y + v;
      R.cam([x, y(mix(1.4, 9, e)), z], [mix(R.P.x, u, e * 0.7), y(mix(0.7, 0.4, e)), mix(R.P.z, w, e * 0.7)], mix(56, 44, e)); // prettier-ignore
    },
  }),
  // past the shops of FC Road
  neon: star({
    sub: 14,
    secs: beats(5),
    revs: [[0, 5200], [1.25, 7400], [1.37, 5500], [2.7, 7300]], // prettier-ignore
    at: [-469, 448, -1.81],
    before: 0.6,
    set: (R, s) => {
      s.go = R.follow(R.ahead(), 30, () => ({ nitro: 1 }));
      R.roll(27, 4);
    },
    drive: (t, R, s) => s.go(t),
    cam: (t, k, R) => sees(R, [mix(-4.8, 3.6, ease(k)), mix(0.5, 0.42, k), mix(-2.6, -3.2, k)], [mix(0.6, 0, k), 0.85, 0.3], 60, 0.05), // prettier-ignore
  }),
  // --- The race: the purple car against the black one
  off: two({
    secs: beats(5),
    revs: [[0, 6900], [0.3, 6000], [1.2, 7500], [1.32, 5300], [2.7, 7500]], // prettier-ignore
    revs2: [[0, 1500], [0.2, 3500], [1.1, 4500], [1.25, 3000], [2.7, 4500]], // prettier-ignore
    at: [231.6, -306.2, 2.081],
    lead: 0.4,
    side: 3.4,
    sub: 20,
    before: 0.7,
    rate: () => 1.45,
    set: (R, s) => {
      const l = R.ahead(),
        [x, , z] = R.at([0.4, 0, 3.4]);
      s.go = R.follow(l, 60, () => ({ nitro: 1 }));
      R.second.put(x, z, R.P.h);
      s.other = R.follow(l, 60, () => ({ nitro: 1 }), 3.4, R.second.P);
    },
    drive: (t, R, s) => {
      if (t < 0.1) return ((R.second.input = { handbrake: 1, brake: 1 }), { handbrake: 1, brake: 1, throttle: 1 });
      return ((R.second.input = s.other(t)), s.go(t));
    },
    slip: (t) => (t < 0.1 ? { rpm: 6800, skid: [0, 1], wheelspin: 4, turns: [0, 24] } : { skid: [0, clamp(1.6 - t)], wheelspin: 3 * clamp(1.4 - t) }), // prettier-ignore
    cam: (t, k, R, s) => {
      s.p ??= R.at([-4.6, 0.5, 1.7]);
      R.cam(s.p, [mix(R.P.x, R.second.P.x, 0.5), s.p[1] + 0.35, mix(R.P.z, R.second.P.z, 0.5)], 64);
    },
    smoke: { many: 60, a: 0.045, wild: 1.3 },
  }),
  front: two({
    secs: beats(4),
    revs: [[0, 5600], [1.4, 7400], [2.2, 7500]], // prettier-ignore
    revs2: [[0, 3100], [1.4, 4300], [2.2, 4500]], // prettier-ignore
    at: [-468, 453.9, -1.81],
    lead: -1.2,
    side: 3.1,
    lamps: 0, // no beam on the road, or it is two pale pools instead of a black mirror
    lens: 0.6,
    lamps2: 0,
    lens2: 0.4,
    cam: (t, k, R) => sees(R, [mix(6.6, 5.4, k), 0.42, mix(0.7, 1.7, k)], [0, 1.45, 1.5], 58, -0.05), // little of the road: at this speed its glints run into one pale sheet
  }),
  flank: two({
    secs: beats(5),
    revs: [[0, 5900], [1, 7500], [1.12, 5500], [2.7, 7400]], // prettier-ignore
    revs2: [[0, 3000], [1.6, 4500], [2.7, 4500]], // prettier-ignore
    at: [-503, 280, -1.73],
    lead: 3.2,
    v: 56,
    v2: 54,
    side: 3.1,
    cam: (t, k, R) => sees(R, [mix(5.4, 4.2, k), mix(0.8, 0.66, k), mix(-2.7, -3, k)], [0.9, 0.86, 1.1], 60, 0.04),
  }),
  // both of them past a lens that lies on the road
  split: two({
    secs: beats(5),
    revs: [[0, 6100], [1.15, 7500], [1.27, 5500], [2.7, 7300]], // prettier-ignore
    revs2: [[0, 3300], [1.2, 4500], [1.35, 3200], [2.7, 4300]], // prettier-ignore
    lead: -1.5,
    side: 3.4,
    before: 0.2,
    lamps: 0.2,
    lamps2: 0.15,
    cam: (t, k, R, s) => {
      s.p ??= R.at([48, 0.28, 1.9]);
      s.q ??= R.at([0, 0.9, 1.9]);
      s.r ??= R.at([98, 1.4, 1.9]);
      const w = ease((t - 0.8) / 0.35);
      R.cam(s.p, s.q.map((v, i) => s.p[i] + mix((v - s.p[i]) / 48, (s.r[i] - s.p[i]) / 50, w) + (i === 1 ? 0 : (w * (1 - w) * 0.8 * (i ? -1 : 1)))), 66); // prettier-ignore
    },
  }),
  // the Maval's driver flashes at the purple car ahead
  behind: {
    ...two({ secs: beats(6), lead: 12, side: -0.6, v: 58, v2: 57 }),
    car: 'maval',
    paint: 5,
    revs: [[0, 2900], [1.05, 4400], [1.2, 3100], [3.2, 4400]], // prettier-ignore
    second: {
      car: 'retro',
      paint: PURPLE,
      at: [0, 0, 0],
      lamps: 0.5,
      revs: [[0, 5200], [1.8, 7400], [3.2, 7500]], // prettier-ignore
    },
    lamps: 0.6,
    view: 3,
    seat: true,
    drive: (t, R, s) => ((R.second.input = s.other(t)), { ...s.go(t), dip: (t > 0.35 && t < 0.5) || (t > 0.62 && t < 0.8) ? 1 : 0 }), // prettier-ignore
  },
  // from high above, over the flyover of Ganeshkhind Road
  sky: two({
    secs: beats(6),
    revs: [[0, 4900], [1.6, 7400], [1.72, 5400], [3.2, 7300]], // prettier-ignore
    revs2: [[0, 3000], [2.2, 4500], [3.2, 4500]], // prettier-ignore
    area: 'shivajinagar',
    at: [-330, -1287, 0.38],
    up: [-330, -1287, 0.38, -1.4],
    sub: 18,
    lead: -7,
    side: 2.7,
    v: 48,
    v2: 50,
    lamps: 1,
    light: () => 1.7,
    fog: 0.0012,
    far: 900,
    // its driver flashes the lamps, as Maval drivers do: twice, on the beat
    tick: (t, k, R) => R.second.glow((t > 1.1 && t < 1.21) || (t > 1.35 && t < 1.46) ? 3 : 0.9),
    cam: (t, k, R) => sees(R, [mix(-13, -7, ease(k)), mix(26, 19, ease(k)), mix(-7, 4, k)], [6, 0, 1.2], 56, mix(-0.15, 0.1, k)), // prettier-ignore
  }),
  // it goes past on the outside
  past: two({
    secs: beats(5),
    revs: [[0, 6000], [1.3, 7500], [2.7, 7500]], // prettier-ignore
    revs2: [[0, 3100], [1.3, 4500], [1.45, 3200], [2.7, 4300]], // prettier-ignore
    area: 'karve-road',
    at: [-872, 944, 2.66],
    lead: 10,
    side: 3.2,
    v: 60,
    v2: 52,
    cam: (t, k, R) => {
      const Q = R.second.P;
      R.cam(R.at([mix(-6.4, -5.2, k), 0.9, -1.5], Q.h, Q), R.at([2, 0.8, mix(-1.2, -2.2, k)], Q.h, Q), 60, 0.04);
    },
  }),
};
