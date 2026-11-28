import { VoxelModel, pick } from "../../kit.js";
import { C } from "./palette.js";
import { P, CAROUSEL_R, STAGE_BOX } from "./layout.js";

const TAU = Math.PI * 2;

export function fill(m, x0, y0, z0, x1, y1, z1, col, hollow = false) {
  for (let x = x0; x < x1; x++)
    for (let y = y0; y < y1; y++)
      for (let z = z0; z < z1; z++) {
        if (hollow && x > x0 && x < x1 - 1 && y > y0 && y < y1 - 1 && z > z0 && z < z1 - 1) continue;
        m.set(x, y, z, typeof col === "function" ? col(x, y, z) : col);
      }
}

function line(m, a, b, col, step = 0.5) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.ceil(d / step);
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    m.set(Math.round(a[0] + (b[0] - a[0]) * k), Math.round(a[1] + (b[1] - a[1]) * k), Math.round(a[2] + (b[2] - a[2]) * k), typeof col === "function" ? col(k) : col);
  }
}

function disc(m, cx, cz, y0, y1, r0, r1, col) {
  const R = Math.ceil(r1);
  for (let x = -R; x <= R; x++)
    for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z);
      if (d >= r1 || d < r0) continue;
      for (let y = y0; y < y1; y++) m.set(cx + x, y, cz + z, typeof col === "function" ? col(x, y, z, d) : col);
    }
}

function glyph(m, rows, x0, y0, z, pal) {
  for (let j = 0; j < rows.length; j++)
    for (let i = 0; i < rows[j].length; i++) {
      const ch = rows[j][i];
      if (ch !== "." && pal[ch] !== undefined) m.set(x0 + i, y0 + rows.length - 1 - j, z, pal[ch]);
    }
}

function lantern(g, x, y, z, col, h = 4) {
  for (let j = 0; j < h; j++) {
    const w = j === 0 || j === h - 1 ? 0 : 1;
    for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) g.set(x + a, y + j, z + b, j === 0 || j === h - 1 ? 0x6a3020 : col);
  }
  g.set(x, y + h, z, 0x3a2418);
}

const NOTE_GLYPH = ["..##", "..#.", "..#.", "###.", "###."];

function buildGate(m, g, r) {
  const [gx, gz] = P.GATE;
  fill(m, gx - 32, 0, gz - 8, gx + 32, 1, gz + 12, () => pick(C.stone, r()));
  fill(m, gx - 30, 1, gz - 7, gx + 30, 2, gz + 9, () => pick(C.stone, r()));
  for (const px of [gx - 29, gx + 19]) {
    fill(m, px - 1, 2, gz - 6, px + 11, 6, gz + 6, () => pick(C.stone, r()), true);
    fill(m, px, 6, gz - 5, px + 10, 40, gz + 5, (x, y) => (y % 11 === 0 ? pick(C.gold, r()) : pick(C.plum, r())), true);
    fill(m, px - 1, 40, gz - 6, px + 11, 42, gz + 6, () => pick(C.gold, r()));
    glyph(m, NOTE_GLYPH, px + 3, 18, gz + 5, { "#": C.gold[1] });
    glyph(m, NOTE_GLYPH, px + 3, 28, gz + 5, { "#": C.mint });
  }
  fill(m, gx - 30, 42, gz - 4, gx + 30, 48, gz + 4, (x, y) => (y === 47 || y === 42 ? pick(C.gold, r()) : pick(C.plum, r())), true);
  for (let x = gx - 19; x < gx + 19; x++) {
    const u = (x + 0.5 - gx) / 19.5, top = Math.round(33 + 6 * Math.sqrt(Math.max(0, 1 - u * u)));
    for (let y = top; y < 42; y++) for (let z = gz - 3; z < gz + 3; z++) m.set(x, y, z, y === top ? pick(C.gold, r()) : pick(C.plum, r()));
  }
  const bx = P.BOX[0], by = 48, bz = P.BOX[2];
  const wood = [0x6a2a3a, 0x7a3446, 0x5e2434];
  for (let x = bx - 14; x < bx + 14; x++)
    for (let y = by; y < by + 11; y++)
      for (let z = bz - 6; z < bz + 5; z++) {
        const win = x >= bx - 10 && x < bx + 10 && y >= by + 2 && y < by + 9 && z >= bz;
        if (win) continue;
        const edge = (x === bx - 14 || x === bx + 13) && (y === by || y === by + 10);
        m.set(x, y, z, edge || ((x === bx - 14 || x === bx + 13) && z === bz + 4) ? pick(C.gold, r()) : pick(wood, r()));
      }
  fill(m, bx - 10, by + 2, bz - 1, bx + 10, by + 9, bz, 0x2a1420);
  fill(m, bx - 15, by + 11, bz - 7, bx + 15, by + 12, bz + 6, () => pick(C.gold, r()));
  fill(m, bx - 13, by + 12, bz - 5, bx + 13, by + 13, bz + 4, () => pick(wood, r()));
  fill(m, bx - 2, by + 13, bz - 2, bx + 2, by + 14, bz + 2, C.gold[0]);
  fill(m, bx + 14, by + 4, bz - 1, bx + 16, by + 6, bz + 1, C.gold[2]);
  for (const lx of [gx - 16, gx + 16]) {
    line(m, [lx, 37, gz + 2], [lx, 34, gz + 2], 0x3a2a30);
    lantern(g, lx, 29, gz + 2, lx < gx ? C.paper[1] : C.paper[2], 5);
  }
}

function buildPosts(m, r) {
  for (const [bx, bz] of P.BELLS) {
    fill(m, bx - 2, 0, bz - 2, bx + 2, 1, bz + 2, () => pick(C.stone, r()));
    fill(m, bx - 1, 1, bz - 1, bx + 1, 16, bz + 1, (x, y) => (y === 15 ? C.gold[0] : pick(C.wood, r())));
    for (let z = bz; z < bz + 5; z++) m.set(bx, 16, z, C.gold[2]);
    m.set(bx, 15, bz + 4, C.gold[2]);
    for (let y = 2; y < 12; y += 3) m.set(bx + (y % 2 ? 1 : -2), y, bz + ((y >> 1) % 2 ? 1 : -2), pick(C.dry, r()));
  }
}

function buildWheelFrame(m, r) {
  const [wx, wz] = P.WHEEL;
  fill(m, wx - 12, 0, wz - 6, wx + 12, 2, wz + 5, () => pick(C.wood, r()));
  fill(m, wx - 2, 2, wz - 6, wx + 2, 14, wz - 4, () => pick(C.wood, r()));
  fill(m, wx - 1, 11, wz - 4, wx + 1, 13, wz - 1, C.gold[0]);
  const rope = (k) => (Math.floor(k * 16) % 2 ? C.woodLight : 0x8a6440);
  line(m, [wx, 13, wz - 5], [152, 50, wz - 5], rope, 0.4);
  line(m, [152, 50, wz - 5], [P.BOX[0] + 15, 53, P.BOX[2] - 1], rope, 0.4);
  disc(m, P.PLATE[0], P.PLATE[1], 0, 1, 0, 5.6, (x, y, z, d) => (d > 4.6 ? C.gold[2] : pick(C.stone, r())));
}

function buildStage(m, g, r) {
  const [x0, z0, x1, z1] = STAGE_BOX;
  for (let x = x0; x < x1; x++)
    for (let y = 0; y < 12; y++)
      for (let z = z0; z < z1; z++) {
        const shell = x === x0 || x === x1 - 1 || y === 0 || y === 11 || z === z0 || z === z1 - 1;
        if (!shell) continue;
        if (x >= 184 && x < 192 && y >= 1 && y < 8 && z >= z1 - 4) continue;
        let c;
        if (y === 11) c = (x + z) % 4 === 0 ? C.woodDark : pick(C.wood, r());
        else if (z === z1 - 1) c = y === 10 ? pick(C.gold, r()) : y === 9 && x % 2 ? C.gold[2] : pick(C.velvet, r());
        else c = pick(C.velvet, r());
        m.set(x, y, z, c);
      }
  fill(m, 184, 1, z1 - 5, 192, 8, z1 - 4, 0x1a1018);
  fill(m, 183, 8, z1 - 1, 193, 9, z1, C.gold[0]);
  fill(m, x0, 12, z0, x1, 46, z0 + 2, (x, y) => ((x * 7 + y * 13) % 29 === 0 ? C.gold[1] : (y + x) % 2 ? 0x241a44 : 0x2a1e4e), true);
  for (let i = 0; i < 18; i++) g.set(x0 + 2 + Math.floor(r() * (x1 - x0 - 4)), 14 + Math.floor(r() * 28), z0 + 2, pick([0xffe08a, 0xfff2c0, 0xffc0e0], r()));
  for (const px of [x0, x1 - 3]) fill(m, px, 12, z1 - 4, px + 3, 46, z1, (x, y) => (y % 8 === 0 ? pick(C.gold, r()) : pick(C.red, r())), true);
  fill(m, x0, 40, z1 - 5, x1, 47, z1, (x, y) => (y === 40 || y === 46 ? pick(C.gold, r()) : pick(C.red, r())), true);
  glyph(m, ["..#..", ".###.", "#####", ".###.", "..#.."], 194, 41, z1, { "#": C.gold[1] });
  for (let k = 0; k < 6; k++) fill(m, x0 - 2 + k, 47 + k, z0 - 1 + k, x1 + 2 - k, 48 + k, z1 + 2 - k, (x) => (k === 0 ? pick(C.gold, r()) : (x >> 1) % 2 ? C.teal[0] : C.teal[2]), true);
  for (const [cx, cz] of [[x0 - 2, z1 + 1], [x1 + 1, z1 + 1]]) m.set(cx, 48, cz, C.gold[1]);
  fill(m, x0 + 13, 12, z0 + 9, x1 - 4, 13, z0 + 11, C.woodDark);
  fill(m, 180, 12, 60, 181, 38, 61, C.woodDark);
  fill(m, 211, 12, 60, 212, 38, 61, C.woodDark);
  fill(m, 180, 37, 60, 212, 38, 61, C.woodDark);
  fill(m, 168, 43, 66, 177, 44, 68, C.woodDark);
  disc(m, 170, 77, 43, 45, 0, 1.6, C.gold[0]);
  line(m, [169, 44, 68], [170, 44, 76], C.woodDark);
  line(m, [177, 43, z1], [188, 43, z1], C.woodLight);
  line(m, [188, 43, z1], [188, 9, z1], C.woodLight);
  for (const [px, col] of [[182, C.red[0]], [210, C.teal[0]]]) {
    line(m, [px, 12, z1], [px, 18, z1], C.woodDark);
    fill(m, px - 1, 18, z1, px + 2, 26, z1 + 1, (x, y) => (y > 23 ? C.gold[0] : y > 20 ? col : C.gold[2]));
    m.set(px, 26, z1, 0xf2c8a0);
    m.set(px, 27, z1, C.dark);
  }
}

function stallFrame(m, g, r, x0, z0, w, d, stripe, icon) {
  const zc = z0 + d - 6, zf = z0 + d - 2;
  fill(m, x0, 0, z0, x0 + w, 20, z0 + 2, () => pick(C.wood, r()), true);
  for (const px of [x0, x0 + w - 2]) fill(m, px, 0, zf - 1, px + 2, 24, zf + 1, () => pick([C.woodDark, C.wood[2]], r()));
  fill(m, x0 + 2, 0, zc, x0 + w - 2, 10, zf, (x, y, z) => (y === 9 ? pick(C.gold, r()) : z === zf - 1 && y > 1 ? (((x - x0) >> 2) % 2 ? stripe[0] : stripe[1]) : pick(C.wood, r())), true);
  fill(m, x0 + 2, 12, z0 + 2, x0 + w - 2, 13, z0 + 5, C.woodLight);
  for (let x = x0 - 1; x < x0 + w + 1; x++) {
    const col = ((x - x0 + 1) / 3 | 0) % 2 ? stripe[1] : stripe[0];
    for (let z = z0 - 1; z <= zf + 3; z++) {
      const k = (z - z0 + 1) / (zf + 4 - z0), y = Math.round(26 - k * 4);
      m.set(x, y, z, col);
    }
    if (((x - x0 + 1) % 3) === 1) m.set(x, 21, zf + 3, col);
  }
  const sx = x0 + (w >> 1) - 3;
  fill(m, sx, 17, zf + 2, sx + 7, 21, zf + 3, C.woodDark);
  glyph(m, icon.rows, sx + 1, 17, zf + 3, icon.pal);
  for (const lx of [x0 + 1, x0 + w - 2]) {
    m.set(lx, 21, zf + 2, 0x3a2418);
    lantern(g, lx, 16, zf + 2, pick(C.paper, r()), 4);
  }
}

function pot(m, x, y, z, s, col, flower) {
  fill(m, x - s, y, z - s, x + s + 1, y + s + 1, z + s + 1, (xx, yy) => (yy === y + s ? 0xb86a4a : col), true);
  fill(m, x - s + 1, y + s + 1, z - s + 1, x + s, y + s + 2, z + s, 0x4a3022);
  if (flower) {
    for (let i = 0; i < 2 + s; i++) {
      const fx = x + (i % 3) - 1, fz = z + ((i * 7) % 3) - 1, h = 2 + (i % 3);
      for (let k = 0; k < h; k++) m.set(fx, y + s + 2 + k, fz, C.leaf[k % 3]);
      m.set(fx, y + s + 2 + h, fz, flower[i % flower.length]);
    }
  }
}

function buildFlowerStall(m, g, r) {
  const [cx, cz] = P.FLOWER, x0 = cx - 15, z0 = cz - 8;
  stallFrame(m, g, r, x0, z0, 30, 16, C.stripe[4], { rows: [".#.#.", "#####", ".#.#.", "..#..", "..#.."], pal: { "#": 0xff7ab0 } });
  pot(m, x0 + 5, 10, z0 + 11, 1, 0xd8784a, [0xff7ab0, 0xffd25a]);
  pot(m, x0 + 9, 10, z0 + 12, 1, 0xc86a3a, [0xffffff, 0xc8a0ff]);
  pot(m, x0 + 18, 10, z0 + 12, 1, 0xd8784a, [0xff5a5a, 0xffd25a]);
  for (let i = 0; i < 8; i++) {
    const x = x0 + 3 + i * 3, y = 13;
    m.set(x, y, z0 + 3, pick(C.bloom, r()));
    m.set(x, y, z0 + 4, pick(C.leaf, r()));
  }
  pot(m, cx, 10, z0 + 11, 2, 0xb05a8a, null);
  pot(m, x0 - 2, 0, z0 + 19, 2, 0x8a5a9a, [0xff7ab0, 0xfff2f8, 0xffd25a]);
  pot(m, x0 + 31, 0, z0 + 18, 2, 0x5a8aa0, [0xc8a0ff, 0xff5a5a, 0x9ad8ff]);
}

function buildMothStall(m, g, r) {
  const [cx, cz] = P.MOTH, x0 = cx - 15, z0 = cz - 8;
  stallFrame(m, g, r, x0, z0, 30, 16, C.stripe[3], { rows: ["..#..", ".###.", "#####", "#####", ".###."], pal: { "#": 0xffb050 } });
  for (let i = 0; i < 7; i++) {
    const lx = x0 + 3 + i * 4, len = 2 + (i % 3);
    line(m, [lx, 23, z0 + 6], [lx, 23 - len, z0 + 6], 0x3a2418);
    lantern(g, lx, 18 - len, z0 + 6, C.paper[i % C.paper.length], 4);
  }
  disc(g, x0 + 6, z0 + 11, 10, 11, 0, 2, 0x6a3020);
  for (let y = 11; y < 17; y++) disc(g, x0 + 6, z0 + 11, y, y + 1, 0, y === 11 || y === 16 ? 2 : 3, y === 11 || y === 16 ? 0x6a3020 : y % 2 ? 0xffa050 : 0xffc070);
  pot(m, x0 + 24, 10, z0 + 11, 1, 0x6a5aa0, null);
  fill(m, x0 + 23, 13, z0 + 10, x0 + 26, 14, z0 + 13, 0xffd25a);
}

function buildBakerCart(m, g, r) {
  const [cx, cz] = P.BAKER, x0 = cx - 12, z0 = cz - 6;
  fill(m, x0, 3, z0, x0 + 24, 10, z0 + 11, (x, y, z) => (y === 9 ? pick(C.gold, r()) : z === z0 + 10 && y > 3 ? (((x - x0) >> 2) % 2 ? C.stripe[2][0] : C.stripe[2][1]) : pick(C.wood, r())), true);
  for (const wx of [x0 + 3, x0 + 20]) {
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * TAU;
      m.set(wx + Math.round(Math.cos(ang) * 3), 3 + Math.round(Math.sin(ang) * 3), z0 + 11, C.woodDark);
    }
    m.set(wx, 3, z0 + 11, C.gold[0]);
    line(m, [wx - 2, 1, z0 + 11], [wx + 2, 5, z0 + 11], C.wood[1]);
    line(m, [wx - 2, 5, z0 + 11], [wx + 2, 1, z0 + 11], C.wood[1]);
  }
  for (let y = 10; y < 18; y++) {
    const rad = y < 15 ? 4 : 18 - y;
    disc(m, x0 + 5, z0 + 5, y, y + 1, 0, rad + 0.4, (x, yy, z) => ((x + yy + z) % 3 === 0 ? 0x8a3a2e : 0xb85a3e));
  }
  fill(m, x0 + 4, 18, z0 + 4, x0 + 6, 21, z0 + 6, 0x5a4a4a);
  for (const [px, pz] of [[x0, z0], [x0 + 23, z0], [x0, z0 + 10], [x0 + 23, z0 + 10]]) line(m, [px, 10, pz], [px, 24, pz], C.woodDark);
  for (let x = x0 - 1; x < x0 + 25; x++)
    for (let z = z0 - 1; z < z0 + 12; z++) {
      const col = (((x - x0 + 1) / 3) | 0) % 2 ? C.stripe[2][1] : C.stripe[2][0], y = 25 + (Math.abs(z - (z0 + 5)) < 3 ? 1 : 0);
      m.set(x, y, z, col);
    }
  for (let x = x0 - 1; x < x0 + 25; x += 2) m.set(x, 24, z0 + 11, C.stripe[2][0]);
  line(m, [x0 + 21, 24, z0 + 4], [x0 + 21, 24, z0 + 8], C.gold[2]);
  m.set(x0 + 21, 23, z0 + 8, C.gold[2]);
  for (let i = 0; i < 4; i++) {
    const fx = x0 + 9 + i * 3;
    fill(m, fx, 10, z0 + 8, fx + 2, 11, z0 + 9, C.fishCake[i % 3]);
    m.set(fx + 2, 10, z0 + 8, C.fishCake[2]);
  }
}

function buildFountain(m, g, r) {
  const [fx, fz] = P.FOUNTAIN;
  disc(m, fx, fz, 0, 4, 8.5, 11.5, (x, y, z, d) => (y === 3 ? pick(C.stone, r()) : (Math.round(Math.atan2(z, x) * 4) % 2 ? C.stone[2] : C.stone[0])));
  disc(m, fx, fz, 0, 1, 0, 8.5, C.waterDeep);
  disc(m, fx, fz, 1, 7, 0, 2.2, () => pick(C.stone, r()));
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    for (let j = 0; j < 3; j++) m.set(fx + Math.round(Math.cos(a) * (2 + j)), 7 + (j > 1 ? 1 : 0), fz + Math.round(Math.sin(a) * (2 + j)), j === 2 ? 0xffc0d8 : 0xff7ab0);
  }
  fill(m, fx - 1, 7, fz - 1, fx + 1, 30, fz + 1, (x, y) => (y % 4 < 2 ? C.gold[0] : C.red[0]));
  for (let y = 30; y < 37; y++) disc(g, fx, fz, y, y + 1, 0, y === 30 || y === 36 ? 1.6 : y === 31 || y === 35 ? 2.8 : 3.4, y === 30 || y === 36 ? 0x6a3020 : y % 2 ? 0xff8ab0 : 0xffb0c8);
  m.set(fx, 37, fz, C.gold[1]);
  m.set(fx, 38, fz, C.gold[1]);
  for (const [bx, bz, rot] of [[fx - 26, fz - 6, 0], [fx + 26, fz - 6, 0]]) {
    fill(m, bx - 5, 3, bz - 1, bx + 5, 4, bz + 2, () => pick(C.wood, r()));
    for (const lx of [bx - 4, bx + 3]) fill(m, lx, 0, bz - 1, lx + 1, 3, bz + 2, C.woodDark);
    fill(m, bx - 5, 4, bz - 1, bx + 5, 7, bz, () => pick(C.wood, r()));
  }
}

function buildCushion(m, r) {
  disc(m, P.BISCUIT[0], P.BISCUIT[1], 0, 1, 0, 7.2, (x, y, z, d) => (d > 6.3 ? C.gold[2] : (x + z) % 3 === 0 ? 0xf09ab8 : 0xe880a8));
  for (const [dx, dz] of [[-6, -6], [6, -6], [-6, 6], [6, 6]]) m.set(P.BISCUIT[0] + dx, 1, P.BISCUIT[1] + dz, C.gold[1]);
}

function buildTockPost(m, g) {
  const [tx, tz] = P.TOCK;
  fill(m, tx - 2, 0, tz - 2, tx + 2, 1, tz + 2, C.stoneDark);
  fill(m, tx - 1, 1, tz - 1, tx + 1, 19, tz + 1, (x, y) => (y % 6 === 0 ? C.gold[2] : 0x2a2440));
  lantern(g, tx, 19, tz, 0xffd080, 5);
  fill(m, tx - 3, 24, tz - 3, tx + 3, 25, tz + 3, 0x2a2440);
}

function buildDecor(m, r) {
  const crate = (x, z, s, col) => fill(m, x, 0, z, x + s, s, z + s, (xx, y, zz) => (y === s - 1 || xx === x || xx === x + s - 1 ? C.woodDark : col), true);
  crate(46, 112, 5, C.wood[1]);
  crate(47, 112, 4, C.wood[0]);
  crate(186, 110, 5, C.wood[3]);
  crate(230, 140, 4, C.wood[1]);
  crate(100, 140, 4, C.wood[0]);
  const barrel = (x, z) => disc(m, x, z, 0, 6, 0, 2.6, (xx, y) => (y === 1 || y === 4 ? C.metal[0] : pick(C.wood, r())));
  barrel(56, 140);
  barrel(184, 140);
  barrel(8, 104);
  const tree = (x, z, h) => {
    fill(m, x, 0, z, x + 2, h, z + 2, (xx, y) => pick(C.wood, r()));
  };
  tree(14, 22, 16);
  tree(224, 26, 14);
  tree(10, 62, 12);
  tree(80, 18, 12);
}

export function buildCanopies(r) {
  const s = new VoxelModel(1);
  for (const [x, z, h, rad] of [[15, 23, 16, 7], [225, 27, 14, 6], [11, 63, 12, 5], [81, 19, 12, 5]])
    for (let a = -rad; a <= rad; a++)
      for (let b = -rad; b <= rad; b++)
        for (let c = -rad; c <= rad; c++) {
          if (a * a + b * b * 1.3 + c * c > rad * rad + r() * 3) continue;
          s.set(x + a, h + rad + b, z + c, r() < 0.06 ? pick(C.bloom, r()) : pick(C.leaf, r()));
        }
  return s;
}

export function buildStatic(r) {
  const m = new VoxelModel(1), g = new VoxelModel(1);
  buildGate(m, g, r);
  buildPosts(m, r);
  buildWheelFrame(m, r);
  buildStage(m, g, r);
  buildFlowerStall(m, g, r);
  buildMothStall(m, g, r);
  buildBakerCart(m, g, r);
  buildFountain(m, g, r);
  buildCushion(m, r);
  buildTockPost(m, g);
  buildDecor(m, r);
  disc(m, P.CAROUSEL[0], P.CAROUSEL[1], 0, 2, 0, CAROUSEL_R + 1.5, (x, y, z, d) => (d > CAROUSEL_R ? (y === 1 ? C.gold[2] : pick(C.stone, r())) : C.stoneDark));
  return { m, g };
}

export function carouselModels(r) {
  const s = new VoxelModel(1), g = new VoxelModel(1), R = CAROUSEL_R - 1;
  disc(s, 0, 0, 2, 3, 0, R, (x, y, z, d) => {
    if (d > R - 1.2) return Math.round((Math.atan2(z, x) / TAU) * 32) % 2 ? C.gold[0] : C.red[0];
    return Math.round((Math.atan2(z, x) / TAU) * 12 + 12) % 2 ? C.woodLight : C.cream;
  });
  disc(s, 0, 0, 3, 6, 0, 4.2, () => pick(C.gold, r()));
  disc(s, 0, 0, 6, 28, 0, 3, (x, y, z) => (Math.round((Math.atan2(z, x) / TAU) * 8 + 8 + y * 0.15) % 2 ? C.red[1] : C.gold[1]));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4, px = Math.round(Math.cos(a) * 13), pz = Math.round(Math.sin(a) * 13);
    for (let y = 3; y < 28; y++) s.set(px, y, pz, y % 3 ? C.gold[0] : C.gold[1]);
  }
  for (let y = 28; y < 41; y++) {
    const rho = 22 - (y - 28) * 1.6;
    disc(s, 0, 0, y, y + 1, Math.max(0, rho - 2), rho, (x, yy, z) => {
      const sec = Math.floor(((Math.atan2(z, x) + Math.PI) / TAU) * 16);
      return yy === 28 ? C.gold[2] : sec % 2 ? C.stripe[0][0] : C.stripe[0][1];
    });
  }
  disc(s, 0, 0, 41, 44, 0, 1.8, C.gold[1]);
  for (let a = 0; a < 96; a++) {
    const ang = (a / 96) * TAU, x = Math.round(Math.cos(ang) * 21.5), z = Math.round(Math.sin(ang) * 21.5), sc = Math.floor((a / 96) * 24);
    const drop = 2 + Math.round(Math.abs(Math.sin((a / 96) * TAU * 12)) * 2);
    for (let y = 28 - drop; y < 28; y++) s.set(x, y, z, sc % 2 ? C.red[0] : C.gold[0]);
  }
  for (let a = 0; a < 32; a++) {
    const ang = (a / 32) * TAU;
    g.set(Math.round(Math.cos(ang) * 22.4), 27, Math.round(Math.sin(ang) * 22.4), a % 2 ? 0xfff0c0 : 0xffc070);
  }
  glyph(g, ["..#..", ".###.", "#####", ".###.", ".#.#."], -2, 44, 0, { "#": 0xfff0a0 });
  return { s, g };
}

const ANIMALS = [
  (m, c) => {
    ell(m, 0, 0, 0, 4.5, 2.6, 2.2, c);
    ell(m, 4.5, 3, 0, 1.6, 2.6, 1.4, c);
    ell(m, 6.2, 4.6, 0, 1.8, 1.2, 1.2, c);
    for (let y = 1; y < 6; y++) m.set(3 + (y >> 1), 2 + y, 0, C.cream);
    for (const [lx, lz] of [[-3, -1], [-3, 1], [3, -1], [3, 1]]) for (let y = -5; y < -1; y++) m.set(lx + (y < -3 ? (lx > 0 ? 1 : -1) : 0), y, lz, c);
    for (let i = 0; i < 4; i++) m.set(-5 - i, 1 - (i >> 1), 0, C.cream);
    fill(m, -1, 2, -2, 2, 3, 3, C.gold[0]);
    m.set(7, 5, 1, C.dark);
    m.set(7, 5, -1, C.dark);
  },
  (m, c) => {
    ell(m, 0, 0, 0, 4.8, 3.2, 1.8, c);
    for (let y = -3; y <= 3; y++) for (let x = -8; x < -5 + Math.abs(y) * 0.3; x++) if (Math.abs(y) > (x + 8) * 0.9 - 1) m.set(x, y, 0, 0xff9a3a);
    for (let x = -2; x < 2; x++) m.set(x, 4, 0, 0xff9a3a);
    m.set(3, 1, 2, C.white);
    m.set(3, 1, -2, C.white);
    m.set(4, 1, 2, C.dark);
    m.set(4, 1, -2, C.dark);
    for (let x = -3; x < 3; x += 2) m.set(x, 0, 2, 0xffe07a);
    fill(m, -1, 3, -1, 2, 4, 2, C.gold[0]);
  },
  (m, c) => {
    ell(m, 0, 0, 0, 4.2, 2.4, 2.4, c);
    for (let y = 1; y < 7; y++) m.set(3 + (y > 4 ? 1 : 0) - (y === 2 ? 1 : 0), 1 + y, 0, c);
    ell(m, 4.5, 8, 0, 1.4, 1.2, 1.1, c);
    m.set(6, 8, 0, 0xff9a3a);
    m.set(7, 8, 0, 0xff9a3a);
    m.set(5, 9, 1, C.dark);
    m.set(5, 9, -1, C.dark);
    m.set(4, 10, 0, C.gold[1]);
    for (let i = 0; i < 4; i++) for (let k = 0; k <= i; k++) { m.set(-1 + k - i, 2 + i, 2, C.white); m.set(-1 + k - i, 2 + i, -2, C.white); }
    m.set(-5, 1, 0, c);
    fill(m, -1, 2, -1, 2, 3, 2, C.gold[0]);
  },
  (m, c) => {
    ell(m, 0, 0, 0, 3.8, 2.6, 2.2, c);
    ell(m, 4, 2.6, 0, 2, 2, 1.8, c);
    for (let y = 4; y < 9; y++) {
      m.set(3, y, 1, c);
      m.set(4 - (y > 6 ? 1 : 0), y, -1, c);
      if (y < 8) m.set(3, y, 2, 0xffb8d8);
    }
    ell(m, -4.4, 0.6, 0, 1.2, 1.2, 1.2, C.white);
    for (const [lx, lz] of [[-2, -1], [-2, 1], [2, -1], [2, 1]]) for (let y = -4; y < -1; y++) m.set(lx, y, lz, c);
    m.set(6, 3, 1, C.dark);
    m.set(6, 3, -1, C.dark);
    m.set(6, 2, 0, 0xff8ab0);
    fill(m, -1, 2, -2, 2, 3, 3, C.gold[0]);
  },
];

function ell(m, cx, cy, cz, rx, ry, rz, c) {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
        const k = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
        if (k <= 1.05) m.set(x, y, z, c);
      }
}

export function animalModel(i) {
  const m = new VoxelModel(0.8);
  ANIMALS[i](m, C.animal[i]);
  return m;
}

export function doorModel(side, r) {
  const m = new VoxelModel(1), x0 = side < 0 ? 0 : -19, x1 = x0 + 19;
  for (let x = x0; x < x1; x++)
    for (let y = 0; y < 31; y++)
      for (let z = 0; z < 2; z++) {
        const edge = x === x0 || x === x1 - 1 || y === 0 || y === 30;
        m.set(x, y, z, edge ? pick(C.gold, r()) : (y % 8 === 3 && z === 1) ? C.gold[2] : pick(C.teal, r()));
      }
  const gx = side < 0 ? 12 : -16;
  glyph(m, NOTE_GLYPH, gx, 14, 2, { "#": C.gold[1] });
  const kx = side < 0 ? 17 : -18;
  m.set(kx, 14, 2, C.gold[0]);
  m.set(kx, 13, 2, C.gold[0]);
  m.set(kx, 15, 2, C.gold[0]);
  return m;
}

export function curtainModel(side) {
  const m = new VoxelModel(1);
  for (let i = 0; i < 17; i++) {
    const x = side < 0 ? i : -1 - i, fold = Math.sin(i * 0.95), dz = fold > 0.3 ? 1 : 0;
    for (let y = 0; y < 27; y++) {
      const c = y === 0 ? C.gold[1] : y === 1 && i % 2 ? C.gold[0] : fold > 0.3 ? C.velvet[1] : fold < -0.3 ? C.velvet[2] : C.velvet[0];
      m.set(x, y, dz, c);
      if (dz) m.set(x, y, 0, C.velvet[2]);
    }
  }
  return m;
}

export function puppetModel(kind) {
  const m = new VoxelModel(0.8), c = 0x2a1622;
  if (kind === 0) {
    ell(m, 0, 4, 0, 4, 3, 0.4, c);
    ell(m, 4, 7, 0, 2.2, 2, 0.4, c);
    m.set(3, 9, 0, c);
    m.set(5, 10, 0, c);
    m.set(5, 9, 0, c);
    m.set(3, 10, 0, c);
    for (let i = 0; i < 6; i++) m.set(-4 - (i >> 1), 4 + i, 0, c);
    for (const lx of [-2, 2]) for (let y = 0; y < 2; y++) m.set(lx, y, 0, c);
    for (let y = -6; y < 0; y++) m.set(0, y, 0, c);
  } else {
    ell(m, 0, 2, 0, 2.6, 1.8, 0.4, c);
    ell(m, 2.6, 3, 0, 1.2, 1.2, 0.4, c);
    m.set(2, 5, 0, c);
    m.set(3, 5, 0, c);
    for (let i = 0; i < 4; i++) m.set(-3 - i, 2 - (i >> 1), 0, c);
    for (let y = -6; y < 0; y++) m.set(0, y, 0, c);
    ell(m, -9, 2, 0, 1.5, 1.6, 0.4, c);
    for (let x = -13; x < -5; x++) { m.set(x, 1, 0, c); m.set(x, 3, 0, c); }
  }
  return m;
}

export function flapModel() {
  const m = new VoxelModel(1);
  fill(m, 0, -7, 0, 8, 0, 1, (x, y) => (x === 0 || x === 7 || y === -7 || y === -1 ? C.woodDark : pick(C.wood, (x * 7 + y * 3) % 10 / 10)));
  m.set(4, -4, 1, C.gold[0]);
  m.set(3, -4, 1, C.gold[0]);
  return m;
}

export function basketModel() {
  const m = new VoxelModel(1);
  disc(m, 0, 0, 0, 1, 0, 4.6, 0x8a5a32);
  disc(m, 0, 0, 1, 5, 3.6, 4.6, (x, y, z) => ((x + y + z) % 2 ? 0xc89a5a : 0x9a6a3a));
  disc(m, 0, 0, 5, 6, 3.6, 4.8, 0xb07a40);
  for (let i = -4; i <= 4; i++) m.set(i, 6 + Math.round(Math.sqrt(16 - Math.min(16, i * i)) * 0.9), 0, 0x6a4024);
  return m;
}

export function cylinderModel(r) {
  const m = new VoxelModel(0.5);
  for (let x = -16; x < 16; x++)
    for (let a = -7; a <= 7; a++)
      for (let b = -7; b <= 7; b++) {
        const d = Math.hypot(a, b), cap = x < -14 || x >= 14;
        if (d > (cap ? 7.2 : 6.2)) continue;
        if (d < (cap ? 0 : 5)) continue;
        let c = cap ? (Math.round(Math.atan2(b, a) * 3) % 2 ? 0x7a3446 : C.gold[2]) : pick(C.gold, r());
        m.set(x, a, b, c);
      }
  for (let i = 0; i < 46; i++) {
    const x = -13 + Math.floor(r() * 27), ang = r() * TAU;
    m.set(x, Math.round(Math.cos(ang) * 6.6), Math.round(Math.sin(ang) * 6.6), 0xfff2c0);
  }
  return m;
}

export function wheelModel(r) {
  const m = new VoxelModel(1);
  for (let x = -11; x <= 11; x++)
    for (let y = -11; y <= 11; y++) {
      const d = Math.hypot(x, y), ang = Math.atan2(y, x);
      if (d >= 8.6 && d < 10.6) {
        for (let z = -3; z < 3; z++) {
          const slat = d < 9.6 && z > -3 && z < 2;
          if (slat && Math.round(ang * 5) % 2) continue;
          m.set(x, y, z, z === -3 || z === 2 ? (Math.round(ang * 4) % 3 === 0 ? C.gold[0] : C.red[0]) : pick(C.wood, r()));
        }
      } else if (d < 8.6 && d > 1.5) {
        for (let k = 0; k < 6; k++) {
          const sa = (k / 6) * TAU, dist = Math.abs(Math.sin(ang - sa)) * d;
          if (dist < 0.7 && Math.cos(ang - sa) > 0) m.set(x, y, -3, C.woodDark);
        }
      } else if (d <= 1.5) m.set(x, y, -3, C.gold[1]);
    }
  return m;
}

export function padModel() {
  const m = new VoxelModel(1);
  disc(m, 0, 0, 0, 1, 0, 4.4, (x, y, z) => (Math.hypot(x, z + 1) < 1.6 || (Math.abs(x) === 2 && z === 2) || (x === 0 && z === 3) ? 0xf29aa0 : 0xd8c8e0));
  return m;
}

export function pegModel() {
  const m = new VoxelModel(1);
  fill(m, 0, 0, 0, 1, 1, 9, (x, y, z) => (z === 8 ? C.red[0] : C.woodLight));
  return m;
}

export function bellModel(i) {
  const m = new VoxelModel(0.8), c = C.bell[i], dark = [0xc83a3a, 0xe0a828, 0x3a84d0, 0x8a4ad0][i];
  m.set(0, 0, 0, C.vine[0]);
  m.set(0, -1, 0, C.vine[1]);
  const rad = [1.2, 2.2, 3, 3.4, 3.6, 3.6, 3.2];
  for (let j = 0; j < rad.length; j++) {
    const y = -2 - j, R = rad[j];
    for (let x = -4; x <= 4; x++)
      for (let z = -4; z <= 4; z++) {
        const d = Math.hypot(x, z);
        if (d > R || (j > 1 && d < R - 1.3)) continue;
        m.set(x, y, z, j === rad.length - 1 && (x + z) % 2 ? dark : j < 2 ? dark : c);
      }
  }
  for (const [x, z] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) m.set(x, -9, z, c);
  m.set(0, -7, 0, 0xfff2c0);
  m.set(0, -8, 0, 0xfff2c0);
  m.set(0, -9, 0, 0xffe07a);
  return m;
}

export function vineModel(r) {
  const cells = [], [rx, rz] = P.VINE;
  const push = (d, x, y, z, c) => cells.push([d, x, y, z, c]);
  for (const [bx, bz] of P.BELLS) {
    const len = Math.hypot(bx - rx, bz - rz), n = Math.ceil(len * 1.4);
    for (let i = 0; i <= n; i++) {
      const k = i / n, w = Math.sin(k * Math.PI * 3) * 3 * (1 - k);
      const nx = -(bz - rz) / len, nz = (bx - rx) / len;
      const x = Math.round(rx + (bx - rx) * k + nx * w), z = Math.round(rz + (bz - rz) * k + nz * w);
      push(k * len, x, 0, z, pick(C.vine, r()));
      if (i % 5 === 2) push(k * len + 1, x + (r() < 0.5 ? 1 : -1), 0, z + 1, pick(C.leaf, r()));
      if (i % 9 === 4) push(k * len + 1.5, x, 1, z, pick(C.bloom, r()));
    }
    for (let y = 1; y < 16; y++) {
      const a = y * 0.9, x = bx + (Math.cos(a) > 0 ? 1 : -2), z = bz + (Math.sin(a) > 0 ? 1 : -2);
      push(len + y, x, y, z, pick(C.vine, r()));
      if (y % 3 === 0) push(len + y + 0.5, x + (x > bx ? 1 : -1), y, z, pick(C.leaf, r()));
    }
    for (let z = bz; z < bz + 5; z++) push(len + 16 + (z - bz), bx, 17, z, pick(C.vine, r()));
    push(len + 21, bx + 1, 17, bz + 3, pick(C.leaf, r()));
    push(len + 21, bx - 1, 17, bz + 2, pick(C.leaf, r()));
  }
  cells.sort((a, b) => a[0] - b[0]);
  const m = new VoxelModel(1);
  for (const [, x, y, z, c] of cells) if (!m.has(x, y, z)) m.set(x, y, z, c);
  return m;
}

export function budModel() {
  const m = new VoxelModel(0.6);
  for (let y = 0; y < 6; y++) m.set(0, y, 0, C.leaf[2]);
  ell(m, 0, 7, 0, 1.4, 2, 1.4, 0x6a9a5a);
  m.set(0, 9, 0, 0x9ad8c8);
  m.set(1, 2, 0, C.leaf[0]);
  m.set(-1, 3, 0, C.leaf[1]);
  return m;
}

export function bloomModel() {
  const m = new VoxelModel(0.6);
  for (let y = 0; y < 7; y++) m.set(0, y, 0, C.leaf[2]);
  for (const [lx, ly] of [[1, 2], [2, 3], [-1, 3], [-2, 4]]) m.set(lx, ly, 0, C.leaf[0]);
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      const d = Math.hypot(x, z), a = Math.atan2(z, x), petal = 3 + Math.cos(a * 5) * 1.3;
      if (d > petal) continue;
      m.set(x, 8 + (d > 3 ? 1 : 0), z, d < 1.3 ? 0xffe07a : d < 2.4 ? 0xbfe6ff : 0xeaf6ff);
    }
  m.set(0, 9, 0, 0xfff2a0);
  return m;
}

export function flowerItem() {
  const m = new VoxelModel(0.45);
  for (let y = 0; y < 8; y++) m.set(0, y, 0, C.leaf[2]);
  m.set(1, 3, 0, C.leaf[0]);
  m.set(-1, 5, 0, C.leaf[1]);
  for (let x = -3; x <= 3; x++)
    for (let y = -3; y <= 3; y++) {
      const d = Math.hypot(x, y), a = Math.atan2(y, x), petal = 2.4 + Math.cos(a * 5) * 1;
      if (d > petal) continue;
      m.set(x, 11 + y, 0, d < 1.2 ? 0xffe07a : d < 2 ? 0xbfe6ff : 0xeaf6ff);
    }
  return m;
}

export function lampionItem() {
  const m = new VoxelModel(0.5);
  ell(m, 0, 0, 0, 4, 3, 2.4, 0xff8a3a);
  for (let x = -3; x <= 3; x += 2) for (let y = -2; y <= 2; y++) if (m.has(x, y, 2)) m.set(x, y, 2, 0xffc070);
  for (let y = -3; y <= 3; y++) for (let x = -7; x < -4 + Math.abs(y) * 0.4; x++) if (Math.abs(y) > (x + 7) - 1) m.set(x, y, 0, 0xff5a5a);
  m.set(3, 1, 2, 0x3a1a14);
  m.set(3, 1, -2, 0x3a1a14);
  for (let y = 3; y < 7; y++) m.set(0, y, 0, 0x5a3a24);
  return m;
}

export function cakeItem() {
  const m = new VoxelModel(0.45);
  ell(m, 0, 0, 0, 5, 3.4, 1.6, C.fishCake[0]);
  for (let y = -3; y <= 3; y++) for (let x = -9; x < -5 + Math.abs(y) * 0.3; x++) if (Math.abs(y) > (x + 9) * 0.9 - 1) m.set(x, y, 0, C.fishCake[2]);
  for (let x = -3; x <= 2; x += 2) for (let y = -2; y <= 2; y += 2) if (m.has(x, y, 1)) m.set(x, y, 2, C.fishCake[2]);
  m.set(3, 1, 2, 0x3a1a14);
  m.set(3, 1, -2, 0x3a1a14);
  return m;
}

export function dancerModel() {
  const m = new VoxelModel(0.5);
  for (let y = 0; y < 3; y++) m.set(0, y, 0, 0xf2c8a0);
  disc(m, 0, 0, 3, 4, 0, 3.2, 0xff9ac8);
  disc(m, 0, 0, 4, 5, 0, 2.2, 0xffb8d8);
  for (let y = 5; y < 9; y++) disc(m, 0, 0, y, y + 1, 0, 1.2, y < 7 ? 0xff7ab0 : 0xf2c8a0);
  disc(m, 0, 0, 9, 10, 0, 1.4, 0x6a3a2a);
  for (const sx of [-1, 1]) for (let i = 1; i < 4; i++) m.set(sx * i, 8 + (i > 2 ? 1 : 0), 0, 0xf2c8a0);
  for (const sx of [-1, 1]) for (let y = 6; y < 10; y++) m.set(sx * 2, y, -1, 0xd8f0ff);
  return m;
}
