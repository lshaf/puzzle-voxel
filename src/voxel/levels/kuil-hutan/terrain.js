import * as THREE from "three";
import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { V, W, D, CH, BR, CLIFF, SHRINE, P, PIT, inside, inChasm, onBridge, inPool, inStream, inPit, inShrine, inCliff } from "./layout.js";

export const CAM = [120, 255, 410];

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

const onPath = (x, z) => {
  if (Math.abs(x - 120 - Math.sin(z * 0.05) * 3) < 7 && z > 50 && z < 158) return true;
  if (x > 96 && x < 144 && z > 34 && z < 58) return true;
  const k = (x - 60) / 50;
  if (k > 0 && k < 1 && Math.abs(z - (126 + Math.sin(k * Math.PI) * 8)) < 5) return true;
  if (z > BR.z0 && z < BR.z1 && x > 124 && x < BR.n1) return true;
  if (z > BR.z0 && z < BR.z1 && x > BR.f0 && x < 204) return true;
  return false;
};

function cliffTop(x, z) {
  if (!inCliff(x, z)) return -1;
  const notch = x > 10 && x < 26;
  if (x > 36 && z > 24) return CLIFF.ledge / V - 1;
  let h = 28 + Math.round(patch(x * 1.3, z * 1.7) * 2);
  if (notch) h -= 2;
  if (z > 26 && !notch) h -= Math.round((z - 26) * 0.4);
  return h;
}

export function surfaceIdx(cx, cz) {
  const x = cx * V + 1, z = cz * V + 1;
  if (!inside(cx, cz)) return null;
  if (inChasm(x) && !onBridge(x, z)) return null;
  const ct = cliffTop(x, z);
  if (ct >= 0) return ct;
  if (inPool(x, z)) return -3;
  if (inStream(x, z)) return -2;
  if (inPit(x, z)) return -PIT.d / V - 1;
  return -1;
}

export function groundY(x, z) {
  const s = surfaceIdx(Math.floor(x / V), Math.floor(z / V));
  return s === null ? -200 : (s + 1) * V;
}

export function buildTerrain(r) {
  const m = new VoxelModel(V);
  const top = new Int16Array(W * D).fill(-999), bot = new Int16Array(W * D).fill(999);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const s = surfaceIdx(cx, cz);
      if (s === null) continue;
      const x = cx * V, ex = Math.min(cx, W - 1 - cx, cz * 1.4, D - 1 - cz), ec = Math.min(Math.abs(x - CH.x0), Math.abs(x - CH.x1)) / V;
      const e = Math.min(ex, ec * 1.2);
      const bridge = inChasm(x + 1);
      top[cx * D + cz] = s;
      bot[cx * D + cz] = bridge ? -3 - Math.round(Math.abs(x + 1 - (CH.x0 + CH.x1) / 2) < 6 ? 0 : 1) : -Math.round(9 + Math.min(e, 16) * 1.9 + (patch(cx * 3.1, cz * 2.7) + 1) * 5 + (r() < 0.12 ? 4 + r() * 6 : r() * 2));
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -999 : top[cx * D + cz]);
  const B = (cx, cz) => bot[cx * D + cz];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      const yb = B(cx, cz), x = cx * V + 1, z = cz * V + 1;
      const cliff = yt > 0, shrine = inShrine(x, z) || inPit(x, z), path = onPath(x, z), bridge = onBridge(x, z);
      const n = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let y = yb; y <= yt; y++) {
        let exposed = y >= yt - 2;
        if (!exposed) for (const [dx, dz] of n) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        const dd = yt - y, side = dd > 0;
        let c;
        if (cliff) {
          if (dd === 0) c = r() < 0.7 ? shadeOf(C.moss, patch(x * 2, z * 2)) : pick(C.grass, r());
          else if (dd === 1 && r() < 0.5) c = pick(C.moss, r());
          else c = ((y + (cx % 3 === 0 ? 1 : 0)) % 4 === 0) ? pick(C.rockDeep, r()) : r() < 0.12 ? pick(C.moss, r()) : pick(C.rock, r());
        } else if (dd === 0) {
          if (shrine) c = (cx + cz) % 2 ? pick(C.shrineFloor, r()) : C.shrineFloor[1];
          else if (inPit(x, z)) c = pick(C.rockDark, r());
          else if (yt < -1) c = yt === -3 ? (r() < 0.5 ? pick(C.sand, r()) : pick(C.rockDeep, r())) : pick(C.rock, r());
          else if (path || bridge) c = r() < 0.16 ? pick(C.moss, r()) : ((cx >> 1) + (cz >> 1)) % 2 ? C.pave[0] : pick(C.pave, r());
          else {
            const v = patch(x, z) + (r() - 0.5) * 0.5;
            c = r() < 0.05 ? pick(C.grassHi, r()) : shadeOf(C.grass, v);
          }
        } else if (bridge && inChasm(x)) c = pick(C.stone, r());
        else if (dd === 1) c = shrine ? C.shrineFloor[0] : r() < 0.55 ? pick(C.grass, r()) : pick(C.soil, r());
        else if (dd < 4 + (r() < 0.4 ? 1 : 0)) c = pick(C.soil, r());
        else if (side && r() < 0.06) c = pick(C.moss, r());
        else c = (y % 5 === 0 || (y + 2) % 7 === 0) ? pick(C.rockDeep, r()) : pick(C.rock, r());
        if (inPit(x, z) && dd > 0) c = pick(C.rockDark, r());
        m.set(cx, y, cz, c);
      }
    }
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt !== -1) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) {
        if (T(cx + dx, cz + dz) !== -999 || r() > 0.5) continue;
        const len = 1 + Math.floor(r() * 3);
        for (let k = 0; k < len; k++) m.set(cx + dx, -1 - k, cz + dz, k === len - 1 ? pick(C.grassHi, r()) : pick(C.moss, r()));
      }
    }
  for (let cx = 1; cx < 32; cx++) {
    if (r() < 0.45 || (cx > 5 && cx < 13)) continue;
    let cz = 0;
    while (cz < D && T(cx, cz + 1) > 2) cz++;
    const yt = T(cx, cz);
    if (yt < 6) continue;
    const len = 3 + Math.floor(r() * (yt - 2));
    for (let k = 1; k < len; k++) m.set(cx, yt - k, cz + 1, k === len - 1 ? pick(C.leafHi, r()) : r() < 0.3 ? pick(C.leafDark, r()) : pick(C.leaf, r()));
  }
  const geo = facing(m.geometry(0.07));
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.material.shadowSide = THREE.FrontSide;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return { mesh, top: T };
}
