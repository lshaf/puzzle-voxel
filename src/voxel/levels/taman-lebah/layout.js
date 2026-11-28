export const VIEW = { pos: [120, 240, 392], look: [120, 14, 76] };
export const SUN = { pos: [-150, 300, 260], at: [120, 0, 80] };

export const P = {
  START: [124, 146],
  TOCK: [76, 140],
  TREE: [120, 20],
  HIVE: [120, 31],
  QUEEN: [120, 50],
  SWARM: [118, 62],
  TAP: [108, 33],
  TAP_H: 28,
  GAP: [86, 46],
  STAND: [66, 58],
  SHED: [30, 32],
  SHELF: [34, 28],
  SHELF_H: 18,
  CRATE: [48, 46],
  HAY0: [52, 66],
  HAY1: [28, 48],
  SKEPS: [22, 92],
  BASKET: [40, 128],
  DANDY: [58, 120],
  DANCE: [116, 100],
  SUNFLOWER: [164, 122],
  MILL: [216, 32],
  HATCH: [216, 43],
  PLATE: [202, 60],
  STONES: [[180, 84], [187, 87], [194, 84]],
  NEAR_BANK: [168, 86],
  FAR_BANK: [206, 80],
  FROG: [196, 128],
};

export const DANCE_R = 27;
export const SPOTS = [0, 1, 2, 3, 4].map((i) => {
  const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
  return [Math.round((P.DANCE[0] + Math.cos(a) * DANCE_R) * 10) / 10, Math.round((P.DANCE[1] + Math.sin(a) * DANCE_R) * 10) / 10];
});
export const SPOT_NAME = ["merah muda", "kuning", "ungu", "oranye", "putih"];
export const SPOT_COL = [0xff8ac0, 0xffd84a, 0xb88aff, 0xff9a4a, 0xfff6ea];
export const DANCE_ORDER = [2, 0, 4, 1];

export const POLLEN = [
  { id: "pink", name: "merah muda", col: 0xff7ab8, home: [190, 64], flower: [150, 138] },
  { id: "yellow", name: "kuning", col: 0xffd23a, home: [182, 104], flower: [226, 126] },
  { id: "blue", name: "biru", col: 0x6ab8ff, home: [204, 98], flower: [170, 46] },
];

export const BROOK = [[184, -6], [178, 40], [187, 84], [196, 120], [206, 166]];
export const BROOK_W = 7;

export const PATHS = [
  [[124, 166], [124, 140], [118, 118], [118, 84], [120, 50], [120, 36]],
  [[118, 70], [96, 62], [72, 60], [50, 56], [36, 48]],
  [[120, 84], [146, 86], [168, 86]],
  [[206, 80], [210, 66], [214, 50]],
];

export const TREES = [
  [16, 20, 26, 9], [224, 150, 18, 6], [10, 150, 20, 7], [160, 8, 22, 7],
];

export const BUSHES = [
  [8, 58, 5], [6, 112, 5], [64, 152, 4], [100, 154, 4], [150, 156, 4], [232, 92, 5], [236, 60, 4], [60, 14, 5], [86, 10, 4], [140, 152, 3],
];
