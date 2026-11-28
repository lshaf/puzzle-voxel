import { VoxelModel, pick, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { groundY, pathDist, inside, V } from "./ground.js";
import { P, TREES, TOADS, BUSHES } from "./layout.js";

const FAM = { crimson: C.crimson, amber: C.amber, gold: C.gold };
const ACCENT = { crimson: C.amber, amber: C.gold, gold: C.amber };

function disc(m, cx, y, cz, rad, color) {
  const R = Math.ceil(rad);
  for (let x = -R; x <= R; x++) for (let z = -R; z <= R; z++) if (x * x + z * z <= rad * rad) m.set(cx + x, y, cz + z, typeof color === "function" ? color(x, z) : color);
}

function blob(can, r, wx, wy, wz, rad, fam, acc, squash = 0.78) {
  const cx = Math.round(wx / 2), cy = Math.round(wy / 2), cz = Math.round(wz / 2), R = Math.ceil(rad);
  for (let x = -R; x <= R; x++)
    for (let y = -R; y <= R; y++)
      for (let z = -R; z <= R; z++) {
        const yy = y / squash, d = Math.sqrt(x * x + yy * yy + z * z) + (r() - 0.5) * 0.9;
        if (d > rad) continue;
        const v = (y / R) * 1.3 + (r() - 0.5) * 0.7;
        can.set(cx + x, cy + y, cz + z, r() < 0.1 ? pick(acc, r()) : shadeOf([fam[4], fam[2], fam[0], fam[1], fam[3]], v));
      }
  for (let i = 0; i < rad * 3; i++) {
    const a = r() * 6.28, d = r() * rad * 0.85, x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
    const bottom = -Math.round(Math.sqrt(Math.max(0, rad * rad - x * x - z * z)) * squash);
    if (r() < 0.5) can.set(cx + x, cy + bottom - 1, cz + z, fam[4]);
  }
}

function trunk(m, r, x, z, h, base, top, lean = 0) {
  const y0 = groundY(x, z);
  for (let y = 0; y < h; y++) {
    const k = y / h, rad = base + (top - base) * k + (y < 3 ? (3 - y) * 0.5 : 0);
    const ox = Math.round(Math.sin(k * 2.2) * lean), R = Math.ceil(rad);
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        if (i * i + j * j > rad * rad) continue;
        m.set(x + i + ox, y0 + y, z + j, (i + j + y) % 5 === 0 ? C.barkLight : pick(C.bark, r()));
      }
  }
  for (let a = 0; a < 5; a++) {
    const ang = a * 1.26 + r(), len = 3 + Math.floor(r() * 4);
    for (let i = 0; i < len; i++) {
      const rx = Math.round(x + Math.cos(ang) * (base + i)), rz = Math.round(z + Math.sin(ang) * (base + i));
      m.set(rx, groundY(rx, rz) + (i < 2 ? 1 : 0), rz, pick(C.root, r()));
      m.set(rx, groundY(rx, rz), rz, pick(C.root, r()));
    }
  }
}

function branch(m, r, x, y, z, dx, dy, dz, len) {
  for (let i = 0; i < len; i++) {
    const k = i / len;
    const bx = Math.round(x + dx * i), by = Math.round(y + dy * i), bz = Math.round(z + dz * i);
    m.set(bx, by, bz, pick(C.bark, r()));
    if (k < 0.5) m.set(bx, by + 1, bz, pick(C.bark, r()));
  }
}

function tree(m, can, r, [x, z, h, rad, fam]) {
  const F = FAM[fam], A = ACCENT[fam];
  trunk(m, r, x, z, h, 2.2, 1.2, 1.5);
  const y0 = groundY(x, z);
  branch(m, r, x, y0 + h * 0.55, z, 0.8, 0.6, 0.2, 9);
  branch(m, r, x, y0 + h * 0.65, z, -0.7, 0.7, -0.1, 8);
  blob(can, r, x, y0 + h + 4, z, rad, F, A);
  blob(can, r, x + rad * 1.6, y0 + h - 2, z + 2, rad * 0.62, F, A);
  blob(can, r, x - rad * 1.5, y0 + h, z - 1, rad * 0.58, F, A);
  blob(can, r, x + 2, y0 + h + rad * 1.4, z - 2, rad * 0.55, F, A);
}

function oldTree(m, can, glow, r) {
  const [x, z] = P.TREE, y0 = groundY(x, z), H = 46;
  for (let y = 0; y < H; y++) {
    const k = y / H, rad = 12 - 4 * k + (y < 5 ? (5 - y) * 0.9 : 0) + Math.sin(y * 0.5) * 0.4, R = Math.ceil(rad);
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        const d = Math.hypot(i, j);
        if (d > rad || d < rad - 2.4) continue;
        const ang = Math.atan2(i, j), groove = Math.sin(ang * 9 + y * 0.12) > 0.55;
        const inner = d < rad - 1.2;
        m.set(x + i, y0 + y, z + j, inner ? C.hollow : groove ? C.barkLight : pick(C.bark, r()));
      }
  }
  disc(m, x, y0, z, 10, C.hollow);
  for (let a = 0; a < 9; a++) {
    const ang = a * 0.7 + 0.2 + r() * 0.3;
    if (Math.abs(ang - Math.PI / 2) < 0.35) continue;
    const len = 9 + Math.floor(r() * 9);
    for (let i = 0; i < len; i++) {
      const d = 11 + i, rx = Math.round(x + Math.cos(ang) * d), rz = Math.round(z + Math.sin(ang) * d), th = Math.max(0, 3 - i * 0.25);
      for (let t = 0; t <= th; t++) m.set(rx, groundY(rx, rz) + t, rz, t === Math.floor(th) && r() < 0.3 ? pick(C.moss, r()) : pick(C.root, r()));
    }
  }
  const dy = y0 + 8;
  for (let i = -9; i <= 9; i++)
    for (let j = -8; j <= 9; j++) {
      const d = Math.hypot(i, j * 1.1), yy = 8 + j, rad = 12 - 4 * (yy / H) + (yy < 5 ? (5 - yy) * 0.9 : 0), zs = z + Math.round(Math.sqrt(Math.max(0, rad * rad - i * i)));
      if (d < 6.6) for (let k = -4; k <= 3; k++) m.set(x + i, dy + j, zs + k, null);
      else if (d < 8.2) for (let k = 0; k <= 1; k++) m.set(x + i, dy + j, zs + k, (i + j) & 1 ? C.woodLight : pick(C.wood, r()));
    }
  for (let i = -6; i <= 6; i++) for (let k = 4; k <= 12; k++) m.set(x + i, y0, z + k, C.hollow);
  for (let i = -7; i <= 7; i++) m.set(x + i, y0, z + 14, pick(C.stone, r()));
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      if (i * i + j * j > 5) continue;
      const wy = y0 + 30 + j, wx = x - 4 + i, wz = z + Math.round(Math.sqrt(Math.max(0, 9.4 ** 2 - (wx - x) ** 2)));
      for (let k = -2; k <= 0; k++) m.set(wx, wy, wz + k, null);
      glow.set(wx, wy, wz - 1, i === 0 || j === 0 ? 0xffb050 : 0xffd27a);
      if (i * i + j * j > 2) m.set(wx, wy, wz + 1, C.woodLight);
    }
  for (const sx of [-20, 20]) {
    const px = x + sx, pz = z + 19, py = groundY(px, pz);
    for (let y = 0; y < 9; y++) m.set(px, py + y, pz, y % 3 === 0 ? C.woodLight : C.wood[0]);
    m.box(px - 1, py + 9, pz - 1, 3, 1, 3, C.woodDark);
    glow.box(px - 1, py + 10, pz - 1, 3, 3, 3, (i, j, k) => (j === 1 && i === 1 ? 0xfff0b0 : 0xffb050));
    m.box(px - 1, py + 13, pz - 1, 3, 1, 3, C.woodDark);
    m.set(px, py + 14, pz, C.woodDark);
  }
  branch(m, r, x - 4, y0 + 38, z, -1, 0.7, 0.2, 18);
  branch(m, r, x + 4, y0 + 36, z, 1, 0.6, 0.15, 20);
  branch(m, r, x, y0 + 40, z + 4, 0.1, 0.8, 0.8, 14);
  blob(can, r, x, y0 + 58, z - 2, 13, C.crimson, C.gold, 0.7);
  blob(can, r, x - 22, y0 + 52, z + 2, 9, C.amber, C.crimson, 0.72);
  blob(can, r, x + 24, y0 + 50, z, 9.5, C.gold, C.amber, 0.72);
  blob(can, r, x + 8, y0 + 70, z - 6, 8, C.amber, C.gold, 0.75);
  blob(can, r, x - 10, y0 + 66, z + 10, 7, C.crimson, C.amber, 0.75);
}

function toadstool(m, r, [x, z, h, rad]) {
  const y0 = groundY(x, z), sr = Math.max(1, rad * 0.32);
  for (let y = 0; y < h; y++) {
    const ox = Math.round(Math.sin((y / h) * 2) * rad * 0.15);
    disc(m, x + ox, y0 + y, z, sr + (y < 2 ? 1 : 0) - (y > h * 0.7 ? 0.3 : 0), pick(C.stem, r()));
    if (y === Math.floor(h * 0.7)) disc(m, x + ox, y0 + y, z, sr + 1.4, (i, j) => ((i + j) & 1 ? C.stem[1] : C.white));
  }
  const ox = Math.round(Math.sin(2) * rad * 0.15), ch = Math.max(2, Math.round(rad * 0.55)), R = Math.ceil(rad);
  for (let y = 0; y <= ch; y++)
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        const k = y / ch, rr = rad * Math.sqrt(Math.max(0, 1 - k * k));
        if (i * i + j * j > rr * rr) continue;
        const edge = i * i + j * j > (rr - 1.2) ** 2;
        const spot = edge && y > 0 && ((i * 7 + j * 13 + y * 5) % 9 === 0 || r() < 0.06);
        m.set(x + ox + i, y0 + h + y, z + j, y === 0 && !edge ? C.gill : spot ? C.capSpot : pick(C.cap, r()));
      }
}

function lantern(m, cap, r, x, z, h, rad) {
  const y0 = groundY(x, z);
  for (let y = 0; y < h; y++) {
    const ox = Math.round(Math.sin(y * 0.3) * 0.8);
    m.set(x + ox, y0 + y, z, pick(C.stem, r()));
    if (y < 2) m.set(x + ox + 1, y0 + y, z, C.stem[1]);
  }
  const ox = Math.round(Math.sin(h * 0.3) * 0.8), ch = Math.max(2, Math.round(rad * 0.7)), R = Math.ceil(rad);
  for (let y = 0; y <= ch; y++)
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        const k = y / ch, rr = rad * Math.sqrt(Math.max(0, 1 - k * k)) + 0.2;
        if (i * i + j * j > rr * rr) continue;
        cap.set(x + ox + i, y0 + h + y, z + j, y === ch || r() < 0.2 ? C.lamp[2] : y === 0 ? C.lamp[1] : C.lamp[0]);
      }
  for (let i = 0; i < 6; i++) {
    const a = r() * 6.28, d = 2.5 + r() * 2.5;
    cap.set(x + ox + Math.round(Math.cos(a) * rad * 0.7), y0 + h - 1 - Math.floor(r() * 2), z + Math.round(Math.sin(a) * rad * 0.7), C.lamp[2]);
    const bx = Math.round(x + Math.cos(a) * (d + 2)), bz = Math.round(z + Math.sin(a) * (d + 2)), bh = 1 + Math.floor(r() * 3);
    if (i < 3) {
      for (let y = 0; y < bh; y++) m.set(bx, groundY(bx, bz) + y, bz, C.stem[0]);
      cap.set(bx, groundY(bx, bz) + bh, bz, C.lamp[0]);
      cap.set(bx + 1, groundY(bx, bz) + bh, bz, C.lamp[1]);
    }
  }
}

function bush(m, r, [x, z, rad]) {
  const y0 = groundY(x, z), fam = pick([C.crimson, C.amber, C.gold], r()), R = Math.ceil(rad);
  for (let i = -R; i <= R; i++)
    for (let y = 0; y <= R; y++)
      for (let j = -R; j <= R; j++) {
        if (i * i + (y * 1.3) ** 2 + j * j > rad * rad) continue;
        m.set(x + i, y0 + y, z + j, r() < 0.06 ? C.berry : shadeOf([fam[4], fam[2], fam[0], fam[3]], y / R + (r() - 0.5) * 0.6));
      }
}

function pumpkin(m, r, x, z, s) {
  const y0 = groundY(x, z);
  for (let i = -s; i <= s; i++)
    for (let y = 0; y < s * 1.5; y++)
      for (let j = -s; j <= s; j++) {
        if (i * i + ((y - s * 0.7) * 1.4) ** 2 + j * j > s * s * 1.1) continue;
        m.set(x + i, y0 + y, z + j, (i + 40) % 3 === 0 ? C.pumpkin[1] : pick(C.pumpkin, r()));
      }
  m.set(x, y0 + Math.ceil(s * 1.5), z, C.vine);
  m.set(x, y0 + Math.ceil(s * 1.5) + 1, z, C.woodDark);
}

export function buildFlora(r) {
  const m = new VoxelModel(1), glow = new VoxelModel(1), can = new VoxelModel(2), cap1 = new VoxelModel(1), cap2 = new VoxelModel(1), tufts = new VoxelModel(1);
  for (const t of TREES) tree(m, can, r, t);
  oldTree(m, can, glow, r);
  for (const t of TOADS) toadstool(m, r, t);
  for (const b of BUSHES) bush(m, r, b);
  lantern(m, cap1, r, P.MUSH1[0], P.MUSH1[1], 12, 4.5);
  lantern(m, cap2, r, P.MUSH2[0], P.MUSH2[1], 12, 4.5);
  pumpkin(m, r, 214, 140, 3);
  pumpkin(m, r, 196, 144, 2);
  pumpkin(m, r, 90, 108, 2);
  for (let i = 0; i < 70; i++) {
    const x = 6 + Math.floor(r() * 228), z = 6 + Math.floor(r() * 148);
    if (!inside(Math.floor(x / V), Math.floor(z / V)) || pathDist(x, z) < 5) continue;
    if (Math.hypot(x - P.TREE[0], z - P.TREE[1]) < 22) continue;
    const y0 = groundY(x, z), h = 2 + Math.floor(r() * 4), col = pick([C.gold[0], C.gold[2], C.rust[0], C.grass[3], C.gold[4]], r());
    for (let y = 0; y < h; y++) tufts.set(x + (y > 2 ? 1 : 0), y0 + y, z, y === h - 1 ? C.gold[3] : col);
    if (r() < 0.6) for (let y = 0; y < h - 1; y++) tufts.set(x - 1, y0 + y, z + 1, col);
  }
  return { m, can, cap1, cap2, tufts, glow };
}
