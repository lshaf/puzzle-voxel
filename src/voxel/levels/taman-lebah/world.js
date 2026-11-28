import * as THREE from "three";
import { VoxelModel, rng, windMaterial, makeCollider } from "../../kit.js";
import { C } from "./palette.js";
import { P, SPOTS, SPOT_COL, POLLEN, TREES, BUSHES } from "./layout.js";
import { buildGround, buildLitter, groundY, brookDist, pathDist, WATER_Y } from "./ground.js";
import { voxMesh, voxGeometry, shadowProxy } from "./mesh.js";
import {
  buildTree, buildTapLedge, tapModel, waxModel, buildChute, leafModel, chuteAt, chuteInto, GAP_K, CHUTE_A, buildStand, potModel, honeyFillModel, hayModel, buildShed, buildSkeps,
  buildBasket, dandyBudModel, dandyModel, fluffModel, buildDanceFloor, sproutModel, gloryBudModel, gloryOpenModel, buildStem, pollenBudModel, pollenOpenModel, puffModel,
  buildSunflower, sunHeadModel, buildMillTower, rotorModel, brakeModel, ropeModel, hatchModel, plateModel, buildStones, buildPerch, buildFence, buildFrog, buildBushes,
  buildSmallTrees, buildTufts, POLLEN_FAM, ball,
} from "./props.js";
import { createBees } from "./bees.js";
import { pool } from "./particles.js";

const FLOWER_H = 18;

function part(model, mat, { cast = false, jitter = 0.05, center = null } = {}) {
  const g = voxGeometry([{ model, jitter, trim: false }]);
  if (center) g.translate(-center[0], -center[1], -center[2]);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

function waterMaterial() {
  const u = { uTime: { value: 0 } };
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0e3a48 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = u.uTime;
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "uniform float uTime;\nvarying vec3 vWp;\n" + sh.fragmentShader.replace(
      "#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
      float fall = step(0.5, vNormal.z) * step(vWp.y, -3.0);
      float s = vWp.z * 0.16 + sin(vWp.x * 0.35 + vWp.z * 0.05) * 0.6 - uTime * 0.9;
      float band = pow(0.5 + 0.5 * sin(s * 6.2832), 14.0);
      float fs = pow(0.5 + 0.5 * sin((vWp.y * 0.5 + uTime * 3.2 + sin(vWp.x * 1.3) * 0.8) * 3.1416), 6.0);
      float tw = step(0.985, fract(sin(dot(floor(vWp.xz * 0.7), vec2(12.9898, 78.233))) * 43758.5453)) * pow(0.5 + 0.5 * sin(uTime * 3.0 + vWp.x), 6.0);
      totalEmissiveRadiance += vec3(0.75, 0.95, 1.0) * (band * 0.32 * (1.0 - fall) + fs * 0.45 * fall + tw * 0.6);`,
    );
  };
  m.customProgramCacheKey = () => "tlwater";
  return { m, u };
}

function bubbleMesh() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uA: { value: 1 } },
    vertexShader: `
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal);
        vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime, uA;
      varying vec3 vN;
      varying vec3 vV;
      void main() {
        float f = pow(1.0 - abs(dot(vN, vV)), 2.2);
        vec3 c = 0.5 + 0.5 * cos(6.2832 * (f * 0.8 + uTime * 0.15 + vec3(0.0, 0.33, 0.67)));
        float spec = pow(max(0.0, dot(vN, normalize(vec3(-0.5, 0.7, 0.6)))), 24.0);
        gl_FragColor = vec4(mix(vec3(0.85, 0.95, 1.0), c, 0.45) * (f * 0.9 + spec * 1.6) * uA, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), mat);
  m.castShadow = false;
  m.renderOrder = 4;
  m.visible = false;
  return m;
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1212);

  const { t: ground, w: waterModel } = buildGround(r);
  const m = new VoxelModel(1), big = new VoxelModel(2), can = new VoxelModel(2), bush = new VoxelModel(1), tufts = new VoxelModel(1);
  const comb = { rim: m, cell: new VoxelModel(1) };
  const tree = buildTree(big, can, comb, r);
  buildTapLedge(m, r);
  buildChute(m, r);
  buildStand(m, r);
  buildShed(big, m, r);
  buildSkeps(m, r);
  buildBasket(m, r);
  buildDanceFloor(m, r);
  buildSunflower(m, r);
  const mill = buildMillTower(big, m, r);
  buildPerch(m, r);
  buildFence(m, r);
  buildBushes(bush, r);
  buildSmallTrees(big, can, r);
  const flowerTop = POLLEN.map((p) => buildStem(m, p.flower[0], p.flower[1], FLOWER_H, r, 0.4));

  const avoid = [[P.TREE[0], P.TREE[1], 20], [P.DANCE[0], P.DANCE[1], 36], [P.SHED[0], P.SHED[1], 24], [P.MILL[0], P.MILL[1], 16], [P.SKEPS[0], P.SKEPS[1], 15], [P.BASKET[0], P.BASKET[1], 13], [P.STAND[0], P.STAND[1], 9], [P.HAY0[0], P.HAY0[1], 9], [P.PLATE[0], P.PLATE[1], 8], [P.TOCK[0], P.TOCK[1], 5], [P.CRATE[0], P.CRATE[1], 9], [P.DANDY[0], P.DANDY[1], 5], [P.SUNFLOWER[0], P.SUNFLOWER[1], 6], ...POLLEN.map((p) => [p.flower[0], p.flower[1], 8]), ...BUSHES.map(([x, z, rad]) => [x, z, rad + 1]), ...TREES.map(([x, z]) => [x, z, 4])];
  const blocked = (x, z) => avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar);
  const lit = buildLitter(r, blocked);
  for (const [k, c] of lit.cells) m.cells.set(k, c);
  buildTufts(tufts, r, (x, z) => blocked(x, z) || brookDist(x, z) < 10 || pathDist(x, z) < 4);

  const stat = voxMesh([{ model: ground, jitter: 0.06 }, { model: m, jitter: 0.06 }, { model: big, jitter: 0.07 }]);
  root.add(stat);
  const canopy = voxMesh([{ model: can, jitter: 0.08 }], { material: windMaterial(0.0022, 40) });
  root.add(canopy);
  const bushes = voxMesh([{ model: bush, jitter: 0.08 }], { material: windMaterial(0.012, 1) });
  root.add(bushes);
  const tuftMesh = voxMesh([{ model: tufts, jitter: 0.1 }], { material: windMaterial(0.08, 0), receive: false });
  root.add(tuftMesh);
  const combMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const combMesh = voxMesh([{ model: comb.cell, jitter: 0.12 }], { material: combMat, receive: false });
  root.add(combMesh);
  const proxy = shadowProxy([{ model: big, k: 1 }, { model: can, k: 1 }, { model: m, k: 2, filter: (x, y) => y > 4 }]);
  root.add(proxy);
  const water = waterMaterial();
  const waterMesh = voxMesh([{ model: waterModel, jitter: 0.05 }], { material: water.m, receive: false });
  waterMesh.position.y = WATER_Y + 2;
  root.add(waterMesh);

  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  const glowA = new THREE.MeshBasicMaterial({ vertexColors: true });
  glowA.color.setScalar(1.35);

  const stones = part((() => { const v = new VoxelModel(1); buildStones(v, r); return v; })(), lambert);
  root.add(stones);

  const honeyLight = new THREE.PointLight(0xffc860, 0, 90, 1.6);
  honeyLight.position.set(P.TREE[0], 24, tree.front + 10);
  root.add(honeyLight);

  const tapG = new THREE.Group();
  tapG.position.set(P.TAP[0], P.TAP_H, P.TAP[1]);
  const tapM = part(tapModel(), lambert);
  tapG.add(tapM);
  const waxM = part(waxModel(r), lambert);
  waxM.position.set(0, 0.4, 1.2);
  tapG.add(waxM);
  root.add(tapG);

  const leafG = new THREE.Group();
  leafG.position.set(P.GAP[0], 0, P.GAP[1]);
  leafG.add(part(leafModel(r), lambert));
  leafG.scale.setScalar(0.01);
  root.add(leafG);

  const potG = new THREE.Group(), potM = part(potModel(r), lambert, { cast: true });
  potG.add(potM);
  const fillM = part(honeyFillModel(r), glowA);
  fillM.scale.setScalar(0.01);
  potG.add(fillM);
  root.add(potG);
  const hayG = new THREE.Group(), hayM = part(hayModel(r), lambert, { cast: true });
  hayG.add(hayM);
  root.add(hayG);

  const dandyG = new THREE.Group(), dy = groundY(P.DANDY[0], P.DANDY[1]);
  dandyG.position.set(P.DANDY[0], dy, P.DANDY[1]);
  const budM = part(dandyBudModel(r), lambert), stemG = new THREE.Group(), stemM = part(dandyModel(r), lambert), fluffM = part(fluffModel(r), glowA);
  fluffM.position.set(0, 17, 0);
  stemG.add(stemM, fluffM);
  stemG.scale.setScalar(0.01);
  dandyG.add(budM, stemG);
  root.add(dandyG);

  const gloryG = new THREE.Group(), gy = groundY(P.DANCE[0], P.DANCE[1]) + 9;
  gloryG.position.set(P.DANCE[0], gy, P.DANCE[1]);
  const gBud = part(gloryBudModel(r), lambert), gOpen = part(gloryOpenModel(r), lambert);
  gOpen.scale.setScalar(0.01);
  gloryG.add(gBud, gOpen);
  root.add(gloryG);

  const sprouts = SPOTS.map(([x, z], i) => {
    const g = new THREE.Group();
    g.position.set(x, groundY(x, z) + 2, z);
    const sm = part(sproutModel(i, r), lambert);
    g.add(sm);
    g.scale.setScalar(0.01);
    g.rotation.y = i * 1.3;
    root.add(g);
    return g;
  });
  const ringGeo = (() => {
    const v = new VoxelModel(1);
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const d = Math.hypot(x, z); if (d > 3.6 && d < 5.4) v.set(x, 0, z, 0xffffff); }
    const g = v.geometry(0);
    g.translate(-0.5, 0, -0.5);
    return g;
  })();
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  ringMat.color.setScalar(1.6);
  const rings = new THREE.InstancedMesh(ringGeo, ringMat, 5);
  rings.frustumCulled = false;
  rings.castShadow = false;
  const ringCol = new THREE.Color();
  SPOTS.forEach((p, i) => rings.setColorAt(i, ringCol.setHex(SPOT_COL[i])));
  root.add(rings);

  const flowers = POLLEN.map((p, i) => {
    const g = new THREE.Group(), fam = POLLEN_FAM[p.id];
    g.position.set(p.flower[0] + 1, flowerTop[i], p.flower[1]);
    const bud = part(pollenBudModel(fam, r), lambert, { cast: true }), open = part(pollenOpenModel(fam, r), lambert, { cast: true });
    open.scale.setScalar(0.01);
    g.add(bud, open);
    root.add(g);
    return { g, bud, open };
  });
  const puffMat = POLLEN.map(() => new THREE.MeshBasicMaterial({ vertexColors: true }));
  const puffs = POLLEN.map((p, i) => {
    const mm = part(puffModel(p.col, r), puffMat[i]);
    mm.visible = false;
    root.add(mm);
    return mm;
  });

  const sunG = new THREE.Group(), sunTop = groundY(P.SUNFLOWER[0], P.SUNFLOWER[1]) + 20;
  sunG.position.set(P.SUNFLOWER[0] + 1, sunTop + 4, P.SUNFLOWER[1]);
  sunG.add(part(sunHeadModel(r), lambert));
  root.add(sunG);

  const hub = mill.hub;
  const rotorG = new THREE.Group();
  rotorG.position.set(hub[0] + 0.5, hub[1] + 0.5, hub[2] + 1);
  const rotorM = part(rotorModel(), lambert, { cast: true, center: [0.5, 0.5, 0.5] });
  rotorG.add(rotorM);
  const millG = new THREE.Group();
  millG.add(rotorG);
  const brakeG = new THREE.Group();
  brakeG.position.set(hub[0] + 4, hub[1] - 9, hub[2] - 3);
  brakeG.add(part(brakeModel(), lambert));
  millG.add(brakeG);
  const ropeG = new THREE.Group();
  ropeG.position.set(hub[0] + 5.5, hub[1] + 2, hub[2] - 1.5);
  ropeG.add(part(ropeModel(hub[1] - 4), lambert));
  millG.add(ropeG);
  root.add(millG);
  const hatchG = new THREE.Group(), hg = groundY(P.HATCH[0], P.HATCH[1]);
  hatchG.position.set(P.HATCH[0], hg, P.HATCH[1] - 0.2);
  hatchG.add(part(hatchModel(), lambert));
  root.add(hatchG);
  const plateG = new THREE.Group(), pg = groundY(P.PLATE[0], P.PLATE[1]);
  plateG.position.set(P.PLATE[0], pg + 1, P.PLATE[1]);
  plateG.add(part(plateModel(), lambert));
  root.add(plateG);

  const frogG = new THREE.Group();
  frogG.position.set(P.FROG[0], WATER_Y + 0.4, P.FROG[1]);
  frogG.add(part(buildFrog(r), lambert));
  root.add(frogG);

  const DROPS = 36, drops = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), glowA, DROPS);
  drops.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  drops.frustumCulled = false;
  drops.castShadow = false;
  drops.count = 0;
  root.add(drops);
  const dropT = new Float32Array(DROPS);
  for (let i = 0; i < DROPS; i++) dropT[i] = i / DROPS;

  const bub = bubbleMesh();
  root.add(bub);

  const bees = createBees(root, r);

  const fx = {
    glint: pool(root, 60, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -2, drag: 0.97, spin: 4 }),
    dust: pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 30, drag: 0.95, spin: 5 }),
  };
  fx.glint.mesh.material.color.setScalar(2.2);

  const state = {
    calm: 0, queenOut: 0, honey: 0.12, fest: 0,
    bud: 1, dandy: 0, fluff: 1,
    plate: 0, hatch: 0, rope: 1, brake: 0, millSpeed: 0, millTarget: 0, millKick: 0, angle: 0,
    puffs: POLLEN.map((p) => ({ x: hub[0], y: hub[1], z: hub[2] + 2, s: 0, wob: 0, done: false, home: true })),
    pf: [0, 0, 0], shake: [0, 0, 0],
    glory: 0, dancer: { on: 0, x: P.DANCE[0], y: gy + 6, z: P.DANCE[1], yaw: -Math.PI / 2, waggle: 0 },
    sprout: [0, 0, 0, 0, 0], ring: [0, 0, 0, 0, 0],
    wax: 1, tap: 0, flow: 0, front: 0, leaf: 0,
    pot: { x: P.SHELF[0], y: P.SHELF_H + 1, z: P.SHELF[1], ry: 0, rz: 0 }, potWhere: "shelf", fill: 0,
    hay: { x: P.HAY0[0], z: P.HAY0[1], squash: 0 },
    sunTurn: 0, frog: 0, frogT: 0, skep: 0,
    bub: { on: 0, x: 0, y: 0, z: 0, s: 6 },
    carrier: { x: 0, y: 0, height: 0, backHeight: 0 },
    glowK: 0, actors: null,
  };

  const obstacles = [
    { x: P.TREE[0], z: P.TREE[1], r: 13 }, { x: P.MILL[0], z: P.MILL[1], r: 11 }, { box: [14, 18, 46, 26] }, { x: P.CRATE[0] - 4, z: P.CRATE[1] - 2, r: 7 },
    { box: [P.SKEPS[0] - 12, P.SKEPS[1] - 5, P.SKEPS[0] + 12, P.SKEPS[1] + 4] }, { x: P.TOCK[0], z: P.TOCK[1], r: 2.5 }, { x: P.SUNFLOWER[0] + 1, z: P.SUNFLOWER[1], r: 2.5 },
    ...POLLEN.map((p) => ({ x: p.flower[0] + 1, z: p.flower[1], r: 2.5 })), ...TREES.map(([x, z]) => ({ x, z, r: 3 })), ...BUSHES.map(([x, z, rad]) => ({ x, z, r: rad * 0.7 })),
  ];
  const collide = makeCollider(obstacles);

  const objects = {
    swarm: bees.bodies, queen: bees.queen, dandy: dandyG, stones, plate: plateG, mill: millG, tap: tapG, gap: leafG, shed: potG, pot: potG, skeps: null, sunflower: sunG, frog: frogG,
    get glory() { return state.glory > 0.5 ? bees.dancer : gloryG; },
    flower0: flowers[0].g, flower1: flowers[1].g, flower2: flowers[2].g, puff0: puffs[0], puff1: puffs[1], puff2: puffs[2],
  };
  const interact = [
    { tag: "swarm", x: P.SWARM[0], y: P.SWARM[1] + 6, get r() { return state.calm < 0.5 ? 22 : -100; } },
    { tag: "queen", x: P.QUEEN[0], y: P.QUEEN[1] + 4, get r() { return state.calm >= 0.5 ? 16 : -100; } },
    { tag: "dandy", x: P.DANDY[0], y: P.DANDY[1] + 4, r: 12 },
    { tag: "stones", x: P.STONES[1][0], y: P.STONES[1][1] + 4, r: 14 },
    { tag: "plate", x: P.PLATE[0], y: P.PLATE[1] + 4, r: 13 },
    { tag: "mill", x: P.HATCH[0], y: P.HATCH[1] + 8, r: 16 },
    { tag: "tap", x: P.TAP[0], y: P.TAP[1] + 8, r: 15 },
    { tag: "gap", x: P.GAP[0], y: P.GAP[1] + 6, r: 13 },
    { tag: "shed", x: P.SHELF[0], y: P.SHELF[1] + 12, get r() { return state.potWhere === "shelf" ? 16 : -100; } },
    { tag: "pot", get x() { return state.pot.x; }, get y() { return state.pot.z + 6; }, get r() { return state.potWhere === "shelf" ? -100 : 14; } },
    { tag: "skeps", x: P.SKEPS[0], y: P.SKEPS[1] + 8, r: 15 },
    { tag: "sunflower", x: P.SUNFLOWER[0], y: P.SUNFLOWER[1] + 4, r: 11 },
    { tag: "frog", x: P.FROG[0], y: P.FROG[1] + 4, r: 11 },
    { tag: "glory", x: P.DANCE[0], y: P.DANCE[1] + 6, r: 15 },
    ...POLLEN.map((p, i) => ({ tag: `flower${i}`, x: p.flower[0], y: p.flower[1] + 6, r: 13 })),
    ...POLLEN.map((p, i) => ({ tag: `puff${i}`, get x() { return state.puffs[i].x; }, get y() { return state.puffs[i].z + 4; }, get r() { return state.puffs[i].s > 0.5 && !state.puffs[i].done ? 12 : -100; } })),
  ];

  const beeTargets = [];
  function refreshBees() {
    beeTargets.length = 0;
    POLLEN.forEach((p, i) => state.pf[i] > 0.5 && beeTargets.push([p.flower[0], flowerTop[i] + 6, p.flower[1]]));
    SPOTS.forEach(([x, z], i) => state.sprout[i] > 0.5 && beeTargets.push([x, 12, z]));
    beeTargets.push([P.SUNFLOWER[0], sunTop + 6, P.SUNFLOWER[1] + 4]);
    for (const [x, z, rad] of BUSHES.slice(0, 6)) beeTargets.push([x, rad * 1.6 + 2, z]);
    if (state.leaf > 0.5) beeTargets.push([P.GAP[0], 22, P.GAP[1]]);
    if (state.fill > 0.3) beeTargets.push([P.STAND[0], 14, P.STAND[1]]);
    bees.setTargets(beeTargets);
  }
  refreshBees();

  const _a = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();
  const lightCol = new THREE.Color();
  const _end = new THREE.Vector3();
  function dropPos(u, out) {
    const kEnd = state.leaf > 0.6 ? 1 : GAP_K[0];
    const lenA = 4, lenC = kEnd * 46, end = chuteInto(kEnd, _end), ground = state.leaf > 0.6 ? (state.potWhere === "stand" ? 10 + state.fill * 2 : groundY(P.STAND[0], P.STAND[1]) + 1) : groundY(P.GAP[0], P.GAP[1]) + 5;
    const lenF = Math.max(1, end.y - ground), total = lenA + lenC + lenF, d = u * total;
    if (d < lenA) return out.set(P.TAP[0] - 0.4, P.TAP_H - 1.4 - d, P.TAP[1] + 3.2);
    if (d < lenA + lenC) {
      chuteInto((d - lenA) / 46, out);
      out.y += 1.1;
      return out;
    }
    return out.set(end.x, end.y - (d - lenA - lenC), end.z);
  }
  const dropFront = () => {
    const kEnd = state.leaf > 0.6 ? 1 : GAP_K[0];
    return Math.min(1, state.front / (4 + kEnd * 46 + 8));
  };

  function update(dt, t, lumi) {
    const s = state;
    water.u.uTime.value = t;
    bub.material.uniforms.uTime.value = t;
    s.glowK += ((lumi.glowing ? 1 : 0) - s.glowK) * Math.min(1, dt * 4);
    const fl = 1 + 0.06 * Math.sin(t * 2.3) * Math.sin(t * 5.1);
    combMat.color.setScalar((0.55 + 1.3 * s.honey + 0.6 * s.fest) * fl);
    honeyLight.intensity = (60 + 320 * s.honey + 300 * s.fest) * fl;

    bees.update(dt, t, s);

    budM.scale.setScalar(Math.max(0.01, s.bud));
    stemG.scale.setScalar(Math.max(0.01, s.dandy));
    stemG.rotation.z = Math.sin(t * 1.4) * 0.05 * s.dandy;
    fluffM.visible = s.fluff > 0.02;
    fluffM.scale.setScalar(Math.max(0.01, s.fluff));

    s.millSpeed += (s.millTarget - s.millSpeed) * Math.min(1, dt * (s.millTarget > s.millSpeed ? 1.5 : 0.6));
    s.millKick = Math.max(0, s.millKick - dt);
    s.angle += (s.millSpeed + s.millKick * 2.2) * dt;
    rotorG.rotation.z = -s.angle + (s.brake < 0.5 ? Math.sin(t * 18) * s.millKick * 0.02 : 0);
    brakeG.rotation.z = -1.1 * s.brake;
    brakeG.position.x = mill.hub[0] + 4 + s.brake * 3;
    ropeG.visible = s.rope > 0.02;
    ropeG.scale.y = Math.max(0.01, s.rope);
    hatchG.position.y = hg + s.hatch * 5;
    plateG.position.y = pg + 1 - s.plate * 0.9;

    for (let i = 0; i < 3; i++) {
      const p = s.puffs[i], pm = puffs[i];
      pm.visible = p.s > 0.02 && !p.done;
      pm.position.set(p.x, p.y + Math.sin(t * 1.6 + i * 2) * 1.2 * p.s, p.z);
      pm.scale.setScalar(Math.max(0.01, p.s) * (1 + Math.sin(t * 3 + i) * 0.05 + p.wob * 0.25 * Math.sin(t * 20)));
      pm.rotation.y = t * 0.4 + i;
      p.wob = Math.max(0, p.wob - dt * 1.5);
      puffMat[i].color.setScalar(1.15 + 0.2 * Math.sin(t * 2.4 + i));
      const f = flowers[i], k = s.pf[i];
      f.bud.scale.set(Math.max(0.01, 1 - k), Math.max(0.01, 1 - k * 0.6), Math.max(0.01, 1 - k));
      f.open.scale.setScalar(Math.max(0.01, k));
      s.shake[i] = Math.max(0, s.shake[i] - dt * 1.2);
      f.g.rotation.z = Math.sin(t * 1.2 + i) * 0.03 + Math.sin(t * 24) * s.shake[i] * 0.12;
      f.g.rotation.y = k * Math.sin(t * 0.5 + i) * 0.3;
    }

    gBud.scale.setScalar(Math.max(0.01, 1 - s.glory));
    gOpen.scale.setScalar(Math.max(0.01, s.glory));
    gOpen.rotation.y = t * 0.2;
    for (let i = 0; i < 5; i++) {
      const k = s.sprout[i];
      sprouts[i].visible = k > 0.02;
      sprouts[i].scale.setScalar(Math.max(0.01, k));
      sprouts[i].rotation.z = Math.sin(t * 1.5 + i * 1.7) * 0.06 * k;
      const g = s.ring[i], sp = SPOTS[i];
      s.ring[i] = Math.max(0, g - dt * 0.9);
      _m.compose(_a.set(sp[0], groundY(sp[0], sp[1]) + 2.1, sp[1]), _q.identity(), _s.setScalar(g > 0.01 ? 0.6 + g * 0.6 : 0));
      rings.setMatrixAt(i, _m);
    }
    rings.instanceMatrix.needsUpdate = true;

    tapG.rotation.z = s.tap * Math.PI * 1.5;
    waxM.visible = s.wax > 0.02;
    waxM.scale.set(Math.max(0.01, s.wax), Math.max(0.01, s.wax * (0.7 + 0.3 * s.wax)), Math.max(0.01, s.wax));
    leafG.scale.setScalar(Math.max(0.01, s.leaf));
    leafG.rotation.z = Math.sin(t * 1.3) * 0.015 * s.leaf;

    if (s.flow > 0) {
      s.front += dt * 22 * s.flow;
      const front = dropFront();
      let n = 0;
      for (let i = 0; i < DROPS; i++) {
        dropT[i] = (dropT[i] + dt * 0.22 * s.flow) % 1;
        if (dropT[i] > front) continue;
        dropPos(dropT[i], _a);
        const sc = 0.7 + 0.3 * Math.sin(i * 1.7 + t * 4);
        _m.compose(_a, _q.identity(), _s.setScalar(sc));
        drops.setMatrixAt(n++, _m);
      }
      drops.count = n;
      drops.instanceMatrix.needsUpdate = true;
      if (s.leaf > 0.6 && s.potWhere === "stand" && front >= 1) s.fill = Math.min(1, s.fill + dt * 0.11);
      if (front >= 1 && Math.random() < dt * 3) {
        const e = chuteInto(s.leaf > 0.6 ? 1 : GAP_K[0], _end), gyy = s.leaf > 0.6 ? (s.potWhere === "stand" ? 10 : 1) : groundY(P.GAP[0], P.GAP[1]) + 6;
        fx.glint.emit(e.x + (Math.random() - 0.5) * 2, gyy, e.z + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 8, 10 + Math.random() * 8, (Math.random() - 0.5) * 8, 0.8, 0.6, 0xffc23a);
      }
    } else drops.count = 0;

    potG.position.set(s.pot.x, s.pot.y, s.pot.z);
    potG.rotation.set(0, s.pot.ry, s.pot.rz);
    fillM.visible = s.fill > 0.01;
    fillM.position.y = 2 + s.fill * 5.2;
    fillM.scale.set(0.6 + s.fill * 0.5, 1, 0.6 + s.fill * 0.5);
    hayG.position.set(s.hay.x, groundY(s.hay.x, s.hay.z), s.hay.z);
    s.hay.squash = Math.max(0, s.hay.squash - dt * 2);
    hayG.scale.set(1 + s.hay.squash * 0.15, 1 - s.hay.squash * 0.3, 1 + s.hay.squash * 0.15);

    const want = s.glowK > 0.3 ? Math.atan2(lumi.x - P.SUNFLOWER[0], lumi.y - P.SUNFLOWER[1]) : 0.35 + Math.sin(t * 0.3) * 0.1;
    let dd = want - s.sunTurn;
    while (dd > Math.PI) dd -= Math.PI * 2;
    while (dd < -Math.PI) dd += Math.PI * 2;
    s.sunTurn += dd * Math.min(1, dt * 3);
    sunG.rotation.set(-0.25 + (s.glowK > 0.3 ? 0.1 : 0), s.sunTurn, Math.sin(t * 1.1) * 0.04);

    s.frog = Math.max(0, s.frog - dt * 1.6);
    s.frogT += dt;
    frogG.position.y = WATER_Y + 0.4 + Math.abs(Math.sin(s.frogT * 7)) * 4 * s.frog;
    frogG.rotation.y = Math.sin(t * 0.4) * 0.3;
    frogG.scale.set(1, 1 + Math.sin(t * 3) * 0.04, 1);

    const b = s.bub;
    bub.visible = b.on > 0.02;
    if (bub.visible) {
      bub.position.set(b.x, b.y, b.z);
      const w = 1 + Math.sin(t * 5) * 0.04;
      bub.scale.set(b.s * b.on * w, b.s * b.on / w, b.s * b.on * w);
      bub.material.uniforms.uA.value = b.on;
    }

    for (const k in fx) fx[k].update(dt);
  }

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      bees.gust(lumi.x, lumi.y, f.x, f.y);
      for (let i = 0; i < 3; i++) {
        const p = state.puffs[i];
        if (Math.hypot(p.x - lumi.x, p.z - lumi.y) < 60) p.wob = 1;
      }
      if (Math.hypot(P.HATCH[0] - lumi.x, P.HATCH[1] - lumi.y) < 80) state.millKick = Math.max(state.millKick, 0.8);
      for (let i = 0; i < 3; i++) if (Math.hypot(POLLEN[i].flower[0] - lumi.x, POLLEN[i].flower[1] - lumi.y) < 40) state.shake[i] = Math.max(state.shake[i], 0.4);
      for (let i = 0; i < 6; i++) fx.dust.emit(lumi.x + f.x * (10 + i * 5), 1, lumi.y + f.y * (10 + i * 5), f.x * 40, 6 + Math.random() * 6, f.y * 40, 0.6 + Math.random() * 0.5, 0.7, i % 2 ? 0xffc8dc : 0x9ade70);
    }
    if (id === "song") {
      bees.scatter(lumi.x, lumi.y, 26);
      if (Math.hypot(P.FROG[0] - lumi.x, P.FROG[1] - lumi.y) < 60) {
        state.frog = 1;
        state.frogT = 0;
      }
    }
    if (id === "grow") for (let i = 0; i < 10; i++) {
      const a = Math.random() * 6.28, d = 6 + Math.random() * 18;
      fx.glint.emit(lumi.x + Math.cos(a) * d, 1, lumi.y + Math.sin(a) * d, 0, 8 + Math.random() * 8, 0, 0.9, 0.9, i % 2 ? 0x9ade70 : 0xffd84a);
    }
  }

  return {
    root, state, objects, interact, update, collide, onSkill, bees, fx, refreshBees, flowerTop, chuteAt,
    points: { ...P, HUB: hub, GLORY_Y: gy, SUN_TOP: sunTop, HATCH_Y: hg, PLATE_Y: pg },
  };
}
