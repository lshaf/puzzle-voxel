import * as THREE from "three";
import { pick, glowMat, windMaterial } from "../../kit.js";
import { Vox, cullTo, solid } from "./vox.js";
import { C } from "./palette.js";
import { groundY, P } from "./layout.js";

function palm(m, r, x0, z0, h, lean) {
  const g = groundY(x0, z0), s = 1;
  let x = x0, z = z0;
  for (let i = 0; i < h; i++) {
    const k = i / h;
    x = x0 + lean[0] * k * k * h * 0.5;
    z = z0 + lean[1] * k * k * h * 0.5;
    const c = i % 3 === 0 ? C.palm[2] : pick(C.palm, r());
    m.set(Math.round(x), g + i, Math.round(z), c);
    if (i < 3) m.set(Math.round(x) + 1, g + i, Math.round(z), c);
  }
  const tx = Math.round(x), ty = g + h, tz = Math.round(z);
  m.box(tx - 1, ty - 1, tz - 1, 2, 2, 2, C.palm[1]);
  m.set(tx, ty - 2, tz + 1, 0x6a4a2a);
  m.set(tx + 1, ty - 2, tz, 0x6a4a2a);
  for (let f = 0; f < 7; f++) {
    const a = (f / 7) * Math.PI * 2 + r() * 0.4, L = 7 + Math.floor(r() * 3);
    for (let j = 1; j <= L; j++) {
      const fx = tx + Math.round(Math.cos(a) * j), fz = tz + Math.round(Math.sin(a) * j), fy = ty + Math.round(1.2 - Math.pow(j / L, 2) * 5);
      const c = j > L - 2 ? C.frond[3] : pick(C.frond, r());
      m.set(fx, fy, fz, c);
      if (j > 2 && j < L - 1) {
        m.set(fx + Math.round(Math.sin(a)), fy - 1, fz - Math.round(Math.cos(a)), pick(C.frond, r()));
        m.set(fx - Math.round(Math.sin(a)), fy - 1, fz + Math.round(Math.cos(a)), pick(C.frond, r()));
      }
    }
  }
}

function tuft(m, r, x, z) {
  const g = groundY(x, z);
  for (let i = 0; i < 5; i++) {
    const dx = Math.round((r() - 0.5) * 3), dz = Math.round((r() - 0.5) * 3), h = 1 + Math.floor(r() * 3);
    for (let y = 0; y < h; y++) m.set(Math.round(x) + dx, g + y, Math.round(z) + dz, y === h - 1 ? C.grass[1] : pick(C.grass, r()));
  }
}

function rowboat(m, r, cx, cz) {
  const g = groundY(cx, cz);
  for (let x = -9; x <= 9; x++) {
    const b = Math.round(4 * Math.sqrt(1 - Math.pow(x / 9.6, 2)));
    for (let z = -b; z <= b; z++) {
      const h = Math.round(3.5 - (z * z) / 8 + 0.5);
      for (let y = 0; y <= Math.max(0, h); y++) m.set(cx + x, g + y, cz + z, y === 0 ? pick(C.woodDark, r()) : x % 5 === 0 ? C.woodDark[0] : (y + (z > 0 ? 1 : 0)) % 2 ? pick(C.wood, r()) : 0x5a8aa8);
    }
  }
  for (let k = 0; k < 10; k++) m.set(cx - 4 + k, g, cz + 7 + (k > 7 ? 1 : 0), k > 7 ? C.woodLight[0] : C.wood[1]);
  return g + 5;
}

function crate(m, r, x, z, w) {
  const g = groundY(x, z);
  for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) for (let k = 0; k < w; k++) m.set(x + i, g + j, z + k, i === 0 || i === w - 1 || j === w - 1 ? pick(C.woodDark, r()) : pick(C.woodLight, r()));
}

function barrel(m, r, x, z) {
  const g = groundY(x, z);
  for (let y = 0; y < 5; y++) for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) {
    if (i * i + k * k > (y === 0 || y === 4 ? 3 : 5)) continue;
    m.set(x + i, g + y, z + k, y === 1 || y === 3 ? pick(C.iron, r()) : pick(C.wood, r()));
  }
}

function log(m, r, x, z, len, dir) {
  const g = groundY(x, z);
  for (let i = 0; i < len; i++) m.set(x + (dir ? 0 : i), g, z + (dir ? i : 0), i === 0 || i === len - 1 ? C.woodLight[1] : pick(C.woodLight, r()));
}

function starfish(m, r, x, z, col) {
  const g = groundY(x, z);
  m.set(x, g, z, col);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.set(x + dx, g, z + dz, col);
  m.set(x + 1, g, z - 1, col);
}

function lampPost(m, gm, r, x, z) {
  const g = groundY(x, z);
  for (let y = 0; y < 9; y++) m.set(x, g + y, z, pick(C.woodDark, r()));
  m.set(x - 1, g + 9, z, C.rope);
  m.set(x + 1, g + 9, z, C.rope);
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) gm.set(x + i, g + 10, z + k, i === 0 && k === 0 ? C.lampHot : C.lamp);
  gm.set(x, g + 11, z, C.lampHot);
}

function perch(m, r, x, z, top) {
  const g = groundY(x, z);
  for (let y = g; y < top; y++) for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) m.set(x + i - 1, y, z + k - 1, y % 5 === 0 ? pick(C.woodDark, r()) : pick(C.wood, r()));
  for (let i = -4; i <= 3; i++) m.set(x + i, top - 6, z, pick(C.woodLight, r()));
  for (let i = -3; i <= 2; i++) m.set(x + i, top - 1, z - 1, pick(C.woodLight, r()));
  m.set(x - 4, top - 7, z, C.rope);
  m.set(x - 4, top - 8, z, C.rope);
  m.set(x + 3, top - 7, z, 0xff8a5a);
  for (const [dx, dy] of [[1, 4], [-1, 9], [0, 13]]) m.set(x + dx, g + dy, z + 1, pick(C.barnacle, r()));
}

export function buildDecor(r) {
  const m = new Vox(1), gm = new Vox(1), w = new Vox(1);
  const boatTop = rowboat(m, r, P.CAT[0], P.CAT[1]);
  crate(m, r, 186, 131, 4);
  crate(m, r, 190, 135, 3);
  barrel(m, r, 166, 128);
  log(m, r, 66, 144, 11, false);
  log(m, r, 138, 147, 8, false);
  log(m, r, 200, 142, 7, true);
  for (let i = 0; i < 10; i++) {
    const x = 40 + Math.round(r() * 170), z = 124 + Math.round(r() * 22);
    if (Math.hypot(x - P.CAT[0], z - P.CAT[1]) < 14 || Math.hypot(x - P.CHEST[0], z - P.CHEST[1]) < 10) continue;
    starfish(m, r, x, z, pick(C.star, r()));
  }
  for (let i = 0; i < 26; i++) {
    const x = 42 + r() * 168, z = 112 + r() * 8 + Math.sin(x * 0.045) * 4;
    const g = groundY(x, z);
    if (g < 0) continue;
    m.set(Math.round(x), g, Math.round(z), pick(C.kelp, r()));
    if (r() < 0.5) m.set(Math.round(x) + 1, g, Math.round(z), pick(C.seagrass, r()));
  }
  perch(m, r, P.TOCK[0], P.TOCK[1], 22);
  lampPost(m, gm, r, 112, 130);
  lampPost(m, gm, r, 150, 132);
  lampPost(m, gm, r, 70, 128);
  for (let i = 0; i < 16; i++) {
    const x = 40 + r() * 170, z = 120 + r() * 28, g = groundY(x, z);
    if (g < 2) continue;
    gm.set(Math.round(x), g, Math.round(z), pick([0x6af0e0, 0xff9ad8, 0xb8f0ff], r()));
  }
  for (const [x, z] of [[52, 112], [60, 122], [50, 121]]) {
    const g = 0;
    gm.set(x, g, z, 0xff7ad0);
    gm.set(x, g + 1, z, 0xffb0e8);
  }
  palm(w, r, 22, 128, 20, [0.8, 0.5]);
  palm(w, r, 16, 72, 16, [0.9, 0.2]);
  palm(w, r, 224, 112, 18, [-0.8, 0.4]);
  palm(w, r, 228, 60, 14, [-0.6, 0.3]);
  palm(w, r, 216, 146, 14, [-0.7, -0.2]);
  palm(w, r, 62, 12, 14, [0.3, 0.6]);
  palm(w, r, 182, 10, 16, [-0.3, 0.6]);
  for (const [x, z] of [[30, 140], [44, 150], [104, 146], [160, 150], [208, 136], [14, 100], [228, 86], [20, 40], [222, 30], [80, 10], [170, 14], [128, 140], [86, 120]]) tuft(w, r, x, z);
  const base = solid(cullTo(m.geometry(0.06)), null, true);
  const glow = solid(gm.geometry(0), glowMat);
  glow.castShadow = false;
  const trees = new THREE.Mesh(cullTo(w.geometry(0.06)), windMaterial(0.018, 0));
  trees.castShadow = true;
  trees.receiveShadow = true;
  return { base, glow, trees, boatTop };
}
