import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { CREV, BRIDGE, groundY } from "./ground.js";

function line(m, a, b, color, thick = 1) {
  const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]))) + 1;
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
    for (let dx = 0; dx < thick; dx++) for (let dz = 0; dz < thick; dz++) m.set(Math.round(x) + dx, Math.round(y), Math.round(z) + dz, typeof color === "function" ? color(k) : color);
  }
}

function logX(m, x0, x1, y0, z0, rad, r) {
  for (let x = x0; x <= x1; x++)
    for (let y = -rad; y <= rad; y++)
      for (let z = -rad; z <= rad; z++) {
        const d = Math.hypot(y, z);
        if (d > rad + 0.3) continue;
        const end = x === x0 || x === x1;
        m.set(x, y0 + rad + y, z0 + z, end ? (d < rad * 0.5 ? C.logRing : C.logEnd) : pick(C.log, r()));
      }
  for (let x = x0; x <= x1; x++) if (r() < 0.85) m.set(x, y0 + rad * 2 + 1, z0 + Math.round((r() - 0.5) * 1.5), pick(C.snow, r()));
}

export function buildCampfire(r) {
  const m = new VoxelModel(1), glow = new VoxelModel(1);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.2, x = Math.round(Math.cos(a) * 6.5), z = Math.round(Math.sin(a) * 6.5), w = 2 + (i % 3 === 0 ? 1 : 0);
    m.box(x - 1, 0, z - 1, w, 2, 2, () => pick(C.stone, r()));
    if (r() < 0.6) m.box(x - 1, 2, z - 1, w, 1, 2, () => pick(C.snow, r()));
  }
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      const d = Math.hypot(x, z);
      if (d > 5) continue;
      if (d < 2.6 && r() < 0.55) glow.set(x, 0, z, pick([0xff7a2a, 0xffa040, 0xff5a20], r()));
      else m.set(x, 0, z, r() < 0.5 ? C.dark : 0x4a3c3a);
    }
  for (const [a, len] of [[0.3, 9], [1.9, 8], [3.4, 9], [4.9, 8]]) {
    const bx = Math.cos(a) * 4.5, bz = Math.sin(a) * 4.5;
    line(m, [bx, 0, bz], [bx * 0.15, len, bz * 0.15], (k) => (k > 0.7 ? C.dark : k > 0.5 ? 0x4a3024 : pick(C.bark, r())), 2);
  }
  glow.set(0, 1, 0, 0xffd27a);
  glow.set(-1, 1, 0, 0xffa040);
  glow.set(0, 1, -1, 0xff7a2a);
  return { m, glow };
}

export function buildBenches(r) {
  const m = new VoxelModel(1);
  logX(m, 40, 58, 0, 93, 2, r);
  for (let z = 106; z <= 122; z++)
    for (let y = -2; y <= 2; y++)
      for (let x = -2; x <= 2; x++) {
        const d = Math.hypot(y, x);
        if (d > 2.3) continue;
        const end = z === 106 || z === 122;
        m.set(68 + x, 2 + y, z, end ? (d < 1.2 ? C.logRing : C.logEnd) : pick(C.log, r()));
      }
  for (let z = 106; z <= 122; z++) if (r() < 0.85) m.set(68, 5, z, pick(C.snow, r()));
  for (let i = 0; i < 3; i++) logX(m, 24, 31, i < 2 ? 0 : 3, 97 + (i === 2 ? 2 : i * 4), 1, r);
  return m;
}

export function buildSnowman(r) {
  const m = new VoxelModel(1), sph = (cx, cy, cz, rad) => {
    for (let x = -Math.ceil(rad); x <= Math.ceil(rad); x++)
      for (let y = -Math.ceil(rad); y <= Math.ceil(rad); y++)
        for (let z = -Math.ceil(rad); z <= Math.ceil(rad); z++) {
          if (Math.hypot(x + 0.5, y + 0.5, z + 0.5) > rad) continue;
          const low = y < -rad * 0.45;
          m.set(cx + x, cy + y, cz + z, low ? shadeOf(C.snowShade, patch(x * 5, z * 5)) : pick(C.snow, r()));
        }
  };
  sph(0, 6, 0, 6.4);
  sph(0, 14, 0, 4.8);
  sph(0, 20, 0, 3.7);
  for (const x of [-2, 1]) m.set(x, 21, 3, C.coal);
  for (const x of [-2, -1, 0, 1]) m.set(x, x === -2 || x === 1 ? 19 : 18, 3, C.coal);
  for (let z = 3; z <= 6; z++) m.set(-1, 20, z, z === 6 ? 0xffa060 : C.carrot);
  m.set(0, 20, 4, C.carrot);
  for (const y of [16, 13]) m.set(-1, y, Math.round(Math.sqrt(4.8 * 4.8 - (y - 13.5) ** 2)), C.coal);
  for (let a = 0; a < 32; a++) {
    const ang = (a / 32) * Math.PI * 2, x = Math.round(Math.cos(ang) * 4.2 - 0.5), z = Math.round(Math.sin(ang) * 4.2 - 0.5);
    for (const y of [17, 18]) m.set(x, y, z, (a >> 2) & 1 ? C.red : C.orange);
  }
  for (let y = 10; y <= 17; y++) m.set(2 + Math.round((17 - y) * 0.2), y, 4, (y >> 1) & 1 ? C.red : C.orange);
  for (let x = -5; x <= 4; x++)
    for (let y = 22; y <= 27; y++)
      for (let z = -5; z <= 4; z++) {
        const d = Math.hypot(x + 0.5, (y - 21.5) * 1.05, z + 0.5);
        if (y <= 23 && d <= 4.2 && d > 3.0) m.set(x, y, z, C.frost);
        else if (y > 23 && d <= 4.0) m.set(x, y, z, (y & 1) ? C.red : C.redDark);
      }
  m.box(-1, 26, -1, 2, 2, 2, C.frost);
  for (const s of [-1, 1]) {
    line(m, [s * 4.5, 14, 0], [s * 10, 19, 1], C.bark[1]);
    line(m, [s * 9, 18, 1], [s * 10, 21, 1], C.bark[0]);
    line(m, [s * 9, 18, 1], [s * 11.5, 18.5, 1], C.bark[0]);
  }
  return m;
}

export function buildSled(r) {
  const m = new VoxelModel(1);
  for (const z of [-3, 3]) {
    for (let x = -7; x <= 6; x++) m.set(x, 0, z, C.red);
    for (const [x, y] of [[7, 0], [8, 1], [9, 2], [9, 3], [8, 4]]) m.set(x, y, z, C.red);
    for (const x of [-5, 0, 5]) m.set(x, 1, z, C.redDark);
  }
  for (let x = -6; x <= 6; x++)
    for (let z = -3; z <= 3; z++) {
      if (x % 3 === 2) continue;
      m.set(x, 2, z, x % 3 === 0 ? C.woodLight : C.wood);
      if (r() < 0.25) m.set(x, 3, z, pick(C.snow, r()));
    }
  line(m, [8, 4, 0], [13, 0, 2], C.woodDark);
  line(m, [13, 0, 2], [15, 0, -2], C.woodDark);
  return m;
}

export function buildBridge(r) {
  const m = new VoxelModel(1), { z0, z1 } = BRIDGE, L = [CREV.x0 - 10, CREV.x0 + 1], R = [CREV.x1 - 1, CREV.x1 + 10];
  for (const [a, b] of [L, R]) {
    for (let x = a; x <= b; x++)
      for (let z = z0; z <= z1; z++) {
        const side = z === z0 || z === z1, plank = Math.floor((x - a) / 2);
        m.set(x, 0, z, side ? C.woodDark : plank % 3 === 2 && (x - a) % 2 === 1 ? C.woodDark : plank & 1 ? C.wood : C.woodLight);
        if (!side && r() < 0.3) m.set(x, 1, z, pick(C.snow, r()));
      }
    for (const px of [a, b])
      for (const pz of [z0, z1 - 1]) {
        m.box(px, 0, pz, 2, 8, 2, (i, j) => (j === 7 ? C.woodDark : C.wood));
        m.box(px, 8, pz, 2, 1, 2, () => pick(C.snow, r()));
      }
  }
  const rope = 0x6a4a34;
  for (const pz of [z0, z1 - 1]) {
    for (const [a, b] of [L, R])
      for (let x = a; x <= b; x++) m.set(x, Math.round(6 - Math.sin(((x - a) / (b - a)) * Math.PI) * 1.5), pz, rope);
    line(m, [L[1] + 1, 6, pz], [L[1] + 2, -2, pz], rope);
    line(m, [R[0] - 1, 6, pz], [R[0] - 3, -4, pz], rope);
  }
  for (let i = 0; i < 9; i++) for (let z = z0 + 2; z <= z1 - 3; z++) m.set(L[1] + 1 + Math.round(i * 0.35), -1 - i, z, i % 3 === 2 ? C.woodDark : C.wood);
  for (let i = 0; i < 6; i++) for (let z = z0 + 3; z <= z1 - 2; z++) m.set(R[0] - 1 - Math.round(i * 0.3), -1 - i, z, C.woodLight);
  return m;
}

export function buildLever(r) {
  const base = new VoxelModel(1), arm = new VoxelModel(1);
  base.box(-2, 0, -2, 4, 4, 4, (i, j) => (j === 1 ? C.metal[0] : C.woodDark));
  base.box(-2, 4, -2, 4, 1, 4, () => pick(C.snow, r()));
  base.box(-1, 4, -1, 2, 2, 2, C.metal[1]);
  arm.box(-1, 0, 0, 1, 11, 1, (i, j) => (j % 4 === 3 ? C.woodDark : C.wood));
  arm.box(-2, 10, -1, 3, 3, 3, C.red);
  arm.set(-1, 13, 0, C.snow[3]);
  return { base, arm };
}

export function buildBall(r) {
  const m = new VoxelModel(1), R = 7;
  for (let x = -R; x < R; x++)
    for (let y = -R; y < R; y++)
      for (let z = -R; z < R; z++) {
        const d = Math.hypot(x + 0.5, y + 0.5, z + 0.5);
        if (d > R) continue;
        const n = patch(x * 7 + z * 3, y * 6 - z * 2);
        m.set(x, y, z, d > R - 1.2 && n > 0.72 ? C.dry[1] : d > R - 1.2 && n < -0.78 ? C.grass[2] : n > 0.2 ? C.snow[3] : pick(C.snow, r()));
      }
  return m;
}

export function buildBurrow(r) {
  const m = new VoxelModel(1);
  for (let x = -7; x <= 7; x++)
    for (let z = -6; z <= 6; z++) {
      const d = Math.hypot(x / 7, z / 6);
      if (d > 1) continue;
      const h = Math.round((1 - d * d) * 4);
      for (let y = 0; y < h; y++) m.set(x, y, z, pick(C.snow, r()));
      if (Math.hypot(x / 2.6, z / 2.2) < 1) {
        m.set(x, h - 1, z, C.dark);
        if (h > 1) m.set(x, h - 2, z, C.dark);
      } else if (Math.hypot(x / 3.6, z / 3.1) < 1) m.set(x, h, z, C.snow[3]);
    }
  return m;
}

export function buildFence(r) {
  const m = new VoxelModel(1), Z = 64;
  for (const x of [16, 24, 36, 44, 52]) {
    m.box(x, 0, Z, 2, 10, 2, (i, j) => (j === 9 ? C.woodDark : C.wood));
    m.box(x, 10, Z, 2, 1, 2, () => pick(C.snow, r()));
  }
  m.box(27, 0, Z - 1, 3, 15, 3, (i, j) => ((j + i) % 5 === 0 ? C.woodDark : C.wood));
  m.box(26, 15, Z - 2, 5, 1, 5, C.woodDark);
  for (const y of [4, 7])
    for (let x = 16; x <= 53; x++) {
      if (x >= 26 && x <= 30) continue;
      m.set(x, y, Z, (x & 3) === 0 ? C.woodDark : C.woodLight);
      if (y === 7 && r() < 0.8) m.set(x, 8, Z, pick(C.snow, r()));
    }
  for (let x = 14; x <= 56; x++) if (r() < 0.7) m.set(x, 0, Z + 1 + Math.floor(r() * 2), pick(C.snow, r()));
  return m;
}

export function buildCable(a, b, sag, n) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    pts.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * sag, a[2] + (b[2] - a[2]) * k]);
  }
  return pts;
}

export { groundY };
