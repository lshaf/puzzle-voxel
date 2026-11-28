import { VoxelModel, pick } from "../../kit.js";
import { C } from "./palette.js";
import { groundY, channelDist, plazaTile } from "./ground.js";
import { P, POND, POOL, PALMS, FOUNT, DUNE, inEllipse, ridgeX } from "./layout.js";

function frond(can, r, tx, ty, tz, ang, len, droop, fam) {
  const dx = Math.cos(ang), dz = Math.sin(ang), px = -dz, pz = dx;
  for (let s = 1; s <= len; s++) {
    const k = s / len, x = tx + dx * s, z = tz + dz * s, y = ty + 1.2 + s * 0.55 - k * k * droop;
    const c = s > len - 2 ? fam[4] : pick(fam, r());
    can.set(Math.round(x), Math.round(y), Math.round(z), c);
    const w = k < 0.15 ? 0 : k > 0.85 ? 1 : 2;
    for (let q = 1; q <= w; q++)
      for (const sd of [-1, 1]) can.set(Math.round(x + px * q * sd), Math.round(y - q * 0.6), Math.round(z + pz * q * sd), q === 2 ? fam[3] : pick(fam, r()));
  }
}

export function palm(m, can, r, x, z, h, dir, fam = C.frond, k = 1) {
  const y0 = groundY(x, z);
  let ox = 0, oz = 0;
  for (let y = 0; y < h; y++) {
    const t = y / h;
    ox = dir * t * t * h * 0.28 * k;
    oz = Math.sin(t * 2.4) * 0.8;
    const bx = Math.round(x + ox), bz = Math.round(z + oz), ring = y % 2 === 0;
    m.box(bx, y0 + y, bz, 2, 1, 2, (i, j, kk) => (ring && (i + kk) % 2 === 0 ? C.barkRing : pick(C.bark, r())));
    if (y < 2) m.box(bx - 1, y0 + y, bz - 1, 4, 1, 4, (i, j, kk) => ((i === 0 || i === 3) && (kk === 0 || kk === 3) ? null : pick(C.bark, r())));
  }
  const tx = Math.round(x + ox) + 0.5, ty = y0 + h, tz = Math.round(z + oz) + 0.5;
  const n = 8 + Math.floor(r() * 2);
  for (let i = 0; i < n; i++) frond(can, r, tx, ty, tz, (i / n) * Math.PI * 2 + r() * 0.4, 9 + Math.floor(r() * 4), 6 + r() * 3, fam);
  can.box(Math.round(tx) - 1, ty, Math.round(tz) - 1, 3, 2, 3, (i, j) => (j ? fam[2] : fam[3]));
  for (let i = 0; i < 3; i++) {
    const a = r() * 6.28;
    can.box(Math.round(tx + Math.cos(a) * 2), ty - 2, Math.round(tz + Math.sin(a) * 2), 1, 2, 1, i & 1 ? C.gold[1] : 0xb0702e);
  }
  return [tx, ty, tz];
}

export function tallPalm(r) {
  const m = new VoxelModel(1), can = new VoxelModel(1), h = 24;
  for (let y = 0; y < h; y++) {
    const t = y / h, ox = Math.round(y * 0.62 + Math.sin(t * 3) * 1.2);
    m.box(ox - 1, y, -1, 2 + (y < 3 ? 1 : 0), 1, 2 + (y < 3 ? 1 : 0), (i, j, k) => (y % 2 === 0 && (i + k) % 2 === 0 ? C.barkRing : pick(C.bark, r())));
  }
  const tx = Math.round((h - 1) * 0.62) + 0.5, ty = h, tz = 0.5;
  for (let i = 0; i < 9; i++) frond(can, r, tx, ty, tz, (i / 9) * Math.PI * 2 + 0.2, 11 + (i % 3), 7, C.frond);
  can.box(Math.round(tx) - 1, ty, -1, 3, 2, 3, (i, j) => (j ? C.frond[2] : C.frond[3]));
  for (let i = 0; i < 4; i++) can.box(Math.round(tx) + (i & 1 ? 1 : -2), ty - 2 - (i >> 1), (i & 2 ? 1 : -2), 1, 2, 1, i & 1 ? C.gold[0] : 0xc0803a);
  return { m, can };
}

export function saplingModel(r) {
  const m = new VoxelModel(0.8);
  for (let y = 0; y < 5; y++) m.set(0, y, 0, y % 2 ? C.bark[0] : C.barkRing);
  m.box(-1, 0, -1, 3, 1, 3, C.sandDeep[1]);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3, dx = Math.cos(a), dz = Math.sin(a);
    for (let s = 1; s <= 4; s++) m.set(Math.round(dx * s), Math.round(5 + s * 0.4 - (s * s) / 5), Math.round(dz * s), s === 4 ? C.frond[4] : pick(C.frond, (s * 3 + i) / 9));
  }
  m.set(0, 5, 0, C.frond[2]);
  return m;
}

function inPondish(x, z, m) {
  return inEllipse(POND, x, z, m) || inEllipse(POOL, x, z, m);
}

export function buildFlora(r) {
  const m = new VoxelModel(1), can = new VoxelModel(1), sway = new VoxelModel(1), buds = new VoxelModel(1);
  for (const [x, z, h, dir] of PALMS) palm(m, can, r, x, z, h, dir);

  const reedAt = (x, z, n, hMax) => {
    for (let i = 0; i < n; i++) {
      const rx = Math.round(x + (r() - 0.5) * 5), rz = Math.round(z + (r() - 0.5) * 4), y0 = Math.max(-1, groundY(rx, rz)), h = 3 + Math.floor(r() * hMax);
      for (let y = 0; y < h; y++) sway.set(rx + (y > h * 0.6 && i & 1 ? 1 : 0), y0 + y, rz, pick(C.reed, r()));
      if (r() < 0.6) {
        sway.set(rx, y0 + h, rz, C.reedTop[0]);
        sway.set(rx, y0 + h + 1, rz, C.reedTop[1]);
      }
    }
  };
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, o = r() < 0.75 ? POND : POOL, k = 1.0 + r() * 0.12;
    const x = o.x + Math.cos(a) * o.rx * k, z = o.z + Math.sin(a) * o.rz * k;
    if (Math.hypot(x - P.SHORE[0], z - P.SHORE[1]) < 14 || channelDist(x, z) < 9 || Math.hypot(x - P.LILY[0][0], z - P.LILY[0][1]) < 10) continue;
    if (o === POOL && x > 178 && x < 190 && z < 126) continue;
    reedAt(x, z, 2 + Math.floor(r() * 4), 5);
  }
  for (let i = 0; i < 5; i++) reedAt(44 + r() * 10, 96 + r() * 6, 1, 3);

  for (let i = 0; i < 150; i++) {
    const x = 8 + Math.floor(r() * 224), z = 8 + Math.floor(r() * 146);
    if (inPondish(x, z, 3) || plazaTile(x, z) || channelDist(x, z) < 6 || Math.hypot(x - DUNE.x, z - DUNE.z) < DUNE.r + 2) continue;
    if (Math.hypot(x - P.RUG[0], z - P.RUG[1]) < 14 || Math.hypot(x - P.START[0], z - P.START[1]) < 10 || Math.hypot(x - P.SAPLING[0], z - P.SAPLING[1]) < 10) continue;
    if (Math.hypot(x - P.ARCH[0], z - P.ARCH[1]) < 16 || Math.hypot(x - P.PLATE[0], z - P.PLATE[1]) < 8) continue;
    if (Math.abs(x - ridgeX(z)) < 6 && z < 110) continue;
    const y0 = groundY(x, z), dry = r() < 0.45;
    const n = 2 + Math.floor(r() * 3);
    for (let j = 0; j < n; j++) {
      const ox = Math.round((r() - 0.5) * 3), oz = Math.round((r() - 0.5) * 2), h = 1 + Math.floor(r() * 3);
      for (let y = 0; y < h; y++) sway.set(x + ox, y0 + y, z + oz, dry ? pick(C.frondDry, r()) : pick(C.grass, r()));
    }
    if (i % 3 === 0) m.set(x + 2, y0, z + 1, pick(C.stoneDark, r()));
  }

  const [cx, cz] = P.CACTUS, cy = groundY(cx, cz);
  for (let y = 0; y < 14; y++) m.box(cx - 1, cy + y, cz - 1, 3, 1, 3, (i, j, k) => (y === 13 && (i !== 1 || k !== 1) ? null : (i + y) % 3 === 0 ? C.cactus[2] : (i === 1 && k === 1) ? C.cactus[0] : pick(C.cactus, r())));
  for (const [s, hy, len, up] of [[-1, 5, 3, 4], [1, 7, 3, 5]]) {
    for (let i = 1; i <= len; i++) m.box(cx + s * (1 + i), cy + hy, cz, 1, 2, 2, () => pick(C.cactus, r()));
    for (let y = 0; y < up; y++) m.box(cx + s * (1 + len), cy + hy + 2 + y, cz, 1 + (s > 0 ? 0 : 0), 1, 2, () => pick(C.cactus, r()));
  }
  for (let i = 0; i < 18; i++) m.set(cx + (i % 3) - 1 + (i & 1 ? 2 : -2), cy + 1 + Math.floor(i * 0.7), cz + 2, 0xf2ead0);

  const beds = [[100, 50], [148, 50], [112, 66], [138, 66], [80, 40], [166, 32]];
  const bloom = new VoxelModel(1);
  for (const [bx, bz] of beds)
    for (let i = 0; i < 5; i++) {
      const x = Math.round(bx + (r() - 0.5) * 9), z = Math.round(bz + (r() - 0.5) * 6), y0 = groundY(x, z);
      if (Math.hypot(x - FOUNT.x, z - FOUNT.z) < 17 || channelDist(x, z) < 4) continue;
      buds.set(x, y0, z, C.frond[1]);
      buds.set(x, y0 + 1, z, C.frond[2]);
      buds.set(x, y0 + 2, z, C.frond[0]);
      const k = i % 3;
      for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) bloom.set(x + a, y0 + 3, z + b, C.flower[k]);
      bloom.set(x, y0 + 3, z, C.flowerCore);
      bloom.set(x, y0 + 4, z, C.flower[0]);
    }
  for (const [x, z] of [[150, 118], [146, 132], [136, 120]]) {
    const y0 = groundY(x, z);
    for (let y = 0; y < 2; y++) sway.set(x, y0 + y, z, pick(C.grass, r()));
  }
  return { m, can, sway, buds, bloom };
}

export function lilyModels() {
  const bud = new VoxelModel(0.7), pad = new VoxelModel(0.7), flower = new VoxelModel(0.7);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) < 2.3) bud.set(a, 0, b, C.lilyPad[1]);
  for (let y = 1; y < 4; y++) for (let a = -1; a <= 0; a++) for (let b = -1; b <= 0; b++) bud.set(a, y, b, y === 3 ? C.lilyBud[0] : y === 2 ? C.lilyBud[1] : C.lilyPad[0]);
  bud.set(0, 4, 0, C.lilyGlow[0]);
  for (let a = -7; a <= 7; a++)
    for (let b = -7; b <= 7; b++) {
      const d = Math.hypot(a, b);
      if (d > 7.2 || (a > 0 && Math.abs(b) <= Math.max(0, a * 0.35))) continue;
      pad.set(a, 0, b, d > 6 ? C.lilyPad[2] : (a + b) % 5 === 0 ? C.lilyPad[0] : C.lilyPad[1]);
    }
  for (const [a, b] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
    flower.set(a - 2, 1, b, C.lilyBud[0]);
    flower.set(Math.round(a * 1.5) - 2, 2, Math.round(b * 1.5), C.lilyGlow[0]);
  }
  flower.set(-2, 1, 0, C.flowerCore);
  flower.set(-2, 2, 0, C.lilyGlow[1]);
  return { bud, pad, flower };
}

export function cactusFlower() {
  const m = new VoxelModel(0.8);
  for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) m.set(a, 0, b, C.cactusFlower);
  m.set(0, 0, 0, C.flowerCore);
  m.set(0, 1, 0, C.pink);
  return m;
}
