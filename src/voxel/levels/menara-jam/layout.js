export const V = 2, W = 120, D = 80;
export const EYE = [120, 240, 420];
export const LOOK = [120, 20, 70];
export const SUN = [-210, 200, 110];

export const TOWER = { x0: 92, x1: 148, z0: 2, z1: 26, h: 74 };
export const CLOCK = { x: 120, y: 47, z: 27, r: 15 };
export const CUCKOO = { x: 120, y: 75, z: 27 };
export const TINY = { x0: 152, x1: 174, z0: 10, z1: 34, gap0: 160.5, gap1: 167.5, in: [154.5, 12.5, 171.5, 31] };
export const WALLG = { x0: 18, x1: 92, z0: 4, z1: 13, h: 46 };
export const GEARS = [
  { x: 34, y: 30, r: 12, teeth: 14 },
  { x: 54.3, y: 35.4, r: 9, teeth: 11 },
  { x: 70.3, y: 32.6, r: 7, teeth: 9 },
  { x: 83.5, y: 35, r: 6, teeth: 8 },
];
export const GEAR_Z = 14.5;
export const TREAD = { x: 18, y: 13, z: 36, r: 11.5 };
export const LEVER = { x: 36, z: 46, x0: 27, x1: 52 };
export const VINEPOT = [28, 24];
export const PIT = { x: 80, z: 80, r: 14, d: 12 };
export const HALL = { x0: 182, x1: 236, z: 41, beam: 62 };
export const PEND = { x: 209, y: 60, z: 41, len: 44 };
export const LIFT = { x: 220, z: 76, top: 24, shelfZ: 66 };
export const BELLS = { z: 128, y: 30, xs: [152, 167, 182, 197] };
export const TUNE = [1, 3, 0, 2, 1];

export const P = {
  LUMI: [120, 104], PEBBLE: [64, 100], BISCUIT: [100, 124], CUSHION: [100, 124], YARN: [90, 112, 17],
  TOCK: [148, 72], HOUR: [103, 32], MINUTE: [137, 32], DOOR: [120, 30],
  BOARD: [163, 13], KEY: [168, 24], SUNDIAL: [58, 128], CRATE: [84, 21], LAND: [106, 76],
  FLOWERS: [[106, 30], [134, 30]], TREE: [22, 140], VANE: [120, 120],
  LAMPS: [[60, 60], [180, 100], [24, 104], [220, 146]],
};

export const SYMBOLS = ["Matahari", "Bulan", "Bintang", "Awan"];
export const HAND_GOAL = { hour: 1, minute: 2 };
export const BELL_NAMES = ["merah", "kuning", "hijau", "biru"];

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz), k = 7;
  if (ex < k && ez < k && Math.hypot(k - ex, k - ez) > k + 0.3) return false;
  if (Math.min(ex, ez) === 0 && Math.sin(cx * 1.9 + cz * 2.1) + Math.sin(cx * 0.7 - cz * 1.1) > 1.1) return false;
  return true;
}

export const inPit = (x, z) => Math.hypot(x - PIT.x, z - PIT.z) < PIT.r;
export const inTiny = (x, z) => x > TINY.in[0] && x < TINY.in[2] && z > TINY.in[1] && z < TINY.in[3];
