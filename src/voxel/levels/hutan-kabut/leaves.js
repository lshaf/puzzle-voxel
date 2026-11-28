import * as THREE from "three";
import { pick } from "../../kit.js";
import { C } from "./palette.js";
import { groundY } from "./ground.js";

const PER = 26, FALL = 28;

export function createLeaves(root, r, piles, spots) {
  const N = piles.length * PER + FALL;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.6, 1.6), new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  root.add(mesh);
  const hx = new Float32Array(N), hy = new Float32Array(N), hz = new Float32Array(N), hr = new Float32Array(N);
  const x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N), vx = new Float32Array(N), vy = new Float32Array(N), vz = new Float32Array(N);
  const rx = new Float32Array(N), ry = new Float32Array(N), sx = new Float32Array(N), sy = new Float32Array(N), age = new Float32Array(N), sc = new Float32Array(N).fill(1);
  const mode = new Uint8Array(N), fx = new Float32Array(N), fz = new Float32Array(N);
  const c = new THREE.Color();
  const P = piles.map((p, j) => ({ ...p, i0: j * PER, state: "rest", t: 0 }));
  for (const p of P)
    for (let i = p.i0; i < p.i0 + PER; i++) {
      const a = r() * 6.283, d = Math.sqrt(r()) * p.rad * 0.9, k = d / p.rad;
      hx[i] = x[i] = p.x + Math.cos(a) * d;
      hz[i] = z[i] = p.z + Math.sin(a) * d;
      hy[i] = y[i] = groundY(p.x, p.z) + p.h * Math.sqrt(Math.max(0, 1 - k * k)) + 0.2;
      hr[i] = rx[i] = (r() - 0.5) * 0.8;
      ry[i] = r() * 6.28;
      mesh.setColorAt(i, c.setHex(pick(C.leaf, r())));
    }
  const f0 = piles.length * PER;
  function spawn(i, initial) {
    const s = pick(spots, Math.random());
    x[i] = s[0] + (Math.random() - 0.5) * s[3] * 2;
    z[i] = s[2] + (Math.random() - 0.5) * s[3] * 1.4;
    y[i] = initial ? 2 + Math.random() * s[1] : s[1] - Math.random() * 6;
    vx[i] = 2 + Math.random() * 3;
    vy[i] = -4 - Math.random() * 3;
    vz[i] = (Math.random() - 0.5) * 2;
    sx[i] = 1 + Math.random() * 2;
    sy[i] = 2 + Math.random() * 3;
    age[i] = 0;
    sc[i] = 1;
    mode[i] = 1;
    fx[i] = fz[i] = 0;
  }
  for (let i = f0; i < N; i++) {
    spawn(i, true);
    mesh.setColorAt(i, c.setHex(pick(C.leaf, r())));
  }
  mesh.instanceColor.needsUpdate = true;

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  let dirty = true;

  function blow(j, dirX, dirZ, power = 1) {
    const p = P[j];
    p.state = "blown";
    p.t = 0;
    for (let i = p.i0; i < p.i0 + PER; i++) {
      mode[i] = 2;
      vx[i] = (dirX * (45 + Math.random() * 45) + (Math.random() - 0.5) * 30) * power;
      vz[i] = (dirZ * (45 + Math.random() * 45) + (Math.random() - 0.5) * 30) * power;
      vy[i] = 22 + Math.random() * 34;
      sx[i] = 4 + Math.random() * 6;
      sy[i] = 3 + Math.random() * 5;
    }
  }

  function gather(j) {
    const p = P[j];
    p.state = "gather";
    p.t = 0;
    for (let i = p.i0; i < p.i0 + PER; i++) {
      mode[i] = 3;
      fx[i] = x[i];
      fz[i] = z[i];
      vy[i] = y[i];
      age[i] = -Math.random() * 0.8;
    }
  }

  function gust(px, pz, dirX, dirZ) {
    for (let i = f0; i < N; i++) {
      const ax = x[i] - px, az = z[i] - pz, d = Math.hypot(ax, az);
      if (d > 70 || (d > 10 && (ax * dirX + az * dirZ) / d < 0.2)) continue;
      const k = 1 - d / 70;
      vx[i] += dirX * 60 * k;
      vz[i] += dirZ * 60 * k;
      vy[i] += 18 * k;
      if (mode[i] === 4) {
        mode[i] = 1;
        age[i] = 0;
      }
    }
  }

  function swirl(cx, cz) {
    for (let i = f0; i < N; i++) {
      const a = Math.random() * 6.283, d = 6 + Math.random() * 30;
      x[i] = cx + Math.cos(a) * d;
      z[i] = cz + Math.sin(a) * d * 0.6;
      y[i] = 4 + Math.random() * 30;
      vx[i] = -Math.sin(a) * 40 + (Math.random() - 0.5) * 20;
      vz[i] = Math.cos(a) * 30 + 20;
      vy[i] = 30 + Math.random() * 30;
      mode[i] = 1;
      age[i] = 0;
      sc[i] = 1;
    }
  }

  function update(dt, t) {
    for (const p of P) {
      p.t += dt;
      if (p.state === "gather" && p.t > 3) p.state = "rest";
      if (p.state === "rest" && p.t > 3) continue;
      dirty = true;
    }
    const drag = Math.pow(0.95, dt * 60);
    for (let i = 0; i < N; i++) {
      const m = mode[i];
      if (m === 0) {
        if (!dirty) continue;
        e.set(rx[i], ry[i], 0);
        pos.set(x[i], y[i], z[i]);
        scl.setScalar(1);
      } else if (m === 1 || m === 2) {
        age[i] += dt;
        vy[i] -= (m === 2 ? 34 : 6) * dt;
        vx[i] *= drag;
        vz[i] *= drag;
        if (m === 1) {
          vx[i] += (2 - vx[i]) * dt * 0.5;
          vy[i] = Math.max(vy[i], -7);
        } else vy[i] = Math.max(vy[i], -12);
        x[i] += (vx[i] + Math.sin(t * sx[i] + i) * 6) * dt;
        y[i] += vy[i] * dt;
        z[i] += (vz[i] + Math.cos(t * sy[i] + i) * 3) * dt;
        const g = groundY(x[i], z[i]) + 0.3;
        if (y[i] < g && vy[i] < 0) {
          y[i] = g;
          mode[i] = 4;
          age[i] = 0;
        }
        e.set(rx[i] + Math.sin(t * sx[i]) * 1.2, ry[i] + t * sy[i] * 0.4, Math.cos(t * sy[i]) * 0.8);
        pos.set(x[i], y[i], z[i]);
        scl.setScalar(sc[i]);
      } else if (m === 3) {
        age[i] += dt;
        const k = Math.max(0, Math.min(1, age[i] / 2.2)), s = k * k * (3 - 2 * k);
        x[i] = fx[i] + (hx[i] - fx[i]) * s;
        z[i] = fz[i] + (hz[i] - fz[i]) * s;
        y[i] = vy[i] + (hy[i] - vy[i]) * s + Math.sin(s * Math.PI) * 5;
        if (k >= 1) {
          mode[i] = 0;
          rx[i] = hr[i];
        }
        e.set(rx[i], ry[i] + s * 3, 0);
        pos.set(x[i], y[i], z[i]);
        scl.setScalar(1);
      } else {
        age[i] += dt;
        if (i >= f0) {
          sc[i] = Math.max(0, 1 - Math.max(0, age[i] - 3) / 1.5);
          if (sc[i] <= 0) {
            spawn(i, false);
            continue;
          }
        } else if (age[i] > 0.5) continue;
        e.set(0, ry[i], 0);
        pos.set(x[i], y[i], z[i]);
        scl.setScalar(sc[i]);
      }
      mesh.setMatrixAt(i, m4.compose(pos, q.setFromEuler(e), scl));
    }
    dirty = false;
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { mesh, piles: P, blow, gather, gust, swirl, update };
}
