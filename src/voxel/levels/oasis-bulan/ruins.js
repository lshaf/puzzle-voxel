import { VoxelModel, pick, patch } from "../../kit.js";
import { C } from "./palette.js";
import { groundY } from "./ground.js";
import { P, FOUNT, DUNE, COLUMNS } from "./layout.js";

export const GLYPH = [
  [".XX..", "XX...", "X....", "XX...", ".XX.."],
  [".XX..", "XXX..", "XXX..", "XXX..", ".XX.."],
  [".XXX.", "XXXXX", "XXXXX", "XXXXX", ".XXX."],
];
export const SPOUT_PHASE = [1, 2, 0];
export const SPOUT_A = [Math.PI * 0.94, Math.PI * 1.62, Math.PI * 0.06];
export const RIM = 13;
export const PANELS = [14, 9, 4];
export const PILLAR_TOP = 13;

const ring = (m, cx, y, cz, r0, r1, color) => {
  const R = Math.ceil(r1);
  for (let x = -R; x <= R; x++)
    for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d >= r0 && d < r1) m.set(cx + x, y, cz + z, typeof color === "function" ? color(x, z, d) : color);
    }
};

export function spoutAt(i) {
  const a = SPOUT_A[i];
  return [FOUNT.x + Math.cos(a) * (RIM + 0.5), FOUNT.z + Math.sin(a) * (RIM + 0.5)];
}

export function fountainModel(r) {
  const m = new VoxelModel(1);
  ring(m, 0, 0, 0, 0, RIM + 2.5, (x, z, d) => (d > RIM + 1.2 ? pick(C.tile, r()) : d > RIM - 1.5 ? pick(C.stone, r()) : (x + z) & 1 ? C.stoneDeep : C.stoneDark[1]));
  for (let y = 1; y <= 4; y++)
    ring(m, 0, y, 0, RIM - 1.5, RIM, (x, z, d) => {
      if (y === 4) return C.stone[2];
      if (y === 2) {
        const a = Math.atan2(z, x);
        return Math.round(a * 6) % 2 === 0 ? C.carve : C.gold[1];
      }
      return pick(C.stone, r());
    });
  ring(m, 0, 4, 0, RIM - 0.2, RIM + 0.6, C.stone[2]);
  for (let y = 1; y <= PILLAR_TOP - 2; y++) {
    const rad = y < 3 ? 3.6 : y === 6 || y === 9 ? 3.1 : 2.6;
    ring(m, 0, y, 0, 0, rad, (x, z) => (y === 6 || y === 9 ? C.gold[1] : (x + z + y) % 4 === 0 ? C.stoneDark[0] : pick(C.stone, r())));
  }
  ring(m, 0, PILLAR_TOP - 1, 0, 0, 4.2, C.stone[2]);
  ring(m, 0, PILLAR_TOP, 0, 2.4, 4.4, (x, z) => ((x + z) & 1 ? C.gold[0] : C.stone[2]));
  ring(m, 0, PILLAR_TOP - 1, 0, 0, 2.4, C.carve);
  for (let i = 0; i < 3; i++) {
    const a = SPOUT_A[i], sx = Math.round(Math.cos(a) * (RIM - 0.5)), sz = Math.round(Math.sin(a) * (RIM - 0.5));
    m.box(sx - 2, 1, sz - 2, 4, 7, 4, (ii, j) => (j === 6 ? C.stone[2] : j === 3 ? C.gold[1] : pick(C.stone, r())));
    const ix = Math.round(-Math.cos(a) * 2.6), iz = Math.round(-Math.sin(a) * 2.6);
    m.box(sx - 1 + ix, 5, sz - 1 + iz, 2, 1, 2, C.stone[3]);
    m.set(sx + Math.round(-Math.cos(a) * 3.4), 5, sz + Math.round(-Math.sin(a) * 3.4), C.carve);
  }
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    m.box(Math.round(Math.cos(a) * (RIM + 1.4)) - 1, 1, Math.round(Math.sin(a) * (RIM + 1.4)) - 1, 2, 2, 2, C.gold[1]);
  }
  return m;
}

export function budModel() {
  const m = new VoxelModel(0.7);
  for (let y = 0; y < 5; y++) {
    const rad = y < 2 ? 2.2 : y < 4 ? 1.7 : 0.9;
    for (let x = -3; x <= 3; x++)
      for (let z = -3; z <= 3; z++) {
        if (Math.hypot(x, z) > rad) continue;
        m.set(x, y, z, y === 4 ? C.turq[2] : (x + z + y) & 1 ? C.stone[2] : C.turq[1]);
      }
  }
  return m;
}

export function steleModel(r) {
  const m = new VoxelModel(1);
  m.box(-6, 0, -3, 12, 2, 6, () => pick(C.stoneDark, r()));
  for (let y = 2; y < 20; y++) {
    const w = y > 17 ? 3 : 4;
    m.box(-w, y, -2, w * 2, 1, 3, (i) => ((i + y) % 5 === 0 ? C.stoneDark[0] : pick(C.stone, r())));
  }
  for (let y = 0; y < 3; y++) m.box(-3, 18 + y, -1, 6, 1, 1, C.stone[2]);
  for (const b of PANELS) m.box(-2, b, 1, 5, 4, 1, C.carve);
  m.box(-5, 0, 3, 3, 1, 2, pick(C.sand, r()));
  m.box(2, 0, -5, 4, 1, 2, pick(C.sand, r()));
  return m;
}

export function archModel(r) {
  const m = new VoxelModel(1);
  m.box(-11, 0, -8, 22, 2, 15, (i, j, k) => ((i + k) % 4 === 0 ? C.stoneDark[0] : pick(C.tile, r())));
  for (let y = 2; y < 16; y++)
    for (let x = -10; x < 10; x++)
      for (let z = -7; z < 5; z++) {
        const wall = x < -7 || x >= 7 || z < -5;
        const front = z >= 3 && (x < -5 || x >= 5 || y >= 12);
        if (!wall && !front) continue;
        if (z >= 3 && x >= 6 && x < 8 && y < 4) continue;
        let c = (x + y * 2 + z) % 6 === 0 ? C.stoneDark[0] : pick(C.stone, r());
        if (y === 12 && z >= 3) c = C.gold[1];
        if (y === 13 && z >= 3 && x > -5 && x < 5 && (x & 1)) c = C.carve;
        m.set(x, y, z, c);
      }
  m.box(-11, 16, -8, 22, 2, 14, (i, j) => (j ? C.stone[2] : pick(C.stoneDark, r())));
  for (let x = -3; x <= 3; x++) {
    const h = Math.round(4 - Math.abs(x) * 0.9);
    for (let y = 0; y < h; y++) if (Math.abs(x) > 1 || y > 1) m.set(x, 18 + y, -1, C.gold[0]);
  }
  m.box(-5, 2, -4, 10, 1, 7, C.stoneDeep);
  m.box(6, 2, 3, 2, 2, 1, C.dark);
  m.box(6, 2, 2, 2, 2, 1, C.dark);
  for (let i = 0; i < 10; i++) m.set(-12 + Math.floor(r() * 24), 0, 7 + Math.floor(r() * 3), pick(C.sand, r()));
  return m;
}

export function grateModel() {
  const m = new VoxelModel(1);
  for (let x = -5; x < 5; x++) {
    m.set(x, 9, 0, C.woodDark);
    m.set(x, 5, 0, C.woodDark);
    if (x % 2 === 0) for (let y = 0; y < 10; y++) m.set(x, y, 0, y === 9 ? C.gold[1] : C.stoneDark[0]);
  }
  return m;
}

export function plateModel(r) {
  const m = new VoxelModel(1);
  m.box(-4, 0, -4, 8, 1, 8, (i, j, k) => (i === 0 || k === 0 || i === 7 || k === 7 ? C.gold[1] : pick(C.stone, r())));
  const paw = ["........", "..X..X..", ".X....X.", "........", "...XX...", "..XXXX..", "..XXXX..", "........"];
  for (let k = 0; k < 8; k++) for (let i = 0; i < 8; i++) if (paw[k][i] === "X") m.set(i - 4, 1, k - 4, C.carve);
  return m;
}

export function moonStoneModel() {
  const m = new VoxelModel(0.6), core = new VoxelModel(0.6);
  for (let x = -6; x <= 6; x++)
    for (let y = -6; y <= 6; y++)
      for (let z = -1; z <= 1; z++) {
        const d = Math.hypot(x, y), d2 = Math.hypot(x - 2.8, y + 0.6);
        if (d > 6.2 || d2 < 5) continue;
        const edge = d > 5.1 || d2 < 6;
        if (!edge && Math.abs(z) < 1 && d < 4.2) core.set(x, y, z, C.moonCore);
        else m.set(x, y, z, z === 0 && !edge ? C.moonStone[0] : pick(C.moonStone, (x * 7 + y * 3 + z * 11 & 7) / 8));
      }
  return { m, core };
}

function column(m, r, x, z, h, kind) {
  const y0 = groundY(x, z);
  if (kind === 2) {
    for (let i = 0; i < 18; i += 6)
      for (let k = 0; k < 5; k++) {
        const ox = x + i + (i ? 1 : 0), oy = y0 + Math.round(Math.sin(i) * 0.5);
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) if (Math.hypot(a - 1.5, b - 1.5) < 2.1) m.set(ox + k, oy + a, z + b, k === 0 && i ? C.stone[2] : pick(C.stone, r()));
      }
    return;
  }
  const lean = kind === 1 ? 0.35 : 0;
  for (let y = -1; y < h; y++) {
    const ox = Math.round(y * lean), rad = y < 2 ? 3.2 : 2.3;
    for (let a = -3; a <= 3; a++)
      for (let b = -3; b <= 3; b++) {
        if (Math.hypot(a, b) > rad) continue;
        if (kind === 1 && y > h - 3 && r() < 0.5) continue;
        m.set(x + a + ox, y0 + y, z + b, y < 2 ? C.stoneDark[0] : (a + b + y) % 3 === 0 ? C.stone[3] : (Math.atan2(b, a) * 3 | 0) & 1 ? C.stone[0] : C.stone[1]);
      }
  }
  if (kind === 0) m.box(x - 3, y0 + h, z - 3, 7, 2, 7, (i, j) => (j ? C.stone[2] : C.gold[1]));
}

export function statueModel(m, r) {
  const [x, z] = P.STATUE, y0 = groundY(x, z) - 3;
  for (let a = -9; a <= 9; a++)
    for (let b = -7; b <= 7; b++)
      for (let c = 0; c < 15; c++) {
        const e = (a / 9) ** 2 + (b / 7) ** 2 + ((c - 4) / 11) ** 2;
        if (e > 1) continue;
        m.set(x + a, y0 + c, z + b, (a + c) % 5 === 0 ? C.stone[3] : pick(C.stone, r()));
      }
  for (const s of [-1, 1])
    for (let c = 0; c < 7; c++)
      for (let a = 0; a < 6 - c; a++) m.set(x + s * (3 + a + Math.floor(c * 0.4)), y0 + 13 + c, z - 1, c > 4 ? C.stone[2] : pick(C.stone, r()));
  for (const s of [-1, 1]) {
    m.box(x + s * 4 - 1, y0 + 8, z + 6, 3, 2, 2, C.turq[1]);
    m.set(x + s * 4, y0 + 8, z + 7, C.dark);
  }
  m.box(x - 1, y0 + 6, z + 7, 2, 1, 1, C.pink);
  for (let i = -4; i <= 4; i++) m.set(x + i, y0 + 4, z + 6, i === 0 ? C.carve : C.stone[2]);
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.28, d = 8 + r() * 6;
    m.set(Math.round(x + Math.cos(a) * d), groundY(x, z), Math.round(z + Math.sin(a) * d * 0.8), pick(C.sand, r()));
  }
}

export function camelModel(m, r, [x, z], flip = 1) {
  const y0 = groundY(x, z);
  const blobs = [[0, 4, 0, 9, 5, 6], [-2, 9, 0, 4, 4, 4], [5, 9, 0, 4, 3.5, 4], [-10 * flip, 7, 0, 2.4, 6, 2.6], [-13 * flip, 13, 0, 3.6, 2.4, 2.6]];
  for (const [bx, by, bz, rx, ry, rz] of blobs) {
    const X = bx * flip;
    for (let a = -Math.ceil(rx); a <= rx; a++)
      for (let b = -Math.ceil(ry); b <= ry; b++)
        for (let c = -Math.ceil(rz); c <= rz; c++) {
          if ((a / rx) ** 2 + (b / ry) ** 2 + (c / rz) ** 2 > 1 + (r() - 0.5) * 0.25) continue;
          const yy = Math.round(y0 + by + b);
          if (yy < y0) continue;
          const band = Math.floor((yy - y0) / 2) % 3;
          m.set(Math.round(x + X + a), yy, Math.round(z + bz + c), band === 0 ? C.camel[1] : pick(C.camel, r()));
        }
  }
  m.set(Math.round(x - 14 * flip), y0 + 14, z + 2, C.dark);
}

function pot(m, r, x, z, h = 5) {
  const y0 = groundY(x, z);
  for (let y = 0; y < h; y++) {
    const rad = y === h - 1 ? 1.1 : 1.4 + Math.sin((y / h) * Math.PI) * 1.2;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a, b) <= rad) m.set(x + a, y0 + y, z + b, y === h - 2 ? C.potDark : pick(C.pot, r()));
  }
  m.set(x, y0 + h - 1, z, C.dark);
}

export function brazier(m, glow, r, [x, z]) {
  const y0 = groundY(x, z);
  m.box(x - 1, y0, z - 1, 3, 7, 3, (i, j) => (j === 3 ? C.gold[1] : pick(C.stone, r())));
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (Math.hypot(a, b) < 3.2) m.set(x + a, y0 + 7, z + b, Math.hypot(a, b) > 2.2 ? C.gold[1] : C.dark);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) < 2.4) m.set(x + a, y0 + 8, z + b, C.stoneDark[0]);
  for (let y = 0; y < 5; y++) {
    const rad = 2 - y * 0.4;
    for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) <= rad) glow.set(x + a, y0 + 9 + y, z + b, y < 2 ? C.lamp[1] : y < 4 ? C.lamp[0] : C.lamp[2]);
  }
}

export function rugModel(m, r) {
  const [x, z] = P.RUG, y0 = groundY(x, z);
  for (let a = -8; a < 8; a++)
    for (let b = -6; b < 6; b++) {
      const edge = a === -8 || a === 7 || b === -6 || b === 5, band = Math.abs(b) === 3 || Math.abs(a) === 5;
      m.set(x + a, y0, z + b, edge ? C.rug[1] : band ? C.rug[3] : (a + b) % 4 === 0 ? C.rug[2] : C.rug[0]);
    }
  for (let a = -8; a < 8; a += 2) {
    m.set(x + a, y0, z + 6, C.rug[3]);
    m.set(x + a, y0, z - 7, C.rug[3]);
  }
  m.box(x + 4, y0 + 1, z - 5, 4, 2, 3, C.rug[2]);
  m.box(x + 5, y0 + 3, z - 5, 2, 1, 3, C.rug[1]);
}

export function springRing(m, r) {
  const [x, z] = P.SPRING, y0 = 0;
  for (let a = -4; a <= 4; a++)
    for (let b = -4; b <= 4; b++) {
      const d = Math.hypot(a, b);
      if (d > 4.3) continue;
      if (d < 2.4) {
        m.set(x + a, y0, z + b, C.dark);
        continue;
      }
      for (let y = 0; y < 3; y++) m.set(x + a, y0 + y, z + b, y === 2 ? C.stone[2] : pick(C.stoneDark, r()));
    }
  m.box(x + 5, 0, z - 1, 1, 4, 1, C.wood[0]);
}

export function plugModel(r) {
  const m = new VoxelModel(1), rope = new VoxelModel(0.5);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let y = 0; y < 3; y++) if (Math.hypot(a, b) < 3.1 - y * 0.6) m.set(a, y, b, y === 0 ? C.wood[2] : (a + b) & 1 ? C.wood[0] : C.wood[1]);
  m.set(0, 3, 0, C.woodDark);
  for (let a = -7; a <= 7; a++)
    for (let b = -7; b <= 7; b++) {
      const d = Math.hypot(a, b);
      if (d > 4.6 && d < 5.6) rope.set(a, 4, b, (a + b) & 1 ? C.rope : 0xb08858);
    }
  for (let i = 0; i <= 6; i++) rope.set(5 + i, 4 + Math.round(i * 0.5 - Math.sin((i / 6) * Math.PI) * 1.5), -Math.round(i * 0.3), i & 1 ? C.rope : 0xb08858);
  return { m, rope };
}

export function driftModel(r) {
  const m = new VoxelModel(1);
  for (let a = -10; a <= 10; a++)
    for (let b = -8; b <= 8; b++) {
      const e = (a / 10) ** 2 + (b / 7.5) ** 2;
      if (e > 1) continue;
      const h = Math.round((1 - e) * 5 + patch(a * 3, b * 3) * 0.8);
      for (let y = -2; y < h; y++) m.set(a, y, b, y === h - 1 ? (Math.sin(a * 0.8 + b * 0.4) > 0.7 ? C.ripple[0] : pick(C.sand, r())) : pick(C.sandDeep, r()));
    }
  return m;
}

export function duneModel(r) {
  const m = new VoxelModel(2), R = Math.ceil(DUNE.r / 2) + 1;
  for (let a = -R; a <= R; a++)
    for (let b = -R; b <= R; b++) {
      const d = Math.hypot(a * 2, b * 2.3) / DUNE.r;
      if (d > 1) continue;
      const hh = (DUNE.h * (1 - d * d) * (0.9 + 0.1 * patch(a * 5, b * 5)) + (a > 0 ? 1 : 0)) / 2;
      const top = Math.max(1, Math.round(hh));
      for (let y = -1; y < top; y++) {
        const wx = a * 2, wz = b * 2;
        const rip = Math.sin((wx * 0.9 + wz * 0.35) * 0.5 + patch(wx, wz) * 3);
        m.set(a, y, b, y === top - 1 ? (rip > 0.8 ? C.ripple[0] : a < -2 ? pick(C.sandLit, r()) : pick(C.sand, r())) : pick(C.sandDeep, r()));
      }
    }
  for (let i = 0; i < 6; i++) {
    const a = Math.round((r() - 0.5) * 16), b = Math.round((r() - 0.5) * 12);
    const d = Math.hypot(a * 2, b * 2.3) / DUNE.r, top = Math.round((DUNE.h * (1 - d * d)) / 2);
    if (top > 1) m.set(a, top, b, pick(C.stone, r()));
  }
  return m;
}

export function buildRuins(m, glow, r) {
  for (const [x, z, h, kind] of COLUMNS) column(m, r, x, z, h, kind);
  statueModel(m, r);
  camelModel(m, r, P.CAMEL, 1);
  camelModel(m, r, P.CAMEL2, -1);
  for (const [x, z, h] of [[84, 56, 5], [80, 60, 4], [150, 64, 6], [218, 72, 4], [226, 50, 5], [140, 128, 4], [44, 132, 4]]) pot(m, r, x, z, h);
  for (const L of P.LAMPS) brazier(m, glow, r, L);
  rugModel(m, r);
  springRing(m, r);
  for (let i = 0; i < 7; i++) {
    const k = i / 6, x = Math.round(P.PLATE[0] + (P.ARCH[0] - P.PLATE[0]) * k), z = Math.round(P.PLATE[1] + 4 + (P.ARCH[1] + 8 - P.PLATE[1] - 4) * k);
    m.set(x, groundY(x, z), z, C.stoneDark[1]);
    m.set(x + 1, groundY(x, z), z, C.stoneDark[0]);
  }
  for (let i = 0; i < 30; i++) {
    const x = 70 + Math.floor(r() * 110), z = 4 + Math.floor(r() * 64);
    if (Math.hypot(x - FOUNT.x, z - FOUNT.z) < DUNE.r + 4) continue;
    const y = groundY(x, z), s = 1 + Math.floor(r() * 2);
    m.box(x, y, z, s + 1, s, s + 1, () => pick(C.stone, r()));
  }
}
