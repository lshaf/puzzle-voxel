import * as THREE from "three";
import { pick, glowMat } from "../../kit.js";
import { Vox, vmesh, ball, disc } from "./vox.js";
import { C } from "./palette.js";
import { STAR_TOWER, P } from "./layout.js";
import { tower, finialStar } from "./castle.js";

const R = Math.round;
export const CAGE_Y = 66, TOP_Y = 58, RIM = 69;

function buildStarTower(r) {
  const v = new Vox(2), gl = new Vox(2), door = new Vox(2);
  const cx = R(STAR_TOWER.x / 2), cz = R(STAR_TOWER.z / 2);
  tower(v, gl, r, cx, cz, 4, 0, 30, 0, { windows: 3, finial: false, cool: true });
  disc(v, cx, 30, cz, 5.6, 1, () => pick(C.trim, r()));
  for (let a = 0; a < 8; a++) {
    const ang = a * Math.PI / 4, bx = cx + R(Math.sin(ang) * 3), bz = cz + R(Math.cos(ang) * 3), front = Math.cos(ang) > 0.5;
    for (let y = 31; y < 37; y++) (front ? door : v).set(front ? R(Math.sin(ang) * 3) : bx, y, front ? R(Math.cos(ang) * 3) : bz, y === 36 || y === 31 ? C.gold[0] : pick(C.brass, r()));
  }
  disc(v, cx, 37, cz, 4.4, 1, () => pick(C.gold, r()));
  for (let j = 0; j < 10; j++) {
    const rr = 5.2 * (1 - j / 10) ** 0.85;
    for (let i = -6; i <= 6; i++)
      for (let k = -6; k <= 6; k++) {
        const d = Math.hypot(i, k);
        if (d > rr + 0.3 || d < rr - 1.6) continue;
        v.set(cx + i, 38 + j, cz + k, j % 3 === 0 ? pick(C.roofHi, r()) : pick(C.roof, r()));
      }
  }
  finialStar(gl, cx, 47, cz);
  for (let z = cz + 4; z <= cz + 7; z++) v.set(cx, 35, z, pick(C.wood, r()));
  for (const dz of [-1, 0, 1]) for (const dy of [-1, 0, 1]) if (dz || dy) v.set(cx + 1, 35 + dy, cz + 6 + dz, C.brass[1]);
  for (let y = 0; y < 3; y++) for (let x = -1; x <= 1; x++) {
    v.set(cx + x, y, cz + 4, null);
    v.set(cx + x, y, cz + 4, y === 2 && x !== 0 ? C.trim[0] : C.door[(x + y) & 1]);
  }
  const body = vmesh(v, null, { cast: true });
  const glow = vmesh(gl, glowMat, { jitter: 0 });
  const doorM = vmesh(door, null, { jitter: 0.04 });
  doorM.position.set(cx * 2, 0, cz * 2);
  return { body, glow, door: doorM };
}

function buildBasket(r) {
  const v = new Vox(1);
  for (let x = -4; x < 4; x++)
    for (let z = -4; z < 4; z++)
      for (let y = 0; y < 5; y++) {
        const wall = x === -4 || x === 3 || z === -4 || z === 3;
        if (!wall && y > 0) continue;
        v.set(x, y, z, y === 4 ? C.gold[(x + z) & 1] : (x + y + z) % 2 ? C.wood[0] : C.wood[2]);
      }
  for (const [x, z] of [[-4, -4], [3, -4], [-4, 3], [3, 3]]) for (let y = 5; y < 8; y++) v.set(x, y, z, 0xd8dcf0);
  const group = new THREE.Group();
  const m = vmesh(v, null, { cast: true, jitter: 0.08 });
  group.add(m);
  group.position.set(P.BASKET[0], TOP_Y, P.BASKET[1]);
  return group;
}

function buildPlate(r) {
  const v = new Vox(1), group = new THREE.Group();
  disc(v, 0, 0, 0, 7.2, 2, (i, j, k) => (j === 1 && Math.hypot(i, k) > 6.2 ? C.gold[(i + k) & 1] : pick(C.stone, r())));
  for (let a = 0; a < 14; a++) {
    const t = a / 13 * Math.PI * 1.2 + 0.9;
    v.set(R(Math.cos(t) * 3.6), 2, R(Math.sin(t) * 3.6), C.gold[0]);
    if (a > 3 && a < 10) v.set(R(Math.cos(t) * 2.6 + 1), 2, R(Math.sin(t) * 2.6), C.gold[1]);
  }
  const base = new Vox(1);
  disc(base, 0, -2, 0, 8.4, 2, () => pick(C.stoneDark, r()));
  const top = vmesh(v, null, { cast: false, jitter: 0.05 });
  group.add(top, vmesh(base, null, { jitter: 0.05 }));
  group.position.set(P.PLATE[0], 0, P.PLATE[1]);
  return { group, top };
}

function planetMesh(rad, cols, r, ring = false) {
  const v = new Vox(1);
  ball(v, 0, 0, 0, rad, (i, j, k) => (Math.abs(j) < 0.8 ? cols[0] : pick(cols, r())));
  if (ring) for (let a = 0; a < 16; a++) v.set(R(Math.cos(a * 0.39) * (rad + 1.6)), 0, R(Math.sin(a * 0.39) * (rad + 1.6)), C.gold[0]);
  const m = new THREE.Mesh(v.geometry(0.05), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x18142a }));
  m.castShadow = false;
  return m;
}

export const ARMS = [{ len: 7, y: 11 }, { len: 11, y: 8.5 }, { len: 15, y: 6.5 }];

function buildMachine(r) {
  const group = new THREE.Group(), v = new Vox(1), gl = new Vox(1), dust = new Vox(1);
  disc(v, 0, 0, 0, 8.6, 3, (i, j, k) => (j === 2 ? (Math.hypot(i, k) > 7.4 ? C.gold[(i + k) & 1] : pick(C.brass, r())) : pick(C.stone, r())));
  for (let y = 3; y < 13; y++) disc(v, 0, y, 0, 1.2, 1, () => (y % 3 ? C.brass[0] : C.gold[0]));
  ball(gl, 0, 15, 0, 2.4, () => pick(C.gold, r()));
  for (let y = 3; y < 7; y++) for (let k = -3; k <= 3; k++) v.set(-6 + (y & 1), y, k, k % 2 ? C.brass[1] : C.gold[2]);
  const body = vmesh(v, null, { cast: true, jitter: 0.05 });
  const glow = new THREE.Mesh(gl.geometry(0), glowMat);
  group.add(body, glow);
  const arms = [], cols = [[0xff9a6a, 0xffb48a, 0xe8804a], [0x7ad0ff, 0x9ae0ff, 0x5ab8e8], [0x8ae07a, 0xa8f090, 0x6ac85a]];
  ARMS.forEach((a, i) => {
    const pivot = new THREE.Group(), bar = new Vox(1);
    for (let x = 1; x <= a.len; x++) bar.set(x, 0, 0, x % 2 ? C.brass[0] : C.brass[2]);
    for (let y = 0; y < (14 - a.y); y++) bar.set(0, y, 0, C.brass[1]);
    const barM = new THREE.Mesh(bar.geometry(0.03), body.material);
    barM.position.set(0, a.y - 0.5, -0.5);
    pivot.add(barM);
    const pl = planetMesh(1.4 + i * 0.5, cols[i], r, i === 1);
    pl.position.set(a.len + 0.5, a.y + 1.6, 0);
    if (i < 2) pivot.add(pl);
    pivot.rotation.y = i * 2.1;
    group.add(pivot);
    arms.push({ pivot, planet: pl });
  });
  for (let i = -11; i <= 11; i++)
    for (let k = -11; k <= 11; k++)
      for (let j = 0; j <= 9; j++) {
        const e = (i / 11) ** 2 + (k / 10) ** 2 + (j / 9) ** 2;
        if (e > 1 + Math.sin(i * 1.1 + k * 0.7) * 0.07) continue;
        if (e < 0.75 && j < 7) continue;
        dust.set(i, j, k, j > 6 ? pick(C.dust, r()) : (i + j) % 4 === 0 ? 0xc8c8dc : pick(C.rock, r()));
      }
  for (const [x, y, z] of [[3, 9, 2], [-4, 8, 3], [0, 9, -2]]) dust.set(x, y, z, 0xfff4d0);
  const dustM = new THREE.Mesh(dust.geometry(0.07), body.material);
  dustM.castShadow = false;
  dustM.receiveShadow = true;
  group.add(dustM);
  group.position.set(P.MACHINE[0], 0, P.MACHINE[1]);
  return { group, arms, dust: dustM, planet: arms[2].planet };
}

function buildPillar(r) {
  const v = new Vox(1);
  ball(v, -8, 3, 6, 5, (i, j, k) => (j > 2 ? pick(C.dust, r()) : pick(C.rock, r())), 0.9);
  for (let y = 0; y < 18; y++) disc(v, 0, y, 0, y < 2 ? 3.4 : 2.2, 1, () => (y % 5 === 0 ? pick(C.trim, r()) : pick(C.stone, r())));
  disc(v, 0, 18, 0, 3, 1, (i, j, k) => (Math.hypot(i, k) > 2 ? C.gold[0] : C.stone[1]));
  const m = vmesh(v, null, { cast: true, jitter: 0.05 });
  const g = new THREE.Group();
  g.add(m);
  g.position.set(P.PILLAR[0], 0, P.PILLAR[1]);
  return g;
}

export function buildTower(root, r) {
  const st = buildStarTower(r);
  const basket = buildBasket(r);
  const plate = buildPlate(r);
  const machine = buildMachine(r);
  const pillar = buildPillar(r);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshLambertMaterial({ color: 0xe0e4f8 }));
  rope.castShadow = false;
  root.add(st.body, st.glow, st.door, basket, plate.group, machine.group, pillar, rope);
  root.add(machine.planet);
  machine.planet.position.set(P.PILLAR[0], 20.5, P.PILLAR[1]);
  const spin = [0, 0, 0];
  function update(dt, t, s) {
    st.door.rotation.y = -s.cageOpen * 1.9;
    basket.position.y = s.basketY;
    basket.rotation.z = Math.sin(t * 1.4) * 0.03 * (s.basketY > 2 ? 1 : 0);
    const len = RIM - (s.basketY + 8);
    rope.scale.y = Math.max(0.1, len);
    rope.position.set(P.BASKET[0], s.basketY + 8 + len / 2, P.BASKET[1]);
    plate.top.position.y = -s.press * 0.9;
    const k = s.spin;
    for (let i = 0; i < 3; i++) {
      spin[i] += dt * k * (1.4 - i * 0.35);
      machine.arms[i].pivot.rotation.y = i * 2.1 + spin[i];
    }
    machine.dust.visible = s.dust < 1;
    machine.dust.position.y = -s.dust * 8;
    machine.dust.scale.set(1 + s.dust * 0.4, Math.max(0.02, 1 - s.dust), 1 + s.dust * 0.4);
    const pl = machine.planet;
    if (s.planetAt === 2) {
      const a = machine.arms[2];
      if (pl.parent !== a.pivot) {
        a.pivot.add(pl);
        pl.position.set(ARMS[2].len + 0.5, ARMS[2].y + 1.6, 0);
      }
    } else pl.position.set(s.planet.x, s.planet.y, s.planet.z);
  }
  return { update, machine, basket, plate: plate.group, pillar, door: st.door };
}
