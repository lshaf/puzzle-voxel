import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { P, CURRENT, inDome } from "./layout.js";
import { seaMaterial } from "./sea.js";
import { startSea, blub, whale, swish } from "./sfx.js";

function fishGeo() {
  const v = new Vox(1);
  v.box(-1, 0, 0, 4, 2, 1, 0xffffff);
  v.set(0, 2, 0, 0xffffff);
  v.set(3, 1, 0, 0xffffff);
  v.set(-2, 1, 0, 0xe0e0e0);
  v.set(-3, 0, 0, 0xe0e0e0);
  v.set(-3, 2, 0, 0xe0e0e0);
  v.set(2, 1, 1, 0x202028);
  v.set(2, 1, -1, 0x202028);
  v.set(1, 0, 0, 0xfff8e0);
  const g = v.geometry(0);
  g.translate(-0.5, -1, -0.5);
  return g;
}

function jellyGeo() {
  const v = new Vox(1);
  for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j <= 3; j++) if (i * i + k * k + (j * 1.3) ** 2 <= 11) v.set(i, j, k, j === 0 ? 0xffd0f0 : 0xffffff);
  for (const [i, k] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, 1], [1, -1]]) for (let j = 1; j < 6; j++) v.set(i + (j % 2), -j, k, 0xffc0ec);
  const g = v.geometry(0);
  return g;
}

function crabGeo() {
  const v = new Vox(1);
  v.box(-2, 0, -1, 4, 2, 3, 0xffffff);
  for (const s of [-1, 1]) {
    v.set(s * 3, 1, 1, 0xffffff);
    v.set(s * 3, 2, 2, 0xffffff);
    v.set(s * 1, 2, 1, 0x202028);
    for (let l = 0; l < 3; l++) v.set(s * 3, 0, -1 + l, 0xf0d0c0);
  }
  return v.geometry(0);
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1616), o = new THREE.Object3D(), col = new THREE.Color(), fx = world.fx;

  const NF = 34, fish = new THREE.InstancedMesh(fishGeo(), seaMaterial(), NF);
  fish.castShadow = false;
  fish.frustumCulled = false;
  const schools = [
    { x: 214, y: 30, z: 26, rx: 18, rz: 9, sp: 0.35, pal: [0xff8a3a, 0xffb04a, 0xffffff] },
    { x: 26, y: 20, z: 98, rx: 16, rz: 26, sp: -0.3, pal: [0x4ab8ff, 0x7ad0ff, 0xffe04a] },
    { x: 130, y: 34, z: 14, rx: 30, rz: 8, sp: 0.25, pal: [0xffe04a, 0xff6a8a, 0x8affd0] },
  ];
  const F = [];
  for (let i = 0; i < NF; i++) {
    const sc = schools[i % 3];
    F.push({ s: sc, ph: r() * 6.28, off: [(r() - 0.5) * 8, (r() - 0.5) * 6, (r() - 0.5) * 8], size: 0.6 + r() * 0.4 + (i % 11 === 0 ? 0.5 : 0), dx: 0, dz: 0, x: sc.x, y: sc.y, z: sc.z });
    fish.setColorAt(i, col.setHex(pick(sc.pal, r())));
  }
  root.add(fish);

  const NB = 84, dots = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), NB);
  dots.material.color.setScalar(1.25);
  dots.castShadow = false;
  dots.frustumCulled = false;
  const vents = [[P.CASTLE[0] - 15, 24, P.CASTLE[1] - 15], [P.CASTLE[0] + 15, 26, P.CASTLE[1] + 15], [214, 6, 44], [190, 6, 44], [176, 6, 104], [30, 6, 132], [160, 6, 66], [54, 6, 152], [P.CLAM[0], 4, P.CLAM[1]], [228, 2, 140], [6, 2, 92]];
  const B = [];
  for (let i = 0; i < NB; i++) {
    const bubble = i < 54, v = vents[i % vents.length];
    B.push({ bubble, v, x: v[0], y: v[1] + r() * 60, z: v[2], ph: r() * 6.28, sp: 6 + r() * 8, s: bubble ? 0.4 + r() * 0.8 : 0.25 + r() * 0.3 });
    dots.setColorAt(i, col.setHex(bubble ? pick([0xe8fcff, 0xc8f4ff, 0xffffff], r()) : pick([0xb0fff0, 0xfff4c0, 0xd0e8ff], r())));
  }
  const raySpots = [[34, 84], [118, 30], [176, 112], [214, 58], [74, 146], [150, 76]];
  for (let i = 54; i < NB; i++) {
    const [x, z] = raySpots[i % raySpots.length];
    Object.assign(B[i], { x: x + (r() - 0.5) * 20, y: 8 + r() * 40, z: z + (r() - 0.5) * 16 });
  }
  root.add(dots);

  const NJ = 5, jelly = new THREE.InstancedMesh(jellyGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), NJ);
  jelly.material.color.setScalar(1.15);
  jelly.castShadow = false;
  jelly.frustumCulled = false;
  const J = [[226, 44, 120], [212, 52, 30], [12, 46, 60], [130, 60, 8], [170, 40, 150]].map(([x, y, z], i) => ({ x, y, z, ph: i * 1.7 }));
  for (let i = 0; i < NJ; i++) jelly.setColorAt(i, col.setHex([0xff9ad8, 0xb89aff, 0x9af0ff, 0xffb0c0, 0xd0a0ff][i]));
  root.add(jelly);

  const NC = 3, crabs = new THREE.InstancedMesh(crabGeo(), seaMaterial(), NC);
  crabs.castShadow = false;
  crabs.frustumCulled = false;
  const CR = [[176, 140, 16], [30, 150, 12], [226, 76, 10]].map(([x, z, span], i) => ({ x, z, span, ph: i * 2.1 }));
  for (let i = 0; i < NC; i++) crabs.setColorAt(i, col.setHex([0xe8503a, 0xff7a4a, 0xd84a5a][i]));
  root.add(crabs);

  const NS = 36, streakMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false });
  const streaks = new THREE.InstancedMesh(new THREE.BoxGeometry(3.2, 0.3, 0.3), streakMat, NS);
  streaks.castShadow = false;
  streaks.frustumCulled = false;
  const seg = [];
  let total = 0;
  for (let i = 0; i < CURRENT.length - 1; i++) {
    const [ax, az] = CURRENT[i], [bx, bz] = CURRENT[i + 1], L = Math.hypot(bx - ax, bz - az);
    seg.push({ ax, az, bx, bz, L, s0: total, yaw: Math.atan2(-(bz - az), bx - ax) });
    total += L;
  }
  const S = Array.from({ length: NS }, (_, i) => ({ u: (i / NS) * total, y: 2 + r() * 9, side: (r() - 0.5) * 8, sp: 16 + r() * 10 }));
  root.add(streaks);

  let gust = 0, gx = 0, gz = 0, sing = 0, whaleT = 9, blubT = 3;

  function update(dt, t, lumi, awake) {
    gust = Math.max(0, gust - dt * 0.8);
    sing = Math.max(0, sing - dt * 0.4);
    for (let i = 0; i < NF; i++) {
      const f = F[i], sc = f.s, a = t * sc.sp + f.ph * 0.2 + i * 0.05;
      const tx = sc.x + Math.cos(a) * sc.rx + f.off[0] + Math.sin(t * 0.7 + f.ph) * 2;
      const ty = sc.y + f.off[1] + Math.sin(t * 1.1 + f.ph) * 1.5 + sing * Math.sin(t * 4 + i) * 3;
      const tz = sc.z + Math.sin(a) * sc.rz + f.off[2];
      let px = f.x, pz = f.z;
      if (gust > 0) {
        const dx = f.x - gx, dz = f.z - gz, d = Math.hypot(dx, dz) + 1;
        if (d < 50) { f.dx += (dx / d) * gust * dt * 60; f.dz += (dz / d) * gust * dt * 60; }
      }
      f.dx *= 0.94;
      f.dz *= 0.94;
      f.x += (tx - f.x) * Math.min(1, dt * 2) + f.dx * dt;
      f.y += (ty - f.y) * Math.min(1, dt * 2);
      f.z += (tz - f.z) * Math.min(1, dt * 2) + f.dz * dt;
      const vx = f.x - px, vz = f.z - pz;
      o.position.set(f.x, f.y, f.z);
      o.rotation.set(0, Math.atan2(-vz, vx + 1e-5), Math.sin(t * 9 + i) * 0.08);
      o.scale.setScalar(f.size);
      o.updateMatrix();
      fish.setMatrixAt(i, o.matrix);
    }
    fish.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NB; i++) {
      const b = B[i];
      if (b.bubble) {
        b.y += b.sp * dt;
        if (b.y > 80) { b.y = b.v[1]; b.x = b.v[0]; b.z = b.v[2]; }
        const w = Math.sin(t * 3 + b.ph) * 0.8;
        o.position.set(b.x + w, b.y, b.z + Math.cos(t * 2.4 + b.ph) * 0.6);
        o.scale.setScalar(b.s * (1 + b.y * 0.006));
      } else {
        o.position.set(b.x + Math.sin(t * 0.3 + b.ph) * 4, b.y + Math.sin(t * 0.4 + b.ph * 2) * 3, b.z + Math.cos(t * 0.25 + b.ph) * 4);
        o.scale.setScalar(b.s * (0.5 + Math.pow(Math.max(0, Math.sin(t * 1.5 + b.ph * 3)), 3) * 1.4));
      }
      o.rotation.set(t + b.ph, t * 0.7, 0);
      o.updateMatrix();
      dots.setMatrixAt(i, o.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NJ; i++) {
      const j = J[i], p = Math.sin(t * 1.6 + j.ph);
      o.position.set(j.x + Math.sin(t * 0.13 + j.ph) * 8, j.y + Math.sin(t * 0.8 + j.ph) * 4 + p * 0.8, j.z + Math.cos(t * 0.11 + j.ph) * 6);
      o.rotation.set(Math.sin(t * 0.5 + j.ph) * 0.15, t * 0.2, 0);
      o.scale.set(1 + p * 0.12 + sing * 0.2, 1 - p * 0.15, 1 + p * 0.12 + sing * 0.2);
      o.updateMatrix();
      jelly.setMatrixAt(i, o.matrix);
    }
    jelly.instanceMatrix.needsUpdate = true;
    jelly.material.color.setScalar(1.1 + sing * 0.8);

    for (let i = 0; i < NC; i++) {
      const c = CR[i], k = Math.sin(t * 0.35 + c.ph);
      o.position.set(c.x + k * c.span, 0, c.z);
      o.rotation.set(0, 0, Math.sin(t * 14 + c.ph) * 0.05 * Math.abs(Math.cos(t * 0.35 + c.ph)));
      o.scale.setScalar(1);
      o.updateMatrix();
      crabs.setMatrixAt(i, o.matrix);
    }
    crabs.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NS; i++) {
      const s = S[i];
      s.u = (s.u + s.sp * dt) % total;
      let g = seg[0];
      for (let k = 0; k < seg.length; k++) if (s.u >= seg[k].s0) g = seg[k];
      const u = (s.u - g.s0) / g.L, x = g.ax + (g.bx - g.ax) * u, z = g.az + (g.bz - g.az) * u;
      const fade = Math.min(1, Math.min(s.u, total - s.u) / 20);
      o.position.set(x, s.y + Math.sin(t * 2 + i) * 0.5, z + s.side);
      o.rotation.set(0, g.yaw, 0);
      o.scale.set(0.6 + fade * 0.8, fade, fade);
      o.updateMatrix();
      streaks.setMatrixAt(i, o.matrix);
    }
    streaks.instanceMatrix.needsUpdate = true;

    if (!awake) return;
    startSea();
    whaleT -= dt;
    if (whaleT < 0) {
      whaleT = 22 + r() * 18;
      whale();
    }
    blubT -= dt;
    if (blubT < 0) {
      blubT = 2.5 + r() * 4;
      if (!inDome(lumi.x, lumi.y)) blub(1 + Math.floor(r() * 2));
    }
  }

  function onSkill(id, lumi) {
    const fx0 = lumi.face?.x ?? 1, fz0 = lumi.face?.y ?? 0;
    if (id === "gust") {
      gust = 1.4;
      gx = lumi.x;
      gz = lumi.y;
      for (let i = 0; i < 12; i++) fx.puff.emit(lumi.x + fx0 * (6 + r() * 20) + (r() - 0.5) * 8, 2 + r() * 12, lumi.y + fz0 * (6 + r() * 20) + (r() - 0.5) * 8, fx0 * 30, 4 + r() * 6, fz0 * 30, 0.7 + r() * 0.6, 1, pick([0xe8fcff, 0xc8f0ff], r()));
      swish();
    } else if (id === "song") {
      sing = 1;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 8, 16 + r() * 6, lumi.y + Math.sin(a) * 8, Math.cos(a) * 6, 8 + r() * 6, Math.sin(a) * 6, 0.6 + r() * 0.4, 1.4, pick([0xff9ad8, 0x9af0ff, 0xfff08a, 0xb87aff], r()));
      }
    } else if (id === "grow") {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 14, 1, lumi.y + Math.sin(a) * 14, 0, 10 + r() * 10, 0, 0.5 + r() * 0.4, 1, pick([0xb8ff8a, 0xff9ac0, 0x8af0e0], r()));
      }
    } else if (id === "bubble") {
      for (let i = 0; i < 8; i++) fx.puff.emit(lumi.x + fx0 * 10 + (r() - 0.5) * 6, 14 + r() * 6, lumi.y + fz0 * 10 + (r() - 0.5) * 6, (r() - 0.5) * 4, 10 + r() * 8, (r() - 0.5) * 4, 0.6 + r() * 0.5, 1.4, 0xe8fcff);
      blub(2);
    }
  }

  return { update, onSkill };
}
