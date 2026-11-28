import * as THREE from "three";
import { rng, makeCollider, glowMat } from "../../kit.js";
import { P, inPassage, inChamber, inTunnel } from "./layout.js";
import { MIX } from "./palette.js";
import { buildTerrain } from "./terrain.js";
import { buildRails } from "./rails.js";
import { buildMine, lanternMat } from "./mine.js";
import { buildShaft, mineTime } from "./shaft.js";
import { pool } from "./particles.js";

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1818);
  const ter = buildTerrain(r);
  const rl = buildRails(r);
  root.add(ter.floor, ter.cliff, ter.glow, ter.shaft, ter.haze, rl.rails, rl.wood);
  const mn = buildMine(root, r);
  const sh = buildShaft(root, r);

  const lanternLight = new THREE.PointLight(0xffb45a, 300, 170, 1.3);
  lanternLight.position.set(70, 30, 184);
  const crystalLight = new THREE.PointLight(0xd07aff, 220, 140, 1.3);
  crystalLight.position.set(36, 30, 52);
  const prismLight = new THREE.PointLight(0xfff0e0, 0, 220, 1.2);
  prismLight.position.set(P.PRISM[0], 22, P.PRISM[1] + 22);
  root.add(lanternLight, crystalLight, prismLight);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2);
  const fx = {
    puff: pool(root, 70, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a2a2a }), { grow: 1.3, drag: 0.94, spin: 0.8, fadeIn: 0.1 }),
    spark: pool(root, 100, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
  };

  const [px, pz] = P.PILLAR;
  const state = {
    lever: [0, 0], leverK: [0, 0], rust: 1, shakeB: 0,
    cart: { x: P.DEPOT[0], z: P.DEPOT[1], yaw: 0, roll: 0, rock: 0 },
    catnip: 0, bats: 0, batFly: -1, batStir: 0, party: 0,
    mini: 0, shaftLit: 0, veil: 1, rope: 2, wheel: 0,
    bucket: { x: P.SHAFT[0], y: -48, z: P.SHAFT[1], tilt: 0.25 },
    bub: { on: 0, r: 7, x: P.SHAFT[0], y: 0, z: P.SHAFT[1] },
    gems: [
      { x: px, y: 17.4, z: pz, show: 1, glow: 0.6 },
      { x: P.MINI0[0], y: 4.6, z: P.MINI0[1], show: 1, glow: 0.4 },
      { x: P.SHAFT[0], y: -45, z: P.SHAFT[1], show: 1, glow: 0.05 },
    ],
    placed: [0, 0, 0], lit: [0, 0, 0],
    win: [0, 0, 0, 0], winShow: [0, 0, 0, 0], winK: [0, 0, 0, 0],
    lens: 0, lensK: 0, door: 0, prism: 0, finale: 0,
    mole: 0, bell: 0,
  };
  const s = state;

  const [sx, sz] = P.SHAFT;
  const obstacles = [
    { x: sx - 16, z: sz - 12, r: 2 }, { x: sx + 16, z: sz - 12, r: 2 }, { x: sx - 16, z: sz + 12, r: 2 }, { x: sx + 16, z: sz + 12, r: 2 },
    { x: P.WINCH[0], z: P.WINCH[1], r: 6 }, { x: P.BELL[0], z: P.BELL[1], r: 4 }, { x: P.TOCK[0], z: P.TOCK[1], r: 2 },
    { x: P.PYRITE[0], z: P.PYRITE[1], r: 5 }, { x: px, z: pz, r: 6 }, { x: P.BED[0], z: P.BED[1], r: 6 },
    ...P.STANDS.map(([x, z]) => ({ x, z: z - 5.5, r: 1.6 })),
  ];
  const base = makeCollider(obstacles);
  const OUT = P.OUT, outBox = makeCollider([{ box: OUT }]);
  const prev = { x: 0, y: 0, ok: false };
  const nearOut = (x, z, rad) => x > OUT[0] - rad && x < OUT[2] + rad && z > OUT[1] - rad && z < OUT[3] + rad;
  function collide(p, radius = 5) {
    base(p, radius);
    if (p.small && s.bats >= 1 && inPassage(p.x, p.y)) {
      prev.x = p.x;
      prev.y = p.y;
      prev.ok = true;
      return;
    }
    if (nearOut(p.x, p.y, radius)) {
      if (p.small && prev.ok) {
        p.x = prev.x;
        p.y = prev.y;
        return;
      }
      if (inChamber(p.x, p.y)) {
        p.x = P.MOUTH[0] - 8;
        p.y = P.MOUTH[1];
      } else outBox(p, radius);
    }
    prev.ok = false;
  }

  const objects = {
    catnip: mn.bed.crack, leverA: mn.levers[0].group, leverB: mn.levers[1].group, cart: mn.cart.group, pillar: mn.pillar,
    bats: sh.bats.group, tunnel: null, minicart: mn.mini, shaft: sh.bucket, door: mn.door.group, prism: mn.prism.group,
    bell: mn.bell.group, map: mn.board, chart: mn.chart, pyrite: mn.pyrite, mole: mn.mole.group,
  };
  mn.stands.forEach((st, i) => (objects[`gem${i}`] = st.group));
  const CT = s.cart;
  const interact = [
    { tag: "catnip", x: P.CATNIP[0], y: P.CATNIP[1] + 4, r: 12 },
    { tag: "leverA", x: P.LEVER_A[0], y: P.LEVER_A[1] + 4, r: 11 },
    { tag: "leverB", x: P.LEVER_B[0] + 2, y: P.LEVER_B[1] + 5, r: 11 },
    { tag: "cart", get x() { return CT.x; }, get y() { return CT.z + 5; }, r: 15 },
    { tag: "pillar", x: px + 6, y: pz + 10, r: 13 },
    { tag: "bats", x: P.BATS[0] - 6, y: P.BATS[1] + 4, r: 13 },
    { tag: "tunnel", x: P.MOUTH[0] - 4, y: P.MOUTH[1] + 2, r: 8 },
    { tag: "minicart", get x() { return P.MINI0[0] + (P.MINI1[0] - P.MINI0[0]) * s.mini; }, get y() { return P.MINI0[1] + 5; }, r: 9 },
    { tag: "shaft", x: sx, y: sz + 17, r: 17 },
    ...P.STANDS.map(([x, z], i) => ({ tag: `gem${i}`, x, y: z + 4, r: 8 })),
    { tag: "door", x: P.DOOR[0], y: 30, r: 13 },
    { tag: "prism", x: P.PRISM_IN[0], y: P.PRISM_IN[1], r: 10 },
    { tag: "bell", x: P.BELL[0] + 4, y: P.BELL[1] + 6, r: 11 },
    { tag: "map", x: P.MAP[0], y: P.MAP[1] + 4, r: 12 },
    { tag: "chart", x: P.CHART[0], y: P.CHART[1] + 6, r: 10 },
    { tag: "pyrite", x: P.PYRITE[0], y: P.PYRITE[1] + 7, r: 12 },
    { tag: "mole", x: P.MOLE[0], y: P.MOLE[1] + 3, r: 11 },
  ];

  const o = new THREE.Object3D(), col = new THREE.Color(), dark = new THREE.Color(0x2a1e34), lensC = new THREE.Color();
  const B = sh.bats.B, batBody = sh.bats.body, batWing = sh.bats.wings;
  const wheelTop = new THREE.Vector3(sx, 47, sz), lensAt = new THREE.Vector3(...P.LENS);
  const miniX0 = P.MINI0[0], miniX1 = P.MINI1[0];

  function bats(t) {
    const fly = s.batFly;
    for (let i = 0; i < B.length; i++) {
      const b = B[i];
      let x, y, z, up, flap;
      if (fly >= 0) {
        const u = Math.min(1, Math.max(0, fly * 1.15 - i * 0.03)), e = u * u * (3 - 2 * u);
        const loop = Math.sin(u * Math.PI);
        x = b.a[0] + (b.b[0] - b.a[0]) * e + Math.cos(u * 9 + b.ph) * 10 * loop;
        y = b.a[1] + (b.b[1] - b.a[1]) * e + loop * 26 + Math.sin(t * 6 + b.ph) * 1.5;
        z = b.a[2] + (b.b[2] - b.a[2]) * e + Math.sin(u * 9 + b.ph) * 8 * loop;
        up = u > 0.02 && u < 0.98;
        flap = up ? Math.sin(t * 22 * b.sp + b.ph) : 0;
      } else if (s.party > 0) {
        const a = t * 0.9 * b.sp + b.ph;
        x = P.DOOR[0] + Math.cos(a) * (40 + i * 6);
        y = 34 + Math.sin(t * 1.3 + b.ph) * 6;
        z = 70 + Math.sin(a) * 24;
        up = true;
        flap = Math.sin(t * 20 * b.sp + b.ph);
      } else {
        const h = s.bats >= 1 ? b.b : b.a, stir = s.batStir;
        x = h[0] + Math.sin(t * 1.2 + b.ph) * 0.3 + Math.sin(t * 30 + i) * stir * 0.4;
        y = h[1];
        z = h[2];
        up = false;
        flap = stir * Math.sin(t * 25 + b.ph);
      }
      o.position.set(x, y, z);
      o.rotation.set(0, 0, up ? 0 : Math.PI + Math.sin(t * 1.4 + b.ph) * 0.08);
      o.scale.setScalar(1);
      o.updateMatrix();
      batBody.setMatrixAt(i, o.matrix);
      for (let w = 0; w < 2; w++) {
        const sgn = w ? 1 : -1;
        const open = up ? 0.35 + flap * 0.9 : 1.35 - Math.abs(flap) * 0.6;
        o.position.set(x + (up ? sgn * 0.4 : -sgn * 0.4), y + (up ? 1 : -1), z);
        o.rotation.set(0, sgn > 0 ? 0 : Math.PI, (up ? -open : Math.PI + open) * (sgn > 0 ? 1 : 1));
        o.scale.set(up ? 1 : 0.55, 1, 1);
        o.updateMatrix();
        batWing.setMatrixAt(i * 2 + w, o.matrix);
      }
    }
    batBody.instanceMatrix.needsUpdate = true;
    batWing.instanceMatrix.needsUpdate = true;
  }

  function update(dt, t) {
    mineTime.value = t;
    const cg = mn.cart.group;
    cg.position.set(CT.x, Math.abs(Math.sin(t * 30)) * 0.15 * CT.rock, CT.z);
    cg.rotation.set(Math.sin(t * 24) * 0.02 * CT.rock, CT.yaw, 0);
    mn.cart.axles[0].rotation.z = -CT.roll;
    mn.cart.axles[1].rotation.z = -CT.roll;
    mn.cart.bell.rotation.x = Math.sin(t * 9) * 0.3 * CT.rock;
    mn.mini.position.x = miniX0 + (miniX1 - miniX0) * s.mini;
    for (let i = 0; i < 2; i++) {
      const L = mn.levers[i], k = s.leverK[i];
      L.pivot.rotation.z = 0.55 - k * 1.1 + (i === 1 ? Math.sin(t * 40) * s.shakeB * 0.08 : 0);
      L.sign.rotation.y = (i === 0 ? 0 : Math.PI / 2) + k * Math.PI / 2;
    }
    s.shakeB = Math.max(0, s.shakeB - dt * 1.5);
    mn.bed.catnip.scale.setScalar(Math.max(0.01, s.catnip));
    mn.bed.catnip.rotation.z = Math.sin(t * 1.6) * 0.04 * s.catnip;
    bats(t);
    s.batStir = Math.max(0, s.batStir - dt * 0.8);
    const bk = s.bucket;
    sh.bucket.position.set(bk.x, bk.y, bk.z);
    sh.bucket.rotation.set(bk.tilt, 0, Math.sin(t * 1.3) * 0.05 * (bk.y > -40 ? 1 : 0));
    sh.rope.visible = s.rope > 0;
    if (sh.rope.visible) {
      const top = s.rope === 2 ? 30 : bk.y + 7.5, len = Math.max(0.5, wheelTop.y - top);
      sh.rope.position.set(s.rope === 2 ? P.SHAFT[0] : bk.x, top + len / 2, s.rope === 2 ? P.SHAFT[1] : bk.z);
      sh.rope.scale.set(1, len, 1);
    }
    sh.wheel.rotation.z = s.wheel;
    sh.veil.material.opacity = 0.9 * s.veil;
    sh.veil.visible = s.veil > 0.01;
    ter.shaft.material.color.setScalar(0.12 + s.shaftLit * (1.25 + Math.sin(t * 2.2) * 0.1));
    const bb = s.bub;
    sh.bubble.visible = bb.on > 0.01;
    if (sh.bubble.visible) {
      sh.bubble.position.set(bb.x, bb.y, bb.z);
      sh.bubble.scale.setScalar(bb.r * bb.on);
    }
    for (let i = 0; i < 3; i++) {
      const g = s.gems[i], m = mn.gems[i];
      m.mesh.visible = g.show > 0;
      m.mesh.position.set(g.x, g.y + (s.placed[i] ? Math.sin(t * 2 + i) * 0.3 : 0), g.z);
      m.mesh.rotation.y = t * 0.7 + i * 2;
      const k = (g.glow + s.lit[i] * 1.3) * (1 + Math.sin(t * 3 + i * 2) * 0.08) + s.finale * 0.6;
      m.mat.color.copy(m.base).multiplyScalar(0.35 + k);
      const beam = mn.beams[i];
      beam.visible = s.lit[i] > 0.02;
      if (beam.visible) {
        const dx = lensAt.x - g.x, dy = lensAt.y - g.y, dz = lensAt.z - g.z, len = Math.hypot(dx, dy, dz);
        beam.position.set(g.x + dx / 2, g.y + dy / 2, g.z + dz / 2);
        beam.lookAt(lensAt);
        const w = 0.9 + s.lit[i] * 0.6 + Math.sin(t * 9 + i) * 0.1;
        beam.scale.set(w, w, len);
        beam.material.opacity = 0.45 * s.lit[i];
      }
    }
    lensC.setHex(s.lens ? MIX[s.lens] : 0x40304a).multiplyScalar(s.lens ? 0.6 + s.lensK * 1.2 : 1);
    mn.door.lensMat.color.copy(lensC);
    for (let i = 0; i < 4; i++) {
      if (s.win[i] >= 1 || s.winK[i] > 0.01) col.setHex(MIX[s.winShow[i]] ?? 0xffffff).multiplyScalar(s.win[i] >= 1 ? 1.4 + Math.sin(t * 3 + i) * 0.15 : s.winK[i] * 1.6);
      else col.copy(dark);
      mn.door.windows.setColorAt(i, col);
    }
    mn.door.windows.instanceColor.needsUpdate = true;
    mn.door.panels[0].position.x = 114 - 14 * s.door;
    mn.door.panels[1].position.x = 128 + 14 * s.door;
    mn.prism.mat.color.setScalar(0.28 + s.prism * 1.3 + s.finale * (0.4 + Math.sin(t * 4) * 0.15));
    mn.prism.prism.rotation.y = s.prism * t * 0.3;
    mn.prism.rays.visible = s.finale > 0.01;
    if (mn.prism.rays.visible) {
      mn.prism.rayMat.opacity = s.finale * (0.32 + Math.sin(t * 2) * 0.06);
      mn.prism.rays.rotation.y = Math.sin(t * 0.4) * 0.12;
    }
    const pop = s.mole > 0 ? s.mole : Math.max(0, Math.sin(t * 0.37) * 1.6 - 0.9) * Math.max(0, Math.sin(t * 2.1));
    mn.mole.mole.position.y = -2.5 + pop * 4.2;
    mn.mole.mole.rotation.y = Math.sin(t * 1.7) * 0.5;
    mn.bell.pivot.rotation.z = Math.sin(t * 7) * 0.35 * s.bell;
    s.bell = Math.max(0, s.bell - dt * 0.5);
    const fl = Math.sin(t * 9.3) * 0.04 + Math.sin(t * 23.1) * 0.03;
    lanternMat.color.setScalar(1.15 + fl * 2 + s.finale * 0.3);
    lanternLight.intensity = 300 * (1 + fl);
    crystalLight.intensity = 220 + Math.sin(t * 1.3) * 30 + s.finale * 120;
    prismLight.intensity = s.prism * 300 + s.finale * 900;
    glowMat.color.setScalar(0.95 + 0.08 * Math.sin(t * 1.9) + s.finale * 0.55);
    fx.puff.update(dt);
    fx.spark.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx,
    points: { ...P },
    inChamber, inTunnel,
    gemAt: mn.stands.map((st) => st.gemAt),
  };
}
