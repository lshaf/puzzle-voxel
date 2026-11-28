import { VoxelModel, pick, patch } from "../../kit.js";
import { C } from "./palette.js";
import { P, TREES, ROCKS } from "./layout.js";

const cyl = (m, x, y0, z, r, h, color) => {
  for (let y = 0; y < h; y++)
    for (let i = -Math.ceil(r); i <= Math.ceil(r); i++)
      for (let k = -Math.ceil(r); k <= Math.ceil(r); k++) if (i * i + k * k <= r * r + 0.3) m.set(x + i, y0 + y, z + k, typeof color === "function" ? color(i, y, k) : color);
};

export function buildDock(m, r) {
  const [x0, x1, z0, z1] = P.DOCK;
  for (let z = z0; z <= z1; z++) {
    if ((z - z0) % 4 === 3) continue;
    const c = pick(C.woodGrey, r()), sag = z < z0 + 2 ? 0 : 0;
    for (let x = x0; x <= x1; x++) if (!(r() < 0.04 && z < z1 - 3)) m.set(x, -1 - sag, z, (x + z) % 7 === 0 ? C.woodDark : r() < 0.25 ? pick(C.wood, r()) : c);
  }
  for (const x of [x0, x1]) for (let z = z0 + 1; z < z1; z += 1) m.set(x, -2, z, C.woodDark);
  for (const [px, pz] of [[x0, z0], [x1, z0], [x0, z0 + 10], [x1, z0 + 10]])
    for (let y = -9; y < 2; y++) {
      m.set(px, y, pz, y < -3 ? pick(C.mossDark, r()) : C.woodDark);
      m.set(px, y, pz + 1, y < -3 ? pick(C.mossDark, r()) : pick(C.wood, r()));
    }
  for (let y = 0; y < 3; y++) m.set(x0, y, z1 - 1, C.woodDark), m.set(x1, y, z1 - 1, C.woodDark);
  for (let i = 0; i < 5; i++) m.set(x0 + 2 + Math.floor(r() * 14), 0, z0 + 2 + Math.floor(r() * 18), pick(C.moss, r()));
}

export function buildLanternPost(m, r, [px, pz], dir) {
  for (let y = -1; y < 23; y++) {
    m.set(px, y, pz, y % 5 === 0 ? C.woodDark : pick(C.wood, r()));
    m.set(px + 1, y, pz, pick(C.wood, r()));
    if (y < 4) m.set(px, y, pz + 1, C.woodDark), m.set(px + 1, y, pz + 1, pick(C.wood, r()));
  }
  for (let i = 0; i < 8; i++) m.set(px + (dir > 0 ? 2 + i : -1 - i), 21, pz, i === 7 ? C.iron[0] : pick(C.wood, r()));
  m.set(px + (dir > 0 ? 2 : -1), 20, pz, C.woodDark);
  m.set(px + (dir > 0 ? 3 : -2), 19, pz, C.woodDark);
  for (let i = 0; i < 4; i++) m.set(px - 1 + Math.floor(r() * 4), -1, pz - 1 + Math.floor(r() * 4), pick(C.stone, r()));
}

export function buildStump(m, r) {
  const [x, z] = P.TOCK;
  for (let y = -1; y < 16; y++) {
    const rad = y < 2 ? 3.6 : y < 10 ? 3 : 2.6;
    for (let i = -4; i <= 4; i++)
      for (let k = -4; k <= 4; k++) {
        const d = Math.hypot(i, k);
        if (d > rad) continue;
        if (y > 12 && d < 1.6) continue;
        if (y === 15 && (i + k + Math.floor(r() * 3)) % 3 === 0) continue;
        m.set(x + i, y, z + k, d > rad - 1 ? ((i * 3 + y) % 5 === 0 ? C.barkLight : pick(C.bark, r())) : C.woodLight);
      }
  }
  for (let i = 0; i < 6; i++) m.set(x + 3 + i, 11 + Math.floor(i / 2), z - 1, pick(C.bark, r()));
  m.set(x + 8, 15, z - 1, pick(C.willowTip, r()));
  m.set(x + 8, 16, z - 2, pick(C.willow, r()));
  for (const [a, b] of [[-5, 0], [5, 1], [0, 5], [-3, -4]]) for (let j = 0; j < 3; j++) m.set(x + Math.round(a * (1 + j * 0.3)), -1, z + Math.round(b * (1 + j * 0.3)), pick(C.root, r()));
  m.box(x - 2, 16, z - 2, 5, 1, 5, (i, j, k) => (i === 0 || i === 4 || k === 0 || k === 4 ? pick(C.bark, r()) : C.woodLight));
  for (let i = 0; i < 6; i++) m.set(x - 3 + Math.floor(r() * 7), 2 + Math.floor(r() * 9), z + 3, pick(C.moss, r()));
}

export function buildLog(m, glow, r) {
  const [x, z] = P.SHROOM;
  for (let i = -11; i <= 11; i++)
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        const d = Math.hypot(a, b);
        if (d > 3.8 || d < 1.6 || a < -1) continue;
        const end = Math.abs(i) === 11;
        m.set(x + i, a + 2, z + b, end ? (d < 2.6 ? C.woodDark : C.woodLight) : a > 2 && r() < 0.5 ? pick(C.moss, r()) : pick(C.bark, r()));
      }
  for (const [i, h] of [[-7, 2], [-4, 3], [-2, 1], [3, 2], [6, 3], [9, 1]]) {
    for (let y = 0; y < h; y++) m.set(x + i, 6 + y, z, pick(C.shroomStem, r()));
    const cy = 6 + h;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) glow.set(x + i + a, cy, z + b, pick(C.shroom, r()));
    glow.set(x + i, cy + 1, z, C.shroom[1]);
  }
}

export function buildPost(m, r) {
  const [x, z] = P.POST;
  for (let y = -1; y < 13; y++) {
    m.set(x, y, z, y % 4 === 0 ? C.woodDark : pick(C.woodGrey, r()));
    m.set(x + 1, y, z, pick(C.woodGrey, r()));
    m.set(x, y, z + 1, pick(C.wood, r()));
    m.set(x + 1, y, z + 1, C.woodDark);
  }
  m.box(x - 1, 9, z - 1, 4, 2, 4, (i, j, k) => ((i + j + k) % 2 ? C.rope : C.ropeDark));
  m.box(x, 13, z, 2, 1, 2, C.woodDark);
}

export function buildRocks(m, r) {
  for (const [x, z, s] of ROCKS) {
    for (let i = -s; i <= s; i++)
      for (let k = -s; k <= s; k++) {
        const d = Math.hypot(i, k * 1.2);
        if (d > s) continue;
        const h = Math.round((s - d) * 0.9 + 1);
        for (let y = 0; y < h; y++) m.set(x + i, -1 + y, z + k, y === h - 1 && r() < 0.5 ? pick(C.stoneMoss, r()) : pick(C.stone, r()));
      }
  }
  const [kx, kz] = P.KODOK;
  for (let i = -6; i <= 6; i++)
    for (let k = -5; k <= 5; k++) {
      const d = Math.hypot(i, k * 1.15);
      if (d > 5.8) continue;
      const h = d < 4.5 ? 4 : 3;
      for (let y = 0; y < h; y++) m.set(kx + i, -1 + y, kz + k, y === h - 1 ? (r() < 0.6 ? pick(C.stoneMoss, r()) : pick(C.stone, r())) : pick(C.stone, r()));
    }
}

export function buildCushion(m, r) {
  const [x, z] = P.CAT;
  for (let i = -9; i <= 9; i++)
    for (let k = -7; k <= 7; k++) {
      const d = Math.hypot(i, k * 1.25);
      if (d > 9 || d < 6.5) continue;
      if (r() < 0.75) m.set(x + i, 0, z + k, r() < 0.4 ? pick(C.reedDry, r()) : pick(C.moss, r()));
      if (d > 7.6 && r() < 0.3) m.set(x + i, 1, z + k, pick(C.reedDry, r()));
    }
  for (let i = 0; i < 5; i++) m.set(x - 8 + Math.floor(r() * 16), 1, z + 6 + Math.floor(r() * 2), pick(C.flower, r()));
}

function willowCanopy(cm, tips, r, x, z, top, rad, frontCut) {
  const S = cm.size, cx = Math.round(x / S), cz = Math.round(z / S), R = Math.round(rad / S), T = Math.round(top / S);
  for (let i = -R; i <= R; i++)
    for (let k = -R; k <= R; k++) {
      const d = Math.hypot(i, k);
      if (d > R + 0.3) continue;
      const dome = Math.round(T - (d / R) * (d / R) * (9 / S));
      const th = 1 + (r() < 0.45 ? 1 : 0);
      for (let y = 0; y < th; y++) cm.set(cx + i, dome - y, cz + k, pick(C.willow, r()));
      if (d > R * 0.55 && (i + k * 3) % 2 === 0 && r() < 0.85) {
        const front = k * S > frontCut;
        const hang = Math.floor((front ? 3 + r() * 5 : top * 0.45 + r() * top * 0.35) / S);
        for (let y = 0; y < hang; y++) {
          const yy = dome - th - y;
          if (yy * S < 4) break;
          cm.set(cx + i, yy, cz + k, y > hang - 2 ? pick(C.willowTip, r()) : pick(C.willow, r()));
          if (y === hang - 1 && r() < 0.4) tips.set((cx + i) * S, yy * S - 1, (cz + k) * S, pick(C.fly, r()));
        }
      }
    }
}

export function buildWillow(tm, cm, tips, r) {
  const [x, z] = P.WILLOW;
  for (let y = -2; y < 44; y++) {
    const rad = y < 3 ? 8.5 - y * 0.8 : y < 30 ? 5.5 - y * 0.03 : 4.5;
    const lean = Math.round(Math.sin(y * 0.08) * 1.5);
    for (let i = -9; i <= 9; i++)
      for (let k = -9; k <= 9; k++) {
        const d = Math.hypot(i, k);
        if (d > rad) continue;
        if (d < rad - 2.2 && y > 2) continue;
        tm.set(x + i + lean, y, z + k, (Math.round(Math.atan2(k, i) * 3) + Math.floor(y / 3)) % 4 === 0 ? C.barkLight : pick(C.bark, r()));
      }
  }
  for (const [ax, az] of [[-10, 4], [9, 6], [-6, -8], [11, -3], [2, 10], [-11, -1]])
    for (let j = 0; j < 6; j++) {
      const px = Math.round(x + ax * (0.7 + j * 0.12)), pz = Math.round(z + az * (0.7 + j * 0.12));
      tm.set(px, -1, pz, pick(C.root, r()));
      tm.set(px, 0, pz, pick(C.bark, r()));
      if (j < 2) tm.set(px, 1, pz, pick(C.bark, r()));
    }
  const [lx, lz] = P.LEDGE;
  for (let i = -5; i <= 6; i++)
    for (let k = -3; k <= 3; k++) {
      const h = Math.round(10 - Math.abs(i) * 0.25);
      for (let y = 0; y <= h; y++) {
        if (y < h - 3 && Math.abs(i) < 3 && Math.abs(k) < 3) continue;
        tm.set(lx + i, y - 1, lz + k, y === h ? pick(C.moss, r()) : pick(C.bark, r()));
      }
    }
  const [px, py, pz] = P.PULLEY;
  for (let j = 0; j <= 20; j++) {
    const k = j / 20, bx = Math.round(x - 3 + (px - x + 3) * k), by = Math.round(40 + (py - 40) * k + Math.sin(k * Math.PI) * 3), bz = Math.round(z + 3 + (pz - z - 3) * k);
    tm.box(bx - 1, by - 1, bz - 1, 3, 3, 3, () => pick(C.bark, r()));
  }
  tm.box(px - 1, py - 3, pz - 1, 3, 2, 3, C.iron[0]);
  for (const [bx, bz, by] of [[x + 10, z - 4, 42], [x - 4, z - 10, 41], [x + 6, z + 8, 43]]) for (let j = 0; j < 6; j++) tm.box(Math.round(x + (bx - x) * j / 6), by + j, Math.round(z + (bz - z) * j / 6), 2, 2, 2, pick(C.bark, r()));
  willowCanopy(cm, tips, r, x, z, 62, 27, 12);
  willowCanopy(cm, tips, r, x + 9, z - 4, 66, 15, 8);
}

export function buildTrees(tm, cm, tips, r) {
  for (const [x, z, h, v] of TREES) {
    for (let y = -1; y < h; y++) {
      const rad = y < 2 ? 4 : y < h - 6 ? 2.6 : 2;
      for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (Math.hypot(i, k) <= rad) tm.set(x + i + Math.round(Math.sin(y * 0.1 + v) * 1.2), y, z + k, pick(C.bark, r()));
    }
    if (v === 3) continue;
    willowCanopy(cm, tips, r, x, z, h + 10, 12 + v, 4);
  }
  const sx = 232, sz = 134;
  for (let y = -1; y < 20; y++) for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (Math.hypot(i, k) <= (y < 3 ? 2.6 : 1.6)) tm.set(sx + i, y, sz + k, pick(C.woodGrey, r()));
  for (const [dx, dy] of [[-1, 0], [1, 1]]) for (let j = 1; j < 8; j++) tm.set(sx + dx * j, 12 + dy * 3 + Math.floor(j * 0.6), sz, pick(C.woodGrey, r()));
  for (let j = 0; j < 6; j++) tm.set(sx - 5, 15 - j, sz, pick(C.mossDark, r()));
  for (let j = 0; j < 4; j++) tm.set(sx + 5, 18 - j, sz, pick(C.mossDark, r()));
}

export function lanternFrame(big = false) {
  const m = new VoxelModel(1), w = big ? 9 : 5, h = big ? 11 : 7;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let z = 0; z < w; z++) {
        const ex = x === 0 || x === w - 1, ez = z === 0 || z === w - 1;
        if ((ex && ez) || y === 0 || y === h - 1) m.set(x, y, z, y === 0 || y === h - 1 ? C.brassDark : C.iron[1]);
      }
  for (let x = -1; x <= w; x++) for (let z = -1; z <= w; z++) m.set(x, h, z, (x + z) % 2 ? C.brass : C.brassDark);
  for (let x = 0; x < w; x++) for (let z = 0; z < w; z++) if (Math.abs(x - (w - 1) / 2) + Math.abs(z - (w - 1) / 2) < w * 0.45) m.set(x, h + 1, z, C.brass);
  const c = Math.floor(w / 2);
  m.set(c, h + 2, c, C.brassDark);
  m.set(c, h + 3, c - 1, C.iron[0]);
  m.set(c, h + 3, c + 1, C.iron[0]);
  m.set(c, h + 4, c, C.iron[0]);
  if (big) for (let x = 1; x < w - 1; x++) m.set(x, -1, c, C.brassDark);
  return { m, w, h };
}

export function lanternGlass(w, h, big = false) {
  const m = new VoxelModel(1);
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++)
      for (let z = 1; z < w - 1; z++) {
        if (big && z === w - 2) continue;
        m.set(x, y, z, (x + y + z) % 3 === 0 ? 0xffffff : 0xe8f0d0);
      }
  return m;
}

export function doorModel(w, h) {
  const m = new VoxelModel(1);
  for (let y = 1; y < h - 1; y++)
    for (let x = 0; x < w - 2; x++) {
      const edge = x === 0 || x === w - 3 || y === 1 || y === h - 2;
      if (edge) m.set(x, y, 0, C.brassDark);
    }
  m.set(w - 4, Math.floor(h / 2), 1, C.brass);
  return m;
}

export function doorGlass(w, h) {
  const m = new VoxelModel(1);
  for (let y = 2; y < h - 2; y++) for (let x = 1; x < w - 3; x++) m.set(x, y, 0, (x + y) % 3 === 0 ? 0xffffff : 0xe8f0d0);
  return m;
}

export function boatModel(r) {
  const m = new VoxelModel(1), L = 22, Wd = 9;
  for (let x = 0; x < L; x++) {
    const u = (x - L / 2 + 0.5) / (L / 2), half = Math.max(1, Math.round((Wd / 2) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(u), 2.4)))));
    const rise = Math.round(Math.pow(Math.abs(u), 3) * 3);
    for (let z = -half; z <= half; z++) {
      const rim = Math.abs(z) === half;
      for (let y = 0; y < 4 + rise; y++) {
        if (!rim && y > 0 && !(x === 0 || x === L - 1)) continue;
        m.set(x, y, z, y === 3 + rise ? C.woodLight : y === 1 ? C.woodDark : pick(C.wood, r()));
      }
      if (!rim) m.set(x, 0, z, (x + z) % 3 ? pick(C.woodGrey, r()) : C.woodDark);
    }
  }
  for (const sx of [7, 14]) for (let z = -3; z <= 3; z++) m.set(sx, 2, z, C.woodLight);
  for (let y = 1; y < 16; y++) m.set(10, y, 0, y > 13 ? C.woodDark : pick(C.wood, r()));
  for (let y = 0; y < 11; y++) {
    const half = Math.round(Math.sin((y / 10) * Math.PI) * 4.5);
    for (let z = -half; z <= half; z++) m.set(11, 4 + y, z, z === 0 ? C.leafSail[2] : Math.abs(z) === half ? C.padDark : pick(C.leafSail, r()));
  }
  m.set(L - 1, 6, 0, C.brass);
  return { m, L };
}

export function frogModel(i) {
  const m = new VoxelModel(1), col = C.frogs[i], dk = C.frogDark[i];
  for (let a = -6; a <= 6; a++)
    for (let b = -6; b <= 6; b++) {
      const d = Math.hypot(a, b);
      if (d > 6.3 || (a > 0 && Math.abs(b) < 1 && d > 2)) continue;
      m.set(a, 0, b, d > 5.4 ? C.padDark : (a + b) % 4 === 0 ? C.pad[3] : C.pad[0]);
    }
  for (let a = -3; a <= 3; a++)
    for (let b = -3; b <= 3; b++)
      for (let y = 1; y <= 4; y++) {
        const k = Math.hypot(a / 3.2, b / 2.8, (y - 2) / 2.2);
        if (k > 1) continue;
        m.set(a, y, b, y === 1 && b > 0 ? C.belly : (a + y) % 4 === 0 ? dk : col);
      }
  for (const s of [-2, 2]) {
    m.set(s, 5, 1, col);
    m.set(s, 6, 1, C.eye);
    m.set(s, 6, 2, C.pupil);
    m.set(s * 2, 1, 2, dk);
    m.set(s * 2, 1, 3, col);
  }
  m.set(-1, 3, 3, C.pupil);
  m.set(0, 3, 3, C.pupil);
  m.set(1, 3, 3, C.pupil);
  return m;
}

export function sacModel() {
  const m = new VoxelModel(1);
  for (let a = -2; a <= 2; a++) for (let b = 0; b <= 2; b++) for (let y = -1; y <= 1; y++) if (Math.hypot(a / 2.2, (b - 1) / 1.4, y / 1.3) <= 1) m.set(a, y, b, 0xffffff);
  return m;
}

export function toadModel(r) {
  const m = new VoxelModel(1);
  for (let a = -5; a <= 5; a++)
    for (let b = -4; b <= 4; b++)
      for (let y = 0; y <= 7; y++) {
        const k = Math.hypot(a / 5.2, b / 4.4, (y - 3) / 3.8);
        if (k > 1) continue;
        m.set(a, y, b, y < 2 && b > 1 ? C.belly : r() < 0.12 ? C.toadWart : pick(C.toad, r()));
      }
  for (const s of [-3, 3]) {
    m.set(s, 7, 2, C.toad[0]);
    m.set(s, 8, 2, C.eye);
    m.set(s, 8, 3, C.pupil);
    for (let a = -1; a <= 1; a++) for (let y = -1; y <= 1; y++) if (Math.abs(a) + Math.abs(y) === 2 || (a === 0 && y === 0)) m.set(s + a, 8 + y, 4, a === 0 && y === 0 ? null : C.brass);
    m.set(s * 2, 0, 3, C.toad[1]);
    m.set(s * 2, 0, 4, C.toad[2]);
  }
  for (let a = -2; a <= 2; a++) m.set(a, 8, 4, null);
  m.set(-1, 8, 4, C.brass);
  m.set(0, 8, 4, C.brass);
  m.set(1, 8, 4, C.brass);
  for (let a = -2; a <= 2; a++) m.set(a, 4, 4, C.pupil);
  return m;
}

export function leafModel(r) {
  const m = new VoxelModel(1);
  for (let a = -10; a <= 10; a++)
    for (let b = -10; b <= 10; b++) {
      const d = Math.hypot(a, b);
      if (d > 10 || (b > 0 && Math.abs(a) < 1)) continue;
      const y = Math.round((d / 10) * (d / 10) * -2.5);
      m.set(a, y, b, d > 9 ? C.padDark : Math.abs(a) === Math.abs(b) || a === 0 || b === 0 ? C.pad[3] : pick(C.pad, r()));
    }
  for (let y = -12; y < 0; y++) m.set(0, y, 0, C.weed[1]);
  return m;
}

export function budModel(r, white) {
  const m = new VoxelModel(1), pal = white ? C.white : C.lotus;
  for (let y = 0; y < 10; y++) {
    const rad = Math.sin(((y + 1) / 11) * Math.PI * 0.95) * 3.6 + (y < 2 ? 0.6 : 0);
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        const d = Math.hypot(a, b);
        if (d > rad || d < rad - 1.4) continue;
        const seam = (Math.round(Math.atan2(b, a) * 2.5) & 1) === 0;
        m.set(a, y, b, y < 2 ? pick(C.pad, r()) : seam ? pal[0] : y > 7 ? pal[3] ?? pal[1] : pal[1]);
      }
  }
  m.set(0, 10, 0, pal[0]);
  return m;
}

export function bloomModel(r, white) {
  const m = new VoxelModel(1), pal = white ? C.white : C.lotus;
  for (let p = 0; p < 8; p++) {
    const a0 = (p / 8) * Math.PI * 2 + (p & 1) * 0.2, len = p & 1 ? 7 : 8.5;
    for (let s = 1; s <= len; s++) {
      const w = Math.round(Math.sin((s / len) * Math.PI) * 1.6);
      for (let q = -w; q <= w; q++) {
        const x = Math.round(Math.cos(a0) * s - Math.sin(a0) * q), z = Math.round(Math.sin(a0) * s + Math.cos(a0) * q);
        m.set(x, Math.round(1 + (s / len) * (s / len) * 3.5 + (p & 1) * 0.6), z, s > len - 2 ? pal[2] ?? pal[0] : q === 0 ? pal[0] : pal[1]);
      }
    }
  }
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) if (Math.hypot(a, b) < 2.4) m.set(a, 1, b, white ? 0xe8e0a0 : C.lotusIn[a === 0 && b === 0 ? 1 : 0]);
  return m;
}

export function padUnder(r) {
  const m = new VoxelModel(1);
  for (let a = -7; a <= 7; a++)
    for (let b = -7; b <= 7; b++) {
      const d = Math.hypot(a, b);
      if (d > 7.2 || (a > 0 && Math.abs(b) < 1 && d > 2)) continue;
      m.set(a, 0, b, d > 6.3 ? C.padDark : pick(C.pad, r()));
    }
  return m;
}

export function turtleModel(r) {
  const body = new VoxelModel(1), head = new VoxelModel(1);
  for (let a = -4; a <= 4; a++)
    for (let b = -3; b <= 3; b++)
      for (let y = 0; y <= 3; y++) {
        const k = Math.hypot(a / 4.4, b / 3.4, y / 3.2);
        if (k > 1) continue;
        body.set(a, y, b, y === 0 ? C.turtle[1] : (a + b + y) % 3 === 0 ? C.shell[2] : pick(C.shell, r()));
      }
  for (const [a, b] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) body.set(a, 0, b, C.turtle[0]);
  head.box(0, 0, -1, 3, 2, 2, C.turtle[0]);
  head.set(2, 1, -1, C.pupil);
  head.set(2, 1, 0, C.pupil);
  return { body, head };
}

export function logFloat(m, r) {
  const x = 176, z = 30;
  for (let i = -8; i <= 8; i++) for (let a = 0; a <= 2; a++) for (let b = -1; b <= 1; b++) m.set(x + i, -3 + a, z + b, a === 2 && r() < 0.4 ? pick(C.moss, r()) : pick(C.bark, r()));
}

export function sprinkle(m, r, list, blocked) {
  for (let i = 0; i < list; i++) {
    const x = 4 + Math.floor(r() * 232), z = 4 + Math.floor(r() * 152);
    if (blocked(x, z)) continue;
    m.set(x, 0, z, pick(C.flower, r()));
    if (r() < 0.5) m.set(x, -1, z + 1, pick(C.moss, r()));
  }
}

export const NOISE = patch;
