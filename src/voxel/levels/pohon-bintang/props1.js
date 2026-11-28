import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox, lambert, softLambert, basic, mk, ball, cyl, line, unitBox } from "./kit2.js";
import { C } from "./palette.js";
import { P, HOUSE } from "./layout.js";

export function buildHouse(r) {
  const g = new THREE.Group();
  g.position.set(HOUSE.x, 0, HOUSE.z);
  const w = new Vox(1), win = new Vox(1);
  cyl(w, 0, 0, 10, 0, 12, (x, y, z, d) => (y === 11 && d < 9 ? pick(C.woodDark, r()) : y % 4 === 3 && r() < 0.3 ? pick(C.stem, 0.9) : pick(C.stem, r())), 1.6);
  for (let x = -3; x <= 2; x++) for (let y = 0; y < 7 - (x === -3 || x === 2 ? 1 : 0); y++) for (let z = 7; z <= 11; z++) w.set(x, y, z, null);
  for (let x = -4; x <= 3; x++) w.set(x, 7, 9, pick(C.woodDark, r()));
  for (const wx of [-7, 5]) {
    for (let dx = 0; dx < 2; dx++) {
      const wz = Math.floor(Math.sqrt(Math.max(0, 99 - (wx + dx + 0.5) ** 2)));
      for (let dy = 0; dy < 3; dy++) {
        w.set(wx + dx, 4 + dy, wz, null);
        win.set(wx + dx, 4 + dy, wz, dy === 1 ? 0xffb860 : 0xffe0a0);
      }
      w.set(wx + dx, 3, wz + 1, pick(C.woodDark, r()));
    }
  }
  cyl(w, 0, 0, 8.6, 0, 1, (x, y, z) => ((x + z) % 2 ? pick(C.capRed, r()) : pick(C.stem, r())));
  cyl(w, -3, -3, 2.2, 1, 4, () => pick(C.woodDark, r()));
  cyl(w, -3, -3, 3, 4, 5, () => pick(C.wood, r()));
  for (let x = -3; x <= 2; x++) for (let z = 11; z <= 14; z++) w.set(x, 0, z, (x + z) % 2 ? pick(C.path, r()) : pick(C.pathDark, r()));
  const body = mk(w, lambert, true);
  const winMat = basic(0.25);
  const windows = mk(win, winMat, false, { jitter: 0.02 });
  g.add(body, windows);

  const door = new THREE.Group();
  door.position.set(-3, 0, 9.5);
  const dv = new Vox(1);
  for (let x = 0; x < 6; x++) for (let y = 0; y < 6 + (x === 0 || x === 5 ? 0 : 1); y++) dv.set(x, y, 0, x === 4 && y === 3 ? pick(C.gold, 0.5) : pick(C.wood, r()));
  door.add(mk(dv, lambert, false, { trim: false }));
  g.add(door);

  const lid = new THREE.Group();
  const cv = new Vox(1);
  ball(cv, 0, 11, 0, 15, 11, 15, (dx, dy, dz) => {
    if (dy < 0.02) return null;
    const a = Math.atan2(dz, dx), spot = Math.sin(a * 5) * Math.sin(dy * 9) > 0.55;
    return spot ? pick(C.spot, r()) : pick(C.capRed, r());
  }, 0.24);
  for (let x = -15; x <= 15; x++) for (let z = -15; z <= 15; z++) if (Math.hypot(x + 0.5, z + 0.5) < 14.6 && Math.hypot(x + 0.5, z + 0.5) > 9) cv.set(x, 11, z, pick(C.stem, r()));
  cyl(cv, 6, -4, 1.6, 16, 22, () => pick(C.stem, r()));
  lid.add(mk(cv, lambert, true));
  g.add(lid);
  return { group: g, lid, door, winMat };
}

export function buildLantern(r) {
  const g = new THREE.Group();
  g.position.set(P.LANTERN[0], 0, P.LANTERN[1]);
  const v = new Vox(1), gl = new Vox(1);
  for (let y = 0; y < 13; y++) {
    const ox = Math.round(Math.sin(y * 0.4) * 1.2);
    v.set(ox, y, 0, pick(C.stem, r()));
    if (y < 3) v.set(ox + 1, y, 0, pick(C.stem, r()));
  }
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, 0, z, pick(C.rootMoss, r()));
  for (let x = 0; x <= 4; x++) v.set(x, 13, 0, pick(C.stem, r()));
  ball(v, 4, 14.5, 0, 4.2, 2.4, 4.2, (dx, dy) => (dy > 0 ? pick(C.capTeal, r()) : null));
  ball(gl, 4, 12, 0, 2.2, 2.6, 2.2, 0xd8fff0);
  for (let y = 8; y < 11; y++) gl.set(4, y, 0, 0xa8ffe8);
  g.add(mk(v, lambert, false));
  const glowMat = basic(0.2);
  g.add(mk(gl, glowMat, false, { jitter: 0.02 }));
  return { group: g, glowMat };
}

export function buildRing(r) {
  const g = new THREE.Group();
  g.position.set(P.RING[0], 0, P.RING[1]);
  const v = new Vox(1);
  const caps = [C.capBlue, C.capTeal, C.pink, C.lilac, C.capBlue, C.gold, C.capTeal];
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2, x = Math.round(Math.cos(a) * 9), z = Math.round(Math.sin(a) * 6), h = 2 + (i % 3);
    for (let y = 0; y < h; y++) v.set(x, y, z, pick(C.stem, r()));
    ball(v, x + 0.5, h + 0.6, z + 0.5, 2.2, 1.4, 2.2, (dx, dy) => (dy < -0.2 ? null : Math.abs(dx) < 0.3 && dy > 0.6 ? 0xffffff : pick(caps[i], r())));
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a3a });
  g.add(mk(v, mat, false));
  return { group: g, mat };
}

export function buildHeart(r) {
  const g = new THREE.Group();
  g.position.set(P.HEART[0], 0, P.HEART[1]);
  const v = new Vox(1), gem = new Vox(1);
  for (let i = 0; i < 6; i++) {
    const a0 = (i / 6) * Math.PI * 2;
    for (let k = 0; k < 16; k++) {
      const u = k / 15, a = a0 + u * 1.3, rr = 9 - u * 2 + Math.sin(u * 3) * 1.5, y = Math.sin(u * Math.PI) * 10;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr * 0.85;
      ball(v, x, y, z, 1.6 - u * 0.6, 1.6 - u * 0.6, 1.6 - u * 0.6, () => (r() < 0.25 ? pick(C.rootMoss, r()) : pick(C.root, r())));
    }
  }
  ball(gem, 0, P.HEART_Y + 1, 0, 6.6, 8, 6.6, (dx, dy, dz) => (dy > 0.5 ? 0xfff0f8 : Math.abs(dx + dz) < 0.3 ? 0xffd8f0 : 0xf0b8e0));
  const sockets = [[-11, 3, 2], [11, 3, 2], [0, 3, 11]];
  for (const [x, y, z] of sockets) {
    cyl(v, x, z, 2.8, 0, 3, () => pick(C.stone, r()), 1);
    v.set(Math.floor(x), 0, Math.floor(z), pick(C.stoneDark, r()));
  }
  g.add(mk(v, lambert, true));
  const gemMat = basic(0.3);
  const gemMesh = mk(gem, gemMat, false, { trim: false, jitter: 0.04 });
  g.add(gemMesh);
  const orbs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.8, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), 3);
  orbs.material.color.setScalar(1.6);
  const cols = [0xffd27a, 0x8afff0, 0x8ad0ff], cc = new THREE.Color(), m4 = new THREE.Matrix4();
  for (let i = 0; i < 3; i++) {
    orbs.setColorAt(i, cc.setHex(cols[i]));
    orbs.setMatrixAt(i, m4.makeScale(0, 0, 0));
  }
  orbs.frustumCulled = false;
  g.add(orbs);
  return { group: g, gem: gemMesh, gemMat, orbs, sockets };
}

export function buildCave(r) {
  const g = new THREE.Group();
  g.position.set(P.CRYSTAL[0], 0, P.CRYSTAL[1]);
  const v = new Vox(1);
  const spikes = [[0, 0, 0, 12, C.crystal], [-4, 2, 0.4, 8, C.crystalPink], [4, 1, -0.3, 9, C.crystal], [-2, -3, 0.2, 6, C.crystal], [3, -2, -0.5, 6, C.crystalPink], [6, 3, 0.2, 5, C.crystal]];
  for (const [sx, sz, tilt, h, col] of spikes)
    for (let y = 0; y < h; y++) {
      const w = y > h - 3 ? 0 : 1, ox = Math.round(sx + tilt * y), oz = sz;
      for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) v.set(ox + dx, y, oz + dz, y > h - 4 ? 0xffffff : pick(col, r()));
    }
  const mat = basic(0.18);
  g.add(mk(v, mat, false, { jitter: 0.03 }));
  return { group: g, mat };
}

export function buildBoulder(r) {
  const g = new THREE.Group();
  const v = new Vox(1);
  ball(v, 0, 0, 0, 6, 6, 6, (dx, dy, dz) => (dy > 0.55 && r() < 0.6 ? pick(C.moss, r()) : Math.abs(dx * 3 + dz) < 0.25 ? pick(C.stoneDark, r()) : pick(C.stone, r())));
  const m = mk(v, lambert, true, { trim: false });
  g.add(m);
  g.position.set(P.BOULDER[0], 6, P.BOULDER[1]);
  return { group: g, ball: m };
}

export function buildFountain(r) {
  const g = new THREE.Group();
  g.position.set(P.FOUNTAIN[0], 0, P.FOUNTAIN[1]);
  const v = new Vox(1);
  cyl(v, 0, 0, 10, 0, 5, (x, y, z, d) => (d > 8.5 ? (y === 4 ? pick(C.carve, r()) : pick(C.stone, r())) : y === 0 ? pick(C.stoneDark, r()) : null));
  cyl(v, 0, 0, 2, 0, 9, () => pick(C.stone, r()));
  for (let a = 0; a < 40; a++) {
    const t = a / 39, ang = -1.2 + t * 2.4, R = 6;
    const x = Math.round(Math.cos(ang) * R * 0.7), y = Math.round(10 + Math.sin(ang) * R + 3);
    v.set(x, y, 0, pick(C.silver, r()));
    v.set(x + 1, y, 0, pick(C.silver, r()));
  }
  v.set(-2, 15, 1, 0x4a4a7a);
  for (let dx = -10; dx <= 10; dx++) v.set(dx, 0, -11, pick(C.stoneDark, r()));
  line(v, [P.LEVER[0] - P.FOUNTAIN[0] - 4, 0, P.LEVER[1] - P.FOUNTAIN[1] - 4], [P.CORK[0] - P.FOUNTAIN[0], 0, P.CORK[1] - P.FOUNTAIN[1] + 3], () => pick(C.root, r()), 1);
  const body = mk(v, lambert, true);
  g.add(body);
  const wv = new Vox(1);
  cyl(wv, 0, 0, 8.4, 0, 1, (x, y, z, d) => (d < 2.2 ? null : (x + z) % 3 ? pick(C.water, r()) : 0xd8f4ff));
  const waterMat = basic(1.05);
  const water = mk(wv, waterMat, false, { jitter: 0.04 });
  water.position.y = 0.6;
  water.scale.y = 0.6;
  water.visible = false;
  g.add(water);

  const cork = new THREE.Group();
  const cv = new Vox(1);
  for (let y = -3; y <= 3; y++) {
    const w = 3 - Math.abs(y) * 0.6;
    for (let x = -Math.round(w); x <= Math.round(w); x++) for (let z = -Math.round(w); z <= Math.round(w); z++) cv.set(x, y, z, (x + y + z) % 2 ? pick(C.woodDark, r()) : pick(C.wood, r()));
  }
  cv.set(0, 4, 0, pick(C.rootMoss, r()));
  cork.add(mk(cv, lambert, false, { trim: false }));
  cork.position.set(P.CORK[0] - P.FOUNTAIN[0], 4, P.CORK[1] - P.FOUNTAIN[1]);
  cork.rotation.z = Math.PI / 2;
  g.add(cork);

  const lever = new THREE.Group();
  const lv = new Vox(1);
  for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) lv.set(x, 0, z, Math.abs(x) === 5 || Math.abs(z) === 4 ? pick(C.woodDark, r()) : pick(C.plank, r()));
  for (const [x, z] of [[-1, -1], [1, -1], [0, 1], [-2, 0], [2, 0]]) lv.set(x, 1, z, 0x8a5a3a);
  lever.add(mk(lv, lambert, false));
  lever.position.set(P.LEVER[0] - P.FOUNTAIN[0], 1.5, P.LEVER[1] - P.FOUNTAIN[1]);
  g.add(lever);
  return { group: g, water, waterMat, cork, lever };
}

export function buildCatmint(r) {
  const g = new THREE.Group();
  g.position.set(P.CATMINT[0], 0, P.CATMINT[1]);
  const v = new Vox(1);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, rr = 1 + (i % 3), h = 4 + (i % 4) * 1.5;
    for (let y = 0; y < h; y++) v.set(Math.round(Math.cos(a) * rr * (y / h + 0.4)), y, Math.round(Math.sin(a) * rr * (y / h + 0.4)), y > h - 2 ? pick(C.lilac, r()) : pick(C.grass, r()));
  }
  ball(v, 0, 2, 0, 3, 2, 3, () => pick(C.clover, r()));
  const sprout = new Vox(1);
  sprout.set(0, 0, 0, C.grass[0]);
  sprout.set(0, 1, 0, C.clover[0]);
  const big = mk(v, lambert, false);
  big.scale.setScalar(0.001);
  big.visible = false;
  const small = mk(sprout, lambert, false);
  g.add(big, small);
  return { group: g, big, small };
}

export function buildSeed(r) {
  const v = new Vox(1);
  ball(v, 0, 0, 0, 1.8, 2.6, 1.8, (dx, dy) => (dy > 0.6 ? 0xffffff : 0xffe08a));
  v.set(0, 3, 0, 0x9be86a);
  v.set(1, 3, 0, 0x9be86a);
  const mat = basic(1.6);
  const m = mk(v, mat, false, { trim: false, jitter: 0.02 });
  m.visible = false;
  return { mesh: m, mat };
}

export function buildBeam() {
  const m = unitBox(0xbffcff);
  m.material.color.multiplyScalar(2.2);
  m.visible = false;
  return m;
}
