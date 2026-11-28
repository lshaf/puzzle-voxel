import * as THREE from "three";
import { VoxelModel, rng } from "../../kit.js";
import { C } from "./palette.js";
import { groundY } from "./ground.js";
import { hik, psst, blub, gull, wave, bubble } from "./sfx.js";

function birdGeo() {
  const m = new VoxelModel(1);
  for (let x = -2; x <= 2; x++) m.set(x, 0, 0, C.gull[0]);
  m.set(3, 0, 0, 0xffb040);
  m.set(-3, 0, 0, C.gull[1]);
  for (let z = 1; z <= 5; z++) for (const s of [-1, 1]) {
    m.set(0, Math.round(z * 0.45), z * s, z > 3 ? 0x6a6a7a : C.gull[1]);
    if (z < 4) m.set(-1, Math.round(z * 0.45), z * s, C.gull[0]);
  }
  return m.geometry(0);
}

function crabGeo() {
  const m = new VoxelModel(0.6);
  for (let x = -2; x <= 2; x++) for (let z = -1; z <= 1; z++) m.set(x, 1, z, C.crab[x === 0 ? 1 : 0]);
  for (const s of [-1, 1]) {
    m.set(s * 3, 1, 1, C.crab[1]);
    m.set(s * 3, 2, 1, C.crab[0]);
    m.set(s, 2, 1, C.white);
    m.set(s, 3, 1, C.ink);
    for (const z of [-1, 0]) m.set(s * 2, 0, z, C.crab[1]);
  }
  return m.geometry(0);
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(4242), s = world.state;
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a1a });

  const NB = 7, birds = new THREE.InstancedMesh(birdGeo(), mat, NB);
  birds.frustumCulled = false;
  birds.castShadow = false;
  const B = [];
  for (let i = 0; i < NB; i++) B.push({ cx: i < 4 ? -50 : 430, cz: i < 4 ? -10 : 20, rad: 40 + r() * 30, y: 64 + r() * 34, a: r() * 6.28, w: (0.25 + r() * 0.15) * (i % 2 ? 1 : -1), ph: r() * 6.28 });
  root.add(birds);

  const NC = 4, crabs = new THREE.InstancedMesh(crabGeo(), mat, NC);
  crabs.frustumCulled = false;
  crabs.castShadow = false;
  const K = [];
  for (let i = 0; i < NC; i++) K.push({ home: [[54, 252], [316, 254], [2, 210], [380, 200]][i], x: 0, off: 0, tgt: 0, wait: r() * 3, scared: 0 });
  root.add(crabs);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
  let gullT = 4, waveT = 2, blubT = 1.5, lastVent = 0, lastGey = 0, rumbleT = 0;

  return function tick(dt, t, lumi, awake) {
    for (let i = 0; i < NB; i++) {
      const b = B[i];
      b.a += b.w * dt;
      const x = b.cx + Math.cos(b.a) * b.rad, z = b.cz + Math.sin(b.a) * b.rad * 0.6, y = b.y + Math.sin(t * 0.7 + b.ph) * 4;
      const yaw = Math.atan2(-Math.cos(b.a) * b.w * 0.6, -Math.sin(b.a) * b.w);
      const flap = Math.sin(t * 7 + b.ph);
      q.setFromEuler(e.set(0, yaw, Math.sin(t * 0.7 + b.ph) * 0.15));
      m4.compose(p.set(x, y, z), q, sc.set(1.3, 1.3 * (0.25 + 0.75 * (flap * 0.5 + 0.5)), 1.3));
      birds.setMatrixAt(i, m4);
    }
    birds.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NC; i++) {
      const c = K[i], hx = c.home[0] + c.off, hz = c.home[1], d = Math.hypot(lumi.x - hx, lumi.y - hz);
      if (d < 26 && c.scared <= 0) {
        c.scared = 2.5;
        c.tgt = c.off + (lumi.x < hx ? 10 : -10);
      }
      c.scared -= dt;
      c.wait -= dt;
      if (c.wait <= 0 && c.scared <= 0) {
        c.wait = 2 + r() * 4;
        c.tgt = (r() - 0.5) * 16;
      }
      const sp = c.scared > 0 ? 26 : 9, dx = c.tgt - c.off;
      const moving = Math.abs(dx) > 0.3;
      if (moving) c.off += Math.sign(dx) * Math.min(Math.abs(dx), sp * dt);
      m4.compose(p.set(hx, groundY(hx, hz) + 0.2 + (moving ? Math.abs(Math.sin(t * 22)) * 0.3 : 0), hz), q.setFromEuler(e.set(0, Math.sin(t * 0.3 + i) * 0.2, 0)), sc.set(1, 1, 1));
      crabs.setMatrixAt(i, m4);
    }
    crabs.instanceMatrix.needsUpdate = true;

    if (s.hicNow) {
      s.hicNow = false;
      if (awake) hik();
    }
    const vp = s.vent.puff > 0;
    if (vp && !lastVent && awake) psst(0.8);
    lastVent = vp;
    const gp = s.gey.puff > 0;
    if (gp && !lastGey && awake) psst(s.capOff ? 1.6 : 0.4);
    lastGey = gp;
    rumbleT -= dt;
    if ((s.vent.rumble > 0.2 || (s.capOff && s.gey.rumble > 0.2)) && rumbleT <= 0) {
      rumbleT = 0.5;
      if (awake) blub();
    }
    if (!awake) return;
    gullT -= dt;
    if (gullT <= 0) {
      gullT = 8 + r() * 8;
      gull();
    }
    waveT -= dt;
    if (waveT <= 0) {
      waveT = 4 + r() * 3;
      wave();
    }
    blubT -= dt;
    if (blubT <= 0) {
      blubT = 1.6 + r() * 2.4;
      bubble();
    }
  };
}
