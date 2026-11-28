import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { groundY } from "./ground.js";

export const PINES = [
  [14, 14, 36], [30, 6, 46], [76, 8, 44], [98, 14, 34], [118, 6, 48], [140, 12, 40], [174, 8, 42],
  [220, 10, 40], [232, 26, 30], [10, 40, 32], [12, 88, 26], [16, 146, 20], [230, 64, 30], [228, 102, 24],
  [200, 150, 18],
];

function tree(m, X, Y, Z, h, r) {
  const cells = new Set(), trunkH = Math.max(3, Math.round(h * 0.16)), tiers = h > 34 ? 5 : 4, R = h * 0.29;
  for (let y = -1; y < trunkH + 4; y++)
    for (let x = 0; x < 2; x++) for (let z = 0; z < 2; z++) m.set(X + x, Y + y, Z + z, shadeOf(C.bark, patch(x * 9 + y * 3, z * 7)));
  for (let y = trunkH; y <= h; y++) {
    const u = (y - trunkH) / (h - trunkH), tier = Math.min(tiers - 1, Math.floor(u * tiers)), local = u * tiers - tier;
    const rad = R * (1 - u * 0.78) * (1 - local * 0.7) + 0.8;
    const span = Math.ceil(rad) + 1;
    for (let x = -span; x <= span + 1; x++)
      for (let z = -span; z <= span + 1; z++) {
        const d = Math.hypot(x - 0.5, z - 0.5), wob = patch((X + x) * 3.1, (Z + z) * 2.7 + y * 2) * 0.7;
        if (d <= rad + wob) cells.add(`${x},${y},${z}`);
      }
  }
  for (const k of cells) {
    const [x, y, z] = k.split(",").map(Number);
    const open = !cells.has(`${x},${y + 1},${z}`);
    const outer = Math.hypot(x - 0.5, z - 0.5);
    let c;
    if (open && r() < 0.62) c = r() < 0.3 ? C.snow[3] : pick(C.snow, r());
    else c = shadeOf(C.needle, patch((X + x) * 2, (Z + z) * 2 + y) * 0.8 + (outer > 3 ? 0.3 : -0.3));
    m.set(X + x, Y + y, Z + z, c);
  }
  m.set(X, Y + h + 1, Z, C.snow[3]);
  m.set(X + 1, Y + h + 1, Z, C.snow[2]);
}

export function buildPines(r) {
  const m = new VoxelModel(1);
  for (const [x, z, h] of PINES) tree(m, Math.round(x), Math.round(groundY(x, z)), Math.round(z), h, r);
  return m;
}

export function buildDecor(r, blocked) {
  const m = new VoxelModel(1), sway = new VoxelModel(1);
  let placed = 0;
  for (let i = 0; i < 420 && placed < 120; i++) {
    const x = 6 + r() * 228, z = 6 + r() * 150;
    if (blocked(x, z)) continue;
    const gx = Math.round(x), gz = Math.round(z), gy = Math.round(groundY(x, z)), kind = r();
    if (gy < 0) continue;
    placed++;
    if (kind < 0.34) {
      const rx = 2 + r() * 4, rz = 1.5 + r() * 3, h = 1 + Math.floor(r() * 2);
      for (let dx = -6; dx <= 6; dx++)
        for (let dz = -5; dz <= 5; dz++) {
          const d = (dx / rx) ** 2 + (dz / rz) ** 2;
          if (d > 1) continue;
          const hh = Math.max(1, Math.round(h * (1 - d) + 0.4));
          for (let y = 0; y < hh; y++) m.set(gx + dx, gy + y, gz + dz, y === hh - 1 && r() < 0.15 ? C.snow[3] : pick(C.snow, r()));
        }
    } else if (kind < 0.54) {
      const n = 3 + Math.floor(r() * 4);
      for (let b = 0; b < n; b++) {
        const bx = gx + Math.round((r() - 0.5) * 3), bz = gz + Math.round((r() - 0.5) * 3), h = 2 + Math.floor(r() * 4), lean = (r() - 0.5) * 2;
        for (let y = 0; y < h; y++) sway.set(bx + Math.round(lean * (y / h) ** 2), gy + y, bz, y === h - 1 ? C.frost : pick(C.dry, r()));
      }
      sway.set(gx, gy, gz, C.snow[2]);
    } else if (kind < 0.7) {
      const w = 2 + Math.floor(r() * 3), d = 2 + Math.floor(r() * 2), h = 1 + Math.floor(r() * 3);
      m.box(gx, gy, gz, w, h, d, () => pick(C.stone, r()));
      m.box(gx, gy + h, gz, w, 1, d, () => pick(C.snow, r()));
      if (r() < 0.5) m.set(gx + w - 1, gy + h + 1, gz, C.snow[3]);
    } else if (kind < 0.84) {
      const rad = 2.2 + r() * 1.4;
      for (let dx = -4; dx <= 4; dx++)
        for (let dy = 0; dy <= 5; dy++)
          for (let dz = -4; dz <= 4; dz++) {
            const dd = Math.hypot(dx, (dy - rad * 0.8) * 1.2, dz);
            if (dd > rad) continue;
            const topc = dy > rad * 1.1 && r() < 0.8;
            m.set(gx + dx, gy + dy, gz + dz, topc ? pick(C.snow, r()) : r() < 0.1 && dz > 0 ? C.berry : pick(C.holly, r()));
          }
    } else if (kind < 0.93) {
      const h = 2 + Math.floor(r() * 3);
      for (let y = 0; y < h; y++)
        for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx * dx + dz * dz < 2) m.set(gx + dx, gy + y, gz + dz, pick(C.bark, r()));
      m.set(gx, gy + h - 1, gz, C.logEnd);
      m.box(gx - 1, gy + h, gz - 1, 3, 1, 3, () => pick(C.snow, r()));
      m.set(gx, gy + h + 1, gz, C.snow[3]);
    } else {
      const n = 2 + Math.floor(r() * 3);
      for (let b = 0; b < n; b++) {
        const h = 2 + Math.floor(r() * 4), bx = gx + b - 1, bz = gz + Math.round((r() - 0.5) * 2);
        for (let y = 0; y < h; y++) m.set(bx, gy + y, bz, y === h - 1 ? C.frost : pick(C.ice, r()));
      }
    }
  }
  return { m, sway };
}
