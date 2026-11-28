import * as THREE from "three";
import { VoxelModel } from "../../kit.js";
import { C } from "./palette.js";
import { P } from "./layout.js";
import { ball } from "./props.js";

const N = 46;
const SWARM = 22, HIVE = 32, SKEP = 38;

function bodyModel(s, queen) {
  const m = new VoxelModel(s);
  ball(m, 0, 0, 0, 3.2, 2.5, 2.5, (x) => (x === -3 || x === -1 || x === 1 ? C.bee[1] : C.bee[0]));
  ball(m, 4, 0.4, 0, 1.8, 1.8, 2, C.bee[0]);
  for (const z of [-1, 1]) {
    m.set(5, 1, z, C.dark);
    m.set(5, 0, z * 2, 0xff9ab8);
    m.set(5, 3, z, C.dark);
    m.set(6, 4, z, C.dark);
  }
  m.set(6, 0, 0, C.dark);
  if (queen)
    for (let x = 3; x <= 5; x++)
      for (let z = -1; z <= 1; z++) {
        m.set(x, 3, z, 0xffe070);
        if ((x + z) % 2 === 0) m.set(x, 4, z, 0xffe070);
      }
  const g = m.geometry(0.03);
  return g;
}

function wingModel(s) {
  const m = new VoxelModel(s);
  for (const side of [-1, 1])
    for (let x = -2; x <= 1; x++)
      for (let z = 1; z <= 4; z++) {
        if ((x === -2 || x === 1) && z === 4) continue;
        m.set(x, 0, z * side, z === 4 || x === -2 ? 0xd8f0ff : 0xffffff);
      }
  const g = m.geometry(0);
  g.translate(0, 2.6 * s, 0);
  return g;
}

function single(s, queen, wingMat) {
  const g = new THREE.Group(), pose = new THREE.Group();
  const body = new THREE.Mesh(bodyModel(s, queen), new THREE.MeshLambertMaterial({ vertexColors: true }));
  const wings = new THREE.Mesh(wingModel(s), wingMat);
  body.castShadow = false;
  wings.castShadow = false;
  pose.add(body, wings);
  g.add(pose);
  return { g, pose, body, wings };
}

export function createBees(root, r) {
  const bodyGeo = bodyModel(0.5, false), wingGeo = wingModel(0.5);
  const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const wingMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  wingMat.color.setScalar(1.25);
  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, N), wings = new THREE.InstancedMesh(wingGeo, wingMat, N);
  for (const im of [bodies, wings]) {
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = false;
    root.add(im);
  }
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const cx = new Float32Array(N), cy = new Float32Array(N), cz = new Float32Array(N), rad = new Float32Array(N), ph = new Float32Array(N), sp = new Float32Array(N), next = new Float32Array(N), yaw = new Float32Array(N);
  const T = new Float32Array(3 * 32);
  let nT = 0;
  for (let i = 0; i < N; i++) {
    ph[i] = r() * 6.28;
    sp[i] = 0.8 + r() * 0.7;
    rad[i] = 5 + r() * 9;
    px[i] = P.SWARM[0] + (r() - 0.5) * 20;
    py[i] = 18 + r() * 10;
    pz[i] = P.SWARM[1] + (r() - 0.5) * 20;
    next[i] = r() * 4;
  }
  const o = new THREE.Object3D(), wo = new THREE.Object3D();

  const queen = single(0.62, true, wingMat), dancer = single(0.56, false, wingMat);
  const bow = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 2.6), new THREE.MeshBasicMaterial({ color: 0xff6aa8 }));
  bow.position.set(2.2, 2.2, 0);
  bow.castShadow = false;
  dancer.pose.add(bow);
  root.add(queen.g, dancer.g);
  queen.g.position.set(P.HIVE[0], 22, P.HIVE[1] + 1);
  queen.g.scale.setScalar(0.01);
  dancer.g.position.set(P.DANCE[0], 6, P.DANCE[1]);
  dancer.g.scale.setScalar(0.01);

  function setTargets(list) {
    nT = 0;
    for (const p of list) {
      if (nT >= 32) break;
      T[nT * 3] = p[0];
      T[nT * 3 + 1] = p[1];
      T[nT * 3 + 2] = p[2];
      nT++;
    }
  }

  function retarget(i, s) {
    if (s.fest > 0.05) {
      const a = (i / N) * Math.PI * 2;
      const heart = 16 * Math.pow(Math.sin(a), 3), hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      cx[i] = P.DANCE[0] + heart * 1.6;
      cy[i] = 34 + hy * 1.2;
      cz[i] = P.DANCE[1] - 6;
      rad[i] = 1.2;
      return;
    }
    if (i < SWARM && s.calm < 0.5) {
      cx[i] = P.SWARM[0];
      cy[i] = 22;
      cz[i] = P.SWARM[1];
      rad[i] = 6 + Math.random() * 12;
      return;
    }
    if (i >= SWARM && i < HIVE) {
      cx[i] = P.HIVE[0] + (Math.random() - 0.5) * 14;
      cy[i] = 16 + Math.random() * 14;
      cz[i] = P.HIVE[1] + 6 + Math.random() * 6;
      rad[i] = 3 + Math.random() * 4;
      return;
    }
    if (i >= HIVE && i < SKEP) {
      cx[i] = P.SKEPS[0] + (Math.random() - 0.5) * 20;
      cy[i] = 12 + Math.random() * 6;
      cz[i] = P.SKEPS[1] + 4 + Math.random() * 4;
      rad[i] = 2 + Math.random() * 3;
      return;
    }
    if (nT) {
      const k = Math.floor(Math.random() * nT) * 3;
      cx[i] = T[k];
      cy[i] = T[k + 1] + 2 + Math.random() * 3;
      cz[i] = T[k + 2];
      rad[i] = 2 + Math.random() * 3;
    } else {
      cx[i] = P.HIVE[0];
      cy[i] = 24;
      cz[i] = P.HIVE[1] + 10;
      rad[i] = 6;
    }
  }

  let lastFest = 0, lastCalm = 0;
  function update(dt, t, s) {
    const fest = s.fest > 0.05 ? 1 : 0, calm = s.calm > 0.5 ? 1 : 0;
    const flip = fest !== lastFest || calm !== lastCalm;
    lastFest = fest;
    lastCalm = calm;
    const wild = calm ? 0 : 1;
    for (let i = 0; i < N; i++) {
      next[i] -= dt;
      if (next[i] <= 0 || flip) {
        retarget(i, s);
        next[i] = fest ? 999 : 2.5 + Math.random() * 4;
      }
      const w = ph[i] + t * sp[i] * (i < SWARM && wild ? 3.4 : 1.6);
      let tx, ty, tz;
      if (fest) {
        const a = t * 0.6, ox = cx[i] - P.DANCE[0], ca = Math.cos(a * 0.5) * 0.25;
        tx = P.DANCE[0] + ox * (0.9 + ca);
        ty = cy[i] + Math.sin(t * 2 + i) * 1.2;
        tz = cz[i] + Math.sin(t * 1.3 + i * 0.7) * 2;
      } else {
        tx = cx[i] + Math.cos(w) * rad[i];
        ty = cy[i] + Math.sin(w * 2.3) * (i < SWARM && wild ? 5 : 1.6);
        tz = cz[i] + Math.sin(w * (i < SWARM && wild ? 1.7 : 2)) * rad[i] * 0.6;
      }
      const k = i < SWARM && wild ? 5 : 3;
      vx[i] += ((tx - px[i]) * k - vx[i] * 1.8) * dt;
      vy[i] += ((ty - py[i]) * k - vy[i] * 1.8) * dt;
      vz[i] += ((tz - pz[i]) * k - vz[i] * 1.8) * dt;
      px[i] += vx[i] * dt;
      py[i] += vy[i] * dt;
      pz[i] += vz[i] * dt;
      const h = Math.hypot(vx[i], vz[i]);
      if (h > 0.5) {
        let d = Math.atan2(-vz[i], vx[i]) - yaw[i];
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        yaw[i] += d * Math.min(1, dt * 8);
      }
      o.position.set(px[i], py[i] + Math.sin(t * 9 + i) * 0.25, pz[i]);
      o.rotation.set(Math.sin(t * 3 + i) * 0.1, yaw[i], -vy[i] * 0.02);
      o.scale.setScalar(1);
      o.updateMatrix();
      bodies.setMatrixAt(i, o.matrix);
      wo.position.copy(o.position);
      wo.rotation.copy(o.rotation);
      wo.scale.set(1, 1, 0.25 + Math.abs(Math.sin(t * 38 + i * 1.7)) * 0.75);
      wo.updateMatrix();
      wings.setMatrixAt(i, wo.matrix);
    }
    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;

    const qk = s.queenOut;
    queen.g.scale.setScalar(Math.max(0.01, qk));
    queen.g.position.set(P.QUEEN[0] + Math.sin(t * 0.9) * 3 * qk, 22 + qk * 2 + Math.sin(t * 1.8) * 1.2, P.HIVE[1] + 1 + (P.QUEEN[1] - P.HIVE[1]) * qk);
    queen.pose.rotation.set(0, -Math.PI / 2 + Math.sin(t * 0.9) * 0.4, Math.sin(t * 1.8) * 0.06);
    queen.wings.scale.z = 0.25 + Math.abs(Math.sin(t * 34)) * 0.75;

    const d = s.dancer;
    dancer.g.scale.setScalar(Math.max(0.01, d.on));
    dancer.g.position.set(d.x, d.y + Math.sin(t * 2.4) * 0.8 * (1 - d.waggle), d.z);
    dancer.pose.rotation.set(Math.sin(t * 22) * 0.35 * d.waggle, d.yaw, Math.sin(t * 3) * 0.1);
    dancer.pose.position.z = Math.sin(t * 24) * 1.2 * d.waggle;
    dancer.wings.scale.z = 0.25 + Math.abs(Math.sin(t * 36)) * 0.75;
  }

  function gust(x, z, fx, fz, reach = 60) {
    for (let i = 0; i < N; i++) {
      const dx = px[i] - x, dz = pz[i] - z, d = Math.hypot(dx, dz);
      if (d > reach) continue;
      const dot = d < 6 ? 1 : (dx * fx + dz * fz) / d;
      if (dot < 0.1) continue;
      const k = (1 - d / reach) * 90;
      vx[i] += fx * k + (Math.random() - 0.5) * 30;
      vz[i] += fz * k + (Math.random() - 0.5) * 30;
      vy[i] += 20 + Math.random() * 20;
    }
  }

  function scatter(x, z, reach = 30) {
    for (let i = 0; i < N; i++) {
      const dx = px[i] - x, dz = pz[i] - z, d = Math.hypot(dx, dz);
      if (d > reach) continue;
      vy[i] += 25 + Math.random() * 25;
      vx[i] += (Math.random() - 0.5) * 50;
      vz[i] += (Math.random() - 0.5) * 50;
    }
  }

  return { update, gust, scatter, setTargets, bodies, wings, queen: queen.g, dancer: dancer.g };
}
