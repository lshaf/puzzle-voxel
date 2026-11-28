import * as THREE from "three";
import { rng, pick, windMaterial, makeCollider } from "../../kit.js";
import { Vox } from "./vox.js";
import { Pebble } from "../../../actors/cast.js";
import { PebbleModel } from "../../chars/pebble.js";
import { C } from "./palette.js";
import { P, CLOUDS, DRIFT, PEBBLE_TRACK, CLAPPER_TRACK, RAIN_TRACK, WALL, H, topAt } from "./layout.js";
import { buildClouds } from "./clouds.js";
import { buildCastle, buildGateLeaf, buildPlate, buildBell } from "./castle.js";
import { buildProps, buildSheep, buildClapper, buildBean, buildRainCloud, buildKite, buildBird } from "./props.js";
import { buildBeanstalk } from "./beanstalk.js";
import { makeBubble } from "./bubble.js";
import { pool } from "./particles.js";

const FAKE_LIB = {
  "mouse-idle": { frames: 8, fps: 8, loop: true },
  "mouse-walk": { frames: 8, fps: 12, loop: true },
  "mouse-push": { frames: 8, fps: 10, loop: true },
};

const basic = () => new THREE.MeshBasicMaterial({ vertexColors: true });
const flat = (model, mat, jitter = 0) => {
  const m = new THREE.Mesh(model.geometry(jitter), mat);
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
};
const solid = (model, mat, shadow = true) => {
  const m = model.mesh(mat);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(2024);
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  const softLambert = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1c1018 });

  const clouds = buildClouds(root);

  const castle = buildCastle();
  const windowMat = basic(), starMat = basic(), deepMat = basic();
  windowMat.color.setScalar(1.15);
  starMat.color.setScalar(1.3);
  root.add(solid(castle.m, softLambert), flat(castle.glow, windowMat));
  const flags = solid(castle.flags, windMaterial(0.045, 53), false);
  root.add(flags);

  const leafL = new THREE.Group(), leafR = new THREE.Group();
  leafL.position.set(WALL.gate0, 2, WALL.z + 1);
  leafR.position.set(WALL.gate1, 2, WALL.z + 1);
  leafL.add(solid(buildGateLeaf(1), lambert, false));
  leafR.add(solid(buildGateLeaf(-1), lambert, false));
  const gate = new THREE.Group();
  gate.add(leafL, leafR);
  root.add(gate);
  const plate = new THREE.Group();
  const pm = buildPlate().mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a00 }));
  pm.castShadow = false;
  plate.add(pm);
  plate.position.set(P.PLATE[0], 2, P.PLATE[1]);
  root.add(plate);

  const bell = new THREE.Group();
  bell.position.set(P.BELL[0], P.BELL[2] + 5, P.BELL[1]);
  const bellMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
  const bm = buildBell().mesh(bellMat);
  bm.castShadow = false;
  bell.add(bm);
  root.add(bell);
  const bellLight = new THREE.PointLight(0xffd890, 0, 120, 1.5);
  bellLight.position.set(P.BELL[0], P.BELL[2] + 2, P.BELL[1] + 6);
  root.add(bellLight);

  const props = buildProps();
  root.add(solid(props.m, softLambert), flat(props.glow, starMat), flat(props.deep, deepMat));
  root.add(solid(props.sway, windMaterial(0.08, 0), false));

  const sheepGeo = buildSheep(), sheepMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x18101c });
  const sheep = P.SHEEP.map(([x, z], i) => {
    const g = new THREE.Group(), body = new THREE.Mesh(sheepGeo.body, sheepMat), head = new THREE.Mesh(sheepGeo.head, sheepMat);
    body.castShadow = true;
    head.castShadow = false;
    head.position.set(4.6, 4.4, 0);
    g.add(body, head);
    g.scale.setScalar(1);
    const base = topAt(x, z) ?? 0;
    g.position.set(x, base, z);
    g.rotation.y = [0.6, -2.6, 2.2][i];
    root.add(g);
    return { g, head, x, z, base, yaw: g.rotation.y, lift: 0, bubble: 0, giggle: 0, ruffle: 0, p: i * 2.3, hop: 0 };
  });

  const kiteMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x201420, side: THREE.DoubleSide });
  const kites = P.KITES.map(([x, z], i) => {
    const g = new THREE.Group();
    g.add(flat(buildKite(C.kite[i * 2], r), kiteMat, 0.02));
    root.add(g);
    const base = topAt(x, z) ?? 0;
    return { g, post: new THREE.Vector3(x, base + 9, z), at: new THREE.Vector3(x + [-10, 26, 20][i], [46, 50, 50][i], z - [52, 30, -4][i]), spin: 0, p: i * 1.9 };
  });
  {
    const km = new Vox(1);
    for (const [x, z] of P.KITES) {
      const t = topAt(x, z) ?? 0;
      km.box(x, t, z, 1, 9, 1, (i, j) => (j === 8 ? C.gold[2] : pick(C.wood, r())));
      km.box(x - 1, t + 3, z, 3, 1, 1, C.rope);
    }
    root.add(solid(km, lambert, false));
  }
  const SEG = 10, KT = 5;
  const strings = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x302020 }), kites.length * SEG);
  const tails = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 1.2, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), kites.length * KT);
  strings.frustumCulled = tails.frustumCulled = false;
  strings.castShadow = tails.castShadow = false;
  for (let i = 0; i < kites.length * KT; i++) tails.setColorAt(i, new THREE.Color(C.kite[(i + 1) % C.kite.length]).multiplyScalar(0.95));
  root.add(strings, tails);

  const stalk = buildBeanstalk();
  root.add(stalk.group);
  const stalkLight = new THREE.PointLight(0xfff0a0, 0, 90, 1.5);
  stalkLight.position.set(P.POT[0] - 4, 32, P.POT[1] - 4);
  root.add(stalkLight);

  const bubbles = { pebble: makeBubble(9.5), clapper: makeBubble(7), bean: makeBubble(3.6), sheep: makeBubble(8) };
  for (const b of Object.values(bubbles)) root.add(b.group);

  const clapper = new THREE.Group();
  const cm = buildClapper().mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a00 }));
  cm.position.y = -3;
  clapper.add(cm);
  root.add(clapper);

  const bean = new THREE.Group();
  const beanMat = basic();
  beanMat.color.setScalar(1.3);
  bean.add(flat(buildBean(), beanMat));
  bean.visible = false;
  root.add(bean);

  const rain = new THREE.Group();
  const rainMesh = buildRainCloud().mesh(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x241c34 }));
  rainMesh.castShadow = false;
  rain.add(rainMesh);
  root.add(rain);

  const BIRDS = 5;
  const birds = new THREE.InstancedMesh(buildBird(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x302838 }), BIRDS);
  birds.frustumCulled = false;
  birds.castShadow = false;
  birds.count = 0;
  root.add(birds);
  const birdHome = stalk.steps.slice(1, 1 + BIRDS).map((S, i) => S.p.clone().add(new THREE.Vector3(0, 1.6, 0)));
  const birdSky = birdHome.map((h, i) => new THREE.Vector3(h.x + 60 + i * 25, h.y + 60 + i * 8, h.z - 80 + i * 20));
  const bellRope = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.8), new THREE.MeshLambertMaterial({ color: C.rope }));
  bellRope.castShadow = false;
  root.add(bellRope);
  const tassel = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.4, 1.8), new THREE.MeshLambertMaterial({ color: C.pink, emissive: 0x401020 }));
  root.add(tassel);

  const mouse = new Pebble(FAKE_LIB);
  Object.assign(mouse, { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [24, 36, 28, 40], scripted: false });
  const mouseM = new PebbleModel(mouse);
  root.add(mouseM.root);

  const fx = {
    spark: pool(root, 90, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.08 }),
    drop: pool(root, 50, new THREE.MeshBasicMaterial({ color: 0xbfe6ff }), { gravity: 60, drag: 0.99, spin: 0, fadeIn: 0.05 }),
    puff: pool(root, 50, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x403038, transparent: true, opacity: 0.85, depthWrite: false }), { grow: 1.4, drag: 0.94, spin: 0.6, fadeIn: 0.1 }),
  };
  fx.spark.mesh.material.color.setScalar(2.2);

  const state = {
    mouse, lift: null, celebrate: 0,
    bub: { pebble: { on: 0, x: 0, y: 0, z: 0 }, clapper: { on: 0, x: 0, y: 0, z: 0 }, bean: { on: 0, x: 0, y: 0, z: 0 }, sheep: { on: 0, x: 0, y: 0, z: 0 } },
    drift: { x: DRIFT.track[0][0], z: DRIFT.track[0][1], i: 0, bob: 0, wob: 0, docked: false },
    gate: 0, plate: 0, birds: { land: 0, flee: 0 },
    bean: { where: "well", x: P.WELL[0], y: 2, z: P.WELL[1] },
    rain: { x: RAIN_TRACK[0][0], z: RAIN_TRACK[0][1], i: 0, raining: 0, wob: 0 },
    wet: 0, grow: 0, bloom: 0,
    clapper: { where: "far", x: CLAPPER_TRACK[0][0], y: (topAt(...CLAPPER_TRACK[0]) ?? 0) + 4, z: CLAPPER_TRACK[0][1], rot: 0.9, i: 0 },
    swing: 0, ring: 0, rise: 0, rainbow: 0, lantern: 0, tug: 0,
    sheep,
  };

  const obstacles = [
    { box: [184, 11, 224, 41] }, { box: [153, 17, 167, 31] },
    { x: P.TOCK_TURRET[0], z: P.TOCK_TURRET[1], r: 5.5 },
    { x: P.WELL[0], z: P.WELL[1], r: 7 },
    ...[[-18, -13], [17, -13], [-18, 12], [17, 12]].map(([dx, dz]) => ({ x: P.KEEP[0] + dx, z: P.KEEP[1] + dz, r: 5 })),
    ...P.LANTERNS.map(([x, z]) => ({ x, z, r: 2 })),
  ];
  const collide = makeCollider(obstacles);

  const wellMesh = solid(props.well, softLambert), potMesh = solid(props.pot, softLambert);
  root.add(wellMesh, potMesh);
  const objects = { well: wellMesh, drift: clouds.drift, gate, plate, pot: potMesh, raincloud: rain, clapper, bell, pebble: mouseM.root, castle: null, kite: kites[0].g };
  sheep.forEach((s, i) => (objects[`sheep${i}`] = s.g));

  const interact = [
    { tag: "pebble", get x() { return mouse.x; }, get y() { return mouse.y + 2; }, r: 16 },
    { tag: "well", x: P.WELL[0], y: P.WELL[1] + 6, r: 18 },
    { tag: "plate", x: P.PLATE[0], y: P.PLATE[1] + 4, r: 13 },
    { tag: "drift", get x() { return state.drift.x; }, get y() { return state.drift.z; }, r: 16 },
    { tag: "gate", x: (WALL.gate0 + WALL.gate1) / 2 + 4, y: WALL.z + 8, r: 16 },
    { tag: "pot", x: P.POT[0], y: P.POT[1] + 6, r: 15 },
    { tag: "raincloud", get x() { return state.rain.x; }, get y() { return state.rain.z + 4; }, r: 14 },
    { tag: "clapper", get x() { return state.clapper.x; }, get y() { return state.clapper.z + 3; }, r: 15 },
    { tag: "bell", x: P.ROPE[0], y: P.ROPE[1], r: 15 },
    { tag: "castle", x: P.KEEP[0], y: P.KEEP[1] + 20, r: 14 },
    { tag: "kite", x: P.KITES[0][0], y: P.KITES[0][1], r: 12 },
    ...sheep.map((s, i) => ({ tag: `sheep${i}`, get x() { return s.x; }, get y() { return s.z + 2; }, r: 13 })),
  ];

  const o = new THREE.Object3D(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
  const BELL_TOP = new THREE.Vector3(P.BELL[0] - 3, P.BELL[2] + 3, P.BELL[1] + 3);
  const ground = { x: DRIFT.track[0][0], z: DRIFT.track[0][1], y: 0 }, q = new THREE.Quaternion(), eu = new THREE.Euler();
  let kiteCd = 0, dropCd = 0, sparkCd = 0;
  const groundAt = (x, z) => topAt(x, z, ground);

  function placeBirds(t) {
    const B = state.birds;
    if (B.land <= 0 || B.flee >= 1) {
      birds.count = 0;
      return;
    }
    birds.count = BIRDS;
    for (let i = 0; i < BIRDS; i++) {
      const h = birdHome[i], sky = birdSky[i];
      const land = Math.min(1, Math.max(0, B.land * 1.6 - i * 0.12)), flee = Math.min(1, Math.max(0, B.flee * 1.5 - i * 0.1));
      const k = land * (1 - flee);
      va.lerpVectors(sky, h, 1 - (1 - k) * (1 - k));
      const flying = k < 0.999;
      va.y += flying ? Math.sin(t * 9 + i) * 0.8 : Math.abs(Math.sin(t * 1.3 + i * 1.7)) * 0.4;
      eu.set(0, flying ? (flee > 0 ? -0.6 : 2.4) : Math.sin(t * 0.7 + i) * 0.8 + i, flying ? 0 : Math.sin(t * 2 + i) * 0.08);
      q.setFromEuler(eu);
      const flap = flying ? 0.35 + 0.65 * Math.abs(Math.sin(t * 16 + i)) : 0.55 + 0.04 * Math.sin(t * 3 + i);
      o.position.copy(va);
      o.quaternion.copy(q);
      o.scale.set(1.5, 1.5 * flap, 1.5);
      o.updateMatrix();
      birds.setMatrixAt(i, o.matrix);
    }
    birds.instanceMatrix.needsUpdate = true;
  }

  const ropeA = new THREE.Vector3(), ropeB = new THREE.Vector3();
  function placeBubble(b, s, t) {
    const vis = s.on > 0.01;
    b.group.visible = vis;
    if (!vis) return;
    b.group.position.set(s.x, s.y, s.z);
    const w = Math.sin(t * 4.1) * 0.03;
    b.group.scale.set(s.on * (1 + w), s.on * (1 - w), s.on * (1 + w));
  }

  function update(dt, t, lumi) {
    const s = state, d = s.drift;
    if (!d.docked) {
      d.bob = Math.sin(t * 0.7) * 1.2;
      d.sway = Math.sin(t * 0.33) * 3.5;
    } else {
      d.bob = Math.sin(t * 0.9) * 0.4;
      d.sway = 0;
    }
    clouds.drift.position.set(d.x + d.sway + Math.sin(t * 9) * d.wob, d.bob, d.z);
    ground.x = d.x + d.sway;
    ground.z = d.z;
    ground.y = d.bob;
    d.wob = Math.max(0, d.wob - dt * 1.5);
    placeBirds(t);

    leafL.rotation.y = s.gate * 1.45;
    leafR.rotation.y = -s.gate * 1.45;
    plate.position.y = 2 - s.plate * 0.8;

    const sw = s.swing;
    bell.rotation.x = Math.sin(t * 5.2) * 0.45 * sw;
    bell.rotation.z = Math.sin(t * 3.1) * 0.08 * sw;
    bellMat.emissive.setRGB(0.5 * s.ring, 0.36 * s.ring, 0.1 * s.ring);
    bellLight.intensity = 320 * s.ring + 80 * s.celebrate;
    ropeA.set(BELL_TOP.x, BELL_TOP.y, BELL_TOP.z);
    ropeB.set(P.ROPE[0] + 0.5, 9 + Math.sin(t * 5.2) * sw * 2 - s.tug * 3, P.ROPE[1] - 5);
    bellRope.position.copy(ropeA).add(ropeB).multiplyScalar(0.5);
    bellRope.scale.set(1, ropeA.distanceTo(ropeB), 1);
    bellRope.quaternion.setFromUnitVectors(va.set(0, 1, 0), vc.subVectors(ropeA, ropeB).normalize());
    tassel.position.copy(ropeB);
    tassel.rotation.y = t * 0.6;

    stalk.apply(s.grow, s.bloom, t);
    stalkLight.intensity = 140 * s.bloom + 80 * s.bloom * s.celebrate;

    const cp = s.clapper;
    if (cp.where === "pebble") {
      cp.x = mouse.x;
      cp.z = mouse.y + 1;
      cp.y = (s.lift ?? (topAt(mouse.x, mouse.y) ?? 0)) + 16;
      cp.rot = 0;
    } else if (cp.where === "bell") {
      va.set(0, -10, 0).applyEuler(bell.rotation);
      cp.x = bell.position.x + va.x;
      cp.y = bell.position.y + va.y + 3;
      cp.z = bell.position.z + va.z;
      cp.rot = 0;
    }
    clapper.position.set(cp.x, cp.y + (cp.where === "far" || cp.where === "terrace" ? Math.sin(t * 2) * 0.2 : 0), cp.z);
    clapper.rotation.set(cp.where === "bell" ? bell.rotation.x : 0, cp.where === "bubble" ? t * 0.7 : 0.4, cp.rot);

    const bn = s.bean;
    bean.visible = bn.where === "bubble" || bn.where === "lumi" || bn.where === "fly";
    if (bn.where === "lumi") {
      va.set(lumi.x + 4 + Math.sin(t * 2.3), 20 + Math.sin(t * 3.1), lumi.y + 5);
      bean.position.lerp(va, Math.min(1, dt * 10));
    } else bean.position.set(bn.x, bn.y, bn.z);
    bean.rotation.set(Math.sin(t * 1.3) * 0.4, t * 1.6, 0);
    beanMat.color.setScalar(1.1 + 0.3 * Math.sin(t * 4));

    for (const [k, b] of Object.entries(bubbles)) placeBubble(b, s.bub[k], t);

    const rc = s.rain;
    rain.position.set(rc.x + Math.sin(t * 9) * rc.wob, 30 + Math.sin(t * 0.8) * 1.4, rc.z);
    rain.rotation.y = Math.sin(t * 0.4) * 0.15;
    rc.wob = Math.max(0, rc.wob - dt * 1.5);
    if (rc.raining > 0) {
      dropCd -= dt;
      if (dropCd < 0) {
        dropCd = 0.03;
        fx.drop.emit(rc.x + (r() - 0.5) * 10, 26, rc.z + (r() - 0.5) * 6, 0, -20, 0, 0.5 + r() * 0.3, 0.38, pick([0xbfe6ff, 0xd8f0ff, 0xe8d8ff], r()));
      }
    }

    for (const sh of sheep) {
      const g = sh.g, lift = sh.lift;
      sh.ruffle = Math.max(0, sh.ruffle - dt * 1.2);
      sh.giggle = Math.max(0, sh.giggle - dt * 0.5);
      const graze = lift > 0 ? 0 : Math.max(0, Math.sin(t * 0.5 + sh.p) - 0.3);
      sh.head.rotation.z = -graze * 0.7 + Math.sin(t * 14) * 0.15 * sh.giggle;
      sh.head.position.y = 4.4 - graze * 1.6;
      g.position.set(sh.x, sh.base + lift + Math.abs(Math.sin(t * 7 + sh.p)) * sh.hop * 1.6, sh.z);
      g.rotation.set(Math.sin(t * 11) * 0.06 * sh.ruffle, sh.yaw + Math.sin(t * 0.3 + sh.p) * 0.2 + (lift > 0 ? t * 0.8 : 0), Math.sin(t * 16) * 0.12 * sh.giggle);
      const breathe = 1 + Math.sin(t * 2 + sh.p) * 0.02 + sh.ruffle * Math.sin(t * 20) * 0.05;
      g.scale.set(breathe, 1 / breathe, breathe);
    }

    kiteCd -= dt;
    if (kiteCd <= 0) {
      kiteCd = 1 / 30;
      kites.forEach((k, i) => {
        k.spin = Math.max(0, k.spin - (1 / 30) * 0.6);
        const kx = k.at.x + Math.sin(t * 0.6 + k.p) * 5, ky = k.at.y + Math.sin(t * 0.9 + k.p) * 3, kz = k.at.z + Math.cos(t * 0.5 + k.p) * 2;
        k.g.position.set(kx, ky, kz);
        k.g.rotation.set(-0.35, Math.sin(t * 0.4 + k.p) * 0.3, Math.sin(t * 1.1 + k.p) * 0.25 + k.spin * Math.PI * 4);
        for (let j = 0; j < SEG; j++) {
          const u0 = j / SEG, u1 = (j + 1) / SEG;
          va.lerpVectors(k.post, k.g.position, u0);
          va.y -= Math.sin(u0 * Math.PI) * 6;
          vb.lerpVectors(k.post, k.g.position, u1);
          vb.y -= Math.sin(u1 * Math.PI) * 6;
          o.position.copy(va).add(vb).multiplyScalar(0.5);
          o.scale.set(1, 1, va.distanceTo(vb) + 0.1);
          o.lookAt(vb);
          o.updateMatrix();
          strings.setMatrixAt(i * SEG + j, o.matrix);
        }
        for (let j = 0; j < KT; j++) {
          o.position.set(kx - Math.sin(t * 2 + j * 0.8 + k.p) * (j + 1) * 0.9, ky - 7 - j * 3.2, kz + 1 + j * 0.5);
          o.rotation.set(0, 0, Math.sin(t * 3 + j + k.p) * 0.5);
          o.scale.setScalar(1);
          o.updateMatrix();
          tails.setMatrixAt(i * KT + j, o.matrix);
        }
      });
      strings.instanceMatrix.needsUpdate = true;
      tails.instanceMatrix.needsUpdate = true;
    }

    windowMat.color.setScalar(1.05 + 0.06 * Math.sin(t * 2.1) + 0.25 * s.celebrate);
    starMat.color.setScalar(1.15 + 0.15 * Math.sin(t * 3.3) + 0.4 * s.lantern);
    deepMat.color.setScalar(0.9 + 0.1 * Math.sin(t * 1.4));

    mouse.update(dt);
    const lh = s.lift ?? (topAt(mouse.x, mouse.y, ground) ?? CLOUDS.main.top);
    mouseM.update(dt, t, lh);

    if (s.bloom > 0) {
      sparkCd -= dt;
      if (sparkCd < 0) {
        sparkCd = 0.12;
        const S = stalk.steps[Math.floor(r() * (stalk.steps.length - 1))].p;
        fx.spark.emit(S.x + (r() - 0.5) * 4, S.y + 2, S.z + (r() - 0.5) * 4, (r() - 0.5) * 3, 3 + r() * 3, (r() - 0.5) * 3, 0.5 + r() * 0.4, 1 + r() * 0.6, pick(C.star, r()));
      }
    }

    fx.spark.update(dt);
    fx.drop.update(dt);
    fx.puff.update(dt);
  }

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (let i = 0; i < 10; i++) {
        const k = 4 + r() * 30;
        fx.puff.emit(lumi.x + f.x * k, 16 + (r() - 0.5) * 6, lumi.y + f.y * k, f.x * (40 + r() * 30), (r() - 0.3) * 6, f.y * (40 + r() * 30), 1.2 + r() * 1.4, 0.7 + r() * 0.4, pick([0xffffff, 0xffeef4, 0xf4ecff], r()));
      }
      for (const sh of sheep) if (Math.hypot(sh.x - lumi.x, sh.z - lumi.y) < 60) sh.ruffle = 1;
      for (const k of kites) if (Math.hypot(k.post.x - lumi.x, k.post.z - lumi.y) < 50) k.spin = 1;
    } else if (id === "grow") {
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2, rr = 10 + r() * 18;
        fx.spark.emit(lumi.x + Math.cos(a) * rr, 2 + r() * 4, lumi.y + Math.sin(a) * rr, 0, 8 + r() * 8, 0, 0.6 + r() * 0.5, 0.9 + r() * 0.5, pick([C.leaf[0], C.pink, C.mint, C.star[0]], r()));
      }
    } else if (id === "bubble") {
      for (let i = 0; i < 6; i++) fx.spark.emit(lumi.x + f.x * 8 + (r() - 0.5) * 6, 18 + (r() - 0.5) * 6, lumi.y + f.y * 8 + (r() - 0.5) * 6, f.x * 10, 6 + r() * 6, f.y * 10, 0.6, 1.2, pick([0xd8f4ff, 0xffe0f4, 0xf0e8ff], r()));
    }
  }

  return {
    root, state, objects, interact, update, collide, onSkill, fx, mouse, stalk, bubbles, groundAt,
    points: { ...P, PEBBLE_TRACK, CLAPPER_TRACK, RAIN_TRACK, DRIFT_TRACK: DRIFT.track, BELL_Y: P.BELL[2], BELFRY: H.tower + 1 },
  };
}
