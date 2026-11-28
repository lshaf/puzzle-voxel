import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";

import { P, POND, PLAZA, ISLET } from "./layout.js";
import { startNight, twinkle } from "./sfx.js";

function mothGeo() {
  const v = new Vox(1);
  v.box(0, 0, -1, 1, 1, 3, 0xd8d0f0);
  for (const s of [-1, 1]) {
    v.set(s, 0, 0, 0xffffff);
    v.set(s * 2, 0, 0, 0xffffff);
    v.set(s * 2, 0, 1, 0xf0e8ff);
    v.set(s, 0, -1, 0xe8e0ff);
  }
  const g = v.geometry(0);
  g.translate(-0.5, -0.5, -0.5);
  return g;
}

function rabbitGeo() {
  const v = new Vox(1);
  v.box(-2, 0, -1, 4, 3, 3, 0xf4f2ff);
  v.box(1, 2, -1, 3, 3, 3, 0xffffff);
  v.set(2, 5, -1, 0xffffff);
  v.set(2, 6, -1, 0xffd0e0);
  v.set(2, 5, 1, 0xffffff);
  v.set(2, 6, 1, 0xffd0e0);
  v.set(4, 3, 0, 0xff9ab8);
  v.set(3, 4, -1, 0x2a2440);
  v.set(3, 4, 1, 0x2a2440);
  v.set(-3, 1, 0, 0xffffff);
  const g = v.geometry(0);
  g.translate(-0.5, 0, -0.5);
  return g;
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1919), o = new THREE.Object3D(), col = new THREE.Color(), s = world.state;

  const NM = 46, mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  mat.color.setScalar(1.5);
  const motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat, NM);
  motes.frustumCulled = false;
  motes.castShadow = false;
  const spots = [[56, 96, 30], [POND.x, POND.z, 22], [PLAZA.x, PLAZA.z, 40], [ISLET.x, ISLET.z, 20], [P.MACHINE[0], P.MACHINE[1], 26], [110, 180, 30], [230, 190, 26], [300, 60, 24]];
  const M = [];
  for (let i = 0; i < NM; i++) {
    const sp = spots[i % spots.length];
    M.push({ cx: sp[0], cz: sp[1], rad: sp[2], a: r() * 6.28, sp: 0.15 + r() * 0.25, y: 4 + r() * 18, ph: r() * 6.28, vx: 0, vz: 0, x: sp[0], z: sp[1], s: 0.6 + r() * 0.7 });
    motes.setColorAt(i, col.setHex(pick([0xe8f0ff, 0xc8e0ff, 0xffeeb8, 0xe0d0ff], r())));
  }
  root.add(motes);

  const NT = 8, moths = new THREE.InstancedMesh(mothGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x5a5080 }), NT);
  moths.frustumCulled = false;
  moths.castShadow = false;
  const T = [];
  for (let i = 0; i < NT; i++) {
    const a = (i / NT) * Math.PI * 2;
    T.push({ a, rest: [P.BUD[0] + Math.cos(a) * 3.5, 9 + (i % 3) * 2.4, P.BUD[1] + Math.sin(a) * 3], lamp: P.LAMPS[i % P.LAMPS.length], ph: r() * 6.28, x: 0, y: 0, z: 0 });
  }
  root.add(moths);

  const NR = 2, rabbits = new THREE.InstancedMesh(rabbitGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x303048 }), NR);
  rabbits.frustumCulled = false;
  rabbits.castShadow = false;
  const RB = [{ x: 22, z: 70, ax: 14, az: 18, ph: 0 }, { x: 232, z: 200, ax: 22, az: 8, ph: 2 }];
  root.add(rabbits);

  let gust = 0, gx = 0, gz = 0, sing = 0, glowPull = 0, tw = 3, started = false;

  function onSkill(id, lumi) {
    if (id === "gust") {
      gust = 1;
      gx = lumi.face?.x ?? 1;
      gz = lumi.face?.y ?? 0;
      for (const m of M) {
        const dx = m.x - lumi.x, dz = m.z - lumi.y, d = Math.hypot(dx, dz);
        if (d < 50) {
          m.vx += gx * 40 * (1 - d / 50);
          m.vz += gz * 40 * (1 - d / 50);
        }
      }
    }
    if (id === "song") sing = 1;
    if (id === "glow") glowPull = lumi.glowing ? 1 : 0;
    if (id === "grow") world.sparkleAt(lumi.x, 3, lumi.y, 10, [0xc8f0ff, 0xe8d8ff, 0xfff0c0]);
  }

  function update(dt, t, lumi, awake) {
    if (awake && !started) {
      started = true;
      startNight();
    }
    if (awake) {
      tw -= dt;
      if (tw <= 0) {
        tw = 4 + r() * 6;
        twinkle();
      }
    }
    gust = Math.max(0, gust - dt * 0.8);
    sing = Math.max(0, sing - dt * 0.35);
    const pull = lumi.glowing ? 1 : 0;
    for (let i = 0; i < NM; i++) {
      const m = M[i];
      m.a += dt * m.sp * (1 + sing * 2);
      let tx = m.cx + Math.cos(m.a) * m.rad * (0.6 + 0.4 * Math.sin(m.a * 0.7 + m.ph)), tz = m.cz + Math.sin(m.a * 1.3) * m.rad * 0.7;
      const dl = Math.hypot(lumi.x - m.x, lumi.y - m.z);
      if (pull && dl < 46) {
        tx = lumi.x + Math.cos(m.a * 3 + i) * 9;
        tz = lumi.y + Math.sin(m.a * 3 + i) * 7;
      }
      m.x += (tx - m.x) * Math.min(1, dt * 0.8) + m.vx * dt;
      m.z += (tz - m.z) * Math.min(1, dt * 0.8) + m.vz * dt;
      m.vx *= Math.pow(0.1, dt);
      m.vz *= Math.pow(0.1, dt);
      const y = m.y + Math.sin(t * 1.3 + m.ph) * 2 + sing * Math.sin(t * 5 + i) * 3 + (pull && dl < 46 ? 6 : 0);
      const k = m.s * (0.55 + 0.45 * Math.sin(t * 2.6 + m.ph * 3)) * (1 + s.wake * 0.5);
      o.position.set(m.x, y, m.z);
      o.rotation.set(t + i, t * 0.7, 0);
      o.scale.setScalar(Math.max(0.01, k));
      o.updateMatrix();
      motes.setMatrixAt(i, o.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NT; i++) {
      const m = T[i], fly = s.moths, [lx, lz] = m.lamp;
      const a = t * (0.9 + (i % 3) * 0.2) + m.ph;
      const fx = lx + Math.cos(a) * 5, fy = 15 + Math.sin(a * 1.7) * 2, fz = lz + Math.sin(a) * 4;
      const sx = m.rest[0], sy = m.rest[1] + Math.sin(t * 1.5 + i) * 0.2 - s.budDroop * 5, sz = m.rest[2];
      const k = fly < 1 ? fly : 1, arc = Math.sin(k * Math.PI) * 30;
      m.x = sx + (fx - sx) * k;
      m.y = sy + (fy - sy) * k + arc;
      m.z = sz + (fz - sz) * k;
      o.position.set(m.x, m.y, m.z);
      o.rotation.set(0, fly > 0 ? -a : m.a, 0);
      const flap = fly > 0 ? 0.3 + Math.abs(Math.sin(t * 22 + i)) * 0.9 : 0.85 + Math.sin(t * 2 + i) * 0.1;
      o.scale.set(flap, 1, 1);
      o.updateMatrix();
      moths.setMatrixAt(i, o.matrix);
    }
    moths.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NR; i++) {
      const b = RB[i], sp = 0.25 + sing * 0.8 + s.wake * 0.3, u = t * sp + b.ph;
      const hop = Math.abs(Math.sin(u * 6)) * (2.5 + sing * 3);
      const x = b.x + Math.sin(u) * b.ax, z = b.z + Math.sin(u * 0.7) * b.az;
      const dx = Math.cos(u) * b.ax, dz = Math.cos(u * 0.7) * 0.7 * b.az;
      o.position.set(x, hop, z);
      o.rotation.set(0, Math.atan2(-dz, dx), 0);
      o.scale.setScalar(1.1);
      o.updateMatrix();
      rabbits.setMatrixAt(i, o.matrix);
    }
    rabbits.instanceMatrix.needsUpdate = true;

  }

  return { update, onSkill };
}


