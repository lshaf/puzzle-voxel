import { VoxelModel, rng, pick, patch, shadeOf } from "../../kit.js";
import * as L from "./layout.js";
import { C, glowMaterial, glowMesh } from "./palette.js";
import { voxMesh, floorContact } from "./mesh.js";

const X0 = -12, X1 = 132, Y0 = -14, Y1 = 46, Z0 = -12, Z1 = 80, NY = Y1 - Y0, NZ = Z1 - Z0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function inArch(wx, wy, ax, w, h) {
  const r = w / 2, dx = (wx - ax) / r, dy = Math.max(0, wy - (h - r)) / r;
  return dx * dx + dy * dy < 1;
}

export function backFace(wx, wy) {
  let z = 8 + patch(wx * 1.7, wy * 1.9) * 2.5 + (wy > 58 ? Math.min(14, (wy - 58) * 0.9) : 0);
  for (const [ax, w, h, d] of L.ARCHES) if (inArch(wx, wy, ax, w, h)) z = Math.min(z, 8 - d + patch(wx, wy) * 0.8);
  return z;
}

export const underside = (z) => 58 + (z - 8) / 0.9;
export const backTop = (wx) => 78 + patch(wx * 0.8, 31) * 6 + 14 * Math.exp(-(((wx - 120) / 26) ** 2));

export function sideTop(wz, right) {
  const k = clamp((wz - 10) / 150, 0, 1);
  return 14 + 66 * (1 - Math.pow(k, 2.2)) + patch(wz * 1.3, right ? 71 : 7) * 4 + (right ? 16 * Math.exp(-(((wz - 112) / 20) ** 2)) : 0);
}

export const sideFace = (wz, wy, right) => 8 + patch(wz * 1.7 + (right ? 90 : 0), wy * 1.9) * 2.5 + Math.max(0, wy - 44) * 0.32;

export const inPool = (x, z, k = 1) => ((x - L.POOL.x) / L.POOL.rx) ** 2 + ((z - L.POOL.z) / L.POOL.rz) ** 2 < k + patch(x * 2.1, z * 1.7) * 0.14;

export function trackDist(x, z) {
  const [ax, az] = L.BOULDER, [bx, bz] = L.PLATE, dx = bx - ax, dz = bz - az;
  const k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz), 0, 1);
  return Math.hypot(x - ax - dx * k, z - az - dz * k);
}

const onLedge = (wx, wy, wz) => wz > L.LEDGE.z0 && wz < L.LEDGE.z1 && wy > L.LEDGE.y0 + (wx < 218 ? 2 : 0) && wy < L.LEDGE.y1 && wx > L.LEDGE.x + patch(wz * 2, 3) * 3 + Math.abs(wz - 111) * 0.12;
const inChannel = (wx, wy, wz) => wy > 50 && wy < 56 && wz > L.FALL.z0 && wz < L.FALL.z1 && wx > 200 && wx < 238;
const inTunnel = (wx, wy, wz) => wz < 10 && inArch(wx, wy, L.TUNNEL.x, L.TUNNEL.w, L.TUNNEL.h);

function solid(cx, cy, cz) {
  const wx = cx * 2 + 1, wy = cy * 2 + 1, wz = cz * 2 + 1;
  if (wx < -24 || wx > 264 || wz < -24 || wz > 160) return 0;
  if (cy < 0) {
    if (cy < -6) {
      const edge = Math.min(wz + 24, 160 - wz, wx + 24, 264 - wx), shrink = (-6 - cy) * 3.2 + (patch(wx * 1.5, wz * 1.5) + 1) * 3;
      return edge > shrink ? 2 : 0;
    }
    const pool = wz > 8 && wx > 8 && wx < 232 && inPool(wx, wz);
    if (pool && cy >= -2) return 0;
    if (cz === Z1 - 1 && cy <= -2 && Math.abs(patch(wx * 0.9, cy * 7 + 3)) < 0.07) return 7;
    return pool && cy === -3 ? 4 : cy === -1 ? 1 : 2;
  }
  if (inTunnel(wx, wy, wz) || inChannel(wx, wy, wz)) return 0;
  if (wz < backFace(wx, wy) && wy < backTop(wx)) return 3;
  if (wx < sideFace(wz, wy, false) && wy < sideTop(wz, false)) return 3;
  if (wx > 240 - sideFace(wz, wy, true) && wy < sideTop(wz, true)) return 3;
  if (onLedge(wx, wy, wz)) return 6;
  if (cy === 0 && wz > 8 && inPool(wx, wz, 1.3) && !inPool(wx, wz) && patch(wx * 3.1, wz * 2.7) > 0.05) return 5;
  return 0;
}

function hash(x, y, z) {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return h - Math.floor(h);
}

function colorOf(code, cx, cy, cz, top) {
  const wx = cx * 2 + 1, wy = cy * 2 + 1, wz = cz * 2 + 1, n = patch(wx, wz), m = patch(wx * 1.3 + wy * 0.7, wz * 1.3 - wy), h = hash(cx, cy, cz);
  if (code === 1) {
    if (inPool(wx, wz, 1.6)) return shadeOf(C.wet, m);
    if (trackDist(wx, wz) < 5) return shadeOf(C.worn, m);
    if (n > 0.3) return n > 0.66 && h < 0.35 ? C.mossLit : shadeOf(C.moss, m);
    return h < 0.08 ? C.rockLit[0] : shadeOf(C.rock, m);
  }
  if (code === 2) {
    const band = ((cy + Math.round(patch(wx * 0.6, 11) * 1.4)) % 3 + 3) % 3;
    return shadeOf([C.violet, C.rock, C.deep][band], m);
  }
  if (code === 3 || code === 6) {
    if (top) return n > 0.1 ? (h < 0.2 ? C.mossLit : shadeOf(C.moss, m)) : shadeOf(C.rockLit, m);
    if (wy < 4) return shadeOf(C.wet, m);
    if (n > 0.55 && wy < 34) return shadeOf(C.moss, m);
    const band = Math.floor((wy + patch(wx * 0.5, wz * 0.5) * 6) / 10) % 3;
    return h < 0.05 ? C.rockLit[0] : shadeOf(band === 1 ? C.violet : C.rock, m);
  }
  if (code === 4) return h < 0.04 ? C.teal[0] : shadeOf(C.bed, m);
  if (code === 5) return shadeOf(C.rockLit, m);
  return C.rock[0];
}

const DIRS = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];

function shell() {
  const grid = new Uint8Array((X1 - X0) * NY * NZ);
  const id = (cx, cy, cz) => ((cx - X0) * NY + (cy - Y0)) * NZ + (cz - Z0);
  const inside = (cx, cy, cz) => cx >= X0 && cx < X1 && cy >= Y0 && cy < Y1 && cz >= Z0 && cz < Z1;
  const at = (cx, cy, cz) => (inside(cx, cy, cz) ? grid[id(cx, cy, cz)] : 0);
  for (let cx = X0; cx < X1; cx++) for (let cy = Y0; cy < Y1; cy++) for (let cz = Z0; cz < Z1; cz++) grid[id(cx, cy, cz)] = solid(cx, cy, cz);
  const walls = new VoxelModel(2), floor = new VoxelModel(2), veins = new VoxelModel(2);
  walls.has = floor.has = veins.has = (x, y, z) => at(x, y, z) > 0;
  for (let cx = X0; cx < X1; cx++)
    for (let cy = Y0; cy < Y1; cy++)
      for (let cz = Z0; cz < Z1; cz++) {
        const code = grid[id(cx, cy, cz)];
        if (!code) continue;
        const top = !at(cx, cy + 1, cz);
        if (!(top || !at(cx - 1, cy, cz) || !at(cx + 1, cy, cz) || !at(cx, cy - 1, cz) || !at(cx, cy, cz - 1) || !at(cx, cy, cz + 1))) continue;
        if (code === 7) veins.cells.set(veins.key(cx, cy, cz), patch(cx * 3, cy * 5) > 0 ? C.teal[1] : C.pink[1]);
        else (code === 3 || code === 6 ? walls : floor).cells.set(walls.key(cx, cy, cz), colorOf(code, cx, cy, cz, top));
      }
  const open = (x, y, z, f) => {
    const [dx, dy, dz] = DIRS[f];
    for (let i = x + dx, j = y + dy, k = z + dz; inside(i, j, k); i += dx, j += dy, k += dz) if (grid[id(i, j, k)]) return false;
    return true;
  };
  return { walls, floor, veins, open };
}

function stalagmite(m, x, z, h, r, seed, flat = false) {
  const R = Math.ceil(r) + 1;
  for (let y = 0; y < h; y++) {
    const k = y / h, rad = flat ? r * (1 - k * 0.45) : r * Math.pow(1 - k, 0.85) + 0.45, ox = Math.sin(y * 0.3 + seed) * 0.7;
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++) {
        const d = Math.hypot(i + 0.5 - ox, j + 0.5);
        if (d > rad) continue;
        const wet = patch((x + i) * 4, y * 3 + seed * 9) > 0.5;
        const top = flat && y === h - 1;
        m.set(x + i, y, z + j, top ? (d < rad - 1 ? C.mossLit : C.moss[2]) : k > 0.7 ? C.rockLit[1] : wet ? C.violet[2] : y < 2 ? C.moss[1] : shadeOf(C.rockLit.concat(C.rock.slice(2)), patch(i * 5 + y, j * 5)));
      }
  }
}

function stalactite(m, x, y0, z, h, r, seed) {
  for (let y = 0; y < h; y++) {
    const k = y / h, rad = r * Math.pow(1 - k, 0.8) + 0.35, ox = Math.sin(y * 0.4 + seed) * 0.5;
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        if (Math.hypot(i + 0.5 - ox, j + 0.5) <= rad) m.set(x + i, y0 - y, z + j, k > 0.75 ? C.rockLit[1] : patch(i * 7, y * 3 + seed) > 0.3 ? C.violet[2] : C.rock[3]);
  }
  return [x + 0.5, y0 - h, z + 0.5];
}

export function shard(g, x0, y0, z0, r, len, dir, pal) {
  const [dx, dy, dz] = dir, l = Math.hypot(dx, dy, dz), ux = dx / l, uy = dy / l, uz = dz / l;
  for (let s = 0; s <= len; s += 0.5) {
    const k = s / len, rad = k < 0.62 ? r : r * (1 - (k - 0.62) / 0.38) + 0.3;
    const cx = x0 + ux * s, cy = y0 + uy * s, cz = z0 + uz * s, R = Math.ceil(rad);
    for (let i = -R; i <= R; i++)
      for (let j = -R; j <= R; j++)
        for (let q = -R; q <= R; q++) {
          if (Math.abs(i) + Math.abs(j) * 0.4 + Math.abs(q) > rad * 1.3) continue;
          const px = Math.round(cx + i), py = Math.round(cy + j), pz = Math.round(cz + q);
          g.set(px, py, pz, k > 0.82 ? pal[2] : k > 0.4 || Math.abs(i) + Math.abs(q) >= R ? pal[1] : pal[0]);
        }
  }
}

function cluster(g, x, y, z, size, pal, r, dir = [0, 1, 0]) {
  const n = 2 + Math.floor(r() * 3);
  shard(g, x, y, z, 1.2 * size, 7 * size, [dir[0] + (r() - 0.5) * 0.3, dir[1], dir[2] + (r() - 0.5) * 0.3], pal);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2;
    shard(g, x + Math.round(Math.cos(a) * 2), y, z + Math.round(Math.sin(a) * 2), 0.7 * size, (3 + r() * 3) * size, [dir[0] + Math.cos(a) * 0.7, dir[1] * 0.8 + 0.2, dir[2] + Math.sin(a) * 0.7], pal);
  }
}

function mushroom(m, g, x, z, h, r, pal, rand) {
  for (let y = 0; y < h; y++) m.set(x, y, z, y > h - 2 ? C.stem[1] : C.stem[0]);
  if (h > 4) {
    m.set(x + 1, 0, z, C.stem[0]);
    m.set(x, 0, z - 1, C.stem[0]);
  }
  const R = Math.ceil(r);
  for (let i = -R; i <= R; i++)
    for (let j = -R; j <= R; j++) {
      const d = Math.hypot(i, j);
      if (d > r) continue;
      g.set(x + i, h, z + j, d > r - 1 ? pal[1] : pal[0]);
      if (d < r - 0.8) g.set(x + i, h + 1, z + j, rand() < 0.18 ? pal[2] : d < r * 0.45 && r > 2 ? pal[1] : pal[0]);
      if (r > 2.5 && d < r * 0.4) g.set(x + i, h + 2, z + j, pal[1]);
    }
}

export function buildTerrain(root) {
  const { walls, floor, veins, open } = shell();

  const mats = { teal: glowMaterial(1.15), pink: glowMaterial(1.1), gold: glowMaterial(1.1), soft: glowMaterial(1.3) };

  const deco = new VoxelModel(1), small = new VoxelModel(1), G = { teal: new VoxelModel(1), pink: new VoxelModel(1), gold: new VoxelModel(1) }, lichen = new VoxelModel(1), r = rng(1207);
  const PAL = { teal: C.teal, pink: C.pink, gold: C.gold };

  const keep = [
    [...L.SINGERS.red, 18], [...L.SINGERS.blue, 18], [...L.SINGERS.green, 18], [L.MURAL[0], 18, 24], [L.GATE[0], 24, 30], [L.GATE[0], 38, 22],
    [...L.PLATE, 14], [...L.BOULDER, 14], [...L.NEST, 14], [L.PERCH[0], L.PERCH[1], 9], [...L.LUMI, 14], [L.FALL.x, 110, 10],
  ];
  const segDist = (x, z, a, b) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], k = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
    return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k);
  };
  const route = [[60, 130], ...L.PEBBLE_PATH, [210, 50]];
  const blocked = (x, z, pad = 0) => keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + pad) || trackDist(x, z) < 9 + pad || inPool(x, z, 1.35) || route.slice(1).some((b, i) => segDist(x, z, route[i], b) < 7 + pad) || segDist(x, z, L.PLATE, [143, 13]) < 5 + pad;

  const colliders = [];
  const MITES = [
    [L.PERCH[0], L.PERCH[1], L.PERCH[2], 6, true], [18, 112, 16, 5], [24, 124, 9, 3.5], [226, 60, 22, 6], [228, 86, 14, 4], [84, 46, 13, 4.5], [76, 38, 7, 3],
    [150, 142, 8, 3], [140, 152, 12, 4.5], [98, 154, 6, 3], [196, 22, 14, 5], [221, 30, 19, 5.5], [14, 40, 12, 4], [62, 104, 7, 3], [212, 148, 10, 4], [30, 150, 6, 3],
  ];
  MITES.forEach(([x, z, h, rad, flat], i) => {
    stalagmite(h >= 11 ? deco : small, Math.round(x), Math.round(z), h, rad, i * 1.7, !!flat);
    if (h >= 11) colliders.push({ x, z, r: rad * 0.8 + 1 });
  });

  const tips = [];
  for (const x of [26, 58, 70, 96, 146, 158, 186, 214]) {
    const z = 15 + Math.round(r() * 4), y0 = Math.round(underside(z) + 4);
    tips.push(stalactite(deco, x, y0, z, 8 + Math.round(r() * 7), 2.2 + r(), x));
  }
  for (const [x, z] of [[218, 98], [222, 120], [216, 124], [226, 102]]) tips.push(stalactite(deco, x, 45, z, 5 + Math.round(r() * 4), 1.8, z));

  const spores = [];
  const CLUSTERS = [
    [72, 150, "gold", 3], [26, 136, "teal", 2], [48, 98, "pink", 2], [16, 60, "teal", 2], [164, 93, "teal", 3], [204, 91, "pink", 2],
    [176, 148, "gold", 2], [222, 146, "teal", 2], [228, 44, "pink", 2], [96, 18, "teal", 2], [100, 144, "pink", 1], [12, 96, "gold", 2],
  ];
  for (const [cx, cz, col, n] of CLUSTERS) {
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = i === 0 ? 0 : 2.5 + r() * 3, x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d);
      const big = i === 0 ? 1 : 0.55 + r() * 0.35;
      mushroom(small, G[col], x, z, Math.round(3 + big * 6), 1.4 + big * 2.4, PAL[col], r);
    }
    spores.push({ x: cx, z: cz, color: PAL[col][1] });
  }

  for (let i = 0; i < 16; i++) {
    const x = 14 + r() * 212, y = 10 + r() * 50;
    if (Math.abs(x - L.GATE[0]) < 30 || Math.abs(x - L.MURAL[0]) < 22) continue;
    const z = backFace(x, y), col = pick(["teal", "teal", "pink", "gold"], r());
    cluster(G[col], Math.round(x), Math.round(y), Math.round(z) - 1, 0.7 + r() * 0.5, PAL[col], r, [0, 0.6, 1]);
  }
  for (let i = 0; i < 10; i++) {
    const right = r() < 0.5, z = 24 + r() * 120, top = sideTop(z, right), y = 6 + r() * Math.max(4, top - 20);
    const face = sideFace(z, y, right), x = right ? 240 - face + 1 : face - 1, col = pick(["teal", "pink", "gold", "teal"], r());
    cluster(G[col], Math.round(x), Math.round(y), Math.round(z), 0.7 + r() * 0.4, PAL[col], r, [right ? -1 : 1, 0.7, 0]);
  }
  for (let i = 0; i < 10; i++) {
    const side = r(), col = pick(["teal", "pink", "gold"], r());
    let x, y, z;
    if (side < 0.4) {
      x = -8 + r() * 256;
      z = -14 + r() * 10;
      y = backTop(x);
    } else {
      const right = side > 0.7;
      z = 20 + r() * 120;
      y = sideTop(z, right);
      x = right ? 248 + r() * 8 : -8 + r() * 8;
    }
    cluster(G[col], Math.round(x), Math.round(y) - 2, Math.round(z), 1 + r() * 0.8, PAL[col], r);
  }
  for (let i = 0; i < 40; i++) {
    const x = 10 + r() * 220, z = 12 + r() * 144;
    if (blocked(x, z, 4)) continue;
    if (r() < 0.2) {
      const col = pick(["teal", "pink", "gold"], r());
      cluster(G[col], Math.round(x), 0, Math.round(z), 0.55 + r() * 0.45, PAL[col], r);
    } else {
      const s = 1 + Math.floor(r() * 3);
      small.box(Math.round(x), 0, Math.round(z), s + 1, s, s + Math.floor(r() * 2), pick(C.rock.slice(1).concat(C.rockLit), r()));
      if (r() < 0.5) small.set(Math.round(x), s, Math.round(z), C.moss[2]);
    }
  }
  for (let i = 0; i < 200; i++) {
    const x = 6 + r() * 228, z = 10 + r() * 148;
    if (blocked(x, z, -4) || inPool(x, z, 1.5)) continue;
    if (patch(x, z) < 0.05 && r() < 0.6) continue;
    lichen.set(Math.round(x), 0, Math.round(z), r() < 0.7 ? C.teal[1] : C.blue[1]);
  }
  for (const [x, z, len] of [[30, 150, 10], [80, 152, 14], [130, 150, 8], [180, 151, 12], [222, 148, 9], [-4, 140, 11]]) shard(G.teal, x, -12 - len * 0.4, z, 1.4, len, [0, -1, 0.15], C.teal);

  root.add(voxMesh([{ model: walls, open }, { model: deco, open: floorContact }], { cast: true }));
  root.add(voxMesh([{ model: floor }, { model: small }], { cast: false }));
  for (const k of ["teal", "pink", "gold"]) root.add(glowMesh(G[k], mats[k]));
  root.add(glowMesh([veins, lichen], mats.soft));

  return { mats, tips, colliders, spores };
}
