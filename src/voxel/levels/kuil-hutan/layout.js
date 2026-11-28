export const V = 2, W = 120, D = 80;
export const CH = { x0: 160, x1: 186 };
export const BR = { z: 110, z0: 104, z1: 116, n0: 146, n1: 164, f0: 182, f1: 198 };
export const POOL = { x: 24, z: 54, r: 12 };
export const STREAM = { x0: 10, x1: 22, z0: 60 };
export const CLIFF = { x1: 64, z1: 36, ledge: 24 };
export const TEMPLE = { x0: 84, x1: 156, z1: 34 };
export const SHRINE = { x0: 30, x1: 92, z0: 82, z1: 122, g0: 52, g1: 68 };
export const PIT = { x: 61, z: 100, r: 6.5, d: 8 };
export const SUN = [-150, 300, 250];

export const P = {
  DOOR: [120, 34], GEM: [120, 41, 36],
  SOCKETS: [[108, 44], [120, 44], [132, 44]], ALTAR: [120, 44],
  TOCK: [150, 62], VINE: [156, 112], STONE_E: [212, 96],
  FAN: [72, 40], HUB_Y: 30, LIFT: [48, 43],
  SNEEZE: [140, 128], PARROT: [222, 31, 44], BISCUIT: [146, 138], CAT_REST: [86, 146], CAT_SWAT: [71, 110], CAT_SIT: [41, 47],
  FALL: [18, 37], SEED: [61, 101], STONE_S0: [61, 100], STONE_S1: [61, 113],
};

export const PATHS = {
  E: [[196, 110], [150, 110], [134, 70], [132, 56]],
  S: [[61, 134], [100, 134], [108, 70], [120, 56]],
  W: [[62, 60], [100, 62], [108, 56]],
};

export const FAR_X = CH.x1;
export const onFar = (x) => x > CH.x0 + 4;

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (ex + ez < 5 || Math.hypot(Math.max(0, 5 - ex), Math.max(0, 5 - ez)) > 5.5) return false;
  if (Math.min(ex, ez) === 0 && Math.sin(cx * 1.7 + cz * 2.3) + Math.sin(cx * 0.6 - cz * 0.9) > 0.9) return false;
  return true;
}

export const inChasm = (x) => x >= CH.x0 && x < CH.x1;
export const onBridge = (x, z) => z >= BR.z0 && z < BR.z1 && ((x >= BR.n0 && x < BR.n1) || (x >= BR.f0 && x < BR.f1));
export const inPool = (x, z) => Math.hypot(x - POOL.x, (z - POOL.z) * 1.15) < POOL.r + Math.sin(x * 0.7 + z) * 0.8;
export const inStream = (x, z) => z > STREAM.z0 && x >= STREAM.x0 + Math.sin(z * 0.08) * 2 && x < STREAM.x1 + Math.sin(z * 0.08) * 2;
export const inPit = (x, z) => Math.hypot(x - PIT.x, z - PIT.z) < PIT.r;
export const inShrine = (x, z) => x > SHRINE.x0 + 3 && x < SHRINE.x1 - 3 && z > SHRINE.z0 + 3 && z < SHRINE.z1 - 2;
export const inCliff = (x, z) => x < CLIFF.x1 && z < CLIFF.z1 + Math.sin(x * 0.2) * 2;
