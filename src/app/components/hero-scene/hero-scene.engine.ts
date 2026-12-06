/**
 * The home hero's 3D world: Jama Go's MOI path played out on one building, at night, in a city.
 *
 *   Stage 0 — DSA design:    the floor plan draws itself on a blueprint slab, pen-light and all.
 *   Stage 1 — Installation:  the walls rise; seven cameras mount and switch on, each throwing its coverage.
 *   Stage 2 — DIA inspection: a scan beam sweeps the building and ticks every camera it passes.
 *   Stage 3 — MOI approval:  the building lights up mint and approval rings pulse out.
 *
 * Around it: a night sky with the city's glow on the horizon, a skyline of lit towers with red aviation lights,
 * a glowing grid floor and two roads with traffic. The camera starts above the plan and comes down toward street
 * level as the story goes on, so the city rises into view.
 *
 * The canvas fills the whole hero; setFrame() says which part of it the building should sit in (the page's
 * layout decides), so the text keeps its side. The plan is the same one the DSA drawing uses (480×250 drawing
 * units → metres via S). Loaded lazily by HeroSceneComponent: never in the first bundle, never prerendered.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  EdgesGeometry,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  RepeatWrapping,
  RingGeometry,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  SpotLight,
  SRGBColorSpace,
  TorusGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface HeroSceneOptions {
  /** Reduced motion: no animation; each step is drawn once, already finished. */
  still: boolean;
  /** Phone layout: lighter effects. */
  compact: boolean;
  /** Called after the first frame is on screen. */
  onReady: () => void;
}

export interface HeroSceneHandle {
  setStage(stage: number): void;
  /** Where the building goes: the centre (x, y) and size (w, h) of that area, each a fraction of the canvas. */
  setFrame(x: number, y: number, w: number, h: number): void;
  /** Pointer position over the page, -1…1 on each axis. */
  setPointer(x: number, y: number): void;
  /** Off-screen or hidden tab: stop rendering. */
  setActive(active: boolean): void;
  resize(): void;
  dispose(): void;
}

// ----- The plan, in DSA drawing units -----
const S = 0.05;
const toX = (x: number) => (x - 230) * S;
const toZ = (y: number) => (y - 122.5) * S;
type Seg = [number, number, number, number];
const OUTER: Seg[] = [[150, 215, 60, 215], [60, 215, 60, 30], [60, 30, 400, 30], [400, 30, 400, 215], [400, 215, 180, 215]];
const INNER: Seg[] = [
  [200, 30, 200, 130], [60, 130, 100, 130], [124, 130, 230, 130], [254, 130, 300, 130],
  [300, 30, 300, 150], [300, 175, 300, 215], [300, 110, 330, 110], [354, 110, 400, 110],
];
const DIMS: Seg[] = [[60, 12, 400, 12], [60, 24, 60, 6], [400, 24, 400, 6], [42, 30, 42, 215], [54, 30, 36, 30], [54, 215, 36, 215]];
/** Cameras: position, the way each faces (degrees, clockwise from east on the plan), and its tag. */
const CAMS = [
  { id: 'C01', x: 67, y: 37, rot: 40 },
  { id: 'C02', x: 293, y: 37, rot: 140 },
  { id: 'C03', x: 67, y: 208, rot: -40 },
  { id: 'C04', x: 293, y: 208, rot: -140 },
  { id: 'C05', x: 393, y: 37, rot: 140 },
  { id: 'C06', x: 393, y: 208, rot: -140 },
  { id: 'C07', x: 165, y: 238, rot: -90, pole: true },
];

const WALL_H = 1.5;
const MINT = new Color('#f6a54a');
const RED = new Color('#ff3b4a');
const HORIZON = new Color('#0b2340');

/** Building footprint to keep in frame, in metres (with room for the tags and coverage). */
const SPAN_W = 21;
const SPAN_H = 12.5;

/**
 * Camera per stage: distance (a multiple of the distance that fits the building in its frame), angle down from
 * straight overhead, and angle around. Overhead for the drawing, then lower and lower until the city shows.
 */
const VIEWS = [
  { k: 1.0, polar: 0.5, az: 0.12 },
  { k: 1.0, polar: 0.98, az: 0.7 },
  { k: 0.92, polar: 1.1, az: -0.55 },
  { k: 1.12, polar: 1.2, az: 0.3 },
];

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const easeOut = (v: number) => 1 - Math.pow(1 - v, 3);
const damp = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

/** Seeded random numbers, so the city is the same on every visit. */
function seeded(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function createHeroScene(canvas: HTMLCanvasElement, labels: HTMLElement, options: HeroSceneOptions): HeroSceneHandle {
  const { compact, still } = options;
  const rand = seeded(20261205);

  // ----- Renderer, camera, effects -----
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  let pixelRatio = Math.min(window.devicePixelRatio || 1, compact ? 1.5 : 1.6);
  renderer.setPixelRatio(pixelRatio);
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFSoftShadowMap;
  renderer.setClearColor(HORIZON, 1);

  const scene = new Scene();
  scene.fog = new FogExp2(HORIZON.getHex(), compact ? 0.0125 : 0.0105);
  const pmrem = new PMREMGenerator(renderer);
  const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  scene.environmentIntensity = 0.3;

  const fov = compact ? 36 : 30;
  const camera = new PerspectiveCamera(fov, 1, 0.5, 900);
  const target = new Vector3(0, 0.8, 0);

  const composer = new EffectComposer(renderer);
  composer.setPixelRatio(pixelRatio);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new Vector2(256, 256), compact ? 0.55 : 0.72, 0.55, 0.82);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  // ----- Sky: near-black overhead, the city's teal glow along the horizon, a breath of red behind the towers -----
  const sky = new Mesh(
    new SphereGeometry(600, 48, 24),
    new ShaderMaterial({
      uniforms: {
        uTop: { value: new Color('#020509') },
        uMid: { value: new Color('#06121b') },
        uHorizon: { value: HORIZON.clone() },
        uGlow: { value: new Color('#1d4a7a') },
        uRed: { value: new Color('#5a0f18') },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uTop, uMid, uHorizon, uGlow, uRed;
        varying vec3 vDir;
        void main() {
          float h = vDir.y;
          vec3 c = mix(uHorizon, uMid, smoothstep(0.0, 0.16, h));
          c = mix(c, uTop, smoothstep(0.16, 0.62, h));
          float band = exp(-max(h, 0.0) * 16.0);
          c += uGlow * band * (0.45 + 0.55 * max(-vDir.z, 0.0));
          c += uRed * exp(-max(h, 0.0) * 30.0) * max(-vDir.x * 0.6 - vDir.z * 0.5, 0.0);
          if (h < 0.0) c = uHorizon;
          gl_FragColor = vec4(c, 1.0);
        }`,
      side: BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.renderOrder = -10;
  scene.add(sky);

  // ----- Light: cold moonlight with soft shadows, a dim sky, a teal rim from behind, the cameras' own light -----
  scene.add(new HemisphereLight('#7fb8b0', '#03080c', 0.5));
  const moon = new DirectionalLight('#cfe6ff', 1.45);
  moon.position.set(-9, 16, 7);
  moon.castShadow = true;
  moon.shadow.mapSize.set(compact ? 1024 : 2048, compact ? 1024 : 2048);
  Object.assign(moon.shadow.camera, { left: -14, right: 14, top: 10, bottom: -10, near: 1, far: 50 });
  moon.shadow.bias = -0.0004;
  moon.shadow.radius = 4;
  scene.add(moon);
  const rim = new DirectionalLight('#5fd6c0', 0.9);
  rim.position.set(4, 6, -18);
  scene.add(rim);

  // ----- Ground: dark asphalt, a glowing grid fading into the distance, a soft pad of light under the site -----
  const ground = new Mesh(new PlaneGeometry(1200, 1200), new MeshStandardMaterial({ color: '#050b10', roughness: 0.82, metalness: 0.25 }));
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const gridMat = new ShaderMaterial({
    uniforms: { uColor: { value: MINT.clone() }, uOpacity: { value: 0.55 } },
    vertexShader: /* glsl */ `
      varying vec3 vWorld;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vWorld;
      float lines(vec2 p, float step) {
        vec2 q = p / step;
        vec2 g = abs(fract(q - 0.5) - 0.5) / fwidth(q);
        return 1.0 - min(min(g.x, g.y), 1.0);
      }
      void main() {
        float d = length(vWorld.xz);
        float a = max(lines(vWorld.xz, 2.0) * 0.28, lines(vWorld.xz, 10.0)) * exp(-d * 0.02);
        gl_FragColor = vec4(uColor, a * uOpacity);
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const grid = new Mesh(new PlaneGeometry(400, 400).rotateX(-Math.PI / 2), gridMat);
  grid.position.y = 0.01;
  scene.add(grid);

  const padMat = new ShaderMaterial({
    uniforms: { uColor: { value: MINT.clone() }, uOpacity: { value: 0.22 } },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vPos;
      void main() {
        float d = clamp(length(vPos) / 18.0, 0.0, 1.0);
        gl_FragColor = vec4(uColor, pow(1.0 - d, 2.2) * uOpacity);
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const pad = new Mesh(new CircleGeometry(18, 64).rotateX(-Math.PI / 2), padMat);
  pad.position.y = 0.015;
  scene.add(pad);

  // ----- The city: roads with traffic, then a skyline of lit towers -----
  const roads = buildRoads();
  const city = buildSkyline();

  // ----- The blueprint slab the building stands on -----
  const blueprint = gridTexture();
  const slab = new Mesh(
    new BoxGeometry(18.2, 0.12, 10.2),
    new MeshStandardMaterial({ color: '#ffffff', map: blueprint, roughness: 0.78, metalness: 0.05 }),
  );
  slab.position.set(toX(230), 0.06, toZ(122.5));
  slab.receiveShadow = true;
  slab.castShadow = true;
  scene.add(slab);
  const slabTop = 0.125;

  // ----- Stage 0: the plan, drawn as glowing strips -----
  const planMat = new MeshBasicMaterial({ color: MINT.clone().multiplyScalar(1.7) });
  const dimMat = new MeshBasicMaterial({ color: MINT.clone().multiplyScalar(1.1), transparent: true, opacity: 0.8 });
  const strips: Mesh[] = [];
  for (const [i, seg] of [...OUTER, ...INNER, ...DIMS].entries()) {
    const isDim = i >= OUTER.length + INNER.length;
    strips.push(strip(seg, isDim ? 0.045 : i < OUTER.length ? 0.12 : 0.085, isDim ? dimMat : planMat));
  }
  const pen = new Mesh(new SphereGeometry(0.11, 16, 12), new MeshBasicMaterial({ color: MINT.clone().multiplyScalar(5) }));
  const penLight = new PointLight(MINT, 0, 4, 1.6);
  pen.add(penLight);
  scene.add(pen);

  // ----- Stage 1: walls (a white architectural model, cut away so the rooms show) -----
  const wallMat = new MeshStandardMaterial({ color: '#e9f2ef', roughness: 0.52, metalness: 0.02, emissive: MINT, emissiveIntensity: 0 });
  const edgeMat = new LineBasicMaterial({ color: new Color('#d8efe8') });
  const walls: Mesh[] = [...OUTER, ...INNER].map((seg, i) => {
    const [x1, y1, x2, y2] = seg;
    const dx = toX(x2) - toX(x1);
    const dz = toZ(y2) - toZ(y1);
    const len = Math.hypot(dx, dz);
    const thick = i < OUTER.length ? 0.24 : 0.15;
    const geo = new BoxGeometry(len + thick, WALL_H, thick).translate(0, WALL_H / 2, 0);
    const wall = new Mesh(geo, wallMat);
    wall.position.set((toX(x1) + toX(x2)) / 2, slabTop, (toZ(y1) + toZ(y2)) / 2);
    wall.rotation.y = -Math.atan2(dz, dx);
    wall.castShadow = true;
    wall.receiveShadow = true;
    wall.add(new LineSegments(new EdgesGeometry(geo), edgeMat));
    wall.visible = false;
    scene.add(wall);
    return wall;
  });

  // ----- Cameras, their coverage cones, floor coverage and light -----
  const bodyMat = new MeshStandardMaterial({ color: '#f5f8f7', roughness: 0.32, metalness: 0.1 });
  const darkMat = new MeshStandardMaterial({ color: '#16232a', roughness: 0.4, metalness: 0.6 });
  const lensMat = new MeshStandardMaterial({ color: '#030608', roughness: 0.06, metalness: 0.9 });
  const ledMat = new MeshBasicMaterial({ color: RED.clone().multiplyScalar(3.2) });
  const coneGeo = new ConeGeometry(2.3, 5.2, 40, 1, true).rotateZ(Math.PI / 2).translate(2.6, 0, 0);
  const camFov = (62 * Math.PI) / 180;
  const sectorGeo = new CircleGeometry(4.6, 40, -camFov / 2, camFov).rotateX(-Math.PI / 2);

  const cams = CAMS.map((spec, i) => {
    const x = toX(spec.x);
    const z = toZ(spec.y);
    const yaw = -(spec.rot * Math.PI) / 180;
    const mountY = slabTop + WALL_H - 0.08;

    const root = new Group();
    root.position.set(x, mountY, z);
    root.rotation.y = yaw;
    const pan = new Group(); // turns side to side, like a PTZ sweep
    const tilt = new Group(); // aims down at the floor
    tilt.rotation.z = -0.52;
    root.add(pan);
    pan.add(tilt);
    tilt.add(cameraModel(bodyMat, darkMat, lensMat, ledMat));
    if (spec.pole) {
      const pole = new Mesh(new CylinderGeometry(0.05, 0.06, mountY, 12), darkMat);
      pole.position.set(x, mountY / 2, z);
      pole.castShadow = true;
      scene.add(pole);
    }

    const coneMat = coverageMaterial(RED, 0.55);
    const cone = new Mesh(coneGeo, coneMat);
    cone.position.x = 0.3;
    cone.renderOrder = 2;
    tilt.add(cone);

    const floorMat = sectorMaterial(RED, 0.5);
    const floor = new Mesh(sectorGeo, floorMat);
    floor.position.set(x, slabTop + 0.012 + i * 0.0006, z);
    floor.rotation.y = yaw;
    floor.renderOrder = 1;
    scene.add(floor);

    // Phones: no spotlights at all (a light at zero intensity still costs every pixel).
    let light: SpotLight | null = null;
    if (!compact) {
      light = new SpotLight(RED, 0, 9, 0.62, 0.7, 1.4);
      light.position.set(0.3, 0, 0);
      const aim = new Object3D();
      aim.position.set(4, 0, 0);
      tilt.add(light, aim);
      light.target = aim;
    }

    root.visible = false;
    floor.visible = false;
    scene.add(root);

    const chip = document.createElement('span');
    chip.className = 'h3-chip';
    chip.textContent = spec.id;
    labels.appendChild(chip);

    return { spec, x, z, root, pan, cone, coneMat, floor, floorMat, light, chip, val: 0, vel: 0, coverage: 0, ok: false };
  });

  // ----- Stage 2: the inspection scan beam -----
  const scanMat = scanMaterial(MINT);
  const scan = new Mesh(new PlaneGeometry(11.2, 2.6).rotateY(Math.PI / 2).translate(0, 1.3, toZ(122.5)), scanMat);
  scan.renderOrder = 3;
  scan.visible = false;
  scene.add(scan);
  const scanLine = new Mesh(new PlaneGeometry(0.08, 10.6).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: MINT.clone().multiplyScalar(4) }));
  scanLine.position.set(0, slabTop + 0.02, toZ(122.5));
  scanLine.visible = false;
  scene.add(scanLine);

  // ----- Stage 3: the approval rings -----
  const ringMat = new MeshBasicMaterial({ color: MINT.clone().multiplyScalar(2.2), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
  const rings = [0, 1].map(() => {
    const ring = new Mesh(new RingGeometry(0.97, 1, 128).rotateX(-Math.PI / 2), ringMat.clone());
    ring.position.set(toX(230), 0.03, toZ(122.5));
    ring.visible = false;
    scene.add(ring);
    return ring;
  });

  // ----- State -----
  let stage = 0;
  let stageStart = 0;
  let time = 0;
  let wallsUpAtStart = false;
  let camsUpAtStart = false;
  const wallVals = walls.map(() => 0);
  let scanVal = 0;
  let approve = 0;
  const view = { k: VIEWS[0].k, polar: VIEWS[0].polar, az: VIEWS[0].az };
  const frame = { x: 0.5, y: 0.5, w: 0.6, h: 0.6 };
  const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
  let width = 1;
  let height = 1;
  let raf = 0;
  let active = true;
  let last = performance.now();
  let readySent = false;
  let slowFrames = 0;
  let sampled = 0;
  const projected = new Vector3();

  function setStage(next: number) {
    stage = Math.max(0, Math.min(3, next | 0));
    stageStart = time;
    wallsUpAtStart = wallVals.every((v) => v > 0.98);
    camsUpAtStart = cams.every((c) => c.val > 0.95);
    if (stage < 2) cams.forEach((c) => (c.ok = false));
    if (still) {
      update(0);
      render();
    }
  }

  /** The distance at which the building fills its frame. */
  function fitDistance(): number {
    const t = Math.tan(((fov / 2) * Math.PI) / 180) * 2;
    const aspect = width / height;
    return Math.max(SPAN_W / (frame.w * t * aspect), SPAN_H / (frame.h * t));
  }

  /** Shifts the picture so the building's centre lands on the frame's centre. */
  function applyFrame() {
    camera.aspect = width / height;
    camera.setViewOffset(width, height, (0.5 - frame.x) * width, (0.5 - frame.y) * height, width, height);
    camera.updateProjectionMatrix();
  }

  /**
   * Advances the scene by dt seconds. With reduced motion there is no animation: every step is shown finished,
   * straight away (D is a step long enough for every easing to land).
   */
  function update(dt: number) {
    time += dt;
    const ts = still ? 99 : time - stageStart;
    const st = stage;
    const D = still ? 10 : dt;

    // Plan: drawn segment by segment, a pen-light riding the tip.
    const plan = st > 0 ? 1 : clamp01((ts - 0.3) / 3.1);
    const n = strips.length;
    let penAt: Vector3 | null = null;
    strips.forEach((s, k) => {
      const p = clamp01(plan * n - k);
      s.visible = p > 0.001;
      s.scale.x = Math.max(0.001, p);
      if (p > 0 && p < 1) penAt = headOf(s, p);
    });
    pen.visible = penAt !== null;
    penLight.intensity = penAt ? 6 : 0;
    if (penAt) pen.position.copy(penAt);

    // Walls: a quick wave up from the slab, or a smooth fall when the story starts again.
    walls.forEach((w, k) => {
      let to = st === 0 ? 0 : 1;
      if (st === 1 && !wallsUpAtStart) to = easeOut(clamp01((ts - k * 0.07) / 1.0));
      wallVals[k] = st === 1 && !wallsUpAtStart ? to : damp(wallVals[k], to, 5, D);
      w.visible = wallVals[k] > 0.002;
      w.scale.y = Math.max(0.002, wallVals[k]);
    });

    // Scan beam: left to right across the building, during the inspection only.
    const scanOn = !still && st === 2 && ts > 0.35 && ts < 4.3;
    scanVal = damp(scanVal, scanOn ? 1 : 0, 6, D);
    const sx = -10.4 + 20.8 * clamp01((ts - 0.45) / 3.5);
    scan.position.x = scanLine.position.x = st === 2 ? sx : 99;
    scan.visible = scanLine.visible = scanVal > 0.01;
    (scanMat.uniforms['uOpacity'].value as number) = scanVal;

    // Cameras: mount one by one with a little spring, then their coverage opens.
    cams.forEach((c, i) => {
      let on = st >= 2 ? 1 : 0;
      if (st === 1) on = camsUpAtStart || ts > 1.55 + i * 0.32 ? 1 : 0;
      if (still) {
        c.val = on;
        c.vel = 0;
      } else {
        c.vel += (on - c.val) * 150 * dt;
        c.vel *= Math.exp(-15 * dt);
        c.val += c.vel * dt;
      }
      const s = Math.max(0, c.val);
      c.root.visible = s > 0.01;
      c.root.scale.setScalar(Math.max(0.001, s) * 1.35);
      c.coverage = damp(c.coverage, on && c.val > 0.7 ? 1 : 0, 4, D);
      c.cone.visible = c.floor.visible = c.coverage > 0.01;
      c.cone.scale.set(Math.max(0.001, c.coverage), 1, 1);
      c.floor.scale.setScalar(Math.max(0.001, c.coverage));
      (c.coneMat.uniforms['uOpacity'].value as number) = 0.5 * c.coverage;
      (c.floorMat.uniforms['uOpacity'].value as number) = 0.55 * c.coverage;
      if (c.light) c.light.intensity = 26 * c.coverage;
      c.pan.rotation.y = still ? 0 : Math.sin(time * 0.55 + i * 1.7) * 0.16 * c.coverage;

      // Inspection: ticked as the beam passes it, and on approval.
      if ((st === 2 && ts > 0.45 && sx > c.x) || st === 3) c.ok = true;
      const tint = c.ok ? MINT : RED;
      const blend = still ? 1 : 1 - Math.exp(-4 * dt);
      (c.coneMat.uniforms['uColor'].value as Color).lerp(tint, blend);
      (c.floorMat.uniforms['uColor'].value as Color).lerp(tint, blend);
      c.light?.color.lerp(tint, blend);
    });

    // Approval: the model takes on a mint glow and rings pulse out from it.
    approve = damp(approve, st === 3 ? 1 : 0, 2.6, D);
    wallMat.emissiveIntensity = 0.32 * approve;
    edgeMat.color.setRGB(0.85, 0.94, 0.91).lerp(MINT.clone().multiplyScalar(2.6), approve);
    (padMat.uniforms['uOpacity'].value as number) = 0.2 + 0.25 * approve;
    rings.forEach((ring, k) => {
      const phase = (time * 0.42 + k * 0.5) % 1;
      ring.visible = approve > 0.02 && !still;
      ring.scale.setScalar(2 + phase * 22);
      (ring.material as MeshBasicMaterial).opacity = (1 - phase) * 0.75 * approve;
    });

    // The city: traffic moves, aviation lights blink.
    if (!still) {
      roads.update(time);
      city.update(time);
    }

    // Camera: glide to the stage's framing, drift slowly, lean toward the pointer.
    const v = VIEWS[st];
    view.k = damp(view.k, v.k, 1.4, D);
    view.polar = damp(view.polar, v.polar, 1.4, D);
    view.az = damp(view.az, v.az, 1.4, D);
    pointer.sx = damp(pointer.sx, pointer.x, 3, dt);
    pointer.sy = damp(pointer.sy, pointer.y, 3, dt);
    const r = fitDistance() * view.k;
    const az = view.az + (still ? 0 : Math.sin(time * 0.11) * 0.14) + pointer.sx * 0.2;
    const polar = Math.min(1.28, Math.max(0.3, view.polar + pointer.sy * 0.06));
    camera.position.set(
      target.x + r * Math.sin(polar) * Math.sin(az),
      target.y + r * Math.cos(polar),
      target.z + r * Math.sin(polar) * Math.cos(az),
    );
    camera.lookAt(target);
  }

  function placeLabels() {
    for (const c of cams) {
      let show = c.root.visible && c.val > 0.6;
      if (show) {
        projected.set(c.x, slabTop + WALL_H + 0.55, c.z).project(camera);
        show = Math.abs(projected.x) < 1 && Math.abs(projected.y) < 1;
      }
      c.chip.style.opacity = show ? '1' : '0';
      c.chip.classList.toggle('is-ok', c.ok);
      const text = c.ok ? `✓ ${c.spec.id}` : c.spec.id;
      if (c.chip.textContent !== text) c.chip.textContent = text;
      if (!show) continue;
      const px = (projected.x * 0.5 + 0.5) * width;
      const py = (-projected.y * 0.5 + 0.5) * height;
      c.chip.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) translate(-50%, -100%)`;
    }
  }

  function render() {
    composer.render();
    placeLabels();
    if (!readySent) {
      readySent = true;
      options.onReady();
    }
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const elapsed = Math.max(0, (now - last) / 1000);
    last = now;
    // Up to 0.1 s a frame, so a slow phone (10 fps) still keeps pace with the step bar below the hero.
    update(Math.min(0.1, elapsed));
    render();
    adaptQuality(elapsed);
  }

  /** A weak GPU that cannot hold ~45 fps gets fewer pixels, in steps, rather than a stutter. */
  function adaptQuality(elapsed: number) {
    if (++sampled < 40) return; // the first frames include compiling the shaders
    if (elapsed > 0.022) slowFrames++;
    if (sampled % 90 !== 0) return;
    if (slowFrames > 45 && pixelRatio > 0.75) {
      pixelRatio = Math.max(0.75, pixelRatio * 0.8);
      renderer.setPixelRatio(pixelRatio);
      composer.setPixelRatio(pixelRatio);
      resize();
    }
    slowFrames = 0;
  }

  function resize() {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    bloom.resolution.set(width / 2, height / 2);
    applyFrame();
    if (still || !active) {
      update(0);
      render();
    }
  }

  resize();
  if (still) {
    update(0);
    render();
  } else {
    raf = requestAnimationFrame(loop);
  }

  return {
    setStage,
    setFrame(x, y, w, h) {
      Object.assign(frame, { x, y, w: Math.max(0.15, w), h: Math.max(0.15, h) });
      applyFrame();
      if (still || !active) {
        update(0);
        render();
      }
    },
    setPointer(x, y) {
      pointer.x = x;
      pointer.y = y;
    },
    setActive(on) {
      if (still || on === active) return;
      active = on;
      if (on) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      } else {
        cancelAnimationFrame(raf);
      }
    },
    resize,
    dispose() {
      cancelAnimationFrame(raf);
      labels.replaceChildren();
      const materials = new Set<Material>();
      scene.traverse((o) => {
        const mesh = o as Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        const m = mesh.material as Material | Material[] | undefined;
        (Array.isArray(m) ? m : m ? [m] : []).forEach((x) => materials.add(x));
      });
      materials.forEach((m) => m.dispose());
      blueprint.dispose();
      city.dispose();
      envTexture.dispose();
      pmrem.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };

  // ----- Builders -----

  /** A flat strip on the slab from one plan point to another; grows from its start as scale.x goes 0 → 1. */
  function strip([x1, y1, x2, y2]: Seg, w: number, mat: Material): Mesh {
    const dx = toX(x2) - toX(x1);
    const dz = toZ(y2) - toZ(y1);
    const len = Math.hypot(dx, dz);
    const mesh = new Mesh(new PlaneGeometry(len + w, w).rotateX(-Math.PI / 2).translate((len + w) / 2 - w / 2, 0, 0), mat);
    mesh.position.set(toX(x1), slabTop + 0.006, toZ(y1));
    mesh.rotation.y = -Math.atan2(dz, dx);
    mesh.userData['len'] = len;
    mesh.visible = false;
    scene.add(mesh);
    return mesh;
  }

  function headOf(s: Mesh, p: number): Vector3 {
    const len = s.userData['len'] as number;
    return new Vector3(len * p, 0.05, 0).applyAxisAngle(new Vector3(0, 1, 0), s.rotation.y).add(s.position);
  }

  /** Two roads past the site — one in front, one behind — headlights coming one way, tail lights going the other. */
  function buildRoads() {
    const roadMat = new MeshStandardMaterial({ color: '#03070a', roughness: 0.6, metalness: 0.3 });
    const dashMat = new MeshBasicMaterial({ color: new Color('#3d6f6a') });
    const lanes: { z: number; dir: number; speed: number; mesh: InstancedMesh; offsets: number[] }[] = [];
    const carGeo = new BoxGeometry(0.9, 0.16, 0.22);
    const white = new MeshBasicMaterial({ color: new Color('#e8f6ff').multiplyScalar(3) });
    const red = new MeshBasicMaterial({ color: RED.clone().multiplyScalar(2.6) });
    const perLane = compact ? 7 : 12;
    const m = new Matrix4();
    for (const z of [14, -16]) {
      const road = new Mesh(new PlaneGeometry(260, 5).rotateX(-Math.PI / 2), roadMat);
      road.position.set(0, 0.02, z);
      road.receiveShadow = true;
      scene.add(road);
      const dashes = new InstancedMesh(new PlaneGeometry(2, 0.12).rotateX(-Math.PI / 2), dashMat, 60);
      for (let i = 0; i < 60; i++) dashes.setMatrixAt(i, m.makeTranslation(-120 + i * 4, 0.03, z));
      scene.add(dashes);
      for (const [dir, mat, laneZ] of [[1, white, z + 1.2], [-1, red, z - 1.2]] as const) {
        const mesh = new InstancedMesh(carGeo, mat, perLane);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.frustumCulled = false;
        scene.add(mesh);
        lanes.push({ z: laneZ, dir, speed: 7 + rand() * 4, mesh, offsets: Array.from({ length: perLane }, () => rand() * 240) });
      }
    }
    const place = (t: number) => {
      for (const lane of lanes) {
        lane.offsets.forEach((o, i) => {
          const x = ((((o + t * lane.speed) % 240) + 240) % 240) - 120;
          lane.mesh.setMatrixAt(i, m.makeTranslation(x * lane.dir, 0.12, lane.z));
        });
        lane.mesh.instanceMatrix.needsUpdate = true;
      }
    };
    place(0);
    return { update: place };
  }

  /**
   * The skyline: towers of every height around the site, thickest behind it, their windows lit from one shared
   * texture. The tallest carry blinking red aviation lights. Merged into one mesh: one draw call.
   */
  function buildSkyline() {
    const windows = windowTexture(rand);
    const parts: BufferGeometry[] = [];
    const beacons: Vector3[] = [];
    const count = compact ? 55 : 95;
    for (let i = 0; i < count; i++) {
      // Mostly behind the site, where the camera looks; some all round.
      const behind = i < count * 0.72;
      const angle = behind ? Math.PI + (rand() - 0.5) * 2.4 : rand() * Math.PI * 2;
      const dist = 42 + rand() * (behind ? 120 : 90);
      const x = Math.sin(angle) * dist;
      const z = Math.cos(angle) * dist;
      const tall = rand() < 0.16;
      const h = tall ? 45 + rand() * 50 : 8 + rand() * 30;
      const w = 4 + rand() * 7;
      const d = 4 + rand() * 7;
      const turn = rand() * Math.PI;
      if (Math.abs(z - 14) < 7 || Math.abs(z + 16) < 7) continue; // keep the roads clear
      let geo: BufferGeometry;
      if (tall && rand() < 0.45) {
        const body = new CylinderGeometry(w * 0.45, w * 0.55, h, 16, 1);
        scaleUv(body, (w * 2.8) / 6, h / 10);
        const spire = new ConeGeometry(w * 0.45, h * 0.18, 16).translate(0, h / 2 + h * 0.09, 0);
        scaleUv(spire, 0, 0);
        geo = mergeGeometries([body.toNonIndexed(), spire.toNonIndexed()])!;
        body.dispose();
        spire.dispose();
        beacons.push(new Vector3(x, h * 1.18, z));
      } else {
        const box = new BoxGeometry(w, h, d);
        boxUv(box, w, h, d);
        geo = box.toNonIndexed();
        box.dispose();
        if (tall) beacons.push(new Vector3(x, h + 0.4, z));
      }
      geo.rotateY(turn);
      geo.translate(x, h / 2, z);
      parts.push(geo);
    }
    const towers = new Mesh(
      mergeGeometries(parts)!,
      new MeshStandardMaterial({ color: '#0b1620', roughness: 0.55, metalness: 0.45, emissive: '#ffffff', emissiveMap: windows, emissiveIntensity: 1.05 }),
    );
    scene.add(towers);
    parts.forEach((g) => g.dispose());

    const beaconMat = new MeshBasicMaterial({ color: RED.clone().multiplyScalar(4) });
    const beaconMesh = new InstancedMesh(new SphereGeometry(0.45, 10, 8), beaconMat, Math.max(1, beacons.length));
    const m = new Matrix4();
    beacons.forEach((p, i) => beaconMesh.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    beaconMesh.count = beacons.length;
    scene.add(beaconMesh);
    const lit = RED.clone().multiplyScalar(4);
    return {
      update(t: number) {
        beaconMat.color.copy(lit).multiplyScalar(t % 1.6 < 0.5 ? 1 : 0.12);
      },
      dispose() {
        windows.dispose();
      },
    };
  }
}

/** Box faces: windows sized in metres on the sides, plain facade on top and bottom. */
function boxUv(geo: BufferGeometry, w: number, h: number, d: number) {
  const uv = geo.getAttribute('uv');
  // BoxGeometry faces, 4 vertices each: +x, -x, +y, -y, +z, -z.
  const across = [d, d, 0, 0, w, w];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      if (f === 2 || f === 3) uv.setXY(i, 0.01, 0.01);
      else uv.setXY(i, uv.getX(i) * (across[f] / 6), uv.getY(i) * (h / 10));
    }
  }
  uv.needsUpdate = true;
}

/** Scales a geometry's texture coordinates; 0 points every vertex at the plain facade. */
function scaleUv(geo: BufferGeometry, su: number, sv: number) {
  const uv = geo.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) {
    if (su === 0) uv.setXY(i, 0.01, 0.01);
    else uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
}

/** Office windows: a grid of panes, about a third lit — cool white, some mint, the odd red. */
function windowTexture(rand: () => number): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000000';
  g.fillRect(0, 0, c.width, c.height);
  const cols = 8;
  const rows = 32;
  const cw = c.width / cols;
  const ch = c.height / rows;
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (rand() > 0.36) continue;
      const tone = rand();
      g.fillStyle = tone < 0.68 ? '#bcd9f0' : tone < 0.93 ? '#8fd9c2' : '#ff5a64';
      g.globalAlpha = 0.45 + rand() * 0.55;
      g.fillRect(x * cw + cw * 0.18, y * ch + ch * 0.22, cw * 0.64, ch * 0.56);
    }
  }
  g.globalAlpha = 1;
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

/** A bullet camera: white housing, sun shield, dark glass lens, red IR ring. Points along +x. */
function cameraModel(body: Material, dark: Material, lens: Material, led: Material): Group {
  const g = new Group();
  const housing = new Mesh(new CylinderGeometry(0.1, 0.1, 0.44, 24).rotateZ(Math.PI / 2), body);
  housing.position.x = 0.14;
  const shield = new Mesh(new BoxGeometry(0.52, 0.025, 0.24), body);
  shield.position.set(0.17, 0.115, 0);
  const glass = new Mesh(new CylinderGeometry(0.082, 0.082, 0.03, 24).rotateZ(Math.PI / 2), lens);
  glass.position.x = 0.37;
  const ring = new Mesh(new TorusGeometry(0.083, 0.011, 8, 32).rotateY(Math.PI / 2), led);
  ring.position.x = 0.385;
  const arm = new Mesh(new CylinderGeometry(0.03, 0.03, 0.16, 10), dark);
  arm.position.set(-0.02, -0.06, 0);
  const plate = new Mesh(new CylinderGeometry(0.07, 0.07, 0.03, 16), dark);
  plate.position.set(-0.02, -0.14, 0);
  for (const m of [housing, shield, glass, arm, plate]) m.castShadow = true;
  g.add(housing, shield, glass, ring, arm, plate);
  return g;
}

/** Coverage cone: bright at the lens, fading along its length, edges brighter than the middle. */
function coverageMaterial(color: Color, opacity: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uColor: { value: color.clone() }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying float vAlong;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vAlong = uv.y;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying float vAlong;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float edge = 1.0 - abs(dot(normalize(vNormal), normalize(vView)));
        float a = pow(vAlong, 1.6) * (0.25 + 0.75 * edge) * uOpacity;
        gl_FragColor = vec4(uColor * 1.6, a);
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

/** The floor a camera covers: a fan that is brightest under the camera and fades with distance. */
function sectorMaterial(color: Color, opacity: number): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uColor: { value: color.clone() }, uOpacity: { value: opacity } },
    vertexShader: /* glsl */ `
      varying vec2 vPos;
      void main() {
        vPos = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vPos;
      void main() {
        float d = clamp(length(vPos) / 4.6, 0.0, 1.0);
        float a = pow(1.0 - d, 1.4) * uOpacity;
        float rim = smoothstep(0.93, 0.99, d) * (1.0 - smoothstep(0.99, 1.0, d)) * uOpacity;
        gl_FragColor = vec4(uColor, a * 0.8 + rim * 0.6);
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
}

/** The inspection beam: a sheet of light, strongest at the floor and fading upward. */
function scanMaterial(color: Color): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { uColor: { value: color.clone() }, uOpacity: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      void main() {
        float a = pow(1.0 - vUv.y, 1.5) * 0.85 * uOpacity;
        float lines = 0.75 + 0.25 * step(0.5, fract(vUv.y * 26.0));
        gl_FragColor = vec4(uColor * 1.8, a * lines);
      }`,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
}

/** Blueprint paper for the slab: deep teal with a fine and a coarse grid. */
function gridTexture(): CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 576;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0f2c35';
  g.fillRect(0, 0, c.width, c.height);
  for (const [step, alpha] of [[16, 0.1], [80, 0.22]] as const) {
    g.strokeStyle = `rgba(91, 176, 240, ${alpha})`;
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= c.width; x += step) {
      g.moveTo(x + 0.5, 0);
      g.lineTo(x + 0.5, c.height);
    }
    for (let y = 0; y <= c.height; y += step) {
      g.moveTo(0, y + 0.5);
      g.lineTo(c.width, y + 0.5);
    }
    g.stroke();
  }
  const texture = new CanvasTexture(c);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}
