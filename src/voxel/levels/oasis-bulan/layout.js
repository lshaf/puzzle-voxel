export const POND = { x: 64, z: 106, rx: 38, rz: 24 };
export const POOL = { x: 202, z: 132, rx: 22, rz: 11 };
export const ISLET = { x: 50, z: 99, r: 7.5 };
export const FOUNT = { x: 124, z: 34, R: 13 };
export const DUNE = { x: 124, z: 35, r: 23, h: 13 };

export const P = {
  START: [124, 136],
  TOCK: [100.5, 141],
  PEBBLE: [132, 120],
  CAT: [148, 124],
  SPRING: [50, 98],
  LILY: [[86, 123], [78, 117], [69, 111], [60, 105]],
  SHORE: [94, 129],
  SAPLING: [164, 88],
  DRIFT: [92, 64],
  CARVING: [96, 44],
  ARCH: [210, 42],
  PLATE: [204, 66],
  STONE_OUT: [210, 57],
  CAMEL: [30, 46],
  CAMEL2: [224, 92],
  STATUE: [58, 22],
  CACTUS: [160, 148],
  SCARAB: [62, 60],
  RUG: [148, 126],
  LAMPS: [[110, 62], [140, 62]],
  CAT_REST: [154, 100],
  PEB_REST: [140, 104],
  HOP: [[160, 92], [172, 86], [184, 82], [200, 76]],
};

export const CHANNEL = [[72, 86], [88, 68], [104, 55], [113, 46]];

export const PALMS = [
  [20, 88, 26, 1], [30, 128, 22, -1], [104, 94, 20, 1], [42, 70, 28, -1], [8, 112, 18, 1],
  [158, 18, 24, -1], [230, 28, 22, 1], [226, 112, 18, -1], [64, 150, 16, 1],
];

export const COLUMNS = [
  [100, 141, 16, 0], [128, 98, 0, 2], [96, 14, 22, 0], [152, 12, 18, 0], [80, 30, 12, 1], [168, 44, 9, 2], [140, 8, 26, 0], [108, 8, 14, 1],
];

export const ridgeX = (z) => 184 + 5 * Math.sin(z * 0.05);
export const RIDGE = { z0: 0, z1: 118, half: 15, h: 14 };

export const inEllipse = (o, x, z, m = 0) => ((x - o.x) / (o.rx + m)) ** 2 + ((z - o.z) / (o.rz + m)) ** 2 < 1;
