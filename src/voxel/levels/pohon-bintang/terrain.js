import * as THREE from "three";
import { pick, patch, shadeOf, windMaterial } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, MAP, HOUSE, TRUNK } from "./layout.js";

const V = 2, W = 180, D = 160;

const PATHS = [
  [[180, 318], [180, 246], 7],
  [[172, 284], [130, 276], [96, 268], [72, 254], 5],
  [[188, 288], [222, 284], [236, 280], 5],
  [[232, 262], [262, 250], [296, 246], [306, 244], 5],
  [[150, 182], [124, 174], [108, 162], 5],
  [[210, 182], [236, 170], [254, 162], 5],
  [[180, 246], [180, 220], 4],
];

const KEEP = [P.HEART, [HOUSE.x, HOUSE.z], P.LANTERN, P.RING, P.FOUNTAIN, P.CORK, P.LEVER, P.CAVE, P.BOULDER_TO, P.WINDMILL, P.CLOCK, P.HIVE, P.VOLCANO, P.NEST, P.PLATE, P.BUTTON, ...P.TOCK, P.CATMINT, P.GEAR_DROP];

function segDist(x, z, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

export function pathAt(x, z) {
  for (const p of PATHS) {
    const w = p[p.length - 1];
    for (let i = 0; i < p.length - 2; i++) if (segDist(x, z, p[i], p[i + 1]) < w + patch(x * 3, z * 3) * 1.2) return true;
  }
  return false;
}

const wob = (x, z) => patch(x * 0.9 + 11, z * 0.8 - 7) * 4 + Math.sin(x * 0.23 + z * 0.31) * 1.5;

export function island(x, z) {
  const w = wob(x, z);
  if (x < MAP.x0 + 8 + w || x > MAP.x1 - 8 - w || z < MAP.z0 + 6 || z > MAP.z1 - 4 + w * 0.5) return false;
  const cx = Math.max(0, Math.max(48 - x, x - 312)), cz = Math.max(0, z - 274);
  if (Math.hypot(cx, cz) > 44 + w) return false;
  if (x < 146 + w * 0.4 && z < 102 + w * 0.4) return false;
  if (x > 214 - w * 0.4 && z < 102 + w * 0.4) return false;
  if (z < 64 + w && x > 140 && x < 220) {
    const k = Math.hypot(x - 180, (z - 64) * 1.6);
    if (k > 40 + w) return false;
  }
  return true;
}

const plazaR = (x, z) => Math.hypot(x - P.NEST[0], (z - P.NEST[1]) * 1.15);

export function buildTerrain(r) {
  const m = new Vox(V);
  const top = new Uint8Array(W * D);
  for (let cx = 0; cx < W; cx++) for (let cz = 0; cz < D; cz++) top[cx * D + cz] = island(cx * V + 1, cz * V + 1) ? 1 : 0;
  const T = (cx, cz) => cx >= 0 && cz >= 0 && cx < W && cz < D && top[cx * D + cz] === 1;
  const topCol = new Uint32Array(W * D);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      if (!T(cx, cz)) continue;
      const x = cx * V + 1, z = cz * V + 1;
      const edge = !T(cx + 1, cz) || !T(cx - 1, cz) || !T(cx, cz + 1) || !T(cx, cz - 1);
      let c;
      const pr = plazaR(x, z), dh = Math.hypot(x - P.HEART[0], z - P.HEART[1]), dt = Math.hypot(x - TRUNK.x, z - TRUNK.z);
      const v = patch(x, z) * 0.8 + patch(x * 2.3 + 5, z * 2.1) * 0.2, spr = r();
      if (edge) c = pick(C.mossDeep, r());
      else if (pr > 26 && pr < 34 && z > P.NEST[1] - 40) c = (Math.floor(Math.atan2(z - P.NEST[1], x - P.NEST[0]) * 8) % 2 ? C.path[0] : C.path[3]);
      else if (pr < 26 && z > 164) c = Math.abs(Math.sin(Math.atan2(z - P.NEST[1], x - P.NEST[0]) * 6)) > 0.82 && pr > 12 ? C.carve[0] : pr < 6 ? C.gold[0] : C.stone[Math.floor(pr / 6) % 3];
      else if (dh > 12 && dh < 17) c = C.path[Math.floor(Math.atan2(z - P.HEART[1], x - P.HEART[0]) * 5 + 10) % 2];
      else if (pathAt(x, z)) c = spr < 0.06 ? C.pathDark[0] : shadeOf(C.path, patch(x * 3, z * 3));
      else if (dt < 48) c = spr < 0.08 ? C.rootMoss[0] : shadeOf(C.mossDeep, v);
      else if (Math.hypot(x - P.FOG[0], z - P.FOG[1]) < P.FOG_R - 6) c = shadeOf(C.mossDeep, v * 0.7 + 0.1);
      else if (patch(x * 0.7 + 40, z * 0.8 - 30) > 0.42) c = spr < 0.03 ? C.clover[0] : shadeOf(C.grass, v);
      else c = spr < 0.02 ? C.clover[1] : shadeOf(C.moss, v);
      if (!edge) {
        topCol[cx * D + cz] = c + 1;
        continue;
      }
      m.set(cx, -1, cz, c);
      const depth = 7 + Math.round((patch(x * 2.1, z * 1.7) + 1) * 4 + r() * 2 + (z > 290 ? 3 : 0));
      for (let y = -2; y >= -depth; y--) {
        const band = Math.abs(patch(y * 9, x * 2 + z * 2)) > 0.55;
        const e = r();
        m.set(cx, y, cz, y === -2 ? pick(C.mossDeep, r()) : e < 0.05 ? pick(C.crystal, r()) : e < 0.1 ? pick(C.cliffWarm, r()) : band ? pick(C.cliffDark, r()) : pick(C.cliff, r()));
      }
      if (r() < 0.22) {
        const len = 2 + Math.floor(r() * 5);
        for (let k = 0; k < len; k++) m.set(cx, -depth - 1 - k, cz, pick(k > len - 2 && r() < 0.5 ? C.rootMoss : C.root, r()));
      }
    }
  const pos = [], nor = [], col = [], idx = [], cc = new THREE.Color();
  for (let cz = 0; cz < D; cz++) {
    let cx = 0;
    while (cx < W) {
      const c = topCol[cx * D + cz];
      if (!c) { cx++; continue; }
      let e = cx + 1;
      while (e < W && topCol[e * D + cz] === c && e - cx < 24) e++;
      const b = pos.length / 3, x0 = cx * V, x1 = e * V, z0 = cz * V, z1 = z0 + V, sh = 0.96 + r() * 0.07;
      pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z1);
      cc.setHex(c - 1);
      for (let q = 0; q < 4; q++) { nor.push(0, 1, 0); col.push(cc.r * sh, cc.g * sh, cc.b * sh); }
      idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      cx = e;
    }
  }
  const tg = new THREE.BufferGeometry();
  tg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  tg.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  tg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  tg.setIndex(idx);
  tg.computeBoundingSphere();
  const [kx, kz] = P.CAVE;
  for (let cx = Math.floor((kx - 24) / V); cx <= Math.ceil((kx + 24) / V); cx++)
    for (let cz = Math.floor((kz - 22) / V); cz <= Math.ceil((kz + 20) / V); cz++) {
      const x = cx * V + 1, z = cz * V + 1, dx = (x - kx) / 22, dz = (z - kz) / 18;
      const rr = dx * dx + dz * dz;
      if (rr > 1) continue;
      const h = Math.floor((Math.sqrt(1 - rr) * 22 + patch(x * 3, z * 3) * 2) / V);
      const mouth = Math.abs(x - kx) < 9 && z > kz + 2;
      for (let y = 0; y <= h; y++) {
        const yy = y * V;
        const inner = rr < 0.42 && yy < 14;
        if (mouth && yy < 12 - Math.abs(x - kx) * 0.4) continue;
        if (inner) {
          const shell = rr > 0.3 || yy > 11;
          if (!shell) continue;
          m.set(cx, y, cz, pick(C.cliffDark, r()));
          continue;
        }
        const surf = y === h;
        m.set(cx, y, cz, surf ? (r() < 0.25 ? pick(C.moss, r()) : r() < 0.3 ? pick(C.rootMoss, r()) : pick(C.cliff, r())) : r() < 0.08 ? pick(C.crystal, r()) : r() < 0.2 ? pick(C.cliffWarm, r()) : r() < 0.35 ? pick(C.cliffDark, r()) : pick(C.cliff, r()));
      }
    }
  for (const [tx, tz] of P.TOCK) {
    const ox = Math.floor(tx / V), oz = Math.floor(tz / V);
    for (let i = -1; i <= 1; i++)
      for (let k = -1; k <= 1; k++) {
        if (i && k && r() < 0.5) continue;
        for (let y = 0; y < 6; y++) m.set(ox + i, y, oz + k, y === 5 ? pick(C.barkHi, r()) : pick(C.bark, r()));
      }
    m.set(ox + 2, 0, oz, pick(C.root, r()));
    m.set(ox - 2, 0, oz + 1, pick(C.root, r()));
    m.set(ox, 0, oz + 2, pick(C.root, r()));
  }
  const groundMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const skip = (x, y, z, nx, ny, nz) => ny === 0 && y < -1 && T(x + nx, z + nz);
  const mesh = m.mesh(groundMat, { cast: false, receive: true, jitter: 0.06, skip });
  const ground = new THREE.Mesh(tg, groundMat);
  ground.receiveShadow = true;

  const f = new Vox(1);
  const FL = [C.pink, C.gold, C.white, C.lilac, C.sky];
  let n = 0;
  for (let i = 0; i < 2400 && n < 250; i++) {
    const x = 10 + r() * 340, z = 8 + r() * 310;
    if (!island(x, z) || pathAt(x, z) || plazaR(x, z) < 36 || Math.hypot(x - TRUNK.x, z - TRUNK.z) < 50) continue;
    let ok = true;
    for (const [px, pz] of KEEP) if (Math.hypot(x - px, z - pz) < 14) { ok = false; break; }
    if (!ok || patch(x * 1.3 - 9, z * 1.1 + 4) < -0.1) continue;
    n++;
    const ix = Math.floor(x), iz = Math.floor(z), kind = r();
    if (kind < 0.55) {
      const h = 1 + Math.floor(r() * 3), col = pick(FL, r());
      for (let y = 0; y < h; y++) f.set(ix, y, iz, pick(C.grass, r()));
      f.set(ix, h, iz, pick(col, r()));
      if (r() < 0.5) f.set(ix + 1, h, iz, pick(col, r()));
    } else {
      for (let k = 0; k < 3; k++) {
        const ox = Math.floor(r() * 3) - 1, oz = Math.floor(r() * 3) - 1, h = 1 + Math.floor(r() * 3);
        for (let y = 0; y < h; y++) f.set(ix + ox, y, iz + oz, pick(y === h - 1 ? C.clover : C.grass, r()));
      }
    }
  }
  const flowers = f.mesh(windMaterial(0.25, 0), { cast: false, receive: true, jitter: 0.08 });
  return { mesh, ground, flowers, island };
}
