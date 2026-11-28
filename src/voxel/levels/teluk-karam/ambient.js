import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { groundY, beachZ, P, LAGOON } from "./layout.js";
import { startSurf, surfSwell, gullCall, click, splash } from "./sfx.js";

function crabGeo() {
  const m = new Vox(1);
  m.box(-2, 1, -1, 5, 2, 3, C.crab);
  m.box(-1, 3, -1, 3, 1, 2, C.crab);
  for (const s of [-1, 1]) {
    m.set(s * 3, 1, -2, C.crabDark);
    m.set(s * 3, 0, 1, C.crabDark);
    m.set(s * 4, 2, 1, C.crab);
    m.set(s * 4, 3, 2, C.crab);
    m.set(s * 5, 3, 2, C.crab);
    m.set(s * 1, 4, 1, 0xffffff);
  }
  m.set(-1, 4, 2, C.ink);
  m.set(1, 4, 2, C.ink);
  const g = m.geometry(0.04);
  g.translate(-0.5, 0, -0.5);
  return g;
}

function gullGeo() {
  const m = new Vox(1);
  m.box(-1, 0, -1, 3, 1, 2, C.gull);
  m.set(2, 0, 0, C.beak);
  for (let i = 1; i <= 4; i++) {
    m.set(0, Math.min(i, 2) - 1, -1 - i, i > 2 ? C.gullWing : C.gull);
    m.set(0, Math.min(i, 2) - 1, i, i > 2 ? C.gullWing : C.gull);
  }
  m.set(-2, 0, 0, C.gullWing);
  const g = m.geometry(0);
  g.translate(-0.5, -0.5, -0.5);
  return g;
}

function jellyGeo() {
  const m = new Vox(1);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) for (let y = 0; y <= 2; y++) if (x * x + z * z + y * y * 1.5 <= 5) m.set(x, y, z, y === 2 ? 0xffe0ff : C.jelly);
  for (const [x, z] of [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]]) for (let y = -1; y >= -4; y--) m.set(x, y, z, y % 2 ? 0xff9ae8 : 0xe0b0ff);
  const g = m.geometry(0);
  g.translate(-0.5, 0, -0.5);
  return g;
}

export function addAmbient(scene, world) {
  const r = rng(909), s = world.state, fx = world.fx;
  const root = new THREE.Group();
  scene.add(root);
  const dummy = new THREE.Object3D();

  const NC = 6;
  const crabs = new THREE.InstancedMesh(crabGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), NC);
  crabs.castShadow = false;
  crabs.frustumCulled = false;
  const crabList = [];
  const spots = [[60, 140, 22], [120, 146, 18], [196, 120, 10], [150, 112, 14], [40, 132, 8], [104, 132, 10]];
  for (let i = 0; i < NC; i++) {
    const [x, z, span] = spots[i], ys = new Float32Array(16);
    for (let k = 0; k < 16; k++) ys[k] = Math.max(0, groundY(x - span + (k / 15) * span * 2, z));
    crabList.push({ x, z, span, ys, ph: r() * 6.28, sp: 0.25 + r() * 0.2, pause: r() * 3 });
  }
  root.add(crabs);

  const NG = 7;
  const gulls = new THREE.InstancedMesh(gullGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x302838 }), NG);
  gulls.castShadow = false;
  gulls.frustumCulled = false;
  const gullList = [];
  for (let i = 0; i < NG; i++) gullList.push({ cx: 120 + (r() - 0.5) * 160, cz: 10 + r() * 60, rr: 30 + r() * 40, y: 46 + r() * 22, w: (0.25 + r() * 0.2) * (r() < 0.5 ? -1 : 1), ph: r() * 6.28, f: 6 + r() * 3 });
  root.add(gulls);

  const NJ = 5;
  const jellies = new THREE.InstancedMesh(jellyGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), NJ);
  jellies.castShadow = false;
  jellies.frustumCulled = false;
  const jellyList = [[70, 60], [100, 72], [124, 24], [112, 46], [150, 14]].map(([x, z]) => ({ x, z, ph: r() * 6.28 }));
  root.add(jellies);

  const jumper = new THREE.Mesh(world.fishGeo, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x302040 }));
  jumper.visible = false;
  jumper.castShadow = false;
  root.add(jumper);
  const jump = { t: 0, next: 3, x: 0, z: 0, dir: 1, active: false };
  const JUMPS = [[120, 10], [96, 62], [150, 20], [76, 70], [128, 30], [40, 20], [200, 10]];

  let gullT = 4, clickT = 2, emitT = 0, swellT = 0, surfOn = false;
  const level = () => world.level;

  function update(dt, t, lumi, awake) {
    s.dance = Math.max(0, s.dance - dt);
    const dance = s.dance > 0 || s.celebrate > 0;
    for (let i = 0; i < NC; i++) {
      const c = crabList[i];
      c.pause -= dt;
      const k = Math.sin(t * c.sp + c.ph), x = c.x + k * c.span;
      const ix = Math.max(0, Math.min(15, Math.round(((k + 1) / 2) * 15)));
      const hop = dance ? Math.abs(Math.sin(t * 9 + i)) * 2.2 : Math.abs(Math.sin(t * 14 + i)) * 0.3;
      dummy.position.set(x, c.ys[ix] + hop, c.z);
      dummy.rotation.set(0, dance ? Math.sin(t * 6 + i) * 0.8 : 0.15 * Math.sin(t + i), dance ? Math.sin(t * 9 + i) * 0.2 : 0);
      dummy.scale.setScalar(0.7);
      dummy.updateMatrix();
      crabs.setMatrixAt(i, dummy.matrix);
    }
    crabs.instanceMatrix.needsUpdate = true;

    const flying = s.gullFly >= 1 ? NG : NG - 3;
    gulls.count = flying;
    for (let i = 0; i < flying; i++) {
      const g = gullList[i], a = t * g.w + g.ph;
      dummy.position.set(g.cx + Math.cos(a) * g.rr * 1.3, g.y + Math.sin(t * 0.7 + g.ph) * 4, g.cz + Math.sin(a) * g.rr * 0.6);
      dummy.rotation.set(0, Math.atan2(-Math.cos(a) * 0.6 * g.w, -Math.sin(a) * 1.3 * g.w), Math.sin(t * 0.9 + g.ph) * 0.2);
      dummy.scale.set(1.1, 1.1 * (0.3 + Math.abs(Math.sin(t * g.f + g.ph)) * 0.9), 1.1);
      dummy.updateMatrix();
      gulls.setMatrixAt(i, dummy.matrix);
    }
    gulls.instanceMatrix.needsUpdate = true;

    const lv = level();
    for (let i = 0; i < NJ; i++) {
      const j = jellyList[i], p = Math.sin(t * 1.6 + j.ph);
      dummy.position.set(j.x + Math.sin(t * 0.2 + j.ph) * 6, lv - 4 + p * 1.2, j.z + Math.cos(t * 0.17 + j.ph) * 5);
      dummy.rotation.set(0, t * 0.3 + j.ph, 0);
      dummy.scale.set(0.8 + p * 0.12, 0.8 - p * 0.15, 0.8 + p * 0.12);
      dummy.updateMatrix();
      jellies.setMatrixAt(i, dummy.matrix);
    }
    jellies.instanceMatrix.needsUpdate = true;

    jump.next -= dt;
    if (!jump.active && jump.next < 0) {
      const p = pick(JUMPS, r());
      jump.active = true;
      jump.t = 0;
      jump.x = p[0];
      jump.z = p[1];
      jump.dir = r() < 0.5 ? -1 : 1;
      jumper.visible = true;
      for (let i = 0; i < 6; i++) fx.puff.emit(jump.x, lv + 0.5, jump.z, (r() - 0.5) * 10, 6 + r() * 8, (r() - 0.5) * 10, 0.9 + r() * 0.6, 0.6, 0xe8f4ff);
    }
    if (jump.active) {
      jump.t += dt / 1.1;
      const k = jump.t;
      jumper.position.set(jump.x + jump.dir * k * 14, lv + Math.sin(k * Math.PI) * 9, jump.z);
      jumper.rotation.set(0, jump.dir > 0 ? 0 : Math.PI, (0.5 - k) * 2.2 * jump.dir);
      if (k >= 1) {
        jump.active = false;
        jumper.visible = false;
        jump.next = 3 + r() * 4;
        for (let i = 0; i < 6; i++) fx.puff.emit(jumper.position.x, lv + 0.5, jump.z, (r() - 0.5) * 10, 6 + r() * 8, (r() - 0.5) * 10, 0.9 + r() * 0.6, 0.6, 0xe8f4ff);
        if (awake && Math.hypot(jump.x - lumi.x, jump.z - lumi.y) < 90) splash();
      }
    }

    emitT -= dt;
    if (emitT < 0) {
      emitT = 0.08;
      const a = r() * 6.28, d = 20 + r() * 60;
      fx.spark.emit(lumi.x + Math.cos(a) * d, lv + 0.3, lumi.y + Math.sin(a) * d * 0.6, 0, 1.5, 0, 0.35 + r() * 0.3, 1 + r(), pick([0x6af0ff, 0x8affe0, 0xb8a0ff], r()));
      if (s.reveal > 0.3) {
        fx.spark.emit(LAGOON.x + (r() - 0.5) * 34, lv + 0.2, LAGOON.z + (r() - 0.5) * 28, 0, 2, 0, 0.4 + r() * 0.3, 1.2, pick([0x5affe8, 0x9affff], r()));
        if (s.oki < 0.5 && r() < 0.4) fx.spark.emit(P.JAR[0] + (r() - 0.5) * 2, -3, P.JAR[1], 0, 6, 0, 0.5, 1.2, 0xe8ffff);
      }
      if (r() < 0.25) {
        const x = 44 + r() * 166, z = beachZ(x) - 3 - (s.tide > 0.5 ? 3 : 0);
        fx.puff.emit(x, lv + 0.4, z, (r() - 0.5) * 3, 1.5, 1.5, 1 + r() * 1.2, 1.1, 0xfff4f8);
      }
    }

    if (awake) {
      if (!surfOn) {
        surfOn = true;
        startSurf();
      }
      swellT -= dt;
      if (swellT < 0) {
        swellT = 0.5;
        surfSwell(s.tide);
      }
      gullT -= dt;
      if (gullT < 0) {
        gullT = 6 + r() * 8;
        gullCall();
      }
      clickT -= dt;
      if (clickT < 0) {
        clickT = 3 + r() * 4;
        for (const c of crabList) if (Math.hypot(c.x - lumi.x, c.z - lumi.y) < 30) { click(); break; }
      }
    }
  }

  function onSkill(id, lumi) {
    const lv = level(), f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (let i = 0; i < 14; i++) {
        const d = 10 + r() * 40;
        fx.puff.emit(lumi.x + f.x * d + (r() - 0.5) * 8, lv + 0.6, lumi.y + f.y * d + (r() - 0.5) * 8, f.x * 30, 3 + r() * 5, f.y * 30, 0.8 + r() * 0.8, 0.7, 0xf4fbff);
      }
    } else if (id === "grow") {
      for (let i = 0; i < 18; i++) {
        const a = r() * 6.28, d = 6 + r() * 24;
        fx.spark.emit(lumi.x + Math.cos(a) * d, Math.max(lv, groundY(lumi.x, lumi.y)) + 1, lumi.y + Math.sin(a) * d, 0, 8 + r() * 8, 0, 0.5, 1, pick([0x9aff7a, 0xd8ff9a, 0xff9ad8], r()));
      }
    } else if (id === "bubble") {
      for (let i = 0; i < 10; i++) fx.spark.emit(lumi.x + (r() - 0.5) * 10, 14, lumi.y + (r() - 0.5) * 8, (r() - 0.5) * 4, 10 + r() * 8, 0, 0.6 + r() * 0.5, 1.2, 0xe8ffff);
    } else if (id === "song") {
      s.dance = 4;
      for (let i = 0; i < 12; i++) fx.spark.emit(lumi.x + (r() - 0.5) * 8, 20 + r() * 4, lumi.y, (r() - 0.5) * 16, 10 + r() * 6, (r() - 0.5) * 6, 0.7, 1.6, pick(C.SHELL_COL, r()));
    }
  }

  return { update, onSkill };
}
