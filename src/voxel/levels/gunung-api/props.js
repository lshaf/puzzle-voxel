import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";

export function blob(m, cx, cy, cz, rx, ry, rz, color, r) {
  for (let x = -Math.ceil(rx); x <= rx; x++)
    for (let y = -Math.ceil(ry); y <= ry; y++)
      for (let z = -Math.ceil(rz); z <= rz; z++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry) + (z * z) / (rz * rz);
        if (d > 1) continue;
        m.set(Math.round(cx + x), Math.round(cy + y), Math.round(cz + z), typeof color === "function" ? color(x, y, z, d) : Array.isArray(color) ? pick(color, r()) : color);
      }
}

export function dome(m, cx, cy, cz, rad, h, color, r) {
  for (let x = -Math.ceil(rad); x <= rad; x++)
    for (let z = -Math.ceil(rad); z <= rad; z++) {
      const d = Math.hypot(x, z) / rad;
      if (d > 1) continue;
      const top = Math.max(0, Math.round(h * (1 - d * d) + (r ? (r() - 0.5) * 0.8 : 0)));
      for (let y = 0; y <= top; y++) m.set(Math.round(cx + x), Math.round(cy + y), Math.round(cz + z), typeof color === "function" ? color(x, y, z, d, y === top) : pick(color, r()));
    }
}

export function line(m, a, b, rad, color, r) {
  const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * 1.5) + 1;
  for (let i = 0; i <= n; i++) {
    const k = i / n, x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, z = a[2] + (b[2] - a[2]) * k;
    for (let dx = -rad; dx <= rad; dx++) for (let dz = -rad; dz <= rad; dz++) if (dx * dx + dz * dz <= rad * rad + 0.5) m.set(Math.round(x + dx), Math.round(y), Math.round(z + dz), typeof color === "function" ? color(k) : Array.isArray(color) ? pick(color, r()) : color);
  }
}

export function pillar(m, x0, z0, h, r) {
  for (let y = 0; y < h; y++) {
    const w = y > h - 3 ? 3 : 2 + (y < 3 ? 1 : 0);
    for (let x = -w; x <= w; x++)
      for (let z = -w; z <= w; z++) {
        if (Math.abs(x) + Math.abs(z) > w + 1) continue;
        const hi = x === -w + 1 && (y + z) % 5 < 2;
        m.set(x0 + x, y, z0 + z, hi ? C.obsidianHi : y === h - 1 && r() < 0.5 ? pick(C.moss, r()) : shadeOf(C.obsidian, patch(x * 9 + y * 3, z * 7)));
      }
  }
  for (let i = 0; i < 4; i++) {
    const a = i * 1.7 + 0.4, x = Math.round(x0 + Math.cos(a) * 5), z = Math.round(z0 + Math.sin(a) * 5), h2 = 2 + Math.floor(r() * 4);
    for (let y = 0; y < h2; y++) m.set(x, y, z, y === h2 - 1 ? C.obsidianHi : pick(C.obsidian, r()));
  }
}

export function rock(m, x, z, rad, r, palette = C.rock) {
  dome(m, x, 0, z, rad, rad * 0.75, (dx, y, dz, d, top) => (top && r() < 0.3 ? pick(C.moss, r()) : shadeOf(palette, patch(dx * 5 + x, y * 7 + z) - y * 0.1)), r);
}

export function shard(m, x, z, h, r) {
  for (let y = 0; y < h; y++) {
    const w = y < h * 0.5 ? 1 : 0, lean = Math.round(y * 0.25);
    for (let dx = -w; dx <= w; dx++) m.set(x + dx + lean, y, z, dx === -w && w ? C.obsidianHi : pick(C.obsidian, r()));
  }
}

export function palmTrunk(m, x, z, h, bend, r) {
  const pts = [];
  for (let y = 0; y < h; y++) {
    const k = y / h, ox = Math.sin(bend) * k * k * 9, oz = Math.cos(bend) * k * k * 4;
    const rad = y < 3 ? 1.5 : 1;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx * dx + dz * dz <= rad * rad) m.set(Math.round(x + ox + dx), y, Math.round(z + oz + dz), y % 3 === 0 ? C.palmTrunk[3] : pick(C.palmTrunk, r()));
    pts.push([x + ox, y, z + oz]);
  }
  return pts[pts.length - 1];
}

export function palmCrown(m, top, r) {
  const [x, y, z] = top;
  blob(m, x, y, z, 1.6, 1.2, 1.6, C.palmTrunk[3], r);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2 + r() * 0.4, len = 10 + r() * 4;
    for (let s = 0; s < len; s++) {
      const k = s / len, px = x + Math.cos(a) * s, pz = z + Math.sin(a) * s * 0.9, py = y + 1 + Math.sin(k * 2.6) * 3.2 - k * k * 6;
      const w = Math.round(Math.sin(k * Math.PI) * 2.2);
      for (let q = -w; q <= w; q++) {
        const nx = -Math.sin(a) * q, nz = Math.cos(a) * q * 0.9;
        m.set(Math.round(px + nx), Math.round(py - Math.abs(q) * 0.3), Math.round(pz + nz), q === 0 ? C.palmLeaf[2] : pick(C.palmLeaf, r()));
      }
    }
  }
  for (let i = 0; i < 3; i++) blob(m, x + (i - 1) * 1.6, y - 1.5, z + 1, 0.9, 0.9, 0.9, C.palmTrunk[1], r);
}

export function bush(m, x, z, rad, r) {
  dome(m, x, 0, z, rad, rad * 0.9, (dx, y, dz, d, top) => (top && r() < 0.18 ? pick(C.hibiscus, r()) : top && r() < 0.05 ? C.flowerY : pick(C.leaf, r())), r);
}

export function tuft(m, x, z, h, r, palette = C.grass) {
  for (let y = 0; y < h; y++) m.set(x, y, z, pick(palette, r()));
  if (h > 2 && r() < 0.6) m.set(x + (r() < 0.5 ? 1 : -1), 0, z, pick(palette, r()));
}

export function fern(m, x, z, r) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + r(), len = 4 + Math.floor(r() * 3);
    for (let s = 0; s <= len; s++) m.set(Math.round(x + Math.cos(a) * s), Math.round(Math.sin((s / len) * 2.4) * 2.4), Math.round(z + Math.sin(a) * s), pick(C.fern, r()));
  }
}

export function bamboo(m, x, z, h, r) {
  for (let y = 0; y < h; y++) m.set(x, y, z, y % 5 === 4 ? C.bambooNode : pick(C.bamboo, r()));
  for (let i = 0; i < 3; i++) {
    const y = h - 2 - i * 4, d = i % 2 ? 1 : -1;
    for (let s = 1; s < 4; s++) m.set(x + d * s, y + (s > 2 ? -1 : 0), z, pick(C.leaf, r()));
  }
}

export function grillModel(r) {
  const m = new VoxelModel(1);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    m.set(Math.round(Math.cos(a) * 4), 0, Math.round(Math.sin(a) * 4), pick(C.stone, r()));
    if (i % 2) m.set(Math.round(Math.cos(a) * 4), 1, Math.round(Math.sin(a) * 4), pick(C.rock, r()));
  }
  for (const s of [-1, 1]) {
    for (let y = 0; y < 7; y++) m.set(s * 5, y, 0, C.woodDark);
    m.set(s * 5 + s, 7, 0, C.woodDark);
    m.set(s * 5 - s, 7, 0, C.woodDark);
  }
  for (let x = -6; x <= 6; x++) m.set(x, 6, 0, C.woodLight);
  for (const fx of [-2.5, 2.5]) {
    blob(m, fx, 4, 0, 1.8, 1, 0.8, C.fish, r);
    m.set(Math.round(fx) + 2, 4, 0, C.fish[1]);
    m.set(Math.round(fx) + 3, 5, 0, C.fish[2]);
    m.set(Math.round(fx) + 3, 3, 0, C.fish[2]);
    m.set(Math.round(fx) - 1, 4, 1, C.dark);
    for (let y = 5; y < 6; y++) m.set(Math.round(fx), y, 0, C.woodLight);
  }
  return m;
}

export function cairnModel(r) {
  const m = new VoxelModel(1);
  const layers = [[3, 0], [2.4, 1], [1.8, 2], [1.2, 3]];
  for (const [rad, y] of layers) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (Math.hypot(x, z) <= rad) m.set(x, y, z, y % 2 ? pick(C.obsidian, r()) : pick(C.rock, r()));
  for (let y = 4; y < 9; y++) m.set(0, y, 0, C.woodDark);
  for (let x = 1; x < 4; x++) for (let y = 6; y < 9; y++) m.set(x, y, 0, y === 7 ? C.white : C.hibiscus[0]);
  return m;
}

export function stonesModel(r, zs) {
  const m = new VoxelModel(1);
  zs.forEach((z, i) => {
    const ox = (i % 2 ? 1.5 : -1.5) + (i % 3 === 2 ? 1 : 0);
    for (let x = -3; x <= 3; x++)
      for (let dz = -2; dz <= 2; dz++) {
        if (Math.hypot(x / 3.2, dz / 2.4) > 1) continue;
        const edge = Math.hypot(x / 3.2, dz / 2.4) > 0.72;
        m.set(Math.round(x + ox), 0, Math.round(z + dz), edge ? C.basaltHot[0] : pick(C.obsidian, r()));
        if (!edge) m.set(Math.round(x + ox), 1, Math.round(z + dz), (x + dz) % 3 === 0 ? C.obsidianHi : pick(C.stone, r()));
      }
  });
  return m;
}

export function lilyGeo(r) {
  const m = new VoxelModel(1);
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      const d = Math.hypot(x, z);
      if (d > 4.2 || (z > 0 && Math.abs(x) <= 0 && d > 1)) continue;
      m.set(x, 0, z, d > 3.4 ? C.fire[3] : (Math.atan2(z, x) * 3 + d) % 2 < 1 ? C.fire[0] : C.fire[1]);
    }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    m.set(Math.round(Math.cos(a) * 1.4), 1, Math.round(Math.sin(a) * 1.4), C.fire[2]);
  }
  m.set(0, 1, 0, C.fireCore);
  m.set(0, 2, 0, C.fireCore);
  return m;
}

export function vineModel(r, zs) {
  const m = new VoxelModel(1);
  for (let z = zs[zs.length - 1] - 8; z <= zs[0] + 8; z++) m.set(Math.round(Math.sin(z * 0.5) * 2), 0, z, pick(C.stem, r()));
  return m;
}

export function stemModel(r, h) {
  const m = new VoxelModel(1);
  for (let y = 0; y < h; y++) {
    const k = y / h, ox = Math.round(Math.sin(k * 2.4) * 2.5);
    m.set(ox, y, 0, pick(C.stem, r()));
    m.set(ox + 1, y, 0, pick(C.stem, r()));
    if (y % 6 === 3) for (let s = 1; s < 5; s++) m.set(ox + (y % 12 === 3 ? -s : s + 1), y + Math.round(s * 0.5), Math.round(s * 0.3), pick(C.leaf, r()));
  }
  return m;
}

export function headModel(r) {
  const m = new VoxelModel(1);
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    for (let s = 1; s < 7; s++) {
      const x = Math.cos(a) * s, z = Math.sin(a) * s, y = -s * 0.55 + Math.sin((s / 6) * Math.PI) * 1.2, w = s > 1 && s < 6 ? 1 : 0;
      for (let q = -w; q <= w; q++) m.set(Math.round(x - Math.sin(a) * q), Math.round(y), Math.round(z + Math.cos(a) * q), s > 5 ? C.fire[3] : s > 3 ? C.fire[0] : C.fire[1]);
    }
  }
  blob(m, 0, 0, 0, 1.6, 1.2, 1.6, C.fireCore, r);
  for (let i = 0; i < 5; i++) m.set(Math.round(Math.cos(i * 1.26) * 1.2), 2, Math.round(Math.sin(i * 1.26) * 1.2), C.fire[2]);
  return m;
}

export function podModel(r) {
  const m = new VoxelModel(0.6);
  blob(m, 0, 0, 0, 3.6, 4.2, 3.6, (x, y, z) => ((x + y * 2 + z) % 5 === 0 ? C.podSpot : y > 2 ? C.pod[2] : pick(C.pod, r())), r);
  for (let y = 4; y < 7; y++) m.set(0, y, 0, C.stem[0]);
  m.set(1, 6, 0, C.leaf[0]);
  m.set(-1, 6, 0, C.leaf[1]);
  return m;
}

export function bridgeModel(r, len) {
  const m = new VoxelModel(1);
  for (let z = 0; z < len; z++) {
    for (let x = -3; x <= 3; x++) m.set(x, 0, z, z % 3 === 2 ? C.woodDark : pick(C.wood, r()));
    if (z % 6 === 0) for (const s of [-4, 4]) for (let y = 0; y < 3; y++) m.set(s, y, z, C.woodDark);
    for (const s of [-4, 4]) m.set(s, 2, z, C.rope);
  }
  return m;
}

export function postModel(r) {
  const m = new VoxelModel(1);
  for (let y = 0; y < 18; y++) for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) m.set(dx, y, dz, y === 17 ? C.woodLight : pick(C.wood, r()));
  for (let a = 0; a < 10; a++) m.set(Math.round(Math.cos(a * 0.63) * 2 + 0.5), 4 + (a % 2), Math.round(Math.sin(a * 0.63) * 2 + 0.5), C.rope);
  return m;
}

export function leverModel(r) {
  const base = new VoxelModel(1), arm = new VoxelModel(1), cap = new VoxelModel(1), peg = new VoxelModel(1);
  dome(base, 0, 0, 0, 3.4, 2.4, C.rock, r);
  for (let y = 2; y < 5; y++) for (let z = -2; z <= 2; z++) base.set(0, y, z, y === 4 ? C.stone[1] : pick(C.rock, r()));
  for (let x = -9; x <= 9; x++) for (let z = -1; z <= 1; z++) arm.set(x, 0, z, pick(C.wood, r()));
  for (let x = -10; x <= -5; x++) for (let z = -3; z <= 3; z++) arm.set(x, 1, z, Math.abs(z) === 3 || x === -10 || x === -5 ? C.stone[2] : pick(C.rock, r()));
  arm.set(9, 1, 0, C.rope);
  arm.set(9, 2, 0, C.rope);
  for (let x = -4; x <= 4; x++)
    for (let z = -4; z <= 4; z++) {
      if (Math.hypot(x, z) > 4.2) continue;
      cap.set(x, 0, z, pick(C.stone, r()));
      if (Math.hypot(x, z) < 3.2) cap.set(x, 1, z, pick(C.rock, r()));
    }
  cap.set(0, 2, 0, C.rope);
  cap.set(0, 3, 0, C.rope);
  for (let x = 0; x < 6; x++) peg.set(x, 0, 0, x === 5 ? C.woodLight : C.wood[0]);
  peg.set(5, 1, 0, C.woodLight);
  return { base, arm, cap, peg };
}

export function sinterModel(r, rad, hole) {
  const m = new VoxelModel(1);
  for (let x = -Math.ceil(rad); x <= rad; x++)
    for (let z = -Math.ceil(rad); z <= rad; z++) {
      const d = Math.hypot(x, z);
      if (d > rad || d < hole) continue;
      const h = Math.round((1 - (d - hole) / (rad - hole)) * 3 + 0.4);
      for (let y = 0; y <= h; y++) m.set(x, y, z, y === h ? (d < hole + 1.2 ? 0x8a6a5a : (Math.round(d) % 2 ? 0xf2dcb8 : 0xe8c8a0)) : y > h - 2 ? 0xd8a878 : 0xc08a62);
    }
  return m;
}

export function ashModel(r) {
  const m = new VoxelModel(1), seeds = new VoxelModel(1);
  dome(m, 0, 0, 0, 6.5, 3.6, (x, y, z, d, top) => (top && r() < 0.15 ? C.ashLight[0] : pick(C.ash, r())), r);
  for (const [x, z] of [[-2, 1], [1, -1], [2, 2]]) {
    seeds.set(x, 4, z, C.seed[1]);
    seeds.set(x, 3, z, C.seed[0]);
  }
  return { m, seeds };
}

export function shinyModel(r) {
  const m = new VoxelModel(1);
  dome(m, 0, 0, 0, 5.5, 2.6, (x, y, z, d, top) => pick(C.blackSand, r()), r);
  shard(m, -2, 0, 6, r);
  shard(m, 2, 1, 5, r);
  shard(m, 0, -2, 7, r);
  return m;
}

export function warmModel(r) {
  const m = new VoxelModel(1), glow = new VoxelModel(1);
  for (let x = -6; x <= 6; x++)
    for (let z = -4; z <= 4; z++) {
      if (Math.hypot(x / 6.4, z / 4.4) > 1) continue;
      const crack = Math.abs(z - Math.round(Math.sin(x * 0.6) * 1.5)) < 1 && Math.abs(x) < 5;
      if (crack) glow.set(x, 0, z, Math.abs(x) % 2 ? C.lava[1] : C.lavaEdge[0]);
      else m.set(x, 0, z, pick(C.basalt, r()));
      if (!crack && Math.hypot(x / 6.4, z / 4.4) < 0.8) m.set(x, 1, z, pick(C.basaltHot, r()));
    }
  return { m, glow };
}

export function monkeyModel(r) {
  const body = new VoxelModel(0.5), leaf = new VoxelModel(1);
  blob(body, 0, 0, 0, 5, 5.5, 4.2, C.monkey, r);
  blob(body, 0, 9, 0, 4.6, 4.2, 4.2, C.monkey, r);
  blob(body, 0, 8.2, 3, 3.4, 2.8, 1.6, C.monkeyFace, r);
  for (const s of [-1, 1]) {
    blob(body, s * 5, 10, 0, 1.6, 1.8, 1, C.monkeyFace[1], r);
    body.set(s * 1, 9, 4, C.ink);
    body.set(s * 1, 10, 4, C.ink);
    body.set(s * 2, 7, 4, C.blush);
  }
  body.set(0, 7, 5, C.monkey[1]);
  blob(body, 0, 13, 0, 4, 1.2, 3.6, C.monkey[1], r);
  for (let x = -7; x <= 7; x++)
    for (let z = -6; z <= 7; z++) {
      const hx = Math.abs(x) - 3.5, hz = z - 1, inside = hx * hx + hz * hz < 22 || (z < 1 && Math.abs(x) < 7 - (1 - z) * 1.2);
      if (!inside) continue;
      const y = Math.round((x * x) * 0.04 + (z * z) * 0.03);
      leaf.set(x, -y, z, x === 0 || Math.abs(x) === Math.abs(z - 1) ? C.taro[2] : pick(C.taro, r()));
    }
  for (let y = -7; y < 0; y++) leaf.set(0, y, -1, C.stem[1]);
  return { body, leaf };
}

export function geyserModel(r) {
  return sinterModel(r, 7.5, 2.4);
}

export function ventModel(r) {
  return sinterModel(r, 4.8, 1.6);
}
