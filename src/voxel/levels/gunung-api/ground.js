import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { V, P, CONE, MOUNDS, PATHS, riverZ, riverW, inRiver, inChannel, coneR } from "./layout.js";

export const SEA = -4.6;
const X0 = -36, X1 = 416, Z0 = -56, Z1 = 280;
export function shore(x, z) {
  const dx = Math.abs((x - 190) / 202), dz = Math.abs((z - 122) / 148);
  return Math.pow(Math.pow(dx, 5) + Math.pow(dz, 5), 0.2) + patch(x * 1.3, z * 1.1) * 0.012;
}

function segD(x, z, a, b) {
  const vx = b[0] - a[0], vz = b[1] - a[1], l = vx * vx + vz * vz, t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / l));
  return Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t);
}

export function pathD(x, z) {
  let d = Infinity;
  for (const p of PATHS) for (let i = 0; i < p.length - 1; i++) d = Math.min(d, segD(x, z, p[i], p[i + 1]));
  return d;
}

export const poolR = (x, z) => Math.hypot(x - P.POOL[0], (z - P.POOL[1]) * 1.15);

function mound(x, z) {
  let h = 0;
  for (const [mx, mz, r, k] of MOUNDS) {
    const d = Math.hypot(x - mx, z - mz) / r;
    if (d < 1) h = Math.max(h, Math.round(k * (1 - d * d) + 0.45));
  }
  return h;
}

export function topK(x, z) {
  const s = shore(x, z);
  if (s >= 1) return null;
  if (coneR(x, z) < CONE.R - 2) return -1;
  if (inRiver(x, z) || inChannel(x, z)) return "lava";
  if (s > 0.975) return -3;
  if (s > 0.952) return -2;
  if (poolR(x, z) < 15) return "pool";
  const pr = poolR(x, z);
  if (pr < 19) return 0;
  return -1 + mound(x, z);
}

export function groundY(x, z) {
  const cx = Math.floor(x / V), cz = Math.floor(z / V), k = topK(cx * V + 1, cz * V + 1);
  if (k === null) return SEA;
  if (k === "lava") return -1.2;
  if (k === "pool") return -0.8;
  return (k + 1) * V;
}

function topColor(r, x, z, k, s) {
  const n = patch(x, z), rv = Math.abs(z - riverZ(x)) - riverW(x), cr = coneR(x, z);
  if (s > 0.952) return s > 0.975 ? shadeOf(C.sandWet, n) : pick(C.sand, r() * 0.5 + (n + 1) * 0.25);
  if (s > 0.91) return r() < 0.06 ? C.shell[Math.floor(r() * 3)] : shadeOf(C.sand, n * 0.8 + (r() - 0.5) * 0.4);
  const pr = poolR(x, z);
  if (pr < 19) return pr < 16.5 ? shadeOf(C.rock, patch(x * 3, z * 3)) : shadeOf(C.stone, n);
  if (rv < 1.8) return pick(C.basaltHot, r());
  if (rv < 5) return r() < 0.6 ? pick(C.basalt, r()) : pick(C.blackSand, r());
  const back = z < riverZ(x);
  if (cr < CONE.R + 6) return r() < 0.5 ? pick(C.coneAsh, r()) : pick(C.ash, r());
  if (pathD(x, z) < 3.2) return patch(x * 2.7, z * 2.7) > 0.25 ? pick(C.ashLight, r()) : r() < 0.5 ? C.ash[3] : C.ashLight[1];
  if (back) {
    const m = patch(x * 0.7 + 40, z * 0.7);
    if (m > 0.25) return shadeOf(C.moss, m);
    if (m > -0.2) return pick(C.blackSand, r());
    return pick(C.ash, r());
  }
  if (rv < 10) return r() < 0.45 ? pick(C.ash, r()) : shadeOf(C.grassWarm, n);
  if (k >= 0) return shadeOf(C.grass, n * 0.6 + 0.3);
  const w = patch(x * 0.5 + 77, z * 0.5);
  if (w > 0.45) return shadeOf(C.grassWarm, n);
  return r() < 0.04 ? C.grass[3] : shadeOf(C.grass, n * 0.8 + (r() - 0.5) * 0.3);
}

export function buildGround(r) {
  const t = new VoxelModel(V), lava = new VoxelModel(V), pool = new VoxelModel(V);
  for (let cx = Math.floor(X0 / V); cx < X1 / V; cx++)
    for (let cz = Math.floor(Z0 / V); cz < Z1 / V; cz++) {
      const x = cx * V + 1, z = cz * V + 1, k = topK(x, z);
      if (k === null) continue;
      const s = shore(x, z);
      if (k === "lava") {
        const edge = Math.abs(z - riverZ(x)) > riverW(x) - 2.2;
        lava.set(cx, -1, cz, edge ? pick(C.lavaEdge, r()) : shadeOf(C.lava, patch(x * 2.3, z * 1.7) + (r() - 0.5) * 0.4));
        t.set(cx, -3, cz, C.basalt[2]);
        continue;
      }
      if (k === "pool") {
        const pr = poolR(x, z);
        pool.set(cx, -1, cz, pr > 12 ? C.water[3] : pr > 5 ? pick(C.water, r()) : C.waterDeep);
        for (let y = -2; y >= -4; y--) t.set(cx, y, cz, pick(C.stone, r()));
        continue;
      }
      if (k === -1 && coneR(x, z) < CONE.R - 2) continue;
      const top = topColor(r, x, z, k, s);
      for (let y = k; y >= -4; y--) {
        const d = k - y;
        let c;
        if (d === 0) c = top;
        else if (s > 0.91 && d < 3) c = pick(C.sandWet, r());
        else if (d === 1 && y >= -1) c = shadeOf(C.soil, patch(x + y * 9, z));
        else c = shadeOf(C.strata[Math.min(3, Math.max(0, -y - 1))], patch(x * 1.4 + y * 7, z * 1.2));
        t.set(cx, y, cz, c);
      }
    }
  return { t, lava, pool };
}
