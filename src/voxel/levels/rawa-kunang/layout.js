import { patch } from "../../kit.js";

export const V = 2, W = 120, D = 80;
export const WATER_Y = -2.4;
export const EYE = [120, 236, 384];
export const LOOK = [120, 12, 76];
export const SUN_POS = [-150, 210, -170];

export const P = {
  START: [86, 130],
  TOCK: [102, 142],
  REEDS: [26, 132],
  DOCK: [64, 81, 90, 112],
  L1: [68.5, 93.5],
  L1POST: [76, 93],
  L2: [25.5, 72.5],
  L2POST: [16, 72],
  LOTUS_A: [128, 82],
  LOTUS_B: [94, 62],
  SHROOM: [124, 124],
  CAT: [140, 140],
  CATTAIL: [155, 127],
  BOG_W: [161, 140],
  BOG_E: [218, 140],
  BOG: [189, 128, 22, 34],
  BOAT0: [216, 72],
  BOAT_FREE: [212, 80],
  POST: [225, 97],
  CAT_POST: [221, 106],
  DOCK_I: [174, 46],
  LAND_I: [158, 42],
  WILLOW: [136, 22],
  GREAT: [117, 37],
  PULLEY: [117, 52, 37],
  LEDGE: [153, 20],
  CAT_LEDGE: [152, 24],
  ROPE_END: [150, 36],
  PULL_A: [148, 40],
  PULL_B: [160, 46],
  KODOK: [16, 26],
  FROGS: [[46, 46], [64, 24], [88, 42], [94, 14]],
  TURTLE: [178, 30],
};

export const TREES = [
  [12, 52, 34, 1],
  [226, 14, 30, 2],
  [10, 150, 24, 3],
];

export const PADS = [
  [58, 70, 6], [76, 54, 5], [108, 98, 6], [146, 96, 5], [160, 70, 7], [178, 92, 4], [142, 62, 4], [52, 92, 5], [40, 60, 4],
  [100, 80, 4], [118, 64, 5], [170, 30, 5], [186, 54, 4], [196, 34, 5], [56, 34, 4], [76, 8, 5], [104, 30, 4], [40, 24, 4],
  [86, 100, 4], [158, 104, 3], [196, 80, 4], [128, 104, 4], [70, 40, 3], [30, 46, 3],
];

export const ROCKS = [[34, 104, 4], [150, 112, 3], [230, 120, 4], [198, 8, 4], [8, 92, 3], [168, 152, 3], [234, 150, 3], [110, 154, 3], [44, 156, 3]];

const shoreF = (x) => 106 + 4 * Math.sin(x * 0.07) + 2.5 * Math.sin(x * 0.19 + 1.3);
const leftF = (z) => 32 + 3.5 * Math.sin(z * 0.09 + 0.5) + 2 * Math.sin(z * 0.23);

export function inBog(x, z) {
  const [bx, bz, rx, rz] = P.BOG;
  const u = (x - bx) / rx, v = (z - bz) / rz;
  return u * u + v * v + patch(x * 2.1, z * 1.7) * 0.12 < 1 && z > 95;
}

export function isIslet(x, z) {
  const u = (x - 136) / 31, v = (z - 31) / 20;
  return u * u + v * v + patch(x * 2.7, z * 2.3) * 0.1 < 1;
}

export function kind(x, z) {
  if (inBog(x, z)) return 2;
  if (x > 207 + 3 * Math.sin(z * 0.2) && z > 90 + 3 * Math.sin(x * 0.15)) return 1;
  if (z > shoreF(x)) return 1;
  if (x < leftF(z)) return 1;
  if (isIslet(x, z)) return 3;
  if (x > 188 + 4 * Math.sin(z * 0.2) && z < 24 + 4 * Math.sin(x * 0.1)) return 1;
  return 0;
}

export const isWater = (x, z) => x > 2 && x < 238 && z > 2 && z < 158 && kind(x, z) === 0;
