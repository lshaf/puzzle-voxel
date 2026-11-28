import { VoxelModel, pick } from "../../kit.js";
import { C } from "./palette.js";
import { groundY } from "./ground.js";
import { P } from "./layout.js";

export function buildSign(m, r) {
  const [x, z] = P.SIGN, y0 = groundY(x, z);
  for (let y = 0; y < 19; y++) {
    const ox = Math.round(Math.sin(y * 0.16) * 1.6);
    m.box(x + ox, y0 + y, z, 2, 1, 2, (i, j, k) => ((i + k + y) % 4 === 0 ? C.woodDark : pick(C.wood, r())));
  }
  const boards = [[8, 1, 9], [12, -1, 8], [15.5, 1, 6]];
  for (const [h, dir, len] of boards) {
    const ox = Math.round(Math.sin(h * 0.16) * 1.6), yy = Math.round(y0 + h);
    for (let i = 0; i < len; i++) {
      const bx = dir > 0 ? x + ox + 2 + i : x + ox - 1 - i, tip = i >= len - 2, hh = tip ? (i === len - 1 ? 1 : 2) : 3;
      for (let j = 0; j < hh; j++) m.set(bx, yy - (tip ? (i === len - 1 ? -1 : 0) : 0) + j, z + 2, (i + j) % 3 === 0 ? C.woodLight : pick(C.wood, r()));
      if (!tip && i % 3 === 1) m.set(bx, yy + 1, z + 3, C.white);
    }
  }
  m.box(x + 1, y0 + 19, z - 1, 3, 1, 4, C.woodDark);
  for (let i = 0; i < 4; i++) m.set(x - 1 + Math.floor(r() * 4), y0, z - 1 + Math.floor(r() * 4), pick(C.stone, r()));
}

export function buildLog(m, r) {
  const [x, z] = P.LOG, y0 = groundY(x, z), R = 8, IN = 6.2, cy = y0 + 7.5;
  for (let i = -12; i <= 12; i++)
    for (let a = -9; a <= 9; a++)
      for (let b = -9; b <= 9; b++) {
        const d = Math.hypot(a, b);
        if (d > R || d < IN) continue;
        const end = Math.abs(i) === 12, yy = Math.round(cy + a), zz = z + b;
        if (yy < y0) continue;
        let c = end ? (Math.abs(d - (IN + R) / 2) < 0.6 ? C.barkLight : C.woodLight) : (Math.round(Math.atan2(a, b) * 4) & 1 ? pick(C.wood, r()) : C.barkLight);
        if (!end && a > 5 && r() < 0.55) c = pick(C.moss, r());
        if (!end && d < IN + 0.9) c = C.hollow;
        m.set(x + i, yy, zz, c);
      }
  for (let i = -11; i <= 11; i++) for (let b = -5; b <= 5; b++) m.set(x + i, y0, z + b, (i + b) & 1 ? C.hollow : C.soil[1]);
  for (const [i, b] of [[-6, -2], [3, 1], [8, -1]]) {
    m.set(x + i, cy + R, z + b, C.stem[0]);
    m.set(x + i, cy + R + 1, z + b, C.cap[0]);
    m.set(x + i + 1, cy + R + 1, z + b, C.cap[1]);
  }
}

export function buildWell(m, r) {
  const [x, z] = P.WELL, y0 = groundY(x, z);
  for (let i = -6; i <= 6; i++)
    for (let j = -6; j <= 6; j++) {
      const d = Math.hypot(i, j);
      if (d > 6.3) continue;
      if (d < 4.2) {
        m.set(x + i, y0, z + j, C.dark);
        m.set(x + i, y0 + 1, z + j, 0x2a3a5a);
        continue;
      }
      for (let y = 0; y < 5; y++) m.set(x + i, y0 + y, z + j, y === 4 ? C.stone[3] : (i + j + y) % 3 === 0 ? C.stoneDark : pick(C.stone, r()));
      if (r() < 0.2) m.set(x + i, y0 + 5, z + j, pick(C.moss, r()));
    }
  for (const s of [-6, 6]) m.box(x + s, y0 + 5, z, 1, 12, 1, C.wood[0]);
  m.box(x - 6, y0 + 14, z, 13, 1, 1, C.woodDark);
  for (let i = -8; i <= 8; i++)
    for (let k = -3; k <= 3; k++) m.set(x + i, Math.round(y0 + 15 + (8 - Math.abs(i)) * 0.5), z + k, (i + k) & 1 ? C.crimson[2] : C.crimson[4]);
  for (let y = 9; y < 14; y++) m.set(x, y0 + y, z, C.rope);
  m.box(x - 1, y0 + 6, z - 1, 3, 3, 3, (i, j, k) => (j === 2 ? C.metal[0] : pick(C.wood, r())));
}

export function buildWhirlPost(m, r, [x, z]) {
  const y0 = groundY(x, z);
  for (let y = 0; y < 15; y++) m.set(x, y0 + y, z, y % 4 === 0 ? C.woodLight : pick(C.wood, r()));
  m.box(x - 1, y0, z - 1, 3, 1, 3, C.woodDark);
  m.set(x, y0 + 15, z, C.metal[1]);
}

export function rotorModel(colors, s = 0.75) {
  const m = new VoxelModel(s), [main, light] = colors;
  const shape = [];
  for (let i = 1; i <= 7; i++) for (let j = 0; j <= Math.min(3, Math.floor(i / 2) + 1); j++) shape.push([i, j, j === 0 || i === 7]);
  for (let q = 0; q < 4; q++)
    for (const [i, j, edge] of shape) {
      let a = i, b = j;
      for (let k = 0; k < q; k++) [a, b] = [-b, a];
      m.set(a, b, q & 1 ? 1 : 0, edge ? (q & 1 ? main : light) : q & 1 ? light : main);
    }
  m.set(0, 0, 0, C.metal[0]);
  m.set(0, 0, 1, C.metal[0]);
  m.set(0, 0, -1, C.metal[2]);
  return m;
}

export function hubModel(s = 0.75) {
  const m = new VoxelModel(s);
  m.set(0, 0, 2, 0xffffff);
  m.set(1, 0, 2, 0xffffff);
  m.set(0, 1, 2, 0xffffff);
  m.set(1, 1, 2, 0xffffff);
  return m;
}

export function buildChimeFrame(m, r) {
  const [x, z] = P.CHIMES, y0 = groundY(x, z);
  for (const s of [-8, 8]) {
    for (let y = 0; y < 24; y++) m.set(x + s, y0 + y, z, y % 5 === 0 ? C.woodLight : pick(C.wood, r()));
    m.box(x + s - 1, y0, z - 1, 3, 1, 3, C.woodDark);
  }
  m.box(x - 10, y0 + 24, z, 21, 1, 1, C.woodDark);
  for (let i = -11; i <= 11; i++)
    for (let k = -2; k <= 2; k++) m.set(x + i, y0 + 25 + Math.round((11 - Math.abs(i)) * 0.25), z + k, (i + k) & 1 ? C.amber[4] : C.amber[2]);
}

export function tubeModel(color, len) {
  const m = new VoxelModel(0.8);
  for (let y = 0; y < 3; y++) m.set(0, -y, 0, C.rope);
  for (let y = 3; y < 3 + len; y++) m.box(0, -y, 0, 2, 1, 2, (i, j, k) => (y === 3 || y === 2 + len ? C.metal[0] : (i + k) & 1 ? color : color));
  return m;
}

export function catcherModel() {
  const m = new VoxelModel(0.8);
  for (let y = 0; y < 12; y++) m.set(0, -y, 0, C.rope);
  for (let y = 0; y < 6; y++) {
    const w = y < 3 ? y + 1 : 6 - y;
    for (let i = -w; i <= w; i++) m.set(i, -12 - y, 0, Math.abs(i) === w ? C.amber[4] : C.amber[1]);
  }
  m.set(0, -13, 0, C.gold[3]);
  return m;
}

export function doorModel(r) {
  const m = new VoxelModel(1);
  for (let i = -7; i <= 7; i++)
    for (let j = -7; j <= 7; j++) {
      if (Math.hypot(i, j * 1.1) > 6.6) continue;
      const band = j === 3 || j === -3;
      for (let k = 0; k < 2; k++) m.set(i + 7, j, k, band ? pick(C.metal, r()) : (i + 70) % 3 === 0 ? C.woodDark : pick(C.wood, r()));
    }
  for (const [i, j] of [[3, 0], [3, -1], [4, 0], [3, 1], [2, 0]]) m.set(i + 7, j, 2, j === 1 ? C.gold[2] : C.dark);
  m.set(11, 0, 2, C.gold[0]);
  m.set(4 + 7, 2, 2, C.gold[3]);
  return m;
}

export function keyModel() {
  const m = new VoxelModel(0.5);
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const d = Math.hypot(i, j);
    if (d <= 3.3 && d >= 1.7) m.set(i, j, 0, d > 2.7 ? C.goldKey[2] : C.goldKey[0]);
  }
  for (let i = 4; i <= 12; i++) m.set(i, 0, 0, C.goldKey[i & 1 ? 0 : 1]);
  for (const [i, j] of [[10, -1], [10, -2], [12, -1], [12, -2], [11, -2]]) m.set(i, j, 0, C.goldKey[2]);
  return m;
}

export function hedgehogModel(r) {
  const m = new VoxelModel(0.7);
  for (let i = -6; i <= 6; i++)
    for (let j = 0; j <= 6; j++)
      for (let k = -5; k <= 5; k++) {
        const d = (i / 6) ** 2 + ((j - 2.6) / 3.6) ** 2 + (k / 5) ** 2;
        if (d > 1) continue;
        const face = k > 2 && j < 4 && Math.abs(i) < 4;
        m.set(i, j, k, face ? C.hedgeFace : pick(C.hedge, r()));
        if (!face && d > 0.75 && j > 1 && r() < 0.35) m.set(i + Math.sign(i), j + 1, k + (k > 0 ? 0 : -1), C.hedge[1]);
      }
  m.set(0, 2, 6, C.dark);
  m.set(0, 2, 5, C.dark);
  m.set(-2, 3, 5, C.dark);
  m.set(2, 3, 5, C.dark);
  m.set(-3, 2, 5, 0xe89a8a);
  m.set(3, 2, 5, 0xe89a8a);
  return m;
}

export function foxModel(r) {
  const body = new VoxelModel(0.8), tail = new VoxelModel(0.8);
  for (let i = -5; i <= 5; i++)
    for (let j = 4; j <= 8; j++)
      for (let k = -2; k <= 2; k++) {
        if (((j - 6) / 2.4) ** 2 + (k / 2.6) ** 2 > 1) continue;
        body.set(i, j, k, j < 5 ? C.white : pick(C.fox, r()));
      }
  for (const [i, k] of [[-4, -1], [-4, 1], [4, -1], [4, 1]]) for (let j = 0; j < 4; j++) body.set(i, j, k, C.foxDark);
  for (let i = 5; i <= 9; i++)
    for (let j = 7; j <= 11; j++)
      for (let k = -2; k <= 2; k++) {
        if (Math.hypot((i - 7) / 2.4, (j - 9) / 2.2, k / 2.4) > 1) continue;
        body.set(i, j, k, j < 8 && i > 6 ? C.white : pick(C.fox, r()));
      }
  for (let i = 10; i <= 11; i++) body.set(i, 8, 0, i === 11 ? C.foxDark : C.white);
  for (const k of [-2, 2]) {
    body.set(6, 12, k, C.fox[1]);
    body.set(7, 12, k, C.fox[1]);
    body.set(6, 13, k, C.foxDark);
  }
  body.set(9, 10, -1, C.foxDark);
  body.set(9, 10, 1, C.foxDark);
  for (let i = 0; i <= 7; i++) {
    const w = i < 2 ? 1 : i < 6 ? 2 : 1;
    for (let j = -w; j <= w; j++) for (let k = -w; k <= w; k++) if (j * j + k * k <= w * w + 1) tail.set(-i, Math.round(i * 0.5) + j, k, i > 5 ? C.white : pick(C.fox, r()));
  }
  return { body, tail };
}

export function moundModel(r, rad = 8, h = 5) {
  const m = new VoxelModel(1), R = Math.ceil(rad);
  for (let i = -R; i <= R; i++)
    for (let j = -R; j <= R; j++) {
      const d = Math.hypot(i, j) / rad;
      if (d > 1) continue;
      const top = Math.max(1, Math.round(h * Math.sqrt(1 - d * d) + (r() - 0.5) * 1.2));
      for (let y = 0; y < top; y++) m.set(i, y, j, pick(C.leaf, r()));
    }
  return m;
}
