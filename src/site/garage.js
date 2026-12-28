// The garage of the website: the player's own cars out of the game (src/vehicle/car.js, the same files and paints), on a wet floor under tube lamps, to be turned
// with a finger. Loaded when it is nearly on the screen. Where three dimensions are not to be had, a picture of the chosen car stays.
import { CARS, COLOURS, carById } from '../vehicle/cars.js';
const stage = document.getElementById('stage'),
  canvas = document.getElementById('car'),
  dip = document.getElementById('dip'),
  cars = [...document.querySelectorAll('[data-car]')],
  paints = [...document.querySelectorAll('[data-paint]')],
  press = (list, on) => list.forEach((b) => b.setAttribute('aria-pressed', b === on)),
  STILL = { maval: 'flash', retro: 'donut' },
  calm = matchMedia('(prefers-reduced-motion: reduce)');
function pictures() {
  document.getElementById('garage').classList.add('flat');
  const img = stage.querySelector('img');
  for (const b of cars)
    b.addEventListener('click', () => {
      press(cars, b);
      img.srcset = '';
      img.src = `/site/${STILL[b.dataset.car]}.webp`;
    });
}
export async function garage({ apple }) {
  if (apple) return pictures(); // until it is known what freezes the picture there (#112)
  try {
    await room();
  } catch (e) {
    pictures();
    throw e;
  }
}
async function room() {
  const THREE = await import('three/webgpu'),
    { Fn, cameraPosition, float, mix, mx_noise_float, normalWorldGeometry, pass, positionWorld, reflect, reflector, smoothstep, uniform, vec2, vec3, vec4 } = await import('three/tsl'), // prettier-ignore
    { bloom } = await import('three/addons/tsl/display/BloomNode.js'),
    { loadCar, buildCar } = await import('../vehicle/car.js'),
    { WEBGL } = await import('../quality.js');
  const NIGHT = new THREE.Color(0x07080c),
    LIME = [0.27, 1, 0.08],
    PINK = [1, 0.08, 0.75],
    renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: WEBGL, powerPreference: 'high-performance' }); // prettier-ignore
  await renderer.init();
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(),
    camera = new THREE.PerspectiveCamera(30, 2, 0.1, 80);
  scene.background = NIGHT;
  camera.layers.enable(1); // glass, plates and what lies behind them

  // What the paint mirrors: three tubes under the ceiling along the car, long lit walls behind the camera and at both ends whose lower edge
  // draws the line along its side, and a lime tube behind it, all as sharp as lacquer shows them
  const line = (v, at, half, soft = 0.1) => smoothstep(half + soft, half, v.sub(at).abs()),
    around = {
      seen: Fn(() => {
        const R = reflect(positionWorld.sub(cameraPosition).normalize(), normalWorldGeometry).toVar(),
          up = positionWorld.add(R.mul(float(4.2).sub(positionWorld.y).div(R.y.max(0.02)))).toVar(),
          tubes = line(up.z, -2.4, 0.13).add(line(up.z, 0.1, 0.13)).add(line(up.z, 2.6, 0.13)).mul(line(up.x, 0, 4.2, 0.3)), // prettier-ignore
          wall = (z) => positionWorld.add(R.mul(float(z).sub(positionWorld.z).div(R.z.mul(Math.sign(z)).max(0.02)).mul(Math.sign(z)))).toVar(), // prettier-ignore
          neon = (p) => line(p.y, 1.75, 0.07, 0.12).mul(line(p.x, 0, 5, 0.5)),
          haze = smoothstep(0.35, 0, R.y.sub(0.04).abs()).mul(0.12);
        const front = wall(7),
          broad = smoothstep(0.2, 0.28, front.y)
            .mul(smoothstep(2.8, 0.3, front.y).pow(1.6))
            .mul(line(front.x, 0, 5.5, 2.5));
        // The side of the car mirrors these two while its front is turned to the camera. Without them black paint has nothing to show
        const end = positionWorld.add(R.mul(float(9).mul(R.x.sign()).sub(positionWorld.x).div(R.x.abs().max(0.02).mul(R.x.sign())))).toVar(),
          panel = smoothstep(0.3, 0.44, end.y).mul(smoothstep(1.05, 0.4, end.y).pow(1.5)).mul(line(end.z, 0, 5, 3)).mul(step01(R.x.abs())); // prettier-ignore
        return vec3(1, 0.86, 0.66).mul(tubes.mul(step01(R.y)).mul(26))
          .add(vec3(1, 0.8, 0.56).mul(broad).mul(step01(R.z)).mul(11))
          .add(vec3(1, 0.84, 0.66).mul(panel).mul(2.6))
          .add(vec3(...LIME).mul(neon(wall(-6))).mul(step01(R.z.negate())).mul(26))
          .add(vec3(...PINK).mul(line(front.y, 0.02, 0.05, 0.07)).mul(line(front.x, 0, 5, 0.5)).mul(step01(R.z)).mul(22))
          .add(vec3(1, 0.6, 0.25).mul(haze)); // prettier-ignore
      }),
    };
  const step01 = (v) => smoothstep(0.02, 0.12, v);
  // the same lamps for what is not lacquer: a small room of light, blurred by three.js
  {
    const box = new THREE.Scene(),
      lamp = (w, h, d, x, y, z, c, k) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); // prettier-ignore
        m.position.set(x, y, z);
        box.add(m);
      };
    box.background = new THREE.Color(0.012, 0.013, 0.018);
    for (const z of [-2.4, 0.1, 2.6]) lamp(8, 0.1, 0.3, 0, 4.2, z, [1, 0.84, 0.62], 16);
    lamp(10, 0.25, 0.1, 0, 1.75, -6, LIME, 7);
    lamp(10, 0.25, 0.1, 0, 1.75, 6, PINK, 7);
    lamp(24, 0.1, 24, 0, -1, 0, [0.02, 0.02, 0.025], 1);
    scene.environment = new THREE.PMREMGenerator(renderer).fromScene(box, 0.02).texture;
  }
  const key = new THREE.SpotLight(0xfff0e0, 50, 14, 0.9, 0.8, 1.6);
  key.position.set(1.5, 5.4, 4.4);
  const rim = new THREE.SpotLight(0x8dff4f, 40, 14, 0.8, 0.9, 1.6);
  rim.position.set(-3, 3, -5.5);
  const blush = new THREE.SpotLight(0xff4fd8, 26, 14, 0.8, 0.9, 1.6);
  blush.position.set(5, 2.4, -3.4);
  for (const l of [key, rim, blush]) scene.add(l, l.target);

  // The wet floor: asphalt that mirrors everywhere, clearest where the water stands. Lamps do not light it, or it would turn grey
  const mirror = reflector({ resolutionScale: 0.6 });
  mirror.target.rotateX(-Math.PI / 2);
  scene.add(mirror.target);
  const ground = positionWorld.xz,
    grain = mx_noise_float(ground.mul(16))
      .mul(0.5)
      .add(mx_noise_float(ground.mul(43)).mul(0.5)),
    puddle = smoothstep(-0.25, 0.35, mx_noise_float(ground.mul(0.55).add(3.7))),
    shift = vec2(grain.mul(0.003), grain.mul(0.014)).mul(mix(1, 0.15, puddle));
  mirror.uvNode = mirror.uvNode.add(shift);
  const floorM = new THREE.MeshBasicNodeMaterial(),
    out = smoothstep(4, 11.5, ground.length()),
    pool = smoothstep(5.5, 0, ground.sub(vec2(0, 1.2)).length()),
    asphalt = vec3(0.03, 0.026, 0.022)
      .mul(pool)
      .add(vec3(0.005, 0.006, 0.008))
      .mul(grain.mul(0.9).add(1));
  floorM.colorNode = asphalt.add(mirror.rgb.mul(mix(0.34, 0.6, puddle)));
  const floor = new THREE.Mesh(new THREE.CircleGeometry(13, 64), floorM);
  floor.rotation.x = -Math.PI / 2;
  floorM.transparent = true;
  floorM.opacityNode = out.oneMinus(); // it loses itself in the night of the page
  scene.add(floor);
  // On the wall the name in neon, as it shines on the title of the game
  await document.fonts.load('700 200px Khand', 'पुणे').catch(() => {});
  const board = document.createElement('canvas');
  board.width = 2048;
  board.height = 420;
  const g = board.getContext('2d');
  g.font = '700 300px Khand, sans-serif';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.strokeStyle = '#fff';
  g.lineWidth = 20;
  g.strokeText('पुणे अंडरग्राउंड', 1024, 300);
  g.globalCompositeOperation = 'destination-out'; // only the outline stays, also where two shapes of a letter overlap
  g.fillText('पुणे अंडरग्राउंड', 1024, 300);
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.6, (7.6 * 420) / 2048),
    new THREE.MeshBasicMaterial({ map: Object.assign(new THREE.CanvasTexture(board), { anisotropy: 8 }), color: new THREE.Color(...PINK).multiplyScalar(4.2), transparent: true, depthWrite: false }), // prettier-ignore
  );
  sign.position.set(0, 2.5, -5);
  scene.add(sign);
  // upright tubes on both sides, for the long streaks they draw on the wet floor
  for (const [x, z, high, c, k] of [
    [-5.6, -4.6, 1.3, LIME, 3.2], // below the heading
    [-5.1, -4.8, 1.3, LIME, 3.2],
    [4.55, -4.8, 2.7, [1, 0.5, 0.1], 3.6],
    [5.05, -4.6, 2.7, [1, 0.5, 0.1], 3.6],
  ]) {
    const tube = new THREE.Mesh(new THREE.CapsuleGeometry(0.035, high, 4, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k) })); // prettier-ignore
    tube.position.set(x, 0.3 + high / 2, z);
    scene.add(tube);
  }

  const U = { brake: uniform(1.3) },
    table = new THREE.Group(),
    ready = new Map();
  scene.add(table);
  let car = null,
    wish = CARS[0].id;
  const get = (id) => {
    if (!ready.has(id))
      ready.set(id, loadCar(id).then((d) => buildCar(d, U, around, { main: COLOURS[carById(id).colours[0]][1] }))); // prettier-ignore
    return ready.get(id);
  };
  const choose = async (id) => {
    wish = id;
    stage.classList.add('busy');
    const c = await get(id);
    if (wish !== id) return;
    if (car) table.remove(car.root);
    car = c;
    table.add(c.root);
    for (const h of Object.values(c.hubs)) if (h.front) h.steer.rotation.y = 0.32;
    stage.classList.remove('busy');
  };
  await choose(wish);

  // --- turning it
  const FRONT = -0.78; // three quarters from the front
  let yaw = FRONT,
    aim = null, // where it turns by itself, so that the lamps can be seen
    speed = 0.1,
    held = null;
  const REST = calm.matches ? 0 : 0.1;
  canvas.addEventListener('pointerdown', (e) => {
    aim = null;
    held = { x: e.clientX, id: e.pointerId };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (held?.id !== e.pointerId) return;
    const d = ((e.clientX - held.x) / canvas.clientWidth) * 5;
    held.x = e.clientX;
    yaw += d;
    speed = d * 60;
    wake();
  });
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => (held = null));
  for (const b of cars)
    b.addEventListener('click', () => {
      press(cars, b);
      press(paints, paints[Number(b.dataset.colour)]);
      choose(b.dataset.car).then(() => {
        car.setPaint(COLOURS[Number(b.dataset.colour)][1]);
        wake();
      });
    });
  for (const b of paints)
    b.addEventListener('click', () => {
      press(paints, b);
      cars.find((c) => c.dataset.car === wish).dataset.colour = b.dataset.paint;
      car.setPaint(COLOURS[Number(b.dataset.paint)][1]);
      wake();
    });
  // twice, as a Maval does it
  let lit = 1;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  dip.addEventListener('click', async () => {
    dip.disabled = true;
    if (Math.cos(yaw - FRONT) < 0.6) {
      aim = FRONT + Math.round((yaw - FRONT) / (2 * Math.PI)) * 2 * Math.PI;
      wake();
      await wait(650);
    }
    for (let i = 0; i < 2; i++) {
      lit = 6;
      wake();
      await wait(130);
      lit = 0.6;
      wake();
      await wait(110);
    }
    lit = 1;
    wake();
    dip.disabled = false;
  });

  const pipe = new THREE.RenderPipeline(renderer),
    view = pass(scene, camera);
  pipe.outputNode = vec4(view.rgb.add(bloom(view, 0.5, 0.55, 1).rgb), 1);
  const fit = () => {
    const w = stage.clientWidth,
      h = stage.clientHeight,
      wide = w / h;
    renderer.setPixelRatio(Math.min(devicePixelRatio, Math.sqrt(2.6e6 / (w * h))));
    renderer.setSize(w, h, false);
    camera.aspect = wide;
    // the car always fits, and on an upright phone there is more floor to mirror it
    const half = Math.tan((camera.fov * Math.PI) / 360),
      away = Math.max(8.4, 2.75 / (half * wide));
    camera.position.set(0, 1.25 + away * 0.055, away);
    camera.lookAt(0, wide < 1 ? 1 : 0.95, 0);
    // beside the heading, on a wide screen
    if (wide > 1.3) camera.setViewOffset(w, h, -w * 0.09, 0, w, h);
    else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    wake();
  };
  let seen = false,
    going = false,
    last = 0;
  const frame = (t) => {
    const dt = Math.min(0.05, (t - last) / 1000);
    last = t;
    if (aim !== null) {
      yaw += (aim - yaw) * Math.min(1, dt * 7);
      speed = REST;
      if (Math.abs(aim - yaw) < 0.02) aim = null;
    } else if (!held) {
      speed += (REST - speed) * Math.min(1, dt * 1.6);
      yaw += speed * dt;
    }
    table.rotation.y = yaw;
    car?.lamps.head(lit);
    pipe.render();
    going = seen && (Math.abs(speed) > 0.004 || !!held || aim !== null);
    if (!going) renderer.setAnimationLoop(null);
  };
  function wake() {
    if (going || !seen) return;
    going = true;
    last = performance.now();
    renderer.setAnimationLoop(frame);
  }
  new ResizeObserver(fit).observe(stage);
  fit();
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen) wake();
  }).observe(stage);
  stage.classList.add('live');
}
