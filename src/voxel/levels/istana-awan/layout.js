export const CLOUDS = {
  low: { x: 30, z: 130, top: -14, blobs: [[30, 130, 20, 19], [20, 144, 14, 10], [42, 120, 13, 11], [26, 114, 11, 8]] },
  main: { x: 118, z: 124, top: 0, blobs: [[118, 124, 44, 25], [90, 130, 20, 19], [152, 118, 22, 21], [112, 144, 34, 11], [96, 104, 18, 10], [146, 140, 22, 13], [136, 102, 16, 9]] },
  castle: { x: 178, z: 38, top: 2, blobs: [[178, 38, 56, 28], [130, 50, 16, 18], [216, 52, 20, 16], [176, 14, 46, 10], [140, 26, 16, 14]] },
  far: { x: 44, z: 40, top: -6, blobs: [[44, 40, 28, 20], [26, 50, 14, 11], [62, 28, 14, 11], [40, 22, 12, 8]] },
};

export const DRIFT = { rx: 15, rz: 11, top: -1, track: [[206, 82], [167, 82], [128, 82]] };
export const PEBBLE_TRACK = [[30, 128], [90, 127]];
export const CLAPPER_TRACK = [[46, 38], [97, 40], [140, 47]];
export const RAIN_TRACK = [[216, 50], [178, 46]];

export const P = {
  LUMI: [118, 124], PEBBLE: [30, 128], WELL: [100, 136], GATE: [156, 58], PLATE: [169, 65],
  POT: [178, 46], TOWER: [160, 24], KEEP: [204, 26], TOCK_TURRET: [132, 28], ROPE: [151, 40],
  BISCUIT: [158, 108], CLAPPER: [46, 38], BELL: [160, 24, 57],
  SHEEP: [[146, 128], [92, 112], [62, 44]],
  LANTERNS: [[72, 108], [166, 128], [138, 152], [124, 60], [228, 60], [20, 34]],
  KITES: [[70, 150], [164, 148], [226, 64]],
};

export const WALL = { z: 58, x0: 120, x1: 236, gate0: 150, gate1: 162 };

export const H = { tower: 50, belfry: 13, keep: 30 };

function inBlob(b, x, z, pad = 0) {
  const dx = (x - b[0]) / (b[2] + pad), dz = (z - b[1]) / (b[3] + pad);
  return dx * dx + dz * dz <= 1;
}

export function onCloud(c, x, z, pad = 0) {
  return c.blobs.some((b) => inBlob(b, x, z, pad));
}

export function topAt(x, z, drift) {
  for (const k of ["castle", "main", "far", "low"]) if (onCloud(CLOUDS[k], x, z, 2)) return CLOUDS[k].top;
  if (drift && ((x - drift.x) / (DRIFT.rx + 2)) ** 2 + ((z - drift.z) / (DRIFT.rz + 2)) ** 2 <= 1) return DRIFT.top + drift.y;
  return null;
}
