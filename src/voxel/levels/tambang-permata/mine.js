import * as THREE from "three";
import { pick, glowMat } from "../../kit.js";
import { Vox } from "./vox.js";
import { C, GEM } from "./palette.js";
import { P } from "./layout.js";
import { lit, vmesh, mesh, ball, gemShape, Boxes } from "./geo.js";

export const lanternMat = new THREE.MeshBasicMaterial({ vertexColors: true });

function cartBody(r) {
  const v = new Vox(1);
  for (let x = -6; x <= 5; x++)
    for (let z = -4; z <= 4; z++)
      for (let y = 2; y <= 7; y++) {
        const wall = x === -6 || x === 5 || z === -4 || z === 4 || y === 2;
        if (!wall) continue;
        const band = y === 7 || y === 3 || ((x === -6 || x === 5) && (z === -4 || z === 4));
        const rivet = !band && (x + z + y) % 3 === 0 && (x === -6 || x === 5 || z === -4 || z === 4);
        v.set(x, y, z, band ? pick(C.ironDark, r()) : rivet ? 0xe08a6a : pick(C.cart, r()));
      }
  for (let z = -3; z <= 3; z++) for (let x = -5; x <= 4; x++) v.set(x, 3, z, (x + 10) % 3 === 0 ? C.woodDark[0] : pick(C.plank, r()));
  for (const x of [-4, 3]) for (let z = -4; z <= 4; z++) v.set(x, 1, z, C.ironDark[1]);
  v.set(6, 5, 0, C.ironDark[0]);
  v.set(6, 6, 0, C.ironDark[0]);
  v.set(-7, 4, -2, C.ironDark[0]);
  v.set(-7, 4, 2, C.ironDark[0]);
  v.set(-8, 4, -2, C.ironDark[0]);
  v.set(-8, 4, 2, C.ironDark[0]);
  v.set(-8, 4, -1, C.wood[0]);
  v.set(-8, 4, 0, C.wood[0]);
  v.set(-8, 4, 1, C.wood[0]);
  const g = v.geometry(0.05);
  g.translate(0.5, 0, 0.5);
  return g;
}

function wheelPair(r) {
  const v = new Vox(0.5);
  for (const s of [-1, 1])
    for (let i = -4; i <= 4; i++)
      for (let j = -4; j <= 4; j++) {
        const d = i * i + j * j;
        if (d > 17) continue;
        const c = d > 10 ? C.ironDark[0] : d < 2 ? C.rail[0] : (i === 0 || j === 0) ? C.iron[2] : C.iron[1];
        v.set(i, j, s * 9, c);
        v.set(i, j, s * 10, c);
      }
  for (let k = -8; k <= 8; k++) v.set(0, 0, k, C.ironDark[1]);
  const g = v.geometry(0.04);
  g.translate(-0.25, -0.25, -0.25);
  return g;
}

function buildCart(r) {
  const group = new THREE.Group();
  const body = mesh(cartBody(r), lit, true);
  group.add(body);
  const axles = [];
  for (const x of [-3.5, 3.5]) {
    const a = mesh(wheelPair(r), lit, false);
    a.position.set(x, 2.2, 0);
    group.add(a);
    axles.push(a);
  }
  const lampV = new Vox(0.6);
  lampV.box(0, 0, 0, 2, 3, 2, 0xffd27a);
  lampV.set(0, 3, 0, 0xfff0c0);
  const lamp = vmesh(lampV, { mat: lanternMat });
  lamp.position.set(6.6, 6.6, -0.6);
  group.add(lamp);
  const bell = new Vox(0.5);
  ball(bell, 0, 0, 0, 1.6, 1.8, 1.6, (i, j) => (j < -1 ? 0xffd860 : 0xf2b640));
  const bellM = vmesh(bell);
  bellM.position.set(-0.5, 9.6, -4);
  group.add(bellM);
  const post = new Vox(0.5);
  for (let y = 0; y < 5; y++) post.set(0, y, 0, C.ironDark[0]);
  post.set(0, 5, 1, C.ironDark[0]);
  const postM = vmesh(post);
  postM.position.set(-0.5, 7.6, -4.6);
  group.add(postM);
  group.position.set(P.DEPOT[0], 0, P.DEPOT[1]);
  return { group, axles, bell: bellM };
}

function buildMini(r) {
  const v = new Vox(0.5);
  for (let x = -4; x <= 4; x++)
    for (let z = -3; z <= 3; z++)
      for (let y = 2; y <= 5; y++) {
        const wall = x === -4 || x === 4 || z === -3 || z === 3 || y === 2;
        if (wall) v.set(x, y, z, y === 5 ? C.ironDark[0] : pick(C.cart, r()));
      }
  for (const x of [-2, 2]) for (const z of [-3, 3]) { v.set(x, 1, z, C.ironDark[0]); v.set(x, 0, z, C.ironDark[1]); v.set(x + 1, 1, z, C.ironDark[1]); v.set(x - 1, 1, z, C.ironDark[1]); }
  const group = new THREE.Group();
  group.add(vmesh(v, { jitter: 0.04 }));
  group.position.set(P.MINI0[0], 0, P.MINI0[1]);
  return group;
}

function gemGeo(seed) {
  const v = new Vox(0.55);
  gemShape(v, 0, 0, 0, 3, 4, (i, j, k) => {
    const h = (i * 7 + j * 13 + k * 5 + seed) % 9;
    if (h === 0) return 0xffffff;
    return j > 1 ? 0xf2f2f2 : j > -1 ? 0xd8d8d8 : 0xb0b0b0;
  });
  const g = v.geometry(0.02);
  g.translate(-0.27, -0.27, -0.27);
  return g;
}

function buildGems() {
  return GEM.map((c, i) => {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, color: c });
    const m = new THREE.Mesh(gemGeo(i * 3), mat);
    m.castShadow = false;
    return { mesh: m, mat, base: new THREE.Color(c) };
  });
}

function buildStand(x, z, i, r) {
  const v = new Vox(0.5);
  for (let y = 0; y < 34; y++) for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) v.set(a, y, b, y < 2 ? pick(C.stone, r()) : pick(C.woodDark, r()));
  for (let a = -2; a <= 3; a++) for (let b = -2; b <= 3; b++) v.set(a, 0, b, pick(C.stone, r()));
  for (let k = 0; k <= 8; k++) v.set(0, 32, 1 + k, C.ironDark[0]);
  v.set(0, 31, 9, C.ironDark[0]);
  v.set(0, 30, 9, C.ironDark[0]);
  for (let y = 15; y <= 29; y++)
    for (let a = -3; a <= 3; a++)
      for (let b = 6; b <= 12; b++) {
        const edge = Math.abs(a) === 3 || b === 6 || b === 12, cap = y === 15 || y === 29 || y === 28;
        const bar = (Math.abs(a) === 3 && (b === 6 || b === 9 || b === 12)) || (Math.abs(a) === 0 && (b === 6 || b === 12));
        if (cap && edge) v.set(a, y, b, y === 15 ? C.ironDark[1] : C.ironDark[0]);
        else if (bar && edge) v.set(a, y, b, C.iron[0]);
      }
  for (let a = -2; a <= 2; a++) for (let b = 7; b <= 11; b++) v.set(a, 15, b, C.ironDark[1]);
  const tag = new Vox(0.5);
  for (let a = -1; a <= 1; a++) for (let y = 0; y < 2; y++) tag.set(a, y, 0, GEM[i]);
  const group = new THREE.Group();
  const post = vmesh(v, { jitter: 0.05 });
  post.position.set(-0.5, 0, -6);
  group.add(post);
  const tagM = vmesh(tag, { mat: glowMat });
  tagM.position.set(-0.3, 3, -4.6);
  group.add(tagM);
  group.position.set(x, 0, z);
  return { group, gemAt: { x, y: 11, z: z - 1 } };
}

const inArch = (x, y) => x > 114 && x < 142 && (y < 22 || Math.hypot((x - 128) / 14, (y - 22) / 7) < 1);

function buildDoor(r) {
  const frame = new Vox(1);
  const X0 = 110, X1 = 146, Z0 = 12;
  for (let x = X0; x < X1; x++)
    for (let y = 0; y < 38; y++)
      for (let z = Z0; z < Z0 + 3; z++) {
        if (inArch(x + 0.5, y + 0.5)) continue;
        if (z === Z0 + 2 && (x === X0 || x === X1 - 1 || y === 37)) continue;
        const brick = ((Math.floor(y / 3) % 2 ? x + 1 : x) % 5 === 0) || y % 3 === 0;
        frame.set(x, y, z, brick ? pick([0x6a5a72, 0x5e4e66], r()) : pick([0x9a88a8, 0x8e7c9c, 0xa694b2], r()));
      }
  for (let x = X0 - 2; x < X1 + 2; x++) for (let z = Z0; z < Z0 + 5; z++) frame.set(x, 0, z, pick(C.stone, r()));
  const glowV = new Vox(1);
  const pal = [0xff5a6a, 0xffc23a, 0x5aff8a, 0x4ad8ff, 0xa86aff, 0xff6ad8];
  for (const s of [-1, 1]) for (let y = 4; y < 22; y += 5) glowV.set(128 + s * 17, y, Z0 + 3, pal[(y / 5) | 0]);
  const frameM = vmesh(frame, { cast: true, at: [0, 0, 0] });
  const glowM = vmesh(glowV, { mat: glowMat });
  const panels = [];
  for (const s of [-1, 1]) {
    const v = new Vox(1);
    for (let x = 0; x < 14; x++)
      for (let y = 0; y < 28; y++) {
        if (!inArch((s < 0 ? 114 : 128) + x + 0.5, y + 0.5)) continue;
        const edge = x === 0 || x === 13 || y === 0;
        const stud = (x % 4 === 2 && y % 5 === 2);
        v.set(x, y, 0, edge ? 0x5a4060 : stud ? 0xd8b060 : pick([0x7a5a8a, 0x846494, 0x704e80], r()));
        if (stud) v.set(x, y, 1, 0xf2c860);
      }
    const g = v.geometry(0.05);
    const m = mesh(g, lit, false);
    m.position.set(s < 0 ? 114 : 128, 0, 10.5);
    panels.push(m);
  }
  const winGeo = new THREE.CylinderGeometry(2.1, 2.1, 1, 10);
  winGeo.rotateX(Math.PI / 2);
  const windows = new THREE.InstancedMesh(winGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 4);
  const o = new THREE.Object3D();
  [113.5, 119.5, 136.5, 142.5].forEach((x, i) => {
    o.position.set(x, 32.5, 15.2);
    o.updateMatrix();
    windows.setMatrixAt(i, o.matrix);
    windows.setColorAt(i, new THREE.Color(0x3a2a4a));
  });
  windows.castShadow = false;
  const rimV = new Vox(1);
  for (const x of [113, 119, 136, 142]) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
    const d = Math.hypot(a, b);
    if (d > 2.4 && d < 3.5) rimV.set(x + a, 32 + b, Z0 + 3, 0xd8a840);
  }
  for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) {
    const d = Math.hypot(a, b);
    if (d > 3.1 && d < 4.5) rimV.set(128 + a, 31 + b, Z0 + 3, (a + b) % 2 ? 0xf2c860 : 0xd8a840);
  }
  const rimM = vmesh(rimV, { jitter: 0.05 });
  const lensGeo = new THREE.CylinderGeometry(3, 3, 1.2, 14);
  lensGeo.rotateX(Math.PI / 2);
  const lensMat = new THREE.MeshBasicMaterial({ color: 0x40304a });
  const lens = new THREE.Mesh(lensGeo, lensMat);
  lens.position.set(128.5, 31.5, 15.4);
  const group = new THREE.Group();
  group.add(frameM, glowM, rimM, windows, lens, ...panels);
  group.position.x = P.DOOR[0] - 128;
  return { group, panels, windows, lens, lensMat };
}

function buildPrism(r) {
  const ped = new Vox(1);
  for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) for (let y = 0; y < 4; y++) if (Math.abs(x) + Math.abs(z) * 0.8 < 7 - y * 0.6) ped.set(x, y, z, y === 3 ? 0xc8b8d8 : pick([0x9a88a8, 0x8a7898], r()));
  const pedM = vmesh(ped, { cast: true });
  pedM.position.set(P.PRISM[0], 0, P.PRISM[1]);
  const v = new Vox(1);
  const hue = new THREE.Color();
  for (let y = 0; y <= 14; y++) {
    const w = y < 6 ? y * 0.75 : (14 - y) * 0.55;
    for (let x = -4; x <= 4; x++)
      for (let z = -4; z <= 4; z++) {
        if (Math.abs(x) + Math.abs(z) > w + 0.4) continue;
        hue.setHSL(((y / 14) + (x + z) * 0.04 + 1) % 1, 0.8, 0.72);
        v.set(x, y, z, ((x * 3 + y * 5 + z) % 7 === 0) ? 0xffffff : hue.getHex());
      }
  }
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.color.setScalar(0.3);
  const prism = vmesh(v, { mat, jitter: 0.03 });
  prism.castShadow = false;
  prism.position.set(P.PRISM[0] - 0.5, 4, P.PRISM[1] - 0.5);
  const rays = new Boxes();
  const cols = [0xff4a5a, 0xff9a3a, 0xffe04a, 0x5aff7a, 0x4ac8ff, 0x6a6aff, 0xc06aff];
  for (let i = 0; i < 14; i++) {
    const a = Math.PI * (0.06 + 0.88 * (i / 13));
    rays.add(Math.cos(a) * 85, 0, Math.sin(a) * 85, 170, 1.8, 1.8, -a, cols[i % 7]);
  }
  const rayGeo = rays.geometry();
  const rayMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const rayM = new THREE.Mesh(rayGeo, rayMat);
  rayM.position.set(P.PRISM[0], 12, P.PRISM[1] + 6);
  rayM.castShadow = false;
  rayM.visible = false;
  rayM.renderOrder = 5;
  const group = new THREE.Group();
  group.add(pedM, prism, rayM);
  return { group, prism, mat, rays: rayM, rayMat };
}

function buildLever(x, z, rusty, r) {
  const group = new THREE.Group();
  const base = new Vox(0.6);
  for (let a = -3; a <= 3; a++) for (let b = -2; b <= 2; b++) for (let y = 0; y < 3; y++) base.set(a, y, b, y === 2 ? (rusty ? pick(C.rust, r()) : C.iron[2]) : rusty ? pick([...C.rust, ...C.ironDark], r()) : pick(C.iron, r()));
  for (let y = 3; y < 18; y++) base.set(-4, y, 0, C.woodDark[0]);
  if (rusty) for (let a = 3; a <= 7; a++) for (let b = -2; b <= 2; b++) base.set(a, 1, b, pick(C.rust, r()));
  const baseM = vmesh(base, { cast: true });
  group.add(baseM);
  const arm = new Vox(0.6);
  for (let y = 0; y < 13; y++) arm.set(0, y, 0, rusty ? pick(C.rust, r()) : C.rail[1]);
  ball(arm, 0, 13, 0, 1.2, 1.2, 1.2, rusty ? 0x8a4a2a : 0xd84a3a);
  const armG = arm.geometry(0.05);
  armG.translate(-0.3, 0, -0.3);
  const armM = mesh(armG, lit, false);
  armM.position.set(0, 1.6, 0);
  const pivot = new THREE.Group();
  pivot.position.set(0, 1.6, 0);
  armM.position.set(0, 0, 0);
  pivot.add(armM);
  group.add(pivot);
  const sign = new Vox(0.6);
  for (let a = -4; a <= 4; a++) sign.set(a, 0, 0, 0xffd24a);
  for (let a = -2; a <= 2; a++) sign.set(a, 0, 1, 0xffd24a), sign.set(a, 0, -1, 0xffd24a);
  for (const [a, b] of [[2, 2], [3, 1], [3, -1], [2, -2], [4, 0], [1, 3], [1, -3]]) sign.set(a, 0, b, 0xffe680);
  for (let a = -4; a <= 4; a++) sign.set(a, -1, 0, 0x8a6a2a);
  const signG = sign.geometry(0.02);
  signG.translate(-0.3, 0, -0.3);
  const signM = mesh(signG, glowMat, false);
  signM.receiveShadow = false;
  signM.position.set(-2.4, 11.4, 0);
  group.add(signM);
  if (rusty) {
    const pad = new Vox(0.6);
    for (let a = 0; a <= 6; a++) for (let b = -3; b <= 3; b++) pad.set(a, 0, b, (a + b) % 2 ? pick(C.rust, r()) : C.ironDark[0]);
    const padM = vmesh(pad);
    padM.position.set(2, 2.4, -0.3);
    group.add(padM);
    group.userData.pad = padM;
  }
  group.position.set(x, 0, z);
  return { group, pivot, sign: signM, pad: group.userData.pad ?? null };
}

function buildBed(r) {
  const v = new Vox(1);
  for (const [cx, cz, rx, rz, h] of [[0, 0, 5, 4, 3], [-5, 3, 4, 3, 3], [4, 4, 4, 3, 2.5]]) {
    ball(v, cx, 1, cz, rx, h, rz, (i, j, k) => (j > h - 1.5 ? pick(C.sack, r()) : pick(C.sack, r()) - (k % 3 === 0 ? 0x101008 : 0)));
  }
  for (let i = 0; i < 26; i++) v.set(Math.round((r() - 0.5) * 16), 0, Math.round((r() - 0.5) * 12), pick(C.straw, r()));
  for (let y = 0; y < 3; y++) v.set(-1, 4 + y, 0, C.woodDark[0]);
  const m = vmesh(v, { cast: true });
  m.position.set(P.BED[0], 0, P.BED[1]);
  const nip = new Vox(0.5);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * 6.28, d = 1 + (i % 3);
    const x = Math.round(Math.cos(a) * d * 1.4), z = Math.round(Math.sin(a) * d);
    const h = 4 + (i % 4) * 2;
    for (let y = 0; y < h; y++) nip.set(x + Math.round(Math.cos(a) * y * 0.2), y, z + Math.round(Math.sin(a) * y * 0.2), y > h - 3 ? pick(C.catnip, r()) : C.catnip[2]);
    if (i % 2 === 0) nip.set(x + Math.round(Math.cos(a) * h * 0.2), h, z + Math.round(Math.sin(a) * h * 0.2), pick(C.catnipFlower, r()));
    nip.set(x + 1, h - 2, z, pick(C.catnip, r()));
    nip.set(x, h - 2, z + 1, pick(C.catnip, r()));
  }
  const nipG = nip.geometry(0.06);
  const catnip = mesh(nipG, lit, false);
  catnip.position.set(P.CATNIP[0], 0, P.CATNIP[1]);
  catnip.scale.setScalar(0.01);
  const crack = new Vox(0.5);
  for (let i = -6; i <= 6; i++) {
    crack.set(i, 0, Math.round(Math.sin(i * 0.8) * 1.5), 0x4a3424);
    crack.set(i, 0, Math.round(Math.sin(i * 0.8) * 1.5) + 1, 0x5a4030);
  }
  for (const [a, b] of [[-2, 2], [1, -1], [3, 2], [-4, -1]]) crack.set(a, 1, b, 0x6a4a28);
  const crackM = vmesh(crack);
  crackM.position.set(P.CATNIP[0], 0, P.CATNIP[1]);
  return { bed: m, catnip, crack: crackM };
}

function buildBell(r) {
  const v = new Vox(0.6);
  for (const s of [-6, 6]) for (let y = 0; y < 26; y++) v.set(s, y, 0, pick(C.woodDark, r()));
  for (let a = -7; a <= 7; a++) v.set(a, 26, 0, pick(C.wood, r()));
  const frameM = vmesh(v, { cast: true });
  frameM.position.set(P.BELL[0], 0, P.BELL[1]);
  const b = new Vox(0.6);
  for (let y = 0; y < 7; y++) {
    const w = y < 2 ? 3.4 : 3 - y * 0.3;
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (i * i + k * k <= w * w) b.set(i, -y - 1, k, y === 0 ? 0xc89a2a : pick([0xf2b640, 0xe8a830, 0xffc850], r()));
  }
  b.set(0, -8, 0, C.ironDark[0]);
  b.set(0, 1, 0, C.ironDark[0]);
  b.set(0, 0, 0, C.ironDark[0]);
  const bell = vmesh(b, { jitter: 0.05 });
  const pivot = new THREE.Group();
  pivot.position.set(P.BELL[0], 15.6, P.BELL[1]);
  pivot.add(bell);
  const group = new THREE.Group();
  group.add(frameM, pivot);
  return { group, pivot };
}

function buildBoard(r) {
  const v = new Vox(0.7);
  for (const s of [-9, 9]) for (let y = 0; y < 14; y++) v.set(s, y, 0, pick(C.woodDark, r()));
  for (let a = -10; a <= 10; a++) for (let y = 6; y < 20; y++) {
    const edge = a === -10 || a === 10 || y === 6 || y === 19;
    v.set(a, y, 0, edge ? pick(C.wood, r()) : 0x2e3a3a);
  }
  const ink = (a, y, c = 0xf2ece0) => v.set(a, y, 1, c);
  for (let a = -8; a <= 6; a++) ink(a, 8);
  for (let y = 8; y <= 16; y++) ink(-4, y);
  for (let a = -8; a <= -4; a++) ink(a, 14);
  for (let y = 8; y <= 17; y++) ink(-4 + 0, y);
  for (const [a, y] of [[-8, 13], [-8, 14], [-7, 13], [-7, 14]]) ink(a, y, 0xff3a4a);
  for (const [a, y] of [[-5, 8], [-4, 9]]) ink(a, y, 0x5aff7a);
  for (const [a, y] of [[-5, 14], [-4, 13]]) ink(a, y, 0x5aff7a);
  for (const [a, y] of [[6, 8], [6, 9], [-4, 18]]) ink(a, y, 0xd84a3a);
  for (const [a, y] of [[-8, 8], [-7, 8]]) ink(a, y, 0xffd24a);
  const m = vmesh(v, { jitter: 0.04 });
  m.position.set(P.MAP[0], 0, P.MAP[1]);
  return m;
}

function buildChart(r) {
  const v = new Vox(0.7);
  for (const s of [-7, 7]) for (let y = 0; y < 10; y++) v.set(s, y, 0, pick(C.woodDark, r()));
  for (let a = -8; a <= 8; a++) for (let y = 6; y < 24; y++) v.set(a, y, 0, a === -8 || a === 8 || y === 6 || y === 23 ? pick(C.wood, r()) : 0x34303a);
  const blob = (a, y, c) => { v.set(a, y, 1, c); v.set(a + 1, y, 1, c); v.set(a, y + 1, 1, c); v.set(a + 1, y + 1, 1, c); };
  const rows = [[0xff3a4a, 0xffd23a, 0xff8a2a], [0xffd23a, 0x3a8aff, 0x3ad85a], [0xff3a4a, 0x3a8aff, 0xa04aff]];
  rows.forEach(([a, b, c], i) => {
    const y = 19 - i * 5;
    blob(-6, y, a);
    v.set(-3, y, 1, 0xf2ece0); v.set(-3, y + 1, 1, 0xf2ece0); v.set(-4, y, 1, 0xf2ece0);
    blob(-1, y, b);
    v.set(2, y, 1, 0xf2ece0); v.set(3, y, 1, 0xf2ece0);
    blob(5, y, c);
  });
  const m = vmesh(v, { jitter: 0.03 });
  m.position.set(P.CHART[0], 0, P.CHART[1]);
  return m;
}

function buildPyrite(r) {
  const v = new Vox(0.8);
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28, d = r() * 5;
    ball(v, Math.round(Math.cos(a) * d), Math.round(r() * 2), Math.round(Math.sin(a) * d * 0.7), 1.2 + r(), 1 + r() * 0.8, 1.2 + r(), () => pick(C.pyrite, r()));
  }
  for (let i = -6; i <= 6; i++) for (let k = -4; k <= 4; k++) if (i * i / 36 + k * k / 16 <= 1) v.set(i, 0, k, pick(C.gravel, r()));
  const m = vmesh(v, { cast: true, jitter: 0.12 });
  m.position.set(P.PYRITE[0], 0, P.PYRITE[1]);
  return m;
}

function buildMole(r) {
  const group = new THREE.Group();
  const hole = new Vox(0.6);
  for (let i = -5; i <= 5; i++) for (let k = -4; k <= 4; k++) {
    const d = Math.hypot(i, k * 1.2);
    if (d < 2.6) hole.set(i, 0, k, 0x1a1014);
    else if (d < 5.2) hole.set(i, d < 3.8 ? 1 : 0, k, pick(C.dirt, r()));
  }
  group.add(vmesh(hole));
  const m = new Vox(0.6);
  ball(m, 0, 0, 0, 2.2, 2.6, 2.2, () => pick(C.mole, r()));
  for (const s of [-1, 1]) { m.set(s, 1, 2, C.black); m.set(s * 2, 2, 1, C.mole[0]); }
  m.set(0, 0, 3, C.pink); m.set(0, -1, 3, C.pink);
  for (const s of [-1, 1]) { m.set(s * 2, -2, 2, 0xf0b0a0); m.set(s * 3, -2, 2, 0xf0b0a0); }
  const mole = vmesh(m, { jitter: 0.05 });
  mole.position.set(0, -2, 0);
  group.add(mole);
  group.position.set(P.MOLE[0], 0, P.MOLE[1]);
  return { group, mole };
}

function lanternAt(posts, flames, x, z, h, r) {
  for (let y = 0; y < h; y++) posts.set(x, y, z, pick(C.woodDark, r()));
  for (let k = 0; k <= 3; k++) posts.set(x, h, z + k, C.woodDark[0]);
  posts.set(x, h - 1, z + 3, C.ironDark[0]);
  for (let y = h - 6; y <= h - 2; y++) for (const [a, b] of [[-1, 2], [1, 2], [-1, 4], [1, 4]]) posts.set(x + a, y, z + b, C.ironDark[0]);
  for (const [a, b] of [[-1, 2], [0, 2], [1, 2], [-1, 3], [0, 3], [1, 3], [-1, 4], [0, 4], [1, 4]]) { posts.set(x + a, h - 7, z + b, C.ironDark[1]); posts.set(x + a, h - 2, z + b, C.ironDark[0]); }
  for (let y = h - 6; y <= h - 3; y++)
    for (let a = -1; a <= 1; a++)
      for (let b = 2; b <= 4; b++) if (a === 0 || b === 3) flames.set(x + a, y, z + b, a === 0 && b === 3 ? 0xfff0b0 : pick(C.lantern, r()));
}

function buildDecor(r) {
  const posts = new Vox(1), flames = new Vox(1), crates = new Vox(1);
  for (const [x, z, h] of [[26, 218, 16], [140, 220, 15], [268, 178, 16], [160, 30, 17], [92, 158, 14], [346, 140, 15], [56, 24, 15], [196, 120, 14], [300, 40, 15]]) lanternAt(posts, flames, x, z, h, r);
  for (let y = 0; y < 13; y++) for (const [a, b] of [[0, 0], [1, 0]]) posts.set(P.TOCK[0] + a, y, P.TOCK[1] + b, pick(C.woodDark, r()));
  for (let a = -3; a <= 4; a++) posts.set(P.TOCK[0] + a, 12, P.TOCK[1], pick(C.wood, r()));
  const crate = (x, z, s, y0 = 0) => {
    for (let a = 0; a < s; a++) for (let b = 0; b < s; b++) for (let y = 0; y < s; y++) {
      const edge = (a === 0 || a === s - 1) + (b === 0 || b === s - 1) + (y === 0 || y === s - 1) >= 2;
      crates.set(x + a, y0 + y, z + b, edge ? pick(C.woodDark, r()) : pick(C.plank, r()));
    }
  };
  const barrel = (x, z) => {
    for (let y = 0; y < 7; y++) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      const rr = 2.6 + (y > 1 && y < 5 ? 0.5 : 0);
      if (a * a + b * b > rr * rr) continue;
      crates.set(x + a, y, z + b, y === 1 || y === 5 ? C.ironDark[0] : y === 6 ? C.woodDark[1] : pick(C.wood, r()));
    }
  };
  crate(6, 168, 6); crate(7, 176, 5); crate(7, 169, 4, 6);
  barrel(16, 212); barrel(24, 166);
  crate(306, 196, 6); barrel(322, 200); crate(307, 191, 4, 6);
  barrel(166, 20); crate(214, 16, 5);
  const ore = (x, z, pal) => {
    for (let i = 0; i < 9; i++) crates.set(x + Math.round((r() - 0.5) * 6), 0, z + Math.round((r() - 0.5) * 4), pick(C.gravel, r()));
    for (let i = 0; i < 5; i++) crates.set(x + Math.round((r() - 0.5) * 4), 1, z + Math.round((r() - 0.5) * 3), pick(pal, r()));
  };
  ore(36, 228, [0xff5ad8, 0xb0faff]);
  ore(284, 212, [0x9aff5a, 0xffc23a]);
  ore(250, 140, [0x4af0ff, 0xa86aff]);
  const pick2 = (x, z, a) => {
    for (let k = 0; k < 9; k++) crates.set(x + Math.round(Math.cos(a) * k), 0, z + Math.round(Math.sin(a) * k), C.wood[0]);
    for (let k = -2; k <= 2; k++) crates.set(x + Math.round(Math.cos(a) * 9 - Math.sin(a) * k), 0, z + Math.round(Math.sin(a) * 9 + Math.cos(a) * k), C.iron[1]);
  };
  pick2(70, 226, 0.4);
  pick2(296, 184, 2.4);
  const frameAt = (x, z, h, w) => {
    for (let y = 0; y < h; y++) for (const a of [-w, w]) crates.set(x + a, y, z, pick(C.woodDark, r()));
    for (let a = -w - 1; a <= w + 1; a++) crates.set(x + a, h, z, pick(C.wood, r()));
    for (let a = -w + 1; a < w; a++) crates.set(x + a, h - 1, z, C.woodDark[1]);
  };
  for (const [x, z, h, w] of [[138, 16, 16, 5], [244, 16, 15, 5], [286, 16, 17, 6], [350, 40, 12, 4], [8, 132, 10, 4]]) frameAt(x, z, h, w);
  const boarded = (x, z) => {
    for (let a = -6; a <= 6; a++) for (let y = 0; y < 14; y++) if (Math.hypot(a / 6.5, (y - 4) / 10) < 1 || y < 5) crates.set(x + a, y, z, 0x1a1218);
    for (let y = 0; y <= 15; y++) for (const a of [-7, 7]) crates.set(x + a, y, z + 1, pick(C.woodDark, r()));
    for (let a = -8; a <= 8; a++) crates.set(x + a, 15, z + 1, pick(C.wood, r()));
    for (const y of [3, 7, 11]) for (let a = -6; a <= 6; a++) crates.set(x + a, y + Math.round(a * (y === 7 ? -0.15 : 0.1)), z + 1, pick(C.plank, r()));
  };
  boarded(318, 15);
  boarded(66, 13);
  const postM = vmesh(posts, { cast: false });
  const flameM = vmesh(flames, { mat: lanternMat });
  flameM.receiveShadow = false;
  const crateM = vmesh(crates, { cast: true });
  return { posts: postM, flames: flameM, crates: crateM };
}

function buildPillar(r) {
  const v = new Vox(1), g = new Vox(1);
  const [px, pz] = P.PILLAR;
  for (let y = 0; y < 15; y++) {
    const rad = 5.4 - y * 0.12 + (y > 12 ? 0.8 : 0);
    for (let i = -7; i <= 7; i++)
      for (let k = -7; k <= 7; k++) {
        const d = Math.hypot(i, k * 1.1);
        if (d > rad + Math.sin(i * 1.3 + y * 0.7) * 0.5) continue;
        const band = (y + (i & 1)) % 5 === 0;
        v.set(i, y, k, y === 14 ? pick(C.rockTop, r()) : band ? pick(C.ochre, r()) : pick(C.rock, r()));
      }
  }
  const pal = [[0xff5ad8, 0xffb8ec], [0xa86aff, 0xd8b8ff], [0x4af0ff, 0xc0fbff]];
  for (let i = 0; i < 9; i++) {
    const a = r() * 6.28, y0 = Math.floor(r() * 10), [c, tip] = pick(pal, r());
    const x0 = Math.round(Math.cos(a) * 5.6), z0 = Math.round(Math.sin(a) * 5.6);
    for (let j = 0; j < 3 + (i % 3); j++) g.set(x0 + Math.round(Math.cos(a) * j * 0.6), y0 + j, z0 + Math.round(Math.sin(a) * j * 0.6), j > 2 ? tip : c);
  }
  const group = new THREE.Group();
  group.add(vmesh(v, { cast: true, jitter: 0.08 }));
  const gm = vmesh(g, { mat: glowMat });
  gm.receiveShadow = false;
  group.add(gm);
  group.position.set(px, 0, pz);
  return group;
}

export function buildMine(root, r) {
  const pillar = buildPillar(r);
  const cart = buildCart(r);
  const mini = buildMini(r);
  const gems = buildGems();
  const stands = P.STANDS.map(([x, z], i) => buildStand(x, z, i, r));
  const door = buildDoor(r);
  const prism = buildPrism(r);
  const levers = [buildLever(P.LEVER_A[0], P.LEVER_A[1], false, r), buildLever(P.LEVER_B[0], P.LEVER_B[1], true, r)];
  const bed = buildBed(r);
  const bell = buildBell(r);
  const board = buildBoard(r);
  const chart = buildChart(r);
  const pyrite = buildPyrite(r);
  const mole = buildMole(r);
  const decor = buildDecor(r);
  const beams = GEM.map((c) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
    m.visible = false;
    m.renderOrder = 5;
    return m;
  });
  root.add(pillar, cart.group, mini, door.group, prism.group, bed.bed, bed.catnip, bed.crack, bell.group, board, chart, pyrite, mole.group, decor.posts, decor.flames, decor.crates);
  for (const g of gems) root.add(g.mesh);
  for (const s of stands) root.add(s.group);
  for (const l of levers) root.add(l.group);
  for (const b of beams) root.add(b);
  return { pillar, cart, mini, gems, stands, door, prism, levers, bed, bell, board, chart, pyrite, mole, decor, beams };
}

