import * as THREE from "three";
import { rng, makeCollider, glowMat } from "../../kit.js";
import { P, KEEP, TOWERS, STAR_TOWER, POND, ISLET, starAt } from "./layout.js";
import { buildTerrain } from "./terrain.js";
import { buildCastle } from "./castle.js";
import { buildTower, CAGE_Y, TOP_Y } from "./tower.js";
import { buildProps, time } from "./props.js";
import { pool } from "./particles.js";

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1919);
  const ter = buildTerrain(r);
  root.add(ter.top, ter.belly, ter.horns);
  const castle = buildCastle(root, r);
  const tw = buildTower(root, r);
  const pr = buildProps(root, r);

  const gateLight = new THREE.PointLight(0xffd8a0, 240, 110, 1.3);
  gateLight.position.set(170, 22, 64);
  const domeLight = new THREE.PointLight(0xb8c8ff, 0, 220, 1.1);
  domeLight.position.set(170, 70, 70);
  root.add(gateLight, domeLight);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2);
  const fx = {
    puff: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a3a5a }), { grow: 1.3, drag: 0.95, spin: 0.8, fadeIn: 0.1 }),
    spark: pool(root, 110, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
  };

  const state = {
    bloom: 0, pondLit: 0,
    bottle: { x: P.BOTTLE[0], y: -3, z: P.BOTTLE[1], rot: 0, show: 0 },
    cork: { x: 0, y: 0, z: 0, off: 0 },
    tiny: { on: 0, r: 2.2, x: 0, y: 0, z: 0 },
    dust: 0, planetAt: 0, planet: { x: P.PILLAR[0], y: 20.5, z: P.PILLAR[1] }, spin: 0, basketY: TOP_Y, press: 0, cageOpen: 0,
    rock: { x: P.ROCK[0], y: 4, z: P.ROCK[1] }, rockBub: { on: 0, r: 7, x: 0, y: 0, z: 0 },
    moths: 0, budDroop: 1, mound: 1, budOpen: 0,
    ribbon: 0, unroll: 0, read: 0, tapLit: [0, 0, 0, 0, 0, 0],
    gemLit: [0, 0, 0, 0, 0, 0], lines: 0, domeFill: 0, wake: 0, face: 0, mirror: 0, chest: 0,
    kids: [
      { x: P.BOTTLE[0], y: -3, z: P.BOTTLE[1], show: 1, glow: 0.25, in: "bottle", s: 0.32 },
      { x: STAR_TOWER.x, y: CAGE_Y, z: STAR_TOWER.z, show: 1, glow: 0.2, in: "", s: 0.6 },
      { x: P.BUD[0], y: 12, z: P.BUD[1], show: 0, glow: 1, in: "", s: 0.6 },
    ],
  };
  const s = state;

  const rockObs = { x: P.ROCK[0], z: P.ROCK[1], r: 5 };
  const basketObs = { box: [P.BASKET[0] - 5, P.BASKET[1] - 5, P.BASKET[0] + 5, P.BASKET[1] + 5], off: true };
  const obstacles = [
    { box: [KEEP.x0, KEEP.z0, KEEP.x1, KEEP.z1] },
    ...TOWERS.map((t) => ({ x: t.x, z: t.z, r: t.r + 1 })),
    { x: STAR_TOWER.x, z: STAR_TOWER.z, r: STAR_TOWER.r + 2 },
    { x: P.MACHINE[0], z: P.MACHINE[1], r: 8 }, { x: P.PILLAR[0], z: P.PILLAR[1], r: 3.5 }, { x: P.PILLAR[0] - 8, z: P.PILLAR[1] + 6, r: 5 },
    { x: P.TREE_A[0] + 1, z: P.TREE_A[1] + 1, r: 3 }, { x: P.TREE_B[0] + 1, z: P.TREE_B[1] + 1, r: 3 }, { x: 21, z: 177, r: 3 }, { x: 319, z: 71, r: 3 }, { x: 101, z: 197, r: 3 },
    { x: P.TOCK[0], z: P.TOCK[1], r: 3 }, { box: [P.CHEST[0] - 5, P.CHEST[1] - 3, P.CHEST[0] + 5, P.CHEST[1] + 4] },
    { x: P.TELESCOPE[0], z: P.TELESCOPE[1], r: 4 }, { x: P.MIRROR[0], z: P.MIRROR[1], r: 4 }, { x: P.FAKE[0], z: P.FAKE[1], r: 3 },
    { x: P.BUD[0], z: P.BUD[1], r: 3 }, { box: [146, 46, 158, 60] },
    ...P.LAMPS.map(([x, z]) => ({ x, z, r: 2 })),
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ x: starAt(i)[0], z: starAt(i)[1], r: 2.6 })),
    rockObs, basketObs,
  ];
  const collide = makeCollider(obstacles);

  const objects = {
    flower: pr.garden.flower.group, pond: pr.water, bottle: pr.bottle.group, machine: tw.machine.group, pillar: tw.pillar,
    basket: tw.basket, plate: tw.plate, rock: pr.rock, bud: pr.bud.group, tapestry: castle.tap.group,
    chest: pr.chest.group, telescope: pr.telescope, fake: pr.fake, mirror: pr.mirror.group, moon: pr.face.closed,
  };
  pr.plaza.gems.forEach((g, i) => (objects[`star${i}`] = g));
  const B = s.bottle, RK = s.rock;
  const interact = [
    { tag: "flower", x: P.FLOWER[0], y: P.FLOWER[1] + 6, r: 12 },
    { tag: "pond", get x() { return B.show ? -999 : POND.x; }, y: POND.z, r: 24 },
    { tag: "bottle", get x() { return B.show ? B.x : -999; }, get y() { return B.z + 4; }, r: 12 },
    { tag: "machine", x: P.MACHINE[0], y: P.MACHINE[1] + 10, r: 13 },
    { tag: "pillar", x: P.PILLAR[0] - 2, y: P.PILLAR[1] + 8, r: 10 },
    { tag: "basket", x: P.BASKET[0], y: P.BASKET[1] + 8, r: 10 },
    { tag: "plate", x: P.PLATE[0], y: P.PLATE[1] + 4, r: 10 },
    { tag: "rock", get x() { return RK.x; }, get y() { return RK.z + 5; }, r: 11 },
    { tag: "bud", x: P.BUD[0], y: P.BUD[1] + 6, r: 13 },
    { tag: "tapestry", x: P.TAPESTRY[0], y: P.TAPESTRY[1] + 12, r: 14 },
    { tag: "chest", x: P.CHEST[0], y: P.CHEST[1] + 9, r: 11 },
    { tag: "telescope", x: P.TELESCOPE[0], y: P.TELESCOPE[1] + 6, r: 10 },
    { tag: "fake", x: P.FAKE[0], y: P.FAKE[1] + 5, r: 8 },
    { tag: "mirror", x: P.MIRROR[0], y: P.MIRROR[1] + 7, r: 10 },
    { tag: "moon", x: 18, y: 20, r: 18 },
    ...[0, 1, 2, 3, 4, 5].map((i) => ({ tag: `star${i}`, x: starAt(i)[0], y: starAt(i)[1] + 3, r: 6.5 })),
  ];

  function sparkleAt(x, y, z, n = 14, colors = [0xfff2a0, 0xd8e0ff, 0xc8f8ff]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 18, 6 + Math.random() * 12, (Math.random() - 0.5) * 18, 0.6 + Math.random() * 0.5, 1 + Math.random() * 0.5, colors[i % colors.length]);
  }

  function puffs(x, z, n = 16, spread = 12, y = 1) {
    for (let i = 0; i < n; i++) fx.puff.emit(x + (Math.random() - 0.5) * spread, y + Math.random() * 4, z + (Math.random() - 0.5) * spread * 0.7, (Math.random() - 0.5) * 20, 6 + Math.random() * 10, (Math.random() - 0.5) * 14, 1.4 + Math.random() * 1.4, 1.2 + Math.random() * 0.6, [0xe2e6fa, 0xd0d4ee, 0xf4f4ff][i % 3]);
  }

  const fl = pr.garden.flower, bt = pr.bottle, bud = pr.bud, face = pr.face, dome = castle.dome.u;
  const gemMats = pr.plaza.gems.map((g) => g.material);
  let lastLines = -1;
  function update(dt, t, lumi) {
    time.value = t;
    dome.uTime.value = t;
    fl.bud.visible = s.bloom < 0.6;
    fl.bud.scale.setScalar(1 + s.bloom * 0.5);
    fl.open.visible = s.bloom > 0.05;
    fl.open.scale.setScalar(Math.max(0.01, s.bloom) * (1 + Math.sin(t * 2) * 0.04));
    fl.open.rotation.y = t * 0.3;
    pr.water.material.uniforms.uLit.value = s.pondLit;
    bt.group.visible = B.show > 0;
    if (B.show > 0) {
      bt.group.position.set(B.x, B.y + Math.sin(t * 1.6) * 0.3 * (B.y < 1 ? 1 : 0), B.z);
      bt.group.rotation.set(Math.sin(t * 1.2) * 0.06, B.rot, Math.sin(t * 1.4) * 0.05);
      bt.cork.position.set(-0.5 + s.cork.x, -0.5 + s.cork.y, -0.5 + s.cork.z);
      bt.cork.visible = s.cork.off < 1;
    }
    for (let i = 0; i < 3; i++) {
      const k = s.kids[i], m = pr.kids[i];
      m.visible = k.show > 0;
      if (!m.visible) continue;
      if (k.in === "bottle") {
        k.x = B.x - 1;
        k.y = B.y;
        k.z = B.z;
      }
      m.position.set(k.x, k.y + (k.in ? 0 : Math.sin(t * 2.2 + i) * 0.6), k.z);
      m.rotation.set(0, Math.sin(t * 0.9 + i) * 0.5, Math.sin(t * 1.3 + i) * 0.15);
      m.scale.setScalar(k.s * (1 + Math.sin(t * 3 + i) * 0.04 * k.glow));
      m.material.color.setScalar(0.35 + k.glow * (1.05 + Math.sin(t * 2.6 + i * 2) * 0.12) + s.wake * 0.3);
    }
    tw.update(dt, t, s);
    basketObs.off = s.basketY > 4;
    pr.rock.position.set(RK.x, RK.y, RK.z);
    pr.rock.rotation.y = t * 0.2 * (RK.y > 5 ? 1 : 0);
    rockObs.x = RK.x;
    rockObs.z = RK.z;
    rockObs.off = RK.y > 5 || RK.x > 252;
    const rb = s.rockBub;
    pr.rockBubble.visible = rb.on > 0.01;
    if (pr.rockBubble.visible) {
      pr.rockBubble.position.set(rb.x, rb.y, rb.z);
      pr.rockBubble.scale.setScalar(rb.r * rb.on);
    }
    const tb = s.tiny;
    pr.tinyBubble.visible = tb.on > 0.01;
    if (pr.tinyBubble.visible) {
      pr.tinyBubble.position.set(tb.x, tb.y, tb.z);
      pr.tinyBubble.scale.setScalar(tb.r * tb.on);
    }
    bud.plant.rotation.z = s.budDroop * 1.15 + Math.sin(t * 1.1) * 0.03;
    bud.plant.position.y = -s.budDroop * 2;
    bud.mound.visible = s.mound > 0.02;
    bud.mound.scale.set(1 + (1 - s.mound) * 0.3, Math.max(0.02, s.mound), 1 + (1 - s.mound) * 0.3);
    for (const p of bud.petals) p.rotation.x = 0.25 - s.budOpen * 1.3 + Math.sin(t * 1.6) * 0.02;
    bud.core.visible = s.budOpen > 0.25;
    castle.tap.update(t, s);
    face.closed.visible = s.face < 0.5;
    face.open.visible = s.face >= 0.5;
    pr.mirror.glass.material.color.setScalar(0.6 + s.mirror * 0.9);
    pr.chest.lid.rotation.x = -s.chest * 1.2;
    const powered = s.domeFill >= 3 ? 1 : 0;
    for (let i = 0; i < 6; i++) gemMats[i].color.setScalar(0.22 + powered * (0.3 + Math.sin(t * 2 + i) * 0.08) + s.gemLit[i] * 1.3 + s.wake * 0.6);
    if (s.lines !== lastLines) {
      lastLines = s.lines;
      pr.plaza.setLines(s.lines);
    }
    dome.uLines.value = s.lines;
    dome.uFill.value = s.domeFill;
    dome.uWake.value = s.wake;
    const lit = dome.uLit.value;
    for (let i = 0; i < 6; i++) lit[i] = Math.max(s.tapLit[i], s.gemLit[i] * 0.8);
    domeLight.intensity = s.domeFill * 60 + s.wake * 900;
    gateLight.intensity = 240 + s.wake * 200;
    glowMat.color.setScalar(0.95 + 0.08 * Math.sin(t * 2.2) + s.wake * 0.4);
    fx.puff.update(dt);
    fx.spark.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx, sparkleAt, puffs,
    points: { ...P, CAGE_Y, TOP_Y, ISLET: [ISLET.x, ISLET.z] },
  };
}
