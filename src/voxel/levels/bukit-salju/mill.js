import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { icicle } from "./ground.js";

export const HUB = [0, 45, 10];
const oct = (x, z, rad) => Math.max(Math.abs(x), Math.abs(z)) <= rad && Math.abs(x) + Math.abs(z) <= rad * 1.42;

function frontZ(m, x, y) {
  for (let z = 16; z > 0; z--) if (m.has(x, y, z)) return z;
  return 0;
}

function frontX(m, z, y) {
  for (let x = 16; x > 0; x--) if (m.has(x, y, z)) return x;
  return 0;
}

export function buildMill(r) {
  const m = new VoxelModel(1), ice = new VoxelModel(1);
  for (let y = 0; y < 8; y++)
    for (let x = -14; x <= 14; x++)
      for (let z = -14; z <= 14; z++) {
        const cx = x + 0.5, cz = z + 0.5, rad = y > 5 ? 12.6 : 13.2;
        if (!oct(cx, cz, rad) || oct(cx, cz, rad - 2.5)) continue;
        const course = (y + (Math.floor((Math.atan2(cz, cx) + Math.PI) * 4) & 1)) % 2;
        m.set(x, y, z, y === 7 ? C.stone[0] : course ? pick(C.stone, r()) : C.stone[1]);
      }
  for (let x = -14; x <= 14; x++)
    for (let z = -14; z <= 14; z++) {
      const cx = x + 0.5, cz = z + 0.5;
      if (oct(cx, cz, 12.6) && !oct(cx, cz, 11) && r() < 0.85) m.set(x, 8, z, pick(C.snow, r()));
    }
  for (let y = 8; y < 40; y++) {
    const rad = 11 - (y - 8) * 0.125;
    for (let x = -12; x <= 12; x++)
      for (let z = -12; z <= 12; z++) {
        const cx = x + 0.5, cz = z + 0.5;
        if (!oct(cx, cz, rad) || oct(cx, cz, rad - 2.2)) continue;
        const plank = Math.floor((Math.atan2(cz, cx) / (Math.PI * 2) + 0.5) * 44);
        let c = C.mill[plank % 3];
        if (y === 8 || y === 9 || y === 38 || y === 39 || y === 24) c = C.trim;
        else if (r() < 0.025) c = C.frost;
        else if ((y + plank * 7) % 13 === 0) c = C.redDark;
        m.set(x, y, z, c);
      }
  }
  for (let x = -3; x <= 2; x++)
    for (let y = 0; y <= 11; y++) {
      if (y >= 10 && (x === -3 || x === 2)) continue;
      for (let z = 8; z <= 14; z++) m.set(x, y, z, null);
      m.set(x, y, 9, y === 11 ? C.woodDark : (x + 3) % 2 ? C.wood : C.woodDark);
    }
  m.set(1, 5, 10, 0xe8b04a);
  for (let x = -4; x <= 3; x++) m.set(x, 0, 14, C.snow[1]);
  for (const [x0, y0] of [[-1, 21], [-1, 30]])
    for (let x = x0 - 1; x <= x0 + 2; x++)
      for (let y = y0 - 1; y <= y0 + 4; y++) {
        const z = frontZ(m, x, y), edge = x === x0 - 1 || x === x0 + 2 || y === y0 - 1 || y === y0 + 4;
        if (z) m.set(x, y, z, edge ? C.trim : C.glass);
        if (y === y0 - 1 && z) m.set(x, y + 0, z + 1, C.snow[2]);
      }
  for (let z = -2; z <= 1; z++)
    for (let y = 26; y <= 31; y++) {
      const x = frontX(m, z, y), edge = z === -2 || z === 1 || y === 26 || y === 31;
      if (x) m.set(x, y, z, edge ? C.trim : C.glass);
    }

  for (let y = 40; y <= 53; y++) {
    const u = (y - 40) / 13.5, rad = 9.6 * Math.sqrt(Math.max(0, 1 - u * u)) + 0.4;
    for (let x = -11; x <= 11; x++)
      for (let z = -11; z <= 11; z++) {
        const d = Math.hypot(x + 0.5, z + 0.5);
        if (d > rad) continue;
        const above = 9.6 * Math.sqrt(Math.max(0, 1 - ((y + 1 - 40) / 13.5) ** 2)) + 0.4, open = d > above - 1.2 || y === 53;
        const snowy = open && y > 41 && (patch(x * 2.5, z * 2.5 + y) > -0.35 || y > 48);
        m.set(x, y, z, snowy ? pick(C.snow, r()) : y === 40 ? C.woodDark : (y & 1) ? C.roof[0] : C.roof[1]);
      }
  }
  m.set(0, 54, 0, C.metal[1]);
  m.set(0, 55, 0, 0xf2d27c);
  for (let a = 0; a < 40; a++) {
    const ang = (a / 40) * Math.PI * 2, x = Math.round(Math.cos(ang) * 9.6 - 0.5), z = Math.round(Math.sin(ang) * 9.6 - 0.5);
    if (r() < 0.45) icicle(ice, x, 39, z, 2 + Math.floor(r() * 5), 0.3);
  }
  for (let a = 0; a < 30; a++) {
    const ang = (a / 30) * Math.PI * 2, x = Math.round(Math.cos(ang) * 12.8 - 0.5), z = Math.round(Math.sin(ang) * 12.8 - 0.5);
    if (r() < 0.35) icicle(ice, x, 7, z, 2 + Math.floor(r() * 3), 0.3);
  }

  const hub = new VoxelModel(1);
  hub.box(-1, -1, -6, 2, 2, 10, C.woodDark);
  for (let x = -2; x <= 1; x++) for (let y = -2; y <= 1; y++) hub.set(x, y, 4, (x + y) & 1 ? C.wood : C.woodDark);
  hub.box(-1, -1, 5, 2, 2, 1, C.metal[1]);

  const brake = new VoxelModel(1);
  brake.box(-2, 0, 0, 4, 2, 3, (i, j) => (j === 1 ? C.red : C.redDark));
  brake.set(1, 2, 1, C.metal[0]);

  const hubIce = new VoxelModel(1);
  for (let x = -5; x <= 4; x++)
    for (let y = -5; y <= 4; y++)
      for (let z = -2; z <= 6; z++) {
        const d = Math.hypot((x + 0.5) / 5.4, (y + 0.5) / 5.4, (z - 1.5) / 4.8);
        if (d > 1) continue;
        hubIce.set(x, y, z, y === 4 || d > 0.88 ? (r() < 0.5 ? C.frost : C.ice[3]) : pick(C.ice, r()));
      }
  icicle(hubIce, -2, -6, 3, 5, 0.4);
  icicle(hubIce, 2, -6, 2, 3, 0.4);

  const arm = new VoxelModel(1), frost = new VoxelModel(1);
  for (let y = 2; y <= 32; y++) for (let x = 0; x < 2; x++) for (let z = 0; z < 2; z++) arm.set(x - 1, y, z, (y & 3) === 0 ? C.woodDark : C.wood);
  for (let y = 9; y <= 31; y++) {
    arm.set(-2, y, 0, C.woodLight);
    for (let x = 1; x <= 8; x++) {
      const bar = y % 4 === 1 || x === 8 || y === 31;
      arm.set(x, y, 0, bar ? C.woodDark : pick(C.cloth, r()));
      if (!bar && (r() < 0.32 || y > 28)) frost.set(x, y, 1, r() < 0.5 ? C.frost : C.ice[3]);
    }
    if (r() < 0.4) frost.set(0, y, 2, C.frost);
  }

  const sailIce = new VoxelModel(1);
  for (let k = 0; k < 4; k++) {
    const th = Math.PI / 4 + (k * Math.PI) / 2, ax = -Math.sin(th), ay = Math.cos(th), bx = Math.cos(th), by = Math.sin(th);
    for (let d = 6; d <= 30; d += 3)
      for (const w of [0, 8]) {
        if (r() < 0.35) continue;
        const px = Math.round(ax * d + bx * w), py = Math.round(ay * d + by * w);
        icicle(sailIce, px, py - 1, w ? 0 : 1, 2 + Math.floor(r() * 5), 0.3);
      }
  }

  return { m, ice, hub, brake, hubIce, arm, frost, sailIce };
}
