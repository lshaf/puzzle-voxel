import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { RAK, TALL, TABLE, CHAIR, P, WIN } from "./layout.js";

function tallShelf(v, r) {
  const { x0, x1, z0, z1 } = TALL;
  const sh = () => pick(C.shelf, r()), dk = () => pick(C.shelfDark, r());
  v.fill(x0, 0, z0, x0 + 2, 80, z1, sh);
  v.fill(x1 - 2, 0, z0, x1, 80, z1, sh);
  v.fill(x0, 0, z0, x1, 80, z0 + 2, () => pick(C.wallDeep, r()));
  for (const y of [0, 18, 38, 58]) v.fill(x0, y, z0, x1, y + 2, z1, (i, j, k, w, h, d) => (k === d - 1 ? dk() : sh()));
  v.fill(x0, 0, z0, x1, 4, z1, (i, j, k, w, h, d) => (k === d - 1 ? dk() : sh()));
  v.fill(x0 - 2, 76, z0, x1 + 2, 80, z1 + 2, (i, j) => (j === 1 ? pick(C.gold, r()) : dk()));
  v.fill(x0 + 18, 80, z0 + 2, x1 - 18, 84, z0 + 6, () => pick(C.woodDark, r()));
  v.fill(x0 + 26, 84, z0 + 2, x1 - 26, 88, z0 + 6, () => pick(C.brass, r()));
  v.fill(196, 40, z0 + 2, 212, 58, z0 + 4, () => pick(C.velvet, r()));
  v.fill(194, 38, z0 + 2, 196, 58, z1, sh);
  v.fill(212, 38, z0 + 2, 214, 58, z1, sh);
  for (const [y0, y1] of [[4, 18], [20, 38], [40, 58], [60, 76]]) {
    let x = x0 + 2;
    while (x < x1 - 2) {
      const w = r() < 0.7 ? 2 : 4, hh = Math.min(y1 - y0 - 2, 8 + Math.floor(r() * 3) * 2), col = pick(C.books, r());
      if ((y0 === 40 && x >= 194 && x < 214) || (y0 === 60 && x >= 192 && x < 198) || r() < 0.06) {
        x += 2;
        continue;
      }
      v.fill(x, y0, z0 + 4, x + w, y0 + hh, z1 - 2, (i, j) => (j === hh / 2 - 2 && r() < 0.6 ? pick(C.gold, r()) : col));
      x += w;
    }
  }
  v.fill(x0 + 2, 64, z1, x1 - 2, 66, z1 + 2, () => pick(C.brass, r()));
  for (const x of [x0 + 4, (x0 + x1) / 2, x1 - 6]) v.fill(x, 62, z1, x + 2, 66, z1 + 2, () => pick(C.brassDark, r()));
}

function rak(v, r) {
  const { x0, x1, z0, z1, h } = RAK;
  const sh = () => pick(C.wood, r()), dk = () => pick(C.woodDark, r());
  v.fill(x0, 0, z0, x0 + 2, h, z1, sh);
  v.fill(x1 - 2, 0, z0, x1, h, z1, sh);
  v.fill(x0, 0, z0, x1, h, z0 + 2, dk);
  v.fill(x0, 0, z0, x1, 4, z1, (i, j, k, w, hh, d) => (j === 0 ? dk() : sh()));
  v.fill(x0, 10, z0, x1, 12, z1, sh);
  v.fill(x0, 26, z0, x1, 28, z1, sh);
  v.fill(x0 - 2, 34, z0, x1 + 2, 38, z1 + 2, (i, j) => (j === 0 ? pick(C.gold, r()) : dk()));
  v.fill(x0 + 2, 28, z1 - 2, 40, 34, z1, dk);
  v.fill(56, 28, z1 - 2, x1 - 2, 34, z1, dk);
  v.fill(33, 30, z1, 35, 32, z1 + 1, () => pick(C.brass, r()));
  v.fill(61, 30, z1, 63, 32, z1 + 1, () => pick(C.brass, r()));
  v.fill(40, 28, z0 + 2, 56, 34, z0 + 4, () => pick(C.wallDeep, r()));
  for (let i = 0; i < 5; i++) {
    const x = x0 + 4 + i * 8, col = pick(C.books, r());
    v.fill(x, 4, z0 + 4, x + 6, 6 + (i % 2) * 2, z1 - 2, col);
  }
}

function table(v, r) {
  const { x0, x1, z0, z1, h } = TABLE;
  const sh = () => pick(C.wood, r()), dk = () => pick(C.woodDark, r());
  v.fill(x0, h - 2, z0, x1, h, z1, (i, j, k, w, hh, d) => (i === 0 || i === w - 1 || k === 0 || k === d - 1 ? dk() : sh()));
  for (const [x, z] of [[x0 + 2, z0 + 2], [x1 - 4, z0 + 2], [x0 + 2, z1 - 4], [x1 - 4, z1 - 4]]) {
    v.fill(x, 0, z, x + 2, h - 2, z + 2, (i, j) => (j === 0 || j === 3 ? pick(C.brass, r()) : dk()));
  }
  v.fill(x0 + 4, 2, z0 + 10, x1 - 4, 4, z0 + 12, dk);
}

function chair(v, r) {
  const { x0, x1, z0, z1 } = CHAIR;
  const vel = () => pick(C.velvet, r()), hi = () => pick(C.velvetHi, r());
  v.fill(x0 + 4, 2, z0 + 6, x1 - 4, 8, z1, (i, j) => (j === 2 ? hi() : vel()));
  v.fill(x0 + 6, 8, z0 + 8, x1 - 6, 10, z1, () => pick(C.cushion, r()));
  for (let x = x0; x < x1; x += 2) {
    const k = (x - x0 - (x1 - x0) / 2) / ((x1 - x0) / 2), top = 30 - Math.round(k * k * 6);
    v.fill(x, 2, z0, x + 2, top, z0 + 6, (i, j, kk, w, hh) => ((j + Math.floor(x / 2)) % 5 === 0 && kk === 2 ? pick(C.gold, r()) : j === hh - 1 ? hi() : vel()));
  }
  for (const ax of [x0, x1 - 4]) {
    v.fill(ax, 2, z0, ax + 4, 14, z1, (i, j) => (j >= 10 ? hi() : vel()));
    v.fill(ax, 14, z1 - 4, ax + 4, 16, z1, hi);
  }
  for (const [x, z] of [[x0, z0], [x1 - 2, z0], [x0, z1 - 2], [x1 - 2, z1 - 2]]) v.fill(x, 0, z, x + 2, 2, z + 2, () => pick(C.brass, r()));
}

function candle(v, x, z, h, r, flames) {
  v.fill(x - 3, 0, z - 3, x + 3, 1, z + 3, () => pick(C.brassDark, r()));
  v.fill(x - 2, 1, z - 2, x + 2, 2, z + 2, () => pick(C.brass, r()));
  v.fill(x, 2, z, x + 1, h, z + 1, () => pick(C.brass, r()));
  v.fill(x - 1, h, z - 1, x + 2, h + 1, z + 2, () => pick(C.brass, r()));
  v.fill(x - 1, h + 1, z - 1, x + 1, h + 6, z + 1, () => pick(C.wax, r()));
  v.set(x + 1, h + 4, z - 1, C.wax[1]);
  flames.push([x, h + 7.4, z, 1]);
}

function pile(v, x, z, n, r, flames, lit) {
  let y = 0;
  for (let i = 0; i < n; i++) {
    const w = 12 - (i % 3) * 2 - Math.floor(r() * 2), d = 8 - (i % 2), th = 2 + (r() < 0.4 ? 1 : 0), ox = Math.floor((r() - 0.5) * 3), oz = Math.floor((r() - 0.5) * 2), col = pick(C.books, r());
    v.box(x - Math.floor(w / 2) + ox, y, z - Math.floor(d / 2) + oz, w, th, d, (i2, j, k) => (i2 === w - 1 || k === d - 1 ? (j === 1 ? pick(C.pages, r()) : col) : col));
    y += th;
  }
  if (lit) {
    v.box(x - 1, y, z - 1, 2, 4, 2, () => pick(C.wax, r()));
    flames.push([x, y + 5.4, z, 0.8]);
  }
}

function small(r, flames) {
  const v = new Vox(1);
  const [tx, tz] = P.TOCK;
  v.box(tx - 5, 0, tz - 4, 10, 2, 8, () => pick(C.brassDark, r()));
  v.box(tx - 3, 2, tz - 2, 6, 2, 4, () => pick(C.brass, r()));
  v.box(tx - 1, 4, tz - 1, 2, 24, 2, (i, j) => (j % 8 === 0 ? pick(C.brass, r()) : pick(C.woodDark, r())));
  v.box(tx - 7, 27, tz - 1, 14, 2, 3, () => pick(C.wood, r()));
  v.box(tx - 8, 27, tz - 1, 1, 3, 3, () => pick(C.brass, r()));
  v.box(tx + 7, 27, tz - 1, 1, 3, 3, () => pick(C.brass, r()));
  v.box(tx + 5, 22, tz, 1, 5, 1, () => pick(C.brassDark, r()));
  v.box(tx + 4, 19, tz - 1, 3, 3, 3, () => pick(C.brass, r()));
  flames.push([tx + 5.5, 20.5, tz + 0.5, 1.1]);
  for (const [x, z] of P.CANDLES) candle(v, x, z, 16 + Math.floor(r() * 5), r, flames);
  pile(v, 60, 152, 5, r, flames, true);
  pile(v, 150, 154, 4, r, flames, false);
  pile(v, 222, 64, 6, r, flames, true);
  pile(v, 26, 140, 3, r, flames, false);
  const top = TABLE.h;
  v.box(110, top, 112, 18, 1, 12, (i, j, k) => (i === 8 || i === 9 ? pick(C.shelfDark, r()) : (Math.sin(i * 0.9 + k * 0.6) + Math.sin(k * 1.3 - i * 0.4) > 0.6 ? pick(C.land, r()) : pick(C.pages, r()))));
  v.box(109, top, 111, 20, 1, 1, () => pick(C.books, 0.35));
  v.box(128, top, 106, 3, 3, 3, () => pick(C.glass, r()));
  v.box(129, top + 3, 107, 1, 6, 1, 0xf8f4ff);
  v.box(130, top + 6, 107, 1, 4, 1, 0xe8e4f0);
  v.box(94, top, 118, 4, 1, 4, () => pick(C.pages, r()));
  v.box(96, top, 120, 4, 1, 4, () => pick(C.pages, r()));
  v.box(118, top, 106, 2, 1, 2, () => pick(C.brass, r()));
  v.box(98, top, 108, 2, 4, 2, () => pick(C.wax, r()));
  flames.push([99, top + 5.4, 109, 0.8]);
  const sill = WIN.y - WIN.r;
  v.box(100, sill + 2, 6, 3, 2, 3, () => pick(C.brassDark, r()));
  for (let i = 0; i < 9; i++) v.box(101 + Math.floor(i * 0.4), sill + 4 + i, 7 + Math.floor(i * 0.3), 2, 2, 2, i > 6 ? pick(C.brass, r()) : pick(C.brassDark, r()));
  for (const x of [136, 146]) {
    v.box(x, sill + 2, 8, 4, 3, 4, () => pick(C.clay, r()));
    v.box(x + 1, sill + 5, 9, 2, 2, 2, () => pick(C.leaf, r()));
    v.box(x + 1, sill + 7, 9, 1, 1, 1, [0xff8ab0, 0xffd06a][x % 2]);
  }
  return v;
}

export function buildFurniture(r) {
  const flames = [];
  const big = new Vox(2);
  tallShelf(big, r);
  rak(big, r);
  table(big, r);
  chair(big, r);
  const sm = small(r, flames);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x140a04 });
  const bigMesh = big.mesh(mat, { cast: true, trim: {} });
  const smMesh = sm.mesh(mat, { cast: true, trim: {} });
  return { meshes: [bigMesh, smMesh], flames, mat };
}
