import * as THREE from "three";
import { VoxelModel } from "../../kit.js";

const R = { back: 0x7a5a44, backLit: 0x8e6a50, breast: 0xe8683a, breastLit: 0xf2884a, belly: 0xf2e6d4, ink: 0x1e1820, beak: 0xe8b040, tail: 0x5a4234, wing: 0x6a4c3a, leg: 0x4a3a30, white: 0xffffff };
const B = { fur: 0xb8a898, lit: 0xd2c6b8, dark: 0x8a7a6c, belly: 0xf2ebe0, pink: 0xf2a4ae, ink: 0x1e1820, white: 0xffffff };

const inEll = (x, y, z, cx, cy, cz, rx, ry, rz) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1;

function mesh(m, shadow = false) {
  const o = m.mesh();
  o.castShadow = shadow;
  return o;
}

export function makeRobin() {
  const m = new VoxelModel(0.7);
  for (let x = -4; x <= 3; x++)
    for (let y = 0; y <= 10; y++)
      for (let z = -7; z <= 6; z++) {
        const body = inEll(x, y, z, 0, 4, 0, 2.7, 2.5, 3.5), head = inEll(x, y, z, 0, 6.8, 2.2, 2.2, 2.1, 2.1);
        if (!body && !head) continue;
        let c = R.back;
        if (head) c = z >= 3 && y < 7 ? R.breastLit : y > 7 ? R.backLit : R.back;
        else if (y < 2.5) c = R.belly;
        else if (z > 0 && y < 6) c = y > 4 ? R.breastLit : R.breast;
        else if (Math.abs(x + 0.5) > 2 && y > 3) c = R.wing;
        m.set(x, y, z, c);
      }
  for (const x of [-2, 1]) {
    m.set(x, 7, 3, R.ink);
    m.set(x, 8, 3, R.ink);
  }
  m.set(-1, 6, 4, R.beak);
  m.set(0, 6, 4, R.beak);
  m.set(0, 6, 5, R.beak);
  for (let z = -4; z >= -7; z--) for (const x of [-1, 0]) m.set(x, 4 + Math.round((-z - 4) * 0.6), z, R.tail);
  for (const x of [-1, 0]) {
    m.set(x, 0, 0, R.leg);
    m.set(x, 1, 0, R.leg);
    m.set(x, 0, 1, R.leg);
  }
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  body.add(mesh(m));
  const wings = [-1, 1].map((s) => {
    const w = new VoxelModel(0.7);
    for (let y = -2; y <= 0; y++) for (let z = -4; z <= 1; z++) if (!(y === -2 && z > 0)) w.set(0, y, z, y === 0 ? R.backLit : R.wing);
    const p = new THREE.Group();
    const o = mesh(w, false);
    o.position.x = s > 0 ? 0 : -0.7;
    p.add(o);
    p.position.set(s * 1.9, 4.2, 0);
    p.userData.side = s;
    body.add(p);
    return p;
  });
  return { group: g, body, wings };
}

export function makeRabbit() {
  const m = new VoxelModel(0.6);
  for (let x = -4; x <= 3; x++)
    for (let y = 0; y <= 10; y++)
      for (let z = -6; z <= 6; z++) {
        const body = inEll(x, y, z, 0, 3.2, -1, 3.1, 3.2, 3.9), head = inEll(x, y, z, 0, 6.8, 2.4, 2.7, 2.5, 2.5);
        if (!body && !head) continue;
        let c = y > 5 && !head ? B.lit : B.fur;
        if (head && y > 8) c = B.lit;
        if (body && z > 1 && y < 4) c = B.belly;
        m.set(x, y, z, c);
      }
  for (const x of [-3, 2]) {
    m.set(x, 7, 3, B.ink);
    m.set(x, 8, 3, B.white);
  }
  m.set(-1, 6, 5, B.pink);
  m.set(0, 6, 5, B.pink);
  m.set(-1, 5, 5, B.belly);
  m.set(0, 5, 5, B.belly);
  m.box(-1, 3, -6, 2, 2, 1, B.white);
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  body.add(mesh(m));
  const ears = [-1, 1].map((s) => {
    const e = new VoxelModel(0.6);
    for (let y = 0; y <= 6; y++)
      for (let x = 0; x < 2; x++) {
        if (y === 6 && x === 1) continue;
        e.set(x, y, 0, B.fur);
        e.set(x, y, 1, y > 0 && y < 6 ? B.pink : B.fur);
      }
    const p = new THREE.Group(), o = mesh(e);
    o.position.set(-0.6, 0, -0.3);
    p.add(o);
    p.position.set(s * 1.1, 5.6, 1.2);
    p.rotation.z = -s * 0.15;
    body.add(p);
    return p;
  });
  return { group: g, body, ears };
}
