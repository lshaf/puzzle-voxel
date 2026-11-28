import * as THREE from "three";
import { VoxelModel, rng, pick, windMaterial, makeCollider, solidMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { P, CONE, MID, STONE_Z, LILY_Z, BRIDGE_Z, BRIDGE_LEN, PALMS, ROCKS, BUSHES, SHARDS, BAMBOO, FIREDECOR, riverZ, riverW, inRiver, inChannel, FALLS } from "./layout.js";
import { buildGround, groundY, poolR, pathD, shore } from "./ground.js";
import { buildCone, buildFace } from "./cone.js";
import { lavaMaterial, poolMaterial, bubbleMaterial, U } from "./mats.js";
import { notDown, facing, shadowProxy } from "./trim.js";
import { pool } from "./particles.js";
import * as M from "./props.js";

const FIRE = [0xff7a9a, 0xffd04a, 0x8affd8, 0xffa040, 0xc08aff];

const centered = (model, mat, shadow = false, jitter = 0.06) => {
  const g = model.geometry(jitter);
  const m = new THREE.Mesh(g, mat ?? solidMaterial());
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};

const placed = (root, model, x, z, { mat, shadow = false, y = null, trim = false } = {}) => {
  const m = centered(model, mat, shadow);
  m.position.set(x, y ?? groundY(x, z), z);
  if (trim) {
    m.updateMatrixWorld(true);
    m.geometry = facing(m.geometry, null, (n) => n.y > -0.5);
  }
  root.add(m);
  return m;
};

function decorate(r, props, leaves, grass, glow) {
  M.pillar(props, P.TOCK[0], P.TOCK[1], 17, r);
  for (const [x, z, h, bend] of PALMS) {
    const base = Math.round(groundY(x, z));
    const tm = new VoxelModel(1), top = M.palmTrunk(tm, x, z, h, bend, r);
    for (const [k, c] of tm.cells) {
      const [a, b, d] = k.split(",").map(Number);
      props.set(a, b + base, d, c);
    }
    M.palmCrown(leaves, [top[0], top[1] + base, top[2]], r);
  }
  const lift = (m, fn, x, z) => {
    const base = Math.round(groundY(x, z)), tmp = new VoxelModel(1);
    fn(tmp);
    for (const [k, c] of tmp.cells) {
      const [a, b, d] = k.split(",").map(Number);
      m.set(a, b + base, d, c);
    }
  };
  const wet = (x, z, pad = 4) => inRiver(x, z) || inChannel(x, z) || Math.abs(z - riverZ(x)) < riverW(x) + pad || Math.hypot(x - CONE.x, z - CONE.z) < CONE.R + 2;
  for (const [x, z, rad] of ROCKS) if (!wet(x, z, rad)) lift(props, (m) => M.rock(m, x, z, rad, r, z < riverZ(x) ? C.basalt : C.rock), x, z);
  for (const [x, z, rad] of BUSHES) if (!wet(x, z, rad)) lift(props, (m) => M.bush(m, x, z, rad, r), x, z);
  for (const [x, z, h] of SHARDS) if (!wet(x, z, 1)) lift(props, (m) => M.shard(m, x, z, h, r), x, z);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, x = Math.round(P.POOL[0] + Math.cos(a) * 19), z = Math.round(P.POOL[1] + Math.sin(a) * 17);
    if (Math.sin(a) < -0.2 || r() < 0.8) lift(props, (m) => M.rock(m, x, z, 2 + r() * 1.5, r, C.stone), x, z);
  }
  for (const [x, z, h] of BAMBOO) lift(grass, (m) => M.bamboo(m, x, z, h, r), x, z);
  for (let x = 38; x <= 48; x++) props.set(x, 7 + Math.round((x - 38) * -0.25), 188 + Math.round((x - 38) * 0.6), x % 3 === 0 ? C.bambooNode : C.bamboo[0]);
  for (let y = 0; y < 7; y++) props.set(38, y, 188, C.woodDark);
  for (let i = 0; i < 14; i++) {
    const x = Math.round(20 + r() * 340), z = Math.round(248 + r() * 16);
    if (shore(x, z) > 0.93 && shore(x, z) < 0.97) props.set(x, Math.round(groundY(x, z)), z, pick(C.shell, r()));
  }
  for (let x = 100; x < 114; x++) props.set(x, Math.round(groundY(x, 254)), 254 + (x % 3 === 0 ? 1 : 0), x % 4 ? C.woodLight : C.wood[2]);

  const avoid = (x, z) => pathD(x, z) < 5 || poolR(x, z) < 22 || Math.hypot(x - P.GRILL[0], z - P.GRILL[1]) < 10 || Math.hypot(x - P.ASH[0], z - P.ASH[1]) < 12 || Math.hypot(x - P.VENT[0], z - P.VENT[1]) < 9 || Math.hypot(x - P.SHINY[0], z - P.SHINY[1]) < 9 || Math.hypot(x - P.CAT[0], z - P.CAT[1]) < 10 || Math.hypot(x - P.CAIRN[0], z - P.CAIRN[1]) < 7 || Math.hypot(x - P.TOCK[0], z - P.TOCK[1]) < 8;
  for (let i = 0; i < 340; i++) {
    const x = Math.floor(6 + r() * 368), z = Math.floor(158 + r() * 92);
    if (shore(x, z) > 0.94 || Math.abs(z - riverZ(x)) < riverW(x) + 4 || avoid(x, z)) continue;
    lift(grass, (m) => M.tuft(m, x, z, 2 + Math.floor(r() * 3), r, r() < 0.3 ? C.grassWarm : C.grass), x, z);
  }
  for (let i = 0; i < 70; i++) {
    const x = Math.floor(10 + r() * 360), z = Math.floor(44 + r() * 56);
    if (Math.hypot(x - CONE.x, z - CONE.z) < CONE.R + 4 || Math.abs(z - riverZ(x)) < riverW(x) + 3) continue;
    if (Math.hypot(x - P.LEVER[0], z - P.LEVER[1]) < 12 || Math.hypot(x - P.GEYSER[0], z - P.GEYSER[1]) < 11 || Math.hypot(x - P.FLOWER[0], z - P.FLOWER[1]) < 10 || Math.hypot(x - P.WARM[0], z - P.WARM[1]) < 10 || Math.hypot(x - P.POST[0], z - P.POST[1]) < 8 || Math.abs(x - 276) < 7 || Math.abs(x - 322) < 7 || Math.abs(x - 90) < 7) continue;
    if (FALLS.some((f) => Math.abs(x - f.fx) < 8)) continue;
    lift(grass, (m) => M.fern(m, x, z, r), x, z);
  }
  for (const [x, z] of FIREDECOR) {
    if (inRiver(x, z) || inChannel(x, z)) continue;
    const gy = Math.round(groundY(x, z));
    glow.set(x, gy + 1, z, C.fire[0]);
    glow.set(x, gy + 2, z, C.fire[2]);
    glow.set(x + 1, gy + 1, z, C.fire[3]);
    props.set(x, gy, z, C.stem[0]);
  }
  for (let i = 0; i < 6; i++) glow.set(P.GRILL[0] - 2 + (i % 3) * 2, 0, P.GRILL[1] - 1 + Math.floor(i / 3) * 2, pick(C.ember, r()));
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1101);
  const G = buildGround(r);
  const keepGround = (n, p) => notDown(n) && p.y > -6.2;
  const ground = new THREE.Mesh(facing(G.t.geometry(0.05), null, keepGround), solidMaterial());
  ground.receiveShadow = true;
  root.add(ground);
  const lavaMat = lavaMaterial();
  const lava = new THREE.Mesh(facing(G.lava.geometry(0.04), null, (n) => n.y > 0.5), lavaMat);
  lava.position.y = -1.2;
  root.add(lava);
  const water = new THREE.Mesh(facing(G.pool.geometry(0), null, (n) => n.y > 0.5), poolMaterial());
  water.position.y = -0.8;
  water.receiveShadow = true;
  root.add(water);

  const K = buildCone(r);
  const cone = new THREE.Mesh(facing(K.m.geometry(0.06), null, notDown), solidMaterial());
  cone.receiveShadow = true;
  root.add(cone);
  root.add(new THREE.Mesh(facing(K.lava.geometry(0.04), null, notDown), lavaMat));
  const coneShadow = shadowProxy([{ model: K.m, k: 2 }]);
  root.add(coneShadow);
  const face = buildFace(root);

  const props = new VoxelModel(1), leaves = new VoxelModel(1), grass = new VoxelModel(1), glow = new VoxelModel(1);
  decorate(r, props, leaves, grass, glow);
  const lever = M.leverModel(r);
  for (const [k, c] of lever.base.cells) {
    const [a, b, d] = k.split(",").map(Number);
    props.set(a + P.LEVER[0], b, d + P.LEVER[1], c);
  }
  for (const [k, c] of M.postModel(r).cells) {
    const [a, b, d] = k.split(",").map(Number);
    props.set(a + P.POST[0], b, d + P.POST[1], c);
  }
  const warmM = M.warmModel(r);
  for (const [k, c] of warmM.glow.cells) {
    const [a, b, d] = k.split(",").map(Number);
    glow.set(a + P.WARM[0], b + 1, d + P.WARM[1], c);
  }
  const propsMesh = new THREE.Mesh(facing(props.geometry(0.06), null, (n) => n.y > -0.5), solidMaterial());
  propsMesh.castShadow = true;
  propsMesh.receiveShadow = true;
  root.add(propsMesh);
  const leafMesh = new THREE.Mesh(leaves.geometry(0.08), windMaterial(0.0035, 14));
  leafMesh.castShadow = true;
  leafMesh.receiveShadow = true;
  root.add(leafMesh);
  const grassMesh = new THREE.Mesh(facing(grass.geometry(0.1), null, (n) => n.y > -0.5), windMaterial(0.05, 0));
  grassMesh.receiveShadow = true;
  root.add(grassMesh);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  glowMat.color.setScalar(1.6);
  const glowMesh = new THREE.Mesh(glow.geometry(0), glowMat);
  root.add(glowMesh);

  const grill = placed(root, M.grillModel(r), P.GRILL[0], P.GRILL[1]);
  const cairn = placed(root, M.cairnModel(r), P.CAIRN[0], P.CAIRN[1], { shadow: true });
  const warm = placed(root, warmM.m, P.WARM[0], P.WARM[1], { y: 0.5 });
  const geyser = placed(root, M.geyserModel(r), P.GEYSER[0], P.GEYSER[1], { y: 0 });
  const vent = placed(root, M.ventModel(r), P.VENT[0], P.VENT[1], { y: 0 });
  const shiny = placed(root, M.shinyModel(r), P.SHINY[0], P.SHINY[1]);
  const ashM = M.ashModel(r);
  const ash = placed(root, ashM.m, P.ASH[0], P.ASH[1]);
  const seedMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const seeds = centered(ashM.seeds, seedMat, false, 0);
  seeds.position.copy(ash.position);
  root.add(seeds);

  const stonesG = new THREE.Group();
  const stoneMesh = centered(M.stonesModel(r, STONE_Z), undefined, false);
  stonesG.add(stoneMesh);
  stonesG.position.set(P.FORD[0], -4, 0);
  stonesG.visible = false;
  root.add(stonesG);

  const lilyMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6a2008 });
  const lilies = new THREE.InstancedMesh(M.lilyGeo(r).geometry(0.05), lilyMat, LILY_Z.length);
  lilies.castShadow = false;
  lilies.receiveShadow = false;
  lilies.frustumCulled = false;
  root.add(lilies);
  const vine = centered(M.vineModel(r, LILY_Z), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x203008 }), false, 0);
  vine.position.set(P.LILY[0], -1.6, 0);
  root.add(vine);

  const flower = new THREE.Group();
  flower.position.set(P.FLOWER[0], 0, P.FLOWER[1]);
  const stem = centered(M.stemModel(r, 24), undefined, true);
  flower.add(stem);
  const headMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const head = centered(M.headModel(r), headMat, false, 0.02);
  head.position.set(2.5, 25, 0);
  flower.add(head);
  flower.scale.set(0.001, 0.001, 0.001);
  root.add(flower);

  const podMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x501a08 });
  const pod = new THREE.Group(), podMesh = centered(M.podModel(r), podMat, false);
  podMesh.position.set(-0.3, -2.8, -0.3);
  pod.add(podMesh);
  pod.visible = false;
  root.add(pod);

  const bridge = new THREE.Group(), bm = centered(M.bridgeModel(r, BRIDGE_LEN), undefined, true);
  bm.position.set(-0.5, 0, 0);
  bridge.add(bm);
  bridge.position.set(P.BRIDGE[0], 0.4, BRIDGE_Z);
  root.add(bridge);
  const ropeMat = new THREE.MeshLambertMaterial({ color: C.rope });
  const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, 0.5);
  const rope = new THREE.Mesh(unit, ropeMat);
  root.add(rope);
  const leverRope = new THREE.Mesh(unit, ropeMat);
  root.add(leverRope);
  const postObj = new THREE.Group();
  postObj.position.set(P.POST[0], 0, P.POST[1]);
  root.add(postObj);
  postObj.add(rope);

  const leverG = new THREE.Group(), arm = new THREE.Group(), armM = centered(lever.arm, undefined, true);
  armM.position.set(-0.5, -0.5, -0.5);
  arm.add(armM);
  arm.position.set(0.5, 5.2, 0.5);
  leverG.add(arm);
  leverG.position.set(P.LEVER[0], 0, P.LEVER[1]);
  root.add(leverG);
  const capG = new THREE.Group(), capM = centered(lever.cap, undefined, true);
  capM.position.set(-0.5, 0, -0.5);
  capG.add(capM);
  root.add(capG);
  const peg = centered(lever.peg, undefined, false);
  root.add(peg);

  const mk = M.monkeyModel(r), monkey = new THREE.Group(), mBody = centered(mk.body, undefined, false);
  mBody.position.set(-0.25, 0, -0.25);
  monkey.add(mBody);
  const leafPiv = new THREE.Group(), leafMesh2 = centered(mk.leaf, undefined, false);
  leafMesh2.position.set(-0.5, 7, -0.5);
  leafPiv.add(leafMesh2);
  leafPiv.position.set(1.5, 3, 0);
  monkey.add(leafPiv);
  monkey.position.set(P.POOL[0], -3, P.POOL[1]);
  monkey.scale.setScalar(1.3);
  root.add(monkey);

  const bubG = new THREE.Group();
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(5, 3), bubbleMaterial());
  shell.renderOrder = 6;
  const wMat = new THREE.MeshLambertMaterial({ color: 0x6ad0ea, emissive: 0x1a6a8a, transparent: true, opacity: 0.82, depthWrite: false });
  const wBall = new THREE.Mesh(new THREE.IcosahedronGeometry(3.4, 2), wMat);
  wBall.renderOrder = 5;
  bubG.add(wBall, shell);
  bubG.visible = false;
  root.add(bubG);

  const craterLight = new THREE.PointLight(0xff8a3a, 600, 140, 1.3);
  craterLight.position.set(CONE.x, CONE.floor + 16, CONE.z + 6);
  root.add(craterLight);
  const lavaLight = new THREE.PointLight(0xff7a2a, 1400, 280, 1.1);
  lavaLight.position.set(MID, 12, 132);
  root.add(lavaLight);

  const fx = {
    steam: pool(root, 230, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a2a2a }), { gravity: -6, drag: 0.97, spin: 1.2, grow: 1.6 }),
    spark: pool(root, 170, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -4, drag: 0.985, spin: 4 }),
    blob: pool(root, 24, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: 70, drag: 0.995, spin: 3 }),
  };
  fx.spark.mesh.material.color.setScalar(2.4);
  fx.blob.mesh.material.color.setScalar(1.8);

  const state = {
    charm: 0, leaf: 0, peek: 0, carry: null, bub: { x: 0, y: 0, z: 0, s: 0, mode: "off" },
    cool: 0, lever: 0, strain: 0, peg: 0, cap: 0, capOff: false, reveal: 0, steam: 0, bloom: 0, bridge: 0, rope: 1, gnaw: 0,
    pod: { x: P.FLOWER[0] + 2.5, y: 21, z: P.FLOWER[1], hang: true, wob: 0, pop: 0, spin: 0 },
    vent: { ph: 0.3, period: 6.2, puff: 0, rumble: 0 }, gey: { ph: 1.2, period: 7, puff: 0, rumble: 0 },
    hic: { t: 4, every: 6.5, k: 0, stop: false, count: 0 }, face: { open: 0, happy: 0 }, drink: 0, finale: 0, glowK: 0, hicNow: false, puffNow: 0,
  };

  const obstacles = [
    { x: CONE.x, z: CONE.z, r: CONE.R - 3 },
    { x: P.TOCK[0], z: P.TOCK[1], r: 4 },
    { x: P.GRILL[0], z: P.GRILL[1], r: 4 },
    { x: P.LEVER[0], z: P.LEVER[1], r: 3 },
    { x: P.POST[0] + 0.5, z: P.POST[1] + 0.5, r: 2 },
    { x: P.FLOWER[0], z: P.FLOWER[1], r: 2 },
    ...PALMS.map(([x, z]) => ({ x, z, r: 2.5 })),
    ...ROCKS.map(([x, z, rad]) => ({ x, z, r: rad * 0.6 })),
    ...BUSHES.map(([x, z, rad]) => ({ x, z, r: rad * 0.6 })),
  ];
  const collide = makeCollider(obstacles);

  const objects = {
    monkey, grill, lever: leverG, peg, vent, ash, shiny, lilies, rope: postObj, flower, pod, warm, volcano: null,
    get ford() { return state.cool > 0.5 ? stonesG : cairn; },
    get geyser() { return state.capOff ? geyser : capG; },
  };
  const on = (f) => () => (f() ? 16 : -99);
  const bloomOn = on(() => state.bloom > 0.5), podOn = on(() => pod.visible && state.pod.pop < 0.5);
  const interact = [
    { tag: "monkey", x: P.POOL[0], y: P.POOL[1] + 4, r: 18 },
    { tag: "grill", x: P.GRILL[0], y: P.GRILL[1] + 5, r: 15 },
    { tag: "ford", x: P.FORD[0], y: P.FORD[1] + 6, r: 18 },
    { tag: "lever", x: P.LEVER[0], y: P.LEVER[1] + 6, r: 16 },
    { tag: "geyser", x: P.GEYSER[0], y: P.GEYSER[1] + 6, r: 16 },
    { tag: "vent", x: P.VENT[0], y: P.VENT[1] + 5, r: 14 },
    { tag: "ash", x: P.ASH[0], y: P.ASH[1] + 5, r: 15 },
    { tag: "shiny", x: P.SHINY[0], y: P.SHINY[1] + 4, r: 13 },
    { tag: "lilies", x: P.LILY[0], y: 160, get r() { return bloomOn(); } },
    { tag: "rope", x: P.POST[0], y: P.POST[1] + 6, r: 14 },
    { tag: "flower", x: P.FLOWER[0], y: P.FLOWER[1] + 6, get r() { return state.pod.hang ? bloomOn() : -99; } },
    { tag: "pod", get x() { return state.pod.x; }, get y() { return state.pod.z + 5; }, get r() { return state.pod.hang ? -99 : podOn(); } },
    { tag: "warm", x: P.WARM[0], y: P.WARM[1] + 5, r: 13 },
    { tag: "volcano", x: P.FACE[0], y: P.FACE[1], r: 16 },
  ];

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
  const ropeBetween = (mesh, a, b, thick) => {
    mesh.position.copy(a);
    tmpB.copy(b).sub(a);
    const len = tmpB.length();
    mesh.scale.set(thick, thick, Math.max(0.01, len));
    mesh.lookAt(tmpA.copy(b));
  };
  const lilyBase = LILY_Z.map((z, i) => ({ x: P.LILY[0] + (i % 2 ? 1.6 : -1.6), z, ph: i * 1.7 }));
  const ventTop = new THREE.Vector3(P.VENT[0], 3, P.VENT[1]), geyTop = new THREE.Vector3(P.GEYSER[0], 3.6, P.GEYSER[1]);
  const ropeA = new THREE.Vector3(), ropeB = new THREE.Vector3();
  let emitT = 0;

  function cycle(c, dt, rumbleAt, puffAt) {
    c.ph = (c.ph + dt) % c.period;
    c.rumble = c.ph > rumbleAt && c.ph < puffAt ? (c.ph - rumbleAt) / (puffAt - rumbleAt) : 0;
    const pk = c.ph >= puffAt ? (c.ph - puffAt) / (c.period - puffAt) : 0;
    c.puff = pk > 0 ? Math.min(1, pk * 6) * (1 - Math.max(0, (pk - 0.75) * 4)) : 0;
  }

  function venting(id) {
    const c = id === "vent" ? state.vent : state.gey, rumbleAt = id === "vent" ? 2.4 : 3, puffAt = id === "vent" ? 3.4 : 4.2;
    return c.ph > puffAt - 0.6 || c.ph < 0.5 || (c.ph > rumbleAt + 0.4 && c.ph < puffAt);
  }

  function hiccup() {
    const s = state;
    s.hic.k = 1;
    s.hic.count++;
    s.hicNow = true;
    s.face.open = 1;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      fx.steam.emit(CONE.x + Math.cos(a) * 4, CONE.floor + 16, CONE.z + Math.sin(a) * 4, Math.cos(a) * 16, 18, Math.sin(a) * 16, 3.2, 2.6, 0xd8c8d0);
    }
    for (let i = 0; i < 3; i++) {
      const a = Math.random() * Math.PI * 2;
      fx.blob.emit(CONE.x, CONE.floor + 14, CONE.z + 2, Math.cos(a) * 12, 34 + Math.random() * 10, 8 + Math.sin(a) * 6, 2.2, 1.3, 0xffa030);
    }
  }

  function update(dt, t, lumi) {
    const s = state;
    U.uTime.value = t;
    s.glowK += ((lumi.glowing ? 1 : 0) - s.glowK) * Math.min(1, dt * 4);
    cycle(s.vent, dt, 2.4, 3.4);
    cycle(s.gey, dt, 3, 4.2);

    if (!s.hic.stop) {
      s.hic.t -= dt;
      if (s.hic.t <= 0) {
        s.hic.t = s.hic.every;
        hiccup();
      }
    }
    s.hic.k = Math.max(0, s.hic.k - dt * 2.2);
    s.face.open = Math.max(s.face.happy > 0.5 ? 0 : 0, s.face.open - dt * 0.9);
    const op = s.face.open;
    for (const e of face.eyes) {
      e.visible = op > 0.04;
      e.scale.set(1, Math.min(1, op * 3), 1);
    }
    face.mouth.visible = op > 0.35 && s.face.happy < 0.5;
    face.mouth.scale.setScalar(0.6 + op * 0.5);
    face.grin.visible = s.face.happy > 0.5;
    craterLight.intensity = (600 + 1600 * s.hic.k + 900 * s.finale) * (0.92 + 0.08 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
    lavaLight.intensity = (900 + 400 * s.finale) * (0.94 + 0.06 * Math.sin(t * 2.1));
    U.uHot.value = 1 + 0.25 * s.hic.k + 0.3 * s.finale;
    U.uCool.value.set(P.FORD[0], P.FORD[1], 30, s.cool);

    const ch = s.charm;
    const nearPool = Math.hypot(lumi.x - P.POOL[0], lumi.y - P.POOL[1]) < 54;
    s.peek += ((ch < 0.5 && nearPool && Math.sin(t * 1.1) > 0.4 ? 1 : 0) - s.peek) * Math.min(1, dt * 3);
    monkey.position.y = -3.6 + ch * 1.6 + Math.sin(t * (1.6 + ch * 2)) * (0.25 + ch * 0.35) + s.peek * 0.8;
    mBody.rotation.z = ch * Math.sin(t * 5) * 0.12;
    monkey.rotation.y = -0.4 + Math.sin(t * 0.5) * 0.3 * (1 - ch) + ch * 0.4;
    leafPiv.rotation.z = ch * 1.5 + (1 - ch) * (Math.sin(t * 0.8) * 0.06 - s.peek * 0.25);
    leafPiv.position.y = 3 + ch * -2;
    leafPiv.rotation.x = (1 - ch) * 0.1 + s.leaf * 0.3;
    if (s.leaf > 0) leafPiv.scale.setScalar(1 + s.leaf * 0.4);
    else leafPiv.scale.setScalar(1);

    stonesG.visible = s.cool > 0.001;
    stonesG.position.y = -4 + 2.6 * s.cool;
    stonesG.scale.set(1, Math.max(0.01, s.cool), 1);

    arm.rotation.z = -0.24 + 0.48 * s.lever + Math.sin(t * 40) * 0.025 * s.strain;
    peg.position.set(P.LEVER[0] + 7 + s.peg * 6, 1.2 - Math.max(0, s.peg - 0.6) * 2.5, P.LEVER[1] - 2.4 - s.peg * 1.5);
    peg.rotation.y = -0.6;
    peg.rotation.z = s.peg * 1.2;
    const ck = s.cap, rest = P.CAP_REST;
    if (!s.capOff) {
      const rat = s.gey.rumble > 0 || s.gey.puff > 0 ? Math.sin(t * 34) * 0.08 : 0;
      capG.position.set(P.GEYSER[0], 3.4 + Math.abs(rat) * 4 + s.strain * 0.6, P.GEYSER[1]);
      capG.rotation.set(rat, 0, rat * 0.7);
    } else {
      capG.position.set(P.GEYSER[0] + (rest[0] - P.GEYSER[0]) * ck, 3.4 + Math.sin(ck * Math.PI) * 22 + (0.6 - 3.4) * ck, P.GEYSER[1] + (rest[1] - P.GEYSER[1]) * ck);
      capG.rotation.set(ck * 2.6, ck * 1.2, ck * 0.4);
    }
    v3.set(P.LEVER[0] + 0.5, 5.2, P.LEVER[1] + 0.5);
    ropeA.set(v3.x + Math.cos(arm.rotation.z) * 9, v3.y + Math.sin(arm.rotation.z) * 9 + 1.5, v3.z);
    ropeB.copy(capG.position).y += 2.5;
    ropeBetween(leverRope, ropeA, ropeB, 0.5);
    leverRope.visible = !s.capOff || ck < 0.4;

    seedMat.color.setScalar((0.25 + s.reveal * (1.3 + 0.5 * Math.sin(t * 3.2)) + s.steam * 0.8) * (1 - s.bloom * 0.9));
    seeds.visible = s.bloom < 0.98;
    ash.scale.set(1, 1 - s.bloom * 0.5, 1);

    const b = s.bloom;
    if (b > 0) {
      for (let i = 0; i < lilyBase.length; i++) {
        const L = lilyBase[i], k = Math.min(1, Math.max(0, b * 3 - i * 0.35)), bob = Math.sin(t * 1.6 + L.ph) * 0.15;
        m4.compose(v3.set(L.x, -1.1 + bob, L.z), q.setFromAxisAngle(up, L.ph + Math.sin(t * 0.5 + L.ph) * 0.1), sc.set(k, k, k));
        lilies.setMatrixAt(i, m4);
      }
      lilies.count = lilyBase.length;
      lilies.instanceMatrix.needsUpdate = true;
      lilyMat.emissive.setRGB(0.42 + 0.12 * Math.sin(t * 2.4), 0.13, 0.03);
    } else lilies.count = 0;
    vine.visible = b > 0.01;
    vine.scale.set(1, 1, Math.max(0.01, Math.min(1, b * 1.6)));
    vine.position.z = (1 - Math.min(1, b * 1.6)) * LILY_Z[0];
    const fk = Math.min(1, Math.max(0, b * 1.4 - 0.3));
    flower.visible = fk > 0.001;
    flower.scale.set(Math.max(0.001, fk), Math.max(0.001, fk), Math.max(0.001, fk));
    flower.rotation.z = Math.sin(t * 0.9) * 0.03;
    head.scale.setScalar(0.4 + 0.6 * Math.min(1, Math.max(0, b * 2 - 1)));
    headMat.color.setScalar(1.25 + 0.25 * Math.sin(t * 2.2) + s.finale * 0.6);

    const pd = s.pod;
    pod.visible = fk > 0.8 && pd.pop < 1;
    if (pd.hang) {
      pd.x = P.FLOWER[0] + 2.5 + Math.sin(t * 0.9) * 0.6;
      pd.y = 21;
      pd.z = P.FLOWER[1];
    }
    pod.position.set(pd.x, pd.y, pd.z);
    pd.wob = Math.max(0, pd.wob - dt * 0.1);
    pod.rotation.set(pd.spin, 0, Math.sin(t * 9) * 0.12 * pd.wob + (pd.hang ? Math.sin(t * 0.9) * 0.08 : 0));
    const ps = 1 + pd.pop * 0.6 + pd.wob * Math.max(0, Math.sin(t * 6)) * 0.08;
    pod.scale.setScalar(pod.visible ? ps * fk : 1);
    podMat.emissive.setRGB(0.32 + pd.wob * 0.4 * (0.5 + 0.5 * Math.sin(t * 6)), 0.1 + pd.wob * 0.1, 0.03);

    bridge.rotation.x = -Math.PI / 2 * (1 - s.bridge) * 0.96;
    ropeA.set(P.POST[0] + 0.5, 17, P.POST[1] + 0.5);
    ropeB.set(P.BRIDGE[0], 0.4 + (BRIDGE_LEN - 1) * Math.sin(-bridge.rotation.x), BRIDGE_Z + (BRIDGE_LEN - 1) * Math.cos(-bridge.rotation.x));
    rope.visible = s.rope > 0.02;
    if (rope.visible) {
      tmpA.copy(ropeA).sub(postObj.position);
      rope.position.copy(tmpA);
      tmpB.copy(ropeB).sub(ropeA);
      rope.scale.set(0.55 * (0.4 + 0.6 * s.rope), 0.55 * (0.4 + 0.6 * s.rope), tmpB.length());
      rope.lookAt(ropeB);
    }

    if (s.bub.mode !== "off") {
      const B = s.bub;
      if (B.mode === "follow") {
        const k = Math.min(1, dt * 6);
        B.x += (lumi.x + 8 - B.x) * k;
        B.y += (24 + Math.sin(t * 2.4) * 1.2 - B.y) * k;
        B.z += (lumi.y + 3 - B.z) * k;
        B.s += (1 - B.s) * k;
      }
      bubG.visible = B.s > 0.02;
      bubG.position.set(B.x, B.y, B.z);
      bubG.scale.setScalar(Math.max(0.01, B.s));
      wBall.rotation.y += dt * 0.8;
      wBall.scale.set(1 + Math.sin(t * 4) * 0.06, 1 - Math.sin(t * 4) * 0.05, 1);
    } else bubG.visible = false;

    emitT += dt;
    if (emitT > 0.05) {
      const e = emitT;
      emitT = 0;
      if (Math.random() < e * 5) fx.steam.emit(P.POOL[0] + (Math.random() - 0.5) * 16, 0.5, P.POOL[1] + (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 2, 5 + Math.random() * 3, (Math.random() - 0.5) * 2, 1.6 + Math.random(), 3.2, 0xfff2ee);
      if (Math.random() < e * 3.5) fx.steam.emit(CONE.x + (Math.random() - 0.5) * 8, CONE.floor + 12, CONE.z + (Math.random() - 0.5) * 8, 1.5, 9 + Math.random() * 4, 0.5, 2.4 + Math.random() * 1.2, 4.5, 0xb8a8b4);
      if (Math.random() < e * 2.5) fx.steam.emit(P.GRILL[0] + (Math.random() - 0.5) * 3, 6, P.GRILL[1], 0.5, 6, 0, 0.9, 2.2, 0xe8e0dc);
      if (Math.random() < e * 22) {
        const x = -24 + Math.random() * 428, z = riverZ(x) + (Math.random() - 0.5) * riverW(x) * 1.4;
        fx.spark.emit(x, -0.5, z, (Math.random() - 0.5) * 3, 5 + Math.random() * 6, (Math.random() - 0.5) * 3, 0.45 + Math.random() * 0.4, 1.6 + Math.random() * 1.2, Math.random() < 0.5 ? C.ember[0] : C.ember[2]);
      }
      for (const mx of [-26, 406]) if (Math.random() < e * 3) fx.steam.emit(mx + (Math.random() - 0.5) * 6, -3, riverZ(mx) + (Math.random() - 0.5) * 8, mx < 0 ? -3 : 3, 7, 0, 2, 2.8, 0xfff6f0);
      const vc = s.vent;
      if (vc.rumble > 0 && Math.random() < e * 10) fx.spark.emit(ventTop.x + (Math.random() - 0.5) * 2, 2.5, ventTop.z + (Math.random() - 0.5) * 2, 0, 4, 0, 0.5, 0.4, 0xffe0a0);
      if (vc.puff > 0) {
        const n = Math.round(e * 50 * vc.puff + Math.random());
        for (let i = 0; i < n; i++) fx.steam.emit(ventTop.x + (Math.random() - 0.5) * 2, ventTop.y, ventTop.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 6 + s.puffNow * -14, 26 + Math.random() * 10, (Math.random() - 0.5) * 6 + s.puffNow * -10, 1.6 + Math.random() * 0.8, 1.6 + Math.random() * 0.6, 0xfff8f4);
      }
      const gc = s.gey;
      if (gc.puff > 0) {
        const n = s.capOff ? Math.round(e * 70 * gc.puff + Math.random()) : Math.random() < e * 8 ? 1 : 0;
        for (let i = 0; i < n; i++) {
          const a = Math.random() * Math.PI * 2, rr = s.capOff ? Math.random() * 1.6 : 4;
          fx.steam.emit(geyTop.x + Math.cos(a) * rr, geyTop.y, geyTop.z + Math.sin(a) * rr, (Math.random() - 0.5) * 6, s.capOff ? 48 + Math.random() * 16 : 8, (Math.random() - 0.5) * 6, s.capOff ? 2 + Math.random() : 1, s.capOff ? 2 : 1.2, 0xfff8f4);
        }
      }
      if (s.finale > 0.2 && Math.random() < e * 18 * s.finale) {
        const a = Math.random() * Math.PI * 2, sp = 18 + Math.random() * 14;
        fx.spark.emit(CONE.x, CONE.floor + 18, CONE.z, Math.cos(a) * sp * 0.6, 40 + Math.random() * 25, Math.sin(a) * sp * 0.5, 1 + Math.random() * 0.6, 2.4, pick(FIRE, Math.random()));
      }
    }
    for (const k in fx) fx[k].update(dt);
  }

  const FX = {
    hiss(x, z, n = 26) {
      for (let i = 0; i < n; i++) fx.steam.emit(x + (Math.random() - 0.5) * 12, 0, z + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 8, 18 + Math.random() * 16, (Math.random() - 0.5) * 8, 2 + Math.random() * 1.4, 2 + Math.random(), 0xffffff);
    },
    splash(x, y, z, color = 0x8ae8f4, n = 16) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        fx.spark.emit(x, y, z, Math.cos(a) * 14, 10 + Math.random() * 14, Math.sin(a) * 14, 0.7 + Math.random() * 0.5, 0.9, color);
      }
    },
    scent(a, b) {
      for (let i = 0; i < 14; i++) {
        const k = i / 14, dx = b[0] - a[0], dz = b[1] - a[1];
        fx.steam.emit(a[0] + (Math.random() - 0.5) * 3, 6 + Math.random() * 3, a[1] + (Math.random() - 0.5) * 3, dx * (0.55 + k * 0.4), 1 + Math.random() * 2, dz * (0.55 + k * 0.4), 1 + Math.random() * 0.6, 1.8, i % 3 ? 0xffd8cc : 0xffe8b0);
      }
    },
    sparkle(x, y, z, n = 18, color = 0xffe08a) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, u = Math.random();
        fx.spark.emit(x, y, z, Math.cos(a) * 12 * u, 8 + Math.random() * 14, Math.sin(a) * 12 * u, 0.6 + Math.random() * 0.5, 1.2, color);
      }
    },
    pop(x, y, z) {
      const cols = [0xff7a9a, 0xffd04a, 0x8affd8, 0xffa040, 0xc08aff, 0xffffff];
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * Math.PI * 2, e = Math.random() * 1.2, sp = 14 + Math.random() * 22;
        fx.spark.emit(x, y, z, Math.cos(a) * Math.cos(e) * sp, Math.sin(e) * sp + 14, Math.sin(a) * Math.cos(e) * sp, 0.8 + Math.random() * 0.6, 1.6 + Math.random() * 0.8, cols[i % cols.length]);
      }
      for (let i = 0; i < 14; i++) fx.steam.emit(x + (Math.random() - 0.5) * 6, y, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 16, 6 + Math.random() * 8, (Math.random() - 0.5) * 16, 2.4, 1.6, 0xffe8d8);
    },
    steamTo(from, to, n = 30) {
      for (let i = 0; i < n; i++) fx.steam.emit(from[0] + (Math.random() - 0.5) * 4, 6 + Math.random() * 6, from[1] + (Math.random() - 0.5) * 4, (to[0] - from[0]) * (0.7 + Math.random() * 0.5), 2 + Math.random() * 4, (to[1] - from[1]) * (0.7 + Math.random() * 0.5), 2 + Math.random(), 1.4 + Math.random() * 0.5, 0xfff4f0);
    },
    notes(x, z) {
      for (let i = 0; i < 8; i++) fx.spark.emit(x + (Math.random() - 0.5) * 10, 20 + Math.random() * 6, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8, 6 + Math.random() * 6, (Math.random() - 0.5) * 4, 0.9, 1.6, i % 2 ? 0xff9ad8 : 0x9ad8ff);
    },
    crater() {
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        fx.steam.emit(CONE.x + Math.cos(a) * 5, CONE.floor + 15, CONE.z + Math.sin(a) * 5, Math.cos(a) * 10, 22 + Math.random() * 8, Math.sin(a) * 10, 3, 2.4, 0xfff0f0);
      }
    },
    heart() {
      for (let i = 0; i < 48; i++) {
        const a = (i / 48) * Math.PI * 2, hx = 16 * Math.pow(Math.sin(a), 3), hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
        fx.steam.emit(CONE.x + hx * 0.15, CONE.floor + 18 + hy * 0.15, CONE.z + 4, hx * 1.1, hy * 1.1 + 16, 0, 2.6, 3.2, i % 2 ? 0xffb0c8 : 0xffd0e0);
      }
    },
  };

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (let i = 0; i < 10; i++) fx.steam.emit(lumi.x + f.x * 8, 10 + Math.random() * 8, lumi.y + f.y * 8, f.x * (30 + Math.random() * 20) + (Math.random() - 0.5) * 8, 2, f.y * (30 + Math.random() * 20) + (Math.random() - 0.5) * 8, 0.8, 0.8, 0xfff4ea);
      if (Math.hypot(lumi.x - P.POOL[0], lumi.y - P.POOL[1]) < 60 && state.charm < 0.5) state.peek = 0;
    }
    if (id === "grow") FX.sparkle(lumi.x, 4, lumi.y, 10, 0x9aff6a);
    if (id === "song") FX.notes(lumi.x, lumi.y);
  }

  return {
    root, state, objects, interact, update, collide, onSkill, fx, FX, venting, hiccup,
    points: { ...P, STONE_Z, LILY_Z },
  };
}
