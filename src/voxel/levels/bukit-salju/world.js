import * as THREE from "three";
import { VoxelModel, rng, pick, windMaterial, makeCollider, solidMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { buildGround, CREV, POND, BRIDGE } from "./ground.js";
import { buildPines, buildDecor, PINES } from "./flora.js";
import { buildCottage, buildSwitch, CHIMNEY } from "./cottage.js";
import { buildMill, HUB } from "./mill.js";
import { buildCampfire, buildBenches, buildSnowman, buildSled, buildBridge, buildLever, buildBall, buildBurrow, buildFence, buildCable } from "./props.js";
import { makeRobin } from "./critters.js";
import { pool } from "./particles.js";
import { trimMesh, facing, mergeInto, shadowProxy, front, seen } from "./trim.js";

export const P = {
  COTTAGE: [58, 36], SWITCH: [88, 60], FIRE: [50, 108], POND: [POND.x, POND.z], MILL: [196, 42], LEVER: [176, 50],
  BALL: [104, BRIDGE.z], SNOWMAN: [136, 144], SLED: [100, 146], BURROW: [222, 132], TOCK: [28, 64], RAIL: [44, 64],
  CREV: [CREV.mid, BRIDGE.z],
};
export const HUB_W = [P.MILL[0] + HUB[0], HUB[1], P.MILL[1] + HUB[2]];
export const CHIMNEY_W = [P.COTTAGE[0] + CHIMNEY[0], CHIMNEY[1], P.COTTAGE[1] + CHIMNEY[2]];
const BEAM = [P.MILL[0] - 9, 44, P.MILL[1] - 3];
const CABLE_A = [P.MILL[0] - 8, 30, P.MILL[1] + 5], CABLE_B = [P.SWITCH[0] - 0.5, 26.5, P.SWITCH[1] - 0.5];

const EMBER_SPARK = [0xffd27a, 0xffa040, 0xff6a28];
const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });
let VIEW = null, CAST = null;
const solid = (model, mat) => {
  const m = model.mesh(mat);
  m.castShadow = false;
  return m;
};
const view = (model, mat, k = 0, keep = seen) => {
  const m = solid(model, mat);
  VIEW.push([m, keep]);
  if (k) CAST.push({ model, k, obj: m });
  return m;
};
const flat = (model, mat, trim = true) => {
  const m = new THREE.Mesh(model.geometry(0), mat);
  m.castShadow = false;
  m.receiveShadow = false;
  if (trim) VIEW.push([m, seen]);
  return m;
};

function sheen() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Vector2(POND.x, POND.z) }, uR: { value: new THREE.Vector2(POND.rx, POND.rz) } },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uC, uR;
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 d = (vW.xz - uC) / uR;
        float e = dot(d, d);
        float mask = smoothstep(1.0, 0.7, e);
        float s = (vW.x * 0.8 + vW.z * 0.45) * 0.045 - uTime * 0.11;
        float band = pow(0.5 + 0.5 * sin(s * 6.2832), 22.0);
        float band2 = pow(0.5 + 0.5 * sin(s * 14.4 + 1.7), 40.0) * 0.6;
        vec2 cell = floor(vW.xz);
        float tw = step(0.986, hash(cell)) * pow(0.5 + 0.5 * sin(uTime * 2.6 + hash(cell + 7.0) * 40.0), 8.0);
        float a = mask * ((band + band2) * 0.3 + 0.035 + tw * 1.1);
        gl_FragColor = vec4(vec3(0.86, 0.95, 1.0) * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(POND.rx * 2 + 8, POND.rz * 2 + 8), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(POND.x, -0.94, POND.z);
  m.renderOrder = 2;
  return m;
}

function emberModel() {
  const m = new VoxelModel(0.8);
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        const d = Math.abs(x) + Math.abs(y) + Math.abs(z);
        if (d > 2) continue;
        m.set(x, y, z, d === 0 ? 0xfff0b0 : d === 1 ? (y > 0 ? 0xffd27a : 0xffa040) : 0xff6a28);
      }
  return m;
}

function cableMesh(pts) {
  const n = pts.length - 1, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 1), new THREE.MeshLambertMaterial({ color: 0x3a3036 }), n);
  const o = new THREE.Object3D();
  for (let i = 0; i < n; i++) {
    const a = new THREE.Vector3(...pts[i]), b = new THREE.Vector3(...pts[i + 1]);
    o.position.copy(a).add(b).multiplyScalar(0.5);
    o.scale.set(1, 1, a.distanceTo(b) + 0.2);
    o.lookAt(b);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  }
  mesh.castShadow = false;
  return mesh;
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(404);
  VIEW = [];
  CAST = [];

  const iceMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x557799, emissive: 0x06141f });
  const hubIceMat = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 90, specular: 0x88aacc, transparent: true, opacity: 0.84, emissive: 0x081c2c });
  const pondMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a1a28 });
  const windowMat = basic(), hotMat = basic(), emberMat = basic(), lampMat = basic();
  hotMat.color.setScalar(2.4);
  windowMat.color.setScalar(0.6);
  lampMat.color.setScalar(0.4);

  const g = buildGround(r);
  const unseen = g.hidden, open = (n, a, b, c) => seen(n, a) && !unseen(n, a, b, c);
  root.add(view(g.t, undefined, 0, open));
  CAST.push({ model: g.t, k: 1, obj: root, filter: (x, y) => x >= CREV.x0 / 2 - 2 && x < CREV.x0 / 2 && y >= -12 });
  root.add(view(g.ice, iceMat, 0, open));
  const pond = view(g.pond, pondMat);
  const sh = sheen(), sheenMat = sh.material;
  root.add(pond, sh);

  const BLOCK = [
    [P.COTTAGE[0], P.COTTAGE[1] + 2, 34], [P.FIRE[0], P.FIRE[1], 16], [P.MILL[0], P.MILL[1], 22], [P.SNOWMAN[0], P.SNOWMAN[1], 10],
    [P.SLED[0], P.SLED[1], 12], [P.BURROW[0], P.BURROW[1], 10], [P.SWITCH[0], P.SWITCH[1], 6], [P.LEVER[0], P.LEVER[1], 7],
    [P.POND[0], P.POND[1], 0], [P.FIRE[0] - 2, 94, 12], [68, 114, 9], [28, 98, 8],
  ];
  const blocked = (x, z) =>
    BLOCK.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br) ||
    (((x - POND.x) / (POND.rx + 5)) ** 2 + ((z - POND.z) / (POND.rz + 5)) ** 2 < 1) ||
    (x > CREV.x0 - 5 && x < CREV.x1 + 4) ||
    (z > BRIDGE.z0 - 7 && z < BRIDGE.z1 + 6 && x > 88 && x < 190) ||
    (z > 116 && z < 130 && x > 64 && x < 150) ||
    (z > 58 && z < 70 && x > 12 && x < 58) ||
    (z > 84 && z < 98 && x > 176 && x < 226) ||
    PINES.some(([px, pz, h]) => Math.hypot(x - px, z - pz) < h * 0.22);
  const decor = buildDecor(r, blocked);
  root.add(view(decor.m, undefined, 2), view(decor.sway, windMaterial(0.05, 0)));

  root.add(view(buildPines(r), windMaterial(0.0035, 0), 2));

  const cot = buildCottage(r), cg = new THREE.Group();
  cg.position.set(P.COTTAGE[0], 0, P.COTTAGE[1]);
  cg.add(view(cot.m, undefined, 2), flat(cot.glow, windowMat), view(cot.ice, iceMat));
  root.add(cg);
  const warmLight = new THREE.PointLight(0xffb060, 0, 70, 1.6);
  const homeAt = new THREE.Vector3(P.COTTAGE[0], 14, P.COTTAGE[1] + 20);
  warmLight.position.copy(homeAt);
  root.add(warmLight);

  const sw = buildSwitch(r), swg = new THREE.Group();
  swg.position.set(P.SWITCH[0], 0, P.SWITCH[1]);
  swg.add(view(sw.base, undefined, 1));
  const swLever = new THREE.Group();
  swLever.position.set(-0.5, 11.5, 2);
  const lv = solid(sw.lever);
  lv.position.set(-0.5, 0, -0.5);
  swLever.add(lv);
  const swLamp = flat(sw.lamp, lampMat, false);
  swLamp.position.set(1, 12, 2);
  swg.add(swLever, swLamp);
  root.add(swg);
  const wire = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1), new THREE.MeshLambertMaterial({ color: 0x3a3036 }));
  {
    const a = new THREE.Vector3(P.SWITCH[0] - 3, 12, P.SWITCH[1]), b = new THREE.Vector3(P.COTTAGE[0] + 20, 13, P.COTTAGE[1] + 10);
    wire.position.copy(a).add(b).multiplyScalar(0.5);
    wire.scale.z = a.distanceTo(b);
    wire.lookAt(b);
  }
  root.add(wire);

  const mill = buildMill(r), mg = new THREE.Group();
  mg.position.set(P.MILL[0], 0, P.MILL[1]);
  mg.add(view(mill.m, undefined, 2), view(mill.ice, iceMat));
  root.add(mg);
  const hub = new THREE.Group();
  hub.position.set(...HUB_W);
  hub.add(view(mill.hub, undefined, 1));
  const sails = new THREE.Group();
  sails.position.z = 3;
  const armGeo = mill.arm.geometry(), frostGeo = mill.frost.geometry(0.02), frostMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const turns = [0, 1, 2, 3].map((k) => new THREE.Matrix4().makeRotationZ((k * Math.PI) / 2));
  const arms = new THREE.Mesh(mergeInto(turns.map((q) => [armGeo, q])), solidMaterial());
  arms.castShadow = arms.receiveShadow = true;
  const frost = new THREE.Mesh(mergeInto(turns.map((q) => [frostGeo, q])), frostMat);
  frost.geometry = facing(frost.geometry, null, front);
  sails.add(arms, frost);
  armGeo.dispose();
  frostGeo.dispose();
  sails.rotation.z = Math.PI / 4;
  const sailIce = view(mill.sailIce, iceMat);
  sailIce.position.z = 3;
  const hubIce = view(mill.hubIce, hubIceMat);
  const clamp = new THREE.Group();
  clamp.position.set(0, 1, -1);
  clamp.add(solid(mill.brake));
  hub.add(sails, sailIce, hubIce, clamp);
  root.add(hub);
  const beam = new THREE.Group();
  beam.position.set(...BEAM);
  const beamM = new VoxelModel(1);
  beamM.box(-6, 0, 0, 7, 1, 1, (i) => (i === 0 ? C.red : C.woodDark));
  beam.add(solid(beamM));
  root.add(beam);

  const fire = buildCampfire(r), fg = new THREE.Group();
  fg.position.set(P.FIRE[0], 0, P.FIRE[1]);
  fg.add(view(fire.m, undefined, 1), flat(fire.glow, hotMat));
  root.add(fg);
  const fireLight = new THREE.PointLight(0xff8a3a, 360, 95, 1.7);
  fireLight.position.set(P.FIRE[0], 10, P.FIRE[1]);
  root.add(fireLight);
  root.add(view(buildBenches(r), undefined, 1));

  const snowman = view(buildSnowman(r), undefined, 1);
  snowman.position.set(P.SNOWMAN[0], 0, P.SNOWMAN[1]);
  snowman.rotation.y = -0.25;
  root.add(snowman);
  const sled = view(buildSled(r), undefined, 1);
  sled.position.set(P.SLED[0], 0, P.SLED[1]);
  sled.rotation.y = 0.35;
  root.add(sled);
  const burrow = view(buildBurrow(r), undefined, 1);
  burrow.position.set(P.BURROW[0], 0, P.BURROW[1]);
  root.add(burrow);
  root.add(view(buildFence(r), undefined, 1), view(buildBridge(r), undefined, 1));

  const lev = buildLever(r), lg = new THREE.Group();
  lg.position.set(P.LEVER[0], 0, P.LEVER[1]);
  lg.add(view(lev.base, undefined, 1));
  const arm = new THREE.Group();
  arm.position.set(0, 5, 0);
  const armM = solid(lev.arm);
  armM.castShadow = true;
  armM.position.set(0.5, 0, -0.5);
  arm.add(armM);
  lg.add(arm);
  root.add(lg);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 1), new THREE.MeshLambertMaterial({ color: 0x8a6a48 }));
  root.add(rope);

  const ballGroup = new THREE.Group(), ballMesh = solid(buildBall(r));
  ballMesh.castShadow = true;
  ballGroup.add(ballMesh);
  root.add(ballGroup);
  const TRAIL = 140, trail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), TRAIL);
  trail.count = 0;
  trail.receiveShadow = true;
  trail.frustumCulled = false;
  root.add(trail);

  const cable = buildCable(CABLE_A, CABLE_B, 7, 34);
  root.add(cableMesh(cable));
  const BULBS = 15, bulbs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 2, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), BULBS);
  const bulbColors = [0xffb050, 0xff6a3a, 0xffd27a, 0x8ad8ff, 0xff8ab0].map((h) => new THREE.Color(h));
  {
    const o = new THREE.Object3D();
    for (let i = 0; i < BULBS; i++) {
      const p = cable[Math.round(((i + 0.5) / BULBS) * (cable.length - 1))];
      o.position.set(p[0], p[1] - 1.4, p[2]);
      o.updateMatrix();
      bulbs.setMatrixAt(i, o.matrix);
      bulbs.setColorAt(i, bulbColors[i % 5]);
    }
  }
  bulbs.castShadow = false;
  root.add(bulbs);

  const ember = new THREE.Group();
  ember.add(flat(emberModel(), emberMat, false));
  ember.visible = false;
  root.add(ember);

  const robin = makeRobin();
  robin.group.position.set(P.SWITCH[0] - 0.5, 15, P.SWITCH[1] - 0.5);
  root.add(robin.group);
  const robinFrost = new VoxelModel(0.7);
  for (let x = -2; x <= 1; x++) for (let z = -3; z <= 1; z++) if ((x + z) & 1) robinFrost.set(x, 7, z, C.frost);
  robinFrost.set(-1, 9, 2, C.frost);
  robinFrost.set(0, 9, 2, C.frost);
  const frostCap = flat(robinFrost, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true }), false);
  robin.body.add(frostCap);

  root.updateMatrixWorld(true);
  for (const [m, keep] of VIEW) trimMesh(m, keep);
  root.add(shadowProxy(CAST.map(({ model, k, obj, filter }) => ({ model, k, filter, matrix: obj.matrixWorld }))));
  VIEW = CAST = null;

  const fx = {
    mist: pool(root, 90, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }), { grow: 1.6, drag: 0.95, spin: 0.6 }),
    smoke: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xe9eef6, transparent: true, opacity: 0.72, depthWrite: false }), { grow: 2.2, drag: 0.985, spin: 0.4, fadeIn: 0.1 }),
    flame: pool(root, 70, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -26, grow: -0.75, drag: 0.95, spin: 1.5, fadeIn: 0.05 }),
    spark: pool(root, 80, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -4, drag: 0.985, spin: 6, fadeIn: 0.05 }),
    chunk: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 110, drag: 0.98, spin: 5, fadeIn: 0.02 }),
  };
  fx.flame.mesh.material.color.setScalar(2.6);
  fx.spark.mesh.material.color.setScalar(3);

  const state = {
    ember: 0, emberPos: null, melt: 0, wiggle: 0, spin: 0, angle: 0, brake: 0, lever: 0,
    ball: { x: P.BALL[0], z: P.BALL[1], y: null, r: 3.4, roll: 0 }, filled: false, pushing: false,
    warm: 0, fly: 0, robinGone: false, switch: 0, lights: 0, sparkle: 0, actors: null, fizzle: 0,
  };

  const obstacles = [
    { box: [36, 22, 80, 50] }, { box: [28, 33, 35, 47] }, { x: P.MILL[0], z: P.MILL[1], r: 15 }, { x: P.SNOWMAN[0], z: P.SNOWMAN[1], r: 7 },
    { x: P.LEVER[0], z: P.LEVER[1], r: 3 }, { x: P.SWITCH[0], z: P.SWITCH[1], r: 2.5 }, { x: P.FIRE[0], z: P.FIRE[1], r: 5 },
    ...PINES.map(([x, z, h]) => ({ x: x + 1, z: z + 1, r: 2 + h * 0.12 })),
  ];
  const collide = makeCollider(obstacles);

  const objects = { fire: fg, gear: hub, snowball: ballGroup, brake: lg, switch: swg, snowman, sled, pond: null, burrow };
  const interact = [
    { tag: "fire", x: P.FIRE[0] + 4, y: P.FIRE[1] + 2, r: 20 },
    { tag: "gear", x: HUB_W[0] + 2, y: HUB_W[2] + 16, r: 20 },
    { tag: "snowball", get x() { return state.ball.x; }, get y() { return state.ball.z; }, r: 18 },
    { tag: "brake", x: P.LEVER[0] - 2, y: P.LEVER[1] + 12, r: 16 },
    { tag: "switch", x: P.SWITCH[0], y: P.SWITCH[1] + 8, r: 18 },
    { tag: "snowman", x: P.SNOWMAN[0], y: P.SNOWMAN[1] + 4, r: 14 },
    { tag: "sled", x: P.SLED[0], y: P.SLED[1], r: 13 },
    { tag: "pond", x: POND.x, y: POND.z + 4, r: 22 },
    { tag: "burrow", x: P.BURROW[0], y: P.BURROW[1], r: 14 },
  ];

  const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3(), col = new THREE.Color();
  const emberAt = new THREE.Vector3(P.FIRE[0], 8, P.FIRE[1]);
  const so = new THREE.Object3D();
  let lastStamp = -999, trailN = 0, iceDropped = false, lastLights = -1, sparkCd = 0, dripCd = 0, flown = false;
  const flyFrom = new THREE.Vector3();
  const flyTo = new THREE.Vector3(P.RAIL[0], 9, P.RAIL[1]);

  function stamp(x, z, w) {
    if (trailN >= TRAIL) return;
    so.position.set(x, 0.12, z + (r() - 0.5) * 0.6);
    so.scale.set(2.2, 0.24, w * (0.75 + r() * 0.3));
    so.updateMatrix();
    trail.setMatrixAt(trailN, so.matrix);
    const k = r();
    trail.setColorAt(trailN, col.setHex(k < 0.16 ? pick(C.soil, r()) : k < 0.34 ? C.dent : pick(C.grass, r())));
    trailN++;
    trail.count = trailN;
    trail.instanceMatrix.needsUpdate = true;
    trail.instanceColor.needsUpdate = true;
  }

  function update(dt, t, lumi) {
    const s = state;
    sheenMat.uniforms.uTime.value = t;

    const hasEmber = s.ember > 0 || !!s.emberPos;
    ember.visible = hasEmber;
    if (hasEmber) {
      if (s.emberPos) emberAt.set(s.emberPos.x, s.emberPos.y, s.emberPos.z);
      else emberAt.lerp(tmpA.set(lumi.x + 4 + Math.sin(t * 2.3) * 1.2, 21 + Math.sin(t * 3.1) * 1.2, lumi.y + 5), Math.min(1, dt * 10));
      const e = s.emberPos ? 1 : Math.max(0.15, s.ember), fl = 0.8 + 0.2 * Math.sin(t * 23) * Math.sin(t * 7.7) + (e < 0.35 ? 0.25 * Math.sin(t * 31) : 0);
      ember.position.copy(emberAt);
      ember.rotation.set(t * 1.7, t * 2.3, 0);
      ember.scale.setScalar(0.55 + 0.6 * e);
      emberMat.color.setScalar((1 + 1.8 * e) * fl);
      warmLight.position.copy(emberAt);
      warmLight.color.setHex(0xff9a4a);
      warmLight.distance = 55;
      warmLight.intensity = 170 * e * fl;
      sparkCd -= dt;
      if (sparkCd < 0) {
        sparkCd = 0.07 + (1 - e) * 0.2;
        fx.spark.emit(emberAt.x + (r() - 0.5) * 1.5, emberAt.y, emberAt.z + (r() - 0.5) * 1.5, (r() - 0.5) * 6, 4 + r() * 6, (r() - 0.5) * 6, 0.35 + r() * 0.3, 0.6 + r() * 0.5, pick(EMBER_SPARK, r()));
      }
    } else {
      warmLight.position.copy(homeAt);
      warmLight.color.setHex(0xffb060);
      warmLight.distance = 70;
      warmLight.intensity = 260 * s.lights;
      emberAt.set(P.FIRE[0], 8, P.FIRE[1]);
    }
    if (s.fizzle > 0) {
      s.fizzle = 0;
      for (let i = 0; i < 6; i++) fx.mist.emit(emberAt.x + (r() - 0.5) * 3, emberAt.y, emberAt.z + (r() - 0.5) * 3, (r() - 0.5) * 4, 4 + r() * 4, (r() - 0.5) * 4, 1.2 + r(), 1.2, 0xc8ccd4);
    }

    const b = s.ball;
    ballGroup.position.set(b.x, b.y ?? b.r, b.z);
    ballGroup.scale.setScalar(b.r / 7);
    ballGroup.rotation.set(0, 0, -b.roll);
    if (s.pushing && b.x - lastStamp > 1.6 && b.x < CREV.x0 - 10) {
      lastStamp = b.x;
      stamp(b.x - b.r * 0.4, b.z, b.r * 1.7);
    }

    arm.rotation.z = 0.5 - 1.2 * s.lever;
    const la = arm.rotation.z;
    tmpA.set(P.LEVER[0] - Math.sin(la) * 11.5, 5 + Math.cos(la) * 11.5, P.LEVER[1]);
    beam.rotation.z = -0.35 * s.brake;
    tmpB.set(BEAM[0] - 5.5 * Math.cos(beam.rotation.z), BEAM[1] - 5.5 * Math.sin(beam.rotation.z) - 0.5, BEAM[2] + 0.5);
    rope.position.copy(tmpA).add(tmpB).multiplyScalar(0.5);
    rope.scale.z = tmpA.distanceTo(tmpB);
    rope.lookAt(tmpB);
    clamp.position.y = 1 + s.brake * 2.6;
    clamp.rotation.x = -0.45 * s.brake;

    s.angle += s.spin * dt * 1.5;
    sails.rotation.z = Math.PI / 4 + s.angle + Math.sin(t * 9) * 0.035 * s.wiggle;
    const melt = s.melt;
    hubIce.visible = melt < 0.98;
    hubIce.scale.set(1 - melt * 0.85, 1 - melt * 0.92, 1 - melt * 0.85);
    hubIce.position.y = -melt * 1.5;
    frost.visible = melt < 0.75;
    sailIce.visible = melt < 0.45;
    if (melt >= 0.45 && !iceDropped) {
      iceDropped = true;
      for (let i = 0; i < 26; i++) {
        const a = Math.PI / 4 + Math.floor(r() * 4) * (Math.PI / 2) + Math.PI / 2, d = 6 + r() * 24;
        fx.chunk.emit(HUB_W[0] + Math.cos(a) * d, HUB_W[1] + Math.sin(a) * d, HUB_W[2] + 3, (r() - 0.5) * 8, r() * 6, 2 + r() * 6, 0.8 + r() * 0.8, 1.3 + r() * 0.5, pick(C.ice, r()));
      }
    }
    if (melt > 0 && melt < 1) {
      dripCd -= dt;
      if (dripCd < 0) {
        dripCd = 0.05;
        fx.chunk.emit(HUB_W[0] + (r() - 0.5) * 8, HUB_W[1] - 4, HUB_W[2] + 2 + r() * 3, 0, -4, 0, 0.5 + r() * 0.4, 0.8, pick(C.ice, r()));
        if (r() < 0.6) fx.mist.emit(HUB_W[0] + (r() - 0.5) * 9, HUB_W[1] + (r() - 0.5) * 6, HUB_W[2] + 4, (r() - 0.5) * 3, 6 + r() * 6, 2 + r() * 2, 1.4 + r() * 1.4, 1.4, 0xf4f8ff);
      }
    }

    const flick = 0.06 * Math.sin(t * 7.3) * Math.sin(t * 3.1);
    windowMat.color.setScalar(0.62 + flick + 2.1 * s.lights);
    lampMat.color.setScalar(0.35 + 2.6 * s.switch);
    swLever.rotation.x = 0.7 - 1.4 * s.switch;
    if (Math.abs(s.lights - lastLights) > 0.001 || s.lights >= 1) {
      lastLights = s.lights;
      for (let i = 0; i < BULBS; i++) {
        const on = Math.min(1, Math.max(0, s.lights * (BULBS + 4) - i)), tw = s.lights >= 1 ? 0.85 + 0.15 * Math.sin(t * 3 + i * 1.7) : 1;
        col.copy(bulbColors[i % 5]).multiplyScalar((0.22 + 2.6 * on) * tw);
        bulbs.setColorAt(i, col);
      }
      bulbs.instanceColor.needsUpdate = true;
    }

    const rb = robin.group;
    if (s.fly <= 0) {
      const cold = 1 - s.warm;
      robin.body.scale.set(1 + 0.16 * cold, 1 + 0.08 * cold, 1 + 0.12 * cold);
      robin.body.rotation.z = Math.sin(t * 38) * 0.07 * cold;
      robin.body.position.y = s.warm > 0 ? Math.abs(Math.sin(t * 9)) * 1.2 * s.warm : 0;
      frostCap.material.opacity = cold;
      frostCap.visible = cold > 0.02;
      for (let i = 0; i < 2; i++) robin.wings[i].rotation.z = robin.wings[i].userData.side * (s.warm > 0.5 ? 0.3 + 0.3 * Math.sin(t * 20) : 0.05);
      rb.rotation.y = Math.sin(t * 0.7) * 0.3 * s.warm;
    } else if (s.fly < 1) {
      if (!flown) {
        flown = true;
        flyFrom.copy(rb.position);
      }
      const k = s.fly;
      rb.position.lerpVectors(flyFrom, flyTo, k);
      rb.position.y += Math.sin(k * Math.PI) * 16;
      rb.rotation.y = Math.atan2(flyTo.x - flyFrom.x, flyTo.z - flyFrom.z);
      robin.body.rotation.z = 0;
      frostCap.visible = false;
      for (let i = 0; i < 2; i++) robin.wings[i].rotation.z = robin.wings[i].userData.side * (0.2 + 0.9 * Math.abs(Math.sin(t * 26)));
    } else {
      rb.position.set(flyTo.x, flyTo.y + Math.abs(Math.sin(t * 1.3)) * 0.3, flyTo.z);
      rb.rotation.y = 0.4 + Math.sin(t * 0.5) * 0.5;
      robin.body.rotation.x = Math.max(0, Math.sin(t * 1.1) - 0.85) * 3;
      for (let i = 0; i < 2; i++) robin.wings[i].rotation.z = robin.wings[i].userData.side * 0.06;
    }
  }

  return {
    root, state, objects, interact, update, collide, fx, hotMat, fireLight,
    points: { ...P, HUB: HUB_W, CHIMNEY: CHIMNEY_W, CREV },
  };
}
