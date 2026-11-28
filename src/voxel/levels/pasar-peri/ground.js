import * as THREE from "three";
import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { P, CAROUSEL_R, STAGE_BOX } from "./layout.js";

export const V = 2, W = 120, D = 80;

const POOLS = [
  [P.FLOWER[0], P.FLOWER[1] + 10, 26], [P.MOTH[0], P.MOTH[1] + 10, 26], [P.BAKER[0], P.BAKER[1] + 8, 24],
  [P.FOUNTAIN[0], P.FOUNTAIN[1], 30], [P.CAROUSEL[0], P.CAROUSEL[1], 34], [P.GATE[0], P.GATE[1] + 22, 30], [P.STAGE[0], P.STAGE[1] + 16, 28],
  [P.TOCK[0], P.TOCK[1], 16],
];

export function warmth(x, z) {
  let w = 0;
  for (const [px, pz, pr] of POOLS) w = Math.max(w, 1 - Math.hypot(x - px, z - pz) / pr);
  return Math.max(0, w);
}

export function edgeDist(cx, cz) {
  return Math.min(cx, W - 1 - cx, cz, D - 1 - cz);
}

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.hypot(Math.max(0, 9 - ex), Math.max(0, 9 - ez)) > 9.4) return false;
  if (Math.min(ex, ez) <= 1 && patch(cx * 6.1, cz * 5.3) > 0.3 - Math.min(ex, ez) * 0.4) return false;
  return true;
}

function street(x, z) {
  if (Math.abs(x - 120) < 30 && z > 30) return true;
  if (z > 104 && z < 152 && x > 14 && x < 226) return true;
  if (Math.hypot(x - P.FOUNTAIN[0], z - P.FOUNTAIN[1]) < 34) return true;
  if (z > 30 && z < 50 && x > 60 && x < 180) return true;
  if (Math.hypot(x - P.CAROUSEL[0], z - P.CAROUSEL[1]) < CAROUSEL_R + 8) return true;
  if (x > STAGE_BOX[0] - 22 && x < STAGE_BOX[2] + 6 && z > STAGE_BOX[1] - 6 && z < STAGE_BOX[3] + 20) return true;
  return false;
}

export function isStreet(x, z) {
  return street(x, z) && patch(x * 0.9 + 17, z * 0.8) > -0.75;
}

export function buildGround(r) {
  const t = new VoxelModel(V);
  const warmC = new THREE.Color(), baseC = new THREE.Color(), hot = new THREE.Color(0xffa070);
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      if (!inside(cx, cz)) continue;
      const x = cx * V + 1, z = cz * V + 1, e = edgeDist(cx, cz), n = patch(x, z);
      const road = isStreet(x, z) && e > 2;
      let top;
      if (road) {
        const row = Math.floor(cz / 2), bx = Math.floor((cx + (row & 1)) / 2), seed = Math.abs(Math.sin(bx * 12.9898 + row * 78.233) * 43758.5453) % 1;
        top = C.cobble[Math.floor(seed * C.cobble.length)];
        if ((cx + (row & 1)) % 2 === 0 && cz % 2 === 0 && r() < 0.18) top = C.mortar;
        const w = warmth(x, z);
        if (w > 0.05) {
          baseC.setHex(top);
          warmC.setHex(pick(C.cobbleWarm, seed)).lerp(hot, w * 0.25);
          top = baseC.lerp(warmC, Math.min(1, w * 1.3)).getHex();
        }
      } else {
        top = shadeOf(C.grass, n + (r() - 0.5) * 0.7);
        const w = warmth(x, z);
        if (w > 0.25) top = baseC.setHex(top).lerp(warmC.setHex(pick(C.grassWarm, r())), Math.min(1, (w - 0.25) * 1.6)).getHex();
        if (r() < 0.025) top = pick(C.bloom, r());
      }
      const depth = e < 12 ? 3 + Math.round(e * 1.2 + patch(x * 3.1, z * 2.7) * 2) : 4;
      for (let y = -1; y >= -depth; y--) {
        const k = -1 - y;
        let c;
        if (k === 0) c = top;
        else if (k === 1 && e < 2) c = road ? C.mortar : pick(C.grass, r());
        else if (y > -3) c = pick(C.soil, r());
        else {
          const band = y > -6 ? 0 : y > -10 ? 1 : 2;
          c = r() < 0.1 ? pick(C.stone, r()) : C.strata[band][r() < 0.5 ? 0 : 1];
          if (y < -depth + 2) c = pick(C.under, r());
        }
        t.set(cx, y, cz, c);
      }
      if (e < 3 && r() < 0.14) {
        const len = 1 + Math.floor(r() * 4);
        for (let i = 1; i <= len; i++) t.set(cx, -depth - i, cz, i === len && r() < 0.5 ? pick(C.grass, r()) : pick(C.root, r()));
      }
    }
  return t;
}

export function buildTufts(r, blocked) {
  const m = new VoxelModel(1);
  for (let i = 0; i < 700; i++) {
    const x = 4 + Math.floor(r() * 232), z = 4 + Math.floor(r() * 152);
    if (!inside(Math.floor(x / V), Math.floor(z / V)) || isStreet(x, z) || blocked(x, z)) continue;
    const h = 1 + Math.floor(r() * 3), c = pick(C.leaf, r());
    for (let y = 0; y < h; y++) m.set(x, y, z, y === h - 1 && r() < 0.3 ? pick(C.bloom, r()) : c);
    if (r() < 0.4) m.set(x + 1, 0, z, c);
  }
  return m;
}
