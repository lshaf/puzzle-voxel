import * as THREE from "three";
import { pick, windMaterial } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { HOUSE, LADDER, CLOCK, P } from "./layout.js";

export const lambert = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x140a04 });
export const basic = (k = 1) => {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.color.setScalar(k);
  return m;
};
const mesh = (v, mat = lambert, cast = false, jitter = 0.06) => v.mesh(mat, { cast, receive: true, jitter });

export function buildHouse(r, flames) {
  const { x0, x1, z0, z1, h, door0, door1, ridge } = HOUSE;
  const g = new THREE.Group();
  const w = new Vox(1), win = new Vox(1);
  const spineCol = (i) => C.books[(i * 7 + 3) % C.books.length];
  for (let x = x0; x < x1; x += 4) {
    const col = spineCol(x), hh = h - (x % 8 === 2 ? 1 : 0);
    w.box(x, 0, z0, 4, hh, 4, (i, j, k) => (j === hh - 1 && k > 0 && k < 3 ? pick(C.pages, r()) : (j === 3 || j === hh - 3) && k === 0 ? pick(C.gold, r()) : col));
  }
  for (let z = z0 + 4; z < z1 - 4; z += 4) {
    for (const sx of [x0, x1 - 4]) {
      const col = spineCol(z + sx), hh = h - (z % 8 === 0 ? 1 : 0);
      w.box(sx, 0, z, 4, hh, 4, (i, j, k) => (j === hh - 1 && i > 0 && i < 3 ? pick(C.pages, r()) : (j === 4) && (sx === x0 ? i === 0 : i === 3) ? pick(C.gold, r()) : col));
    }
  }
  for (let y = 0; y < h - 4; y += 2) {
    const col = spineCol(y + 5), shift = (y / 2) % 2;
    w.box(x0, y, z1 - 4, door0 - x0, 2, 4, (i, j, k) => (i === 0 || i === door0 - x0 - 1 ? pick(C.pages, r()) : k === 3 && (i + shift) % 9 === 4 ? pick(C.gold, r()) : col));
    const col2 = spineCol(y + 9);
    w.box(door1, y, z1 - 4, x1 - door1, 2, 4, (i, j, k) => (i === 0 || i === x1 - door1 - 1 ? pick(C.pages, r()) : k === 3 && (i + shift) % 9 === 5 ? pick(C.gold, r()) : col2));
  }
  w.box(door0 - 1, 0, z1 - 4, 1, 9, 5, () => pick(C.wood, r()));
  w.box(door1, 0, z1 - 4, 1, 9, 5, () => pick(C.wood, r()));
  w.box(door0 - 1, 9, z1 - 4, door1 - door0 + 2, 1, 5, () => pick(C.wood, r()));
  w.box(door0, 0, z1 - 1, 2, 7, 1, () => pick(C.woodDark, r()));
  w.box(door0 + 1, 3, z1, 1, 1, 1, pick(C.brass, 0.5));
  w.box(door0 + 2, 10, z1, 2, 1, 1, () => pick(C.brassDark, r()));
  win.box(door0 + 2, 11, z1, 2, 2, 1, 0xffd27a);
  w.box(door0 - 2, 0, z1, door1 - door0 + 4, 1, 4, (i, j, k) => ((i + k) % 2 ? pick(C.rug, r()) : pick(C.rugGold, r())));
  for (const wx of [28, 56]) {
    w.box(wx - 1, 3, z1, 6, 1, 1, () => pick(C.wood, r()));
    w.box(wx, 4, z1, 4, 3, 1, () => pick(C.woodDark, r()));
    win.box(wx, 4, z1, 4, 3, 1, (i, j) => (i === 2 || j === 1 ? 0xd89a40 : 0xffd27a));
    w.box(wx - 1, 7, z1, 6, 1, 1, () => pick(C.wood, r()));
  }
  w.box(x0 + 4, 0, z0 + 4, x1 - x0 - 8, 1, z1 - z0 - 8, (i, j, k) => ((i + k) % 2 ? pick(C.rugTeal, r()) : pick(C.rugCream, r())));
  w.box(x0 + 5, 1, z0 + 5, 12, 3, 7, (i, j, k) => (j === 2 ? (k < 2 ? pick(C.pages, r()) : pick(C.rug, r())) : pick(C.woodDark, r())));
  const [rx, rz] = P.RIDDLE;
  w.box(rx - 1, 1, rz - 1, 2, 6, 2, () => pick(C.wood, r()));
  w.box(rx - 5, 7, rz - 3, 10, 1, 6, () => pick(C.woodDark, r()));
  w.box(x1 - 10, 1, z0 + 6, 3, 4, 3, () => pick(C.wax, r()));
  flames.push([x1 - 8.5, 6.4, z0 + 7.5, 0.7]);
  w.box(x1 - 12, 1, z1 - 12, 6, 2, 5, () => pick(C.books, 0.1));
  w.box(x1 - 11, 3, z1 - 11, 5, 2, 4, () => pick(C.books, 0.6));
  const walls = mesh(w, lambert, false);
  const windows = mesh(win, basic(1.3), false);
  const page = new Vox(1);
  const SQ = [C.blue, C.yellow, C.red, C.green];
  page.box(rx - 5, 8, rz - 3, 11, 1, 6, (i, j, k) => (i % 3 !== 2 && k >= 1 && k <= 4 ? SQ[Math.floor(i / 3)] : 0xfff2d8));
  const pageMat = basic(0.25);
  const pageMesh = mesh(page, pageMat, false, 0.02);

  const roof = new THREE.Group();
  const rv = new Vox(1), mid = (z0 + z1) / 2;
  const leather = [0x1f5a6a, 0x24687a, 0x1a4e5e];
  for (let z = z0 - 4; z < z1 + 1; z++) {
    const y = Math.round(ridge - Math.abs(z + 0.5 - mid) * ((ridge - h) / ((z1 - z0) / 2 + 2)));
    for (let x = x0 - 4; x < x1 + 4; x++) {
      const edge = x === x0 - 4 || x === x1 + 3, eave = z === z0 - 4 || z === z1;
      const band = (x - x0 + 4) % 12 === 0;
      rv.set(x, y, z, edge || eave ? pick(C.woodDark, r()) : band ? pick(C.gold, r()) : pick(leather, r()));
      rv.set(x, y - 1, z, edge || eave ? pick(C.woodDark, r()) : pick(C.pages, r()));
      if (!edge && !eave) rv.set(x, y - 2, z, pick(C.pages, r()));
    }
  }
  for (let x = x0 - 4; x < x1 + 4; x++) rv.set(x, ridge + 1, Math.floor(mid), pick(C.woodDark, r()));
  rv.box(x1 - 14, ridge - 9, z0 + 8, 3, 10, 3, (i, j) => (j > 7 ? pick(C.gold, r()) : j % 3 === 0 ? 0xe84a3a : 0xf0c040));
  const roofMesh = mesh(rv, lambert, true);
  roof.add(roofMesh);
  g.add(walls, windows, pageMesh, roof);
  return { group: g, roof, pageMat, smoke: [x1 - 12.5, ridge + 3, z0 + 9.5] };
}

export function buildSpine(color, r) {
  const g = new THREE.Group();
  const v = new Vox(1), [a, b] = C.spine[color];
  v.box(0, 0, 0, 7, 14, 8, (i, j, k) => {
    if (k === 7 && (j === 2 || j === 11)) return pick(C.gold, r());
    if (k === 7 && j >= 5 && j <= 8 && i >= 2 && i <= 4) return C[color];
    if (j === 13 && k < 7 && i > 0 && i < 6) return pick(C.pages, r());
    return i === 0 || i === 6 ? b : a;
  });
  const m = mesh(v, lambert, false);
  m.position.set(-3.5, 0, -8);
  g.add(m);
  return g;
}

export function buildDrawer(r) {
  const g = new THREE.Group();
  const v = new Vox(1);
  v.box(-8, 0, -10, 16, 6, 10, (i, j, k) => {
    if (k === 9) return j === 0 || j === 5 || i === 0 || i === 15 ? pick(C.gold, r()) : pick(C.woodDark, r());
    if (j === 0 || i === 0 || i === 15 || k === 0) return pick(C.wood, r());
    return null;
  });
  v.box(-1, 2, 0, 2, 2, 1, pick(C.brass, 0.4));
  for (let i = -6; i < 6; i++) for (let k = -8; k < -1; k++) v.set(i, 1, k, pick(C.velvet, r()));
  g.add(mesh(v, lambert, false));
  return g;
}

export function buildBookmark(color) {
  const g = new THREE.Group();
  const v = new Vox(1), c = C.mark[color];
  v.box(-1, 0, 0, 2, 10, 1, (i, j) => (j === 9 ? 0xffe08a : (j + i) % 4 === 0 ? new THREE.Color(c).multiplyScalar(0.8).getHex() : c));
  v.set(-1, -1, 0, 0xffd06a);
  v.set(0, -2, 0, 0xffd06a);
  v.set(-1, -3, 0, 0xffe08a);
  const m = mesh(v, basic(1.25), false, 0.02);
  m.position.set(0, 0, -0.5);
  g.add(m);
  return g;
}

export function buildLadder(r) {
  const g = new THREE.Group();
  const v = new Vox(1), H = LADDER.top, dz = LADDER.z0 - LADDER.z1, half = LADDER.w / 2;
  for (let y = 0; y < H; y++) {
    const z = -Math.round((y / H) * dz);
    for (const sx of [-half, half - 2]) v.box(sx, y, z - 1, 2, 1, 2, () => (y % 12 === 0 ? pick(C.brass, r()) : pick(C.ladder, r())));
    if (y % 6 === 4) v.box(-half + 2, y, z - 1, LADDER.w - 4, 1, 1, () => pick(C.ladder, r()));
  }
  const tz = -dz;
  for (const sx of [-half, half - 2]) {
    v.box(sx, H, tz - 2, 2, 3, 1, () => pick(C.brassDark, r()));
    v.box(sx, H + 2, tz - 3, 2, 2, 2, () => pick(C.brass, r()));
    v.box(sx - 1, 0, -2, 4, 1, 3, () => pick(C.brassDark, r()));
  }
  g.add(mesh(v, lambert, true));
  return g;
}

export function buildTallBits(r) {
  const lever = new THREE.Group(), lv = new Vox(1);
  lv.box(0, 0, -8, 4, 14, 8, (i, j, k) => (k === 7 && (j === 2 || j === 11) ? pick(C.gold, r()) : k === 7 && j === 6 && i > 0 && i < 3 ? 0xffd06a : 0xa82a3a));
  lever.add(mesh(lv, lambert, false));
  const panel = new THREE.Group(), pv = new Vox(1);
  for (let x = 0; x < 16; x += 2) {
    const col = C.books[(x * 5 + 1) % C.books.length];
    pv.box(x, 0, 0, 2, 18, 2, (i, j, k) => (k === 1 && (j === 3 || j === 14) ? pick(C.gold, r()) : col));
  }
  pv.box(1, 7, 2, 1, 3, 1, pick(C.brass, 0.6));
  const pm = mesh(pv, lambert, false);
  pm.position.set(-16, 0, -1);
  panel.add(pm);
  const box = new THREE.Group(), bv = new Vox(1);
  bv.box(-6, 0, -3, 12, 6, 7, (i, j, k) => (j === 0 || j === 5 || i === 0 || i === 11 ? pick(C.gold, r()) : (i + j) % 4 === 0 && k === 6 ? 0xff8ab0 : pick(C.woodDark, r())));
  bv.box(-1, 2, 4, 2, 2, 1, pick(C.brass, 0.3));
  bv.box(6, 2, 0, 1, 1, 1, pick(C.brass, 0.5));
  bv.box(7, 1, 0, 1, 3, 1, pick(C.brass, 0.5));
  box.add(mesh(bv, lambert, false));
  const lid = new THREE.Group(), ldv = new Vox(1);
  ldv.box(-6, 0, 0, 12, 2, 7, (i, j, k) => (j === 1 && (i + k) % 3 === 0 ? 0xffe08a : pick(C.gold, r())));
  const lm = mesh(ldv, lambert, false);
  lm.position.z = -7;
  lid.add(lm);
  lid.position.set(0, 6, 4);
  box.add(lid);
  const dancer = new THREE.Group(), dv = new Vox(1);
  dv.box(-1, 0, -1, 2, 1, 2, 0xfff2a0);
  dv.box(-2, 1, 0, 4, 1, 1, 0xfff2a0);
  dv.box(0, 1, -2, 1, 1, 4, 0xfff2a0);
  dv.box(0, 2, 0, 1, 2, 1, 0xffd06a);
  const dm = mesh(dv, basic(1.6), false, 0);
  dm.position.set(-0.5, 0, -0.5);
  dancer.add(dm);
  dancer.position.set(0, 4, 0);
  dancer.scale.setScalar(0.001);
  box.add(dancer);
  return { lever, panel, box, lid, dancer };
}

export function buildChandelier(r, flameMat) {
  const g = new THREE.Group();
  const v = new Vox(1), f = new Vox(1), R = 11;
  for (let a = 0; a < 64; a++) {
    const t = (a / 64) * Math.PI * 2, x = Math.round(Math.cos(t) * R), z = Math.round(Math.sin(t) * R);
    v.set(x, 0, z, pick(C.brass, r()));
    v.set(x, -1, z, pick(C.brassDark, r()));
  }
  for (let i = 0; i < 6; i++) {
    const t = (i / 6) * Math.PI * 2, x = Math.round(Math.cos(t) * R), z = Math.round(Math.sin(t) * R);
    v.box(x - 1, 1, z - 1, 3, 1, 3, () => pick(C.brass, r()));
    v.box(x, 2, z, 1, 4, 1, () => pick(C.wax, r()));
    f.box(x, 6, z, 1, 2, 1, i % 2 ? 0xffd27a : 0xffb050);
    for (let k = 1; k < R; k += 2) v.set(Math.round(Math.cos(t) * k), Math.round(k * 0.9), Math.round(Math.sin(t) * k), pick(C.brassDark, r()));
  }
  v.box(-2, 8, -2, 4, 4, 4, () => pick(C.brass, r()));
  v.box(-1, 4, -1, 2, 4, 2, () => pick(C.brassDark, r()));
  for (let y = 12; y < 74; y++) v.set(0, y, 0, y % 2 ? pick(C.brassDark, r()) : pick(C.brass, r()));
  v.box(-1, -4, -1, 2, 3, 2, () => pick(C.brass, r()));
  const body = mesh(v, lambert, true);
  const fm = new THREE.Mesh(f.geometry(0), flameMat);
  for (const m of [body, fm]) m.position.y = -74;
  g.add(body, fm);
  return g;
}

export function buildPot(r) {
  const g = new THREE.Group();
  const v = new Vox(1);
  for (let y = 0; y < 10; y++) {
    const rr = y < 2 ? 4.5 : y > 7 ? 6.5 : 5 + y * 0.12;
    for (let x = -7; x <= 7; x++)
      for (let z = -7; z <= 7; z++) {
        const d = Math.hypot(x, z);
        if (d <= rr && (d > rr - 1.6 || y === 0)) v.set(x, y, z, y === 8 ? pick(C.gold, r()) : y === 4 && (x + z) % 3 === 0 ? 0xf0dcb0 : pick(C.clay, r()));
      }
  }
  const sv = new Vox(1);
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z) <= 5.2) sv.set(x, 8, z, pick(C.soil, r()));
  sv.box(0, 9, 0, 1, 2, 1, 0x6aa84a);
  sv.set(1, 10, 0, 0x8ac85a);
  const soilMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  g.add(mesh(v, lambert, true), mesh(sv, soilMat, false));
  return { group: g, soilMat };
}

export function buildTree(r) {
  const g = new THREE.Group();
  const tv = new Vox(1), lv = new Vox(1);
  const tips = [];
  for (let y = 0; y < 34; y++) {
    const ox = Math.round(Math.sin(y * 0.22) * 1.6), oz = Math.round(Math.cos(y * 0.18) * 1.2), w = y < 6 ? 3 : 2;
    tv.box(ox - 1, y, oz - 1, w, 1, w, () => pick(C.woodDark, r()));
    if (y > 10 && y % 6 === 0) {
      const a = y * 1.7, len = 7 + (y % 4);
      for (let k = 1; k < len; k++) tv.set(ox + Math.round(Math.cos(a) * k), y + Math.round(k * 0.5), oz + Math.round(Math.sin(a) * k * 0.6), pick(C.wood, r()));
      tips.push([ox + Math.round(Math.cos(a) * len), y + Math.round(len * 0.5), oz + Math.round(Math.sin(a) * len * 0.6)]);
    }
  }
  tips.push([1, 36, 0]);
  for (const [cx, cy, cz] of tips)
    for (let i = 0; i < 26; i++) {
      const x = cx + Math.round((r() - 0.5) * 10), y = cy + Math.round((r() - 0.5) * 6), z = cz + Math.round((r() - 0.5) * 8);
      lv.box(x, y, z, 2, 1, 2, (i2, j, k) => (r() < 0.5 ? pick(C.paperLeaf, r()) : pick(C.leaf, r())));
      if (r() < 0.25) lv.set(x, y + 1, z, 0xffd06a);
    }
  const trunk = mesh(tv, lambert, true);
  const leaves = lv.mesh(windMaterial(0.03, 10), { cast: true, receive: true });
  g.add(trunk, leaves);
  return { group: g, top: new THREE.Vector3(1, 42, 1) };
}

export function buildJug(r) {
  const g = new THREE.Group();
  const v = new Vox(1);
  for (let y = 0; y < 11; y++) {
    const rr = y < 7 ? 3 + Math.sin((y / 7) * Math.PI) * 1.4 : 2 + (y - 7) * 0.2;
    for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) if (Math.hypot(x, z) <= rr) v.set(x, y, z, y === 3 ? 0xf0f4ff : y === 10 ? pick(C.water, r()) : pick(C.jug, r()));
  }
  v.box(4, 3, 0, 1, 6, 1, pick(C.jug, 0.3));
  v.box(3, 8, 0, 2, 1, 1, pick(C.jug, 0.3));
  v.box(-4, 9, 0, 2, 1, 1, pick(C.jug, 0.6));
  g.add(mesh(v, lambert, false));
  return g;
}

export function buildGlobe(r) {
  const g = new THREE.Group(), v = new Vox(1);
  v.box(-4, 0, -4, 8, 1, 8, () => pick(C.brassDark, r()));
  v.box(-1, 1, -1, 2, 5, 2, () => pick(C.woodDark, r()));
  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 1.3 - Math.PI * 0.15;
    v.set(Math.round(Math.cos(t) * 9), Math.round(14 + Math.sin(t) * 9) - 0, 0, pick(C.brass, r()));
  }
  const sv = new Vox(1);
  for (let x = -7; x <= 7; x++)
    for (let y = -7; y <= 7; y++)
      for (let z = -7; z <= 7; z++) {
        const d = Math.hypot(x, y, z);
        if (d > 7.2 || d < 5.6) continue;
        const lon = Math.atan2(z, x), lat = y / 7;
        const land = Math.sin(lon * 3 + lat * 2) + Math.sin(lon * 5 - lat * 4) * 0.6 > 0.7 || Math.abs(lat) > 0.86;
        sv.set(x, y, z, Math.abs(lat) > 0.86 ? 0xf4f8ff : land ? pick(C.land, r()) : pick(C.ocean, r()));
      }
  const sphere = new THREE.Group(), sm = mesh(sv, lambert, false);
  sm.position.set(-0.5, -0.5, -0.5);
  sphere.add(sm);
  sphere.position.set(0, 14, 0);
  sphere.rotation.z = 0.4;
  g.add(mesh(v, lambert, false), sphere);
  return { group: g, sphere };
}

export function buildClock(r) {
  const g = new THREE.Group(), v = new Vox(1);
  const { x0, x1, z0, z1, h } = CLOCK, w = x1 - x0, d = z1 - z0, cx = w / 2;
  const wd = () => pick(C.woodDark, r()), wl = () => pick(C.wood, r());
  v.box(-1, 0, 0, w + 2, 4, d + 1, (i, j) => (j === 3 ? pick(C.gold, r()) : wd()));
  v.box(0, 4, 0, w, 34, d, (i, j, k) => (k === d - 1 && i > 2 && i < w - 3 && j > 6 && j < 30 ? null : i === 0 || i === w - 1 ? wd() : wl()));
  v.box(3, 10, 2, w - 6, 24, 1, () => pick(C.wallDeep, r()));
  v.box(-1, 38, 0, w + 2, 18, d + 1, (i, j) => (j === 0 || j === 17 ? pick(C.gold, r()) : wd()));
  v.box(cx - 4, 56, 2, 8, 2, d - 4, wd);
  v.box(cx - 1, 58, 4, 2, 3, 2, () => pick(C.brass, r()));
  const face = new Vox(1);
  for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) if (Math.hypot(x, y) < 5.4) face.set(x, y, 0, Math.hypot(x, y) > 4.4 ? pick(C.brass, r()) : (Math.abs(x) === 4 && y === 0) || (Math.abs(y) === 4 && x === 0) ? 0x3a2a1a : 0xfff4dc);
  const fm = mesh(face, basic(1.05), false, 0.02);
  fm.position.set(cx - 0.5, 47 - 0.5, d + 1);
  const hands = [], hv = [[1, 3.2], [1, 4.4]];
  for (const [hw, hl] of hv) {
    const hg = new THREE.Group(), hm = new THREE.Mesh(new THREE.BoxGeometry(hw * 0.8, hl, 0.6), new THREE.MeshBasicMaterial({ color: 0x2a1a10 }));
    hm.position.y = hl / 2;
    hg.add(hm);
    hg.position.set(cx, 47, d + 2.2);
    g.add(hg);
    hands.push(hg);
  }
  const pend = new THREE.Group(), pv = new Vox(1);
  pv.box(0, -20, 0, 1, 18, 1, () => pick(C.brassDark, r()));
  pv.box(-2, -24, 0, 5, 4, 1, () => pick(C.brass, r()));
  const pm = mesh(pv, lambert, false);
  pm.position.x = -0.5;
  pend.add(pm);
  pend.position.set(cx, 34, d - 2);
  const body = mesh(v, lambert, true);
  g.add(body, fm, pend);
  g.position.set(x0, 0, z0);
  return { group: g, hands, pend };
}

export function buildGreatBook(r) {
  const g = new THREE.Group(), v = new Vox(1);
  const [lx0, lz0, lx1, lz1] = P.LECTERN, LH = P.LECTERN_H;
  const wd = () => pick(C.woodDark, r()), wl = () => pick(C.wood, r());
  v.box(lx0 + 6, 0, lz0 + 2, lx1 - lx0 - 12, 2, lz1 - lz0 - 4, wd);
  v.box(lx0 + 14, 2, lz0 + 4, lx1 - lx0 - 28, 2, lz1 - lz0 - 8, () => pick(C.gold, r()));
  for (const px of [lx0 + 10, lx1 - 14]) v.box(px, 2, lz0 + 5, 4, LH - 4, 6, (i, j) => (j % 5 === 0 ? pick(C.gold, r()) : wl()));
  v.box(lx0 + 14, 6, lz0 + 6, lx1 - lx0 - 28, 2, 2, wd);
  v.box(lx0, LH - 2, lz0, lx1 - lx0, 2, lz1 - lz0, (i, j, k) => (i === 0 || i === lx1 - lx0 - 1 || k === 0 || k === lz1 - lz0 - 1 ? pick(C.gold, r()) : wl()));
  const crimson = [0x8a1f2a, 0x9a2632, 0x7a1a24];
  v.box(98, LH, 27, 46, 1, 14, () => pick(crimson, r()));
  v.box(120, LH + 1, 28, 22, 3, 12, (i, j, k) => (j === 1 && (i + k) % 5 === 0 ? 0xd8c8a0 : pick(C.pages, r())));
  v.box(119, LH + 1, 27, 2, 4, 14, () => pick(crimson, r()));
  const base = mesh(v, lambert, true);
  g.add(base);

  const cover = new THREE.Group(), cv = new Vox(1);
  cv.box(0, 0, 0, 23, 1, 14, (i, j, k) => (i === 22 || k === 0 || k === 13 ? pick(C.gold, r()) : (i - 11) ** 2 + (k - 7) ** 2 < 10 ? 0xffd06a : (i - 11) ** 2 + (k - 7) ** 2 < 18 ? pick(crimson, r()) : pick(crimson, r())));
  cv.box(0, -1, 1, 22, 1, 12, () => pick(C.pages, r()));
  cv.box(19, -1, 5, 6, 3, 4, () => pick(C.gold, r()));
  const cm = mesh(cv, lambert, true);
  cover.add(cm);
  cover.position.set(120, LH + 5, 27);
  g.add(cover);

  const lp = new Vox(1);
  lp.box(0, 0, 0, 21, 1, 12, () => pick(C.pages, r()));
  const leftPages = mesh(lp, lambert, false);
  leftPages.position.set(98, LH + 1, 28);
  leftPages.scale.y = 0.001;
  g.add(leftPages);

  const flip = new THREE.Group(), fv = new Vox(1);
  fv.box(0, 0, 0, 21, 1, 12, (i) => (i % 7 === 3 ? 0xe8dcc0 : 0xfff2d8));
  const fmesh = mesh(fv, lambert, false, 0.02);
  fmesh.scale.y = 0.4;
  flip.add(fmesh);
  flip.position.set(120, LH + 4, 28);
  flip.visible = false;
  g.add(flip);

  const star = new Vox(1);
  const pts = [[4, 2], [5, 3], [3, 4], [6, 5], [10, 1], [8, 6], [14, 3], [16, 5], [12, 9], [17, 9], [6, 9], [3, 8]];
  for (let i = 0; i < 21; i++) for (let k = 0; k < 12; k++) star.set(i, 0, k, 0x2a2a5a);
  const owl = ["..#.....#..", "..##...##..", "..#######..", ".##.#.#.##.", ".#########.", ".##..#..##.", "..#######..", "...#####...", "....#.#...."];
  owl.forEach((row, k) => [...row].forEach((ch, i) => ch === "#" && star.set(i + 5, 0, k + 1, (i + k) % 3 ? 0xfff2a0 : 0xffd06a)));
  for (const [i, k] of pts) if (!owl[k - 1]?.[i - 5] || owl[k - 1][i - 5] !== "#") star.set(i, 0, k, 0xd8e8ff);
  const starMat = basic(0.001);
  const starMesh = mesh(star, starMat, false, 0.02);
  starMesh.position.set(120.5, LH + 4.05, 28);
  starMesh.scale.y = 0.2;
  starMesh.visible = false;
  g.add(starMesh);

  const slots = [[124, 41], [129, 41], [134, 41]];
  return { group: g, cover, leftPages, flip, starMesh, starMat, slots, top: LH + 4 };
}

export function buildBookworm(r) {
  const g = new THREE.Group(), v = new Vox(1);
  v.box(-5, 0, -3, 10, 3, 7, (i, j, k) => (k === 6 || i === 9 ? (j === 1 ? pick(C.pages, r()) : 0xb02a34) : 0xb02a34));
  v.box(-1, 2, 3, 3, 1, 1, 0x2a1a10);
  const body = mesh(v, lambert, false);
  const head = new THREE.Group(), hv = new Vox(1);
  hv.box(0, 0, 0, 2, 3, 2, (i, j) => (j === 2 ? 0x9ad85a : 0x7ac04a));
  hv.box(0, 3, 0, 2, 2, 2, 0x8ad050);
  hv.set(0, 4, 2, 0x1a1a1a);
  hv.set(1, 4, 2, 0x1a1a1a);
  hv.box(0, 4, 2, 2, 1, 1, 0xd8e8ff);
  const hm = mesh(hv, lambert, false);
  hm.position.set(-1, 0, -1);
  head.add(hm);
  head.position.set(0.5, 1, 4);
  g.add(body, head);
  return { group: g, head };
}
