export const MAP = { x0: 0, x1: 360, z0: 0, z1: 320 };
export const OFFSET = [0, 205, 290];
export const LOOK = [180, 18, 206];
export const EYE = [LOOK[0] + OFFSET[0], LOOK[1] + OFFSET[1], LOOK[2] + OFFSET[2]];
export const PAN = { x0: 96, x1: 264, z0: 72, z1: 206 };
export const SUN = [-230, 240, 210];

export const TRUNK = { x: 180, z: 120, r: 25, flare: 11, h: 118 };
export const DOOR = { x: 180, z: 152, half: 12, h: 30, front: 158 };
export const RAISE = 78;
export const DECK = 4;
export const PLAT_L = { x0: 12, x1: 146, z0: 8, z1: 102 };
export const PLAT_R = { x0: 214, x1: 348, z0: 8, z1: 102 };
export const VOID_L = [0, 0, 146, 102];
export const VOID_R = [214, 0, 360, 102];
export const BEHIND = [146, 0, 214, 104];

export const HOUSE = { x: 56, z: 232, r: 12, door: 4, front: 244 };
export const CASTLE = { x0: 302, x1: 332, z0: 28, z1: 54, door: 4, h: 13 };

export const P = {
  LUMI: [180, 292], PEBBLE: [158, 282], BISCUIT: [126, 226],
  TOCK: [[226, 224], [286, 196], [134, 198]], TOCK_H: 13,
  HEART: [180, 234], HEART_Y: 8,
  FOG: [62, 236], FOG_R: 44,
  LANTERN: [98, 262], RING: [138, 296], CATMINT: [140, 240],
  FOUNTAIN: [242, 274], CORK: [260, 264], LEVER: [272, 282],
  CAVE: [306, 222], MOUTH: [306, 238], BOULDER: [306, 244], BOULDER_TO: [338, 254], CRYSTAL: [306, 224],
  PLATE: [152, 172], BUTTON: [208, 170], SOCKET_Y: 35, SOCKET_L: [163, 159], SOCKET_R: [197, 159],
  WINDMILL: [104, 148], HUB_Y: 27, PULLEY_L: [150, 46, 146], PULLEY_R: [210, 46, 146],
  CLOCK: [258, 150], GEAR_SLOT: [252, 12, 156],
  GEAR_DROP: [224, 168],
  HIVE: [60, 178], VOLCANO: [306, 182],
  NEST: [180, 190], SAP: [180, 146],
  LIGHTHOUSE: [44, 40], BELL: [104, 48], SHIP: [74, 82],
  POT: [248, 46], PINECONE: [282, 84], STAR_CASTLE: [317, 40],
  EYES: [[166, 70], [194, 70]], EYE_Z: 145,
};

export const SEQ = ["grow", "glow", "gust", "bubble", "shrink", "song"];
export const SEQ_NAME = { glow: "Cahaya", gust: "Tiup", grow: "Tumbuh", bubble: "Gelembung", song: "Nyanyi", shrink: "Mengecil" };

export const trunkR = (y) => {
  const k = Math.max(0, 1 - y / 30);
  return TRUNK.r + TRUNK.flare * k * k;
};

const onTrunk = (deg, y, out) => {
  const a = (deg * Math.PI) / 180, r = trunkR(y) + out;
  return [Math.round((TRUNK.x + Math.cos(a) * r) * 10) / 10, Math.round((TRUNK.z + Math.sin(a) * r) * 10) / 10, y];
};
export const FUNGI = [onTrunk(58, 7, 5), onTrunk(46, 14, 5), onTrunk(34, 21, 5)];
export const GEAR = onTrunk(25, 29, 2);

export const inHouse = (x, z) => Math.hypot(x - HOUSE.x, z - HOUSE.z) < HOUSE.r - 2.5;
export const inCastle = (x, z) => x > CASTLE.x0 + 3 && x < CASTLE.x1 - 3 && z > CASTLE.z0 + 3 && z < CASTLE.z1 - 2;
export const onPlatL = (x, z) => x > PLAT_L.x0 && x < PLAT_L.x1 && z > PLAT_L.z0 && z < PLAT_L.z1;
export const onPlatR = (x, z) => x > PLAT_R.x0 && x < PLAT_R.x1 && z > PLAT_R.z0 && z < PLAT_R.z1;
export const inVoid = (x, z) => (x < VOID_L[2] && z < VOID_L[3]) || (x > VOID_R[0] && z < VOID_R[3]);
