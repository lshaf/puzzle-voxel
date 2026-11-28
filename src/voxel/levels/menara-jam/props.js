import * as THREE from "three";
import { pick, windMaterial } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P } from "./layout.js";
import { yarnGeo } from "./shapes.js";

function lamp(m, g, x, z, h, r) {
  m.box(x - 2, 0, z - 2, 4, 2, 4, C.stone[3]);
  for (let y = 2; y < h; y++) m.box(x - 1, y, z - 1, 2, 1, 2, y % 5 === 0 ? C.brass[0] : C.iron[(y >> 1) & 1]);
  m.box(x - 2, h, z - 2, 4, 1, 4, C.iron[0]);
  g.box(x - 2, h + 1, z - 2, 4, 3, 4, C.window);
  g.box(x - 1, h + 2, z - 1, 2, 1, 2, C.windowDeep);
  for (const [a, b] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) m.box(x + a, h + 1, z + b, 1, 3, 1, C.iron[0]);
  m.box(x - 3, h + 4, z - 3, 6, 1, 6, C.patina[0]);
  m.box(x - 2, h + 5, z - 2, 4, 1, 4, C.patina[1]);
  m.box(x - 1, h + 6, z - 1, 2, 1, 2, C.brass[2]);
}

function barrel(m, x, z, r) {
  for (let y = 0; y < 7; y++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
    const rr = 2.6 + Math.sin((y / 6) * Math.PI) * 0.7;
    if (Math.hypot(a, b) > rr) continue;
    m.set(x + a, y, z + b, y === 1 || y === 5 ? C.iron[0] : y === 6 ? C.plank[1] : pick(C.wood, r()));
  }
}

function crate(m, x, z, s, r, y0 = 0) {
  for (let i = 0; i < s; i++) for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) {
    const edge = i === 0 || i === s - 1 || k === 0 || k === s - 1 || j === s - 1;
    if (!edge) continue;
    const frame = (i === 0 || i === s - 1) + (k === 0 || k === s - 1) + (j === 0 || j === s - 1) >= 2;
    m.set(x + i, y0 + j, z + k, frame ? C.woodDark[0] : pick(C.plank, r()));
  }
}

export function buildProps(r) {
  const m = new Vox(1), g = new Vox(1), sway = new Vox(1), swayHi = new Vox(1);

  const [cx, cz] = P.CUSHION;
  for (let x = -7; x <= 7; x++) for (let z = -5; z <= 5; z++) {
    const d = (x / 7.4) ** 2 + (z / 5.4) ** 2;
    if (d > 1) continue;
    m.set(cx + x, 0, cz + z, d > 0.75 ? C.cushionTrim : C.cushion[1]);
    m.set(cx + x, 1, cz + z, d > 0.7 ? C.cushion[0] : (x + z) & 1 ? C.cushion[1] : C.cushion[0]);
    if (d > 0.6) m.set(cx + x, 2, cz + z, C.cushion[0]);
  }
  for (const [a, b] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) m.set(cx + a, 2, cz + b, C.cushionTrim);
  const [yx, yz, yh] = P.YARN;
  for (let x = yx - 7; x < yx + 7; x++) for (let z = yz - 4; z < yz + 3; z++) for (let y = 0; y < 15; y++) {
    const edge = x === yx - 7 || x === yx + 6 || z === yz - 4 || y === 14 || y === 0 || y === 7;
    if (!edge) continue;
    const front = z === yz + 2;
    m.set(x, y, z, y === 14 ? C.wood[2] : front && y % 7 !== 0 ? null : (x === yx - 7 || x === yx + 6) ? C.woodDark[0] : pick(C.wood, r()));
  }
  for (const [x, c] of [[-5, C.red], [-3, C.blue], [-1, C.green], [2, C.yellow], [4, C.purple]]) m.box(yx + x, 8, yz - 3, 2, 5 + (x & 1), 3, c);
  m.box(yx - 5, 1, yz - 3, 3, 3, 3, C.copper[0]);
  m.box(yx + 1, 1, yz - 3, 4, 2, 3, C.cushion[1]);
  m.box(yx + 3, 15, yz - 2, 2, 1, 2, C.brass[0]);

  m.box(P.SUNDIAL[0] - 3, 0, P.SUNDIAL[1] - 3, 6, 2, 6, C.stone[3]);
  m.box(P.SUNDIAL[0] - 2, 2, P.SUNDIAL[1] - 2, 4, 6, 4, C.stone[0]);
  for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x, z);
    if (d > 5.3) continue;
    const mark = d > 3.8 && Math.abs(Math.sin(Math.atan2(z, x) * 6)) < 0.25;
    m.set(P.SUNDIAL[0] + x, 8, P.SUNDIAL[1] + z, d > 4.6 ? C.brass[1] : mark ? C.ink : C.brass[0]);
  }
  for (let i = 0; i < 5; i++) m.box(P.SUNDIAL[0] - 2 + i, 9, P.SUNDIAL[1], 1, i < 4 ? 4 - i : 1, 1, C.brassDark[0]);

  const [tx, tz] = P.TOCK;
  m.box(tx - 3, 0, tz - 3, 6, 2, 6, C.stone[3]);
  for (let y = 2; y < 21; y++) m.box(tx - 1, y, tz - 1, 2, 1, 2, y % 4 === 0 ? C.brass[0] : C.patina[(y >> 1) % 3]);
  m.box(tx - 4, 21, tz - 3, 8, 1, 6, C.brass[1]);
  m.box(tx - 3, 22, tz - 2, 6, 1, 4, C.wood[0]);
  g.box(tx - 6, 18, tz - 1, 2, 2, 2, C.window);
  g.box(tx + 4, 18, tz - 1, 2, 2, 2, C.window);
  m.box(tx - 6, 20, tz - 1, 2, 1, 2, C.patina[0]);
  m.box(tx + 4, 20, tz - 1, 2, 1, 2, C.patina[0]);

  for (const [x, z] of P.LAMPS) lamp(m, g, x, z, 18, r);

  barrel(m, 42, 112, r);
  barrel(m, 48, 118, r);
  crate(m, 6, 64, 7, r);
  crate(m, 7, 72, 6, r);
  crate(m, 8, 66, 5, r, 7);
  barrel(m, 236, 108, r);
  crate(m, 140, 148, 6, r);
  barrel(m, 150, 112, r);

  for (let x = 0; x < 16; x++) for (let z = 0; z < 4; z++) {
    m.set(64 + x, 4, 144 + z, pick(C.plank, r()));
    if (z === 3) m.set(64 + x, 7, 147, C.plank[2]);
    if (z === 3) m.set(64 + x, 6, 147, C.wood[0]);
  }
  for (const x of [65, 78]) { m.box(x, 0, 144, 1, 4, 1, C.iron[0]); m.box(x, 0, 147, 1, 7, 1, C.iron[0]); }

  const planters = [[104, 150], [226, 120], [6, 120], [180, 150], [236, 58], [4, 84]];
  for (const [x, z] of planters) {
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let y = 0; y < 4; y++) {
      if (Math.hypot(a, b) > 3.3 || (y < 3 && Math.hypot(a, b) < 2.3)) continue;
      m.set(x + a, y, z + b, y === 3 ? (Math.hypot(a, b) < 2.3 ? 0x5a3e30 : C.stone[3]) : pick(C.copper, r()));
    }
    for (let i = 0; i < 9; i++) {
      const a = Math.round((r() - 0.5) * 4), b = Math.round((r() - 0.5) * 4), h = 2 + Math.floor(r() * 3);
      for (let y = 4; y < 4 + h; y++) sway.set(x + a, y, z + b, pick(C.ivy, r()));
      sway.set(x + a, 4 + h, z + b, pick(C.flower, r()));
    }
  }

  const [tX, tZ] = P.TREE;
  for (let y = 0; y < 18; y++) {
    const w = y < 3 ? 3 : 2;
    m.box(tX - (w >> 1), y, tZ - (w >> 1), w, 1, w, pick(C.bark, r()));
  }
  m.box(tX - 4, 0, tZ, 3, 1, 1, C.bark[0]);
  m.box(tX + 1, 0, tZ - 3, 1, 1, 3, C.bark[1]);
  for (let x = -13; x <= 13; x++) for (let y = 0; y <= 16; y++) for (let z = -11; z <= 11; z++) {
    const d = (x / 12.5) ** 2 + ((y - 8) / 8.5) ** 2 + (z / 10.5) ** 2 + Math.sin(x * 0.9 + z * 0.7) * 0.06;
    if (d > 1 || d < 0.62) continue;
    if (r() < 0.06) continue;
    swayHi.set(tX + x, 16 + y, tZ + z, y > 12 ? pick([C.leaf[3], C.leaf[1]], r()) : pick(C.leaf, r()));
  }

  const yarn = new THREE.Group();
  const yarnMesh = new THREE.Mesh(yarnGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0a1428 }));
  yarnMesh.castShadow = true;
  yarn.add(yarnMesh);
  yarn.position.set(yx, yh, yz);

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const main = m.mesh(mat, { cast: false });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const glow = new THREE.Mesh(g.geometry(0.02, { cull: true }), glowMat);
  const plants = sway.mesh(windMaterial(0.07, 3), { cast: false });
  const canopy = swayHi.mesh(windMaterial(0.025, 16), { cast: false });

  const bunt = new THREE.Group();
  const bv = new Vox(0.5);
  const lines = [[[148, 55, 26], [184, 63, 43]], [[24, 25, 104], [60, 25, 60]], [[180, 25, 100], [220, 25, 146]]];
  for (const [a, b] of lines) {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 2);
    for (let i = 0; i <= n; i++) {
      const u = i / n, x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * 5, z = a[2] + (b[2] - a[2]) * u;
      bv.set(Math.round(x * 2), Math.round(y * 2), Math.round(z * 2), C.white);
      if (i % 6 === 3) {
        const col = C.flower[(i / 6 | 0) % 5];
        for (let k = 1; k < 5; k++) for (let w = -(4 - k) >> 1; w <= (4 - k) >> 1; w++) bv.set(Math.round(x * 2) + w, Math.round(y * 2) - k, Math.round(z * 2), col);
      }
    }
  }
  const buntMesh = new THREE.Mesh(bv.geometry(0.02, { cull: true }), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x201010 }));
  bunt.add(buntMesh);

  return { vox: [m, swayHi], main, glow, glowMat, plants, canopy, yarn, bunt };
}
