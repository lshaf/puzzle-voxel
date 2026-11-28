export const V = 2, W = 340, D = 220;
export const LOOK = [170, 12, 100];
export const CAM = [170, 255, 436];
export const PAN = { x0: 120, x1: 220, z0: 80, z1: 130 };
export const SUN = [-120, 340, 220];

export const KEEP = { x0: 140, x1: 200, z0: 12, z1: 46, h: 40 };
export const DOME = { x: 170, y: 40, z: 28, r: 19 };
export const TOWERS = [{ x: 130, z: 30, r: 9, h: 62 }, { x: 210, z: 30, r: 9, h: 62 }];
export const STAR_TOWER = { x: 284, z: 38, r: 8, h: 70, cage: 62 };
export const PLAZA = { x: 170, z: 110, r: 36 };
export const POND = { x: 52, z: 152, r: 22 };
export const ISLET = { x: 306, z: 186, r: 22, gap: 38 };
export const HORN = { cx: 150, cy: 6, R: 144, a0: 148, a1: 200, th: 40, z0: -12, z1: 6 };
export const BELLY = { cy: 50, R: 165 };

export const P = {
  LUMI: [170, 192], PEBBLE: [160, 182], TOCK: [28, 196], CAT_HOME: [116, 184],
  HAMMOCK: [56, 86], TREE_A: [38, 82], TREE_B: [74, 82], FLOWER: [86, 112],
  BOTTLE: [50, 150],
  TAPESTRY: [170, 47], CRATE: [150, 58], LEDGE: [148, 50], BALCONY: [160, 49], RIBBON: [166, 49],
  MACHINE: [252, 100], PILLAR: [314, 92], PLATE: [262, 62], BASKET: [284, 52],
  ROCK: [244, 170], STONE: [266, 176], ISLET_EDGE: [285, 181], BUD: [312, 186],
  CHEST: [18, 112], TELESCOPE: [240, 134], FAKE: [198, 150], MIRROR: [106, 58],
  LAMPS: [[110, 150], [230, 150], [118, 70], [222, 70], [20, 150], [312, 140]],
};

export const STARS = [
  { name: "ungu", at: [-14, -28], col: 0xb88aff, f: 784 },
  { name: "biru", at: [0, -12], col: 0x5ab8ff, f: 659.25 },
  { name: "kuning", at: [22, -8], col: 0xffd84a, f: 1046.5 },
  { name: "hijau", at: [12, 14], col: 0x6ae08a, f: 880 },
  { name: "merah muda", at: [-26, 10], col: 0xff8ac8, f: 587.33 },
  { name: "putih", at: [-14, -4], col: 0xf0f4ff, f: 523.25 },
];
export const ORDER = [0, 1, 2, 3, 4, 5];
export const starAt = (i) => [PLAZA.x + STARS[i].at[0], PLAZA.z + STARS[i].at[1]];

export function onIsland(x, z) {
  if (x < 0 || z < 0 || x > W || z > D) return false;
  if (Math.hypot(x - ISLET.x, z - ISLET.z) < ISLET.r + ISLET.gap) return false;
  const ex = Math.min(x, W - x), ez = Math.min(z, D - z), c = 26;
  if (ex < c && ez < c && Math.hypot(c - ex, c - ez) > c) return false;
  const wob = Math.sin(x * 0.21 + z * 0.13) * 1.6 + Math.sin(x * 0.07 - z * 0.19) * 1.4;
  return ex + wob > 2 && ez + wob > 2;
}

export const onIslet = (x, z) => Math.hypot(x - ISLET.x, z - ISLET.z) < ISLET.r + Math.sin(Math.atan2(z - ISLET.z, x - ISLET.x) * 5) * 1.5;
export const inPond = (x, z, pad = 0) => Math.hypot(x - POND.x, (z - POND.z) * 1.15) < POND.r + pad;
export const inPlaza = (x, z, pad = 0) => Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + pad;

export function bellyY(x, z) {
  const dx = x - W / 2, dz = (z - 110) * 0.95, q = BELLY.R * BELLY.R - dx * dx - dz * dz;
  return q <= 0 ? -10 : Math.min(-10, BELLY.cy - Math.sqrt(q));
}

export function hornT(x, y) {
  const mx = x > W / 2 ? W - x : x, a = Math.atan2(y - HORN.cy, mx - HORN.cx) * 180 / Math.PI, ad = a < 0 ? a + 360 : a;
  if (ad < HORN.a0 || ad > HORN.a1 || y < -4) return -1;
  const u = (ad - HORN.a0) / (HORN.a1 - HORN.a0), th = 1.5 + HORN.th * Math.pow(u, 0.7), d = Math.hypot(mx - HORN.cx, y - HORN.cy) - HORN.R;
  return Math.abs(d + u * 4) < th / 2 ? u : -1;
}

export const inHorn = (x, y) => hornT(x, y) >= 0;
