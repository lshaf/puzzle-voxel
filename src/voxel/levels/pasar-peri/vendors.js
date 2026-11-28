import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { C } from "./palette.js";

const S = 0.55;
const K = { ink: 0x2b1d3a, white: 0xffffff, blush: 0xf7a0a6, pink: 0xf29aa0 };
const M = { fur: [0xf2e6f4, 0xe8d8f0, 0xdccaea], collar: [0xfff6ea, 0xf6ecf8], wing: [0xd8c4f2, 0xcab4ea, 0xe2d2f8], wingEdge: 0xb49ade, spot: 0xffb48a, spotIn: 0xff8a6a, ant: 0x8a6ab0, foot: 0xb49ade };
const H = { spike: [0x7a4a2e, 0x8a5838, 0x6a3e26], tip: 0xc89a6a, face: 0xf6e2c4, belly: 0xfbecd6, hat: [0xffffff, 0xf4f0ec], band: 0xe8e2dc };
const N = { body: [0x8ae0c4, 0x9ae8d0, 0x7ad0b4], foot: 0x6ab8a0, shell: [0xf4a0b0, 0xf8b49a, 0xec8aa0], swirl: 0xfff0dc, petal: 0xff7ab0, heart: 0xffd25a, leaf: 0x48a058 };

let shared = null;
const mat = () => (shared ??= new THREE.MeshLambertMaterial({ vertexColors: true }));
const inE = (x, y, z, cx, cy, cz, rx, ry, rz) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1;

function part(m, ox = 0, oy = 0, oz = 0) {
  const o = new THREE.Mesh(m.geometry(0.03), mat());
  o.castShadow = false;
  o.receiveShadow = true;
  o.position.set(-ox * S, -oy * S, -oz * S);
  return o;
}

function eye(m, x, y, z, side) {
  m.set(x, y, z, K.ink);
  m.set(x + 1, y, z, K.ink);
  m.set(x, y + 1, z, K.ink);
  m.set(x + 1, y + 1, z, K.ink);
  m.set(side < 0 ? x : x + 1, y + 1, z + 1, K.white);
}

function mothBody() {
  const m = new VoxelModel(S), r = rng(71);
  for (let x = -6; x <= 5; x++)
    for (let y = 0; y <= 12; y++)
      for (let z = -5; z <= 5; z++) {
        if (!inE(x, y, z, 0, 6.2, 0, 5.2, 5.6, 4.6)) continue;
        const fl = r();
        m.set(x, y, z, y > 3 && y < 5.5 ? pick(M.collar, fl) : pick(M.fur, fl));
      }
  for (let a = 0; a < 18; a++) {
    const t = (a / 18) * Math.PI * 2, x = Math.round(Math.cos(t) * 5.4 - 0.5), z = Math.round(Math.sin(t) * 4.7 - 0.5);
    m.set(x, 4, z, pick(M.collar, r()));
    if (a % 2) m.set(x, 5, z, M.collar[0]);
  }
  eye(m, -3, 7, 4, -1);
  eye(m, 1, 7, 4, 1);
  m.set(-4, 5, 4, K.blush);
  m.set(3, 5, 4, K.blush);
  m.set(-1, 5, 5, 0xd88a9a);
  m.set(0, 5, 5, 0xd88a9a);
  for (const x of [-2, 1]) {
    m.set(x, 0, 2, M.foot);
    m.set(x, 0, 3, M.foot);
  }
  for (const sd of [-1, 1]) {
    for (let k = 0; k < 9; k++) {
      const x = Math.round(sd * (1.5 + k * 0.45) - (sd < 0 ? 1 : 0)), y = 12 + k, z = Math.round(1 - k * 0.15);
      m.set(x, y, z, M.ant);
      if (k > 1 && k < 8) {
        m.set(x + sd, y, z, k % 2 ? M.wing[0] : M.wing[2]);
        m.set(x - sd, y + 1, z, M.wing[1]);
      }
    }
    m.set(Math.round(sd * 5.5 - (sd < 0 ? 1 : 0)), 21, 0, M.spot);
  }
  return m;
}

function mothWing(sd) {
  const m = new VoxelModel(S);
  for (let i = 0; i <= 12; i++)
    for (let y = -6; y <= 8; y++) {
      const up = y >= 0 && inE(i, y, 0, 6, 3.6, 0, 6.6, 5, 1), lo = y < 1 && inE(i, y, 0, 4, -2.6, 0, 4.4, 3.8, 1);
      if (!up && !lo) continue;
      const edge = !inE(i, y, 0, 6, 3.6, 0, 5.6, 4, 1) && !inE(i, y, 0, 4, -2.6, 0, 3.4, 2.8, 1);
      const sp = Math.hypot(i - 7, y - 4);
      const c = edge ? M.wingEdge : sp < 1.3 ? M.spotIn : sp < 2.5 ? M.spot : pick(M.wing, ((i * 7 + y * 3) % 5) / 5);
      m.set(sd > 0 ? i : -i - 1, y, 0, c);
    }
  return m;
}

export function makeMoth() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  inner.add(part(mothBody(), -0.5, 0, -0.5));
  const wings = [-1, 1].map((sd) => {
    const p = new THREE.Group();
    p.add(part(mothWing(sd), 0, 0, 0.5));
    p.position.set(sd * 1.6, 7 * S, -3.6 * S);
    inner.add(p);
    return { p, sd };
  });
  let shyK = 1, ph = 0;
  function update(dt, t, s) {
    shyK += ((s.shy ?? 0) - shyK) * Math.min(1, dt * 4);
    const hp = s.happy ?? 0, up = 1 - shyK;
    ph += dt * (2 + hp * 3);
    const breathe = 1 + Math.sin(t * 2.2) * 0.025;
    inner.position.y = -8 * shyK + up * hp * Math.abs(Math.sin(ph)) * 0.9;
    inner.scale.set(1 / breathe, breathe, 1 / breathe);
    inner.rotation.z = shyK * Math.sin(t * 9) * Math.max(0, Math.sin(t * 1.3)) * 0.06 + up * hp * Math.sin(ph * 0.5) * 0.12;
    inner.rotation.y = up * hp * Math.sin(ph * 0.25) * 0.2;
    const flap = up * (0.15 + 0.35 * hp) * Math.sin(t * (2.4 + hp * 2.6));
    for (const w of wings) {
      w.p.rotation.y = w.sd * (shyK * 1.35 + up * (0.3 + flap));
      w.p.rotation.z = w.sd * up * (0.18 + flap * 0.4);
    }
  }
  return { group, update };
}

function hogBody() {
  const m = new VoxelModel(S), r = rng(83);
  for (let x = -8; x <= 7; x++)
    for (let y = 0; y <= 14; y++)
      for (let z = -8; z <= 6; z++) {
        if (!inE(x, y, z, 0, 6.6, -1, 7, 6.8, 6.4)) continue;
        const front = z >= 2 && y < 9 && Math.abs(x + 0.5) < 5;
        m.set(x, y, z, front ? H.belly : pick(H.spike, r()));
        if (!front && !inE(x, y, z, 0, 6.6, -1, 6, 5.8, 5.4) && r() < 0.26) {
          const dx = Math.sign(x + 0.5), dy = y > 6 ? 1 : 0, dz = z < 1 ? -1 : 0;
          m.set(x + dx, y + dy, z + dz, r() < 0.5 ? H.tip : H.spike[0]);
        }
      }
  for (const x of [-4, 3]) {
    m.set(x, 0, 3, H.face);
    m.set(x, 0, 4, H.face);
    m.set(x + (x < 0 ? -1 : 1), 5, 4, H.face);
    m.set(x + (x < 0 ? -1 : 1), 5, 5, H.face);
  }
  return m;
}

function hogHead() {
  const m = new VoxelModel(S);
  for (let x = -5; x <= 4; x++)
    for (let y = -4; y <= 4; y++)
      for (let z = -2; z <= 5; z++) if (inE(x, y, z, 0, 0, 1.4, 4.4, 3.8, 3.4)) m.set(x, y, z, H.face);
  for (let z = 4; z <= 6; z++) for (const x of [-1, 0]) m.set(x, -1, z, H.face);
  m.set(-1, -1, 7, K.ink);
  m.set(0, -1, 7, K.ink);
  m.set(-1, 0, 6, K.pink);
  m.set(0, 0, 6, K.pink);
  eye(m, -3, 0, 4, -1);
  eye(m, 1, 0, 4, 1);
  m.set(-4, -2, 4, K.blush);
  m.set(3, -2, 4, K.blush);
  for (let x = -4; x <= 3; x++) for (let z = -2; z <= 4; z++) if (inE(x, 0, z, 0, 0, 1.4, 4.2, 1, 3.6)) m.set(x, 4, z, H.band);
  for (let x = -5; x <= 4; x++)
    for (let y = 5; y <= 9; y++)
      for (let z = -3; z <= 5; z++) if (inE(x, y, z, 0, 7.3, 1.2, 5.2, 2.8, 4.4)) m.set(x, y, z, y > 7 && (x + z) % 3 === 0 ? H.hat[1] : H.hat[0]);
  return m;
}

export function makeHedgehog() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  inner.add(part(hogBody(), -0.5, 0, -0.5));
  const head = new THREE.Group();
  head.add(part(hogHead(), -0.5, -0.5, -0.5));
  const neck = new THREE.Group();
  neck.position.set(0, 7.5 * S, 1 * S);
  head.position.set(0, 2.2 * S, 2.6 * S);
  neck.add(head);
  inner.add(neck);
  let shyK = 1, ph = 0;
  function update(dt, t, s) {
    shyK += ((s.shy ?? 0) - shyK) * Math.min(1, dt * 3.5);
    const hp = s.happy ?? 0, bk = s.bake ?? 0, up = 1 - shyK;
    ph += dt * (3 + hp * 4);
    const shiver = shyK * Math.sin(t * 38) * 0.045, breathe = 1 + Math.sin(t * 2) * 0.02 * up;
    inner.rotation.set(shyK * 0.32, 0, shiver);
    inner.scale.set(1 + shyK * 0.06, (1 - shyK * 0.1) * breathe, 1 + shyK * 0.06);
    inner.position.y = up * hp * Math.abs(Math.sin(ph)) * 1.4 + shyK * 1.4;
    const hs = 1 - shyK * 0.62;
    head.scale.setScalar(hs);
    neck.rotation.x = shyK * 1.05 + up * bk * (0.18 + Math.sin(t * 6) * 0.14);
    neck.rotation.z = up * (hp * Math.sin(ph * 0.5) * 0.12 + Math.sin(t * 0.9) * 0.04);
    neck.position.z = (1 - shyK * 2.2) * S;
  }
  return { group, update };
}

function snailBody() {
  const m = new VoxelModel(S);
  for (let x = -9; x <= 9; x++)
    for (let y = 0; y <= 2; y++)
      for (let z = -3; z <= 2; z++) {
        const taper = x < -5 ? (x + 9) / 4 : 1;
        if (!inE(x, y, z, 0, 0.5, -0.5, 9.8, 2.6 * Math.max(0.5, taper), 3.2)) continue;
        m.set(x, y, z, y === 0 ? N.foot : pick(N.body, ((x * 3 + z) & 3) / 4));
      }
  for (let x = 5; x <= 10; x++)
    for (let y = 1; y <= 7; y++)
      for (let z = -3; z <= 3; z++) if (inE(x, y, z, 8, 4, 0, 3, 3.6, 3.2)) m.set(x, y, z, pick(N.body, ((y + z) & 3) / 4));
  m.set(9, 3, 3, K.blush);
  m.set(6, 3, 3, K.blush);
  m.set(7, 2, 3, 0x4a7a6a);
  m.set(8, 2, 3, 0x4a7a6a);
  m.set(8, 2, 2, 0x4a7a6a);
  return m;
}

function snailStalks() {
  const m = new VoxelModel(S);
  for (const x of [-2, 1]) {
    for (let y = 0; y <= 5; y++) m.set(x, y, 0, N.body[y & 1]);
    for (let dx = 0; dx <= 1; dx++) for (let dy = 6; dy <= 7; dy++) for (let z = 0; z <= 1; z++) m.set(x + dx - (x < 0 ? 1 : 0), dy, z, K.white);
    const px = x < 0 ? x - 1 : x + 1;
    m.set(px, 6, 2, K.ink);
    m.set(px, 7, 2, K.ink);
    m.set(x < 0 ? px + 1 : px - 1, 7, 2, K.white);
  }
  return m;
}

function snailShell() {
  const m = new VoxelModel(S);
  const R = 7.2;
  for (let x = -8; x <= 7; x++)
    for (let y = -8; y <= 7; y++) {
      const rr = Math.hypot(x + 0.5, y + 0.5);
      if (rr > R) continue;
      const th = Math.atan2(y + 0.5, x + 0.5), u = (rr - (th + Math.PI) * 0.62) / 2.6, f = u - Math.floor(u);
      const half = Math.round(Math.sqrt(Math.max(0, 1 - (rr / (R + 0.6)) ** 2)) * 3.2);
      for (let z = -half; z <= half; z++) {
        const c = f < 0.28 ? N.swirl : rr < 2 ? N.swirl : pick(N.shell, ((x + y + z) & 7) / 8);
        m.set(x, y, z, Math.abs(z) < half ? N.shell[2] : c);
      }
    }
  const top = [-1, 7];
  for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) m.set(top[0] + dx, top[1] + 1, dz, dx || dz ? N.petal : N.heart);
  m.set(top[0], top[1] + 2, 0, N.petal);
  m.set(top[0] + 1, top[1] + 1, 1, N.leaf);
  return m;
}

export function makeSnail() {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  inner.add(part(snailBody(), -0.5, 0, -0.5));
  const shell = new THREE.Group();
  shell.add(part(snailShell(), -0.5, -0.5, -0.5));
  shell.position.set(-1.5 * S, 8.6 * S, -0.5 * S);
  inner.add(shell);
  const head = new THREE.Group(), stalks = new THREE.Group();
  stalks.add(part(snailStalks(), -0.5, 0, -0.5));
  head.position.set(8.5 * S, 6.8 * S, 0.5 * S);
  head.add(stalks);
  inner.add(head);
  let sleepK = 1, ph = 0;
  function update(dt, t, s) {
    sleepK += ((s.sleep ?? 0) - sleepK) * Math.min(1, dt * 2.5);
    const hp = s.happy ?? 0, aw = 1 - sleepK;
    ph += dt * (2 + hp * 5);
    const br = Math.sin(t * (1.1 + aw * 1.2));
    shell.scale.set(1 + br * 0.02, 1 + br * 0.03, 1);
    shell.rotation.z = aw * hp * Math.sin(ph) * 0.08 + br * 0.015;
    stalks.scale.set(1, 0.22 + 0.78 * aw, 1);
    stalks.rotation.z = aw * (Math.sin(t * 1.7) * 0.12 + hp * Math.sin(ph * 1.3) * 0.2);
    stalks.rotation.x = aw * Math.sin(t * 1.3) * 0.1;
    head.position.y = (6.8 - sleepK * 1.6) * S;
    inner.rotation.y = aw * hp * Math.sin(ph * 0.5) * 0.15;
    inner.scale.set(1 + aw * hp * Math.sin(ph) * 0.04, 1, 1);
  }
  return { group, update };
}
