import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox, solids } from "./vox.js";
import { C } from "./palette.js";
import { WALLG, GEARS, GEAR_Z, TREAD, LEVER, VINEPOT, PIT, HALL, PEND, LIFT, BELLS, P } from "./layout.js";
import { gearGeo, bellGeo, gearVox, bubbleMaterial } from "./shapes.js";

const lambert = (emissive = 0x000000) => new THREE.MeshLambertMaterial({ vertexColors: true, emissive });

function post(m, x, z, w, d, h, r, cap = C.brass[0]) {
  for (let i = 0; i < w; i++) for (let k = 0; k < d; k++) for (let y = 0; y < h; y++) {
    const edge = i === 0 || i === w - 1 || k === 0 || k === d - 1 || y === h - 1;
    if (!edge) continue;
    m.set(x + i, y, z + k, y === h - 1 ? cap : y < 2 ? C.stone[3] : (y % 6 === 0 ? C.brass[1] : pick(C.wood, r())));
  }
}

export function buildMachine(r, uTime) {
  const [cx0, cz0] = P.CRATE;
  const solid = solids([
    [WALLG.x0 + 1, 0, WALLG.z0 + 1, WALLG.x1 - 2, WALLG.h - 2, WALLG.z1 - 2],
    [HALL.x0 + 1, 0, HALL.z - 3, HALL.x0 + 4, HALL.beam - 1, HALL.z + 2],
    [HALL.x1 - 5, 0, HALL.z - 3, HALL.x1 - 2, HALL.beam - 1, HALL.z + 2],
    [HALL.x0, HALL.beam + 1, HALL.z - 4, HALL.x1 - 1, HALL.beam + 5, HALL.z + 3],
    [cx0 - 4, 0, cz0 - 3, cx0 + 3, 6, cz0 + 2],
  ]);
  const m = new Vox(1, solid), glow = new Vox(1);

  for (let x = WALLG.x0; x < WALLG.x1; x++) for (let y = 0; y < WALLG.h; y++) for (let z = WALLG.z0; z < WALLG.z1; z++) {
    const front = z === WALLG.z1 - 1, side = x === WALLG.x0 || x === WALLG.x1 - 1, top = y === WALLG.h - 1;
    if (!front && !side && !top && z !== WALLG.z0) continue;
    const postX = (x - WALLG.x0) % 18 < 3;
    const seam = (x - WALLG.x0) % 6 === 5;
    let c = postX ? (y % 8 === 0 ? C.brass[0] : pick(C.woodDark, r())) : y % 12 === 0 ? C.brass[1] : seam ? 0x8a5a36 : pick([0xc89464, 0xbc8858, 0xd09c6a], r());
    if (y < 3) c = pick(C.stone, r());
    if (front && !postX && y > 3 && (x * 7 + y * 3) % 23 === 0) c = C.brass[2];
    m.set(x, y, z, c);
  }
  for (let x = WALLG.x0 - 2; x < WALLG.x1 + 1; x++) for (let z = WALLG.z0 - 1; z < WALLG.z1 + 3; z++) {
    m.set(x, WALLG.h, z, z === WALLG.z1 + 2 ? C.brass[0] : pick(C.tile, r()));
    if (z < WALLG.z1 + 1) m.set(x, WALLG.h + 1, z, (x & 3) === 0 ? C.tileHi : pick(C.tile, r()));
  }
  for (const g of GEARS) {
    m.box(Math.round(g.x) - 1, Math.round(g.y) - 1, WALLG.z1, 2, 2, 1, C.iron[0]);
    for (let a = 0; a < 24; a++) {
      const t = (a / 24) * Math.PI * 2, x = Math.round(g.x + Math.cos(t) * (g.r + 2.5)), y = Math.round(g.y + Math.sin(t) * (g.r + 2.5));
      if (a % 2 === 0) m.set(x, y, WALLG.z1 - 1, 0x7a4c2e);
    }
  }
  for (let x = 88; x < 94; x++) for (let y = 34; y < 37; y++) m.set(x, y, GEAR_Z - 1, C.iron[(x + y) & 1]);

  for (const z of [TREAD.z - 6, TREAD.z + 6]) {
    for (let i = -8; i <= 8; i++) {
      const y = Math.round(TREAD.y - Math.abs(i) * (TREAD.y / 8));
      for (let yy = Math.max(0, y - 1); yy <= y; yy++) m.set(TREAD.x + i, yy, z, i % 3 === 0 ? C.brass[0] : pick(C.wood, r()));
    }
    m.box(TREAD.x - 1, TREAD.y - 1, z, 2, 2, 1, C.iron[0]);
  }
  for (let z = TREAD.z - 6; z <= TREAD.z + 6; z++) m.set(TREAD.x, TREAD.y, z, C.iron[1]);
  m.box(TREAD.x - 1, TREAD.y - 5, TREAD.z - 7, 2, 4, 1, 0x7a4a2a);
  m.box(TREAD.x, TREAD.y - 8, TREAD.z - 7, 1, 3, 1, 0x6a3e24);

  m.box(LEVER.x - 1, 0, LEVER.z - 1, 3, 5, 3, C.stone[3]);
  m.box(LEVER.x - 1, 5, LEVER.z - 1, 3, 1, 3, C.brass[0]);
  m.box(LEVER.x0 - 2, 0, LEVER.z - 2, 3, 3, 3, C.iron[0]);

  const [vx, vz] = VINEPOT;
  for (let x = -4; x < 4; x++) for (let z = -3; z < 3; z++) for (let y = 0; y < 5; y++) {
    const edge = x === -4 || x === 3 || z === -3 || z === 2;
    if (!edge && y < 4) continue;
    m.set(vx + x, y, vz + z, y === 4 ? (edge ? C.copper[2] : pick([0x6a4a3a, 0x5a3e30], r())) : y === 1 ? C.patina[1] : pick(C.copper, r()));
  }
  const sprouts = new Vox(1);
  for (const [dx, dz, h] of [[-2, -1, 3], [1, 0, 4], [-1, 1, 2], [2, -1, 2]]) {
    for (let y = 5; y < 5 + h; y++) sprouts.set(vx + dx, y, vz + dz, pick(C.ivy, r()));
    sprouts.set(vx + dx + 1, 4 + h, vz + dz, pick(C.ivyHi, r()));
    sprouts.set(vx + dx - 1, 3 + h, vz + dz, pick(C.ivyHi, r()));
  }

  for (let a = 0; a < 40; a++) {
    const t = (a / 40) * Math.PI * 2;
    m.set(Math.round(PIT.x + Math.cos(t) * (PIT.r - 0.5)), -12, Math.round(PIT.z + Math.sin(t) * (PIT.r - 0.5)), C.brassDark[0]);
  }

  for (const px of [HALL.x0, HALL.x1 - 6]) {
    for (let x = px; x < px + 6; x++) for (let z = HALL.z - 4; z < HALL.z + 4; z++) for (let y = 0; y < HALL.beam; y++) {
      const edge = x === px || x === px + 5 || z === HALL.z - 4 || z === HALL.z + 3;
      if (!edge) continue;
      m.set(x, y, z, y < 4 || y > HALL.beam - 4 ? C.stone[3] : y % 8 === 0 ? C.brass[0] : (z === HALL.z + 3 && (x === px + 2 || x === px + 3)) ? C.patina[1] : pick(C.stone, r()));
    }
  }
  for (let x = HALL.x0 - 1; x < HALL.x1 + 1; x++) for (let z = HALL.z - 5; z < HALL.z + 5; z++) for (let y = HALL.beam; y < HALL.beam + 7; y++) {
    const edge = z === HALL.z - 5 || z === HALL.z + 4 || y === HALL.beam || y === HALL.beam + 6 || x === HALL.x0 - 1 || x === HALL.x1;
    if (!edge) continue;
    m.set(x, y, z, y === HALL.beam + 6 ? pick(C.tile, r()) : y === HALL.beam + 1 && z === HALL.z + 4 ? C.brass[0] : (x + y) % 7 === 0 ? C.stone[3] : pick(C.brick, r()));
  }
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) {
    const d = Math.hypot(x, y);
    if (d > 6.4) continue;
    m.set(PEND.x + x, HALL.beam + 13 + y, HALL.z + 2, d > 5.4 ? C.brass[0] : C.face[0]);
    if (d < 1) m.set(PEND.x + x, HALL.beam + 13 + y, HALL.z + 3, C.hand);
  }
  for (let y = 0; y < 6; y++) m.set(PEND.x, HALL.beam + 13 + y, HALL.z + 3, C.hand);
  for (let x = 0; x < 4; x++) m.set(PEND.x + x, HALL.beam + 13, HALL.z + 3, C.hand);
  for (let x = PEND.x - 6; x <= PEND.x + 6; x++) m.box(x, HALL.beam + 6, HALL.z + 1, 1, 1, 1, C.brass[(x & 1)]);
  for (let i = -26; i <= 26; i++) {
    const y = Math.round((1 - Math.cos((i / 44) * 1.1)) * 6);
    m.set(PEND.x + i, Math.max(0, y), HALL.z + 6, C.brass[(i & 1)]);
    m.set(PEND.x + i, Math.max(0, y), HALL.z - 6, C.brassDark[0]);
  }

  const LX0 = LIFT.x - 7, LX1 = LIFT.x + 7, LZ0 = LIFT.z - 7;
  for (const x of [LX0 - 2, LX1]) post(m, x, LZ0 - 2, 2, 2, LIFT.top + 14, r);
  for (let x = LX0 - 2; x < LX1 + 2; x++) m.set(x, LIFT.top + 14, LZ0 - 2, C.brass[(x & 1)]);
  for (let x = LX0 - 2; x < LX1 + 2; x++) m.set(x, LIFT.top + 15, LZ0 - 1, C.brass[1]);
  for (let x = LIFT.x - 8; x < LIFT.x + 8; x++) for (let z = LIFT.shelfZ - 5; z < LIFT.shelfZ + 2; z++) m.set(x, LIFT.top, z, z === LIFT.shelfZ + 1 ? C.brass[0] : pick(C.plank, r()));
  for (const x of [LIFT.x - 8, LIFT.x + 7]) for (let y = 0; y < LIFT.top; y++) m.set(x, y, LIFT.shelfZ - 5, y % 6 === 0 ? C.brass[0] : pick(C.wood, r()));
  for (let y = LIFT.top + 14; y < HALL.beam; y += 1) m.set(LIFT.x, y, LZ0 - 1, (y & 1) ? C.iron[0] : C.iron[2]);
  for (let x = LIFT.x; x < HALL.x1 - 2; x++) m.set(x, HALL.beam - 1, LZ0 - 1, C.iron[1]);
  for (let z = LZ0 - 1; z > HALL.z + 3; z--) m.set(HALL.x1 - 3, HALL.beam - 1, z, C.iron[0]);

  for (const x of [BELLS.xs[0] - 10, BELLS.xs[3] + 9]) post(m, x, BELLS.z - 2, 2, 3, BELLS.y + 8, r);
  for (let x = BELLS.xs[0] - 12; x < BELLS.xs[3] + 13; x++) for (let z = BELLS.z - 2; z < BELLS.z + 1; z++) {
    m.set(x, BELLS.y + 8, z, pick(C.wood, r()));
    if (z === BELLS.z) m.set(x, BELLS.y + 9, z, (x & 3) === 0 ? C.brass[0] : pick(C.woodDark, r()));
  }
  for (let x = BELLS.xs[0] - 13; x < BELLS.xs[3] + 14; x++) for (let z = BELLS.z - 3; z < BELLS.z + 2; z++) m.set(x, BELLS.y + 10, z, (x + z) % 4 === 0 ? C.tileHi : pick(C.tile, r()));
  BELLS.xs.forEach((bx, i) => {
    for (let k = 0; k < 3; k++) glow.set(bx - 1 + k, BELLS.y + 9, BELLS.z + 1, C.bellRibbon[i]);
    glow.set(bx, BELLS.y + 8, BELLS.z + 1, C.bellRibbon[i]);
    m.box(bx, BELLS.y + 6, BELLS.z - 1, 1, 2, 1, C.iron[0]);
  });

  const cx = cx0, cz = cz0;
  for (let x = cx - 5; x < cx + 5; x++) for (let z = cz - 4; z < cz + 4; z++) for (let y = 0; y < 8; y++) {
    const edge = x === cx - 5 || x === cx + 4 || z === cz - 4 || z === cz + 3 || y === 7;
    if (!edge) continue;
    const frame = (x === cx - 5 || x === cx + 4) && (z === cz - 4 || z === cz + 3) || y === 7 && (x === cx - 5 || x === cx + 4 || z === cz + 3 || z === cz - 4);
    m.set(x, y, z, frame ? C.woodDark[0] : (y + x) % 3 === 0 ? C.plank[2] : pick(C.plank, r()));
  }

  const frame = m.mesh(lambert(), { cast: false });
  const glowMesh = new THREE.Mesh(glow.geometry(0.02, { cull: true }), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const sproutMesh = sprouts.mesh(lambert(0x0a1a04), { cast: false });

  const gearMat = lambert(0x1a1000);
  const gears = GEARS.map((g, i) => {
    const grp = new THREE.Group(), inner = new THREE.Mesh(gearGeo(g.r, g.teeth, { thick: i === 0 ? 3 : 2, rnd: r }), gearMat);
    inner.castShadow = i < 2;
    grp.add(inner);
    grp.userData.spin = inner;
    return grp;
  });

  const treadGroup = new THREE.Group();
  const tw = new Vox(1);
  for (const z of [-5, 4]) {
    for (let a = 0; a < 90; a++) {
      const t = (a / 90) * Math.PI * 2;
      for (const rr of [TREAD.r, TREAD.r - 0.9]) tw.set(Math.round(Math.cos(t) * rr), Math.round(Math.sin(t) * rr), z, a % 15 === 0 ? C.brass[2] : pick(C.wood, r()));
    }
    for (let s = 0; s < 6; s++) {
      const t = (s / 6) * Math.PI * 2;
      for (let k = 1; k < TREAD.r - 1; k++) tw.set(Math.round(Math.cos(t) * k), Math.round(Math.sin(t) * k), z, C.woodDark[0]);
    }
  }
  for (let s = 0; s < 22; s++) {
    const t = (s / 22) * Math.PI * 2, x = Math.round(Math.cos(t) * (TREAD.r - 0.5)), y = Math.round(Math.sin(t) * (TREAD.r - 0.5));
    for (let z = -4; z < 4; z++) tw.set(x, y, z, s % 2 ? C.plank[0] : C.plank[2]);
  }
  for (let a = 0; a < 20; a++) {
    const t = (a / 20) * Math.PI * 2;
    tw.set(Math.round(Math.cos(t) * 3.4), Math.round(Math.sin(t) * 3.4), -7, C.copper[a & 1]);
    tw.set(Math.round(Math.cos(t) * 2.4), Math.round(Math.sin(t) * 2.4), -7, C.copper[2]);
  }
  tw.box(-1, -1, -7, 2, 2, 13, C.iron[0]);
  const treadMesh = new THREE.Mesh(tw.geometry(0.05), lambert(0x140a04));
  treadMesh.castShadow = true;
  treadMesh.receiveShadow = true;
  treadGroup.add(treadMesh);
  treadGroup.position.set(TREAD.x, TREAD.y, TREAD.z);

  const lever = new THREE.Group();
  const lv = new Vox(1);
  for (let x = LEVER.x0 - LEVER.x; x < LEVER.x1 - LEVER.x; x++) lv.box(x, 0, -1, 1, 1, 2, x % 4 === 0 ? C.brass[0] : pick(C.wood, r()));
  lv.box(LEVER.x0 - LEVER.x - 1, -3, -1, 2, 3, 2, C.iron[1]);
  lv.box(LEVER.x1 - LEVER.x - 7, 1, -3, 8, 1, 6, C.cushion[1]);
  lv.box(LEVER.x1 - LEVER.x - 7, 2, -3, 8, 1, 1, C.cushionTrim);
  lv.box(LEVER.x1 - LEVER.x - 7, 2, 2, 8, 1, 1, C.cushionTrim);
  lv.box(-1, -1, -2, 2, 2, 4, C.brassLit);
  const leverMesh = new THREE.Mesh(lv.geometry(0.04), lambert(0x140a04));
  leverMesh.castShadow = false;
  lever.add(leverMesh);
  lever.position.set(LEVER.x, 6, LEVER.z);
  const leverLampMat = new THREE.MeshBasicMaterial({ color: 0xff5040 });
  const leverLamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), leverLampMat);
  leverLamp.position.set(LEVER.x, 7.6, LEVER.z + 1.6);

  const pendulum = new THREE.Group();
  const pv = new Vox(1);
  for (let y = -PEND.len + 8; y < 0; y++) pv.box(0, y, 0, 1, 1, 1, y % 6 === 0 ? C.brass[2] : C.brassDark[0]);
  pv.box(-2, -3, -1, 5, 3, 3, C.brass[0]);
  const pendMesh = new THREE.Mesh(pv.geometry(0.03), lambert(0x140a00));
  pendMesh.position.x = -0.5;
  pendMesh.castShadow = true;
  pendulum.add(pendMesh);
  const bv = new Vox(1);
  for (let x = -7; x <= 7; x++) for (let y = -7; y <= 7; y++) for (let z = -1; z <= 1; z++) {
    const d = Math.hypot(x, y);
    if (d > 7.2 || (z !== 0 && d > 6.2)) continue;
    let c = d > 6.2 ? C.brassDark[0] : d > 5.2 ? C.brass[1] : C.brass[0];
    if (z === 1 && d < 3.4) c = (Math.abs(x) + Math.abs(y)) % 2 ? C.brassLit : 0xffc23a;
    if (z === 1 && d >= 3.4 && d < 5 && Math.abs(Math.sin(Math.atan2(y, x) * 4)) < 0.3) c = 0xffc23a;
    bv.set(x, y, z, c);
  }
  const bobMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
  const bob = new THREE.Mesh(bv.geometry(0.03), bobMat);
  bob.position.set(0, -PEND.len + 4, 0);
  bob.castShadow = true;
  pendulum.add(bob);
  pendulum.position.set(PEND.x, PEND.y, PEND.z);

  const platform = new THREE.Group();
  const plv = new Vox(1);
  for (let x = -6; x < 6; x++) for (let z = -6; z < 6; z++) {
    const rim = x === -6 || x === 5 || z === -6 || z === 5;
    plv.set(x, 0, z, rim ? C.brass[(x + z) & 1] : pick(C.plank, r()));
    if (rim && (x & 1) === 0) plv.set(x, -1, z, C.brassDark[0]);
  }
  for (const [x, z] of [[-6, -6], [5, -6]]) plv.box(x, 1, z, 1, 3, 1, C.iron[0]);
  plv.box(-6, 4, -6, 12, 1, 1, C.iron[2]);
  const platMesh = new THREE.Mesh(plv.geometry(0.04), lambert(0x140a04));
  platMesh.castShadow = false;
  platform.add(platMesh);
  const liftLampMat = new THREE.MeshBasicMaterial({ color: 0x40ff60 });
  const liftLamp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.8, 1.8), liftLampMat);
  liftLamp.position.set(6.5, 5, -6);
  platform.add(liftLamp);
  platform.position.set(LIFT.x, 0, LIFT.z);

  const smallGear = new THREE.Group();
  const sgInner = new THREE.Mesh(gearGeo(GEARS[3].r, GEARS[3].teeth, { rnd: r }), gearMat);
  smallGear.add(sgInner);
  smallGear.userData.spin = sgInner;
  gears[3] = smallGear;

  const bigGear = gears[0];

  const bellMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
  const bells = BELLS.xs.map((bx, i) => {
    const g = new THREE.Group(), b = new THREE.Mesh(bellGeo(C.bellRibbon[i], r), i === 0 ? bellMat : bellMat.clone());
    b.castShadow = false;
    g.add(b);
    g.position.set(bx, BELLS.y + 6, BELLS.z);
    g.userData.mat = b.material;
    return g;
  });

  const vine = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), 96);
  vine.frustumCulled = false;
  vine.castShadow = false;
  const vc = new THREE.Color();
  for (let i = 0; i < 96; i++) vine.setColorAt(i, vc.setHex(i % 5 === 0 ? pick(C.ivyHi, r()) : i % 7 === 3 ? C.flower[(i >> 3) % 5] : pick(C.ivy, r())));
  vine.count = 0;

  const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), bubbleMaterial(uTime));
  bubble.renderOrder = 6;
  bubble.visible = false;

  return { vox: [m], frame, glowMesh, sproutMesh, gears, bigGear, smallGear, treadGroup, lever, leverLamp, leverLampMat, pendulum, bob, bobMat, platform, liftLampMat, bells, vine, bubble };
}
