export const EYE = [120, 250, 410];
export const LOOK = [120, 16, 72];
export const SUN = [-160, 300, 260];

export const ROOM = { x0: 0, x1: 240, z0: 0, z1: 160, back: 12, side: 8, wallH: 112 };
export const WIN = { x: 120, y: 54, r: 25 };
export const HOUSE = { x0: 22, x1: 66, z0: 60, z1: 96, h: 14, door0: 42, door1: 48, ridge: 34 };
export const RAK = { x0: 26, x1: 70, z0: 10, z1: 22, h: 36 };
export const CLOCK = { x0: 156, x1: 168, z0: 4, z1: 18, h: 58 };
export const TALL = { x0: 174, x1: 232, z0: 4, z1: 18, h: 78, rail: 66 };
export const SLOT = { x0: 168, x1: 174, z0: 4, z1: 18 };
export const LADDER = { from: 186, to: 204, z0: 30, z1: 19, top: 62, w: 10 };
export const TABLE = { x0: 90, x1: 150, z0: 104, z1: 126, h: 12 };
export const CHAIR = { x0: 178, x1: 208, z0: 106, z1: 134, seat: 10 };

export const P = {
  LUMI: [78, 118], PEBBLE: [112, 90], TOCK: [84, 36], BISCUIT: [193, 122],
  BOOK: [120, 34], LECTERN_H: 17, LECTERN: [94, 26, 146, 42],
  SPINES: [[35, 23], [44, 23], [53, 23], [62, 23]],
  DRAWER: [48, 22], DRAWER_Y: 29,
  RIDDLE: [44, 72], HOUSE_IN: [44, 80],
  POT: [158, 54], JUG: [104, 113], GLOBE: [140, 114],
  CHAND: [120, 78], CHAND_Y: 62,
  NICHE: [204, 12], NICHE_Y: 48, LEVER: [194, 13], LEVER_Y: 60,
  SLOT_IN: [171, 10],
  CANDLES: [[50, 124], [182, 74], [16, 120], [226, 92]],
  PILES: [[60, 152], [150, 154], [222, 64], [26, 140]], WORM: [150, 154],
};

export const SPINE_COLORS = ["red", "green", "blue", "yellow"];
export const ORDER = ["blue", "yellow", "red", "green"];

export const inHouse = (x, z) => x > HOUSE.x0 + 4 && x < HOUSE.x1 - 4 && z > HOUSE.z0 + 4 && z < HOUSE.z1 - 3;
export const inSlot = (x, z) => x > SLOT.x0 && x < SLOT.x1 && z < SLOT.z1 + 1;
