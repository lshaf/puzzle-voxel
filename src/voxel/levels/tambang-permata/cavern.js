import * as THREE from "three";
import { rng, pick, patch } from "../../kit.js";
import { Vox } from "./vox.js";
import { cull, mesh, lit, crystal } from "./geo.js";
import { PAN } from "./layout.js";

const S = 6;
const ROCK = [0x2e1f38, 0x281a32, 0x34233e, 0x231629];
const BAND = [0x3c2640, 0x40283a];
const tmp = new THREE.Color();
const shade = (hex, k) => tmp.setHex(hex).multiplyScalar(k).getHex();
const LEDGES = [[-30, -62, 5, 36], [120, -62, 4, 42], [300, -62, 5, 36], [210, -62, 3, 48], [40, -62, 3, 54]];
const y0Glint = (cx, cz) => ((cx * 7 + cz * 13) % 23) === 0;

function farCull(geo) {
  const idx = geo.index.array, nor = geo.attributes.normal.array, pos = geo.attributes.position.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, nx = nor[a], ny = nor[a + 1], nz = nor[a + 2], x = pos[a], y = pos[a + 1];
    if (ny < -0.5 || nz < -0.5) continue;
    if (nx > 0.5 && x >= PAN.x1) continue;
    if (nx < -0.5 && x <= PAN.x0) continue;
    if (ny > 0.5 && y > 200) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  return geo;
}

export function buildCavern() {
  const r = rng(1820), v = new Vox(S), glints = [];
  const wallCol = (y, x, z) => {
    const k = Math.max(0.45, 1 - y * 0.018);
    const band = Math.floor(y + patch(x * 0.9, z * 0.9) * 2) % 6 === 0;
    return shade(band ? pick(BAND, r()) : pick(ROCK, r()), k);
  };
  const column = (cx, cz, h) => {
    for (let y = 0; y < h; y++) v.set(cx, y, cz, wallCol(y, cx, cz));
    if (r() < 0.12) glints.push([cx * S + 3 + (r() - 0.5) * 4, (2 + r() * (h - 3)) * S, cz * S + S + 0.6]);
  };
  for (let cx = -24; cx <= 84; cx++) {
    const x = cx * S, edge = Math.min(Math.abs(x + 40), Math.abs(x - 400));
    const depth = 3 + Math.round(patch(cx * 3.1, 2) * 2 + r());
    for (let k = 0; k < depth; k++) {
      const cz = -16 + k, h = 26 + Math.round(patch(cx * 1.7, 5) * 5 + r() * 2) - (k === depth - 1 ? Math.round(r() * 6) : 0);
      column(cx, cz, h + (edge < 60 ? 2 : 0));
    }
  }
  for (const side of [-1, 1]) {
    for (let cz = -13; cz <= 42; cz++) {
      const t = (cz + 13) / 55, h = Math.max(4, Math.round(26 - t * 20 + patch(cz * 2.3, side * 7) * 3 + r() * 2));
      const w = 2 + Math.round(r() * 1.5);
      for (let k = 0; k < w; k++) column(side < 0 ? -10 + k : 70 - k, cz, h - k * 2);
    }
  }
  for (let i = 0; i < 26; i++) {
    const cx = -20 + Math.floor(r() * 102), cz = -12 + Math.floor(r() * 3), top = 36, len = 24 + Math.floor(r() * 8);
    for (let y = top; y > top - len; y--) {
      const w = (y - (top - len)) / len > 0.55 ? 1 : 0;
      for (let a = -w; a <= w; a++) for (let b = -w; b <= w; b++) if (Math.abs(a) + Math.abs(b) <= w) v.set(cx + a, y, cz + b, shade(pick(ROCK, r()), 0.55 + (top - y) * 0.004));
    }
    if (r() < 0.5) glints.push([cx * S + 3, (top - len + 1) * S, cz * S + 3]);
  }
  for (let cx = -7; cx <= 67; cx++)
    for (let cz = -12; cz <= 41; cz++) {
      const back = cz < 0, sideZone = cx < 0 || cx > 59;
      if (!back && !sideZone) continue;
      if (v.has(cx, 0, cz) || v.has(cx, 1, cz)) continue;
      const base = back ? -1 : -5, h = base + Math.round(patch(cx * 2.3, cz * 1.9) * 1.4 + r() * 0.8);
      for (let y = base - 2; y <= h; y++) v.set(cx, y, cz, shade(pick(ROCK, r()), y === h ? 0.8 : 0.55));
      if (y0Glint(cx, cz)) glints.push([cx * S + 3, (h + 1) * S + 0.6, cz * S + 3]);
    }
  for (const [x, z, , y0] of LEDGES) {
    const cx = Math.round(x / S), cy = Math.round(y0 / S) - 1;
    for (let a = -1; a <= 1; a++) for (let cz = -12; cz <= -10; cz++) v.set(cx + a, cy, cz, shade(pick(ROCK, r()), 0.85));
    v.set(cx, cy - 1, -11, shade(ROCK[0], 0.6));
  }
  const rock = mesh(farCull(v.geometry(0.12)), lit, false);
  rock.receiveShadow = false;
  const glow = new Vox(2);
  const PAL = [[0xff5ad8, 0xffb8ec], [0x4af0ff, 0xb0faff], [0xa86aff, 0xd8b8ff], [0x6affb0, 0xc8ffe0]];
  for (const [x, z, n, y0] of LEDGES) {
    const [c, tip] = pick(PAL, r());
    const bx = Math.round(x / 2), by = Math.round(y0 / 2), bz = Math.round(z / 2);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI - Math.PI / 2 + (r() - 0.5) * 0.4, h = 4 + Math.floor(r() * 5) - (k % 2) * 2;
      crystal(glow, bx + Math.round(Math.sin(a) * 2), by, bz, h, [Math.sin(a) * 0.3, 0.12], c, tip);
    }
  }
  const glowM = mesh(cull(glow.geometry(0.1), true), new THREE.MeshBasicMaterial({ vertexColors: true }), false);
  glowM.receiveShadow = false;
  const N = glints.length;
  const dots = new THREE.InstancedMesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  dots.castShadow = false;
  dots.frustumCulled = false;
  const col = new THREE.Color(), ph = new Float32Array(N), sp = new Float32Array(N);
  const GL = [0xff8ae8, 0x8af0ff, 0xc8a0ff, 0xb8ffc8, 0xffe08a];
  for (let i = 0; i < N; i++) {
    ph[i] = r() * 6.28;
    sp[i] = 0.6 + r() * 2.2;
    dots.setColorAt(i, col.setHex(pick(GL, r())).multiplyScalar(1.6));
  }
  const o = new THREE.Object3D();
  function update(t, lift) {
    for (let i = 0; i < N; i++) {
      const [x, y, z] = glints[i], k = Math.max(0, Math.sin(t * sp[i] + ph[i]));
      o.position.set(x, y, z);
      o.rotation.set(t * 0.5 + ph[i], ph[i], 0.7);
      o.scale.setScalar(0.15 + k * k * k * (1 + lift * 0.6));
      o.updateMatrix();
      dots.setMatrixAt(i, o.matrix);
    }
    dots.instanceMatrix.needsUpdate = true;
    glowM.material.color.setScalar(0.55 + Math.sin(t * 0.7) * 0.08 + lift * 0.6);
  }
  return { rock, glow: glowM, dots, update };
}
