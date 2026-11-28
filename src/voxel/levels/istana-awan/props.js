import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, topAt } from "./layout.js";

function ring(m, cx, cz, rad, y0, y1, col, inner = 1.2) {
  for (let x = -rad - 1; x <= rad + 1; x++)
    for (let z = -rad - 1; z <= rad + 1; z++) {
      const d = Math.hypot(x, z);
      if (d > rad + 0.4 || d < rad - inner) continue;
      for (let y = y0; y < y1; y++) m.set(cx + x, y, cz + z, col(x, y, z));
    }
}

function star(m, cx, cy, cz, col, big = false) {
  const pts = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [1, -1], [-1, -1], [1, 1], [-1, 1]];
  if (big) pts.push([3, 0], [-3, 0], [0, 3], [0, -2], [2, -2], [-2, -2]);
  for (const [x, y] of pts) m.set(cx + x, cy + y, cz, Array.isArray(col) ? col[(x + y + 9) % col.length] : col);
  m.set(cx, cy, cz + 1, C.white);
  m.set(cx, cy, cz - 1, C.white);
}

export function buildProps() {
  const r = rng(321);
  const m = new Vox(1), glow = new Vox(1), sway = new Vox(1), deep = new Vox(1);
  const well = new Vox(1), pot = new Vox(1);

  const [wx, wz] = P.WELL;
  ring(well, wx, wz, 6, 0, 5, (x, y) => (y === 4 ? C.gold[(x & 1)] : y === 0 ? C.stoneShade[0] : pick(C.stone, r())), 1.6);
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) < 4.6) {
    const d = Math.hypot(x, z);
    deep.set(wx + x, -1, wz + z, d < 2 ? 0x6a5aa8 : d < 3.4 ? 0x8070c0 : 0x9a88d0);
  }
  for (const sx of [-6, 6]) well.box(wx + sx, 5, wz, 1, 10, 1, (i, j) => (j === 9 ? C.gold[2] : pick(C.wood, r())));
  for (let x = -8; x <= 8; x++) for (let k = 0; k < 4; k++) {
    well.set(wx + x, 15 + k, wz - 3 + k, k === 0 ? C.gold[1] : C.roof[(x + k) & 1]);
    well.set(wx + x, 15 + k, wz + 3 - k, k === 0 ? C.gold[1] : C.roof[(x + k + 1) & 1]);
  }
  for (let x = -8; x <= 8; x++) well.set(wx + x, 19, wz, C.gold[0]);
  well.box(wx - 5, 11, wz, 10, 1, 1, C.woodDark);
  well.box(wx - 1, 6, wz, 1, 5, 1, C.rope);
  well.box(wx + 6, 10, wz + 1, 1, 1, 3, C.goldDark);

  const [px, pz] = P.POT, pt = 2;
  for (let y = 0; y < 7; y++) {
    const rad = y < 1 ? 3 : y < 5 ? 3.6 + y * 0.25 : 4.8;
    ring(pot, px, pz, Math.round(rad), pt + y, pt + y + 1, (x, yy, z) => (y >= 5 ? C.gold[(x + z) & 1] : y === 2 ? C.pot[2] : (x + z + y) % 5 === 0 ? C.potDark : pick(C.pot, r())), 1.3);
  }
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < 4) pot.set(px + x, pt + 5, pz + z, pick(C.soil, r()));
  for (const [x, z] of [[-3, 4], [3, 4], [0, 5]]) pot.set(px + x, pt + 3, pz + z, C.star[x & 1 ? 0 : 1]);

  for (const [lx, lz] of P.LANTERNS) {
    const t = topAt(lx, lz) ?? 0;
    m.box(lx, t, lz, 1, 12, 1, (i, j) => (j === 0 ? C.gold[1] : j === 11 ? C.gold[2] : C.stone[j & 1 ? 1 : 3]));
    m.box(lx - 1, t + 11, lz, 3, 1, 1, C.gold[0]);
    star(glow, lx, t + 15, lz, C.star);
  }

  const [bx, bz] = P.BISCUIT;
  for (let x = -7; x <= 7; x++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x / 7, z / 5);
    if (d > 1) continue;
    const h = d > 0.8 ? 2 : 3;
    for (let y = 0; y < h; y++) m.set(bx + x, y, bz + z, y === h - 1 ? (Math.abs(x) + Math.abs(z)) % 4 === 0 ? C.roof[2] : C.roof[0] : C.roofDeep);
  }
  for (const [x, z] of [[-7, -4], [7, -4], [-7, 4], [7, 4]]) { m.set(bx + x, 1, bz + z, C.gold[2]); m.set(bx + x, 0, bz + z, C.gold[0]); }

  const fl = [[78, 110], [94, 146], [140, 112], [160, 136], [108, 116], [134, 146], [72, 126], [150, 98], [140, 40], [196, 50], [214, 44], [128, 62], [30, 138], [20, 124], [36, 54], [56, 30], [26, 40], [190, 64], [118, 150], [168, 116]];
  for (const [fx, fz] of fl) {
    const t = topAt(fx, fz) ?? 0;
    const col = pick([C.pink, C.lilac[0], C.mint, C.peach, C.star[1]], r());
    for (let i = 0; i < 3; i++) {
      const x = fx + Math.round((r() - 0.5) * 6), z = fz + Math.round((r() - 0.5) * 6), h = 2 + Math.floor(r() * 3);
      sway.box(x, t, z, 1, h, 1, C.leaf[i % 3]);
      sway.set(x, t + h, z, col);
      sway.set(x + 1, t + h, z, col);
      sway.set(x - 1, t + h, z, col);
      sway.set(x, t + h, z + 1, col);
      sway.set(x, t + h, z - 1, col);
      sway.set(x, t + h + 1, z, C.star[2]);
    }
  }
  return { m, glow, sway, deep, well, pot };
}

export function buildSheep() {
  const body = new Vox(0.8), head = new Vox(0.8);
  const r = rng(88);
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 7; y++) for (let z = -4; z <= 4; z++) {
    const d = (x / 5.4) ** 2 + ((y - 4) / 3.6) ** 2 + (z / 4.4) ** 2;
    if (d > 1 + (r() - 0.5) * 0.18) continue;
    if (y < 2 && d > 0.6) continue;
    body.set(x, y + 2, z, y < 3 ? C.woolShade : pick(C.wool, r()));
  }
  for (const [x, z] of [[-3, -2], [3, -2], [-3, 2], [3, 2]]) body.box(x, 0, z, 1, 3, 1, (i, j) => (j === 0 ? C.hoof : C.face));
  body.set(-6, 6, 0, C.wool[0]);
  body.set(-6, 7, 0, C.wool[1]);
  for (let x = 0; x <= 3; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) {
    if ((x === 3 && Math.abs(y) === 2) || (Math.abs(z) === 2 && Math.abs(y) === 2)) continue;
    head.set(x, y, z, C.face);
  }
  for (let z = -2; z <= 2; z++) for (let x = 0; x <= 2; x++) head.set(x, 3, z, pick(C.wool, r()));
  head.set(1, 4, 0, C.wool[0]);
  for (const z of [-3, 3]) { head.set(1, 1, z, C.faceLit); head.set(0, 1, z, C.face); }
  for (const z of [-1, 1]) { head.set(4, 1, z, C.ink); head.set(4, 0, z * 2, C.cheek); }
  head.set(4, -1, 0, C.faceLit);
  return { body: body.geometry(0.03), head: head.geometry(0.02) };
}

export function buildClapper() {
  const m = new Vox(0.8);
  m.box(0, 0, 0, 1, 9, 1, C.goldDark);
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) for (let z = -2; z <= 2; z++) if (x * x + y * y + z * z <= 5) m.set(x, y - 2, z, (x + y + z) & 1 ? C.bell[0] : C.bell[2]);
  m.box(-1, 9, 0, 3, 1, 1, C.gold[2]);
  m.set(0, 10, 0, C.gold[2]);
  m.set(0, -5, 0, C.goldLit);
  return m;
}

export function buildBean() {
  const m = new Vox(0.55);
  for (let x = -2; x <= 2; x++) for (let y = -3; y <= 3; y++) for (let z = -2; z <= 2; z++) {
    const bend = Math.round(Math.sin((y / 3) * 1.4) * 0.8);
    if ((x - bend) ** 2 / 4 + y * y / 10 + z * z / 4 > 1) continue;
    m.set(x, y, z, y > 1 ? 0xb4ffd8 : (x + y) & 1 ? 0x7ff0b8 : 0x96f6c8);
  }
  m.set(0, 4, 0, 0xffe68a);
  m.set(1, 4, 0, 0xfff2a0);
  return m;
}

export function buildRainCloud() {
  const m = new Vox(1.2);
  const r = rng(61);
  const blobs = [[0, 0, 0, 5], [-4, -0.5, 0, 3.6], [4, -0.5, 0.5, 3.8], [1, 2.5, 0, 3.4]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -6; x <= 6; x++) for (let y = -4; y <= 4; y++) for (let z = -4; z <= 4; z++) {
      if (x * x + y * y * 1.5 + z * z * 1.2 > rad * rad) continue;
      m.set(Math.round(cx + x), Math.round(cy + y), Math.round(cz + z), y + cy > 1 ? pick([0xe4dcf4, 0xece6fa], r()) : y + cy > -1 ? 0xcfc4ea : 0xb6aadc);
    }
  for (const x of [-2, 2]) { m.set(x, 0, 5, C.ink); m.set(x, 1, 5, null); }
  m.set(0, -1, 5, 0x8a6aa8);
  for (const x of [-3, 3]) m.set(x, -1, 5, C.cheek);
  return m;
}

export function buildKite(col, r) {
  const m = new Vox(0.9);
  for (let y = -6; y <= 6; y++) {
    const w = 6 - Math.abs(y) * (y > 0 ? 1 : 0.85);
    for (let x = -Math.round(w); x <= Math.round(w); x++) m.set(x, y, 0, (x > 0) !== (y > 0) ? col : 0xffffff);
  }
  for (let y = -6; y <= 6; y++) m.set(0, y, -1, C.woodDark);
  for (let x = -5; x <= 5; x++) m.set(x, 0, -1, C.woodDark);
  m.set(-1, 1, 1, C.ink); m.set(1, 1, 1, C.ink);
  return m;
}

export function buildBird() {
  const m = new Vox(0.85);
  for (let x = -3; x <= 3; x++) for (let y = -2; y <= 3; y++) for (let z = -2; z <= 2; z++) {
    if ((x / 3.4) ** 2 + ((y - 0.5) / 2.8) ** 2 + (z / 2.5) ** 2 > 1) continue;
    m.set(x, y, z, y > 1 ? 0xffffff : y > -1 ? 0xe4f2ff : 0xc8dcf8);
  }
  for (let z = -6; z <= 6; z++) if (Math.abs(z) > 2) for (let x = -1; x <= 1; x++) if (Math.abs(z) < 6 || x === 0) m.set(x, 2, z, Math.abs(z) > 4 ? 0xffd0e4 : 0xffffff);
  m.set(4, 1, 0, 0xffb060);
  m.set(3, 0, 2, C.cheek);
  m.set(3, 0, -2, C.cheek);
  m.set(5, 1, 0, 0xff9a40);
  m.set(3, 2, 1, C.ink);
  m.set(3, 2, -1, C.ink);
  m.set(-4, 2, 0, 0xffffff);
  m.set(-5, 3, 0, 0xffd0e4);
  return m.geometry(0.03);
}
