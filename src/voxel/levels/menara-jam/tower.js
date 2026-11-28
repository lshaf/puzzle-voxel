import * as THREE from "three";
import { pick, patch, windMaterial } from "../../kit.js";
import { Vox, solids } from "./vox.js";
import { C } from "./palette.js";
import { TOWER, CLOCK, TINY, P } from "./layout.js";
import { gearGeo, handGeo, keyGeo, cuckooGeo } from "./shapes.js";

const T = TOWER;

function brick(x, y, z, r) {
  const corner = (x <= T.x0 + 2 || x >= T.x1 - 3) && (z >= T.z1 - 3 || z <= T.z0 + 2);
  if (corner) return ((y >> 2) + (x > 120 ? 1 : 0)) & 1 ? pick(C.stone, r()) : pick(C.stoneShade, r());
  if (y % 4 === 0) return pick(C.stoneShade, r()) === C.stoneShade[0] ? 0xc8a488 : 0xbe9a7e;
  const off = (y >> 2) & 1 ? 3 : 0;
  if ((x + z + off) % 6 === 0) return 0xb88466;
  const n = patch(x * 2.1, y * 1.7 + z, 1.2);
  return n > 0.5 ? C.brick[2] : n < -0.5 ? C.brick[3] : pick(C.brick, r() * 0.7);
}

function shellBox(m, x0, y0, z0, x1, y1, z1, col) {
  for (let x = x0; x < x1; x++)
    for (let y = y0; y < y1; y++)
      for (let z = z0; z < z1; z++) {
        if (x !== x0 && x !== x1 - 1 && z !== z0 && z !== z1 - 1 && y !== y1 - 1) continue;
        m.set(x, y, z, col(x, y, z));
      }
}

function hipRoof(m, x0, x1, z0, z1, y0, levels, r, color = null) {
  for (let j = 0; j < levels; j++) {
    const a0 = x0 + j, a1 = x1 - j, b0 = z0 + j, b1 = z1 - j;
    if (a1 - a0 < 2 || b1 - b0 < 1) break;
    for (let x = a0; x < a1; x++)
      for (let z = b0; z < b1; z++) {
        const edge = x === a0 || x === a1 - 1 || z === b0 || z === b1 - 1 || j === levels - 1 || b1 - b0 <= 2;
        if (!edge) continue;
        const ridge = (x === a0 || x === a1 - 1) && (z === b0 || z === b1 - 1);
        const c = color ?? (j === 0 ? C.brass[1] : ridge ? C.brass[0] : (x + j) % 5 === 0 ? C.roofHi : pick(C.roof, r()));
        m.set(x, y0 + j, z, c);
      }
  }
}

function arch(m, cx, y0, z, hw, h, fill, frame) {
  for (let x = -hw - 1; x <= hw; x++)
    for (let y = 0; y <= h + hw + 1; y++) {
      const top = y > h ? Math.hypot(x + 0.5, y - h) : 0;
      const isIn = y <= h ? x >= -hw && x < hw : top < hw;
      const isFrame = !isIn && (y <= h ? x === -hw - 1 || x === hw : top < hw + 1.2);
      if (isIn) fill(cx + x, y0 + y, z);
      else if (isFrame && frame) frame(cx + x, y0 + y, z);
    }
}

function symbol(g, kind, cx, cy, z) {
  const set = (x, y, c) => g.set(cx + x, cy + y, z, c);
  if (kind === 0) {
    for (let x = -2; x <= 2; x++) for (let y = -2; y <= 2; y++) if (x * x + y * y <= 5) set(x, y, C.sunSym);
    for (const [x, y] of [[0, 3], [0, -3], [3, 0], [-3, 0], [2, 2], [-2, 2], [2, -2], [-2, -2]]) set(x * (Math.abs(x) === 2 ? 1.2 : 1) | 0, y * (Math.abs(y) === 2 ? 1.2 : 1) | 0, 0xffa020);
  } else if (kind === 1) {
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 9 && (x - 1.6) ** 2 + (y - 0.8) ** 2 > 5) set(x, y, C.moonSym);
  } else if (kind === 2) {
    for (const [x, y] of [[0, 0], [0, 1], [0, 2], [0, 3], [1, 0], [-1, 0], [2, 0], [-2, 0], [3, 1], [-3, 1], [1, -1], [-1, -1], [2, -2], [-2, -2], [1, 1], [-1, 1], [0, -1]]) set(x, y, C.starSym);
  } else {
    for (let x = -3; x <= 3; x++) for (let y = -2; y <= 2; y++) if ((x / 3.4) ** 2 + ((y + 0.5) / 1.8) ** 2 <= 1 || (x + 1) ** 2 + (y - 1) ** 2 <= 2.2 || (x - 1.5) ** 2 + (y - 0.6) ** 2 <= 1.3) set(x, y, C.cloudSym);
  }
}

export function buildTower(r) {
  const roofIn = (x, y, z) => {
    const j = y - 66;
    if (j < 0 || j > 14) return false;
    return x > T.x0 - 2 + j && x < T.x1 + 1 - j && z > T.z0 - 2 + j && z < T.z1 + 1 - j;
  };
  const doorHole = (x, y, z) => x >= 115 && x < 125 && y >= 67 && y < 79 && z >= 17;
  const solid = solids([
    [T.x0 + 1, 4, T.z0 + 1, T.x1 - 2, 61, T.z1 - 2],
    [T.x0 - 1, 0, T.z0 - 1, T.x1, 2, T.z1],
    [T.x0 - 1, 62, T.z0 - 1, T.x1, 64, T.z1 - 1],
    [115, 79, 8, 124, 90, 17],
  ], (x, y, z) => roofIn(x, y, z) || (x > 106 && x < 133 && y > 62 && y < 83 && z > 15 && z < 27 && !doorHole(x, y, z)));
  const m = new Vox(1, solid), g = new Vox(1), sway = new Vox(1);
  for (let x = T.x0 - 2; x < T.x1 + 2; x++)
    for (let z = T.z0 - 2; z < T.z1 + 3; z++)
      for (let y = 0; y < 4; y++) {
        const edge = x <= T.x0 - 1 || x >= T.x1 || z >= T.z1 + 1 || z <= T.z0 - 1;
        if (!edge && y < 3) continue;
        m.set(x, y, z, y === 3 ? C.brass[(x + z) % 3 === 0 ? 2 : 0] : pick(C.stoneShade, r()));
      }
  shellBox(m, T.x0, 4, T.z0, T.x1, 62, T.z1, (x, y, z) => brick(x, y, z, r));
  for (const yb of [20, 40]) for (let x = T.x0 - 1; x <= T.x1; x++) for (const z of [T.z1]) m.set(x, yb, z, pick(C.stone, r()));
  for (let x = T.x0 - 2; x < T.x1 + 2; x++)
    for (let z = T.z0 - 2; z < T.z1 + 2; z++)
      for (let y = 62; y < 66; y++) {
        const edge = x <= T.x0 - 1 || x >= T.x1 || z >= T.z1 || z <= T.z0 - 1;
        if (!edge && y < 65) continue;
        m.set(x, y, z, y === 63 ? C.brass[(x >> 1) & 1] : y === 62 && (x & 1) ? C.stoneShade[1] : pick(C.stone, r()));
      }
  hipRoof(m, T.x0 - 2, T.x1 + 2, T.z0 - 2, T.z1 + 2, 66, 16, r);
  for (let x = 114; x < 126; x++) for (let z = 7; z < 19; z++) for (let y = 78; y < 92; y++) {
    const edge = x === 114 || x === 125 || z === 7 || z === 18;
    if (!edge) continue;
    const opening = y > 81 && y < 89 && ((x > 116 && x < 123) || (z > 9 && z < 16));
    const post = (x === 114 || x === 125) && (z === 7 || z === 18);
    if (opening && !post) {
      if (x === 114 || z === 18 || x === 125) g.set(x, y, z, y === 88 ? C.windowDeep : C.window);
      continue;
    }
    m.set(x, y, z, y === 78 || y === 91 ? C.brass[0] : post ? C.stone[3] : pick(C.stone, r()));
  }
  hipRoof(m, 113, 127, 6, 20, 92, 8, r);
  m.box(119, 100, 12, 2, 4, 2, C.brass[0]);
  m.box(119, 104, 12, 2, 1, 2, C.brassLit);
  m.box(119.5 | 0, 105, 12, 1, 8, 1, C.iron[0]);
  for (let y = 0; y < 5; y++) for (let x = 0; x < 6 - y; x++) sway.set(120 + x, 108 + y, 12, (x + y) & 1 ? C.red : C.white);

  for (let x = 106; x < 134; x++) for (let z = 15; z < 28; z++) for (let y = 62; y < 84; y++) {
    const edge = x === 106 || x === 133 || z === 27 || y === 83;
    if (!edge) continue;
    const door = z === 27 && x >= 115 && x < 125 && y >= 67 && y < 79;
    if (door) {
      m.set(x, y, 16, C.dark[(x + y) & 1]);
      continue;
    }
    const trim = z === 27 && (x === 106 || x === 133 || y === 62 || ((x === 114 || x === 125) && y >= 66 && y < 80) || (y === 79 && x >= 114 && x < 126));
    m.set(x, y, z, trim ? C.patina[(x + y) % 3] : (x + y) % 9 === 0 ? C.stone[3] : pick(C.face, r()));
  }
  for (let x = 113; x < 127; x++) for (let z = 24; z < 27; z++) m.set(x, 66, z, C.brass[(x + z) & 1]);
  for (let x = 113; x < 127; x++) m.set(x, 66, 27, C.brassLit);
  for (let j = 0; j < 15; j++)
    for (let x = 104 + j; x < 136 - j; x++)
      for (let z = 13; z < 30; z++) {
        const edge = x === 104 + j || x === 135 - j || j === 14 || z === 29;
        if (!edge) continue;
        if (z === 29 && x !== 104 + j && x !== 135 - j) {
          if (j < 13) m.set(x, 84 + j, 28, (x + j) % 4 === 0 ? C.patina[1] : pick(C.face, r()));
          continue;
        }
        m.set(x, 84 + j, z, x === 120 || x === 119 ? C.brass[0] : z === 29 ? C.brass[1] : (z + j) % 4 === 0 ? C.roofHi : pick(C.roof, r()));
      }
  for (let y = 0; y < 5; y++) for (let x = -2; x < 2; x++) if (Math.hypot(x + 0.5, y - 2) < 2.4) g.set(120 + x, 89 + y, 29, y === 2 && (x === -1 || x === 0) ? 0xffe8b0 : C.window);

  for (let x = -17; x < 17; x++)
    for (let y = -17; y < 17; y++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d > CLOCK.r + 1.4) continue;
      const cx = CLOCK.x + x, cy = CLOCK.y + y;
      if (d > CLOCK.r - 0.4) {
        m.set(cx, cy, 26, C.brass[1]);
        m.set(cx, cy, 27, d > CLOCK.r + 0.6 ? C.brassDark[0] : ((Math.atan2(y, x) * 6) | 0) & 1 ? C.brass[0] : C.brassLit);
        continue;
      }
      m.set(cx, cy, 26, C.face[1]);
      const tick = d > CLOCK.r - 2.6 && d < CLOCK.r - 1.2 && Math.abs(((Math.atan2(y + 0.5, x + 0.5) / (Math.PI * 2)) * 12 + 12.5) % 1 - 0.5) < 0.08;
      m.set(cx, cy, 27, tick ? C.faceRing : d < CLOCK.r - 1 && d > CLOCK.r - 1.7 ? C.copper[0] : (x + y) % 7 === 0 ? C.face[1] : C.face[0]);
    }
  [[0, 10.4], [1, 10.4], [2, 10.4], [3, 10.4]].forEach(([k, rr]) => {
    const a = Math.PI / 2 - k * (Math.PI / 2), cx = Math.round(CLOCK.x + Math.cos(a) * rr - 0.5), cy = Math.round(CLOCK.y + Math.sin(a) * rr - 0.5);
    symbol(g, k, cx, cy, 28);
  });

  arch(m, 120, 4, 26, 7, 12, (x, y, z) => {
    m.set(x, y, z, null);
    m.set(x, y, z - 1, (x === 120 || x === 119) ? C.woodDark[0] : y % 5 === 0 ? C.brass[0] : pick(C.wood, r()));
  }, (x, y, z) => m.set(x, y, z, (y & 1) ? C.stone[3] : C.stone[0]));
  m.box(117, 12, 25, 1, 2, 1, C.brassLit);
  m.box(122, 12, 25, 1, 2, 1, C.brassLit);
  for (const wx of [100, 140]) {
    arch(m, wx, 24, 26, 3, 7, (x, y, z) => {
      m.set(x, y, z - 1, null);
      g.set(x, y, z - 1, y === 24 + 5 || x === wx ? C.windowDeep : C.window);
    }, (x, y, z) => m.set(x, y, z, C.stone[(x + y) & 1]));
    for (let x = wx - 5; x < wx + 5; x++) for (let z = 26; z < 29; z++) m.set(x, 23, z, z === 28 ? C.wood[0] : C.woodDark[0]);
    for (let x = wx - 4; x < wx + 4; x++) for (let z = 26; z < 28; z++) if (r() < 0.8) sway.set(x, 24, z, pick(C.ivy, r()));
    for (let x = wx - 4; x < wx + 4; x += 2) sway.set(x + (r() < 0.5 ? 1 : 0), 25, 27, pick(C.flower, r()));
  }
  for (const [lx, side] of [[110, -1], [130, 1]]) {
    m.box(lx, 15, 26, 1, 1, 2, C.iron[0]);
    m.box(lx, 13, 27, 1, 2, 1, C.iron[1]);
    g.box(lx, 11, 27, 1, 2, 1, C.windowDeep);
    m.box(lx, 10, 27, 1, 1, 1, C.iron[0]);
  }
  for (let y = 4; y < 46; y++) for (const [x0, dx] of [[T.x0, 1], [T.x1 - 1, -1]]) {
    const k = Math.sin(y * 0.4 + x0) * 2 + 2 - y * 0.06;
    for (let i = 0; i < k; i++) if (r() < 0.75) m.set(x0 + i * dx, y, T.z1, r() < 0.15 ? pick(C.ivyHi, r()) : pick(C.ivy, r()));
    if (r() < 0.5 && y < 36) m.set(x0 - dx, y, T.z1 - 1 - Math.floor(r() * 3), pick(C.ivy, r()));
  }

  for (const [kx] of [P.HOUR, P.MINUTE]) {
    for (let x = kx - 3; x < kx + 3; x++) for (let z = 28; z < 32; z++) for (let y = 0; y < 10; y++) {
      const edge = x === kx - 3 || x === kx + 2 || z === 28 || z === 31 || y === 9;
      if (!edge) continue;
      m.set(x, y, z, y === 9 ? C.brass[0] : y === 0 || y === 8 ? C.stone[3] : pick(C.stoneShade, r()));
    }
  }
  for (let i = 0; i < 2; i++) m.set(P.HOUR[0] - 1, 10, 29 + i, C.hand);
  for (let i = 0; i < 3; i++) m.set(P.MINUTE[0] - 1, 10, 28 + i, C.hand);

  const tiny = new Vox(1);
  const X0 = TINY.x0, X1 = TINY.x1, Z0 = TINY.z0, Z1 = TINY.z1;
  for (let x = X0; x < X1; x++) for (let z = Z0; z < Z1; z++) tiny.set(x, 0, z, (x + z) & 1 ? C.dark[0] : C.dark[1]);
  for (let x = X0; x < X1; x++) for (let z = Z0; z < Z0 + 2; z++) for (let y = 1; y < 17; y++) tiny.set(x, y, z, y === 16 ? C.patina[0] : (y % 3 === 0 ? 0x4a3a54 : 0x3e3048));
  for (const sx of [X0, X1 - 2]) for (let x = sx; x < sx + 2; x++) for (let z = Z0; z < Z1; z++) for (let y = 1; y < 15 - Math.max(0, z - 24) * 0.8; y++) {
    const outer = (sx === X0 && x === X0) || (sx !== X0 && x === X1 - 1);
    tiny.set(x, y, z, outer ? (y % 4 === 0 ? C.stone[3] : pick(C.face, r())) : y % 3 === 0 ? 0x4a3a54 : 0x3e3048);
  }
  for (let x = X0 - 1; x <= X1; x++) for (let z = Z0 - 1; z < 19; z++) tiny.set(x, 20 - Math.floor((z - Z0 + 1) / 3), z, z === 18 ? C.brass[(x & 1)] : (x & 3) === 0 ? C.roofHi : pick(C.copper, r()));
  for (let x = X0; x < X1; x++) {
    if (x >= TINY.gap0 && x < TINY.gap1) continue;
    const post = (x - X0) % 3 === 0;
    for (let y = 1; y < (post ? 6 : 5); y++) tiny.set(x, y, Z1 - 2, post ? C.white : y === 3 ? C.plank[0] : null);
    if (!post) tiny.set(x, 4, Z1 - 2, C.plank[1]);
    if (!post) tiny.set(x, 2, Z1 - 2, C.plank[1]);
  }
  for (let y = 1; y < 12; y++) for (const x of [Math.floor(TINY.gap0) - 1, Math.ceil(TINY.gap1)]) tiny.set(x, y, Z1 - 2, y > 9 ? C.brass[0] : C.plank[2]);
  for (let x = Math.floor(TINY.gap0) - 1; x <= Math.ceil(TINY.gap1); x++) tiny.set(x, 11, Z1 - 2, C.brass[(x & 1)]);
  tiny.box(167, 1, 21, 4, 3, 5, C.wood[0]);
  tiny.box(166, 4, 20, 6, 1, 7, C.wood[2]);
  tiny.box(156, 1, 14, 3, 6, 2, C.wood[1]);
  tiny.box(156, 7, 14, 3, 1, 3, C.brass[0]);
  tiny.box(157, 1, 22, 2, 2, 2, C.cushion[0]);
  tiny.box(170, 17, 16, 2, 5, 2, C.brick[0]);
  tiny.box(169, 22, 15, 4, 1, 4, C.stone[3]);
  const tinyMesh = tiny.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), { cast: false, jitter: 0.05 });

  const board = new Vox(0.5);
  for (let x = 0; x < 18; x++) for (let y = 0; y < 16; y++) {
    const fx = x - 8.5, fy = y - 7.5, d = Math.hypot(fx, fy);
    let c = null;
    if (x === 0 || x === 17 || y === 0 || y === 15) c = C.brass[1];
    else if (d < 6.2 && d > 5.2) c = C.brass[0];
    else if (d <= 5.2) c = C.face[0];
    else c = 0xd8c0a0;
    if (d <= 5.2) {
      if (Math.abs(fy) < 0.9 && fx > 0 && fx < 2.4) c = C.hand;
      if (Math.abs(fx) < 0.6 && fy < 0 && fy > -3.2) c = C.hand;
      if (Math.hypot(fx - 3.8, fy) < 1.3) c = C.moonSym;
      if (Math.hypot(fx, fy + 4.1) < 1.2) c = C.starSym;
      if (d < 0.9) c = C.brass[2];
    }
    if (d > 6.4 && ((x === 16 && y === 7) || (x === 16 && y === 8))) c = C.moonSym;
    board.set(x, y, 0, c);
  }
  const boardMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  boardMat.color.setScalar(0.12);
  const boardMesh = new THREE.Mesh(board.geometry(0.02), boardMat);
  boardMesh.position.set(P.BOARD[0] - 4.5, 4, TINY.z0 + 2.05);

  const key = new THREE.Group();
  const keyMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2400 });
  const keyMesh = new THREE.Mesh(keyGeo(), keyMat);
  keyMesh.rotation.z = Math.PI / 2;
  key.add(keyMesh);
  key.position.set(P.KEY[0], 5.6, P.KEY[1]);

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const big = m.mesh(mat, { cast: false });
  const glowMatW = new THREE.MeshBasicMaterial({ vertexColors: true });
  const glow = new THREE.Mesh(g.geometry(0.03, { cull: true }), glowMatW);
  glow.castShadow = false;
  const flags = sway.mesh(windMaterial(0.05, 106), { cast: false });

  const handMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x100810 });
  const hour = new THREE.Group(), minute = new THREE.Group();
  hour.add(new THREE.Mesh(handGeo(8.5, 2.4, C.brass[0]), handMat));
  minute.add(new THREE.Mesh(handGeo(12.6, 1.4, C.copper[0]), handMat));
  hour.position.set(CLOCK.x, CLOCK.y, 29.2);
  minute.position.set(CLOCK.x, CLOCK.y, 30.3);

  const knobMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1600 });
  const knob = (x, tint) => {
    const k = new THREE.Group(), wheel = new THREE.Mesh(gearGeo(3.4, 8, { thick: 1.5 }), knobMat);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.6), new THREE.MeshLambertMaterial({ color: tint, emissive: tint, emissiveIntensity: 0.25 }));
    cap.position.set(0, 2.4, 1.2);
    wheel.add(cap);
    k.add(wheel);
    k.userData.wheel = wheel;
    k.position.set(x, 5.5, 32.6);
    return k;
  };
  const hourKnob = knob(P.HOUR[0] - 0.5, 0x8a5ac8), minuteKnob = knob(P.MINUTE[0] - 0.5, 0x3ab0a0);

  const doorMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const doorL = new THREE.Group(), doorR = new THREE.Group();
  const leaf = (dir) => {
    const v = new Vox(1);
    for (let x = 0; x < 5; x++) for (let y = 0; y < 12; y++) {
      const top = y > 8 && Math.hypot(dir > 0 ? x - 5 : x, y - 7) > 5.2;
      if (top) continue;
      v.set(dir > 0 ? x : -x - 1, y, 0, x === 0 || y === 0 ? C.patina[0] : (x + y) % 5 === 0 ? C.yellow : C.red);
    }
    v.set(dir > 0 ? 3 : -4, 5, 1, C.brassLit);
    return new THREE.Mesh(v.geometry(0.03), doorMat);
  };
  doorL.add(leaf(1));
  doorR.add(leaf(-1));
  doorL.position.set(115, 67, 27);
  doorR.position.set(125, 67, 27);

  const bird = new THREE.Group();
  const birdMesh = new THREE.Mesh(cuckooGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x101828 }));
  bird.add(birdMesh);
  bird.position.set(120, 68, 21);
  bird.scale.setScalar(0.9);

  const fgMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const fgeo = gearGeo(5, 8, { thick: 1.5 });
  const facade = [[101, 57], [139, 57], [134.5, 63.5]].map(([x, y], i) => {
    const gm = new THREE.Mesh(i === 2 ? gearGeo(3, 6, { thick: 1.5 }) : fgeo, fgMat);
    gm.position.set(x, y, 26.8);
    gm.castShadow = false;
    return gm;
  });

  const vane = new THREE.Group();
  const vv = new Vox(0.5);
  for (let x = -6; x <= 6; x++) vv.set(x, 0, 0, C.iron[0]);
  for (let x = -2; x <= 4; x++) for (let y = 1; y <= 6; y++) if ((x / 3.4) ** 2 + ((y - 3) / 2.8) ** 2 < 1) vv.set(x, y, 0, C.brass[(x + y) & 1]);
  for (let y = 5; y <= 9; y++) vv.set(4, y, 0, C.brass[0]);
  vv.set(5, 8, 0, C.red);
  vv.set(4, 10, 0, C.red);
  for (let y = 3; y <= 9; y++) vv.set(-4 - (y > 6 ? 1 : 0), y, 0, C.copper[(y & 1)]);
  vane.add(new THREE.Mesh(vv.geometry(0.03), fgMat));
  vane.position.set(120, 113, 12.5);

  return {
    big, glow, glowMat: glowMatW, flags, tinyMesh, boardMesh, boardMat, key, keyMat, hour, minute, hourKnob, minuteKnob,
    doorL, doorR, bird, facade, vane, vox: [m, tiny],
  };
}
