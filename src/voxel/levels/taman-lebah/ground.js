import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { P, PATHS, BROOK, BROOK_W } from "./layout.js";

export const V = 2, W = 120, D = 80;
export const WATER_Y = -1.2;

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
  return Math.hypot(px - a[0] - dx * k, pz - a[1] - dz * k);
}

export function brookX(z) {
  let i = 0;
  while (i < BROOK.length - 2 && z > BROOK[i + 1][1]) i++;
  const a = BROOK[i], b = BROOK[i + 1], k = Math.max(0, Math.min(1, (z - a[1]) / (b[1] - a[1]))), s = k * k * (3 - 2 * k);
  return a[0] + (b[0] - a[0]) * s + Math.sin(z * 0.09) * 1.6;
}

export const brookDist = (x, z) => Math.abs(x - brookX(z)) + patch(x * 2.2, z * 1.7) * 0.8;
export const inBrook = (x, z) => brookDist(x, z) < BROOK_W;
export const farSide = (x, z) => x > brookX(z);

export function pathDist(x, z) {
  let d = Infinity;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1]));
  return d + patch(x * 1.7, z * 1.9) * 1.4;
}

export function edgeDist(cx, cz) {
  return Math.min(cx, W - 1 - cx, cz, D - 1 - cz);
}

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.hypot(Math.max(0, 9 - ex), Math.max(0, 9 - ez)) > 9.4) return false;
  if (Math.min(ex, ez) <= 1 && patch(cx * 6.1, cz * 5.3) > 0.35 - Math.min(ex, ez) * 0.4) return false;
  return true;
}

export function rise(cx, cz) {
  const x = cx * V + 1, z = cz * V + 1;
  const bd = brookDist(x, z);
  if (bd < BROOK_W + 2) return 0;
  const back = Math.max(0, (26 - z) / 26) * (x < 170 ? 1 : 0.4);
  const mound = Math.max(0, 1 - Math.hypot(x - P.TREE[0], z - P.TREE[1]) / 30);
  const near = Math.min(1, (bd - BROOK_W - 2) / 6);
  return Math.max(0, Math.round((back * back * (2.5 + 2 * patch(x * 0.7, z + 9)) + mound * 1.4) * near));
}

export function groundY(x, z) {
  const cx = Math.floor(x / V), cz = Math.floor(z / V);
  if (!inside(cx, cz)) return 0;
  if (inBrook(cx * V + 1, cz * V + 1)) return -4;
  return rise(cx, cz) * V;
}

export function buildGround(r) {
  const t = new VoxelModel(V), w = new VoxelModel(V);
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      if (!inside(cx, cz)) continue;
      const x = cx * V + 1, z = cz * V + 1, e = edgeDist(cx, cz), bd = brookDist(x, z), wet = bd < BROOK_W;
      const h = wet ? -2 : rise(cx, cz);
      const pd = pathDist(x, z), n = patch(x, z), n2 = patch(x * 2.3 + 40, z * 2.1);
      let top;
      if (wet) top = bd < BROOK_W - 3 ? pick(C.pebble, r()) : pick(C.sand, r());
      else if (bd < BROOK_W + 2.2) top = r() < 0.35 ? pick(C.pebble, r()) : pick(C.sand, r());
      else if (pd < 4.5) top = pd < 2.8 ? pick(C.path, r()) : r() < 0.45 ? C.pathDark : pick(C.path, r());
      else if (n2 > 0.5) top = pick(C.meadow, r());
      else if (n < -0.45) top = pick(C.clover, r());
      else top = shadeOf(C.grass, n + (r() - 0.5) * 0.55);
      const depth = e < 11 ? 3 + Math.round(e * 1.1 + patch(x * 3.1, z * 2.7) * 2) : 4;
      for (let y = h - 1; y >= -depth; y--) {
        const k = h - 1 - y;
        let c;
        if (k === 0) c = top;
        else if (k === 1 && e < 2 && !wet) c = pick(C.clover, r());
        else if (y > -3) c = wet ? pick(C.sand, r()) : pick(C.soil, r());
        else {
          const band = y > -5 ? 0 : y > -8 ? 1 : y > -11 ? 2 : 3;
          c = r() < 0.1 ? pick(C.stone, r()) : C.strata[band][r() < 0.5 ? 0 : 1];
          if (y < -depth + 2) c = pick(C.under, r());
        }
        t.set(cx, y, cz, c);
      }
      if (wet) w.set(cx, -2, cz, bd < BROOK_W - 3.5 ? pick(C.waterDeep, r()) : pick(C.water, r()));
      if (wet && cz >= D - 2) for (let y = -3; y >= -depth - 7; y--) w.set(cx, y, D - 1, pick(C.water, r()));
      if (e < 3 && !wet && r() < 0.16) {
        const len = 1 + Math.floor(r() * 4);
        for (let i = 1; i <= len; i++) t.set(cx, -depth - i, cz, i === len && r() < 0.5 ? pick(C.clover, r()) : pick(C.root, r()));
      }
    }
  return { t, w };
}

export function buildLitter(r, blocked) {
  const m = new VoxelModel(1);
  const fam = [C.petal.white, C.petal.yellow, C.petal.pink, C.petal.white, C.petal.purple];
  for (let i = 0; i < 520; i++) {
    const x = 6 + Math.floor(r() * 228), z = 6 + Math.floor(r() * 148);
    if (!inside(Math.floor(x / V), Math.floor(z / V)) || blocked(x, z) || brookDist(x, z) < BROOK_W + 2.5 || pathDist(x, z) < 3.5) continue;
    const y = groundY(x, z), f = pick(fam, r());
    if (r() < 0.55) {
      m.set(x, y, z, pick(f, r()));
      if (r() < 0.4) m.set(x + 1, y, z, pick(f, r()));
    } else {
      m.set(x, y, z, pick(C.stem, r()));
      m.set(x, y + 1, z, f === C.petal.white ? C.petal.yellow[0] : pick(f, r()));
      if (f === C.petal.white) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.set(x + a, y + 1, z + b, pick(f, r()));
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = 6 + Math.floor(r() * 228), z = 6 + Math.floor(r() * 148);
    if (!inside(Math.floor(x / V), Math.floor(z / V)) || blocked(x, z) || pathDist(x, z) < 4) continue;
    const y = groundY(x, z), s = 1 + Math.floor(r() * 2);
    if (inBrook(x, z)) continue;
    m.box(x, y, z, s + 1, s, s, (i2, j) => (j === s - 1 && r() < 0.4 ? pick(C.clover, r()) : pick(C.stone, r())));
  }
  return m;
}
