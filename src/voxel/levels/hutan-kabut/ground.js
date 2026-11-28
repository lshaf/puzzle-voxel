import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";

export const V = 2, W = 120, D = 80;

const PATHS = [
  [[120, 166], [116, 140], [120, 118], [124, 96], [121, 70], [120, 46]],
  [[118, 120], [96, 112], [74, 102], [66, 88], [78, 66]],
  [[123, 92], [148, 90], [170, 84], [190, 80]],
];

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
  return Math.hypot(px - a[0] - dx * k, pz - a[1] - dz * k);
}

export function pathDist(x, z) {
  let d = Infinity;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segDist(x, z, p[i], p[i + 1]));
  return d + patch(x * 1.7, z * 1.9) * 1.6;
}

export function edgeDist(cx, cz) {
  return Math.min(cx, W - 1 - cx, cz, D - 1 - cz);
}

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.hypot(Math.max(0, 8 - ex), Math.max(0, 8 - ez)) > 8.4) return false;
  if (Math.min(ex, ez) <= 1 && patch(cx * 6.1, cz * 5.3) > 0.35 - Math.min(ex, ez) * 0.4) return false;
  return true;
}

export function rise(cx, cz) {
  const x = cx * V, z = cz * V;
  const back = Math.max(0, (30 - z) / 30);
  const mound = Math.max(0, 1 - Math.hypot(x - 120, z - 24) / 34);
  return Math.max(0, Math.round(back * back * (3 + 2 * patch(x * 0.7, z + 9)) + mound * 1.6));
}

export function groundY(x, z) {
  const cx = Math.floor(x / V), cz = Math.floor(z / V);
  if (!inside(cx, cz)) return 0;
  return rise(cx, cz) * V;
}

export function buildGround(r) {
  const t = new VoxelModel(V);
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      if (!inside(cx, cz)) continue;
      const x = cx * V + 1, z = cz * V + 1, h = rise(cx, cz), e = edgeDist(cx, cz);
      const pd = pathDist(x, z), n = patch(x, z), n2 = patch(x * 2.3 + 40, z * 2.1);
      let top;
      if (pd < 5) top = pd < 3.2 ? pick(C.path, r()) : r() < 0.5 ? C.pathDark : pick(C.path, r());
      else if (n2 > 0.45) top = pick(C.rust, r());
      else if (n < -0.4) top = pick(C.moss, r());
      else top = shadeOf(C.grass, n + (r() - 0.5) * 0.6);
      const depth = e < 11 ? 3 + Math.round(e * 1.15 + patch(x * 3.1, z * 2.7) * 2) : 4;
      for (let y = h - 1; y >= -depth; y--) {
        const k = h - 1 - y;
        let c;
        if (k === 0) c = top;
        else if (k === 1 && e < 2) c = pd < 5 ? C.pathDark : pick(C.moss, r());
        else if (y > -3) c = pick(C.soil, r());
        else {
          const band = y > -5 ? 0 : y > -8 ? 1 : y > -11 ? 2 : 3;
          c = r() < 0.12 ? pick(C.stone, r()) : C.strata[band][r() < 0.5 ? 0 : 1];
          if (y < -depth + 2) c = pick(C.under, r());
        }
        t.set(cx, y, cz, c);
      }
      if (e < 3 && r() < 0.16) {
        const len = 1 + Math.floor(r() * 4);
        for (let i = 1; i <= len; i++) t.set(cx, -depth - i, cz, i === len && r() < 0.5 ? pick(C.moss, r()) : pick(C.root, r()));
      }
    }
  return t;
}

export function buildLitter(r, blocked) {
  const m = new VoxelModel(1);
  for (let i = 0; i < 560; i++) {
    const x = 6 + Math.floor(r() * 228), z = 6 + Math.floor(r() * 148);
    if (!inside(Math.floor(x / V), Math.floor(z / V)) || blocked(x, z)) continue;
    const pd = pathDist(x, z);
    if (pd < 3 && r() < 0.7) continue;
    const y = groundY(x, z);
    m.set(x, y, z, pick(C.leaf, r()));
    if (r() < 0.35) m.set(x + 1, y, z, pick(C.leaf, r()));
    if (r() < 0.2) m.set(x, y, z + 1, pick(C.leaf, r()));
  }
  for (let i = 0; i < 18; i++) {
    const x = 6 + Math.floor(r() * 228), z = 6 + Math.floor(r() * 148);
    if (!inside(Math.floor(x / V), Math.floor(z / V)) || blocked(x, z) || pathDist(x, z) < 4) continue;
    const y = groundY(x, z), s = 1 + Math.floor(r() * 2);
    m.box(x, y, z, s + 1, s, s, (i2, j) => (j === s - 1 && r() < 0.5 ? pick(C.moss, r()) : pick(C.stone, r())));
  }
  return m;
}
