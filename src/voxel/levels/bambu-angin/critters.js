import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";

const centered = (m, ox, oy, oz) => {
  const g = m.geometry(0.04);
  g.translate(-ox, -oy, -oz);
  return g;
};

export function koiGeo(r) {
  const body = new Vox(1), tail = new Vox(1);
  for (let x = 0; x < 8; x++) {
    const w = x < 1 ? 0 : x < 6 ? 1 : 0;
    for (let z = -w; z <= w; z++) {
      const spot = (x === 2 && z <= 0) || (x === 3) || (x === 5 && z >= 0) || (x === 7);
      body.set(x, 0, z, spot ? 0xff6a20 : 0xffffff);
      if (x > 1 && x < 6 && z === 0) body.set(x, 1, z, spot ? 0xff7a30 : 0xfff6ee);
    }
  }
  body.set(7, 0, 1, 0x222222);
  body.set(7, 0, -1, 0x222222);
  body.set(4, 0, 2, 0xffd0b0);
  body.set(4, 0, -2, 0xffd0b0);
  for (const [x, z] of [[0, 0], [-1, -1], [-1, 1], [-2, -1], [-2, 1], [-1, 0]]) tail.set(x, 0, z, x === 0 ? 0xffffff : 0xffb070);
  return { body: centered(body, 4, 0.5, 0.5), tail: centered(tail, 0.5, 0.5, 0.5) };
}

export function birdModel(r) {
  const body = new Vox(1), head = new Vox(1), wing = new Vox(1);
  for (let x = -3; x <= 2; x++) for (let y = 0; y < 4; y++) for (let z = -1; z <= 1; z++) {
    if ((x === -3 || x === 2) && (y === 0 || y === 3)) continue;
    body.set(x, y, z, z === 1 && y < 2 && x > -2 ? C.birdBelly : y < 1 && x > -2 ? C.birdBelly : pick(C.bird, r()));
  }
  for (let x = -7; x <= -4; x++) body.set(x, 2 + Math.round((x + 4) * -0.3), 0, x === -7 ? C.birdDark : C.bird[1]);
  body.set(-1, -1, 0, C.beak);
  body.set(1, -1, 0, C.beak);
  for (let x = -1; x <= 1; x++) for (let y = 0; y < 3; y++) for (let z = -1; z <= 1; z++) head.set(x, y, z, y === 0 && z === 1 ? C.birdBelly : pick(C.bird, r()));
  head.set(1, 1, 1, C.birdDark);
  head.set(1, 1, -1, C.birdDark);
  head.set(2, 1, 0, C.beak);
  head.set(2, 0, 0, C.beak);
  head.set(0, 3, 0, C.bird[2]);
  for (let x = -3; x <= 1; x++) for (let z = 0; z < 3; z++) if (!(x === -3 && z === 2)) wing.set(x, 0, z, z === 2 ? C.birdDark : pick(C.bird, r()));
  return { body: centered(body, 0, 0, 0.5), head: centered(head, 0.5, 0, 0.5), wing: centered(wing, 0, 0.5, 0) };
}

export function cricketGeo(r) {
  const m = new Vox(1);
  for (let x = 0; x < 4; x++) m.set(x, 1, 0, pick(C.cricket, r()));
  m.set(4, 1, 0, C.cricketDark);
  m.set(4, 2, 0, C.cricketDark);
  m.set(5, 3, 0, C.cricketDark);
  m.set(6, 4, 0, C.cricketDark);
  for (const z of [-1, 1]) {
    m.set(0, 2, z, C.cricketDark);
    m.set(-1, 0, z, C.cricketDark);
    m.set(3, 0, z, C.cricketDark);
  }
  m.set(1, 2, 0, C.cricket[0]);
  return centered(m, 2, 0, 0.5);
}

export function dragonflyGeo() {
  const m = new Vox(1);
  for (let x = -4; x <= 2; x++) m.set(x, 0, 0, x > 0 ? 0x3a8ae0 : 0x2a6ac0);
  m.set(3, 0, 0, 0x1a3a6a);
  for (const z of [-3, -2, -1, 1, 2, 3]) {
    m.set(1, 0, z, 0xd8f0ff);
    m.set(0, 0, z, 0xd8f0ff);
  }
  return centered(m, 0, 0.5, 0.5);
}

export function buildKoi(root, r) {
  const g = koiGeo(r), mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x281008 });
  const n = 5, body = new THREE.InstancedMesh(g.body, mat, n), tail = new THREE.InstancedMesh(g.tail, mat, n);
  const tint = [0xffffff, 0xffd080, 0xff9a60, 0xfff0e0, 0xffb040];
  const c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    body.setColorAt(i, c.setHex(tint[i]));
    tail.setColorAt(i, c.setHex(tint[i]));
  }
  for (const m of [body, tail]) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = false;
    root.add(m);
  }
  const fish = [];
  for (let i = 0; i < n; i++) fish.push({ a: r() * 6.28, sp: 0.35 + r() * 0.2, rx: 18 + r() * 14, rz: 6 + r() * 6, ox: (r() - 0.5) * 14, oz: (r() - 0.5) * 4, jump: 0, jx: 0, jz: 0, yaw: 0, x: 0, z: 0, y: 0, p: r() * 10, s: 0.72 + r() * 0.22 });
  return { body, tail, fish };
}

export function buildBird(root, r) {
  const g = birdModel(r), mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1a140c });
  const grp = new THREE.Group(), body = new THREE.Mesh(g.body, mat), head = new THREE.Mesh(g.head, mat);
  const wings = new THREE.InstancedMesh(g.wing, mat, 2);
  wings.frustumCulled = false;
  head.position.set(2.2, 3.2, 0);
  grp.add(body, head, wings);
  for (const m of [body, head, wings]) m.castShadow = false;
  grp.scale.setScalar(0.9);
  root.add(grp);
  return { group: grp, head, wings };
}
