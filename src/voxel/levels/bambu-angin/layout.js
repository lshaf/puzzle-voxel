export const V = 2, W = 120, D = 80;
export const H1 = 4, H2 = 8, LEDGE_H = 8;
export const CAM = [120, 218, 360];
export const LOOK = [120, 12, 76];
export const SUN_DIR = [-160, 250, 210];

export const wall1 = (x) => 106 + Math.round(Math.sin(x * 0.045) * 1.5);
export const wall2 = (x) => 60 + Math.round(Math.sin(x * 0.05 + 1) * 1.5);

export const STAIR = { x0: 108, x1: 132, z1: 112 };
export const POND = { x: 112, z: 136, rx: 40, rz: 18 };
export const ISLAND = { x: 140, z: 137, r: 6 };
export const LEDGE = { x0: 28, x1: 108, z0: 70, z1: 84 };
export const FLUTE_Z = 77;
export const FLUTES = [
  { x: 36, h: 34, color: "merah" },
  { x: 52, h: 30, color: "jingga" },
  { x: 68, h: 27, color: "kuning" },
  { x: 84, h: 24, color: "hijau" },
  { x: 100, h: 21, color: "biru" },
];
export const MELODY = [0, 2, 4, 3, 2];
export const GATE = { x: 120, z: 34, cy: 26, R: 21, r: 16, beam: 37, bells: [112, 120, 128] };
export const SLOTS = [[124, 137], [108, 137], [92, 137]];
export const PAD_START = [[100, 124], [130, 150]];

export const P = {
  LUMI: [56, 148],
  PEBBLE_ISLE: [140, 137],
  BANK: [70, 137],
  CAT_STONE: [200, 140],
  CAT_LOW: [166, 116],
  BUD: [84, 146],
  BELL_GLINT: [134, 123],
  SPOUT: [124, 72],
  PERCH: [142, 82],
  THICKET: [204, 76],
  BIRD_HOME: [202, 86, 22],
  LANTERNS: [[176, 94], [226, 86]],
  LANTERN_C: [40, 112],
  CHIMES: [18, 128],
  TOCK: [34, 44],
  PEDAL: [152, 46],
  PEG: [137, 34],
  S0: [120, 115], S1: [120, 98],
  H1: [158, 68], H2: [158, 53],
  LOW_PEBBLE: [44, 124], MID_PEBBLE: [96, 92], TOP_PEBBLE: [124, 50],
  MID_CAT: [118, 90], TOP_CAT: [146, 52],
};

export const inPond = (x, z) => ((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2 < 1 + Math.sin(x * 0.4 + z * 0.3) * 0.04;
export const onIsland = (x, z) => Math.hypot(x - ISLAND.x, z - ISLAND.z) < ISLAND.r;
export const inStair = (x, z) => x >= STAIR.x0 && x < STAIR.x1 && z >= wall1(x) && z < STAIR.z1;
export const onLedge = (x, z) => x >= LEDGE.x0 && x < LEDGE.x1 && z >= LEDGE.z0 && z < LEDGE.z1;

export function zone(x, z) {
  if (z < wall2(x)) return 2;
  if (z < wall1(x)) return 1;
  return 0;
}

export function groundAt(x, z) {
  const zn = zone(x, z);
  if (zn === 2) return H2;
  if (zn === 1) return onLedge(x, z) ? LEDGE_H : H1;
  if (inStair(x, z)) return z < wall1(x) + 4 ? 2 : 0;
  if (onIsland(x, z)) return 2;
  if (inPond(x, z)) return -1;
  return 0;
}
