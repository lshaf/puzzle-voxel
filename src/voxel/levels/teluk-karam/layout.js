import { patch } from "../../kit.js";

export const V = 2, W = 120, D = 80;
export const WATER = { low: -1.5, high: 1.9 };
export const TIDE = [15, 5, 13, 5];
export const SHIP = { x: 170, z: 55, base: -3, deck: 9, len: 30, beam: 10 };
export const LAGOON = { x: 86, z: 66, r: 20 };
export const POOL = { x: 56, z: 117, r: 7 };
export const MOUTH = { x0: 94, x1: 158 };
export const CHANNEL = [[126, -30], [122, 20], [116, 36], [102, 52], [86, 66]];
export const ROCKS = [[62, 84, 3.2], [80, 93, 3], [99, 92, 3], [115, 82, 3.2], [134, 72, 4.5], [198, 94, 5.5], [110, 112, 3.5], [44, 70, 5], [204, 34, 5]];

export const P = {
  LUMI: [118, 124], PEBBLE: [132, 136], CAT: [92, 139], TOCK: [201, 128],
  POOL: [56, 117], POLE: [128, 101], JAR: [82, 66], OKI: [86, 74], CLAM: [104, 55], ANCHOR: [117, 38],
  SHELLS: [[62, 84], [80, 93], [99, 92], [115, 82]],
  MAST: [170, 55], HOLE: [158, 66], LANTERN: [194, 55], CAPSTAN: [152, 55],
  CAT_DECK: [184, 58], PEB_DECK: [161, 58], SHORE: [154, 121], SIDE: [158, 78], CLIMB: [160, 64],
  CHEST: [176, 140], BOTTLE: [140, 90], BOW: [143, 57], GULL_CLIFF: [222, 70, 30],
};

export const LANES = { beach: [118, 146, 126, 138], deck: [158, 166, 161, 164] };

function segD(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
  return Math.hypot(px - a[0] - dx * t, pz - a[1] - dz * t);
}

export function chanDist(x, z) {
  let d = Infinity;
  for (let i = 0; i < CHANNEL.length - 1; i++) d = Math.min(d, segD(x, z, CHANNEL[i], CHANNEL[i + 1]));
  return d;
}

export const cliffL = (z) => 31 + 5 * Math.sin(z * 0.07) + 3 * Math.sin(z * 0.19 + 1);
export const cliffR = (z) => 213 + 4 * Math.sin(z * 0.08 + 1) + 3 * Math.sin(z * 0.21);
export const cliffB = (x) => 20 + 4 * Math.sin(x * 0.09) + 3 * Math.sin(x * 0.23 + 2);
export const beachZ = (x) => 114 + 5 * Math.sin(x * 0.045) + 3 * Math.sin(x * 0.13 + 0.5);
const ev = (y) => 2 * Math.round(y / 2);

export function inLagoon(x, z, pad = 0) {
  return Math.hypot(x - LAGOON.x, (z - LAGOON.z) * 1.1) < LAGOON.r + pad || chanDist(x, z) < 8 + pad;
}

export function surface(x, z) {
  if (x < 0 || z < 0 || x >= 240 || z >= 160) return null;
  const ex = Math.min(x, 240 - x) - 3 - 3 * Math.sin(z * 0.11 + (x > 120 ? 2 : 0)), ez = Math.min(z - 2 - 2 * Math.sin(x * 0.13), 156 + 3 * Math.sin(x * 0.07) - z);
  if (ex < 0 || ez < 0) return null;
  if (ex < 14 && ez < 14 && Math.hypot(14 - ex, 14 - ez) > 14) return null;
  const front = Math.max(0, (z - 120) / 36);
  if (x < cliffL(z)) return { y: ev(18 + patch(x * 1.4, z * 1.2) * 4 - front * 14 + (z < 46 ? 4 : 0) + Math.max(0, 12 - x) * 0.3), k: "cliff" };
  if (x > cliffR(z)) return { y: ev(17 + patch(x * 1.3, z * 1.5) * 4 - front * 13 + (z < 46 ? 4 : 0) + Math.max(0, x - 228) * 0.3), k: "cliff" };
  const mouth = x > MOUTH.x0 && x < MOUTH.x1;
  if (z < cliffB(x) && !mouth) return { y: ev(24 + patch(x * 1.2, z) * 4 + Math.min(6, Math.min(Math.abs(x - MOUTH.x0), Math.abs(x - MOUTH.x1)) * 0.25)), k: "cliff" };
  for (const [rx, rz, rr] of ROCKS) {
    const d = Math.hypot(x - rx, z - rz);
    if (d < rr + Math.sin(x * 1.3 + z) * 0.6) return { y: ev(4 + (rr > 4 ? 2 : 0) - (d > rr - 1.2 ? 2 : 0)), k: "rock" };
  }
  const pd = Math.hypot(x - POOL.x, (z - POOL.z) * 1.2);
  if (pd < POOL.r) return { y: 0, k: "pool" };
  if (pd < POOL.r + 4) return { y: ev(4 + (Math.sin(x * 2.1 + z * 1.3) > 0.3 ? 2 : 0)), k: "rock" };
  const d = Math.min(chanDist(x, z) - 8, Math.hypot(x - LAGOON.x, (z - LAGOON.z) * 1.1) - LAGOON.r);
  if (mouth && z < cliffB(x) + 8) return { y: d < 0 ? -14 : -10, k: "deep" };
  if (d < 0) return { y: -12, k: "deep" };
  if (d < 8) return { y: ev(-12 + d * 1.5), k: "slope" };
  const bz = beachZ(x);
  if (z > bz) {
    if (z > 149) return { y: ev(2 - (z - 149) * 0.9), k: "beach" };
    return { y: z > bz + 9 && patch(x * 2, z * 2) > -0.25 ? 4 : 2, k: "beach" };
  }
  if (Math.hypot((x - SHIP.x) / 37, (z - SHIP.z) / 15) < 1) return { y: -2, k: "scour" };
  if (z > bz - 7) return { y: 0, k: "wet" };
  return { y: patch(x * 1.7, z * 1.9) < -0.45 ? -2 : 0, k: "flat" };
}

export function groundY(x, z) {
  const s = surface(x, z);
  return s ? s.y : -20;
}
