import * as THREE from "three";
import { rng, pick, patch } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { CLOUDS, DRIFT } from "./layout.js";
import { mistMaterial, mistPuffs } from "./mist.js";

const S = 2;

function fieldAt(blobs, x, z) {
  let f = -9;
  for (const [bx, bz, rx, rz] of blobs) f = Math.max(f, 1 - Math.hypot((x - bx) / rx, (z - bz) / rz));
  return f;
}

function shade(level, depth, x, z, r) {
  const n = patch(x, z, 1.4);
  if (level === 0) return r() < 0.06 ? pick(C.cloudGold, r()) : pick(C.cloudTop, (n + 1) / 2 * 0.99);
  const k = level / Math.max(1, depth);
  if (k < 0.3) return pick(C.cloudSide, r());
  if (k < 0.65) return pick(C.cloudLow, r());
  return pick(C.cloudDeep, r());
}

export function carveCloud(m, blobs, top, seed, { depth = 18, rim = 1, ox = 0, oz = 0 } = {}) {
  const r = rng(seed);
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [bx, bz, rx, rz] of blobs) {
    x0 = Math.min(x0, bx - rx - 4); x1 = Math.max(x1, bx + rx + 4);
    z0 = Math.min(z0, bz - rz - 4); z1 = Math.max(z1, bz + rz + 4);
  }
  const ty = Math.round(top / S);
  for (let gx = Math.floor(x0 / S); gx <= Math.ceil(x1 / S); gx++)
    for (let gz = Math.floor(z0 / S); gz <= Math.ceil(z1 / S); gz++) {
      const x = gx * S + 1, z = gz * S + 1;
      const f = fieldAt(blobs, x, z) + patch(x + seed, z, 1.9) * 0.07;
      if (f <= 0) continue;
      const hang = Math.max(1, Math.round((Math.sqrt(f) * depth + patch(z, x + seed, 1.3) * 3) / S));
      const lip = f < 0.16 * rim ? Math.max(0, Math.round((0.16 * rim - f) / (0.16 * rim) * 2.2 + patch(x * 2.1, z * 2.1) * 0.8)) : 0;
      const bump = f > 0.3 && patch(x * 0.9 + seed, z * 0.9, 2.6) > 0.72 ? 1 : 0;
      const up = Math.max(lip, bump);
      for (let j = up; j > -hang - 1; j--) {
        const level = up - j;
        m.set(gx + ox, ty + j - 1, gz + oz, shade(level, hang + up, x, z, r));
      }
    }
}

export function puffBall(m, cx, cy, cz, rad, r) {
  for (let x = -rad; x <= rad; x++)
    for (let y = -rad; y <= rad; y++)
      for (let z = -rad; z <= rad; z++) {
        if (x * x + y * y * 1.3 + z * z > rad * rad + r() * 1.5) continue;
        m.set(cx + x, cy + y, cz + z, y >= rad * 0.4 ? pick(C.cloudTop, r()) : y >= -rad * 0.2 ? pick(C.cloudSide, r()) : pick(C.cloudLow, r()));
      }
}

function rimMist(c, r, list, n, scale = 1) {
  for (let i = 0; i < n; i++) {
    const b = c.blobs[Math.floor(r() * c.blobs.length)], a = r() * Math.PI * 2;
    const x = b[0] + Math.cos(a) * b[2] * (0.85 + r() * 0.2), z = b[1] + Math.sin(a) * b[3] * (0.85 + r() * 0.2);
    if (Math.sin(a) < -0.3 && r() < 0.6) continue;
    list.push([x, c.top - 6 - r() * 12, z, (14 + r() * 16) * scale, pick([0xfff0f4, 0xffe2ea, 0xf0dcf6, 0xffe8d8], r())]);
  }
}

export function buildClouds(root) {
  const r = rng(9090);
  const m = new Vox(S);
  carveCloud(m, CLOUDS.main.blobs, CLOUDS.main.top, 11, { depth: 22 });
  carveCloud(m, CLOUDS.castle.blobs, CLOUDS.castle.top, 23, { depth: 26, rim: 0.7 });
  carveCloud(m, CLOUDS.far.blobs, CLOUDS.far.top, 37, { depth: 16 });
  carveCloud(m, CLOUDS.low.blobs, CLOUDS.low.top, 41, { depth: 14 });
  for (const [x, z, rad] of [[60, 150, 4], [168, 150, 4], [176, 104, 3], [70, 100, 3], [8, 120, 3], [234, 30, 4], [118, 8, 3], [16, 28, 3], [74, 52, 3]]) puffBall(m, Math.round(x / S), Math.round(-2 / S), Math.round(z / S), rad, r);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1c2c });
  const mesh = new THREE.Mesh(m.geometry(0.04), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  root.add(mesh);

  const list = [];
  for (const k of ["main", "castle", "far", "low"]) rimMist(CLOUDS[k], r, list, k === "low" || k === "far" ? 9 : 14);
  const mistMat = mistMaterial({ opacity: 0.42, breathe: 0.1 });
  root.add(mistPuffs(list, mistMat));

  const drift = new THREE.Group();
  const dm = new Vox(S);
  carveCloud(dm, [[0, 0, DRIFT.rx, DRIFT.rz], [-7, 3, 9, 7], [8, -2, 8, 7]], 0, 55, { depth: 10 });
  const dmesh = new THREE.Mesh(dm.geometry(0.04), mat);
  dmesh.castShadow = true;
  dmesh.receiveShadow = true;
  dmesh.position.y = DRIFT.top;
  const dl = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    dl.push([Math.cos(a) * DRIFT.rx * 0.9, -6 - r() * 5, Math.sin(a) * DRIFT.rz * 0.9, 12 + r() * 8, pick([0xfff0f4, 0xf0dcf6, 0xffe8d8], r())]);
  }
  drift.add(dmesh, mistPuffs(dl, mistMat));
  root.add(drift);

  return { mesh, drift, mat, mistMat };
}

export function smallCloud(seed, rx, rz, depth) {
  const m = new Vox(1.5);
  const r = rng(seed);
  const balls = [[0, 0, 0, depth], [-rx * 0.45, -depth * 0.25, rz * 0.1, depth * 0.75], [rx * 0.45, -depth * 0.2, -rz * 0.1, depth * 0.8], [-rx * 0.15, depth * 0.35, -rz * 0.2, depth * 0.7], [rx * 0.8, -depth * 0.45, 0, depth * 0.5], [-rx * 0.8, -depth * 0.45, rz * 0.1, depth * 0.5]];
  const floor = -depth * 0.55;
  for (const [cx, cy, cz, rad] of balls)
    for (let x = -Math.ceil(rad); x <= rad; x++)
      for (let y = -Math.ceil(rad); y <= rad; y++)
        for (let z = -Math.ceil(rad); z <= rad; z++) {
          const yy = cy + y;
          if (yy < floor || x * x + y * y + z * z * 1.2 > rad * rad) continue;
          const k = (yy - floor) / (depth * 1.6);
          m.set(Math.round(cx + x), Math.round(yy), Math.round(cz + z), k > 0.55 ? pick(C.cloudTop, r()) : k > 0.3 ? pick(C.cloudSide, r()) : k > 0.12 ? pick(C.cloudLow, r()) : pick(C.cloudDeep, r()));
        }
  return m.geometry(0.04);
}
