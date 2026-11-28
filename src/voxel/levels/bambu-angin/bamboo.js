import * as THREE from "three";
import { pick, windMaterial } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { topOf, facing } from "./terrain.js";
import { mergeGeo } from "./geo.js";

function blade(m, x, y, z, a, len, r) {
  let px = x, py = y, pz = z;
  const col = r() < 0.2 ? pick(C.leafHi, r()) : r() < 0.3 ? pick(C.leafDeep, r()) : pick(C.leaf, r());
  for (let i = 0; i < len; i++) {
    px += Math.cos(a);
    pz += Math.sin(a);
    py -= i < 1 ? -0.3 : 0.55;
    m.set(Math.round(px), Math.round(py), Math.round(pz), i === len - 1 && r() < 0.5 ? pick(C.leafHi, r()) : col);
  }
}

function spray(m, x, y, z, r, n = 4, reach = 4) {
  const a0 = r() * Math.PI * 2;
  let px = x, py = y, pz = z;
  for (let i = 0; i < reach; i++) {
    px += Math.cos(a0);
    pz += Math.sin(a0) * 0.8;
    py += 0.4;
    m.set(Math.round(px), Math.round(py), Math.round(pz), C.bambooNode);
  }
  for (let k = 0; k < n; k++) blade(m, px, py, pz, a0 + (r() - 0.5) * 2.4, 3 + Math.floor(r() * 3), r);
}

function stalk(big, fine, x, z, h, r, { old = false, giant = false, leafy = 1 } = {}) {
  const g = topOf(x, z), cx = Math.round(x / 2), cz = Math.round(z / 2), y0 = Math.round(g / 2), n = Math.round(h / 2);
  const ring = 4 + Math.floor(r() * 2), body = old ? C.bambooOld : C.bamboo, node = old ? C.bambooNodeOld : C.bambooNode;
  const w = giant ? 2 : 1;
  for (let j = 0; j < n; j++) {
    const c = j % ring === ring - 1 ? node : body[(j + (j % 3)) % body.length];
    for (let a = 0; a < w; a++) for (let b = 0; b < w; b++) big.set(cx + a, y0 + j, cz + b, c);
  }
  const tx = cx * 2 + w - 1, tz = cz * 2 + w - 1, ty = (y0 + n) * 2;
  for (let k = 0; k < 3; k++) fine.set(tx, ty + k, tz, k === 2 ? C.leafHi[0] : body[0]);
  for (let j = Math.floor(n * 0.4); j < n; j += ring) {
    if (r() > 0.85 * leafy) continue;
    spray(fine, tx, (y0 + j) * 2 + 1, tz, r, 3 + Math.floor(r() * 3 * leafy), 3 + Math.floor(r() * 3));
  }
  spray(fine, tx, ty, tz, r, 5, 2);
  spray(fine, tx, ty - 2, tz, r, 4, 3);
}

function bush(fine, x, z, r, s = 1) {
  const g = topOf(x, z);
  for (let i = 0; i < 26 * s; i++) {
    const a = r() * Math.PI * 2, d = r() * 4 * s;
    blade(fine, x + Math.cos(a) * d, g + 3 + r() * 6 * s, z + Math.sin(a) * d, a, 3 + Math.floor(r() * 3), r);
  }
}

export function buildBamboo(r) {
  const bigB = new Vox(2), fineB = new Vox(1), big = new Vox(2), fine = new Vox(1), fence = new Vox(1);
  const cols = [];

  for (let x = 2; x < 238; x += 6 + r() * 6) {
    if (x > 98 && x < 142) continue;
    const z = 4 + r() * 22;
    stalk(bigB, fineB, x, z, 70 + r() * 50, r, { giant: r() < 0.35, old: r() < 0.15, leafy: 0.8 });
  }
  for (const [x, z] of [[100, 8], [140, 10], [96, 24], [146, 22]]) stalk(bigB, fineB, x, z, 90 + r() * 30, r, { giant: true, leafy: 0.8 });
  for (let i = 0; i < 12; i++) {
    const left = i % 2 === 0, z = 34 + (i >> 1) * 19 + r() * 8;
    const x = left ? 3 + r() * 8 : 228 + r() * 8;
    if (!left && z > 60 && z < 104) continue;
    const front = z > 112;
    stalk(big, fine, x, z, front ? 26 + r() * 18 : 50 + r() * 40, r, { old: r() < 0.2, leafy: front ? 1.3 : 1 });
    cols.push({ x, z, r: 3 });
  }
  const thicket = [[192, 64], [200, 66], [208, 63], [216, 66], [224, 64], [232, 68], [188, 72], [196, 80], [212, 78], [220, 74], [230, 80], [234, 88], [214, 86]];
  for (const [x, z] of thicket) {
    if (Math.hypot(x - 202, z - 84) < 6) continue;
    stalk(big, fine, x + (r() - 0.5) * 2, z + (r() - 0.5) * 2, 22 + r() * 18, r, { leafy: 1.6 });
  }
  for (const [x, z, s] of [[190, 86, 1.2], [226, 92, 1], [190, 96, 0.8], [236, 76, 1], [184, 66, 1]]) bush(fine, x, z, r, s);
  for (const [x, z, h] of [[18, 106, 46], [24, 100, 38], [12, 96, 52], [228, 116, 34], [234, 124, 28], [16, 66, 44]]) stalk(big, fine, x, z, h, r, { leafy: 1.2 });
  for (const [x, z, s] of [[30, 154, 0.9], [210, 154, 1], [160, 154, 0.7], [8, 140, 1.1], [232, 140, 1.1], [64, 104, 0.8], [176, 104, 0.8]]) bush(fine, x, z, r, s);

  for (const [x0, x1] of [[14, 90], [150, 226]]) {
    for (let x = x0; x <= x1; x += 4) {
      const h = 13 + ((x / 4) % 2) * 2, g = topOf(x, 37);
      for (let y = 0; y < h; y++) {
        const c = y % 5 === 4 ? C.bambooNodeOld : pick(C.bambooOld, r());
        fence.set(x, g + y, 37, c);
        fence.set(x + 1, g + y, 37, c);
      }
    }
    for (const yy of [5, 10]) for (let x = x0; x <= x1 + 1; x++) {
      fence.set(x, 8 + yy, 38, pick(C.bambooOld, r()));
      if (x % 6 === 0) fence.set(x, 8 + yy, 39, C.rope);
    }
  }

  const mat = windMaterial(0.016, 10);
  const mesh = new THREE.Mesh(mergeGeo([{ g: facing(big.geometry(0.05)) }, { g: facing(fine.geometry(0.08)) }]), mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const back = new THREE.Mesh(mergeGeo([{ g: facing(bigB.geometry(0.05)) }, { g: facing(fineB.geometry(0.08)) }]), mat);
  back.castShadow = false;
  back.receiveShadow = true;
  const fm = new THREE.Mesh(facing(fence.geometry(0.06)), new THREE.MeshLambertMaterial({ vertexColors: true }));
  fm.castShadow = true;
  fm.receiveShadow = true;
  return { mesh, back, fence: fm, cols };
}
