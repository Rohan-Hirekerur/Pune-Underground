// Tyre smoke for the film. The game keeps 56 soft discs, which is right at speed on a phone, but half a metre in front of a lens they are one grey lump, and from above a string of beads.
// Here are 1,400 torn puffs that grow, slow down and thin out, lit from above. They take the place of the game's own as long as a film is made, and live in the same list (`puffs` in src/render/effects.js).
import {
  attribute,
  cameraPosition,
  cos,
  float,
  instanceIndex,
  mix,
  positionWorld,
  sin,
  smoothstep,
  texture,
  uniform,
  uv,
  vec2,
  hash,
} from 'three/tsl';
const MANY = 1400,
  LIFE = 2.3,
  REAR = [
    [-1.3, -0.78],
    [-1.3, 0.78],
  ];
// Clouds that repeat themselves: noise in five sizes, 256 x 256
const clouds = (THREE) => {
  const n = 256,
    data = new Uint8Array(n * n * 4),
    sum = new Float32Array(n * n);
  let luck = 77;
  const any = () => (luck = (luck * 48271) % 2147483647) / 2147483647,
    soft = (t) => t * t * (3 - 2 * t);
  for (let o = 0, cells = 4, strong = 0.5; o < 5; o++, cells *= 2, strong *= 0.55) {
    const g = Float32Array.from({ length: cells * cells }, any);
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const u = (x / n) * cells,
          v = (y / n) * cells,
          i = Math.floor(u),
          j = Math.floor(v),
          a = soft(u - i),
          b = soft(v - j),
          at = (p, q) => g[((q % cells) * cells + (p % cells)) | 0];
        sum[y * n + x] +=
          strong * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b); // prettier-ignore
      }
  }
  let low = 1e9,
    high = 0;
  for (const v of sum) ((low = Math.min(low, v)), (high = Math.max(high, v)));
  sum.forEach((v, i) => data.fill(((v - low) / (high - low)) * 255, i * 4, i * 4 + 4));
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
};
export function smoke(G) {
  const { THREE, fx } = G,
    P = G.sim.player.phys;
  fx.film?.away(); // from an earlier take in the same page
  const was = { smoke: fx.smoke, puffs: fx.puffs, fade: fx.fade, S: fx.S },
    lit = uniform(new THREE.Color()),
    dark = uniform(new THREE.Color()),
    map = clouds(THREE),
    geo = new THREE.PlaneGeometry(1, 1),
    list = (n) => new THREE.InstancedBufferAttribute(new Float32Array(MANY * n), n).setUsage(THREE.DynamicDrawUsage),
    fade = list(1),
    more = list(2), // how old, and how high the ground is below it
    mat = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  geo.setAttribute('fade', fade);
  geo.setAttribute('more', more);
  const own = hash(instanceIndex),
    age = attribute('more', 'vec2').x,
    p = uv().sub(0.5),
    // how thick it is at a point of the puff: a ball with torn edges, each one turned another way and slowly turning on
    thick = (q) => {
      const a = own.mul(6.283).add(age.mul(own.sub(0.5)).mul(0.9)),
        r = vec2(q.x.mul(cos(a)).sub(q.y.mul(sin(a))), q.x.mul(sin(a)).add(q.y.mul(cos(a)))),
        at = r.mul(0.42).add(vec2(own.mul(7.3), own.mul(3.1))),
        n = texture(map, at).r.mul(0.7).add(texture(map, at.mul(2.7).add(age.mul(0.05))).r.mul(0.3)),
        ball = float(1).sub(q.length().mul(2)).clamp(0, 1);
      return smoothstep(0.42, 0.98, ball.mul(0.6).add(n.mul(0.95)).sub(0.12)).mul(smoothstep(0, 0.35, ball));
    },
    d = thick(p),
    light = d.sub(thick(p.add(vec2(0.03, 0.09)))).mul(1.5).add(0.45).clamp(0, 1); // prettier-ignore
  mat.colorNode = mix(dark, lit, light);
  mat.opacityNode = d
    .mul(attribute('fade', 'float'))
    .mul(smoothstep(-0.02, 0.35, positionWorld.y.sub(attribute('more', 'vec2').y))) // no hard line where it meets the road
    .mul(smoothstep(0.9, 2.6, positionWorld.sub(cameraPosition).length()));
  const mesh = new THREE.InstancedMesh(geo, mat, MANY);
  mesh.frustumCulled = false;
  mesh.layers.set(1);
  mesh.renderOrder = 4;
  G.scene.add(mesh);
  was.smoke.visible = false;
  Object.assign(fx, {
    smoke: mesh,
    fade,
    S: MANY,
    pi: 0,
    puffs: Array.from({ length: MANY }, () => ({ t: 9, x: 0, y: -99, z: 0, vx: 0, vz: 0, s: 1, a: 0 })),
  });
  const M = new THREE.Matrix4(),
    v = new THREE.Vector3(),
    sc = new THREE.Vector3(),
    o = {
      // many: puffs a second behind each rear wheel at full slip. a: how thick. lit, dark: colours in the light and in its own shade
      set: (more) => {
        Object.assign(o, { many: 70, a: 0.16, wild: 1.1, carry: 0.22, ...more });
        lit.value.setRGB(...(more?.lit ?? [0.34, 0.27, 0.2]));
        dark.value.setRGB(...(more?.dark ?? [0.075, 0.062, 0.055]));
        last = null;
      },
      away: () => {
        mesh.removeFromParent();
        delete fx.update;
        was.smoke.visible = true;
        Object.assign(fx, was);
        delete fx.film;
      },
    };
  let last = null;
  fx.update = (dt, bodies, camera) => {
    const from = fx.pi;
    fx.constructor.prototype.update.call(fx, dt, bodies, camera);
    // the game's own puffs of this moment are left out: ours come from both wheels, and all along the way since the last moment
    if (bodies.length) for (let i = from; i < fx.pi; i++) fx.puffs[i % MANY].t = 9;
    const c = Math.cos(P.h),
      s = Math.sin(P.h),
      now = REAR.map(([a, b]) => [P.x + c * a - s * b, P.z + s * a + c * b]),
      y = G.sim.player.y,
      slip = P.skid[1];
    if (dt && slip > 0.15 && last)
      now.forEach(([x, z], w) => {
        const [a, b] = last[w];
        if (Math.hypot(x - a, z - b) > 4) return;
        for (let n = Math.floor(o.many * slip * dt + Math.random()); n > 0; n--) {
          const k = Math.random(),
            any = () => (Math.random() + Math.random() - 1) * o.wild;
          Object.assign(fx.puffs[fx.pi++ % MANY], {
            ...{ t: 0, x: a + (x - a) * k + any() * 0.12, y: y + 0.12 + Math.random() * 0.2, z: b + (z - b) * k + any() * 0.12, floor: y }, // prettier-ignore
            vx: P.vx * o.carry + any() - c * o.wild * 0.5,
            vz: P.vz * o.carry + any() - s * o.wild * 0.5,
            up: 0.25 + Math.random() * 0.7,
            big: 0.7 + Math.random() * 0.6,
            a: o.a * slip * (0.6 + Math.random() * 0.8),
          });
        }
      });
    if (dt || !last) last = now;
    const q = camera.quaternion,
      slow = Math.exp(-1.5 * dt);
    fx.puffs.forEach((p, i) => {
      const L = p.t / LIFE;
      if (L >= 1) {
        fade.array[i] = 0;
        return mesh.setMatrixAt(i, M.makeScale(0, 0, 0));
      }
      if (p.t >= 1.5) ((p.x += p.vx * dt), (p.z += p.vz * dt)); // the game stops moving them here
      p.y += ((p.up ?? 0.5) - (p.t < 1.5 ? 0.75 : 0)) * dt; // and lets all of them rise alike
      p.vx *= slow;
      p.vz *= slow;
      const size = (0.45 + 2.5 * (1 - Math.exp(-p.t * 1.1))) * (p.big ?? 1);
      mesh.setMatrixAt(i, M.compose(v.set(p.x, p.y, p.z), q, sc.set(size, size, size)));
      fade.array[i] = p.a * Math.min(1, p.t * 14 + 0.15) * (1 - L) ** 1.5;
      more.array[i * 2] = p.t;
      more.array[i * 2 + 1] = p.floor ?? y;
    });
    mesh.instanceMatrix.needsUpdate = fade.needsUpdate = more.needsUpdate = true;
  };
  o.set();
  return (fx.film = o);
}
