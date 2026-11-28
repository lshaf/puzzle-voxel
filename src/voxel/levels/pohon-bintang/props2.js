import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox, lambert, basic, mk, ball, cyl, line, star } from "./kit2.js";
import { C } from "./palette.js";
import { P, DOOR, FUNGI, GEAR, TRUNK, SEQ } from "./layout.js";
import { surfZ } from "./tree.js";

export function buildDoor(r) {
  const g = new THREE.Group();
  const v = new Vox(1), sun = new Vox(1);
  const x0 = DOOR.x - DOOR.half - 5, x1 = DOOR.x + DOOR.half + 5, zf = DOOR.front;
  const archTop = (x) => DOOR.h - 6 + Math.sqrt(Math.max(0, DOOR.half * DOOR.half - (x - DOOR.x) ** 2)) * 0.55;
  for (let x = x0; x < x1; x++)
    for (let y = 0; y < DOOR.h + 12; y++) {
      const open = Math.abs(x + 0.5 - DOOR.x) < DOOR.half && y < archTop(x + 0.5);
      if (open) continue;
      const edgeX = x === x0 || x === x1 - 1, rim = !open && y < archTop(x + 0.5) + 2 && Math.abs(x + 0.5 - DOOR.x) < DOOR.half + 2;
      if (y > DOOR.h + 4 && Math.abs(x + 0.5 - DOOR.x) > DOOR.half + 4 - (y - DOOR.h - 4)) continue;
      for (let z = zf - 5; z < zf; z++) {
        const front = z === zf - 1;
        v.set(x, y, z, rim && front ? pick(C.carve, r()) : front && (y + x) % 7 === 0 ? pick(C.stoneDark, r()) : y < 2 && r() < 0.5 ? pick(C.moss, r()) : edgeX && r() < 0.3 ? pick(C.moss, r()) : pick(C.stone, r()));
      }
    }
  for (const [sx] of [P.SOCKET_L, P.SOCKET_R]) for (let dx = -3; dx <= 3; dx++) for (let dy = -3; dy <= 3; dy++) if (Math.hypot(dx, dy) < 3.6) v.set(Math.floor(sx) + dx, P.SOCKET_Y + dy, zf - 1, Math.hypot(dx, dy) > 2.6 ? pick(C.carve, r()) : 0x3a3a48);
  for (let dx = -5; dx <= 5; dx++)
    for (let dy = -5; dy <= 5; dy++) {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      if (d < 3 || (d < 5.2 && Math.cos(a * 8) > 0.3)) sun.set(DOOR.x + dx, DOOR.h + 6 + dy, zf, d < 3 ? 0xffe08a : 0xffc860);
    }
  const pl = [P.PULLEY_L, P.PULLEY_R];
  for (const p of pl) ball(v, p[0], p[1], p[2], 2.2, 2.2, 1.2, () => pick(C.brassDark, r()));
  line(v, [P.WINDMILL[0] + 3, 30, P.WINDMILL[1] + 2], P.PULLEY_L, () => pick(C.twig, 0.4));
  line(v, [P.CLOCK[0] - 3, 34, P.CLOCK[1]], P.PULLEY_R, () => pick(C.twig, 0.4));
  line(v, [GEAR[0] - 4, GEAR[1] - 1, GEAR[2] - 3], [GEAR[0] + 3, GEAR[1] - 1, GEAR[2] + 1], () => pick(C.twig, r()));
  line(v, [GEAR[0] + 3, GEAR[1] - 1, GEAR[2] + 1], [GEAR[0] + 6, GEAR[1] + 2, GEAR[2] + 2], () => pick(C.twig, r()));
  const bowl = new Vox(1);
  cyl(bowl, 0, 0, 5, 0, 3, (x, y, z, d) => (d > 3.8 || y === 0 ? pick(C.root, r()) : null));
  for (const vv of bowl.map.values()) v.set(vv.x + P.SAP[0], vv.y, vv.z + P.SAP[1], vv.c);
  const frame = mk(v, lambert, true);
  const sunMat = basic(0.25);
  const sunMesh = mk(sun, sunMat, false, { jitter: 0.02 });
  g.add(frame, sunMesh);

  const lv = new Vox(1);
  for (const side of [-1, 1]) {
    const ox = side < 0 ? 0 : DOOR.half;
    for (let x = 0; x < DOOR.half; x++)
      for (let y = 0; y < DOOR.h + 2; y++) {
        const wx = DOOR.x + (side < 0 ? -DOOR.half + x : x);
        if (y >= archTop(wx + 0.5) + 0.5) continue;
        for (let z = 0; z < 3; z++) lv.set(x + ox, y, z, z === 2 && (x === 2 || x === DOOR.half - 3) ? pick(C.carve, r()) : z === 2 && y % 6 === 0 ? pick(C.stoneDark, r()) : pick(C.stone, r()));
      }
  }
  const leafM = mk(lv, lambert, false);
  leafM.position.set(DOOR.x - DOOR.half, 0, zf - 4);
  g.add(leafM);
  const leaves = [leafM];

  const stones = [P.SOCKET_L, P.SOCKET_R].map(([sx, sz]) => {
    const sv = new Vox(1);
    for (let dx = -3; dx <= 2; dx++) for (let dy = -3; dy <= 2; dy++) if (Math.hypot(dx + 0.5, dy + 0.5) < 3) sv.set(dx, dy, 0, Math.hypot(dx + 0.5, dy + 0.5) < 1.4 ? 0xfff0b0 : 0xffc860);
    sv.set(-1, 0, 1, 0x8a5a20);
    sv.set(0, 0, 1, 0x8a5a20);
    const mat = basic(0.45);
    const m = mk(sv, mat, false, { jitter: 0.03 });
    m.position.set(sx + 0.5, 3, zf + 0.6);
    g.add(m);
    return { mesh: m, mat };
  });
  const ropes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 1, 0.7).translate(0, -0.5, 0), new THREE.MeshLambertMaterial({ color: 0x9a7a56 }), 2);
  ropes.frustumCulled = false;
  ropes.top = [[P.PULLEY_L[0] + 2, P.PULLEY_L[1], P.PULLEY_L[2] + 1], [P.PULLEY_R[0] - 2, P.PULLEY_R[1], P.PULLEY_R[2] + 1]];
  g.add(ropes);

  const plate = new THREE.Group();
  const pv = new Vox(1);
  cyl(pv, 0, 0, 6, 0, 2, (x, y, z, d) => (d > 5 ? pick(C.stoneDark, r()) : pick(C.stone, r())));
  for (const [x, z] of [[-1, 0], [0, 0], [-2, -2], [0, -3], [2, -2], [1, 0]]) pv.set(x, 2, z, 0xd8c070);
  plate.add(mk(pv, lambert, false));
  plate.position.set(P.PLATE[0], 0, P.PLATE[1]);
  g.add(plate);
  const button = new THREE.Group();
  const bv = new Vox(1);
  cyl(bv, 0, 0, 3, 0, 2, () => pick(C.stem, r()));
  ball(bv, 0, 2, 0, 3, 2.4, 3, (dx, dy) => (dy < 0 ? null : dy > 0.6 ? 0xffffff : pick(C.capRed, r())));
  button.add(mk(bv, lambert, false));
  button.position.set(P.BUTTON[0], 0, P.BUTTON[1]);
  g.add(button);

  const sapV = new Vox(1);
  ball(sapV, 0, 0, 0, 3.4, 4.4, 3.4, (dx, dy) => (dy > 0.5 ? 0xfff4c0 : dy > -0.2 ? 0xffd070 : 0xffb040));
  sapV.set(0, 5, 0, 0xfff4c0);
  const sapMat = basic(0.6);
  const sap = mk(sapV, sapMat, false, { trim: false, jitter: 0.02 });
  sap.position.set(P.SAP[0], 6, P.SAP[1]);
  g.add(sap);
  return { group: g, leaves, stones, ropes, plate, button, sap, sapMat, sunMat };
}

export function buildWindmill(r) {
  const g = new THREE.Group();
  const [wx, wz] = P.WINDMILL;
  g.position.set(wx, 0, wz);
  const v = new Vox(1);
  for (let y = 0; y < 22; y++) {
    const rr = 5.2 - y * 0.06;
    cyl(v, 0, 0, rr, y, y + 1, (x, yy, z, d) => (d > rr - 1.2 ? (yy % 5 === 0 ? pick(C.stoneDark, r()) : pick(C.stone, r())) : null));
  }
  for (let y = 22; y < 31; y++) {
    const rr = 6 - (y - 22) * 0.7;
    cyl(v, 0, 0, rr, y, y + 1, () => pick(y % 2 ? C.wood : C.woodDark, r()));
  }
  for (let y = 0; y < 6; y++) for (let x = -1; x <= 1; x++) v.set(x, y, 5, y > 4 ? pick(C.woodDark, r()) : pick(C.wood, r()));
  v.set(-3, 12, 4, 0xffe0a0);
  v.set(-3, 13, 4, 0xffe0a0);
  g.add(mk(v, lambert, true));

  const sails = new THREE.Group();
  sails.position.set(0, P.HUB_Y, 7);
  const sv = new Vox(1);
  for (let b = 0; b < 4; b++)
    for (let k = 2; k < 15; k++)
      for (let w = 0; w < 4; w++) {
        const a = (b * Math.PI) / 2, x = Math.round(Math.cos(a) * k - Math.sin(a) * w), y = Math.round(Math.sin(a) * k + Math.cos(a) * w);
        sv.set(x, y, 0, w === 0 ? pick(C.woodDark, r()) : (k + w) % 3 === 0 ? pick(C.woodDark, r()) : b % 2 ? pick(C.cream, r()) : pick(C.red, r()));
      }
  ball(sv, 0.5, 0.5, 0.5, 2, 2, 1.5, () => pick(C.brass, r()));
  sails.add(mk(sv, lambert, false, { trim: false }));
  g.add(sails);

  const iv = new Vox(1);
  for (let b = 0; b < 4; b++)
    for (let k = 1; k < 15; k += 1) {
      const a = (b * Math.PI) / 2 + 0.2, x = Math.round(Math.cos(a) * k), y = Math.round(Math.sin(a) * k);
      if (r() < 0.7) iv.set(x, y, 1, pick(C.ice, r()));
      if (r() < 0.25) for (let d = 1; d < 3; d++) iv.set(x, y - d, 1, C.ice[2]);
    }
  const ice = new THREE.Group();
  ice.position.copy(sails.position);
  ice.add(mk(iv, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a4a6a }), false, { trim: false }));
  const cap = new Vox(1);
  for (let y = 22; y < 31; y++) {
    const rr = 6.4 - (y - 22) * 0.7;
    for (let a = 0; a < 24; a++) {
      const x = Math.round(Math.cos(a / 3.82) * rr), z = Math.round(Math.sin(a / 3.82) * rr);
      if (z > -2 && r() < 0.5) cap.set(x, y, z, pick(C.cloud, r()));
    }
    if (y % 3 === 0) for (let d = 1; d < 4; d++) cap.set(Math.round(rr) - 1, 22 - d, 2, C.ice[0]);
  }
  const capM = mk(cap, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a3a5a }), false);
  ice.add(capM);
  capM.position.set(0, -P.HUB_Y, -7);
  g.add(ice);
  return { group: g, sails, ice };
}

export function buildClock(r) {
  const g = new THREE.Group();
  const [cx, cz] = P.CLOCK;
  g.position.set(cx, 0, cz);
  const v = new Vox(1), face = new Vox(1);
  for (let x = -6; x < 6; x++)
    for (let z = -5; z < 5; z++)
      for (let y = 0; y < 34; y++) {
        const edge = x === -6 || x === 5 || z === -5 || z === 4;
        if (!edge && y > 0 && y < 33) continue;
        const win = z === 4 && x > -3 && x < 2 && y > 3 && y < 17;
        if (win) continue;
        v.set(x, y, z, y === 0 || y === 33 || (y % 11 === 0) ? pick(C.woodDark, r()) : (x === -6 || x === 5) && z === 4 ? pick(C.brassDark, r()) : pick(C.wood, r()));
      }
  for (let y = 34; y < 42; y++) {
    const w = 7 - (y - 34);
    for (let x = -w; x < w; x++) for (let z = -5; z < 5; z++) if (Math.abs(z + 0.5) <= w) v.set(x, y, z, pick(C.roofBlue, r()));
  }
  for (let x = -2; x <= 1; x++) for (let y = 31; y <= 33; y++) v.set(x, y, 5, pick(C.woodDark, r()));
  for (let x = -3; x <= 2; x++) for (let z = -4; z < 4; z++) v.set(x, 3, z, pick(C.woodDark, r()));
  for (let dx = -5; dx <= 4; dx++)
    for (let dy = -5; dy <= 4; dy++) {
      const d = Math.hypot(dx + 0.5, dy + 0.5);
      if (d > 5) continue;
      face.set(dx, 24 + dy, 5, d > 4 ? 0xe0a848 : (dx === 0 && Math.abs(dy) === 4) || (dy === 0 && Math.abs(dx) === 4) ? 0x5a4a3a : 0xfff4dc);
    }
  for (let dx = -3; dx <= 2; dx++) for (let dy = -3; dy <= 2; dy++) if (Math.hypot(dx + 0.5, dy + 0.5) < 2.8) v.set(-6 + dx + 3, 12 + dy, 5, Math.hypot(dx + 0.5, dy + 0.5) > 1.8 ? pick(C.brassDark, r()) : 0x2a2030);
  g.add(mk(v, lambert, true));
  const faceMat = basic(0.85);
  g.add(mk(face, faceMat, false, { jitter: 0.02 }));
  const hands = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 1, 0.5).translate(0, 0.5, 0), new THREE.MeshLambertMaterial({ color: 0x4a3020 }), 2);
  hands.position.set(0, 24, 6.2);
  hands.frustumCulled = false;
  g.add(hands);
  const pv = new Vox(1);
  for (let y = 0; y < 9; y++) pv.set(0, -y, 0, pick(C.brassDark, r()));
  ball(pv, 0.5, -10, 0.5, 2, 2, 1, () => pick(C.brass, r()));
  const pend = new THREE.Group();
  pend.position.set(-0.5, 17, 2);
  pend.add(mk(pv, lambert, false, { trim: false }));
  g.add(pend);
  const bird = new THREE.Group();
  const bv = new Vox(1);
  ball(bv, 0, 0, 0, 1.6, 1.4, 1.8, () => pick(C.leafGold, r()));
  bv.set(0, 0, 2, 0xff9a30);
  bv.set(0, 1, 1, 0x2a2030);
  bird.add(mk(bv, lambert, false, { trim: false }));
  bird.position.set(-0.5, 32, 3);
  bird.scale.setScalar(0.001);
  g.add(bird);
  return { group: g, hands, pend, bird, faceMat };
}

export function buildFungi(r) {
  const v = new Vox(1);
  for (let dx = -6; dx <= 6; dx++)
    for (let dz = -6; dz <= 5; dz++) {
      const d = Math.hypot(dx / 6.2, (dz + 1) / 5.6);
      if (d > 1 || dz < -5) continue;
      v.set(dx, 0, dz, d > 0.85 ? pick(C.cream, r()) : (dx + dz) % 3 === 0 ? pick(C.honey, r()) : pick(C.leafGold, r()));
      if (d < 0.6) v.set(dx, -1, dz, pick(C.stem, r()));
    }
  const mesh = new THREE.InstancedMesh(v.geometry(0.06), lambert, 3);
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const yaw = FUNGI.map(([x, z]) => -Math.atan2(z - TRUNK.z, x - TRUNK.x) + Math.PI / 2);
  return { mesh, yaw };
}

export function buildGear(r) {
  const v = new Vox(1);
  for (let dx = -5; dx <= 5; dx++)
    for (let dy = -5; dy <= 5; dy++) {
      const d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      const tooth = d < 5.4 && d > 3.6 && Math.cos(a * 8) > 0.2;
      if ((d < 4 && d > 1.3) || tooth) for (let z = -1; z <= 0; z++) v.set(dx, dy, z, d < 2.4 ? pick(C.brassDark, r()) : pick(C.brass, r()));
    }
  const g = new THREE.Group();
  g.add(mk(v, lambert, false, { trim: false }));
  g.position.set(GEAR[0], GEAR[2], GEAR[1]);
  return g;
}

export function buildHive(r) {
  const g = new THREE.Group();
  g.position.set(P.HIVE[0], 0, P.HIVE[1]);
  const v = new Vox(1);
  for (let y = 0; y < 26; y++) v.set(Math.round(Math.sin(y * 0.15) * 1.2) - 6, y, 0, pick(C.twig, r()));
  for (let x = -6; x <= 1; x++) v.set(x, 26 - Math.round(Math.abs(x + 2) * 0.3), 0, pick(C.twig, r()));
  for (let y = 20; y < 25; y++) v.set(0, y, 0, pick(C.twig, r()));
  ball(v, 0, 15, 0, 4.4, 5.2, 4.4, (dx, dy) => (Math.floor((dy + 1) * 5) % 2 ? pick(C.hive, r()) : pick(C.honey, r())));
  for (let dx = -1; dx <= 0; dx++) for (let dy = 0; dy <= 1; dy++) v.set(dx, 12 + dy, 4, 0x3a2410);
  for (let y = 7; y < 10; y++) v.set(2, y, 2, C.honey[0]);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) v.set(x, 0, z, pick(C.honey, r()));
  g.add(mk(v, lambert, false));
  return { group: g };
}

export function buildVolcano(r) {
  const g = new THREE.Group();
  g.position.set(P.VOLCANO[0], 0, P.VOLCANO[1]);
  const v = new Vox(1), lava = new Vox(1);
  for (let y = 0; y < 14; y++) {
    const rr = 12 - y * 0.7;
    cyl(v, 0, 0, rr, y, y + 1, (x, yy, z, d) => (y > 11 && d < 3.4 ? null : yy > 10 && r() < 0.3 ? pick(C.rock, r()) : d > rr - 1 && r() < 0.15 ? pick(C.moss, r()) : pick(C.rock, r())));
  }
  cyl(lava, 0, 0, 3.4, 11, 12, () => pick(C.lava, r()));
  for (let y = 2; y < 11; y++) lava.set(Math.round(Math.sin(y * 0.6) * 1.5) + 1, y, Math.round(12 - y * 0.7), C.lava[0]);
  v.set(-3, 7, 7, 0x2a2030);
  v.set(2, 7, 7, 0x2a2030);
  for (let x = -2; x <= 1; x++) v.set(x, 5, 8, 0x2a2030);
  g.add(mk(v, lambert, true));
  const lavaMat = basic(1.1);
  g.add(mk(lava, lavaMat, false, { jitter: 0.04 }));
  return { group: g, lavaMat };
}

export function buildNest(r) {
  const g = new THREE.Group();
  const v = new Vox(1);
  cyl(v, 0, 0, 11, 0, 6, (x, y, z, d) => (d < 8.6 - (y < 2 ? 4 : 0) ? (y === 0 ? pick(C.twig, r()) : null) : (x * 3 + y * 5 + z) % 4 === 0 ? pick(C.leafGold, r()) : pick(C.twig, r())));
  for (let a = 0; a < 40; a++) {
    const t = a / 40 * Math.PI * 2;
    v.set(Math.round(Math.cos(t) * 11.5), 5 + (a % 2), Math.round(Math.sin(t) * 11.5), pick(C.twig, r()));
  }
  for (let a = 0; a < 6; a++) {
    const t = a / 6 * Math.PI * 2;
    ball(v, Math.cos(t) * 10, 6, Math.sin(t) * 10, 1.6, 1.2, 1.6, () => pick(C.leafHi, r()));
  }
  g.add(mk(v, lambert, false));
  g.position.set(P.NEST[0], 0, P.NEST[1]);
  return { group: g };
}

const GLYPHS = {
  glow: ["..#.#.#..", "...###...", "..#####..", "#.#####.#", "..#####..", "...###...", "..#.#.#.."],
  gust: [".####....", "#....#...", ".....#...", "#######..", "........#", "#######..", "...#.#..."],
  grow: ["....##...", "...####..", "..#####..", "..####...", "...##....", "...#.....", "..###...."],
  bubble: ["..####...", ".#....#..", "#..#...#.", "#.......#", "#.......#", ".#.....#.", "..#####.."],
  song: ["...####..", "...#..#..", "...#..#..", "...#..#..", ".###.###.", "####.####", ".##...##."],
  shrink: ["#.......#", ".#.....#.", "..#...#..", "...###...", "..#...#..", ".#.....#.", "#.......#"],
};
const SLOT = [2, 5, 0, 3, 1, 4];
const GLYPH_COL = { glow: 0xffe070, gust: 0xc8f4ff, grow: 0x9be86a, bubble: 0xffa8e8, song: 0xc8a0ff, shrink: 0x8ac8ff };

export function buildGlyphs() {
  const pos = [], col = [], gi = [], idx = [], c = new THREE.Color();
  SEQ.forEach((id, n) => {
    const q = SLOT[n], a = Math.PI * (1.12 + (q / 5) * 0.76), cx = P.NEST[0] + Math.cos(a) * 30, cz = P.NEST[1] + Math.sin(a) * 12 + 2, cy = 34 + Math.sin((q / 5) * Math.PI) * 6;
    const rows = GLYPHS[id];
    c.setHex(GLYPH_COL[id]);
    rows.forEach((row, ry) => {
      for (let rx = 0; rx < row.length; rx++) {
        if (row[rx] !== "#") continue;
        const x = cx + (rx - 4) * 0.9, y = cy + (3 - ry) * 0.9, z = cz, s = 0.45, b = pos.length / 3;
        pos.push(x - s, y - s, z, x + s, y - s, z, x - s, y + s, z, x + s, y + s, z);
        for (let k = 0; k < 4; k++) { col.push(c.r, c.g, c.b); gi.push(n); }
        idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
      }
    });
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2, x = cx + Math.cos(t) * 5.2, y = cy + Math.sin(t) * 5.2, s = 0.35, b = pos.length / 3;
      pos.push(x - s, y - s, cz - 0.2, x + s, y - s, cz - 0.2, x - s, y + s, cz - 0.2, x + s, y + s, cz - 0.2);
      for (let q = 0; q < 4; q++) { col.push(1, 0.95, 0.8); gi.push(n); }
      idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute("gi", new THREE.Float32BufferAttribute(gi, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const uB = { value: new Float32Array(6) };
  const mat = new THREE.ShaderMaterial({
    uniforms: { uB, uShow: { value: 0 } },
    vertexShader: `
      attribute vec3 color;
      attribute float gi;
      uniform float uB[6];
      uniform float uShow;
      varying vec3 vC;
      varying float vB;
      void main() {
        int i = int(gi + 0.5);
        float b = 0.0;
        for (int k = 0; k < 6; k++) if (k == i) b = uB[k];
        vC = color;
        vB = b;
        vec3 p = position;
        p.y += (1.0 - uShow) * -40.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vC;
      varying float vB;
      uniform float uShow;
      void main() {
        if (uShow < 0.01) discard;
        gl_FragColor = vec4(vC * (0.16 + vB * 2.2), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.visible = false;
  const spots = SEQ.map((id, n) => {
    const q = SLOT[n], a = Math.PI * (1.12 + (q / 5) * 0.76);
    return [P.NEST[0] + Math.cos(a) * 30, 34 + Math.sin((q / 5) * Math.PI) * 6, P.NEST[1] + Math.sin(a) * 12 + 2];
  });
  return { mesh, uB: uB.value, mat, spots, colors: SEQ.map((id) => GLYPH_COL[id]) };
}

export function buildStar(r, i) {
  const v = new Vox(1);
  star(v, 0, 0, 0, 5, i === 1 ? 0xfff4c0 : i === 2 ? 0xffe8a0 : 0xfff8d8, 0x8a6a3a);
  const mat = basic(0.5);
  const m = mk(v, mat, false, { trim: false, jitter: 0.02 });
  return { mesh: m, mat };
}

export { surfZ };
