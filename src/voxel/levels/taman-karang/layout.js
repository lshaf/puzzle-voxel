export const V = 2, W = 120, D = 80;
export const CAM = [120, 255, 410];
export const LOOK = [120, 10, 74];
export const SUN = [-60, 320, 160];
export const DOME = { x: 92, z: 98, r: 56, h: 40 };

const arc = (a, r = 24) => [Math.round((92 + Math.cos(a) * r) * 10) / 10, Math.round((66 + Math.sin(a) * r) * 10) / 10];

export const P = {
  LUMI: [100, 128], PEBBLE: [88, 114], BED: [124, 124], CAT_REST: [118, 120],
  TOCK: [52, 126], CROWN: [92, 66], GATE: [148, 104], GATE_IN: [138, 104], DOCK: [168, 107],
  TURTLE_HOME: [208, 134], CLAM: [206, 52], SEESAW: [186, 58], PARK: [196, 72], BUBBLE_CLAM: [198, 60],
  CASTLE: [28, 32], MOUTH: [36, 56], GROTTO: [28, 32], EXIT: [46, 30], PLUG: [41, 30], PEARL_B: [32, 30],
  TANGLE: [64, 24], PORT: [82, 43], PORT_IN: [83, 52],
  TREE: [56, 84], SPONGE0: [72, 106], SPONGE1: [58, 94], STAR: [56, 84],
  PUFFER: [180, 146], CHEST: [16, 142], SMALL_CLAM: [224, 100], WINDOW: [146, 130],
  SHELLS: [arc(Math.PI * 0.86), arc(Math.PI * 0.66), arc(Math.PI * 0.5), arc(Math.PI * 0.34), arc(Math.PI * 0.14)],
  SOCKETS: [[-6.5, 0], [0, -3.5], [6.5, 0]],
};

export const DRIFT = [[64, 24], [74, 30], [81, 37]];
export const CURRENT = [[46, 30], [64, 24], [100, 22], [140, 26], [180, 22], [238, 26]];
export const CASTLE_BOX = [10, 14, 46, 50];
export const TOWER_H = 26;

export function inDome(x, z, pad = 0) {
  return Math.hypot(x - DOME.x, z - DOME.z) < DOME.r + pad;
}

export function domeY(x, z) {
  const d = Math.hypot(x - DOME.x, z - DOME.z) / DOME.r;
  return d >= 1 ? 0 : DOME.h * Math.sqrt(1 - d * d);
}

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (ex + ez < 6 || Math.hypot(Math.max(0, 6 - ex), Math.max(0, 6 - ez)) > 6.5) return false;
  if (Math.min(ex, ez) === 0 && Math.sin(cx * 1.3 + cz * 2.1) + Math.sin(cx * 0.7 - cz * 1.1) > 0.7) return false;
  return true;
}

export const inGrotto = (x, z) => Math.hypot(x - P.GROTTO[0], z - P.GROTTO[1]) < 10.5;
export const inCorridor = (x, z) => x > 30 && x < 42 && z > 36 && z < 54;
export const inCastle = (x, z) => x > CASTLE_BOX[0] && x < CASTLE_BOX[2] && z > CASTLE_BOX[1] && z < CASTLE_BOX[3];
export const inPassage = (x, z) => inGrotto(x, z) || inCorridor(x, z);
