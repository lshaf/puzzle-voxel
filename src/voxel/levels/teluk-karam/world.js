import * as THREE from "three";
import { rng, makeCollider, wind } from "../../kit.js";
import { C } from "./palette.js";
import { P, SHIP, WATER, TIDE, POOL } from "./layout.js";
import { buildTerrain } from "./terrain.js";
import { buildWater } from "./water.js";
import { buildShip } from "./ship.js";
import { buildDecor } from "./decor.js";
import { buildOki, buildJar, buildClam, buildConch, buildAnchor, buildKelp, buildChain, buildPole, buildBottle, buildChest, buildFish } from "./props.js";
import { makeBubble, bubbleTime } from "./bubble.js";
import { pool } from "./particles.js";

const smooth = (k) => k * k * (3 - 2 * k);
const CYCLE = TIDE[0] + TIDE[1] + TIDE[2] + TIDE[3];

export function tideAt(c) {
  const u = ((c % CYCLE) + CYCLE) % CYCLE;
  if (u < TIDE[0]) return 0;
  if (u < TIDE[0] + TIDE[1]) return smooth((u - TIDE[0]) / TIDE[1]);
  if (u < TIDE[0] + TIDE[1] + TIDE[2]) return 1;
  return 1 - smooth((u - TIDE[0] - TIDE[1] - TIDE[2]) / TIDE[3]);
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1313);
  const clock = { value: 0 };

  const ter = buildTerrain(r);
  const wat = buildWater(ter.heightTex);
  const dec = buildDecor(r);
  const ship = buildShip(r);
  root.add(ter.mesh, wat.sea, wat.pool, dec.base, dec.glow, dec.trees, ship.group);

  const home = new THREE.Group();
  const jar = buildJar(r);
  jar.position.set(P.JAR[0], -12, P.JAR[1]);
  const oki = buildOki(r, clock);
  const peekG = new THREE.BoxGeometry(1, 1.4, 0.6);
  const peek = new THREE.InstancedMesh(peekG, new THREE.MeshBasicMaterial({ color: 0xffffff }), 2);
  peek.frustumCulled = false;
  peek.castShadow = false;
  home.add(jar, oki.mesh, peek);
  const clam = buildClam(r);
  clam.group.position.set(P.CLAM[0], -12, P.CLAM[1]);
  const shells = P.SHELLS.map(([x, z], i) => {
    const c = buildConch(r, C.SHELL_COL[i]);
    c.mesh.position.set(x, 4, z);
    c.mesh.rotation.y = 0.4 - i * 0.3;
    return c;
  });
  const anchor = buildAnchor(r);
  anchor.scale.setScalar(0.8);
  const kelp = buildKelp(r, P.ANCHOR[0], P.ANCHOR[1], -12);
  const chain = buildChain(30);
  const pole = buildPole(r);
  pole.position.set(P.POLE[0], 0, P.POLE[1]);
  const bottle = buildBottle(r);
  const chest = buildChest(r);
  chest.group.position.set(P.CHEST[0], 2, P.CHEST[1]);
  const fish = buildFish(r);
  root.add(home, clam.group, clam.pearl, ...shells.map((c) => c.mesh), anchor, kelp, chain, pole, bottle, chest.group, fish);

  const B = { fish: makeBubble(4.5), pearl: makeBubble(4), helmet: makeBubble(6.5), anchor: makeBubble(9) };
  const bubbles = [B.fish, B.pearl, B.helmet, B.anchor];
  for (const b of bubbles) root.add(b.shell);

  const lampLight = new THREE.PointLight(0xffc878, 0, 130, 1.4);
  const lagoonLight = new THREE.PointLight(0x5af0e0, 0, 90, 1.3);
  lagoonLight.position.set(92, 4, 62);
  root.add(lampLight, lagoonLight);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2.1);
  const fx = {
    puff: pool(root, 80, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x403850 }), { grow: 1.2, drag: 0.95, spin: 0.8, gravity: 6, fadeIn: 0.08 }),
    spark: pool(root, 110, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
    bit: pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 30, drag: 0.97, spin: 6, fadeIn: 0.02 }),
  };

  const state = {
    tc: 0, tide: 0, hold: false, speed: 1, crew: "beach",
    fish: "pool", mast: 0, gulls: 0, gullFly: 0, knot: 1, open: 0, billow: 0,
    plug: 0, crust: 1, lamp: 0, pearlIn: false,
    reveal: 0, oki: 0, okiFlash: -1, flashK: 0, shellLit: [0, 0, 0, 0], clamOpen: 0,
    pearl: { where: "clam", x: P.CLAM[0], y: -10.5, z: P.CLAM[1] - 1 },
    anchor: { where: "sand", x: P.ANCHOR[0], y: -12.5, z: P.ANCHOR[1], tilt: 1.2 },
    kelp: 1, cap: 0, float: 0, ship: { x: SHIP.x, y: SHIP.base, z: SHIP.z, rot: 0 }, dance: 0, celebrate: 0, chest: 0, wave: 0,
    fishPos: { x: POOL.x, y: 1.6, z: POOL.z },
  };

  const cabin = { box: [186, 46, 199, 64] }, mastBlock = { x: P.MAST[0], z: P.MAST[1], r: 3 };
  const obstacles = [cabin, mastBlock, { x: P.TOCK[0], z: P.TOCK[1], r: 3 }, { x: 112, z: 130, r: 2 }, { x: 150, z: 132, r: 2 }, { x: 70, z: 128, r: 2 }, { x: P.POLE[0], z: P.POLE[1], r: 2 }];
  const collide = makeCollider(obstacles);

  const objects = {
    pool: fish, jar: home, clam: clam.group, shell0: shells[0].mesh, shell1: shells[1].mesh, shell2: shells[2].mesh, shell3: shells[3].mesh,
    get mast() { return state.mast >= 0.05 ? ship.trunk : ship.stump; },
    hole: ship.rim, lantern: ship.lamp, capstan: ship.capstan, anchor, pole, bottle: bottle, chest: chest.group,
  };
  const interact = [
    { tag: "pool", x: POOL.x, y: POOL.z + 6, r: 12 },
    { tag: "jar", x: P.JAR[0] + 2, y: P.JAR[1] + 6, r: 13 },
    { tag: "clam", x: P.CLAM[0], y: P.CLAM[1] + 4, r: 11 },
    ...P.SHELLS.map(([x, z], i) => ({ tag: "shell" + i, x, y: z + 3, r: 8 })),
    { tag: "mast", x: P.MAST[0], y: P.MAST[1] + 6, r: 12 },
    { tag: "hole", x: P.HOLE[0], y: P.HOLE[1] + 8, r: 11 },
    { tag: "lantern", x: P.LANTERN[0], y: P.LANTERN[1] + 14, r: 12 },
    { tag: "capstan", x: P.CAPSTAN[0], y: P.CAPSTAN[1] + 5, r: 10 },
    { tag: "anchor", x: P.ANCHOR[0], y: P.ANCHOR[1] + 3, r: 11 },
    { tag: "pole", x: P.POLE[0], y: P.POLE[1] + 3, r: 10 },
    { tag: "bottle", get x() { return P.BOTTLE[0]; }, y: P.BOTTLE[1] + 2, r: 9 },
    { tag: "chest", x: P.CHEST[0], y: P.CHEST[1] + 2, r: 11 },
  ];

  const okiCol = new THREE.Color(), okiBase = new THREE.Color(0x2a0812), flashCol = C.SHELL_COL.map((c) => new THREE.Color(c));
  const ringL = new THREE.Vector3(0.5, 14, 0.5), ringW = new THREE.Vector3(), hawse = new THREE.Vector3(), dummy = new THREE.Object3D(), tmp = new THREE.Vector3();
  const world = {
    root, state, objects, interact, collide, fx, ship, B, clock, pebble: null, cabin, mastBlock,
    fishGeo: fish.geometry,
    boatTop: dec.boatTop,
    level: WATER.low,
    points: { ...P, SHIP, POOL },
    tideAt,
    update,
  };
  let chainSig = "";

  function update(dt, t, lumi) {
    const s = state;
    wind.value = t;
    clock.value = t;
    bubbleTime.value = t;
    if (!s.hold) s.tc += dt * s.speed;
    s.tide = tideAt(s.tc);
    const lv = WATER.low + (WATER.high - WATER.low) * s.tide;
    world.level = lv;
    wat.update(t, lv, s.reveal);
    ship.update(s, t, lv);
    cabin.off = mastBlock.off = s.float > 0;

    const ok = s.oki;
    oki.mesh.visible = ok > 0.02;
    if (oki.mesh.visible) {
      const wx = P.JAR[0] + (P.OKI[0] - P.JAR[0]) * ok + Math.sin(t * 0.7) * 1.5 * ok, wz = P.JAR[1] + (P.OKI[1] - P.JAR[1]) * ok;
      oki.mesh.position.set(wx, -10 + (lv - 3.2 + 10) * ok + Math.sin(t * 1.8) * 0.6 * ok + Math.abs(Math.sin(t * 6)) * s.wave * 2, wz);
      oki.mesh.rotation.set(0, Math.sin(t * 0.9) * 0.2, Math.sin(t * 1.3) * 0.08 + Math.sin(t * 8) * 0.1 * s.wave);
      oki.mesh.scale.setScalar(0.8 * (0.4 + 0.6 * Math.min(1, ok * 1.5)));
      if (s.okiFlash >= 0) okiCol.copy(flashCol[s.okiFlash]).multiplyScalar(0.8 * s.flashK);
      else okiCol.copy(okiBase).multiplyScalar(1 + Math.sin(t * 2) * 0.3);
      oki.mat.emissive.copy(okiCol);
    }
    jar.material.color.setScalar(0.55 + 0.45 * s.reveal);
    peek.visible = s.reveal > 0.5 && s.oki < 0.05;
    if (peek.visible) {
      const bl = Math.sin(t * 0.9) > 0.93 ? 0.15 : 1, sl = Math.sin(t * 0.37) * 0.6;
      for (let i = 0; i < 2; i++) {
        dummy.position.set(P.JAR[0] - 0.9 + i * 1.8 + sl, 0.2 + Math.sin(t * 1.1) * 0.25, P.JAR[1] + 0.8);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, bl, 1);
        dummy.updateMatrix();
        peek.setMatrixAt(i, dummy.matrix);
      }
      peek.instanceMatrix.needsUpdate = true;
    }

    clam.hinge.rotation.x = -s.clamOpen * 1.05;
    clam.group.children[0].material.color.setScalar(0.55 + 0.45 * s.reveal);
    const pr = s.pearl;
    if (pr.where === "lumi") {
      pr.x = lumi.x + 4;
      pr.y = 20 + Math.sin(t * 3) * 0.6;
      pr.z = lumi.y + 3;
    }
    clam.pearl.visible = pr.where !== "lantern";
    clam.pearl.position.set(pr.x, pr.y, pr.z);
    clam.pearl.rotation.y = t;
    clam.pearlMat.color.setScalar((pr.where === "clam" ? 0.5 + s.clamOpen * 1.4 : 1.8) * (0.9 + 0.15 * Math.sin(t * 4)));

    for (let i = 0; i < 4; i++) {
      s.shellLit[i] = Math.max(0, s.shellLit[i] - dt * (s.shellHold?.[i] ? 0 : 1.6));
      shells[i].mat.emissiveIntensity = 0.12 + 0.08 * Math.sin(t * 2 + i) + s.shellLit[i] * 1.4;
    }

    const an = s.anchor;
    if (an.where === "float") an.y += (lv + 0.5 - an.y) * Math.min(1, dt * 3);
    if (an.where === "up") {
      ship.toWorld(-32, -1.5, 3.5, tmp);
      an.x = tmp.x;
      an.y = tmp.y;
      an.z = tmp.z;
      an.tilt = 0;
    }
    anchor.position.set(an.x, an.y + (an.where === "float" ? Math.sin(t * 1.7) * 0.5 : 0), an.z);
    anchor.rotation.set(0, 0.4, an.tilt + (an.where === "float" ? Math.sin(t * 1.3) * 0.06 : 0));
    kelp.scale.set(1, Math.max(0.15, s.kelp), 1);
    kelp.visible = s.kelp > 0.01;
    B.anchor.x = an.x;
    B.anchor.y = an.y + 6;
    B.anchor.z = an.z;

    const sig = an.where === "sand" && s.float === 0 ? "rest" : "";
    if (sig !== chainSig || sig === "") {
      chainSig = sig;
      anchor.updateMatrixWorld();
      ringW.copy(ringL).applyMatrix4(anchor.matrixWorld);
      ship.toWorld(-29.5, 8.5, 4.5, hawse);
      const dist = hawse.distanceTo(ringW), n = Math.max(2, Math.min(30, Math.round(dist / 1.25))), sag = Math.max(0, 38 - dist) * 0.25 + 1;
      chain.count = n;
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1);
        dummy.position.lerpVectors(hawse, ringW, u);
        dummy.position.y -= Math.sin(u * Math.PI) * sag;
        dummy.rotation.set(i % 2 ? Math.PI / 2 : 0, Math.atan2(-(ringW.z - hawse.z), ringW.x - hawse.x), Math.atan2(ringW.y - hawse.y, Math.hypot(ringW.x - hawse.x, ringW.z - hawse.z)));
        dummy.updateMatrix();
        chain.setMatrixAt(i, dummy.matrix);
      }
      chain.instanceMatrix.needsUpdate = true;
    }

    const fp = s.fishPos;
    if (s.fish !== "bubble") {
      const a = t * 1.3;
      fp.x = POOL.x + Math.cos(a) * 3.5;
      fp.y = 1.6;
      fp.z = POOL.z + Math.sin(a) * 2.8;
      fish.rotation.set(0, -a - Math.PI / 2, 0);
    } else {
      fish.rotation.set(0, Math.sin(t * 2) * 0.6, Math.sin(t * 5) * 0.1);
      B.fish.x = fp.x;
      B.fish.y = fp.y;
      B.fish.z = fp.z;
    }
    fish.position.set(fp.x, fp.y, fp.z);

    const pb = world.pebble;
    if (pb && B.helmet.on > 0) {
      B.helmet.x = pb.x;
      B.helmet.y = (pb.lift ?? 0) + 5;
      B.helmet.z = pb.y;
    }
    for (let i = 0; i < 4; i++) bubbles[i].sync(t);

    const bg = 0, by = Math.max(bg + 0.4, lv - 0.1) + (lv > 0.3 ? Math.sin(t * 1.9) * 0.4 : 0);
    bottle.position.set(P.BOTTLE[0] + (lv > 0.3 ? Math.sin(t * 0.5) * 1.5 : 0), by, P.BOTTLE[1]);
    bottle.rotation.set(lv > 0.3 ? Math.sin(t * 1.7) * 0.25 : 0.1, 0.6, lv > 0.3 ? Math.sin(t * 1.3) * 0.15 : 0.3);
    chest.hinge.rotation.x = -s.chest * 0.9;

    ship.toWorld(24, 30, 0, tmp);
    lampLight.position.copy(tmp);
    lampLight.intensity = s.lamp * 320 * (0.9 + 0.1 * Math.sin(t * 9.1) * Math.sin(t * 3.3));
    lagoonLight.intensity = s.reveal * 110 * (0.9 + 0.1 * Math.sin(t * 2.3));

    if (s.lamp > 0.5 && Math.random() < 0.25) fx.spark.emit(tmp.x + (Math.random() - 0.5) * 4, tmp.y + 3, tmp.z + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4, 6 + Math.random() * 6, (Math.random() - 0.5) * 4, 0.5, 1.1, Math.random() < 0.5 ? 0xffd890 : 0xffffff);
    if (pr.where === "lumi" && Math.random() < 0.2) fx.spark.emit(pr.x, pr.y, pr.z, 0, 3, 0, 0.35, 0.6, 0xfff0ff);
    fx.puff.update(dt);
    fx.spark.update(dt);
    fx.bit.update(dt);
  }

  return world;
}
