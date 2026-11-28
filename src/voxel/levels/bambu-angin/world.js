import * as THREE from "three";
import { rng, pick, windMaterial, makeCollider } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, FLUTES, FLUTE_Z, LEDGE_H, GATE, SLOTS, PAD_START, POND, groundAt, zone } from "./layout.js";
import { buildTerrain, facing } from "./terrain.js";
import { buildBamboo } from "./bamboo.js";
import { buildStatic, buildLanternLight, buildFlute, splitFlute, buildSprout, buildDoor, buildBar, buildPeg, buildPedal, buildBell, buildVine, buildBranch, buildPad, buildBud, buildChimeTubes } from "./props.js";
import { buildKoi, buildBird, cricketGeo, dragonflyGeo } from "./critters.js";
import { buildPond } from "./water.js";
import { mistMaterial, mistPuffs, mistTime } from "./mist.js";
import { makeBubble } from "./bubble.js";
import { pool } from "./particles.js";

const PARTY = [...C.band, 0xffffff, C.blossom[0]];
const lam = (emissive = 0x000000) => new THREE.MeshLambertMaterial({ vertexColors: true, emissive });
const basic = () => new THREE.MeshBasicMaterial({ vertexColors: true });

function mesh(model, mat, { cast = false, cull = false, jitter = 0.06, at = null } = {}) {
  let g = model.geometry(jitter);
  if (cull) g = facing(g, ...(at ?? [0, 0, 0]));
  const m = new THREE.Mesh(g, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1717);
  const propMat = lam(0x14100c), glowM = basic();
  glowM.color.setScalar(1.25);

  const terrain = buildTerrain(r);
  root.add(terrain.mesh);
  const bamboo = buildBamboo(r);
  root.add(bamboo.mesh, bamboo.back, bamboo.fence);

  const st = buildStatic(r);
  root.add(mesh(st.m, propMat, { cast: true, cull: true }), mesh(st.glow, glowM), mesh(st.sway, windMaterial(0.05, 0)));

  const pond = buildPond();
  root.add(pond.surf);

  const gateObj = new THREE.Group();
  {
    const gm = new Vox(1);
    for (let x = GATE.x - 4; x <= GATE.x + 4; x++) gm.set(x, 44, GATE.z + 2, C.jade[(x & 1)]);
    gm.box(GATE.x - 1, 45, GATE.z + 2, 3, 2, 1, C.jade[2]);
    gateObj.add(mesh(gm, glowM));
  }
  root.add(gateObj);

  const doorL = new THREE.Group(), doorR = new THREE.Group();
  doorL.position.set(GATE.x - GATE.r, 8, GATE.z);
  doorR.position.set(GATE.x + GATE.r, 8, GATE.z);
  doorL.add(mesh(buildDoor(1, r), propMat));
  doorR.add(mesh(buildDoor(-1, r), propMat));
  gateObj.add(doorL, doorR);

  const bar = new THREE.Group();
  bar.position.set(GATE.x - 15, 20, GATE.z + 2);
  bar.add(mesh(buildBar(r), propMat));
  root.add(bar);
  const peg = new THREE.Group();
  peg.add(mesh(buildPeg(), propMat));
  root.add(peg);
  const pedal = new THREE.Group();
  pedal.position.set(P.PEDAL[0], 8, P.PEDAL[1]);
  pedal.add(mesh(buildPedal(r), propMat));
  root.add(pedal);

  const bellMats = [0, 1, 2].map(() => lam(0x000000));
  const bells = GATE.bells.map((bx, i) => {
    const g = new THREE.Group();
    g.add(mesh(buildBell(r, i === 1), bellMats[i]));
    g.position.set(bx, GATE.beam - 1, GATE.z + 4);
    root.add(g);
    return g;
  });
  const vine = new THREE.Group();
  vine.add(mesh(buildVine(r), lam(0x101808)));
  vine.position.set(GATE.bells[0], GATE.beam - 1, GATE.z + 5);
  root.add(vine);

  const fluteMats = FLUTES.map(() => lam(0x000000));
  const flutes = FLUTES.map((f, i) => {
    const g = new THREE.Group();
    g.position.set(f.x, LEDGE_H + 1, FLUTE_Z);
    root.add(g);
    return g;
  });
  const segment = new THREE.Group();
  {
    const full = buildFlute(2, r), { stub, top } = splitFlute(full, 13);
    const sm = mesh(stub, fluteMats[2]);
    sm.castShadow = true;
    flutes[2].add(sm);
    segment.add(mesh(top, fluteMats[2]));
    root.add(segment);
    for (const i of [0, 1, 3]) {
      const fm = mesh(buildFlute(i, r), fluteMats[i]);
      fm.castShadow = true;
      flutes[i].add(fm);
    }
  }
  const flute4 = mesh(buildFlute(4, r), fluteMats[4]);
  flutes[4].add(flute4);
  const sprout = mesh(buildSprout(r), lam(0x101808));
  flutes[4].add(sprout);
  const fluteGlow = FLUTES.map((f, i) => new THREE.Color(C.band[i]));

  const lanternMats = [0, 1, 2].map(() => basic());
  const lanterns = [...P.LANTERNS, P.LANTERN_C].map(([x, z], i) => {
    const g = new THREE.Group(), L = buildLanternLight(x, z, r);
    g.add(mesh(L.m, propMat, { cast: true }), mesh(L.glow, lanternMats[i]));
    root.add(g);
    return g;
  });
  const lanternLight = new THREE.PointLight(0xffc070, 0, 110, 1.6);
  lanternLight.position.set(200, 22, 100);
  root.add(lanternLight);
  const gateLight = new THREE.PointLight(0xfff0c0, 0, 140, 1.4);
  gateLight.position.set(GATE.x, 30, GATE.z + 16);
  root.add(gateLight);

  const perch = new THREE.Group();
  {
    const pm = new Vox(1), [px, pz] = P.PERCH;
    pm.box(px, 4, pz, 2, 22, 2, (i, j) => (j % 6 === 5 ? C.bambooNodeOld : C.bambooOld[(i + j) & 1]));
    for (let x = -2; x <= 3; x++) for (let z = -2; z <= 3; z++) if (Math.hypot(x - 0.5, z - 0.5) < 2.8) pm.set(px + x, 4, pz + z, pick(C.stoneDark, r()));
    pm.box(px - 1, 25, pz, 1, 2, 1, C.bambooNodeOld);
    perch.add(mesh(pm, propMat, { cast: true }));
  }
  root.add(perch);
  const branch = new THREE.Group();
  branch.position.set(P.PERCH[0] + 1, 25, P.PERCH[1] + 1);
  branch.add(mesh(buildBranch(r), windMaterial(0.04, 25)));
  branch.scale.setScalar(0.001);
  root.add(branch);

  const chimes = new THREE.Group();
  chimes.position.set(P.CHIMES[0] + 1, 29, P.CHIMES[1] + 1);
  chimes.add(mesh(buildChimeTubes(r), propMat));
  root.add(chimes);

  const padMat = lam(0x081408);
  const pads = [0, 1, 2].map((i) => {
    const g = new THREE.Group();
    g.add(mesh(buildPad(r, i === 2), padMat));
    root.add(g);
    return g;
  });
  const bud = new THREE.Group();
  bud.position.set(P.BUD[0], -1, P.BUD[1]);
  bud.add(mesh(buildBud(r), padMat));
  root.add(bud);

  const koi = buildKoi(root, r);
  const bird = buildBird(root, r);
  const cricket = new THREE.Mesh(cricketGeo(r), lam(0x081408));
  cricket.visible = false;
  root.add(cricket);
  const DF = 3;
  const flies = new THREE.InstancedMesh(dragonflyGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), DF);
  flies.frustumCulled = false;
  root.add(flies);
  const flyP = [0, 1, 2].map((i) => ({ x: 90 + i * 30, z: 130 + i * 6, tx: 100, tz: 130, y: 6 + i * 2, wait: i, yaw: 0 }));

  const bankList = [];
  for (let i = 0; i < 30; i++) bankList.push([4 + r() * 232, 6 + r() * 22, 30 + r() * 74, 42 + r() * 34, pick([0xffffff, 0xf8f4f0, 0xfff6ec, 0xf0f4f4], r())]);
  for (let i = 0; i < 6; i++) bankList.push([10 + i * 44, 10 + r() * 6, 100 + r() * 6, 46 + r() * 14, 0xffffff]);
  const bankMat = mistMaterial({ opacity: 0.82, breathe: 0.07 });
  const bank = mistPuffs(bankList, bankMat);
  const thList = [];
  for (let i = 0; i < 9; i++) thList.push([184 + r() * 54, 10 + r() * 16, 62 + r() * 30, 26 + r() * 16, pick([0xe8eef4, 0xf0f0f4, 0xdde6f0], r())]);
  const thMat = mistMaterial({ opacity: 0.7, breathe: 0.08 });
  const thick = mistPuffs(thList, thMat);
  root.add(bank, thick);

  const bubbles = { water: makeBubble(4.2), bell: makeBubble(6.5) };
  for (const b of Object.values(bubbles)) root.add(b.group);
  const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(2.6, 1), new THREE.MeshBasicMaterial({ color: 0x7adcf0 }));
  bubbles.water.group.add(blob);

  const fx = {
    spark: pool(root, 110, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -2, drag: 0.97, spin: 5, fadeIn: 0.08 }),
    drop: pool(root, 60, new THREE.MeshBasicMaterial({ color: 0xbfeaff }), { gravity: 60, drag: 0.99, spin: 0, fadeIn: 0.05 }),
    puff: pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x403a34, transparent: true, opacity: 0.8, depthWrite: false }), { grow: 1.6, drag: 0.94, spin: 0.6, fadeIn: 0.1 }),
    leaf: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x182008 }), { gravity: 2, drag: 0.99, spin: 2.2, fadeIn: 0.1 }),
  };
  fx.spark.mesh.material.color.setScalar(2);

  const state = {
    mist: 0, thicket: 0, calm: 0, bud: 0, budPad: 0,
    pads: [
      { x: PAD_START[0][0], z: PAD_START[0][1], slot: -1, on: 1, wob: 0, spin: 0.3 },
      { x: PAD_START[1][0], z: PAD_START[1][1], slot: -1, on: 1, wob: 0, spin: -0.2 },
      { x: P.BUD[0], z: P.BUD[1], slot: -1, on: 0, wob: 0, spin: 0.1 },
    ],
    cricket: { where: "flute", x: FLUTES[1].x, y: LEDGE_H + 5, z: FLUTE_Z + 2, hop: 0, yaw: 0 },
    water: "spout", wet: 0, shoot: 0,
    seg: { where: "isle", x: P.PEBBLE_ISLE[0] - 9, y: 2.6, z: P.PEBBLE_ISLE[1] - 3, rx: 0, rz: -Math.PI / 2 },
    bell: { where: "pond", x: P.BELL_GLINT[0], y: -4, z: P.BELL_GLINT[1] },
    bub: { water: { on: 0, x: 0, y: 0, z: 0 }, bell: { on: 0, x: 0, y: 0, z: 0 } },
    vine: 0, bar: 0, pedal: 0, peg: 0, doors: 0,
    lit: [0, 0, 0],
    bird: { show: 0, x: P.BIRD_HOME[0], y: P.BIRD_HOME[2], z: P.BIRD_HOME[1], yaw: 0.6, fly: 0, sing: 0, wait: 0, hop: 0 },
    branch: 0,
    notes: [0, 0, 0, 0, 0], ring: [0, 0, 0], chime: 0, progress: 0,
    dawn: 0, celebrate: 0, koiJoy: 0,
  };

  const mistWall = { box: [0, 94, 240, 102] };
  const obstacles = [
    mistWall,
    { box: [92, 28, 148, 40] },
    { box: [188, 60, 238, 82] },
    ...FLUTES.map((f) => ({ x: f.x, z: FLUTE_Z, r: 4 })),
    ...[...P.LANTERNS, P.LANTERN_C, P.TOCK].map(([x, z]) => ({ x, z, r: 5 })),
    { x: P.PERCH[0], z: P.PERCH[1], r: 3 },
    { x: P.CHIMES[0] - 6, z: P.CHIMES[1], r: 2.5 }, { x: P.CHIMES[0] + 8, z: P.CHIMES[1], r: 2.5 },
    { x: 64, z: 46, r: 3 }, { x: 182, z: 46, r: 3 }, { x: 214, z: 120, r: 3 },
    { x: P.SPOUT[0], z: P.SPOUT[1], r: 6 },
    ...bamboo.cols,
  ];
  const collide = makeCollider(obstacles);

  const objects = {
    flute0: flutes[0], flute1: flutes[1], flute2: flutes[2], flute3: flutes[3], flute4: flutes[4],
    spout: null, perch, lanternA: lanterns[0], lanternB: lanterns[1], lanternC: lanterns[2],
    bird: bird.group, thicket: null, gate: gateObj, peg, pedal, bud, chimes, glint: null, koi: pond.surf,
  };
  const interact = [
    ...FLUTES.map((f, i) => ({ tag: `flute${i}`, x: f.x, y: FLUTE_Z + 14, r: 8 })),
    { tag: "spout", x: P.SPOUT[0], y: P.SPOUT[1] + 9, r: 10 },
    { tag: "perch", get x() { return state.branch >= 1 && state.bird.show > 0.5 && Math.hypot(state.bird.x - P.PERCH[0], state.bird.z - P.PERCH[1]) < 12 ? -999 : P.PERCH[0]; }, y: P.PERCH[1] + 9, r: 10 },
    { tag: "lanternA", x: P.LANTERNS[0][0], y: P.LANTERNS[0][1] + 7, r: 11 },
    { tag: "lanternB", x: P.LANTERNS[1][0], y: P.LANTERNS[1][1] + 7, r: 11 },
    { tag: "lanternC", x: P.LANTERN_C[0], y: P.LANTERN_C[1] + 7, r: 11 },
    { tag: "bird", get x() { return state.bird.show > 0.5 ? state.bird.x : -999; }, get y() { return state.bird.z + 10; }, r: 12 },
    { tag: "thicket", get x() { return state.bird.show > 0.5 ? -999 : 204; }, y: 96, r: 12 },
    { tag: "gate", x: GATE.x, y: 50, r: 14 },
    { tag: "peg", x: 140, y: 47, r: 8 },
    { tag: "pedal", x: P.PEDAL[0], y: P.PEDAL[1] + 6, r: 9 },
    { tag: "bud", x: P.BUD[0], y: P.BUD[1] + 4, r: 9 },
    { tag: "chimes", x: P.CHIMES[0], y: P.CHIMES[1] + 6, r: 10 },
    { tag: "glint", get x() { return state.bell.where === "pond" ? P.BELL_GLINT[0] : -999; }, y: P.BELL_GLINT[1] + 3, r: 9 },
    { tag: "koi", x: 106, y: 128, r: 12 },
  ];

  const o = new THREE.Object3D(), q = new THREE.Quaternion(), e = new THREE.Euler(), va = new THREE.Vector3();
  const off = new THREE.Color(0x35302a), on = new THREE.Color(0xffffff);
  let dripCd = 0, sparkCd = 0, flyCd = 0;

  function placeBubble(b, s, t) {
    b.group.visible = s.on > 0.01;
    if (!b.group.visible) return;
    b.group.position.set(s.x, s.y, s.z);
    const w = Math.sin(t * 4.1) * 0.03;
    b.group.scale.set(s.on * (1 + w), s.on * (1 - w), s.on * (1 + w));
  }

  function update(dt, t, lumi) {
    const s = state;
    mistTime.value = t;
    pond.update(t);
    const pu = pond.mat.uniforms;
    pu.uRough.value = 1 - s.calm;
    const placed = (s.pads[0].slot >= 0 ? 1 : 0) + (s.pads[1].slot >= 0 ? 1 : 0) + (s.pads[2].slot >= 0 ? 1 : 0);
    pu.uSlot.value = s.calm > 0.5 && placed < 3 ? 1 : 0;
    pu.uGlint.value = s.bell.where === "pond" ? 1 : 0;
    pu.uSun.value = s.dawn;
    bankMat.uniforms.uFade.value = 1 - 0.86 * s.mist - 0.1 * s.dawn;
    thMat.uniforms.uFade.value = (1 - s.thicket) * (1 - 0.3 * s.mist);
    mistWall.off = s.mist >= 1;

    for (let i = 0; i < 3; i++) {
      const p = s.pads[i], g = pads[i];
      g.visible = p.on > 0.01;
      if (!g.visible) continue;
      p.wob = Math.max(0, p.wob - dt * 1.5);
      if (p.slot < 0) {
        p.spin += dt * 0.1 * (1 + (1 - s.calm) * 2);
      }
      g.position.set(p.x + Math.sin(t * 9) * p.wob * 1.5, -0.9 + Math.sin(t * 1.4 + i * 2) * 0.12, p.z);
      g.rotation.y = p.spin;
      g.scale.setScalar(p.on);
    }
    bud.visible = s.bud < 1;
    bud.scale.set(1 - s.bud * 0.8, 1 + Math.sin(t * 2) * 0.03 - s.bud * 0.8, 1 - s.bud * 0.8);

    const frisky = 1 - s.calm;
    for (let i = 0; i < koi.fish.length; i++) {
      const f = koi.fish[i];
      f.a += dt * f.sp * (1 + frisky * 1.6 + s.koiJoy);
      const ox = POND.x + f.ox + Math.cos(f.a) * f.rx, oz = POND.z + f.oz + Math.sin(f.a) * f.rz;
      const nx = POND.x + f.ox + Math.cos(f.a + 0.05) * f.rx, nz = POND.z + f.oz + Math.sin(f.a + 0.05) * f.rz;
      f.yaw = Math.atan2(-(nz - oz), nx - ox);
      if (f.jump > 0) f.jump = Math.max(0, f.jump - dt * 1.4);
      else if ((frisky > 0.5 || s.koiJoy > 0) && Math.random() < dt * (0.12 + s.koiJoy * 0.6)) {
        f.jump = 1;
        for (let k = 0; k < 6; k++) fx.drop.emit(ox, 0, oz, (Math.random() - 0.5) * 14, 14 + Math.random() * 8, (Math.random() - 0.5) * 14, 0.5 + Math.random() * 0.4, 0.6, 0xd8f4ff);
      }
      const jy = f.jump > 0 ? Math.sin((1 - f.jump) * Math.PI) * 7 : 0;
      f.x = ox;
      f.z = oz;
      const sw = Math.sin(t * (6 + frisky * 6) + f.p);
      e.set(0, f.yaw + sw * 0.12, f.jump > 0 ? Math.cos((1 - f.jump) * Math.PI) * 0.6 : 0);
      q.setFromEuler(e);
      o.position.set(ox, -0.5 + jy, oz);
      o.quaternion.copy(q);
      o.scale.setScalar(f.s);
      o.updateMatrix();
      koi.body.setMatrixAt(i, o.matrix);
      va.set(-4 * f.s, 0, 0).applyQuaternion(q);
      o.position.set(ox + va.x, -0.5 + jy, oz + va.z);
      e.set(0, f.yaw + sw * 0.6, 0);
      o.quaternion.setFromEuler(e);
      o.updateMatrix();
      koi.tail.setMatrixAt(i, o.matrix);
    }
    koi.body.instanceMatrix.needsUpdate = true;
    koi.tail.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < 5; i++) {
      s.notes[i] = Math.max(0, s.notes[i] - dt * 1.4);
      const k = s.notes[i];
      fluteMats[i].emissive.copy(fluteGlow[i]).multiplyScalar(k * 0.55 + s.celebrate * 0.25 * (0.5 + 0.5 * Math.sin(t * 3 + i)));
      flutes[i].scale.set(1 + k * 0.08, 1 + k * 0.04, 1 + k * 0.08);
    }
    const sh = s.shoot;
    flute4.visible = sh > 0.01;
    flute4.scale.set(1, Math.max(0.01, sh), 1);
    sprout.visible = sh < 0.35;
    sprout.scale.setScalar(1 - sh * 2);
    sprout.rotation.y = Math.sin(t * 1.3) * 0.1 + s.wet * Math.sin(t * 6) * 0.05;

    const sg = s.seg;
    segment.position.set(sg.x, sg.y, sg.z);
    segment.rotation.set(sg.rx, 0, sg.rz);

    const cr = s.cricket;
    cricket.visible = cr.where !== "flute";
    if (cricket.visible) {
      cr.hop = Math.max(0, cr.hop - dt * 2);
      cricket.position.set(cr.x, cr.y + Math.sin(cr.hop * Math.PI) * 3, cr.z);
      cricket.rotation.y = cr.yaw;
    }

    const W = s.bub.water;
    if (s.water === "lumi") {
      va.set(lumi.x + 5, 20 + Math.sin(t * 3.1) * 0.8, lumi.y + 5);
      W.x += (va.x - W.x) * Math.min(1, dt * 8);
      W.y += (va.y - W.y) * Math.min(1, dt * 8);
      W.z += (va.z - W.z) * Math.min(1, dt * 8);
    }
    blob.rotation.set(t * 0.7, t * 1.1, 0);
    const B = s.bub.bell, bl = s.bell;
    if (bl.where === "lumi") {
      va.set(lumi.x - 6, 21 + Math.sin(t * 2.7) * 0.8, lumi.y + 5);
      bl.x += (va.x - bl.x) * Math.min(1, dt * 7);
      bl.y += (va.y - bl.y) * Math.min(1, dt * 7);
      bl.z += (va.z - bl.z) * Math.min(1, dt * 7);
    }
    if (bl.where === "lumi" || bl.where === "bubble") {
      B.x = bl.x;
      B.y = bl.y - 5;
      B.z = bl.z;
    }
    placeBubble(bubbles.water, W, t);
    placeBubble(bubbles.bell, B, t);

    for (let i = 0; i < 3; i++) {
      const g = bells[i];
      s.ring[i] = Math.max(0, s.ring[i] - dt * 0.5);
      const sw = s.ring[i] + s.celebrate * 0.25 + 0.04;
      if (i === 1 && bl.where !== "hung") {
        g.visible = bl.where !== "pond";
        g.position.set(bl.x, bl.y, bl.z);
        g.rotation.set(Math.sin(t * 1.3) * 0.2, t * 0.6, Math.sin(t * 1.7) * 0.15);
      } else {
        g.visible = true;
        if (i === 1) g.position.set(GATE.bells[1], GATE.beam - 1, GATE.z + 4);
        const tangled = i === 0 && s.vine < 1;
        g.rotation.set(Math.sin(t * 4.5 + i) * 0.35 * sw * (tangled ? 0.1 : 1), 0, Math.sin(t * 3.2 + i * 2) * 0.25 * sw * (tangled ? 0.1 : 1));
      }
      bellMats[i].emissive.setRGB(0.5 * s.ring[i] + s.celebrate * 0.15, 0.4 * s.ring[i] + s.celebrate * 0.12, 0.15 * s.ring[i]);
    }
    vine.visible = s.vine < 0.999;
    if (vine.visible) {
      vine.position.set(GATE.bells[0], GATE.beam - 1 - s.vine * 26, GATE.z + 5 + s.vine * 8);
      vine.rotation.set(s.vine * 1.4, 0, s.vine * 0.8 + Math.sin(t * 1.2) * 0.04);
      vine.scale.setScalar(Math.max(0.01, 1 - Math.max(0, s.vine - 0.6) * 2.5));
    }

    doorL.rotation.y = s.doors * 1.35;
    doorR.rotation.y = -s.doors * 1.35;
    bar.rotation.z = s.bar * 1.45 + s.pedal * 0.06 * (1 - s.bar);
    bar.visible = s.doors < 0.2 || s.bar > 0;
    peg.position.set(GATE.x + 16, 20.5 - s.peg * 10.5 + Math.sin(s.peg * Math.PI) * 4, GATE.z + 2 + s.peg * 8);
    peg.rotation.set(s.peg * 2.5, 0, s.peg * 1.2);
    pedal.position.y = 8 - s.pedal * 1.3;

    for (let i = 0; i < 3; i++) {
      const lit = s.lit[i];
      lanternMats[i].color.copy(off).lerp(on, lit).multiplyScalar(0.5 + lit * (0.85 + 0.08 * Math.sin(t * 7.3 + i * 2) + 0.06 * Math.sin(t * 13 + i)));
    }
    lanternLight.intensity = (s.lit[0] + s.lit[1]) * 180 * (0.9 + 0.1 * Math.sin(t * 7));
    gateLight.intensity = 260 * Math.max(s.ring[0], s.ring[1], s.ring[2]) + 500 * s.celebrate;

    const b = s.bird;
    bird.group.visible = b.show > 0.02;
    if (bird.group.visible) {
      b.hop = Math.max(0, b.hop - dt * 2.5);
      const bob = b.fly > 0 ? Math.sin(t * 8) * 0.8 : Math.abs(Math.sin(b.hop * Math.PI)) * 2;
      bird.group.position.set(b.x, b.y + bob, b.z);
      bird.group.rotation.set(0, b.yaw, 0);
      bird.group.scale.setScalar(0.9 * b.show);
      const singing = b.sing > 0;
      bird.head.rotation.set(singing ? Math.sin(t * 14) * 0.15 : 0, 0, singing ? 0.35 + Math.sin(t * 9) * 0.1 : Math.sin(t * 0.9) * 0.15);
      const flap = b.fly > 0 ? Math.sin(t * 30) * 1.1 : singing ? Math.sin(t * 6) * 0.2 - 0.1 : -0.05;
      for (let i = 0; i < 2; i++) {
        const sd = i === 0 ? 1 : -1;
        o.position.set(0.5, 2.6, sd * 1.4);
        o.rotation.set(sd * (0.2 + flap), 0, 0);
        o.scale.set(1, 1, sd);
        o.updateMatrix();
        bird.wings.setMatrixAt(i, o.matrix);
      }
      bird.wings.instanceMatrix.needsUpdate = true;
    }
    branch.scale.setScalar(Math.max(0.001, s.branch));

    s.chime = Math.max(0, s.chime - dt * 0.35);
    chimes.rotation.set(Math.sin(t * 5.2) * 0.3 * s.chime + Math.sin(t * 0.8) * 0.03, 0, Math.sin(t * 3.7) * 0.25 * s.chime);

    flyCd -= dt;
    for (let i = 0; i < DF; i++) {
      const f = flyP[i];
      f.wait -= dt;
      if (f.wait <= 0) {
        f.wait = 1 + Math.random() * 2.5;
        f.tx = POND.x - 30 + Math.random() * 60;
        f.tz = POND.z - 12 + Math.random() * 24;
      }
      const dx = f.tx - f.x, dz = f.tz - f.z;
      f.x += dx * Math.min(1, dt * 2.2);
      f.z += dz * Math.min(1, dt * 2.2);
      if (Math.abs(dx) + Math.abs(dz) > 1) f.yaw = Math.atan2(-dz, dx);
      o.position.set(f.x, f.y + Math.sin(t * 3 + i) * 1.2, f.z);
      o.rotation.set(0, f.yaw, 0);
      o.scale.set(0.6, 0.6, 0.6 * (0.6 + 0.4 * Math.abs(Math.sin(t * 40 + i))));
      o.updateMatrix();
      flies.setMatrixAt(i, o.matrix);
    }
    flies.instanceMatrix.needsUpdate = true;

    dripCd -= dt;
    if (dripCd < 0) {
      dripCd = s.water === "spout" ? 0.35 : 0.5;
      fx.drop.emit(P.SPOUT[0] + 0.5, 14.6, P.SPOUT[1] - 0.5, 0, -2, 0, 0.5, 0.35, 0xbfeaff);
    }
    if (s.celebrate > 0) {
      sparkCd -= dt;
      if (sparkCd < 0) {
        sparkCd = 0.07;
        fx.spark.emit(20 + Math.random() * 200, 20 + Math.random() * 40, 30 + Math.random() * 120, (Math.random() - 0.5) * 6, -1 + Math.random() * 5, (Math.random() - 0.5) * 6, 0.7 + Math.random() * 0.6, 1.4, pick(PARTY, Math.random()));
      }
    }
    fx.spark.update(dt);
    fx.drop.update(dt);
    fx.puff.update(dt);
    fx.leaf.update(dt);
  }

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (let i = 0; i < 9; i++) {
        const k = 4 + Math.random() * 30;
        fx.puff.emit(lumi.x + f.x * k, 14 + (Math.random() - 0.5) * 6, lumi.y + f.y * k, f.x * (40 + Math.random() * 30), (Math.random() - 0.3) * 6, f.y * (40 + Math.random() * 30), 1.2 + Math.random() * 1.4, 0.7 + Math.random() * 0.4, 0xffffff);
      }
      for (let i = 0; i < 6; i++) fx.leaf.emit(lumi.x + f.x * 10 + (Math.random() - 0.5) * 10, 10 + Math.random() * 10, lumi.y + f.y * 10, f.x * 50, 6 + Math.random() * 6, f.y * 50, 0.8 + Math.random() * 0.5, 2, pick(C.leaf, Math.random()));
      if (Math.hypot(lumi.x - P.CHIMES[0], lumi.y - P.CHIMES[1]) < 70) state.chime = 1;
    } else if (id === "grow") {
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2, rr = 8 + Math.random() * 16;
        const gx = lumi.x + Math.cos(a) * rr, gz = lumi.y + Math.sin(a) * rr;
        fx.spark.emit(gx, groundAt(gx, gz) + 2, gz, 0, 8 + Math.random() * 8, 0, 0.6 + Math.random() * 0.5, 0.9 + Math.random() * 0.5, pick([C.leafHi[0], C.blossom[0], 0xfff2a0, C.lotus[0]], Math.random()));
      }
    } else if (id === "bubble") {
      for (let i = 0; i < 6; i++) fx.spark.emit(lumi.x + f.x * 8, 18 + (Math.random() - 0.5) * 6, lumi.y + f.y * 8, f.x * 10, 6 + Math.random() * 6, f.y * 10, 0.6, 1.2, pick([0xd8f4ff, 0xffe0f4, 0xf0e8ff], Math.random()));
    } else if (id === "song") {
      for (let i = 0; i < 8; i++) fx.spark.emit(lumi.x + (Math.random() - 0.5) * 14, 22 + Math.random() * 6, lumi.y + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, 8 + Math.random() * 6, (Math.random() - 0.5) * 4, 0.7, 1.6, pick([0xfff2a0, 0xffd0ec, 0xc8f0ff], Math.random()));
    }
  }

  const groundOf = (x, z) => groundAt(x, z);
  return {
    root, state, objects, interact, update, collide, onSkill, fx, groundAt: groundOf, zone,
    points: { ...P, SLOTS, FLUTES, FLUTE_Z, GATE, LEDGE_H },
  };
}
