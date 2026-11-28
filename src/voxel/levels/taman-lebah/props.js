import { VoxelModel, pick, patch } from "../../kit.js";
import { C } from "./palette.js";
import { P, SPOTS, SPOT_COL, POLLEN, TREES, BUSHES, DANCE_R } from "./layout.js";
import { groundY, brookX } from "./ground.js";

export function ball(m, cx, cy, cz, rx, ry, rz, color) {
  for (let x = -Math.ceil(rx); x <= Math.ceil(rx); x++)
    for (let y = -Math.ceil(ry); y <= Math.ceil(ry); y++)
      for (let z = -Math.ceil(rz); z <= Math.ceil(rz); z++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (z * z) / (rz * rz);
        if (d > 1) continue;
        m.set(cx + x, cy + y, cz + z, typeof color === "function" ? color(x, y, z, d) : color);
      }
}

export function cyl(m, cx, y0, y1, cz, r, color) {
  for (let y = y0; y < y1; y++) {
    const rr = typeof r === "function" ? r(y - y0) : r, R = Math.ceil(rr);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) if (x * x + z * z <= rr * rr + 0.3) m.set(cx + x, y, cz + z, typeof color === "function" ? color(x, y - y0, z) : color);
  }
}

export function line(m, a, b, r, color) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]));
  for (let i = 0; i <= n; i++) {
    const k = i / Math.max(1, n), x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
    const R = Math.ceil(r);
    for (let dx = -R; dx <= R; dx++)
      for (let dy = -R; dy <= R; dy++)
        for (let dz = -R; dz <= R; dz++) if (dx * dx + dy * dy + dz * dz <= r * r + 0.2) m.set(Math.round(x + dx), Math.round(y + dy), Math.round(z + dz), typeof color === "function" ? color(k) : color);
  }
}

const combCell = (x, y) => {
  const row = Math.floor(y / 3), off = row % 2 ? 2 : 0, lx = (x + off + 400) % 4, ly = (y + 300) % 3;
  return lx === 0 || ly === 0;
};

export function buildTree(big, can, comb, r) {
  const [tx, tz] = P.TREE, gy = Math.round(groundY(tx, tz) / 2);
  const cx = tx / 2, cz = tz / 2;
  for (let y = gy - 1; y < gy + 24; y++) {
    const h = y - gy, rr = 5.2 + Math.max(0, 3 - h) * 1.1 - h * 0.05 + (h > 18 ? (h - 18) * 0.25 : 0);
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const a = Math.atan2(z, x), w = rr + Math.sin(a * 5 + h * 0.3) * 0.5;
        if (x * x + z * z > w * w) continue;
        if (z > 3 && Math.abs(x) <= 5 && h >= 4 && h <= 17) continue;
        big.set(cx + x, y, cz + z, Math.sin(a * 7 + h * 0.5) > 0.6 ? C.barkDark : pick(C.bark, r()));
      }
  }
  for (const [ax, az, len] of [[1, 0.3, 9], [-1, 0.4, 9], [0.6, -1, 7], [-0.5, -1, 7], [0.2, 1, 5]])
    for (let i = 0; i < len; i++) {
      const k = i / len, y = gy + 4 - Math.round(k * 4) + 0;
      if (y < gy - 1) continue;
      for (let t = 0; t < 2; t++) big.set(Math.round(cx + ax * (5 + i)), gy + (i < 2 ? 1 : 0) - (t ? 1 : 0), Math.round(cz + az * (5 + i)), pick(C.bark, r()));
    }
  const limbs = [[[0, 22, 0], [-12, 29, -1]], [[0, 22, 0], [12, 30, 0]], [[0, 23, 0], [-4, 32, -6]], [[0, 23, 0], [6, 33, -5]], [[0, 24, 0], [0, 31, 4]]];
  for (const [a, b] of limbs) line(big, [cx + a[0], gy + a[1], cz + a[2]], [cx + b[0], gy + b[1], cz + b[2]], 1.6, () => pick(C.bark, r()));
  const blobs = [[0, 33, 0, 15, 7, 12], [-13, 30, -1, 9, 6, 9], [13, 31, 0, 9, 6, 9], [-6, 35, -6, 9, 5, 8], [7, 36, -5, 9, 5, 8], [0, 31, 7, 10, 4, 5]];
  for (const [bx, by, bz, rx, ry, rz] of blobs)
    ball(can, cx + bx, gy + by, cz + bz, rx, ry, rz, (x, y, z) => {
      const n = patch((cx + bx + x) * 5.1, (gy + by + y) * 4.3 + (cz + bz + z) * 3.7);
      if (y < -ry + 1.5 && n < -0.2) return pick(C.bloomLeaf, r());
      return n > 0.5 ? C.bloom[5] : n > 0.15 ? C.bloom[3] : pick(C.bloom, r());
    });
  for (let i = 0; i < 70; i++) {
    const a = r() * Math.PI * 2, d = 4 + r() * 14;
    const x = Math.round(cx + Math.cos(a) * d * 1.2), z = Math.round(cz + Math.sin(a) * d * 0.9);
    for (let y = gy + 40; y > gy + 22; y--) if (can.has(x, y, z)) {
      can.set(x, y + 1, z, pick(C.bloom, r()));
      break;
    }
  }
  const front = Math.round(tz + 7);
  for (let x = tx - 10; x <= tx + 10; x++)
    for (let y = gy * 2 + 8; y <= gy * 2 + 34; y++) {
      const dx = (x - tx) / 10.5, dy = (y - (gy * 2 + 21)) / 13.5;
      if (dx * dx + dy * dy > 1) continue;
      const rim = combCell(x, y), edge = dx * dx + dy * dy > 0.8;
      const z = front + (edge ? 0 : 1);
      if (rim || edge) comb.rim.set(x, y, z, edge ? C.combDark : pick(C.comb, r()));
      else comb.cell.set(x, y, z, pick(C.honeyGlow, r()));
      comb.rim.set(x, y, z - 1, C.combDark);
    }
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 3; y++) {
      if (x * x + y * y > 10) continue;
      comb.cell.set(tx + x, gy * 2 + 12 + y, front + 1, null);
      comb.rim.set(tx + x, gy * 2 + 12 + y, front + 1, x * x + y * y > 6 ? C.combDark : null);
      comb.rim.set(tx + x, gy * 2 + 12 + y, front, x * x + y * y > 6 ? C.combDark : C.dark);
    }
  for (let i = 0; i < 6; i++) {
    const x = tx - 8 + Math.floor(r() * 16), y0 = gy * 2 + 9 + Math.floor(r() * 4);
    for (let j = 0; j < 2 + Math.floor(r() * 3); j++) comb.cell.set(x, y0 - j, front + 2, C.honey[1]);
  }
  return { front, gy: gy * 2 };
}

export function buildTapLedge(m, r) {
  const [x, z] = P.TAP, y = P.TAP_H - 3;
  line(m, [P.TREE[0] - 6, y - 4, P.TREE[1] + 6], [x - 2, y, z], 1.6, () => pick(C.bark, r()));
  m.box(x - 8, y, z - 1, 9, 2, 6, () => pick(C.bark, r()));
  m.box(x - 8, y + 2, z + 4, 1, 1, 1, C.barkDark);
  line(m, [P.TREE[0] - 9, y + 2, P.TREE[1] + 8], [x, y + 3, z - 1], 1, (k) => (k > 0.8 ? C.woodDark : C.wood[1]));
}

export function tapModel() {
  const m = new VoxelModel(0.5);
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) m.set(x, y, 0, C.woodDark);
  for (let z = 0; z < 7; z++) for (let x = -1; x <= 1; x++) m.set(x, -1, z, z > 5 ? C.potDark : C.wood[0]);
  for (let x = -4; x <= 4; x++) m.set(x, 3, 2, C.honey[0]);
  for (let y = 0; y <= 3; y++) m.set(0, y, 2, C.wood[1]);
  m.set(-4, 4, 2, C.honey[2]);
  m.set(4, 4, 2, C.honey[2]);
  return m;
}

export function waxModel(r) {
  const m = new VoxelModel(0.5);
  ball(m, 0, 0, 0, 3.2, 2.6, 2.6, () => pick(C.wax, r()));
  return m;
}

export const CHUTE_A = [P.TAP[0] - 1, P.TAP_H - 4, P.TAP[1] + 4], CHUTE_B = [P.STAND[0] + 1, 14, P.STAND[1] - 2];
export const chuteAt = (k) => [CHUTE_A[0] + (CHUTE_B[0] - CHUTE_A[0]) * k, CHUTE_A[1] + (CHUTE_B[1] - CHUTE_A[1]) * k, CHUTE_A[2] + (CHUTE_B[2] - CHUTE_A[2]) * k];
export const GAP_K = [0.42, 0.58];
export function chuteInto(k, out) {
  return out.set(CHUTE_A[0] + (CHUTE_B[0] - CHUTE_A[0]) * k, CHUTE_A[1] + (CHUTE_B[1] - CHUTE_A[1]) * k, CHUTE_A[2] + (CHUTE_B[2] - CHUTE_A[2]) * k);
}

export function buildChute(m, r) {
  const n = 60;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    if (k > GAP_K[0] && k < GAP_K[1]) continue;
    const [x, y, z] = chuteAt(k), X = Math.round(x), Y = Math.round(y), Z = Math.round(z);
    for (let a = -1; a <= 1; a++) m.set(X + a, Y, Z + a, pick(C.plank, r()));
    m.set(X - 2, Y + 1, Z - 1, C.woodDark);
    m.set(X + 1, Y + 1, Z + 2, C.woodDark);
  }
  for (const k of [0.25, 0.75, 0.97]) {
    const [x, y, z] = chuteAt(k), X = Math.round(x), Z = Math.round(z), g = Math.round(groundY(X, Z));
    for (let yy = g; yy < Math.round(y); yy++) m.set(X, yy, Z, yy % 3 ? C.wood[1] : C.woodDark);
  }
  const g = Math.round(groundY(P.GAP[0], P.GAP[1]));
  ball(m, Math.round(P.GAP[0]), g + 3, Math.round(P.GAP[1]) + 1, 4.5, 3, 4, (x, y) => (y > 1 && r() < 0.2 ? C.petal.yellow[0] : pick(C.leaf, r())));
}

export function leafModel(r) {
  const m = new VoxelModel(1);
  const a = chuteAt(GAP_K[0] - 0.03), b = chuteAt(GAP_K[1] + 0.03), n = 16;
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 1.2, z = a[2] + (b[2] - a[2]) * k;
    const X = Math.round(x - P.GAP[0]), Y = Math.round(y), Z = Math.round(z - P.GAP[1]);
    for (let w = -2; w <= 2; w++) m.set(X + w, Y + (Math.abs(w) === 2 ? 1 : 0), Z + w, Math.abs(w) === 2 ? C.leafDark[0] : w === 0 ? C.leaf[3] : pick(C.leaf, r()));
  }
  const g = Math.round(groundY(P.GAP[0], P.GAP[1]));
  for (let y = g + 4; y < Math.round(a[1]); y++) m.set(Math.round(Math.sin(y) * 0.8), y, 1, C.stem[0]);
  return m;
}

export function buildStand(m, r) {
  const [x, z] = P.STAND, g = Math.round(groundY(x, z));
  for (let a = -7; a <= 7; a++) for (let b = -7; b <= 7; b++) if (a * a + b * b <= 50) m.set(x + a, g, z + b, a * a + b * b > 36 ? C.stoneDark : (a + b) % 3 === 0 ? C.stone[2] : pick(C.stone, r()));
  for (let y = 0; y < 9; y++) m.set(x + 9, g + y, z + 3, C.woodDark);
  m.box(x + 6, g + 7, z + 3, 7, 4, 1, (i, j) => (j === 0 || j === 3 || i === 0 || i === 6 ? C.woodDark : C.cream[1]));
  for (const [a, b] of [[8, 8], [10, 8], [9, 9], [8, 9], [10, 9]]) m.set(x + a, g + b, z + 4, C.honey[1]);
}

export function potModel(r) {
  const m = new VoxelModel(1);
  for (let y = 0; y <= 9; y++) {
    const rr = y < 1 ? 3.2 : y < 7 ? 4.2 + Math.sin((y / 7) * Math.PI) * 0.9 : y < 8 ? 3 : 3.6;
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const d = x * x + z * z;
        if (d > rr * rr) continue;
        if (y >= 7 && d < (rr - 1.2) * (rr - 1.2)) continue;
        m.set(x, y, z, y === 8 || y === 9 ? C.potLight : y === 4 ? C.petal.white[0] : y === 3 || y === 5 ? (Math.abs(x + z) % 3 === 0 ? C.petal.yellow[0] : pick(C.pot, r())) : pick(C.pot, r()));
      }
  }
  m.set(-5, 6, 0, C.potDark);
  m.set(5, 6, 0, C.potDark);
  m.set(-5, 5, 0, C.potDark);
  m.set(5, 5, 0, C.potDark);
  return m;
}

export function honeyFillModel(r) {
  const m = new VoxelModel(1);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (x * x + z * z <= 5) m.set(x, 0, z, pick(C.honey, r()));
  m.set(0, 1, 0, C.honeyGlow[2]);
  return m;
}

export function hayModel(r) {
  const m = new VoxelModel(1);
  ball(m, 0, 0, 0, 6.5, 3.6, 5, (x, y) => (y < -2 ? null : pick(C.hay, r())));
  for (let i = 0; i < 14; i++) m.set(Math.round((r() - 0.5) * 12), 3 + Math.round(r()), Math.round((r() - 0.5) * 8), C.hay[2]);
  return m;
}

export function buildShed(big, m, r) {
  const [sx, sz] = P.SHED, g = Math.round(groundY(sx, sz));
  const x0 = sx - 16, x1 = sx + 16, z0 = sz - 12, z1 = sz + 5;
  const top = (z) => g + 22 + Math.round((z - z0) * 0.45);
  for (let x = x0; x <= x1; x++)
    for (let z = z0; z <= z1; z++) {
      const wall = x === x0 || x === x1 || z === z0;
      if (!wall) continue;
      for (let y = g; y < top(z); y++) m.set(x, y, z, (x === x0 || x === x1) && (z === z0 || z === z1) ? C.woodDark : y % 4 === 0 ? C.woodDark : pick(C.plank, r()));
    }
  for (let x = x0 - 2; x <= x1 + 2; x += 2)
    for (let z = z0 - 2; z <= z1 + 4; z += 2) {
      const y = top(z) + 1;
      big.set(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2), z >= z1 + 3 || z <= z0 - 1 ? C.roofDark : (Math.floor(x / 4) + Math.floor(z / 4)) % 2 ? C.roof[0] : C.roof[1]);
    }
  for (const sh of [8, P.SHELF_H])
    for (let x = x0 + 1; x < x1; x++) for (let z = z0 + 1; z <= z0 + 12; z++) m.set(x, g + sh, z, z === z0 + 12 ? C.woodDark : pick(C.plank, r()));
  for (const px of [x0 + 1, x1 - 1]) for (let y = g; y < g + P.SHELF_H; y++) m.set(px, y, z0 + 12, C.woodDark);
  for (const [px, ph, c] of [[x0 + 5, 9, C.honey[0]], [x0 + 9, 9, C.petal.pink[0]], [x0 + 22, 9, C.honey[2]], [x0 + 27, 9, C.millTrim[0]], [x0 + 6, 19, C.petal.purple[0]], [x0 + 26, 19, C.honey[1]]])
    for (let y = 0; y < 4; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (Math.abs(a) + Math.abs(b) < 2 || y < 3) m.set(px + a, g + ph + y, z0 + 6 + b, y === 3 ? C.potLight : y === 0 ? C.potDark : c);
  const [cx, cz] = P.CRATE;
  for (const [ox, oz, h, w] of [[0, 0, 7, 9], [-7, -4, 13, 7]])
    m.box(cx + ox - Math.floor(w / 2), g, cz + oz - Math.floor(w / 2), w, h, w, (i, j, k) => (i === 0 || k === 0 || i === w - 1 || k === w - 1 || j === h - 1 || j === 0) && (i + j + k) % 3 === 0 ? C.woodDark : pick(C.wood, r()));
  for (let x = -4; x <= 4; x++) for (let y = 0; y < 4; y++) m.set(sx + x, top(z1) - 6 + y, z1 + 1, y === 0 || y === 3 || Math.abs(x) === 4 ? C.woodDark : Math.abs(x) + Math.abs(y - 1.5) < 3 ? C.honey[1] : C.cream[0]);
}

export function buildSkeps(m, r) {
  const [sx, sz] = P.SKEPS, g = Math.round(groundY(sx, sz));
  m.box(sx - 12, g + 4, sz - 5, 25, 1, 10, () => pick(C.plank, r()));
  for (const [a, b] of [[-11, -4], [11, -4], [-11, 4], [11, 4]]) m.box(sx + a, g, sz + b, 1, 4, 1, C.woodDark);
  for (const ox of [-8, 0, 8])
    for (let y = 0; y < 10; y++) {
      const rr = y < 7 ? 4.2 - y * 0.12 : 4.2 - (y - 6) * 1.1;
      const R = Math.ceil(rr);
      for (let x = -R; x <= R; x++)
        for (let z = -R; z <= R; z++) {
          if (x * x + z * z > rr * rr) continue;
          let c = y % 2 ? C.straw[2] : pick(C.straw, r());
          if (y % 3 === 0) c = C.strawDark;
          if (y < 2 && z === R && Math.abs(x) <= 1) c = C.dark;
          m.set(sx + ox + x, g + 5 + y, sz + z, c);
        }
    }
}

export function buildBasket(m, r) {
  const [bx, bz] = P.BASKET, g = Math.round(groundY(bx, bz));
  for (let y = 0; y < 5; y++)
    for (let x = -10; x <= 10; x++)
      for (let z = -7; z <= 7; z++) {
        const d = (x * x) / 100 + (z * z) / 49;
        if (d > 1) continue;
        if (y === 0) m.set(bx + x, g + y, bz + z, C.strawDark);
        else if (d > 0.72) m.set(bx + x, g + y, bz + z, (x + y + z) % 2 ? C.straw[0] : C.straw[3]);
        else if (y === 1) m.set(bx + x, g + y, bz + z, (x + z) % 4 === 0 ? C.petal.pink[0] : C.petal.pink[1]);
      }
}

export function dandyBudModel(r) {
  const m = new VoxelModel(1);
  for (let y = 0; y < 3; y++) m.set(0, y, 0, C.stem[0]);
  ball(m, 0, 4, 0, 1.6, 2, 1.6, () => pick(C.budGreen, r()));
  m.set(0, 6, 0, C.petal.yellow[0]);
  for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) m.set(a * 2, 1, b * 2, C.leaf[0]);
  return m;
}

export function dandyModel(r) {
  const m = new VoxelModel(1);
  for (let y = 0; y < 15; y++) m.set(Math.round(Math.sin(y * 0.3) * 0.6), y, 0, pick(C.stem, r()));
  for (const [a, b, y] of [[1, 0, 1], [-1, 0, 2], [0, 1, 1], [2, 0, 1], [-2, 0, 2]]) m.set(a * 1, y, b * 1, C.leaf[2]);
  return m;
}

export function fluffModel(r) {
  const m = new VoxelModel(1);
  ball(m, 0, 0, 0, 4.5, 4.5, 4.5, (x, y, z, d) => (d < 0.45 ? C.white : d > 0.72 || r() < 0.5 ? pick(C.dandyFluff, r()) : null));
  m.set(0, 0, 0, C.sunCore[0]);
  return m;
}

export function buildDanceFloor(m, r) {
  const [dx, dz] = P.DANCE, R = DANCE_R + 7;
  for (let x = -R; x <= R; x++)
    for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z * 1.05);
      if (d > R) continue;
      const X = dx + x, Z = dz + z, g = Math.round(groundY(X, Z));
      const row = Math.floor((z + 300) / 4), off = row % 2 ? 3 : 0, lx = (x + off + 600) % 6, lz = (z + 300) % 4;
      const rim = lx === 0 || lz === 0;
      const edge = d > R - 1.5;
      m.set(X, g, Z, edge ? C.combDark : rim ? C.wax[1] : (Math.floor((x + off + 600) / 6) + row) % 3 === 0 ? C.honey[2] : pick(C.comb, r()));
    }
  SPOTS.forEach(([sx, sz], i) => {
    const g = Math.round(groundY(sx, sz));
    for (let x = -4; x <= 4; x++)
      for (let z = -4; z <= 4; z++) {
        const d = Math.hypot(x, z);
        if (d > 4.4) continue;
        const X = Math.round(sx) + x, Z = Math.round(sz) + z;
        if (d > 3.2) m.set(X, g + 1, Z, (x + z) % 2 ? SPOT_COL[i] : C.stone[2]);
        else m.set(X, g + 1, Z, d < 1.6 ? C.soil[0] : C.soil[2]);
      }
    m.set(Math.round(sx), g + 2, Math.round(sz), C.soil[1]);
  });
  const g = Math.round(groundY(dx, dz));
  cyl(m, dx, g + 1, g + 3, dz, 5.5, () => pick(C.leaf, r()));
  for (let y = g + 3; y < g + 9; y++) m.set(dx + (y % 2), y, dz, C.stem[1]);
}

export function sproutModel(i, r) {
  const m = new VoxelModel(1), fam = [C.petal.pink, C.petal.yellow, C.petal.purple, C.petal.orange, C.petal.white][i];
  for (let y = 0; y < 8; y++) m.set(0, y, 0, pick(C.stem, r()));
  for (const [a, b, y] of [[1, 0, 2], [2, 0, 3], [-1, 0, 4], [-2, 0, 5]]) m.set(a, y, b, C.leaf[2]);
  for (let x = -3; x <= 3; x++)
    for (let z = -3; z <= 3; z++) {
      const d = Math.hypot(x, z);
      if (d > 3.3) continue;
      m.set(x, 9 + (d > 2.4 ? 1 : 0), z, d < 1.2 ? (i === 1 ? C.sunCore[0] : C.petal.yellow[0]) : pick(fam, r()));
    }
  m.set(0, 10, 0, i === 4 ? C.petal.yellow[1] : C.white);
  return m;
}

export function gloryBudModel(r) {
  const m = new VoxelModel(1);
  for (let y = 0; y < 9; y++) {
    const rr = y < 2 ? 1.2 : y < 7 ? 2.4 - Math.abs(y - 4) * 0.25 : 1.2 - (y - 7) * 0.5;
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z <= rr * rr + 0.2) m.set(x, y, z, (x + y + z) % 3 === 0 ? C.glory[2] : y < 2 ? C.budGreen[0] : pick(C.glory, r()));
  }
  return m;
}

export function gloryOpenModel(r) {
  const m = new VoxelModel(1);
  for (let y = 0; y < 8; y++) {
    const rr = 1 + y * 0.9;
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const d = x * x + z * z;
        if (d > rr * rr || (y < 7 && d < (rr - 1.3) * (rr - 1.3))) continue;
        const a = Math.atan2(z, x), star = Math.abs(Math.sin(a * 2.5)) > 0.85;
        m.set(x, y, z, y === 7 && d < 4 ? C.gloryCore : star ? C.white : y < 2 ? C.budGreen[1] : pick(C.glory, r()));
      }
  }
  return m;
}

export function buildStem(m, x, z, h, r, lean = 0) {
  const g = Math.round(groundY(x, z));
  for (let y = 0; y < h; y++) {
    const ox = Math.round(Math.sin(y * 0.15) * lean);
    m.set(x + ox, g + y, z, pick(C.stem, r()));
    m.set(x + ox + 1, g + y, z, pick(C.stem, r()));
  }
  for (const [ly, dir] of [[4, 1], [8, -1], [12, 1]]) {
    for (let k = 1; k <= 5; k++) m.set(x + dir * k + (dir > 0 ? 1 : 0), g + ly + Math.round(k * 0.5), z + (k > 3 ? 1 : 0), k === 5 ? C.leafDark[0] : pick(C.leaf, r()));
  }
  return g + h;
}

export function pollenBudModel(fam, r) {
  const m = new VoxelModel(1);
  for (let y = 0; y < 10; y++) {
    const rr = y < 6 ? 2.4 + y * 0.45 : 5 - (y - 6) * 1.3;
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        if (x * x + z * z > rr * rr) continue;
        const a = Math.atan2(z, x), seam = Math.abs(Math.sin(a * 2.5)) < 0.18;
        m.set(x, y, z, y < 2 ? pick(C.budGreen, r()) : seam ? fam[2] : pick(fam, r()));
      }
  }
  for (const a of [0, 1.6, 3.2, 4.7]) for (let y = 0; y < 4; y++) m.set(Math.round(Math.cos(a) * (3 + y * 0.3)), y, Math.round(Math.sin(a) * (3 + y * 0.3)), C.budGreen[2]);
  return m;
}

export function pollenOpenModel(fam, r) {
  const m = new VoxelModel(1);
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    for (let d = 1; d <= 10; d++) {
      const w = Math.sin((d / 10) * Math.PI) * 3.2, y = Math.round(1 + d * 0.35 + (d > 7 ? (d - 7) * 0.5 : 0));
      for (let s = -Math.ceil(w); s <= Math.ceil(w); s++) {
        if (Math.abs(s) > w) continue;
        const x = Math.round(Math.cos(a) * d - Math.sin(a) * s), z = Math.round(Math.sin(a) * d + Math.cos(a) * s);
        m.set(x, y, z, Math.abs(s) < 0.8 ? fam[2] : d > 8 ? fam[1] : pick(fam, r()));
        m.set(x, y - 1, z, fam[2]);
      }
    }
  }
  ball(m, 0, 2, 0, 2.8, 2, 2.8, (x, y) => (y > 0 ? C.honeyGlow[(x + 9) % 3] : C.sunCore[0]));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.5;
    for (let y = 3; y < 6; y++) m.set(Math.round(Math.cos(a) * 2), y, Math.round(Math.sin(a) * 2), y === 5 ? C.honey[0] : C.stem[0]);
  }
  for (let y = -2; y < 1; y++) m.set(0, y, 0, C.budGreen[0]);
  return m;
}

export function puffModel(col, r) {
  const m = new VoxelModel(1), base = [col, col, 0xffffff];
  ball(m, 0, 0, 0, 3.4, 3, 3.4, (x, y, z, d) => (d > 0.6 && r() < 0.35 ? null : d < 0.4 ? 0xffffff : pick(base, r())));
  for (let i = 0; i < 8; i++) {
    const a = r() * Math.PI * 2, b = (r() - 0.5) * 2;
    m.set(Math.round(Math.cos(a) * 4.5), Math.round(b * 3), Math.round(Math.sin(a) * 4.5), col);
  }
  return m;
}

export function buildSunflower(m, r) {
  const [x, z] = P.SUNFLOWER;
  return buildStem(m, x, z, 20, r, 0.6);
}

export function sunHeadModel(r) {
  const m = new VoxelModel(1);
  for (let x = -6; x <= 6; x++)
    for (let y = -6; y <= 6; y++) {
      const d = Math.hypot(x, y);
      if (d > 6.4) continue;
      if (d < 3.5) {
        m.set(x, y, 0, (x + y) % 2 ? C.sunCore[0] : C.sunCore[1]);
        m.set(x, y, -1, C.sunCore[2]);
      } else {
        const a = Math.atan2(y, x);
        if (d > 5 && Math.abs(Math.sin(a * 6)) < 0.35) continue;
        m.set(x, y, 0, pick(C.sunPetal, r()));
        m.set(x, y, -1, C.sunPetal[2]);
      }
    }
  m.set(-1, 1, 1, C.dark);
  m.set(1, 1, 1, C.dark);
  for (const x of [-1, 0, 1]) m.set(x, -1 - (x === 0 ? 1 : 0), 1, C.dark);
  return m;
}

export function buildMillTower(big, m, r) {
  const [mx, mz] = P.MILL, g = Math.round(groundY(mx, mz));
  const cx = Math.round(mx), cz = Math.round(mz);
  const hg = Math.round(groundY(P.HATCH[0], P.HATCH[1]));
  for (let y = -4; y < 40; y++) {
    const rr = 10.5 - Math.max(0, y) * 0.12;
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const oct = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * 0.72);
        if (oct > rr) continue;
        if (oct < rr - 1.5) continue;
        let c = pick(C.cream, r());
        if (y < 3) c = pick(C.stone, r());
        else if (y % 9 === 0) c = pick(C.millTrim, r());
        if ((y === 14 || y === 15 || y === 16 || y === 26 || y === 27 || y === 28) && Math.abs(x) <= 1 && z > 0) c = y === 15 || y === 27 ? C.honeyGlow[0] : C.millTrim[1];
        if (z > 0 && Math.abs(x) <= 1 && g + y >= hg && g + y < hg + 4) c = C.dark;
        m.set(cx + x, g + y, cz + z, c);
      }
  }
  for (let y = 0; y < 9; y++) {
    const rr = 10.5 - y * 1.15;
    const R = Math.ceil(rr);
    for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z <= rr * rr) m.set(cx + x, g + 40 + y, cz + z, y === 0 ? C.millTrim[1] : (x + z + y) % 3 === 0 ? C.roofDark : pick(C.roof, r()));
  }
  m.set(cx, g + 49, cz, C.honey[0]);
  m.set(cx, g + 50, cz, C.honey[0]);
  for (let z = 0; z < 6; z++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m.set(cx + a, g + 36 + b, cz + 9 + z, C.woodDark);
  const [px, pz] = P.PLATE, pg = Math.round(groundY(px, pz));
  for (let k = 0; k <= 12; k++) {
    const x = Math.round(px + (cx - 3 - px) * (k / 12)), z = Math.round(pz + (cz + 12 - pz) * (k / 12)), yy = Math.round(groundY(x, z));
    m.set(x, Math.max(pg, yy), z, C.stoneDark);
  }
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (x * x + z * z <= 26) m.set(px + x, pg, pz + z, x * x + z * z > 18 ? C.stoneDark : C.stone[3]);
  return { hub: [cx, g + 36, cz + 15], g };
}

export function rotorModel() {
  const m = new VoxelModel(1);
  for (let k = 0; k < 4; k++) {
    const [a, b] = C.sail[k];
    for (let d = 3; d <= 24; d++)
      for (let w = 0; w <= 6; w++) {
        const lattice = d % 4 === 0 || w === 0 || w === 6;
        const c = lattice ? C.woodLight : (Math.floor(d / 4) + Math.floor(w / 3)) % 2 ? a : b;
        let x = d, y = w - 1;
        if (k === 1) [x, y] = [-y, x];
        if (k === 2) [x, y] = [-x, -y];
        if (k === 3) [x, y] = [y, -x];
        m.set(x, y, 0, c);
      }
    for (let d = 0; d <= 25; d++) {
      let x = d, y = 0;
      if (k === 1) [x, y] = [0, d];
      if (k === 2) [x, y] = [-d, 0];
      if (k === 3) [x, y] = [0, -d];
      m.set(x, y, 1, C.woodDark);
    }
  }
  ball(m, 0, 0, 1, 2.2, 2.2, 1.6, C.honey[0]);
  return m;
}

export function brakeModel() {
  const m = new VoxelModel(1);
  m.box(-1, -1, 0, 3, 12, 3, (i, j) => (j % 4 === 0 ? C.woodDark : C.wood[0]));
  m.box(-2, 9, 0, 5, 3, 3, C.millTrim[1]);
  return m;
}

export function ropeModel(len) {
  const m = new VoxelModel(0.6);
  for (let y = 0; y < len / 0.6; y++) m.set(0, -y, 0, y % 3 === 0 ? C.ropeDark : C.rope);
  return m;
}

export function hatchModel() {
  const m = new VoxelModel(1);
  m.box(-2, 0, 0, 5, 5, 1, (i, j) => (j === 4 || i === 0 || i === 4 ? C.woodDark : C.wood[2]));
  m.set(0, 2, 1, C.honey[0]);
  return m;
}

export function plateModel() {
  const m = new VoxelModel(1);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 17) m.set(x, 0, z, (x + z) % 3 === 0 ? C.stone[0] : x * x + z * z > 10 ? C.stone[1] : C.honey[3]);
  m.set(0, 1, 0, C.honey[1]);
  return m;
}

export function buildStones(m, r) {
  for (const [x, z] of P.STONES) ball(m, Math.round(x), -2, Math.round(z), 3.2, 2.2, 3, (a, b) => (b > 0 ? pick(C.stone, r()) : C.stoneDark));
}

export function buildPerch(m, r) {
  const [x, z] = P.TOCK, g = Math.round(groundY(x, z));
  for (let y = 0; y < 14; y++) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) m.set(x + a, g + y, z + b, y % 5 === 0 ? C.woodDark : pick(C.wood, r()));
  m.box(x - 3, g + 14, z - 2, 7, 1, 5, () => pick(C.plank, r()));
  m.box(x + 2, g + 7, z + 2, 7, 4, 1, (i, j) => (j === 0 || j === 3 || i === 0 || i === 6 ? C.woodDark : C.cream[0]));
  m.set(x + 4, g + 9, z + 3, C.honey[0]);
  m.set(x + 5, g + 9, z + 3, C.dark);
  m.set(x + 6, g + 9, z + 3, C.honey[0]);
}

export function buildFence(m, r) {
  const runs = [[[6, 150], [56, 156]], [[150, 158], [176, 154]], [[4, 66], [6, 106]]];
  for (const [a, b] of runs) {
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]));
    for (let i = 0; i <= n; i++) {
      const x = Math.round(a[0] + ((b[0] - a[0]) * i) / n), z = Math.round(a[1] + ((b[1] - a[1]) * i) / n), g = Math.round(groundY(x, z));
      if (i % 5 === 0) for (let y = 0; y < 7; y++) m.set(x, g + y, z, y === 6 ? C.fence[1] : C.fence[0]);
      m.set(x, g + 2, z, C.fence[1]);
      m.set(x, g + 4, z, C.fence[1]);
    }
  }
}

export function buildFrog(r) {
  const m = new VoxelModel(1);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (x * x + z * z <= 17 && !(x > 0 && Math.abs(z) < 1)) m.set(x, 0, z, (x + z) % 3 === 0 ? C.leafDark[1] : C.leaf[1]);
  ball(m, 0, 2, 0, 2.2, 1.4, 1.8, () => pick(C.frog, r()));
  for (const s of [-1, 1]) {
    m.set(s, 4, 1, C.white);
    m.set(s, 4, 2, C.dark);
  }
  m.set(0, 2, 2, C.petal.pink[0]);
  return m;
}

export function buildBushes(wind, r) {
  for (const [x, z, rad] of BUSHES) {
    const g = Math.round(groundY(x, z));
    ball(wind, x, g + Math.round(rad * 0.6), z, rad, rad * 0.75, rad * 0.8, (a, b) => (r() < 0.07 && b > 0 ? pick([C.petal.white[0], C.petal.pink[0], C.petal.yellow[0]], r()) : b < -1 ? C.leafDark[0] : pick(C.leaf, r())));
  }
}

export function buildSmallTrees(big, can, r) {
  for (const [x, z, h, rad] of TREES) {
    const g = Math.round(groundY(x, z) / 2), cx = Math.round(x / 2), cz = Math.round(z / 2), hh = Math.round(h / 2);
    for (let y = 0; y < hh; y++) {
      big.set(cx, g + y, cz, pick(C.bark, r()));
      if (y < 2) big.set(cx + 1, g + y, cz, C.barkDark);
    }
    const R = Math.round(rad / 2) + 1;
    ball(can, cx, g + hh + 1, cz, R + 0.5, R * 0.8, R, (a, b) => {
      const n = patch((cx + a) * 7, (g + b) * 5 + (cz) * 3);
      return n > 0.4 ? C.bloom[5] : pick(C.bloom, r());
    });
  }
}

export function buildTufts(t, r, blocked) {
  for (let i = 0; i < 300; i++) {
    const x = 4 + Math.floor(r() * 232), z = 4 + Math.floor(r() * 152);
    if (blocked(x, z)) continue;
    const g = Math.round(groundY(x, z)), h = 1 + Math.floor(r() * 3), col = pick(C.grass, r());
    for (let y = 0; y < h; y++) t.set(x, g + y, z, y === h - 1 ? C.meadow[1] : col);
    if (r() < 0.5) t.set(x + 1, g, z, col);
    if (r() < 0.2) t.set(x, g + h, z, pick([C.petal.white[0], C.petal.yellow[0], C.petal.pink[1], C.petal.purple[0]], r()));
  }
}

export const brookAt = (z) => brookX(z);
export const POLLEN_FAM = { pink: C.petal.pink, yellow: C.petal.yellow, blue: C.petal.blue };
export { POLLEN };
