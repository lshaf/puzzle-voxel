import * as THREE from "three";
import { pick, patch, shadeOf } from "../../kit.js";
import { Vox, cull } from "./vox.js";
import { C } from "./palette.js";
import { V, W, D, P, PLAZA, ISLET, HORN, KEEP, onIsland, onIslet, inPond, inPlaza, bellyY, inHorn } from "./layout.js";

const SEGS = [
  [170, 146, 170, 214, 5], [170, 46, 170, 76, 6], [134, 112, 88, 114, 4], [88, 114, 76, 142, 3.5],
  [206, 108, 250, 100, 4], [252, 96, 282, 56, 3.5], [206, 128, 240, 168, 3.5], [134, 128, 116, 182, 3.5],
];
const CRATERS = [[232, 200, 9], [96, 206, 7], [300, 124, 8], [26, 44, 8], [250, 22, 9], [118, 124, 5], [332, 30, 6]];
const KEEPOUT = [P.HAMMOCK, P.FLOWER, P.BOTTLE, P.MACHINE, P.PILLAR, P.PLATE, P.BASKET, P.ROCK, P.CHEST, P.TELESCOPE, P.TOCK, P.CAT_HOME, P.MIRROR, P.CRATE, P.LUMI];

function segD(x, z, [ax, az, bx, bz]) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

export const onPath = (x, z) => SEGS.some((s) => segD(x, z, s) < s[4] + Math.sin(x * 0.7 + z * 0.4) * 0.6);
const inGarden = (x, z) => x < 128 && z > 58 && z < 214 && !inPlaza(x, z, 4);
const crater = (x, z) => {
  for (const [cx, cz, r] of CRATERS) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < r + 1.6) return d < r - 1.2 ? 1 : 2;
  }
  return 0;
};

function mound(x, z) {
  const ex = Math.min(x, W - x), ez = Math.min(z, D - z), e = Math.min(ex, ez);
  if (e > 16 || z < 20) return 0;
  for (const [px, pz] of KEEPOUT) if (Math.hypot(x - px, z - pz) < 24) return 0;
  if (Math.hypot(x - ISLET.x, z - ISLET.z) < ISLET.r + ISLET.gap + 14) return 0;
  const v = patch(x * 1.3, z * 1.5) + (16 - e) / 40;
  return v > 0.7 ? 2 : v > 0.45 ? 1 : 0;
}

function plazaColor(x, z, r, cx, cz) {
  const dx = x - PLAZA.x, dz = z - PLAZA.z, d = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
  if (d > PLAZA.r - 2.6) return (cx + cz) % 3 ? C.path[0] : pick(C.tileLine, r());
  if (Math.abs(d - PLAZA.r * 0.66) < 1.1) return C.tileLine[0];
  if (Math.abs(d - PLAZA.r * 0.3) < 0.9) return C.tileLine[1];
  const ray = Math.abs(Math.sin(a * 4)) < 0.05 && d > PLAZA.r * 0.3;
  if (ray) return C.tileLine[1];
  if (d < 3.2) return C.gold[0];
  return r() < 0.03 ? C.tileLine[0] : shadeOf(C.tile, patch(x * 3, z * 3) + (r() - 0.5) * 0.6);
}

function topColor(x, z, r, cx, cz, h) {
  if (onIslet(x, z)) return r() < 0.06 ? pick(C.budTip, r()) : r() < 0.1 ? pick(C.grassHi, r()) : pick(C.cloud, r());
  if (inPlaza(x, z)) return plazaColor(x, z, r, cx, cz);
  if (inPond(x, z)) return pick(C.tapestry, r());
  if (inPond(x, z, 2.5)) return pick(C.stone, r());
  if (x > KEEP.x0 - 16 && x < KEEP.x1 + 16 && z < KEEP.z1 + 10 && z > KEEP.z1 - 2) return ((cx + cz) % 2 ? C.stone[0] : C.stoneDark[0]);
  if (onPath(x, z)) return ((cx >> 1) + (cz >> 1)) % 2 ? pick(C.path, r()) : C.path[1];
  const cr = crater(x, z);
  if (cr === 1) return pick(C.craterIn, r());
  if (cr === 2) return pick(C.craterRim, r());
  if (h > 0) return h > 1 ? pick(C.dust, r()) : pick(C.rock, r());
  if (inGarden(x, z)) {
    const v = patch(x * 1.7 + 20, z * 1.9);
    return r() < 0.05 ? pick(C.grassHi, r()) : shadeOf(C.grass, v + (r() - 0.5) * 0.5);
  }
  const moss = patch(x * 0.9 + 60, z * 1.1 - 30) > 0.72;
  if (moss) return pick(C.grass, r());
  return r() < 0.05 ? pick(C.dust, r()) : shadeOf(C.rock, patch(x * 1.2, z * 1.2) + (r() - 0.5) * 0.5);
}

function buildTop(r) {
  const m = new Vox(V), NX = W / V, NZ = D / V;
  const top = new Int16Array(NX * NZ).fill(-999);
  for (let cx = 0; cx < NX; cx++)
    for (let cz = 0; cz < NZ; cz++) {
      const x = cx * V + 1, z = cz * V + 1;
      if (onIslet(x, z)) top[cx * NZ + cz] = -1;
      else if (onIsland(x, z)) top[cx * NZ + cz] = inPond(x, z) ? -2 : -1 + mound(x, z) + (crater(x, z) === 2 ? 0 : 0) + (inPond(x, z, 2.5) && !inPond(x, z) && r() < 0.35 ? 1 : 0);
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= NX || cz >= NZ ? -999 : top[cx * NZ + cz]);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let cx = 0; cx < NX; cx++)
    for (let cz = 0; cz < NZ; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      const x = cx * V + 1, z = cz * V + 1, isl = onIslet(x, z);
      const yb = isl ? -3 - Math.round(Math.max(0, ISLET.r - Math.hypot(x - ISLET.x, z - ISLET.z)) * 0.3) : -4;
      for (let y = yb; y <= yt; y++) {
        let exposed = y === yt;
        if (!exposed) for (const [dx, dz] of N) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        let c;
        if (y === yt) c = topColor(x, z, r, cx, cz, yt + 1);
        else if (isl) c = y > yt - 2 ? pick(C.cloud, r()) : pick(C.cloudShade, r());
        else if (yt - y === 1) c = pick(C.rock, r());
        else c = Math.abs(patch(y * 9, x * 2 + z * 2)) > 0.55 ? pick(C.cliffBand, r()) : pick(C.cliff, r());
        m.set(cx, y, cz, c);
      }
    }
  for (let i = 0; i < 40; i++) {
    const a = r() * Math.PI * 2, rr = ISLET.r * (0.7 + r() * 0.45), x = ISLET.x + Math.cos(a) * rr, z = ISLET.z + Math.sin(a) * rr;
    const bx = Math.round(x / V), bz = Math.round(z / V), by = -3 - Math.floor(r() * 4), s = 1 + Math.floor(r() * 2);
    for (let ii = -s; ii <= s; ii++) for (let jj = -s; jj <= s; jj++) for (let kk = -s; kk <= s; kk++) if (ii * ii + jj * jj + kk * kk <= s * s + 0.5) m.set(bx + ii, by + jj, bz + kk, jj > 0 ? pick(C.cloud, r()) : pick(C.cloudShade, r()));
  }
  const mesh = new THREE.Mesh(cull(m.geometry(0.06)), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return { mesh, T, NZ };
}

function buildBelly(r) {
  const S = 4, m = new Vox(S), NX = W / S, NZ = D / S;
  const bot = new Int16Array(NX * NZ).fill(999);
  for (let cx = 0; cx < NX; cx++)
    for (let cz = 0; cz < NZ; cz++) {
      const x = cx * S + 2, z = cz * S + 2;
      if (!onIsland(x, z)) continue;
      bot[cx * NZ + cz] = Math.round(bellyY(x, z) / S) - (r() < 0.12 ? 1 + Math.floor(r() * 3) : 0);
    }
  const B = (cx, cz) => (cx < 0 || cz < 0 || cx >= NX || cz >= NZ ? 999 : bot[cx * NZ + cz]);
  for (let cx = 0; cx < NX; cx++)
    for (let cz = 0; cz < NZ; cz++) {
      const yb = B(cx, cz);
      if (yb === 999) continue;
      const x = cx * S + 2, z = cz * S + 2;
      for (let y = -2; y >= yb; y--) {
        let exposed = y === yb;
        if (!exposed) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (B(cx + dx, cz + dz) > y) { exposed = true; break; }
        if (!exposed) continue;
        const deep = (-y * S) / 110, cr = patch(x * 2.3 + y * 5, z * 2.1 - y * 3) > 0.62;
        const c = r() < 0.025 ? pick(C.crystal, r()) : cr ? pick(C.hornCrater, r()) : deep > 0.75 ? pick(C.hornShade, r()) : y > -3 ? pick(C.cliff, r()) : pick(C.horn, r());
        m.set(cx, y, cz, c);
      }
    }
  const mesh = new THREE.Mesh(cull(m.geometry(0.05)), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function buildHorns(r) {
  const S = 3, m = new Vox(S);
  const z0 = Math.floor(HORN.z0 / S), z1 = Math.ceil(HORN.z1 / S);
  for (let cx = -4; cx < W / S + 4; cx++) {
    const x = cx * S + 1.5;
    if (x > 70 && x < W - 70) continue;
    for (let cy = -2; cy < 36; cy++) {
      const y = cy * S + 1.5;
      if (!inHorn(x, y)) continue;
      for (let cz = z0; cz <= z1; cz++) {
        const edge = cz === z1 || !inHorn(x, y + S) || !inHorn(x + S, y) || !inHorn(x - S, y);
        const cr = Math.hypot(((x * 0.9) % 23) - 11, ((y * 1.1) % 19) - 9) < 4 && patch(x * 2, y * 2) > 0.1;
        m.set(cx, cy, cz, cr ? pick(C.hornCrater, r()) : edge && r() < 0.3 ? pick(C.hornShade, r()) : pick(C.horn, r()));
      }
    }
  }
  const mesh = new THREE.Mesh(cull(m.geometry(0.05)), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2818 }));
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

export function buildTerrain(r) {
  const top = buildTop(r);
  const belly = buildBelly(r);
  const horns = buildHorns(r);
  return { top: top.mesh, belly, horns };
}
