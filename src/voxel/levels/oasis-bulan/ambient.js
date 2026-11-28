import * as THREE from "three";
import { VoxelModel, rng, wind } from "../../kit.js";
import { C } from "./palette.js";
import { groundY } from "./ground.js";
import { P, POND, ridgeX } from "./layout.js";
import { cricket, frog, hoot, breeze, trickle } from "./sfx.js";

function scarabGeo() {
  const m = new VoxelModel(0.5);
  for (let x = -3; x <= 3; x++)
    for (let z = -2; z <= 2; z++)
      for (let y = 0; y <= 2; y++) {
        if ((x / 3.4) ** 2 + (z / 2.5) ** 2 + ((y - 0.4) / 2.2) ** 2 > 1) continue;
        m.set(x, y + 1, z, y === 2 && Math.abs(z) < 1 && x > -2 ? C.scarabShine : z === 0 && y > 0 ? C.dark : C.scarab[(x + y + 9) % 3]);
      }
  m.box(4, 1, -1, 2, 2, 3, C.dark);
  m.set(6, 2, -1, C.gold[1]);
  m.set(6, 2, 1, C.gold[1]);
  for (const x of [-2, 0, 2]) for (const z of [-3, 3]) m.set(x, 0, z, C.dark);
  const g = m.geometry(0.05);
  g.translate(-0.25, 0, -0.25);
  return g;
}

function ballGeo() {
  const m = new VoxelModel(0.6);
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (x * x + y * y + z * z <= 9.5) m.set(x, y, z, (x + y + z) % 3 === 0 ? C.sandDeep[0] : C.sand[(x * 3 + y + z * 5 + 30) % 5]);
  const g = m.geometry(0.04);
  g.translate(-0.3, -0.3, -0.3);
  return g;
}

function fishGeo() {
  const m = new VoxelModel(0.5);
  for (let x = -4; x <= 3; x++) {
    const h = x > 1 ? 1 : x < -2 ? 0 : 1;
    for (let y = -h; y <= h; y++) m.set(x, y, 0, y > 0 ? 0xff9a5a : 0xffd0a0);
  }
  m.set(-5, 1, 0, 0xff7a3a);
  m.set(-5, -1, 0, 0xff7a3a);
  m.set(2, 0, 0, C.dark);
  const g = m.geometry(0);
  g.center();
  return g;
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(5150), s = world.state, fx = world.fx;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1);

  const NS = 3, bodies = new THREE.InstancedMesh(scarabGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a2a22 }), NS), balls = new THREE.InstancedMesh(ballGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), NS);
  bodies.castShadow = balls.castShadow = false;
  bodies.frustumCulled = balls.frustumCulled = false;
  root.add(bodies, balls);
  const SC = [
    { cx: P.SCARAB[0], cz: P.SCARAB[1], R: 10, a: 0, w: 0.22, ball: 1.6, kick: 0, kx: 0, kz: 0, rush: 0 },
    { cx: P.SCARAB[0] + 16, cz: P.SCARAB[1] + 10, R: 6, a: 2, w: -0.3, ball: 1.1, kick: 0, kx: 0, kz: 0, rush: 0 },
    { cx: 200, cz: 104, R: 7, a: 4, w: 0.26, ball: 1.3, kick: 0, kx: 0, kz: 0, rush: 0 },
  ];

  const NM = 26, motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff }), NM);
  motes.frustumCulled = false;
  motes.castShadow = false;
  const MT = [], mc = new THREE.Color();
  for (let i = 0; i < NM; i++) {
    const atF = i >= 16;
    MT.push({ cx: atF ? 124 + (r() - 0.5) * 30 : POND.x + (r() - 0.5) * POND.rx * 1.5, cz: atF ? 40 + (r() - 0.5) * 24 : POND.z + (r() - 0.5) * POND.rz * 1.4, y: 3 + r() * 14, a: r() * 6.28, w: 0.2 + r() * 0.4, rad: 3 + r() * 8, ph: r() * 6.28, bl: 0.7 + r() * 1.4, f: atF });
    motes.setColorAt(i, mc.setHex(i % 3 === 0 ? 0xbff4ff : i % 3 === 1 ? 0x9affe0 : 0xfff0c0).multiplyScalar(2.4));
  }
  root.add(motes);

  const NH = 8, moths = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.3, 0.9), new THREE.MeshLambertMaterial({ color: 0xf0e4d0, emissive: 0x403020 }), NH);
  moths.frustumCulled = false;
  moths.castShadow = false;
  root.add(moths);
  const MH = [];
  for (let i = 0; i < NH; i++) MH.push({ L: P.LAMPS[i % 2], a: r() * 6.28, w: 1.4 + r() * 1.4, rad: 3 + r() * 4, y: 15 + r() * 6, ph: r() * 6.28 });

  const fish = new THREE.Mesh(fishGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x301008 }));
  fish.castShadow = false;
  fish.visible = false;
  root.add(fish);
  const F = { t: 0, next: 4, x: 0, z: 0, dx: 1 };

  world.hooks.gust = (x, z, fx0, fz0) => {
    for (const b of SC) {
      const bx = b.cx + Math.cos(b.a) * b.R, bz = b.cz + Math.sin(b.a) * b.R, dx = bx - x, dz = bz - z, d = Math.hypot(dx, dz);
      if (d > 60 || (d > 8 && (dx * fx0 + dz * fz0) / d < 0.2)) continue;
      b.kick = 1;
      b.kx = fx0;
      b.kz = fz0;
      b.rush = 2.2;
    }
  };

  let cricketCd = 1.5, hootCd = 18, breezeCd = 5, frogCd = 4, trickleCd = 1, wispCd = 0.5;

  return function tick(dt, t, lumi, awake) {
    wind.value = t;

    for (let i = 0; i < NS; i++) {
      const b = SC[i];
      b.rush = Math.max(0, b.rush - dt);
      b.a += b.w * dt * (1 + b.rush * 2.5);
      b.kick = Math.max(0, b.kick - dt * 0.45);
      const x = b.cx + Math.cos(b.a) * b.R, z = b.cz + Math.sin(b.a) * b.R, dir = Math.sign(b.w);
      const tx = -Math.sin(b.a) * dir, tz = Math.cos(b.a) * dir, k = Math.sin(b.kick * Math.PI * 0.5) * 16;
      const y = groundY(x, z);
      e.set(0, Math.atan2(tz, -tx) + Math.PI, Math.sin(t * 14 + i) * 0.06);
      q.setFromEuler(e);
      bodies.setMatrixAt(i, m4.compose(pos.set(x - tx * 1.2, y, z - tz * 1.2), q, sc.set(1, 1, 1)));
      const bx = x + tx * (b.ball + 2.2) + b.kx * k, bz = z + tz * (b.ball + 2.2) + b.kz * k, roll = b.a * b.R / b.ball + b.kick * 9;
      e.set(roll * tz, 0, -roll * tx);
      q.setFromEuler(e);
      balls.setMatrixAt(i, m4.compose(pos.set(bx, groundY(bx, bz) + b.ball * 1.05, bz), q, sc.setScalar(b.ball / 1.8)));
      if (i === 0) {
        world.scarab.x = x;
        world.scarab.z = z;
      }
    }
    bodies.instanceMatrix.needsUpdate = balls.instanceMatrix.needsUpdate = true;

    const boost = s.finale;
    for (let i = 0; i < NM; i++) {
      const f = MT[i];
      f.a += f.w * dt;
      let x = f.cx + Math.cos(f.a) * f.rad, z = f.cz + Math.sin(f.a * 1.3) * f.rad * 0.6;
      const y = f.y + Math.sin(t * 0.9 + f.ph) * 2.5 + boost * 8;
      const dx = x - lumi.x, dz = z - lumi.y, d = Math.hypot(dx, dz);
      if (d < 14) {
        x += (dx / (d || 1)) * (14 - d) * 0.6;
        z += (dz / (d || 1)) * (14 - d) * 0.6;
      }
      const on = f.f ? Math.max(s.fill, boost) : 1;
      const k = Math.pow(Math.max(0, Math.sin(t * f.bl + f.ph)), 3) * (0.5 + boost * 0.7) * on;
      m4.makeScale(k, k, k).setPosition(x, y, z);
      motes.setMatrixAt(i, m4);
    }
    motes.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NH; i++) {
      const h = MH[i];
      h.a += h.w * dt;
      const x = h.L[0] + Math.cos(h.a) * h.rad, z = h.L[1] + Math.sin(h.a) * h.rad * 0.8, y = h.y + Math.sin(t * 3 + h.ph) * 1.5;
      e.set(Math.sin(t * 30 + h.ph) * 0.9, -h.a, 0);
      q.setFromEuler(e);
      moths.setMatrixAt(i, m4.compose(pos.set(x, y, z), q, sc.set(1, 1, 1)));
    }
    moths.instanceMatrix.needsUpdate = true;

    F.next -= dt;
    if (F.next < 0 && !fish.visible) {
      F.t = 0;
      const a = r() * 6.28, rr = 0.3 + r() * 0.4;
      F.x = POND.x + Math.cos(a) * POND.rx * rr;
      F.z = POND.z + 6 + Math.sin(a) * POND.rz * rr;
      F.dx = r() < 0.5 ? 1 : -1;
      fish.visible = true;
      fx.splash.emit(F.x, -0.6, F.z, 0, 14, 0, 0.6, 0.5, 0xbff4ff);
    }
    if (fish.visible) {
      F.t += dt / 1.1;
      const k = F.t;
      fish.position.set(F.x + F.dx * k * 10, -1 + Math.sin(k * Math.PI) * 8, F.z);
      fish.rotation.set(0, F.dx > 0 ? 0 : Math.PI, (0.5 - k) * 2.2 * F.dx);
      if (k >= 1) {
        fish.visible = false;
        F.next = 6 + r() * 9;
        for (let j = 0; j < 6; j++) fx.splash.emit(F.x + F.dx * 10, -0.6, F.z, (Math.random() - 0.5) * 12, 10 + Math.random() * 12, (Math.random() - 0.5) * 12, 0.6, 0.6, 0x9ff0ff);
      }
    }

    wispCd -= dt;
    if (wispCd < 0) {
      wispCd = 0.18;
      const zz = 10 + Math.random() * 100, xx = ridgeX(zz) - 2 + Math.random() * 4, alt = Math.random() < 0.5;
      const x = alt ? 20 + Math.random() * 200 : xx, z = alt ? 6 + Math.random() * 14 : zz, y = groundY(x, z);
      fx.sand.emit(x, y + 1, z, 10 + Math.random() * 10, 1 + Math.random() * 2, (Math.random() - 0.5) * 4, 0.5 + Math.random() * 0.4, 1.4, Math.random() < 0.5 ? C.sand[0] : C.sandLit[0]);
    }

    if (!awake) return;
    cricketCd -= dt;
    if (cricketCd < 0) {
      cricketCd = 0.7 + Math.random() * 2.4;
      cricket();
    }
    frogCd -= dt;
    if (frogCd < 0) {
      frogCd = 3 + Math.random() * 6;
      if (Math.hypot(lumi.x - POND.x, lumi.y - POND.z) < 90) frog();
    }
    hootCd -= dt;
    if (hootCd < 0) {
      hootCd = 18 + Math.random() * 16;
      hoot();
    }
    breezeCd -= dt;
    if (breezeCd < 0) {
      breezeCd = 9 + Math.random() * 9;
      breeze();
    }
    trickleCd -= dt;
    if (trickleCd < 0) {
      trickleCd = 0.9 + Math.random();
      if (s.spring > 0.5 && Math.hypot(lumi.x - P.SPRING[0], lumi.y - P.SPRING[1]) < 80) trickle();
      else if (s.finale > 0.3) trickle();
    }
  };
}
