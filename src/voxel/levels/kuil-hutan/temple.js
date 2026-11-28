import * as THREE from "three";
import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { SHRINE, BR, P } from "./layout.js";
import { facing } from "./terrain.js";

const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const basic = () => new THREE.MeshBasicMaterial({ vertexColors: true });

function mossTops(m, r, k = 0.55) {
  for (const [key] of m.cells) {
    const [x, y, z] = key.split(",").map(Number);
    if (m.has(x, y + 1, z)) continue;
    if (r() < k) m.set(x, y, z, r() < 0.3 ? pick(C.grass, r()) : pick(C.moss, r()));
    else if (r() < 0.25) m.set(x - 1 + Math.floor(r() * 3), y + 1, z, pick(C.moss, r()));
  }
}

function breakTop(m, r, x0, x1, z0, z1, y, depth = 2, k = 0.4) {
  for (let x = x0; x < x1; x++)
    for (let z = z0; z < z1; z++) {
      if (r() > k) continue;
      const d = 1 + Math.floor(r() * depth);
      for (let j = 0; j < d; j++) m.set(x, y - j, z, null);
    }
}

const stoneC = (r, x, z, y, dark = false) => {
  const band = y % 5 === 0;
  if (dark) return band ? C.shrine[2] : pick(C.shrine, r());
  if (band) return pick(C.stoneDark, r());
  return r() < 0.08 ? pick(C.moss, r()) : shadeOf(C.stone, patch(x * 3, y * 4 + z) * 0.8 + (r() - 0.5) * 0.6);
};

function temple(m, r) {
  const S = 2, b = (x0, y0, z0, x1, y1, z1, dark) => {
    for (let x = x0 / S; x < x1 / S; x++)
      for (let y = y0 / S; y < y1 / S; y++)
        for (let z = z0 / S; z < z1 / S; z++) m.set(x, y, z, stoneC(r, x, z, y, dark));
  };
  b(84, 0, 0, 156, 20, 34);
  b(92, 20, 0, 148, 38, 26);
  b(104, 38, 0, 136, 54, 18);
  b(112, 54, 2, 128, 60, 12);
  b(116, 60, 4, 124, 64, 10);
  for (let x = 108 / S; x < 132 / S; x++) for (let y = 0; y < 26 / S; y++) for (let z = 18 / S; z < 34 / S; z++) m.set(x, y, z, null);
  for (let x = 106 / S; x < 134 / S; x++) for (let y = 26 / S; y < 36 / S; y++) m.set(x, y, 34 / S, stoneC(r, x, 17, y));
  for (let x = 114 / S; x < 126 / S; x++) for (let y = 36 / S; y < 46 / S; y++) if (Math.hypot(x * S + 1 - 120, y * S + 1 - 41) < 7) m.set(x, y, 34 / S, pick(C.stoneDark, r()));
  for (const px of [96, 144]) for (let y = 0; y < 20 / S; y++) m.set(px / S, y, 34 / S, y % 3 === 0 ? C.carve : pick(C.stone, r()));
  for (let x = 84 / S; x < 156 / S; x++) if (x < 106 / S || x >= 134 / S) m.set(x, 18 / S, 34 / S, x % 3 === 0 ? pick(C.gold, r()) : C.carve);
  for (let x = 92 / S; x < 148 / S; x++) m.set(x, 36 / S, 26 / S, x % 2 ? C.carve : pick(C.stoneDark, r()));
  for (const nx of [98, 114, 126, 142]) for (let y = 24 / S; y < 32 / S; y++) for (let x = 0; x < 2; x++) m.set(nx / S + x, y, 12, C.shrine[2]);
  for (const sx of [[86, 98], [142, 154]])
    for (let k = 0; k < 5; k++)
      for (let x = sx[0] / S; x < sx[1] / S; x++) for (let y = 0; y < (20 - k * 4) / S; y++) m.set(x, y, 34 / S + k, k === 0 || y < (16 - k * 4) / S ? pick(C.stoneDark, r()) : pick(C.stone, r()));
  breakTop(m, r, 84 / S, 92 / S, 0, 34 / S, 9, 3, 0.5);
  breakTop(m, r, 148 / S, 156 / S, 0, 34 / S, 9, 3, 0.5);
  breakTop(m, r, 92 / S, 100 / S, 0, 26 / S, 18, 2, 0.45);
  breakTop(m, r, 140 / S, 148 / S, 0, 26 / S, 18, 2, 0.45);
  breakTop(m, r, 104 / S, 110 / S, 0, 18 / S, 26, 2, 0.4);
}

function shrine(m, r) {
  const S = 2, b = (x0, y0, z0, x1, y1, z1) => {
    for (let x = x0 / S; x < x1 / S; x++)
      for (let y = y0 / S; y < y1 / S; y++)
        for (let z = z0 / S; z < z1 / S; z++) m.set(x, y, z, stoneC(r, x, z, y, true));
  };
  const { x0, x1, z0, z1, g0, g1 } = SHRINE;
  b(x0, 0, z0, x1, 24, z0 + 4);
  b(x0, 0, z0 + 4, x0 + 4, 14, z1);
  b(x1 - 4, 0, z0 + 4, x1, 14, z1);
  b(x0 + 4, 0, z1 - 4, g0 - 4, 6, z1);
  b(g1 + 4, 0, z1 - 4, x1 - 4, 6, z1);
  b(g0 - 4, 0, z1 - 6, g0, 30, z1 + 2);
  b(g1, 0, z1 - 6, g1 + 4, 30, z1 + 2);
  for (let x = (g0 - 4) / S; x < (g1 + 4) / S; x++) m.set(x, 14, (z1 - 2) / S, x % 3 ? pick(C.wood, r()) : C.wood[2]);
  for (let x = (x0 + 4) / S; x < (x1 - 4) / S; x++) for (let y = 1; y < 11; y++) if ((x + y) % 7 === 0 || y === 1 || y === 10) m.set(x, y, (z0 + 4) / S - 1, C.carve);
  breakTop(m, r, x0 / S, x1 / S, z0 / S, (z0 + 4) / S, 11, 3, 0.35);
  breakTop(m, r, x0 / S, (x0 + 4) / S, z0 / S, z1 / S, 6, 2, 0.5);
  breakTop(m, r, (x1 - 4) / S, x1 / S, z0 / S, z1 / S, 6, 2, 0.5);
  breakTop(m, r, x0 / S, x1 / S, (z1 - 4) / S, z1 / S, 2, 1, 0.4);
}

function carvings() {
  const m = new VoxelModel(1), z = SHRINE.z0 + 4;
  const put = (x, y, c) => m.set(x, y, z, c);
  for (let a = 0; a < 36; a++) {
    const t = (a / 36) * Math.PI * 2;
    put(Math.round(42 + Math.cos(t) * 4), Math.round(12 + Math.sin(t) * 4), C.sun);
  }
  for (let k = 0; k < 8; k++) {
    const t = (k / 8) * Math.PI * 2;
    for (let d = 6; d < 8; d++) put(Math.round(42 + Math.cos(t) * d), Math.round(12 + Math.sin(t) * d), C.gold[1]);
  }
  for (let y = 10; y <= 18; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) === 2 - Math.floor(Math.abs(y - 14) / 3) || ((y === 10 || y === 18) && x === 0)) put(61 + x, y, 0x9cff7a);
  for (let y = 3; y < 9; y++) put(61, y, 0xbfff9a);
  for (let x = -3; x <= 3; x++) put(61 + x, 3 + Math.abs(x), 0xbfff9a);
  for (let y = 3; y < 12; y++) put(80, y, 0x9cff7a);
  for (let k = 0; k < 6; k++) {
    const t = (k / 6) * Math.PI * 2;
    for (let d = 1; d < 4; d++) put(Math.round(80 + Math.cos(t) * d), Math.round(13 + Math.sin(t) * d), C.pink);
  }
  for (let x = 77; x <= 83; x++) for (let y = 17; y <= 20; y++) put(x, y, C.gold[0]);
  for (let x = 34; x < 88; x++) if (x % 4 < 2) { put(x, 22, C.moon[0]); put(x, 1, C.moon[0]); }
  return m;
}

function altarAndPillars(m, r) {
  for (let x = 100; x < 140; x++)
    for (let z = 39; z < 50; z++)
      for (let y = 0; y < 4; y++) {
        const sock = P.SOCKETS.some(([sx, sz]) => Math.hypot(x + 0.5 - sx, z + 0.5 - sz) < 3.6);
        if (sock && y >= 2) continue;
        const edge = x === 100 || x === 139 || z === 39 || z === 49;
        m.set(x, y, z, sock && y === 1 ? pick(C.gold, r()) : y === 3 && edge ? pick(C.stoneDark, r()) : y === 1 && z === 49 && x % 4 === 0 ? C.carve : pick(C.stone, r()));
      }
  for (const [sx, sz] of P.SOCKETS)
    for (let a = 0; a < 20; a++) {
      const t = (a / 20) * Math.PI * 2;
      m.set(Math.floor(sx + Math.cos(t) * 4), 3, Math.floor(sz + Math.sin(t) * 4), C.gold[2]);
    }
  const [tx, tz] = P.TOCK;
  for (let y = 0; y < 15; y++)
    for (let x = -3; x <= 3; x++)
      for (let z = -3; z <= 3; z++) {
        const d = Math.hypot(x, z);
        if (d > 3.3 - (y === 0 ? -0.8 : 0)) continue;
        if (y > 11 && r() < (y - 11) * 0.22) continue;
        m.set(tx + x, y, tz + z, y > 9 && r() < 0.3 ? pick(C.moss, r()) : (Math.atan2(z, x) * 3 + y * 0.1) % 1 < 0.15 ? C.carve : pick(C.stone, r()));
      }
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < 4.4) m.set(tx + x, 14, tz + z, pick(C.stoneDark, r()));
  for (let x = 130; x < 150; x++)
    for (let y = 0; y < 6; y++)
      for (let z = 143; z < 149; z++) {
        if (Math.hypot(y - 2.6, z - 145.5) > 3.1) continue;
        if (x === 130 && r() < 0.5) continue;
        m.set(x, y, z, x % 5 === 0 ? C.carve : y > 4 && r() < 0.5 ? pick(C.moss, r()) : pick(C.stone, r()));
      }
  for (const [bx, bz, s] of [[34, 146, 5], [204, 142, 6], [222, 76, 4], [100, 152, 4]])
    for (let x = 0; x < s; x++)
      for (let y = 0; y < s; y++)
        for (let z = 0; z < s; z++) m.set(bx + x, y, bz + z, y === s - 1 && r() < 0.7 ? pick(C.moss, r()) : (x + y) % 3 === 0 && z === s - 1 ? C.carve : pick(C.stone, r()));
  for (const z of [BR.z0, BR.z1 - 2])
    for (const [x0, x1] of [[BR.n0 + 2, BR.n1 - 2], [BR.f0 + 2, BR.f1 - 2]])
      for (let x = x0; x < x1; x += 5)
        for (let y = 0; y < 5 + (r() < 0.4 ? -2 : 0); y++) for (let dz = 0; dz < 2; dz++) m.set(x, y, z + dz, y > 3 ? pick(C.moss, r()) : pick(C.stoneDark, r()));
  const [lx, lz] = P.LIFT;
  for (const px of [lx - 11, lx + 9])
    for (let y = 0; y < 44; y++) for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) m.set(px + dx, y, lz + dz, pick(C.wood, r()));
  for (let x = lx - 12; x < lx + 12; x++) for (let y = 44; y < 46; y++) for (let dz = -1; dz < 3; dz++) m.set(x, y, lz + dz, y === 45 ? pick(C.wood, r()) : C.wood[2]);
  const [fx, fz] = P.FAN;
  for (let y = 0; y < P.HUB_Y; y++) for (let dx = 0; dx < 2; dx++) for (let dz = 0; dz < 2; dz++) m.set(fx - 1 + dx, y, fz - 1 + dz, (y >> 2) % 2 ? C.wood[0] : C.wood[1]);
  for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) for (let y = 0; y < 5; y++) if (Math.abs(x) + Math.abs(z) < 5 - y * 0.4) m.set(fx + x, y, fz + z, pick(C.stoneDark, r()));
  for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (x * x + y * y <= 5) m.set(fx + x, 6 + y, fz + 2, (x + y) % 2 ? C.wood[2] : C.gold[2]);
}

function door(sign, r) {
  const m = new VoxelModel(1);
  for (let x = 0; x < 12; x++)
    for (let y = 0; y < 26; y++)
      for (let z = 0; z < 2; z++) {
        const lx = sign > 0 ? x : 11 - x;
        const edge = lx === 11 || y === 0 || y === 25;
        const ring = Math.abs(Math.hypot(lx + 0.5, y - 13) - 8) < 0.8 && z === 1;
        m.set(sign > 0 ? x : x - 12, y, z, ring ? C.moon[2] : edge ? pick(C.stoneDark, r()) : (lx + y) % 6 === 0 && z === 1 ? C.carve : pick(C.stone, r()));
      }
  return m;
}

function runeModel(cx) {
  const m = new VoxelModel(1);
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
    const d = Math.hypot(x, y);
    if (d < 1.6 || (d > 2.4 && d < 3.5 && (Math.abs(x) === 0 || Math.abs(y) === 0 || Math.abs(x) === Math.abs(y)))) m.set(cx + x, 31 + y, 36, d < 1.6 ? C.sun : C.gold[1]);
  }
  return m;
}

function gemModel() {
  const m = new VoxelModel(1);
  for (let x = -4; x <= 4; x++)
    for (let y = -4; y <= 4; y++) {
      const d = Math.hypot(x, y);
      if (d > 4.4) continue;
      const cres = Math.hypot(x - 1.6, y + 0.8) > 3.6;
      m.set(x, y, 0, d < 1.2 ? C.white : cres ? C.moon[1] : C.moon[0]);
      if (d < 3) m.set(x, y, 1, C.moon[1]);
    }
  return m;
}

export function buildTemple(r) {
  const big = new VoxelModel(2);
  temple(big, r);
  mossTops(big, r, 0.6);
  shrine(big, r);
  const bigMesh = new THREE.Mesh(facing(big.geometry(0.08)), lambert());
  bigMesh.material.shadowSide = THREE.FrontSide;
  bigMesh.castShadow = bigMesh.receiveShadow = true;

  const det = new VoxelModel(1);
  altarAndPillars(det, r);
  mossTops(det, r, 0.25);
  const detMesh = new THREE.Mesh(facing(det.geometry(0.06)), lambert());
  detMesh.material.shadowSide = THREE.FrontSide;
  detMesh.castShadow = detMesh.receiveShadow = true;

  const carveMat = basic();
  carveMat.color.setScalar(0.1);
  const carve = new THREE.Mesh(carvings().geometry(0), carveMat);
  carve.position.z = 0.3;

  const doorL = new THREE.Group(), doorR = new THREE.Group();
  doorL.add(new THREE.Mesh(door(-1, r).geometry(0.05), lambert()));
  doorR.add(new THREE.Mesh(door(1, r).geometry(0.05), lambert()));
  for (const d of [doorL, doorR]) {
    d.position.set(120, 0, 30);
    d.children[0].receiveShadow = true;
  }

  const runeMats = [0, 1, 2].map(() => {
    const mm = basic();
    mm.color.setScalar(0.3);
    return mm;
  });
  const runes = [106, 120, 134].map((x, i) => new THREE.Mesh(runeModel(x).geometry(0), runeMats[i]));
  const gemMat = basic();
  gemMat.color.setScalar(0.45);
  const gem = new THREE.Mesh(gemModel().geometry(0), gemMat);
  gem.position.set(120.5, P.GEM[1], P.GEM[2]);

  const heart = new VoxelModel(1);
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 8; y++) for (let z = -3; z <= 3; z++) if (Math.abs(x) + Math.abs(z) + Math.abs(y - 4) * 0.8 < 4) heart.set(x, y, z, y > 4 ? C.sun : C.gold[1]);
  const heartMat = basic();
  heartMat.color.setScalar(1.6);
  const heartMesh = new THREE.Mesh(heart.geometry(0), heartMat);
  heartMesh.position.set(120, 6, 22);

  return { big: bigMesh, det: detMesh, carve, carveMat, doorL, doorR, runes, runeMats, gem, gemMat, heart: heartMesh, heartMat };
}
