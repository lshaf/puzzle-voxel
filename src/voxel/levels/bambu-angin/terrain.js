import * as THREE from "three";
import { pick, patch, shadeOf } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { V, W, D, CAM, STAIR, LEDGE, POND, wall1, wall2, inPond, onIsland, zone } from "./layout.js";

export function facing(geo, ox = 0, oy = 0, oz = 0) {
  const idx = geo.index.array, nor = geo.attributes.normal.array, pos = geo.attributes.position.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, nx = nor[a], ny = nor[a + 1], nz = nor[a + 2];
    if (ny < -0.5) continue;
    const dx = CAM[0] - pos[a] - ox, dy = CAM[1] - pos[a + 1] - oy, dz = CAM[2] - pos[a + 2] - oz;
    if (nx * dx + ny * dy + nz * dz < 0) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  return geo;
}

function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.hypot(Math.max(0, 6 - ex), Math.max(0, 6 - ez)) > 6.3) return false;
  if (Math.min(ex, ez) === 0 && Math.sin(cx * 1.7 + cz * 2.3) + Math.sin(cx * 0.6 - cz * 0.9) > 0.8) return false;
  return true;
}

export function topOf(x, z) {
  const zn = zone(x, z);
  if (zn === 2) return 8;
  if (zn === 1) return x >= LEDGE.x0 && x < LEDGE.x1 && z >= LEDGE.z0 && z < LEDGE.z1 ? 8 : 4;
  if (x >= STAIR.x0 && x < STAIR.x1 && z < wall1(x) + 4) return 2;
  if (onIsland(x, z)) return 2;
  if (inPond(x, z)) return -2;
  return 0;
}

const pondD = (x, z) => Math.sqrt(((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2);

function pathLow(x, z) {
  const k = (x - 36) / 72;
  if (k > -0.05 && k < 1.05) {
    const zc = 146 - k * 32 + Math.sin(k * Math.PI) * -6;
    if (Math.abs(z - zc) < 4.5 && z > 112) return true;
  }
  if (x > 112 && x < 128 && z > 108 && z < 118) return true;
  if (x > 132 && x < 200 && Math.abs(z - (116 + (x - 132) * 0.32)) < 3.5) return true;
  return false;
}

function pathMid(x, z) {
  if (x > 112 && x < 128 && z > 88) return true;
  if (z > 86 && z < 96 && x > 26 && x < 176) return true;
  if (x > 146 && x < 170 && z > 62 && z < 90 && Math.abs(x - 158 - Math.sin(z * 0.2) * 2) < 5) return true;
  return false;
}

function pathTop(x, z) {
  if (x > 108 && x < 132 && z > 38) return true;
  if (z > 44 && z < 54 && x > 30 && x < 166) return true;
  return false;
}

export function buildTerrain(r) {
  const m = new Vox(V);
  const top = new Int16Array(W * D).fill(-999), bot = new Int16Array(W * D);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      if (!inside(cx, cz)) continue;
      const x = cx * V + 1, z = cz * V + 1;
      top[cx * D + cz] = topOf(x, z) / V - 1;
      const e = Math.min(cx, W - 1 - cx, cz * 1.3, D - 1 - cz);
      bot[cx * D + cz] = -Math.round(7 + Math.min(e, 14) * 1.6 + (patch(cx * 3.1, cz * 2.7) + 1) * 4 + (r() < 0.12 ? 3 + r() * 5 : r() * 2));
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -999 : top[cx * D + cz]);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      const yb = bot[cx * D + cz], x = cx * V + 1, z = cz * V + 1, zn = zone(x, z);
      const pd = pondD(x, z), wet = yt === -2, stair = zn === 0 && x >= STAIR.x0 && x < STAIR.x1 && z < wall1(x) + 4;
      const path = zn === 0 ? pathLow(x, z) : zn === 1 ? pathMid(x, z) : pathTop(x, z);
      for (let y = yb; y <= yt; y++) {
        let exposed = y >= yt - 1;
        if (!exposed) for (const [dx, dz] of N) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        const dd = yt - y;
        let c;
        if (dd === 0) {
          if (wet) c = pd < 0.6 ? pick(C.rockDeep, r()) : pick(C.rock, r());
          else if (stair) c = (cz & 1) ? C.stone[0] : pick(C.stone, r());
          else if (onIsland(x, z)) c = r() < 0.5 ? pick(C.moss, r()) : pick(C.rockWarm, r());
          else if (zn === 0 && pd < 1.18) c = r() < 0.3 ? pick(C.sand, r()) : pick(C.gravel, r());
          else if (zn === 1 && x >= LEDGE.x0 && x < LEDGE.x1 && z >= LEDGE.z0 && z < LEDGE.z1) c = ((cx + cz) & 1) ? C.stone[1] : pick(C.stone, r());
          else if (zn === 1 && z >= LEDGE.z1 && z < LEDGE.z1 + 10 && x > LEDGE.x0 - 4 && x < LEDGE.x1 + 6) c = pick(C.gravel, r());
          else if (path) c = r() < 0.18 ? pick(C.moss, r()) : ((cx >> 1) + (cz >> 1)) % 2 ? C.pave[0] : pick(C.pave, r());
          else {
            const v = patch(x, z) + (r() - 0.5) * 0.5;
            c = r() < 0.05 ? pick(C.grassHi, r()) : shadeOf(C.grass, v);
          }
        } else if (y >= -1) {
          const brick = ((y + 8) % 2 === 0 ? (cx + cz) % 3 === 0 : (cx + cz + 1) % 3 === 0);
          c = dd === 1 && r() < 0.45 ? pick(C.moss, r()) : brick ? pick(C.stoneDark, r()) : pick(C.stone, r());
          if (wet) c = pick(C.rockDeep, r());
        } else if (dd < 3 + (r() < 0.4 ? 1 : 0) && y > -4) c = pick(C.soil, r());
        else if (r() < 0.05) c = pick(C.moss, r());
        else c = (y % 3 === 0 || (y + 5) % 7 === 0) ? pick(C.rockDeep, r()) : pick(C.rock, r());
        m.set(cx, y, cz, c);
      }
    }
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt < 0) continue;
      for (const [dx, dz] of N) {
        const n = T(cx + dx, cz + dz);
        if (n === -999 && r() < 0.45 && dz >= 0) {
          const len = 1 + Math.floor(r() * 3);
          for (let k = 0; k < len; k++) m.set(cx + dx, yt - k, cz + dz, k === len - 1 ? pick(C.leafHi, r()) : pick(C.moss, r()));
        } else if (n !== -999 && n < yt - 0 && n >= -1 && dz === 1 && r() < 0.14) {
          const len = 1 + Math.floor(r() * (yt - n));
          for (let k = 0; k < len; k++) m.set(cx, yt - k, cz + 1, k === len - 1 ? pick(C.leafHi, r()) : pick(C.leaf, r()));
        }
      }
    }
  const geo = facing(m.geometry(0.07));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, T };
}
