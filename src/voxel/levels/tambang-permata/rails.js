import { pick } from "../../kit.js";
import { C } from "./palette.js";
import { TRACK, P, BRIDGE, MINI_RAIL } from "./layout.js";
import { Boxes, mesh, lit } from "./geo.js";

const G = 2.7;

function lay(rails, ties, pts, r, bridge = null) {
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], L = Math.hypot(bx - ax, bz - az);
    if (L < 0.01) continue;
    const yaw = Math.atan2(-(bz - az), bx - ax), nx = -(bz - az) / L, nz = (bx - ax) / L, mx = (ax + bx) / 2, mz = (az + bz) / 2;
    for (const s of [-1, 1]) {
      rails.add(mx + nx * G * s, 1.1, mz + nz * G * s, L + 0.08, 0.7, 0.55, yaw, pick(C.rail, r()));
      rails.add(mx + nx * G * s, 0.55, mz + nz * G * s, L + 0.08, 0.4, 1.1, yaw, C.ironDark[0]);
    }
    acc += L;
    if (acc >= 2.6) {
      acc = 0;
      const onBridge = bridge && bridge(mx, mz);
      ties.add(mx, onBridge ? -0.2 : 0.25, mz, 1.7, onBridge ? 0.8 : 0.5, 7.6, yaw, pick(onBridge ? C.plank : C.wood, r()), 0.9 + r() * 0.15);
    }
  }
}

function stop(wood, x, z, yaw, sand, r) {
  const c = Math.cos(yaw), s = Math.sin(yaw), nx = Math.sin(yaw), nz = Math.cos(yaw);
  for (const side of [-3.4, 3.4]) wood.add(x + nx * side, 2.6, z + nz * side, 1.6, 5.2, 1.6, yaw, pick(C.woodDark, r()));
  wood.add(x, 4.6, z, 1.4, 1.6, 9.2, yaw, 0xd84a3a);
  wood.add(x + c * 0.1, 4.6, z - s * 0.1, 1.5, 1.7, 2.4, yaw, 0xf2ece0);
  wood.add(x - c * 1.6, 1.6, z + s * 1.6, 3.2, 1.2, 1.2, yaw, pick(C.wood, r()));
  if (sand) for (let i = 0; i < 7; i++) {
    const f = 2 + i * 0.7, w = 8 - i * 0.9, h = 3.4 - i * 0.4;
    wood.add(x + c * f, h / 2, z - s * f, 1.3, h, w, yaw, pick([0xe0c088, 0xd4b47a, 0xe8cc96], r()));
  }
}

export function buildRails(r) {
  const rails = new Boxes(), wood = new Boxes(), ties = rails;
  const { x0, x1, z: bz } = BRIDGE, mid = (x0 + x1) / 2, span = x1 - x0;
  const bridge = (x, z) => x > x0 && x < x1 && Math.abs(z - bz) < 6;
  for (const seg of Object.values(TRACK)) lay(rails, ties, seg, r, bridge);
  stop(wood, P.DEPOT[0] - 10, P.DEPOT[1], Math.PI, false, r);
  stop(wood, P.BUMP_A[0] + 2, P.BUMP_A[1], 0, true, r);
  stop(wood, P.BUMP_B[0], P.BUMP_B[1] - 2, Math.PI / 2, true, r);
  stop(wood, P.STATION[0] - 2, P.STATION[1], Math.PI, false, r);
  for (let x = x0 + 3; x <= x1 - 3; x += 6.4) {
    for (const s of [-4, 4]) wood.add(x, -21, bz + s, 1.6, 42, 1.6, 0, pick(C.woodDark, r()));
    for (let y = -38; y < -2; y += 9) wood.add(x, y, bz, 1, 1, 9, 0, pick(C.wood, r()));
  }
  for (let y = -34; y < -4; y += 9) for (const s of [-4.6, 4.6]) wood.add(mid, y + 4.5, bz + s, span - 4, 0.9, 0.8, 0, pick(C.wood, r()));
  for (const s of [-4.4, 4.4]) wood.add(mid, -0.9, bz + s, span + 2, 1.4, 1.4, 0, pick(C.woodDark, r()));
  wood.add(mid, -1.6, bz, span + 2, 0.8, 9, 0, C.woodDark[2]);
  for (const s of [-5.4, 5.4]) {
    for (let x = x0 + 1; x <= x1 - 1; x += 4.5) wood.add(x, 3, bz + s, 0.9, 6, 0.9, 0, pick(C.wood, r()));
    wood.add(mid, 6, bz + s, span, 0.9, 0.9, 0, pick(C.plank, r()));
  }
  const tiny = MINI_RAIL;
  for (let i = 1; i < tiny.length; i++) {
    const [ax, az] = tiny[i - 1], [bx2] = tiny[i];
    for (const s of [-1.1, 1.1]) rails.add((ax + bx2) / 2, 0.35, az + s, 1.05, 0.4, 0.35, 0, pick(C.rail, r()));
    if (i % 2 === 0) rails.add(ax, 0.12, az, 0.7, 0.25, 3.2, 0, pick(C.wood, r()));
  }
  rails.add(tiny[tiny.length - 1][0] + 0.6, 1, tiny[0][1], 0.8, 2, 3.4, 0, 0xd84a3a);
  return { rails: mesh(rails.geometry(), lit, false), wood: mesh(wood.geometry(), lit, true) };
}
