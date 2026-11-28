import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { P, CHASM } from "./layout.js";
import { startCave, drip, tink, swish, blub } from "./sfx.js";

const LAMPS = [[26, 13, 221], [140, 12, 223], [268, 13, 181], [160, 14, 33], [92, 11, 161], [346, 12, 143], [56, 12, 27], [196, 11, 123], [300, 12, 43]];
const DRIPS = [[70, 30, 14], [150, 34, 12], [250, 32, 12], [320, 30, 13], [24, 28, 10], [236, 20, 75]];

export function addAmbient(scene, world) {
  const r = rng(1819), o = new THREE.Object3D(), col = new THREE.Color(), fx = world.fx, s = world.state;
  const NM = 40, NC = 34, NL = 27, ND = DRIPS.length, N = NM + NC + NL + ND;
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  mat.color.setScalar(1.3);
  const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, N);
  dots.castShadow = false;
  dots.frustumCulled = false;
  scene.add(dots);
  const A = [];
  for (let i = 0; i < NM; i++) {
    A.push({ k: 0, x: 10 + r() * 340, y: 4 + r() * 40, z: 20 + r() * 210, ph: r() * 6.28, s: 0.25 + r() * 0.3, vx: 0, vz: 0 });
    dots.setColorAt(i, col.setHex(pick([0xffe8b0, 0xffd0f0, 0xc8f0ff], r())));
  }
  for (let i = 0; i < NC; i++) {
    const [x0, z0, x1, z1] = pick(CHASM, r());
    A.push({ k: 1, x: x0 + 3 + r() * (x1 - x0 - 6), y: -44 + r() * 50, z: z0 + 3 + r() * (z1 - z0 - 6), ph: r() * 6.28, s: 0.35 + r() * 0.4, sp: 4 + r() * 6, vx: 0, vz: 0 });
    dots.setColorAt(NM + i, col.setHex(pick([0xff8ae8, 0x8af0ff, 0xc8a0ff, 0xb8ff8a], r())));
  }
  for (let i = 0; i < NL; i++) {
    const L = LAMPS[i % LAMPS.length];
    A.push({ k: 2, L, x: L[0], y: L[1], z: L[2], ph: r() * 6.28, s: 0.35, sp: 1.5 + r() * 1.5, rad: 3 + r() * 3, vx: 0, vz: 0 });
    dots.setColorAt(NM + NC + i, col.setHex(pick([0xfff0a0, 0xffd27a], r())));
  }
  for (let i = 0; i < ND; i++) {
    const d = DRIPS[i];
    A.push({ k: 3, d, x: d[0], y: d[1] - r() * d[1], z: d[2], ph: r() * 6.28, s: 0.5, wait: r() * 3, vy: 0, vx: 0, vz: 0 });
    dots.setColorAt(NM + NC + NL + i, col.setHex(0xa8e8ff));
  }

  let gust = 0, gx = 0, gz = 0, gfx = 1, gfz = 0, sing = 0, tinkT = 3, dripSound = 0;

  function update(dt, t, lumi, awake) {
    gust = Math.max(0, gust - dt * 0.9);
    sing = Math.max(0, sing - dt * 0.35);
    for (let i = 0; i < N; i++) {
      const a = A[i];
      let x, y, z, sc = a.s;
      if (gust > 0 && a.k !== 3) {
        const dx = a.x - gx, dz = a.z - gz, d = Math.hypot(dx, dz) + 1;
        if (d < 60 && (dx * gfx + dz * gfz) > -5) { a.vx += gfx * gust * dt * 40; a.vz += gfz * gust * dt * 40; }
      }
      a.vx *= 0.95;
      a.vz *= 0.95;
      if (a.k === 0) {
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        x = a.x + Math.sin(t * 0.21 + a.ph) * 6;
        y = a.y + Math.sin(t * 0.33 + a.ph * 2) * 4 + sing * Math.sin(t * 3 + a.ph) * 3;
        z = a.z + Math.cos(t * 0.17 + a.ph) * 6;
        sc *= 0.5 + Math.pow(Math.max(0, Math.sin(t * 1.3 + a.ph * 3)), 3) * 1.3 + sing;
      } else if (a.k === 1) {
        a.y += a.sp * dt;
        if (a.y > 8) a.y = -44;
        x = a.x + Math.sin(t * 1.1 + a.ph) * 1.5;
        y = a.y;
        z = a.z + Math.cos(t * 0.9 + a.ph) * 1.5;
        sc *= Math.min(1, (8 - a.y) / 10) * (0.7 + 0.3 * Math.sin(t * 4 + a.ph));
      } else if (a.k === 2) {
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        const L = a.L, w = t * a.sp + a.ph;
        a.x += (L[0] - a.x) * dt * 0.5;
        a.z += (L[2] - a.z) * dt * 0.5;
        x = a.x + Math.cos(w) * a.rad;
        y = L[1] + Math.sin(w * 1.7) * 2;
        z = a.z + Math.sin(w) * a.rad;
        sc *= 0.7 + Math.abs(Math.sin(t * 14 + a.ph)) * 0.6;
      } else {
        if (a.wait > 0) {
          a.wait -= dt;
          a.y = a.d[1];
          sc = 0.3 + (1 - Math.min(1, a.wait)) * 0.4;
        } else {
          a.vy -= 60 * dt;
          a.y += a.vy * dt;
          if (a.y < 0.4) {
            a.y = a.d[1];
            a.vy = 0;
            a.wait = 2 + r() * 4;
            if (awake && Math.hypot(lumi.x - a.d[0], lumi.y - a.d[2]) < 70) dripSound = 1;
            fx.spark.emit(a.d[0], 0.6, a.d[2], 0, 6, 0, 0.3, 0.35, 0xa8e8ff);
          }
        }
        x = a.d[0];
        y = a.y;
        z = a.d[2];
      }
      o.position.set(x, y, z);
      o.rotation.set(t + a.ph, t * 0.7, 0);
      o.scale.setScalar(Math.max(0.001, sc));
      o.updateMatrix();
      dots.setMatrixAt(i, o.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
    if (!awake) return;
    startCave();
    if (dripSound) {
      dripSound = 0;
      drip();
    }
    tinkT -= dt;
    if (tinkT < 0) {
      tinkT = 1.5 + r() * 3.5;
      tink();
    }
  }

  function onSkill(id, lumi) {
    const fx0 = lumi.face?.x ?? 1, fz0 = lumi.face?.y ?? 0;
    if (id === "gust") {
      gust = 1.4;
      gx = lumi.x;
      gz = lumi.y;
      gfx = fx0;
      gfz = fz0;
      s.batStir = Math.max(s.batStir, Math.hypot(lumi.x - P.BATS[0], lumi.y - P.BATS[1]) < 60 ? 1 : 0);
      for (let i = 0; i < 12; i++) fx.puff.emit(lumi.x + fx0 * (6 + r() * 20) + (r() - 0.5) * 8, 1 + r() * 4, lumi.y + fz0 * (6 + r() * 20) + (r() - 0.5) * 8, fx0 * 34, 3 + r() * 5, fz0 * 34, 0.9 + r() * 0.8, 1, pick([0xd8b88a, 0xc8a478, 0xe6caa0], r()));
      swish();
    } else if (id === "song") {
      sing = 1;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 8, 16 + r() * 6, lumi.y + Math.sin(a) * 8, Math.cos(a) * 6, 8 + r() * 6, Math.sin(a) * 6, 0.6 + r() * 0.4, 1.3, pick([0xff9ad8, 0x9af0ff, 0xfff08a, 0xb87aff], r()));
      }
    } else if (id === "grow") {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 14, 1, lumi.y + Math.sin(a) * 14, 0, 10 + r() * 10, 0, 0.5 + r() * 0.4, 1, pick([0xb8ff8a, 0xff9ac0, 0x8af0e0], r()));
      }
    } else if (id === "bubble") {
      for (let i = 0; i < 8; i++) fx.puff.emit(lumi.x + fx0 * 10 + (r() - 0.5) * 6, 14 + r() * 6, lumi.y + fz0 * 10 + (r() - 0.5) * 6, (r() - 0.5) * 4, 10 + r() * 8, (r() - 0.5) * 4, 0.6 + r() * 0.5, 1.2, 0xe8f4ff);
      blub(2);
    }
  }

  return { update, onSkill };
}
