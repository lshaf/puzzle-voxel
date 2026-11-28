export const V = 2;
export const LOOK = [190, 16, 150];
export const EYE = [190, 212, 428];
export const PAN = { x0: 110, x1: 270, z0: 100, z1: 150 };
export const CONE = { x: 190, z: 30, R: 66, H: 94, Rc: 13, floor: 58 };
export const FALLS = [{ a: 2.25, fx: 149, fz: 82 }, { a: 0.89, fx: 231, fz: 82 }];
export const MID = 190;

export const riverZ = (x) => 128 + 7 * Math.sin(x * 0.02 + 0.5);
export const riverW = (x) => 22 + 3 * Math.sin(x * 0.045 + 1);

export function inRiver(x, z) {
  return Math.abs(z - riverZ(x)) < riverW(x);
}

export function inChannel(x, z) {
  for (const f of FALLS) if (Math.abs(x - f.fx) < 6 && z > f.fz - 18 && z < riverZ(x)) return true;
  return false;
}

export const coneR = (x, z) => Math.hypot(x - CONE.x, z - CONE.z);

export function coneH(r) {
  if (r >= CONE.R) return 0;
  const k = 1 - r / CONE.R, h = CONE.H * Math.pow(k, 1.25);
  if (r < CONE.Rc) return Math.max(CONE.floor, coneH(CONE.Rc) - (CONE.Rc - r) * 1.6);
  return h;
}

export const P = {
  START: [190, 228],
  TOCK: [156, 214],
  CAT: [236, 206],
  PEB: [196, 192],
  GRILL: [274, 186],
  POOL: [62, 202],
  FORD: [90, 133],
  CAIRN: [106, 170],
  LEVER: [62, 76],
  PEG: [74, 71],
  GEYSER: [114, 88],
  CAP_REST: [98, 64],
  ASH: [322, 172],
  VENT: [356, 198],
  SHINY: [296, 230],
  LILY: [322, 132],
  POST: [292, 92],
  FLOWER: [338, 72],
  WARM: [262, 88],
  BRIDGE: [276, 126],
  FACE: [190, 104],
};

export const BRIDGE_Z = 98, BRIDGE_LEN = 56;

export const ROUTES = {
  stones: [[90, 158, 0], [90, 146, 6], [90, 139.5, 6], [90, 133, 6], [90, 126.5, 6], [90, 120, 6], [90, 109, 6]],
  lilies: [[322, 160, 0], [322, 151, 5], [322, 143.5, 5], [322, 136, 5], [322, 128.5, 5], [322, 121, 5], [322, 113.5, 5], [322, 104, 5]],
  bridge: [[276, 166, 0], [276, 92, 0]],
};

export const STONE_Z = [146, 139.5, 133, 126.5, 120];
export const LILY_Z = [151, 143.5, 136, 128.5, 121, 113.5];

export const ANCHOR = {
  F: { c: [236, 206], p: [196, 192] },
  L: { c: [46, 88], p: [84, 92] },
  R: { c: [312, 84], p: [334, 92] },
};

export const MOUNDS = [[24, 226, 16, 1], [356, 226, 15, 1], [26, 72, 16, 2], [352, 64, 15, 2], [200, 258, 10, 1], [132, 190, 9, 1]];
export const PATHS = [
  [[190, 228], [160, 222], [118, 212], [84, 204]],
  [[190, 228], [226, 220], [262, 202], [312, 184]],
  [[190, 224], [174, 196], [134, 178], [108, 170]],
  [[312, 184], [334, 190], [350, 196]],
];

export const PALMS = [[22, 238, 32, 0.2], [362, 240, 30, -0.4], [12, 166, 28, 0.9], [370, 160, 26, -1.1], [30, 46, 28, 0.5], [356, 44, 30, -0.6], [168, 250, 20, 0.1], [230, 246, 22, -0.3], [12, 88, 24, 0.7]];
export const ROCKS = [[44, 162, 6], [238, 164, 5], [146, 168, 4], [372, 212, 5], [8, 206, 4], [200, 164, 4], [116, 228, 4], [250, 240, 4], [36, 104, 5], [338, 44, 6], [368, 106, 5], [26, 66, 5], [130, 96, 4], [250, 66, 4]];
export const BUSHES = [[38, 226, 6], [110, 196, 5], [212, 240, 5], [314, 210, 5], [340, 226, 5], [262, 168, 4], [32, 178, 5], [138, 236, 4], [14, 132, 5], [44, 58, 5], [366, 82, 5], [160, 186, 4], [356, 166, 4]];
export const SHARDS = [[130, 82, 7], [104, 100, 5], [236, 98, 6], [270, 62, 8], [40, 98, 5], [360, 96, 6], [254, 104, 4], [90, 52, 7], [304, 54, 6], [26, 90, 6], [156, 98, 5]];
export const BAMBOO = [[34, 186, 24], [40, 182, 19], [30, 192, 21], [92, 186, 17], [88, 190, 14]];
export const FIREDECOR = [[44, 100], [180, 100], [200, 99], [372, 120], [16, 150], [236, 158], [156, 158], [366, 152], [126, 104], [300, 104]];
