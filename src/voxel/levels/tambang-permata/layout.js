export const V = 2, W = 180, D = 120, MAPW = W * V, MAPD = D * V;
export const LOOK = [180, 8, 116];
export const CAM = [180, 228, 424];
export const PAN = { x0: 150, x1: 210, z0: 92, z1: 124 };
export const SUN = [-130, 320, 170];

export const P = {
  LUMI: [168, 212], PEBBLE: [156, 180], BED: [54, 162], CAT_REST: [78, 172], CATNIP: [38, 152],
  TOCK: [338, 214], DEPOT: [54, 201], SWA: [111, 201], SWB: [132, 90],
  LEVER_A: [104, 216], LEVER_B: [146, 100], PEDAL_B: [151, 100],
  BUMP_A: [258, 201], BUMP_B: [132, 34], STATION: [44, 69],
  PILLAR: [24, 38], LEDGE: [28, 42], CATCH: [40, 50], ISLE_CAT: [56, 58],
  DOOR: [192, 12], LENS: [192.5, 31.5, 15.4], PRISM: [192, 4], PRISM_IN: [192, 24],
  STANDS: [[176, 42], [192, 42], [208, 42]],
  OUT: [227, 73, 261, 99], MOUTH: [221, 86], BATS: [223, 86], ROOST: [268, 12],
  MINI0: [237, 86], MINI1: [270, 86], MINI_CATCH: [272, 93],
  SHAFT: [298, 140], PLATFORM: [298, 156], CAT_SHAFT: [282, 164], WINCH: [326, 160],
  BELL: [22, 186], MAP: [82, 224], PYRITE: [332, 86], MOLE: [222, 176], CHART: [226, 24],
};

export const SHAFT_R = 13;
export const CHASM = [[0, 90, 111, 118], [81, 10, 111, 118]];
export const ISLE = [0, 8, 81, 90];
export const NICHE = [178, 0, 206, 11];

export function inChasm(x, z) {
  for (const [x0, z0, x1, z1] of CHASM) if (x >= x0 && x < x1 && z >= z0 && z < z1) return true;
  return false;
}

export function inShaft(x, z, pad = 0) {
  return Math.hypot(x - P.SHAFT[0], z - P.SHAFT[1]) < SHAFT_R + pad;
}

const [OX0, OZ0, OX1, OZ1] = P.OUT;
export const inTunnel = (x, z) => x > OX0 - 12 && x < OX0 + 6 && z > 81 && z < 91;
export const inChamber = (x, z) => x > OX0 + 3 && x < OX1 - 3 && z > OZ0 + 3 && z < OZ1 - 2;
export const inPassage = (x, z) => inTunnel(x, z) || inChamber(x, z);

function line(out, ax, az, bx, bz) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L));
  for (let i = out.length ? 1 : 0; i <= n; i++) out.push([ax + (bx - ax) * (i / n), az + (bz - az) * (i / n)]);
  return out;
}

function arc(out, cx, cz, r, a0, a1) {
  const n = Math.max(4, Math.round(Math.abs(a1 - a0) * r));
  for (let i = 1; i <= n; i++) {
    const a = a0 + (a1 - a0) * (i / n);
    out.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]);
  }
  return out;
}

const R = 21;
export const TRACK = {
  stem: line([], P.DEPOT[0] - 8, P.DEPOT[1], P.SWA[0], P.SWA[1]),
  eastA: line([[P.SWA[0], P.SWA[1]]], P.SWA[0], P.SWA[1], P.BUMP_A[0], P.BUMP_A[1]),
  turnA: line(arc([[P.SWA[0], P.SWA[1]]], P.SWA[0], P.SWA[1] - R, R, Math.PI / 2, 0), P.SWB[0], P.SWA[1] - R, P.SWB[0], P.SWB[1]),
  northB: line([[P.SWB[0], P.SWB[1]]], P.SWB[0], P.SWB[1], P.BUMP_B[0], P.BUMP_B[1]),
  turnB: line(arc([[P.SWB[0], P.SWB[1]]], P.SWB[0] - R, P.SWB[1], R, 0, -Math.PI / 2), P.SWB[0] - R, P.SWB[1] - R, P.STATION[0], P.STATION[1]),
};
export const BRIDGE = { x0: 77, x1: 115, z: P.STATION[1] };
export const MINI_RAIL = line([], OX0 + 4, P.MINI0[1], P.MINI1[0] + 3, P.MINI0[1]);

export function route(a, b) {
  const pts = TRACK.stem.slice(8);
  const add = (seg) => {
    for (let i = 1; i < seg.length; i++) pts.push(seg[i]);
  };
  let end = "bumpA";
  if (!a) add(TRACK.eastA);
  else {
    add(TRACK.turnA);
    if (!b) {
      add(TRACK.northB);
      end = "bumpB";
    } else {
      add(TRACK.turnB);
      end = "island";
    }
  }
  const len = [0];
  for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, len, total: len[len.length - 1], end };
}

export function sample(rt, d, out) {
  const { pts, len } = rt;
  const dd = Math.max(0, Math.min(rt.total, d));
  let i = 1;
  while (i < len.length - 1 && len[i] < dd) i++;
  const k = (dd - len[i - 1]) / Math.max(1e-6, len[i] - len[i - 1]);
  const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.max(1e-6, Math.hypot(bx - ax, bz - az));
  out.x = ax + (bx - ax) * k;
  out.z = az + (bz - az) * k;
  out.yaw = Math.atan2(-(bz - az), bx - ax);
  out.dx = (bx - ax) / L;
  out.dz = (bz - az) / L;
  return out;
}
