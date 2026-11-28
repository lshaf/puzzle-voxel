import * as THREE from "three";
import { VoxelModel, pick, windMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { P, PATHS, SHRINE, CH, BR, inChasm, inPool, inStream, inCliff } from "./layout.js";
import { facing, groundY } from "./terrain.js";
import { mergeGeo, hangMaterial } from "./geo.js";

const segDist = (x, z, a, b) => {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1;
  const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
  return Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k);
};

const KEEP = [[P.STONE_E[0], P.STONE_E[1], 14], [P.VINE[0] - 8, P.VINE[1] + 10, 16], [60, 134, 14], [P.FAN[0], P.FAN[1] + 16, 14], [P.LIFT[0], P.LIFT[1] + 14, 14], [P.SNEEZE[0], P.SNEEZE[1], 12], [P.TOCK[0], P.TOCK[1], 10], [P.BISCUIT[0], P.BISCUIT[1], 14], [P.CAT_REST[0], P.CAT_REST[1], 10], [120, 56, 22], [22, 70, 10]];
const LINES = [...Object.values(PATHS).map((p) => p), [[120, 50], [120, 160]], [[60, 126], [112, 128]], [[124, 110], [204, 110]], [[61, 113], [61, 134]], [[48, 44], [62, 60]], [[212, 96], [196, 110]]];

export function clearSpot(x, z, pad) {
  if (x < 6 || x > 234 || z < 38 || z > 156) return false;
  if (inChasm(x - pad * 0.5) || inChasm(x + pad * 0.5) || inPool(x, z) || inStream(x, z) || inStream(x + 4, z) || inStream(x - 4, z) || inCliff(x, z - 6)) return false;
  if (x > SHRINE.x0 - 4 && x < SHRINE.x1 + 4 && z > SHRINE.z0 - 4 && z < SHRINE.z1 + 6) return false;
  if (x > 80 && x < 160 && z < 52) return false;
  for (const [kx, kz, kr] of KEEP) if (Math.hypot(x - kx, z - kz) < kr + pad) return false;
  for (const l of LINES) for (let i = 0; i < l.length - 1; i++) if (segDist(x, z, l[i], l[i + 1]) < 8 + pad) return false;
  return true;
}

function fern(r) {
  const m = new VoxelModel(1), n = 6 + Math.floor(r() * 3), len = 7 + Math.floor(r() * 4);
  for (let f = 0; f < n; f++) {
    const a = (f / n) * Math.PI * 2 + r() * 0.4, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < len; i++) {
      const k = i / len, d = 1 + i * 0.9, y = Math.round(1 + Math.sin(k * Math.PI * 0.85) * len * 0.55 - k * 1.5);
      const x = Math.round(ca * d), z = Math.round(sa * d), c = i > len - 3 ? pick(C.leafHi, r()) : pick(C.fern, r());
      m.set(x, y, z, c);
      if (i % 2 === 0 && i > 1 && i < len - 1) {
        m.set(x + Math.round(-sa), y, z + Math.round(ca), pick(C.fern, r()));
        m.set(x - Math.round(-sa), y, z - Math.round(ca), pick(C.leaf, r()));
      }
    }
  }
  m.set(0, 0, 0, C.leafDark[0]);
  return m;
}

function bigLeaf(r) {
  const m = new VoxelModel(1), n = 2 + Math.floor(r() * 2);
  for (let l = 0; l < n; l++) {
    const a = (l / n) * Math.PI * 2 + r(), ca = Math.cos(a), sa = Math.sin(a), h = 7 + Math.floor(r() * 6);
    for (let y = 0; y < h; y++) m.set(Math.round(ca * y * 0.25), y, Math.round(sa * y * 0.25), C.fern[0]);
    const bx = ca * h * 0.25, bz = sa * h * 0.25;
    for (let u = 0; u < 11; u++)
      for (let v = -5; v <= 5; v++) {
        const w = Math.sin((u / 11) * Math.PI) * 5.5 - (u < 3 ? Math.abs(v) < 1.2 ? 2 : 0 : 0);
        if (Math.abs(v) > w) continue;
        const x = Math.round(bx + ca * u - sa * v), z = Math.round(bz + sa * u + ca * v), y = Math.round(h - u * 0.35 + Math.abs(v) * 0.2);
        m.set(x, y, z, v === 0 ? C.leafHi[0] : Math.abs(v) > w - 1 ? C.leaf[1] : pick([C.leaf[2], C.leaf[3], C.leaf[0]], r()));
      }
  }
  return m;
}

function flowerBush(r, kind) {
  const m = new VoxelModel(1), heads = [];
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = r() * 4, y = Math.floor(r() * 5);
    for (let k = 0; k < 2; k++) m.set(Math.round(Math.cos(a) * d) + k, y, Math.round(Math.sin(a) * d), pick(C.leaf, r()));
  }
  for (let y = 0; y < 6; y++) m.set(0, y, 0, C.leafDark[1]);
  const spots = [[0, 8, 0], [3, 6, 1], [-3, 6, -1]];
  for (const [hx, hy, hz] of spots) {
    for (let y = 2; y < hy; y++) m.set(Math.round(hx * y / hy), y, Math.round(hz * y / hy), C.leafDark[0]);
    if (kind === 0) {
      for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) + Math.abs(z) < 4 && (x || z)) m.set(hx + x, hy + (Math.abs(x) + Math.abs(z) > 2 ? 1 : 0), hz + z, Math.abs(x) + Math.abs(z) > 2 ? C.pink : C.red);
      m.set(hx, hy + 1, hz, C.yellow);
      m.set(hx, hy + 2, hz, C.yellow);
    } else if (kind === 1) {
      for (let i = 0; i < 4; i++) m.set(hx + i - 1, hy + Math.floor(i * 0.5), hz, i < 3 ? C.orange : C.purple);
      m.set(hx + 1, hy + 2, hz, C.orange);
      m.set(hx + 2, hy + 3, hz, C.orange);
      m.set(hx - 1, hy - 1, hz, C.leafDark[0]);
    } else {
      for (let i = 0; i < 4; i++) {
        m.set(hx + (i % 2 ? 1 : -1), hy - i, hz, C.red);
        m.set(hx + (i % 2 ? 2 : -2), hy - i, hz, C.yellow);
      }
      m.set(hx, hy + 1, hz, C.leafHi[0]);
    }
    heads.push([hx, hy, hz]);
  }
  return { m, heads };
}

function tree(trunk, canopy, r, { x, z, y0 = 0, h, w, crowns, branches = [], roots = true }) {
  for (let y = -2; y < h; y++) {
    const rad = w * 0.5 + (y < 8 ? (8 - y) * 0.45 : 0) - y * 0.02;
    for (let dx = -Math.ceil(rad); dx <= Math.ceil(rad); dx++)
      for (let dz = -Math.ceil(rad); dz <= Math.ceil(rad); dz++) {
        const d = Math.hypot(dx, dz);
        if (d > rad || d < rad - 2.2) continue;
        const c = (Math.atan2(dz, dx) * 4 + y * 0.15) % 1.2 < 0.3 ? C.bark[2] : r() < 0.06 ? pick(C.moss, r()) : pick(C.bark, r());
        trunk.set(x + dx, y0 + y, z + dz, c);
      }
  }
  if (roots)
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + r() * 0.5, len = w * 0.8 + r() * w * 1.2;
      for (let i = 0; i < len; i++) {
        const d = w * 0.5 + i, y = Math.round(Math.max(0, 5 - i * 0.6) + y0);
        for (let t = 0; t < 2; t++) trunk.set(Math.round(x + Math.cos(a) * d) + t, y, Math.round(z + Math.sin(a) * d), i > len - 2 ? pick(C.moss, r()) : pick(C.root, r()));
        trunk.set(Math.round(x + Math.cos(a) * d), y - 1, Math.round(z + Math.sin(a) * d), pick(C.root, r()));
      }
    }
  for (const [bx, by, bz, th] of branches) {
    const n = Math.ceil(Math.hypot(bx - x, by - (y0 + h * 0.6), bz - z));
    for (let i = 0; i <= n; i++) {
      const k = i / n, px = x + (bx - x) * k, py = y0 + h * 0.6 + (by - y0 - h * 0.6) * k + Math.sin(k * Math.PI) * 3, pz = z + (bz - z) * k, rr = th * (1 - k * 0.5);
      for (let dx = -rr; dx <= rr; dx++) for (let dy = -rr; dy <= rr; dy++) for (let dz = -rr; dz <= rr; dz++) if (dx * dx + dy * dy + dz * dz <= rr * rr + 0.5) trunk.set(Math.round(px + dx), Math.round(py + dy), Math.round(pz + dz), dy > 0 && r() < 0.35 ? pick(C.moss, r()) : pick(C.bark, r()));
    }
  }
  const S = 2;
  for (const [cx, cy, cz, rx, ry, rz] of crowns)
    for (let gx = Math.floor((cx - rx) / S); gx <= (cx + rx) / S; gx++)
      for (let gy = Math.floor((cy - ry) / S); gy <= (cy + ry) / S; gy++)
        for (let gz = Math.floor((cz - rz) / S); gz <= (cz + rz) / S; gz++) {
          const wx = gx * S + 1, wy = gy * S + 1, wz = gz * S + 1;
          const e = ((wx - cx) / rx) ** 2 + ((wy - cy) / ry) ** 2 + ((wz - cz) / rz) ** 2;
          if (e > 1 + (r() - 0.5) * 0.25) continue;
          const up = (wy - cy) / ry;
          canopy.set(gx, gy, gz, up > 0.55 ? pick(C.leafHi, r()) : up > 0 ? pick(C.leaf, r()) : up > -0.5 ? pick([C.leaf[0], C.leaf[4], C.leaf[1]], r()) : pick(C.leafDark, r()));
        }
}

function palm(trunk, canopy, r, x, z, lean, h) {
  let px = x, pz = z;
  for (let y = 0; y < h; y++) {
    px += lean[0] * (0.1 + y * 0.012);
    pz += lean[1] * (0.1 + y * 0.012);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (Math.abs(dx) + Math.abs(dz) < 2) trunk.set(Math.round(px + dx), y, Math.round(pz + dz), y % 3 === 0 ? C.bark[2] : C.bark[3]);
  }
  const S = 2;
  for (let f = 0; f < 8; f++) {
    const a = (f / 8) * Math.PI * 2, len = 16 + r() * 4;
    for (let i = 0; i < len; i += 1) {
      const k = i / len, wx = px + Math.cos(a) * i, wz = pz + Math.sin(a) * i, wy = h + Math.sin(k * Math.PI * 0.8) * 4 - k * k * 8;
      for (const s of [-1, 0, 1]) {
        const ox = -Math.sin(a) * s * (2 - k * 1.5), oz = Math.cos(a) * s * (2 - k * 1.5);
        canopy.set(Math.floor((wx + ox) / S), Math.floor(wy / S), Math.floor((wz + oz) / S), s === 0 ? C.leafHi[0] : pick(C.leaf, r()));
      }
    }
  }
  for (let i = 0; i < 4; i++) trunk.set(Math.round(px + (i % 2 ? 1 : -1)), h - 2 - (i >> 1), Math.round(pz + (i > 1 ? 1 : -1)), 0x8a5a2a);
}

function liana(r, x, y0, z, len, flowers) {
  const m = new VoxelModel(1);
  let px = 0, pz = 0;
  for (let i = 0; i < len; i++) {
    if (r() < 0.25) px += r() < 0.5 ? 1 : -1;
    m.set(px, -i, pz, pick(C.liana, r()));
    if (r() < 0.22) m.set(px + (r() < 0.5 ? 1 : -1), -i, pz + (r() < 0.5 ? 1 : 0), pick(C.leaf, r()));
    if (flowers && r() < 0.08) m.set(px, -i, pz + 1, r() < 0.5 ? C.pink : C.yellow);
  }
  m.set(px, -len, pz, C.leafHi[0]);
  m.set(px + 1, -len + 1, pz, C.leaf[2]);
  return { g: m.geometry(0.05), x, y: y0, z, k: (px2, py) => -py };
}

export function buildFlora(r) {
  const trunk = new VoxelModel(1), canopy = new VoxelModel(2);
  tree(trunk, canopy, r, {
    x: 218, z: 18, h: 66, w: 9,
    branches: [[224, 30, 54, 1.5], [190, 58, 24, 2], [236, 50, 36, 1.5]],
    crowns: [[214, 74, 16, 26, 12, 20], [190, 66, 26, 16, 8, 14], [236, 62, 40, 14, 8, 14], [204, 84, 8, 16, 8, 14]],
  });
  const cy = groundY(36, 10);
  tree(trunk, canopy, r, { x: 36, z: 10, y0: cy, h: 22, w: 6, roots: true, crowns: [[36, cy + 30, 12, 22, 10, 16], [56, cy + 24, 20, 12, 7, 10]] });
  palm(trunk, canopy, r, 226, 136, [-0.6, 0.2], 30);
  palm(trunk, canopy, r, 30, 152, [0.5, 0.15], 24);
  const trunkMesh = new THREE.Mesh(facing(trunk.geometry(0.07)), new THREE.MeshLambertMaterial({ vertexColors: true }));
  trunkMesh.castShadow = trunkMesh.receiveShadow = true;
  const canopyMesh = new THREE.Mesh(canopy.geometry(0.1), windMaterial(0.004, 40));
  canopyMesh.castShadow = true;
  canopyMesh.receiveShadow = true;

  const parts = [], heads = [], spots = [];
  const place = (pad, tries = 60) => {
    for (let i = 0; i < tries; i++) {
      const x = 8 + r() * 226, z = 40 + r() * 116;
      if (!clearSpot(x, z, pad) || spots.some(([sx, sz, sp]) => Math.hypot(x - sx, z - sz) < sp + pad)) continue;
      spots.push([x, z, pad]);
      return [x, z];
    }
    return null;
  };
  const FIX = [[78, 150, 0], [168, 150, 1], [200, 66, 2], [100, 96, 0], [140, 132, 1], [236, 98, 2], [40, 128, 0], [190, 140, 0], [24, 96, 1]];
  for (const [x, z, kind] of FIX) {
    if (!clearSpot(x, z, 3)) continue;
    const fb = flowerBush(r, kind);
    spots.push([x, z, 6]);
    parts.push({ g: fb.m.geometry(0.04), x, y: 0, z, a: r() * 6 });
    for (const [hx, hy, hz] of fb.heads.slice(0, 1)) heads.push([x + hx, hy + 1, z + hz]);
  }
  for (let i = 0; i < 16; i++) {
    const s = place(5);
    if (s) parts.push({ g: fern(r).geometry(0.05), x: s[0], y: 0, z: s[1] });
  }
  for (let i = 0; i < 9; i++) {
    const s = place(7);
    if (s) parts.push({ g: bigLeaf(r).geometry(0.04), x: s[0], y: 0, z: s[1], a: r() * 6 });
  }
  for (const [x, z] of [[80, 40], [160, 42], [90, 78], [100, 86], [26, 118], [222, 112], [166, 60], [150, 30]]) parts.push({ g: (x < 120 && z < 60 ? bigLeaf(r) : fern(r)).geometry(0.05), x, y: 0, z, a: r() * 6 });
  const under = new THREE.Mesh(mergeGeo(parts), windMaterial(0.05, 0));
  under.receiveShadow = true;

  const L = [];
  for (const [x, y, z, len] of [[192, 58, 26, 30], [198, 56, 30, 22], [206, 60, 34, 34], [230, 50, 40, 20], [236, 48, 44, 28], [186, 62, 22, 40]]) L.push(liana(r, x, y, z, len, true));
  for (let x = 86; x < 156; x += 5 + Math.floor(r() * 5)) {
    if (x > 102 && x < 138) continue;
    L.push(liana(r, x, 20, 35, 6 + Math.floor(r() * 12), false));
  }
  for (let x = 94; x < 148; x += 6 + Math.floor(r() * 6)) L.push(liana(r, x, 38, 27, 8 + Math.floor(r() * 14), r() < 0.5));
  for (const x of [32, 40, 84, 90]) L.push(liana(r, x, 22, SHRINE.z0 + 8 + r() * 30, 8 + Math.floor(r() * 8), false));
  for (const x of [8, 26, 44, 58]) L.push(liana(r, x, groundY(x, 30), 37, 12 + Math.floor(r() * 18), true));
  for (const z of [44, 70, 132, 150]) L.push(liana(r, CH.x0 + 1, 0, z, 18 + Math.floor(r() * 14), false));
  const lianas = new THREE.Mesh(mergeGeo(L, "aHang"), hangMaterial(0.012));
  lianas.receiveShadow = true;

  const bloomSpots = [];
  for (let i = 0; i < 80 && bloomSpots.length < 34; i++) {
    const x = 8 + r() * 226, z = 40 + r() * 118;
    if (!clearSpot(x, z, -3)) continue;
    bloomSpots.push([x, z, r() * 6, 0.7 + r() * 0.6, i % 5]);
  }
  for (const [x, z] of [[100, 54], [140, 54], [96, 40], [144, 40], [112, 62], [128, 62]]) bloomSpots.push([x, z, r() * 6, 0.8, bloomSpots.length % 5]);
  const fm = new VoxelModel(1);
  for (let y = 0; y < 4; y++) fm.set(0, y, 0, 0x9ad070);
  fm.set(1, 1, 0, 0x9ad070);
  fm.set(-1, 2, 0, 0x9ad070);
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.abs(x) + Math.abs(z) < 4 && (x || z)) fm.set(x, 4 + (Math.abs(x) + Math.abs(z) === 3 ? 1 : 0), z, 0xffffff);
  fm.set(0, 5, 0, 0xffe060);
  const bloom = new THREE.InstancedMesh(fm.geometry(0.04), new THREE.MeshLambertMaterial({ vertexColors: true }), bloomSpots.length);
  bloom.frustumCulled = false;
  const BC = [C.pink, C.yellow, C.red, C.white, C.purple].map((h) => new THREE.Color(h));
  const bud = new THREE.Color(0x5aa040), tmp = new THREE.Color(), o = new THREE.Object3D();
  function setBloom(k) {
    for (let i = 0; i < bloomSpots.length; i++) {
      const [x, z, a, s, ci] = bloomSpots[i], kk = Math.min(1, Math.max(0, k * 1.6 - (i / bloomSpots.length) * 0.6));
      o.position.set(x, 0, z);
      o.rotation.set(0, a, 0);
      o.scale.setScalar(s * (0.35 + 0.65 * kk) + Math.sin(kk * Math.PI) * 0.25);
      o.updateMatrix();
      bloom.setMatrixAt(i, o.matrix);
      bloom.setColorAt(i, tmp.copy(bud).lerp(BC[ci], kk));
    }
    bloom.instanceMatrix.needsUpdate = true;
    bloom.instanceColor.needsUpdate = true;
  }
  setBloom(0);

  return { trunk: trunkMesh, canopy: canopyMesh, under, lianas, bloom, setBloom, heads };
}
