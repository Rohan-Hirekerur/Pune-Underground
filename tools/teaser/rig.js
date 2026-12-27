// In the page of the running game: what a film needs that a player does not. A car that follows real streets, cameras that go anywhere, time that can be slowed down, and pictures with the blur of a real shutter.
// Loaded by tools/teaser/film.mjs through the dev server. The shots themselves are in shots.js.
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => ((t = clamp(t)), t * t * (3 - 2 * t)),
  // slow, fast, slow: straight lines between [time, value] pairs, rounded
  curve = (l, t) => {
    let i = 0;
    while (i < l.length - 2 && t > l[i + 1][0]) i++;
    const [a, v] = l[i],
      [b, w] = l[i + 1];
    return mix(v, w, ease((t - a) / (b - a)));
  };
const REST = { throttle: 0, brake: 0, steer: 0, handbrake: 0, drift: 0, nitro: 0, horn: 0, dip: 0 };
export async function rig(G) {
  const { COLOURS } = await import('/src/vehicle/cars.js');
  const { THREE, camera, S, pipe } = G,
    P = G.sim.player.phys,
    // as large as the game draws: 2160 x 3840. cut.mjs decides how large the film gets
    { width: W, height: H } = G.renderer.domElement,
    sum = new OffscreenCanvas(W, H),
    add = sum.getContext('2d', { alpha: false, colorType: 'float16' }), // many pictures laid over each other need more than 256 steps
    out = new OffscreenCanvas(W, H),
    put = out.getContext('2d', { alpha: false }),
    text = (await (await fetch('/tests/route.mjs?raw&' + Date.now())).text()).replace(/^export default "/, '');
  // the way finder of the tests, without what only Node has
  const src = JSON.parse(`"${text.slice(0, text.lastIndexOf('"'))}"`).replace(
      /^import assert.*$/m,
      'const assert = { ok(v, t) { if (!v) throw Error(t); } };',
    ),
    { route } = await import(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
  const areas = G.around.areas,
    done = () => G.renderer.backend.device.queue.onSubmittedWorkDone(),
    nap = () =>
      new Promise((r) => {
        const c = new MessageChannel();
        c.port1.onmessage = r;
        c.port2.postMessage(0);
      }), // setTimeout would wait for 4 ms each time
    // lens: all shots are planned upright. In landscape a longer one, or the car would be a toy in the middle of the street
    R = { G, P, S, THREE, camera, areas, lens: 1 };
  R.y = (x, z, from = G.sim.player.y) => G.ground.height(x, z, from);
  // from the frame of the car (x ahead, y up from the road, z to its right) into the city
  R.at = ([x, y, z], h = P.h, o = P) => {
    const c = Math.cos(h),
      s = Math.sin(h);
    return [o.x + c * x - s * z, (o === P ? G.sim.player.y : (o.y ?? R.y(o.x, o.z))) + y, o.z + s * x + c * z];
  };
  R.cam = (p, t, fov = 50, roll = 0) => {
    fov = (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * R.lens) * 180) / Math.PI;
    G.freeCam = 1;
    camera.position.set(...p);
    camera.up.set(0, 1, 0);
    camera.lookAt(...t);
    if (roll) camera.rotateZ(roll);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
  };
  // above the road at a point of the city
  R.on = (x, y, z) => [x, R.y(x, z) + y, z];
  // via: [street, x, z], as for the made-up drivers of the tests
  R.route = (via) => route(G.sim.net, via, (d) => d.name?.[1] ?? '');
  // A line of our own: points every metre and a half through [x, z] pairs, and round a circle from one angle to another
  R.line = (l) => {
    const o = [];
    for (let i = 0; i + 1 < l.length; i++) {
      const [a, b] = l[i],
        [c, d] = l[i + 1],
        n = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 1.5));
      for (let k = 0; k < n; k++) o.push({ x: mix(a, c, k / n), z: mix(b, d, k / n), h: Math.atan2(d - b, c - a) });
    }
    return o;
  };
  R.arc = (x, z, r, from, to) => {
    const n = Math.ceil((Math.abs(to - from) * r) / 1.5);
    return Array.from({ length: n + 1 }, (_, i) => {
      const a = mix(from, to, i / n);
      return { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r, h: a + (Math.sign(to - from) * Math.PI) / 2 };
    });
  };
  // The driving direction nearest to a point, where along it, and how far to the right of its middle
  const lane = (x, z, h) => {
    let d = null,
      best = 1e9,
      i = 0;
    for (const q of G.sim.net.dirs)
      if (q.live)
        for (let k = 0; k < q.n; k++) {
          const r = Math.hypot(q.x[k] - x, q.z[k] - z) + 12 * (1 - Math.cos(h - Math.atan2(q.tz[k], q.tx[k])));
          if (r < best) [best, d, i] = [r, q, k];
        }
    const dx = x - d.x[i],
      dz = z - d.z[i];
    return { d, i, s: i * d.ds + dx * d.tx[i] + dz * d.tz[i], own: dx * -d.tz[i] + dz * d.tx[i] };
  };
  // The street that the car stands on, and straight on from there for some metres
  R.ahead = (far = 400) => {
    const l = [],
      { own, ...start } = lane(P.x, P.z, P.h);
    let { d, i: from } = start;
    while (d && l.length < far / 1.5) {
      for (let i = from; i < d.n; i++)
        l.push({ x: d.x[i] - d.tz[i] * own, z: d.z[i] + d.tx[i] * own, h: Math.atan2(d.tz[i], d.tx[i]) });
      d = d.turns.filter((t) => t.d.live).sort((a, b) => Math.abs(a.turn) - Math.abs(b.turn))[0]?.d;
      from = 0;
    }
    return l;
  };
  // Vehicles where a shot wants them, measured from the car: [kind, metres ahead, to its right]. Whoever else is near is sent elsewhere. Gives back those that stand there, to be held
  R.stage = (list, room) => {
    const { sim } = G,
      far = (v) => Math.hypot(v.x - P.x, v.z - P.z),
      free = sim.traffic.filter((v) => v.d).sort((a, b) => far(b) - far(a)),
      cast = list.map(([kind, ahead, side]) => {
        const k = free.findIndex((v) => v.kind === kind);
        if (k < 0) throw Error(`no ${kind} in the traffic`);
        return [free.splice(k, 1)[0], R.at([ahead, 0, side])];
      });
    for (const v of free)
      if (far(v) < room) {
        v.d = null; // off the road at once, also when there is no room elsewhere just now
        sim._spawn(v, false);
      }
    return cast.map(([v, [x, , z]]) => {
      const { d, s, own } = lane(x, z, P.h);
      Object.assign(v, { d, s, y: sim.player.y, seg: 0, u: 0, v: 0, go: false, lead: null, brake: 0 });
      v.lat = v.want = v.home = own;
      for (const q of ['latV', 'off', 'push', 'back', 'daze', 'wob', 'spin', 'spinV', 'stuck', 'wait', 'nudge', 'blocked', 'give', 'reply', 'heed']) v[q] = 0; // prettier-ignore
      v.P.node = -1;
      sim._route(v);
      sim._pose(v, 1);
      return v;
    });
  };
  // Holds the car on a line of points. speed(i, n): metres a second. add: what is pressed besides
  R.follow = (line, speed, add = () => ({}), side = 0) => {
    let i = 0;
    return (t) => {
      let best = 1e9;
      for (let k = Math.max(0, i - 3); k < Math.min(line.length, i + 25); k++) {
        const d = Math.hypot(line[k].x - P.x, line[k].z - P.z);
        if (d < best) [best, i] = [d, k];
      }
      const q = line[Math.min(line.length - 1, i + Math.round(3 + P.speed * 0.28))],
        a = wrap(Math.atan2(q.z + Math.cos(q.h) * side - P.z, q.x - Math.sin(q.h) * side - P.x) - P.h),
        want = typeof speed === 'function' ? speed(i, t) : speed;
      return {
        steer: clamp(a * 2.2, -1, 1),
        throttle: clamp((want - P.speed) * 0.5 + 0.25),
        brake: clamp((P.speed - want - 1) * 0.3),
        ...add(t, i),
      };
    };
  };
  // Rolling already when the picture begins
  R.roll = (v, gear = 3) => {
    P.vx = Math.cos(P.h) * v;
    P.vz = Math.sin(P.h) * v;
    P.vf = v;
    P.gear = gear;
    P.turns = [v, v];
  };
  // How strong the headlamps are, compared with the game: from the front and against walls they are too much for a lens
  R.lamps = (k) => {
    const { lamp } = G.car.info;
    for (const l of G.car.beams) {
      l.userData.full ??= l.intensity;
      l.intensity = l.userData.full * k;
    }
    G.car.lamps.head(k < 0.02 ? 0 : 0.35 + 0.65 * Math.min(1, k), lamp);
  };
  // Dipped again: a long press at the end of the last shot leaves the full beam on, and in the rain that makes a white road
  const dipped = () => {
    const { view } = S;
    S.view = 'menu'; // there the game switches it off
    G.car.full = 1;
    for (let i = 0; i < 200 && G.car.full; i++) G.frame(1 / 60);
    for (const l of G.car.beams) l.userData.full = l.intensity;
    S.view = view;
  };
  let shown = 0;
  // each exposure is shifted by a part of a dot, never twice the same way: what stands still gets edges as smooth as if it had been drawn many times larger
  const part = (i, b) => {
    let f = 1,
      r = 0;
    for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
    return r - 0.5;
  };
  const lay = () => {
    camera.setViewOffset(W, H, part(shown + 1, 2), part(shown + 1, 3), W, H);
    pipe.rp.render();
    camera.clearViewOffset();
    add.globalAlpha = 1 / ++shown; // each new one counts as much as all before it
    add.drawImage(G.renderer.domElement, 0, 0, W, H);
  };
  const settle = async () => {
    for (let i = 0; i < 400; i++) {
      G.frame(0);
      await nap();
      if (!G.city.busy) break;
    }
    while (await G.packer.step());
  };
  // One moment later. The camera has to know where the car is by then, so it is set in between
  const pass = (shot, dt, t, k) => {
    S.fade = 1;
    if (shot.cam) G.freeCam = 1;
    G.frame(dt);
    S.dusk = 1;
    pipe.U.fade.value = shot.light ? shot.light(t, k, R) : 1;
    if (shot.blur !== true) pipe.U.speed.value = pipe.U.flow.value = 0; // the game's own blur is made for the view from behind
    if (shot.cam) {
      shot.cam(t, k, R, R.now);
      const { speed, flow, boost } = pipe.U,
        was = [speed.value, flow.value, boost.value];
      G.frame(0); // everything that depends on the camera
      pipe.U.fade.value = shot.light ? shot.light(t, k, R) : 1;
      speed.value = was[0];
      flow.value = was[1];
      boost.value = was[2];
    }
    shot.tick?.(t, k, R, R.now);
  };
  // Whatever the game wants to be heard is written down with the time in the film, and played by sound.mjs afterwards
  let heard = null,
    now = 0;
  for (const what of ['update', 'crash', 'hit', 'horn', 'honk', 'thump']) {
    const was = G.audio[what].bind(G.audio);
    G.audio[what] = (...a) => {
      if (heard) {
        if (what === 'update')
          heard[Math.round(now * 1000)] = {
            rpm: P.rpm,
            gear: P.gear,
            load: P.load,
            speed: P.speed,
            vf: P.vf,
            vr: P.vr,
            skid: [...P.skid],
            wheelspin: P.wheelspin,
            turns: [...P.turns],
            boosting: P.boosting,
            shift: P.shift,
            rub: P.rub,
            offroad: P.offroad,
            driftAngle: P.driftAngle,
            mode: P.mode,
            foot: a[2],
          };
        else if (what !== 'horn' || a[0] || heard.horn) {
          heard.calls.push([
            +now.toFixed(4),
            what,
            ...a.map((q) => (q && typeof q === 'object' ? JSON.parse(JSON.stringify(q)) : q)),
          ]);
          if (what === 'horn') heard.horn = a[0];
        }
      }
      return was(...a);
    };
  }
  // shot: { area, at: [x, z, h], car, paint, traffic, rain, before: seconds, set(R), drive(t, R), cam(t, k, R), light, rate: how fast time goes, secs, tick, seed: which traffic, wide: the lens in landscape, 1 is as upright, sub: exposures for each picture, 14 where much of it moves fast: with 8 the blur falls apart into lines at 4K }. Gives a line of what the car did for every picture, for the sound
  R.film = async (shot, { fps = 30, sub = 4, every = 1, send, seed, only, secs = shot.secs }) => {
    const area = areas.find((a) => a.id === shot.area);
    G.choices.drizzle = shot.rain ? 'on' : 'off';
    G.choices.set({ handling: 'arcade' });
    if (shot.car && G.choices.car !== shot.car) {
      G.choices.set({ car: shot.car });
      await G.useCar(shot.car);
    }
    G.car.setPaint(COLOURS[shot.paint ?? G.car.info.colours[0]][1]);
    dipped();
    G.menus.start('drive');
    G.sim.setDensity(shot.traffic ?? 0.5);
    G.sim.time = shot.clock ?? 1000; // the signals go by it
    G.freeCam = 0;
    S.cam = shot.view ?? 0;
    await G.travel({ x: shot.at[0], z: shot.at[1], h: shot.at[2] }, 0, area);
    // the same traffic in every take: another number, other vehicles
    let luck = (seed ?? shot.seed ?? 1) * 48271 + 11;
    G.sim.rnd = () => (luck = (luck * 48271) % 2147483647) / 2147483647;
    for (const v of G.sim.traffic) v.d = null;
    G.sim.place(shot.at[0], shot.at[1], shot.at[2]);
    P.reset(shot.at[0], shot.at[1], shot.at[2]);
    P.nitro = 1;
    R.lamps(shot.lamps ?? 1);
    R.lens = W > H ? (shot.wide ?? 0.62) : 1;
    const state = (R.now = {});
    let input = {};
    G.autopilot = () => ({ ...REST, ...input });
    await shot.set?.(R, state);
    const step = 1 / 120;
    for (let t = -(shot.before ?? 0.5); t < -1e-6; t += step) {
      input = shot.drive?.(t, R, state) ?? {};
      G.frame(step);
      if (Math.round(t / step) % 30 === 0) await nap();
    }
    if (shot.cam) shot.cam(0, 0, R, state);
    {
      const q = shot.cam ? camera.position : P;
      await G.city.ready(q.x, q.z, 210);
    }
    await settle();
    G.fx.update(0, [], camera);
    heard = { calls: [] };
    if (only) only = new Set(only);
    const log = [],
      n = Math.round(secs * fps);
    let t = 0;
    for (let f = 0; f < n; f++) {
      now = f / fps;
      const k = f / Math.max(1, n - 1),
        long = (shot.rate?.(k, f / fps) ?? 1) / fps,
        take = only ? only.has(f) : f % every === 0,
        open = shot.open ?? 0.42;
      shown = 0;
      if (take && f && only && !only.has(f - 1)) await settle(); // the streets ahead may still be on their way
      // the shutter is open for a part of the time
      const m = take ? sub : 1;
      if (m > 1) await new Promise(requestAnimationFrame);
      for (let s = 0; s < m; s++) {
        input = shot.drive?.(t, R, state) ?? {};
        const dt = take ? (sub > 1 ? (long * open) / (sub - 1) : long) : long;
        const d = s === 0 && take && sub > 1 ? 0 : dt;
        t += d;
        pass(shot, d, t, k);
        if (take) lay();
        if (m > 1) await new Promise(requestAnimationFrame); // a canvas gives away one picture for each picture of the browser
      }
      if (take) {
        put.drawImage(sum, 0, 0);
        const b = await out.convertToBlob({ type: 'image/jpeg', quality: every > 1 ? 0.85 : 0.98 });
        await send(f, b);
        await done();
      }
      if (take && sub > 1) {
        // closed
        const d = long * (1 - open);
        for (let r = d; r > 1e-6; r -= step) {
          input = shot.drive?.(t, R, state) ?? {};
          const dt = Math.min(r, step);
          t += dt;
          G.freeCam = shot.cam ? 1 : 0;
          G.frame(dt);
        }
      }
      log.push({
        t: +t.toFixed(4),
        x: +P.x.toFixed(2),
        z: +P.z.toFixed(2),
        h: +P.h.toFixed(3),
        v: +P.speed.toFixed(2),
        vf: +P.vf.toFixed(2),
        rpm: Math.round(P.rpm),
        gear: P.gear,
        load: +P.load.toFixed(2),
        throttle: input.throttle ?? 0,
        skid: P.skid.map((q) => +q.toFixed(2)),
        spin: +P.wheelspin.toFixed(2),
        boost: P.boosting,
        hit: +P.impact.toFixed(1),
        broke: P.broke.map((q) => q.thing?.of),
        horn: input.horn ? 1 : 0,
      });
      if (f % 4 === 0) await nap();
    }
    G.autopilot = null;
    const { calls, horn, ...moves } = heard;
    heard = null;
    return { log, calls, moves };
  };
  return R;
}
