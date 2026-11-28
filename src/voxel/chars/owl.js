import * as THREE from "three";
import { VoxelModel } from "../mesher.js";
import { skinMerge } from "../skin.js";

const S = 0.68, NECK = 14, EYE_X = 4.5, EYE_Y = 22.5, LID_TOP = 25, SHOULDER = [8.6, 15, -0.5];
const C = {
  dark: 0x4a2e22, mid: 0x7a4e34, mid2: 0x6e4530, lit: 0xa8744a, cream: 0xf2dfbc, creamLit: 0xfaebd0, creamDark: 0xcfae80,
  ring: 0x6b4a3a, eye: 0xffd24a, eyeLit: 0xffe384, eyeDeep: 0xf0ae2c, pupil: 0x1a1226, white: 0xffffff, ink: 0x3a2418,
  beak: 0xf0a040, beakDark: 0xc87a2a, blush: 0xf4a0a4, brass: 0xd9a441, brassLit: 0xf6d47c, leaf: 0x7cc35a, leafDark: 0x4f9a3e,
  gold: 0xffd24a, goldLit: 0xfff0a8,
};

const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
glowMat.color.setScalar(1.7);

class ShellModel extends VoxelModel {
  constructor(size) {
    super(size);
    this.inner = new Set();
  }

  has(x, y, z) {
    const k = this.key(x, y, z);
    return this.cells.has(k) || this.inner.has(k);
  }
}

function part(size, build, pivot = [0, 0, 0], material) {
  const m = new ShellModel(size);
  build(m);
  const mesh = material ? new THREE.Mesh(m.geometry(0.03), material) : m.mesh();
  mesh.castShadow = !material;
  mesh.position.set(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const pulse = (v, a, b) => (v > a && v < b ? Math.sin(((v - a) / (b - a)) * Math.PI) : 0);
const backOut = (x) => 1 + 2.70158 * (x - 1) ** 3 + 1.70158 * (x - 1) ** 2;

function rnd(x, y, z) {
  let h = (Math.floor(x) * 73856093) ^ (Math.floor(y) * 19349663) ^ (Math.floor(z) * 83492791);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function blob(m, [x0, y0, z0, x1, y1, z1], inside, color) {
  const at = (x, y, z) => inside(x + 0.5, y + 0.5, z + 0.5);
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      for (let z = z0; z <= z1; z++) {
        if (!at(x, y, z)) continue;
        if (at(x + 1, y, z) && at(x - 1, y, z) && at(x, y + 1, z) && at(x, y - 1, z) && at(x, y, z + 1) && at(x, y, z - 1)) m.inner.add(m.key(x, y, z));
        else m.set(x, y, z, color(x + 0.5, y + 0.5, z + 0.5));
      }
}

const blobby = (x, y, z, rx, ry, rz, e) => (Math.abs(x) / rx) ** e + (Math.abs(y) / ry) ** e + (Math.abs(z) / rz) ** e;

function heart(x, y, r = 5.4) {
  const ax = Math.abs(x);
  if ((ax - EYE_X) ** 2 + (y - EYE_Y) ** 2 <= r * r) return true;
  const yp = 13.5 + (5.4 - r) * 1.3;
  return y >= yp && y <= EYE_Y && ax <= ((y - yp) / (EYE_Y - yp)) * (EYE_X + r);
}

const eyeDist = (x, y) => Math.min(Math.hypot(x - EYE_X, y - EYE_Y), Math.hypot(x + EYE_X, y - EYE_Y));
const chestIn = (x, y) => (x / 7) ** 2 + ((y - 8.5) / 7) ** 2 < 1;
const CHEVRONS = [[-3, 12], [3, 12], [0, 9], [-3, 6], [3, 6], [0, 3]];

function feather(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), r = rnd(x, y, z);
  if (j % 3 === 0 && (((i + Math.floor(j / 3) * 2) % 4) + 4) % 4 === 0 && z < 3) return C.lit;
  return r < 0.13 ? C.lit : r > 0.88 ? C.dark : r > 0.6 ? C.mid2 : C.mid;
}

function chest(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y);
  for (const [cx, cy] of CHEVRONS)
    if ((j === cy && (i === cx - 1 || i === cx)) || (j === cy + 1 && (i === cx - 2 || i === cx + 1))) return C.creamDark;
  return rnd(x, y, z) < 0.15 ? C.creamLit : C.cream;
}

function headColor(x, y, z) {
  if (z > 1.5 && heart(x, y)) {
    const d = eyeDist(x, y);
    if (d > 2.5 && d <= 3.25) return C.ring;
    if ((Math.abs(x) - 6) ** 2 / 2.2 + (y - 18.3) ** 2 / 0.8 < 1) return C.blush;
    if (!heart(x, y, 4.5)) return C.creamDark;
    return rnd(x, y, z) < 0.12 ? C.creamLit : C.cream;
  }
  if (z > 1 && y < 16 && chestIn(x, y)) return chest(x, y, z);
  return feather(x, y, z);
}

function tuft(m, side) {
  const X = (i) => (side > 0 ? i : -1 - i);
  const rows = [[29, 5, 9, -3, 1], [30, 6, 9, -2, 1], [31, 7, 10, -2, 0], [32, 8, 10, -1, 0], [33, 9, 11, -1, 0], [34, 10, 11, -1, 0], [35, 11, 11, -1, -1]];
  for (const [y, a, b, za, zb] of rows)
    for (let i = a; i <= b; i++)
      for (let z = za; z <= zb; z++) m.set(X(i), y, z, y >= 33 || (i === a && z === zb) ? C.lit : rnd(i, y, z) < 0.3 ? C.mid : C.dark);
  m.set(X(10), 35, 0, C.lit);
}

function leaf(m) {
  const cells = [[-8, 30, 1], [-9, 31, 1], [-10, 31, 0], [-9, 32, 0], [-10, 32, 1], [-11, 32, 0], [-10, 33, 0], [-11, 33, 1], [-12, 33, 0], [-11, 34, 0], [-12, 34, 1], [-12, 35, 0]];
  for (const [x, y, vein] of cells) m.set(x - 1, y, -2, x === -8 ? C.leafDark : vein ? C.leafDark : C.leaf);
}

function spectacles(m) {
  for (let i = -9; i <= 8; i++)
    for (let j = 17; j <= 27; j++) {
      const x = i + 0.5, y = j + 0.5;
      for (const cx of [-EYE_X, EYE_X]) {
        const d = Math.hypot(x - cx, y - EYE_Y);
        if (d > 3.2 && d <= 4.2) m.set(i, j, 5, y > EYE_Y && x < cx ? C.brassLit : C.brass);
      }
    }
}

function beak(m) {
  for (const i of [-1, 0]) {
    m.set(i, 19, 5, C.beak);
    m.set(i, 19, 6, C.beak);
    m.set(i, 18, 5, C.beakDark);
  }
}

function eyes(m) {
  for (let i = -8; i <= 7; i++)
    for (let j = 19; j <= 26; j++) {
      const x = i + 0.5, y = j + 0.5, cx = x < 0 ? -EYE_X : EYE_X, ox = x - cx, oy = y - EYE_Y;
      const d = Math.hypot(ox, oy);
      if (d > 2.5) continue;
      let c = oy > 0.5 ? C.eyeLit : oy < -0.5 ? C.eyeDeep : C.eye;
      if (d <= 1.5) c = (ox === -1 && oy === 1) || (ox === 1 && oy === -1) ? C.white : C.pupil;
      m.set(i, j, 5, c);
    }
}

function lids(m) {
  for (let i = -8; i <= 7; i++)
    for (let j = 19; j <= 25; j++) {
      const x = i + 0.5, y = j + 0.5, cx = x < 0 ? -EYE_X : EYE_X;
      if (Math.hypot(x - cx, y - EYE_Y) > 2.6) continue;
      m.set(i, j, 6, y - EYE_Y < -1.5 ? C.dark : rnd(i, j, 6) < 0.25 ? C.mid : C.lit);
    }
}

function squint(m) {
  for (const cx of [-5, 4])
    for (const [ox, oy] of [[-2, -1], [-1, 0], [0, 1], [1, 0], [2, -1]]) m.set(cx + ox, 22 + oy, 5, C.ink);
}

function bodyHalf(y) {
  const v = 1 - ((y - 8.5) / 8.5) ** 2;
  return v > 0 ? 10.5 * (1 + 0.08 * ((8.5 - y) / 8.5)) * Math.sqrt(v) : 0;
}

function wing(side) {
  return (m) => blob(m, [-6, -14, -6, 5, 1, 5], (x, y, z) => {
    const e = ((y + 6) / 6.2) ** 2 + (z / 4.2) ** 2;
    if (e > 1) return false;
    const xc = bodyHalf(SHOULDER[1] + y) - SHOULDER[0] + 0.3;
    return Math.abs(x * side - xc) <= 0.6 + Math.sqrt(1 - e);
  }, (x, y, z) => {
    const r = rnd(x, y, z), row = Math.floor(-y);
    if (y < -9) return (Math.floor(z) & 1) ^ (row & 1) ? C.dark : C.mid2;
    if (row % 3 === 0 && y < -3) return C.lit;
    if (y > -3) return r < 0.35 ? C.lit : C.mid;
    return r < 0.12 ? C.lit : r > 0.85 ? C.dark : C.mid;
  });
}

function feet(m) {
  for (const side of [-1, 1]) {
    const X = (i) => (side > 0 ? i : -1 - i);
    for (const [dx, len] of [[-1, 3], [0, 4], [1, 3]])
      for (let k = 0; k < len; k++) m.set(X(3 + dx), 0, 2 + k, k === len - 1 ? C.dark : C.beak);
    m.set(X(3), 0, 1, C.beak);
    m.set(X(3), 0, 0, C.dark);
  }
}

function question(m) {
  const rows = [".xxxx.", "xx..xx", "....xx", "...xx.", "..xx..", "..xx..", "......", "..xx.."];
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (ch === ".") return;
    const y = rows.length - 1 - j;
    for (let z = 0; z < 2; z++) m.set(i, y, z, j < 2 || (j === 2 && i > 3) ? C.goldLit : C.gold);
  }));
}

export class OwlModel {
  constructor(tock) {
    this.a = tock;
    this.root = new THREE.Group();
    this.rig = new THREE.Group();
    this.root.add(this.rig);

    this.body = part(S, (m) => blob(m, [-12, 1, -11, 11, 15, 9], (x, y, z) => {
      if (y > 14 && z > 4) return false;
      const egg = 1 + 0.06 * ((8.5 - y) / 8.5);
      return blobby(x / egg, y - 8.5, z + 1, 10.5, 8.5, 8.5, 2) <= 1;
    }, (x, y, z) => (z > 1 && chestIn(x, y) ? chest(x, y, z) : feather(x, y, z))));

    this.head = new THREE.Group();
    this.head.position.y = NECK * S;
    this.headMesh = part(S, (m) => {
      blob(m, [-12, 10, -11, 11, 32, 8], (x, y, z) => blobby(x, y - 21, z + 1, 11, 10.5, 8.5, 2.3) <= 1 && !(z > 4.6 && heart(x, y)), headColor);
      tuft(m, 1);
      tuft(m, -1);
      leaf(m);
      spectacles(m);
      beak(m);
    }, [0, NECK, 0]);
    this.eyes = part(S, eyes, [0, NECK, 0]);
    this.squint = part(S, squint, [0, NECK, 0]);
    this.squint.visible = false;
    this.lids = part(S, lids, [0, LID_TOP, 0]);
    this.lids.position.y = (LID_TOP - NECK) * S;
    this.lids.visible = false;
    this.head.add(this.headMesh, this.eyes, this.squint, this.lids);

    this.wingL = part(S, wing(-1));
    this.wingR = part(S, wing(1));
    this.feet = part(S, feet);
    this.rig.add(this.feet, this.body, this.head, this.wingL, this.wingR);

    this.question = part(0.8, question, [3, 0, 1], glowMat);
    this.question.visible = false;
    this.root.add(this.question);

    this.h = 0;
    this.yaw = 0;
    this.headYaw = 0;
    this.tilt = 0;
    this.tiltTarget = 0;
    this.nextTilt = 0;
    this.nextBlink = 0;
    this.blinkAt = -10;
    this.qt = 0;
    this.skin = skinMerge(this.root);
  }

  update(dt, t, height, look) {
    const a = this.a, hint = a.view.name === "hint", k = a.view.time ?? 0;
    this.h += ((hint ? 1 : 0) - this.h) * Math.min(1, dt * 7);
    this.qt = hint ? k : this.qt + dt;
    const h = this.h, c = hint ? k % 2.4 : 0, q = this.qt;

    let ang = 0;
    if (look) ang = Math.atan2(look.x - a.x, Math.max(look.y - a.y + 60, 30));
    this.yaw += (ang * 0.25 - this.yaw) * Math.min(1, dt * 2);
    this.headYaw += (clamp(ang * 0.5, -0.55, 0.55) - this.headYaw) * Math.min(1, dt * 3);
    this.root.rotation.y = this.yaw;

    if (t < this.blinkAt || t < this.nextTilt - 20) {
      this.blinkAt = -10;
      this.nextBlink = t + 1;
      this.nextTilt = t + 1;
    }
    if (t >= this.nextBlink) {
      this.blinkAt = t;
      this.nextBlink = t + 3 + Math.random() * 2;
    }
    if (t >= this.nextTilt) {
      this.tiltTarget = this.tiltTarget ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.13 + Math.random() * 0.12);
      this.nextTilt = t + (this.tiltTarget ? 1.4 + Math.random() * 1.2 : 2.5 + Math.random() * 3);
    }
    const tiltGoal = hint ? -0.16 + Math.sin(k * 5) * 0.05 : this.tiltTarget;
    this.tilt += (tiltGoal - this.tilt) * Math.min(1, dt * 4);

    const breath = Math.sin(t * 1.7) * (1 - h);
    const pp = (t + 3) % 8, puff = pp < 0.55 ? Math.sin((pp / 0.55) * Math.PI) ** 0.6 : 0;
    const crouch = hint ? pulse(c, 0.62, 0.82) : 0, air = hint ? pulse(c, 0.82, 1.3) : 0, land = hint ? pulse(c, 1.3, 1.5) : 0;
    const squash = crouch * 0.08 + land * 0.07;
    const sy = 1 + breath * 0.022 + h * 0.07 + puff * 0.03 - squash + air * 0.04;
    const sx = 1 - breath * 0.01 - h * 0.035 + puff * 0.09 + squash * 0.8 - air * 0.02;
    this.body.scale.set(sx, sy, sx);

    this.rig.position.y = air * 2;
    this.rig.rotation.z = Math.sin(t * 0.8) * 0.035 * (1 - h) + Math.sin(t * 0.37) * 0.015;
    this.rig.rotation.x = -h * 0.06;

    this.head.position.y = NECK * S * sy + h * 0.5;
    this.head.rotation.set(Math.sin(t * 0.6) * 0.03 - h * 0.08, this.headYaw, this.tilt + Math.sin(pp * 40) * 0.05 * puff);

    const wx = SHOULDER[0] * S * sx, wy = SHOULDER[1] * S * sy, wz = SHOULDER[2] * S;
    this.wingL.position.set(-wx, wy, wz);
    this.wingR.position.set(wx, wy, wz);
    const rest = breath * 0.015 + puff * 0.22;
    this.wingL.rotation.z = -rest - air * 0.35 * h;
    this.wingR.rotation.z = rest + h * (2.3 + Math.sin(q * 9) * 0.12);
    this.wingR.rotation.x = -h * 0.35;

    const bt = t - this.blinkAt;
    const lid = hint ? 0 : bt < 0.14 ? bt / 0.14 : bt < 0.29 ? 1 : bt < 0.47 ? 1 - (bt - 0.29) / 0.18 : 0;
    const happy = hint && c > 0.25 && c < 1.75;
    this.eyes.visible = !happy;
    this.squint.visible = happy;
    this.lids.visible = !happy && lid > 0.02;
    this.lids.scale.y = Math.max(0.02, lid);

    const pop = hint ? backOut(Math.min(1, k / 0.35)) : 1;
    this.question.visible = h > 0.03;
    this.question.scale.setScalar(Math.max(0.001, h * pop));
    this.question.position.set(0, 31 + Math.sin(q * 3.2) * 1.1 + air * 2, 0);
    this.question.rotation.set(0, q * 2.4, Math.sin(q * 2.1) * 0.12);

    this.root.position.set(a.x, height, a.y);
    this.skin.sync();
  }
}
