import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { chirp } from "../../../audio/sfx.js";
import { P, POLLEN, SPOTS } from "./layout.js";
import { C } from "./palette.js";
import { groundY, brookX, inBrook, inside, V, WATER_Y } from "./ground.js";

const TAU = Math.PI * 2;
const HUES = [0xff9ac8, 0xfff07a, 0x8ac8ff, 0xc8a8ff, 0xffa860, 0xffffff];

function inst(root, geo, mat, n) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.frustumCulled = false;
  m.castShadow = false;
  m.receiveShadow = false;
  root.add(m);
  return m;
}

function butterflyGeo() {
  const m = new VoxelModel(0.5);
  for (let z = -2; z <= 2; z++) m.set(0, 0, z, 0x3a2a30);
  m.set(0, 1, 3, 0x3a2a30);
  m.set(-1, 1, 3, 0x3a2a30);
  m.set(1, 1, 3, 0x3a2a30);
  for (const s of [-1, 1])
    for (let i = 1; i <= 5; i++)
      for (let z = -3; z <= 3; z++) {
        const fw = z >= 0, lim = fw ? 5 - Math.max(0, z - 1) : 4 + Math.min(0, z + 1);
        if (i > lim || (fw && z === 3 && i > 3) || (!fw && z === -3 && i > 2)) continue;
        const edge = i === lim || (fw && z === 3) || (!fw && z === -3);
        const spot = (i === 3 && z === 1) || (i === 2 && z === -1);
        m.set(s * i, 0, z, edge ? 0x6a6a72 : spot ? 0xfff8e0 : 0xffffff);
      }
  const g = m.geometry(0.03);
  g.translate(-0.25, -0.25, -0.25);
  return g;
}

function dragonGeo() {
  const m = new VoxelModel(0.4);
  for (let z = -6; z <= 2; z++) m.set(0, 0, z, z > 0 ? 0x1a5a8a : z > -2 ? 0x2ab8d8 : 0x3ad0e8);
  m.set(-1, 0, 2, 0x1a3a5a);
  m.set(1, 0, 2, 0x1a3a5a);
  for (const s of [-1, 1]) for (let i = 1; i <= 6; i++) for (const z of [0, -2]) m.set(s * i, 1, z, i === 6 ? 0xb8d8e8 : 0xe8f8ff);
  const g = m.geometry(0.02);
  g.translate(-0.2, -0.2, -0.2);
  return g;
}

function fluffGeo() {
  const m = new VoxelModel(0.3);
  m.set(0, 0, 0, 0xffffff);
  for (const [a, b, c] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1]]) m.set(a, b, c, 0xffffff);
  m.set(0, -1, 0, 0xd8d0c0);
  m.set(0, -2, 0, 0x8a6a4a);
  const g = m.geometry(0);
  g.translate(-0.15, -0.15, -0.15);
  return g;
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1212);
  const o = new THREE.Object3D(), col = new THREE.Color(), state = world.state ?? {};

  const meadow = (out, i) => {
    for (let k = 0; k < 30; k++) {
      const x = 12 + r() * 216, z = 12 + r() * 140;
      if (!inside(Math.floor(x / V), Math.floor(z / V)) || inBrook(x, z)) continue;
      if (Math.hypot(x - P.TREE[0], z - P.TREE[1]) < 24 || Math.hypot(x - P.MILL[0], z - P.MILL[1]) < 18) continue;
      out[i * 2] = x;
      out[i * 2 + 1] = z;
      return;
    }
    out[i * 2] = 120;
    out[i * 2 + 1] = 110;
  };

  const LAND = [...SPOTS, ...POLLEN.map((p) => p.flower), P.SUNFLOWER, P.DANDY, P.SKEPS, P.BASKET];
  const landY = LAND.map(([x, z]) => groundY(x, z) + 5 + r() * 3);
  const NB = 22, bf = inst(root, butterflyGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), NB);
  const bx = new Float32Array(NB), by = new Float32Array(NB), bz = new Float32Array(NB), bvx = new Float32Array(NB), bvz = new Float32Array(NB);
  const btx = new Float32Array(NB), bty = new Float32Array(NB), btz = new Float32Array(NB), bwait = new Float32Array(NB), bph = new Float32Array(NB), bmode = new Uint8Array(NB), byaw = new Float32Array(NB);
  const tmp = new Float32Array(2);
  for (let i = 0; i < NB; i++) {
    meadow(tmp, 0);
    bx[i] = tmp[0];
    bz[i] = tmp[1];
    by[i] = 8 + r() * 10;
    meadow(tmp, 0);
    btx[i] = tmp[0];
    btz[i] = tmp[1];
    bty[i] = 6 + r() * 16;
    bph[i] = r() * TAU;
    bf.setColorAt(i, col.setHex(HUES[i % HUES.length]));
  }
  bf.instanceColor.needsUpdate = true;

  function retarget(i) {
    if (Math.random() < 0.35) {
      const k = Math.floor(Math.random() * LAND.length);
      btx[i] = LAND[k][0] + (Math.random() - 0.5) * 3;
      btz[i] = LAND[k][1] + (Math.random() - 0.5) * 3;
      bty[i] = landY[k];
      bmode[i] = 1;
    } else {
      const x = 14 + Math.random() * 212, z = 14 + Math.random() * 136;
      btx[i] = Math.hypot(x - P.TREE[0], z - P.TREE[1]) < 26 ? x + 40 : x;
      btz[i] = z;
      bty[i] = 6 + Math.random() * 16;
      bmode[i] = 0;
    }
  }

  function butterflies(dt, t, n) {
    for (let i = 0; i < n; i++) {
      let flap;
      if (bmode[i] === 2) {
        bwait[i] -= dt;
        flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 2.2 + bph[i])) * (Math.sin(t * 0.7 + bph[i]) > 0.3 ? 1 : 0.15);
        if (bwait[i] <= 0) retarget(i);
      } else {
        const dx = btx[i] - bx[i], dz = btz[i] - bz[i], d = Math.hypot(dx, dz) || 1;
        const sp = bmode[i] === 1 && d < 12 ? 6 + d : 14, w = Math.sin(t * 1.7 + bph[i]) * 0.9;
        const ax = (dx / d) * sp - (dz / d) * w * 8, az = (dz / d) * sp + (dx / d) * w * 8, k = Math.min(1, dt * 1.6);
        bvx[i] += (ax - bvx[i]) * k;
        bvz[i] += (az - bvz[i]) * k;
        for (let q = 0; q < 2; q++) {
          const cx = q ? P.MILL[0] : P.TREE[0], cz = q ? P.MILL[1] : P.TREE[1], ox = bx[i] - cx, oz = bz[i] - cz, od = Math.hypot(ox, oz);
          if (od < 22 && od > 0.01) {
            bvx[i] += (ox / od) * 30 * dt;
            bvz[i] += (oz / od) * 30 * dt;
          }
        }
        bx[i] += bvx[i] * dt;
        bz[i] += bvz[i] * dt;
        const g = groundY(bx[i], bz[i]) + 3, ty = Math.max(g, bty[i] + Math.sin(t * 2.3 + bph[i]) * (bmode[i] === 1 && d < 4 ? 0.2 : 2));
        by[i] += (ty - by[i]) * Math.min(1, dt * 2.5);
        flap = 0.12 + 0.88 * Math.abs(Math.sin(t * 13 + bph[i]));
        if (d < (bmode[i] === 1 ? 1.2 : 6)) {
          if (bmode[i] === 1) {
            bmode[i] = 2;
            bwait[i] = 2 + Math.random() * 3;
            bvx[i] = bvz[i] = 0;
          } else retarget(i);
        }
        if (Math.abs(bvx[i]) + Math.abs(bvz[i]) > 0.5) {
          const yaw = Math.atan2(bvx[i], bvz[i]);
          let dy = yaw - byaw[i];
          if (dy > Math.PI) dy -= TAU;
          if (dy < -Math.PI) dy += TAU;
          byaw[i] += dy * Math.min(1, dt * 6);
        }
      }
      o.position.set(bx[i], by[i], bz[i]);
      o.rotation.set(-0.15, byaw[i], 0);
      o.scale.set(flap * 1.1, 1.1, 1.1);
      o.updateMatrix();
      bf.setMatrixAt(i, o.matrix);
    }
    bf.count = n;
    bf.instanceMatrix.needsUpdate = true;
  }

  const NP = 90, pm = inst(root, new THREE.BoxGeometry(0.9, 0.22, 0.7), new THREE.MeshLambertMaterial({ color: 0xffffff }), NP);
  const px = new Float32Array(NP), py = new Float32Array(NP), pz = new Float32Array(NP), pv = new Float32Array(NP), pph = new Float32Array(NP), prest = new Float32Array(NP), prot = new Float32Array(NP);
  function spawnPetal(i, rnd) {
    const a = rnd() * TAU, d = Math.sqrt(rnd()) * 30;
    px[i] = 120 + Math.cos(a) * d;
    pz[i] = 22 + Math.sin(a) * d * 0.9;
    py[i] = 47 + rnd() * 18;
    pv[i] = 2.5 + rnd() * 3;
    pph[i] = rnd() * TAU;
    prest[i] = 0;
  }
  for (let i = 0; i < NP; i++) {
    spawnPetal(i, r);
    py[i] = 2 + r() * 60;
    px[i] += r() * 40;
    pm.setColorAt(i, col.setHex(pick(C.bloom, r())));
  }
  pm.instanceColor.needsUpdate = true;

  function petals(dt, t, n, breeze) {
    for (let i = 0; i < n; i++) {
      let s = 1;
      if (prest[i] > 0) {
        prest[i] -= dt;
        s = Math.min(1, prest[i] / 0.8);
        if (prest[i] <= 0) spawnPetal(i, Math.random);
      } else {
        py[i] -= pv[i] * dt;
        px[i] += (breeze + Math.sin(t * 1.3 + pph[i]) * 2.2) * dt;
        pz[i] += (1.6 + Math.cos(t * 1.1 + pph[i]) * 1.6) * dt;
        prot[i] += dt * 3;
        const g = px[i] < 0 || px[i] > 240 || pz[i] > 160 ? -40 : groundY(px[i], pz[i]) + 0.15;
        if (py[i] <= g) {
          py[i] = g;
          prest[i] = g < -30 ? 0.01 : 1.5 + Math.random() * 2.5;
        }
      }
      const a = prest[i] > 0 ? 0 : prot[i] + pph[i];
      o.position.set(px[i], py[i], pz[i]);
      o.rotation.set(Math.sin(a) * 1.2, pph[i] + a * 0.4, Math.cos(a * 0.8) * 0.9);
      o.scale.setScalar(s);
      o.updateMatrix();
      pm.setMatrixAt(i, o.matrix);
    }
    pm.count = n;
    pm.instanceMatrix.needsUpdate = true;
  }

  const NM = 80, mm = new THREE.MeshBasicMaterial({ color: 0xffd860 }), motes = inst(root, new THREE.BoxGeometry(1, 1, 1), mm, NM);
  mm.color.multiplyScalar(2.3);
  const mx = new Float32Array(NM * 2), my = new Float32Array(NM), mph = new Float32Array(NM);
  for (let i = 0; i < NM; i++) {
    meadow(mx, i);
    my[i] = groundY(mx[i * 2], mx[i * 2 + 1]) + 3 + r() * 16;
    mph[i] = r() * TAU;
  }
  function moteUpdate(dt, t, n) {
    for (let i = 0; i < n; i++) {
      const p = mph[i], s = 0.28 + 0.2 * Math.max(0, Math.sin(t * 2.1 + p * 3));
      o.position.set(mx[i * 2] + Math.sin(t * 0.31 + p) * 4, my[i] + Math.sin(t * 0.8 + p) * 1.6, mx[i * 2 + 1] + Math.cos(t * 0.27 + p * 1.3) * 3);
      o.rotation.set(t + p, t * 0.7, 0);
      o.scale.setScalar(s);
      o.updateMatrix();
      motes.setMatrixAt(i, o.matrix);
    }
    motes.count = n;
    motes.instanceMatrix.needsUpdate = true;
  }

  const ND = 3, dm = inst(root, dragonGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a2a34 }), ND);
  const dx = new Float32Array(ND), dy = new Float32Array(ND), dz = new Float32Array(ND), dtx = new Float32Array(ND), dty = new Float32Array(ND), dtz = new Float32Array(ND), dwait = new Float32Array(ND), dyaw = new Float32Array(ND);
  function dragonTarget(i, rnd) {
    const z = 10 + rnd() * 140;
    dtz[i] = z;
    dtx[i] = brookX(z) + (rnd() - 0.5) * 12;
    dty[i] = WATER_Y + 4 + rnd() * 6;
    dwait[i] = 1 + rnd() * 3;
  }
  for (let i = 0; i < ND; i++) {
    dragonTarget(i, r);
    dx[i] = dtx[i];
    dy[i] = dty[i];
    dz[i] = dtz[i];
  }
  function dragons(dt, t) {
    for (let i = 0; i < ND; i++) {
      const ex = dtx[i] - dx[i], ez = dtz[i] - dz[i], d = Math.hypot(ex, ez);
      if (d > 0.6) {
        const k = Math.min(1, dt * 3.2);
        dx[i] += ex * k;
        dz[i] += ez * k;
        dy[i] += (dty[i] - dy[i]) * k;
        let yy = Math.atan2(ex, ez) - dyaw[i];
        if (yy > Math.PI) yy -= TAU;
        if (yy < -Math.PI) yy += TAU;
        dyaw[i] += yy * Math.min(1, dt * 10);
      } else {
        dwait[i] -= dt;
        if (dwait[i] <= 0) dragonTarget(i, Math.random);
      }
      o.position.set(dx[i] + Math.sin(t * 9 + i) * 0.15, dy[i] + Math.sin(t * 3 + i * 2) * 0.4, dz[i]);
      o.rotation.set(0, dyaw[i], 0);
      o.scale.set(0.7 + 0.3 * Math.abs(Math.sin(t * 38 + i)), 1, 1);
      o.updateMatrix();
      dm.setMatrixAt(i, o.matrix);
    }
    dm.instanceMatrix.needsUpdate = true;
  }

  const NS = 16, sm = new THREE.MeshBasicMaterial({ vertexColors: true }), seeds = inst(root, fluffGeo(), sm, NS);
  sm.color.setScalar(1.25);
  const sx = new Float32Array(NS), sy = new Float32Array(NS), sz = new Float32Array(NS), sv = new Float32Array(NS), sph = new Float32Array(NS), swait = new Float32Array(NS), sage = new Float32Array(NS);
  function spawnSeed(i, rnd) {
    const fromDandy = rnd() < 0.5;
    sx[i] = fromDandy ? P.DANDY[0] + (rnd() - 0.5) * 4 : -10 - rnd() * 20;
    sz[i] = fromDandy ? P.DANDY[1] + (rnd() - 0.5) * 4 : 20 + rnd() * 130;
    sy[i] = fromDandy ? 6 : 8 + rnd() * 18;
    sv[i] = 4 + rnd() * 5;
    sph[i] = rnd() * TAU;
    sage[i] = 0;
  }
  for (let i = 0; i < NS; i++) {
    spawnSeed(i, r);
    sx[i] = r() * 240;
    swait[i] = 0;
  }
  function seedUpdate(dt, t, rate) {
    for (let i = 0; i < NS; i++) {
      if (swait[i] > 0) {
        swait[i] -= dt * rate;
        if (swait[i] <= 0) spawnSeed(i, Math.random);
        o.scale.setScalar(0);
      } else {
        sage[i] += dt;
        sx[i] += sv[i] * dt;
        sz[i] += Math.sin(t * 0.5 + sph[i]) * 1.5 * dt;
        sy[i] += (Math.sin(t * 1.4 + sph[i]) * 1.2 + 0.3) * dt;
        if (sx[i] > 250 || sage[i] > 40) swait[i] = 2 + Math.random() * 8;
        o.scale.setScalar(swait[i] > 0 ? 0 : Math.min(1, sage[i] * 2));
      }
      o.position.set(sx[i], sy[i], sz[i]);
      o.rotation.set(Math.sin(t * 2 + sph[i]) * 0.4, 0, Math.cos(t * 1.7 + sph[i]) * 0.4);
      o.updateMatrix();
      seeds.setMatrixAt(i, o.matrix);
    }
    seeds.instanceMatrix.needsUpdate = true;
  }

  let birdT = 3;
  return function tick(dt, t, lumi, awake) {
    if (!(dt > 0)) return;
    const f = Math.max(0, Math.min(1, state.fest ?? 0));
    butterflies(dt, t, 14 + Math.round(8 * f));
    petals(dt, t, 60 + Math.round(30 * f), 1.2 + Math.sin(t * 0.23) * 1.2);
    moteUpdate(dt, t, 50 + Math.round(30 * f));
    dragons(dt, t);
    seedUpdate(dt, t, 1 + f * 2);
    birdT -= dt;
    if (birdT <= 0) {
      birdT = 4 + Math.random() * 5 - f * 2;
      if (awake) chirp();
    }
  };
}
