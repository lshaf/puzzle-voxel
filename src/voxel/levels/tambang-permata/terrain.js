import * as THREE from "three";
import { pick, patch, shadeOf, glowMat } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { V, W, D, P, TRACK, ISLE, CHASM, inChasm, inShaft, NICHE } from "./layout.js";
import { cull, mesh, lit, crystal } from "./geo.js";

const CH_BOT = -22, SH_BOT = -26;

function nearRail() {
  const set = new Set();
  for (const seg of Object.values(TRACK))
    for (const [x, z] of seg)
      for (let dx = -4; dx <= 4; dx += 2)
        for (let dz = -4; dz <= 4; dz += 2) {
          const cx = Math.floor((x + dx) / V), cz = Math.floor((z + dz) / V);
          if (Math.hypot(cx * V + 1 - x, cz * V + 1 - z) < 5) set.add(cx * D + cz);
        }
  return set;
}

const tmp = new THREE.Color();
const dim = (hex, k) => tmp.setHex(hex).multiplyScalar(k).getHex();

const WALKS = [[P.CAT_REST, [150, 176]], [[150, 176], [192, 120]], [[192, 120], [192, 50]], [[192, 120], [280, 160]], [[192, 120], [240, 104]], [[150, 176], [150, 112]], [[150, 112], [146, 100]]];
function walk(x, z) {
  for (const [[ax, az], [bx, bz]] of WALKS) {
    const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
    const w = 5 + patch(x * 2.1, z * 1.7) * 2;
    if (Math.hypot(x - ax - dx * k, z - az - dz * k) < w) return true;
  }
  return false;
}

export function buildTerrain(r) {
  const floor = new Vox(V), cliff = new Vox(V);
  const top = new Int16Array(W * D), bot = new Int16Array(W * D), kind = new Uint8Array(W * D);
  const rails = nearRail();
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const x = cx * V + 1, z = cz * V + 1, i = cx * D + cz;
      const isle = x < ISLE[2] && z > ISLE[1] && z < ISLE[3];
      const depth = isle ? 4 : x > 168 && x < 216 ? 6 : 5 + Math.round(patch(x * 1.7, 3) * 1.4);
      const inNiche = x > NICHE[0] && x < NICHE[2] && cz >= 1 && cz <= 5;
      let t = -1, k = 0;
      if (inChasm(x, z)) { t = CH_BOT; k = 1; }
      else if (inShaft(x, z)) { t = SH_BOT; k = 2; }
      else if (cz < depth && !inNiche) {
        t = 15 + Math.round(patch(x * 2.2, 7) * 3 + r() * 1.2) + (x > 172 && x < 212 ? 3 : 0);
        k = 3;
      } else if (cx < 2 || cx > W - 3) {
        t = (cz > 93 ? 2 : cz > 60 ? 5 : 8) + Math.round(patch(z * 1.9, x) * 2 + r());
        k = 4;
      } else if (inNiche) k = 5;
      top[i] = t;
      kind[i] = k;
      const edge = Math.min(D - 1 - cz, cx, W - 1 - cx);
      bot[i] = k === 1 || k === 2 ? t - 1 : -Math.round(9 + Math.min(edge, 4) + (patch(cx * 3.1, cz * 2.7) + 1) * 3 + r() * 2);
      if (k === 0 || k === 5) {
        let deep = false;
        for (let a = -2; a <= 2 && !deep; a++) for (let b = -2; b <= 2; b++) {
          const xx = (cx + a) * V + 1, zz = (cz + b) * V + 1;
          if (inChasm(xx, zz) || inShaft(xx, zz)) { deep = true; break; }
        }
        if (deep) bot[i] = Math.min(bot[i], SH_BOT - 1);
      }
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -999 : top[cx * D + cz]);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const strata = (y, x, z) => {
    const b = Math.floor(y + patch(x * 0.7, z * 0.7) * 2.5);
    const m = ((b % 7) + 7) % 7;
    return m === 0 ? pick(C.ochre, r()) : m === 3 ? pick(C.rockDark, r()) : m === 5 && r() < 0.6 ? pick(C.rust, r()) : pick(C.rock, r());
  };
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const i = cx * D + cz, yt = top[i], k = kind[i], yb = bot[i], x = cx * V + 1, z = cz * V + 1;
      const isle = x < ISLE[2] && z > ISLE[1] && z < ISLE[3];
      for (let y = yb; y <= yt; y++) {
        let exposed = y === yt;
        if (!exposed) for (const [dx, dz] of N) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        const dd = yt - y;
        let c;
        if (k === 3 || k === 4) {
          c = dd === 0 ? (r() < 0.25 ? pick(C.moss, r()) : pick(C.rockTop, r())) : strata(y, x, z);
          cliff.set(cx, y, cz, c);
          continue;
        }
        if (dd === 0 && k === 0) {
          if (isle) c = r() < 0.12 ? pick([0xc8a8e8, 0xa8e0e8, 0xe8b8d8], r()) : shadeOf([0xa08aa8, 0xae96b2, 0x9a86a2, 0xb8a2bc], patch(x * 2, z * 2) + (r() - 0.5) * 0.5);
          else if (rails.has(i)) c = r() < 0.5 ? pick(C.gravel, r()) : pick(C.rut, r());
          else {
            const v = patch(x * 1.3, z * 1.3) + (r() - 0.5) * 0.5, big = patch(x * 0.35 + 50, z * 0.4 - 20);
            const worn = walk(x, z);
            c = r() < 0.05 ? pick(C.gravel, r()) : worn ? shadeOf(C.path, v) : big > 0.55 ? shadeOf(C.redEarth, v) : big < -0.5 ? shadeOf(C.plumEarth, v) : shadeOf(C.floor, v);
          }
        } else if (dd === 0 && k === 5) c = ((cx + cz) % 2 ? 0x8a7a92 : 0x9e8ea6);
        else if (k === 1 && dd === 0) c = pick([0x2a1a3a, 0x24163a, 0x30204a], r());
        else if (k === 2 && dd === 0) c = pick([0x1a1424, 0x221a2e], r());
        else if (dd === 1) c = isle ? pick([0x8a7494, 0x7e6a8a], r()) : pick(C.dirt, r());
        else c = strata(y, x, z);
        if (k === 2 && dd > 0) c = y > -4 ? pick(C.stone, r()) : pick(C.rockDark, r());
        if (y < -1) c = dim(c, Math.max(0.22, 1 + (y + 1) * 0.05));
        floor.set(cx, y, cz, c);
      }
    }
  for (let cx = 113; cx <= 130; cx++)
    for (let cz = 36; cz <= 49; cz++) {
      const wall = cx <= 114 || cx >= 129 || cz <= 37, front = cz >= 48;
      if (!wall && !front) continue;
      const pillar = (cx <= 114 || cx >= 129) && front;
      let h = front && !pillar ? 0 : 8 + Math.round(patch(cx * 3.3, cz * 2.1) * 1.6 + r() * 0.8) + (cz <= 37 ? 1 : 0);
      for (let y = 0; y <= h; y++) {
        if (cx <= 114 && cz >= 41 && cz <= 44 && y <= 2) continue;
        if (cx >= 129 && cz >= 42 && cz <= 43 && y <= 1) continue;
        const cap = y === h;
        cliff.set(cx, y, cz, cap ? (r() < 0.35 ? pick(C.moss, r()) : pick(C.rockTop, r())) : front && !pillar ? pick(C.rockDark, r()) : strata(y + 3, cx * V, cz * V));
      }
    }
  for (let cx = 109; cx <= 113; cx++) for (let cz = 40; cz <= 45; cz++) for (let y = 8; y <= 9; y++) if (!(cx === 109 && (cz === 40 || cz === 45)) && !(y === 8 && cx < 110)) cliff.set(cx, y, cz, y === 9 ? pick(C.rockTop, r()) : pick(C.rockDark, r()));
  const rockPile = (x0, z0, rx, rz, h) => {
    for (let i = -rx; i <= rx; i++)
      for (let k = -rz; k <= rz; k++) {
        const e = (i / rx) ** 2 + (k / rz) ** 2;
        if (e > 1) continue;
        const hh = Math.round(h * Math.sqrt(1 - e) + r() * 0.8);
        for (let y = 0; y < hh; y++) cliff.set(x0 + i, y, z0 + k, y === hh - 1 ? pick(C.rockTop, r()) : strata(y + 2, x0 + i, z0 + k));
      }
  };
  rockPile(4, 114, 3, 4, 4);
  rockPile(175, 114, 3, 4, 4);
  rockPile(171, 58, 3, 4, 5);
  rockPile(150, 18, 2, 3, 3);
  rockPile(62, 108, 2, 2, 3);
  rockPile(150, 102, 3, 2, 3);
  rockPile(96, 56, 2, 2, 2);
  const glow = new Vox(1);
  const crystals = [];
  const add = (x, z, y, n, size, pal, lean = 0.25) => crystals.push({ x, z, y, n, size, pal, lean });
  const PAL = [[0xff5ad8, 0xffa8ec], [0x4af0ff, 0xb0faff], [0x9aff5a, 0xd8ffb0], [0xffc23a, 0xffe8a0], [0xa86aff, 0xd8b8ff]];
  for (let x = 6; x < 354; x += 8 + Math.floor(r() * 10)) {
    if (x > 168 && x < 216) continue;
    const cz = 5 + Math.round(patch(x * 1.7, 3) * 1.4);
    add(x, cz * V + 1 + (x < 81 ? -2 : 0), 0, 2 + Math.floor(r() * 4), 4 + Math.floor(r() * 7), pick(PAL, r()));
  }
  for (const [x, z, n, s] of [[15, 14, 5, 12], [63, 15, 4, 9], [10, 60, 4, 10], [68, 80, 3, 7], [40, 13, 3, 8], [16, 84, 3, 6], [72, 30, 3, 6]]) add(x, z, 0, n, s, pick(PAL, r()), 0.3);
  for (let i = 0; i < 26; i++) {
    const a = r();
    const [x, z] = a < 0.5 ? [4 + r() * 102, 93 + r() * 22] : [85 + r() * 22, 14 + r() * 76];
    add(x, z, CH_BOT * V + V, 1 + Math.floor(r() * 3), 3 + Math.floor(r() * 6), pick(PAL, r()), 0.15);
  }
  for (let i = 0; i < 8; i++) add(83 + r() * 2, 14 + r() * 72, -6 - r() * 18, 1, 3 + Math.floor(r() * 3), pick(PAL, r()), 0.6);
  for (const [x, z] of [[2, 45], [2, 135], [3, 177], [355, 45], [355, 105], [354, 150], [354, 192], [263, 70], [222, 104], [140, 14], [154, 16], [232, 14], [320, 14], [346, 72], [118, 120], [170, 230], [252, 150], [330, 182], [112, 164], [262, 58], [352, 122], [20, 204], [156, 60], [240, 126]]) add(x, z, 0, 2 + Math.floor(r() * 3), 3 + Math.floor(r() * 5), pick(PAL, r()));
  for (const cr of crystals) {
    for (let k = 0; k < cr.n; k++) {
      const ox = Math.round((r() - 0.5) * 5), oz = Math.round((r() - 0.5) * 3), h = Math.max(2, Math.round(cr.size * (k === 0 ? 1 : 0.4 + r() * 0.5)));
      const lean = [(r() - 0.5) * cr.lean * 2, (r() - 0.2) * cr.lean];
      crystal(glow, Math.round(cr.x) + ox, Math.round(cr.y), Math.round(cr.z) + oz, h, lean, cr.pal[0], cr.pal[1]);
    }
  }
  const shaftGlow = new Vox(1);
  for (let i = 0; i < 10; i++) {
    const a = r() * 6.28, d = r() * 7;
    crystal(shaftGlow, Math.round(P.SHAFT[0] + Math.cos(a) * d), SH_BOT * V + V, Math.round(P.SHAFT[1] + Math.sin(a) * d * 0.6 - 2), 2 + Math.floor(r() * 4), [0, 0], pick([0x3a8aff, 0x6ad0ff, 0x8a6aff], r()), 0xc8e8ff);
  }
  const floorM = mesh(cull(floor.geometry(0.07), true), lit, false);
  const cliffM = mesh(cull(cliff.geometry(0.08), true), lit, true);
  const glowM = mesh(cull(glow.geometry(0.12), true), glowMat, false);
  glowM.receiveShadow = false;
  const shaftMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  shaftMat.color.setScalar(0.15);
  const shaftM = mesh(cull(shaftGlow.geometry(0.1), true), shaftMat, false);
  shaftM.receiveShadow = false;
  const hp = [], hi = [];
  for (const [x0, z0, x1, z1] of CHASM) {
    const b = hp.length / 3;
    hp.push(x0, -5, z0, x1, -5, z0, x0, -5, z1, x1, -5, z1);
    hi.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const hg = new THREE.BufferGeometry();
  hg.setAttribute("position", new THREE.Float32BufferAttribute(hp, 3));
  hg.setIndex(hi);
  const haze = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: 0x7a3aa8, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false }));
  haze.renderOrder = 3;
  return { haze, floor: floorM, cliff: cliffM, glow: glowM, shaft: shaftM, shaftMat, top: T };
}
