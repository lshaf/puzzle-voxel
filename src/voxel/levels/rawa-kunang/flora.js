import * as THREE from "three";
import { VoxelModel, pick, wind } from "../../kit.js";
import { C } from "./palette.js";
import { P, PADS } from "./layout.js";

export const gustK = { value: 0 };

export function swayMaterial(k, base, basic = false, droop = 0) {
  const m = basic ? new THREE.MeshBasicMaterial({ vertexColors: true }) : new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.uniforms.uGust = gustK;
    sh.vertexShader = "uniform float uTime;\nuniform float uGust;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float h = ${droop ? `max(0.0, ${droop.toFixed(1)} - position.y)` : `max(0.0, position.y - ${base.toFixed(1)})`};
      float g = 1.0 + uGust * 2.5;
      transformed.x += sin(uTime * 1.7 + position.x * 0.09 + position.z * 0.05) * h * ${k.toFixed(4)} * g + uGust * h * ${(k * 1.5).toFixed(4)};
      transformed.z += cos(uTime * 1.3 + position.z * 0.08) * h * ${(k * 0.6).toFixed(4)} * g;`,
    );
  };
  m.customProgramCacheKey = () => `rk-sway${k}${base}${basic}${droop}`;
  return m;
}

export function bobMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      transformed.y += sin(uTime * 1.2 + position.x * 0.13 + position.z * 0.11) * 0.22;`,
    );
  };
  m.customProgramCacheKey = () => "rk-bob";
  return m;
}

function stalk(m, x, z, h, r, head, y0 = 0) {
  const lean = r() - 0.5;
  for (let y = 0; y < h; y++) {
    const ox = Math.round(lean * (y / h) * (y / h) * 3);
    m.set(x + ox, y0 + y, z, y > h - 3 ? pick(C.reedDry, r()) : pick(C.reed, r()));
  }
  if (head) {
    const ox = Math.round(lean * 0.7 * 3);
    for (let y = h - 6; y < h - 2; y++) head.set(x + ox, y0 + y, z, pick(C.cattail, r()));
  }
}

export function reedBed(r, cx, cz, rad, n, heads) {
  const m = new VoxelModel(1), hm = new VoxelModel(1);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad, x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d * 0.8);
    if (m.has(x, 0, z)) continue;
    stalk(m, x, z, Math.round(9 + r() * 9 * (1 - d / rad * 0.5)), r, r() < heads ? hm : null);
  }
  return { m, hm };
}

export function buildAmbientReeds(r, kindAt) {
  const m = new VoxelModel(1), hm = new VoxelModel(1);
  const spots = [[6, 118, 8, 26], [52, 104, 6, 12], [104, 104, 5, 9], [162, 100, 7, 14], [206, 92, 6, 12], [36, 8, 7, 14], [6, 76, 5, 10], [174, 156, 6, 10], [236, 86, 4, 8], [182, 14, 6, 12], [110, 52, 5, 9], [160, 18, 5, 10], [232, 156, 5, 9]];
  for (const [cx, cz, rad, n] of spots)
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * rad, x = Math.round(cx + Math.cos(a) * d), z = Math.round(cz + Math.sin(a) * d * 0.8);
      const k = kindAt(x, z);
      if (k < 0 || m.has(x, 0, z)) continue;
      const y0 = k === 0 ? -4 : k === 2 ? -2 : 0;
      stalk(m, x, z, Math.round(7 + r() * 9) - y0, r, r() < 0.4 ? hm : null, y0);
    }
  return { m, hm };
}

export function buildTufts(r, kindAt, blocked) {
  const m = new VoxelModel(1);
  for (let i = 0; i < 620; i++) {
    const x = 3 + Math.floor(r() * 234), z = 3 + Math.floor(r() * 154), k = kindAt(x, z);
    if (k !== 1 && k !== 3 && k !== 2) continue;
    if (blocked(x, z)) continue;
    const y0 = k === 2 ? -2 : 0, h = 1 + Math.floor(r() * (k === 2 ? 2 : 3));
    const col = k === 2 ? C.mossDark : r() < 0.2 ? C.reedDry : C.moss;
    for (let y = 0; y < h; y++) m.set(x, y0 + y, z, pick(col, r()));
    if (r() < 0.3) m.set(x + 1, y0, z, pick(col, r()));
  }
  return m;
}

export function buildPads(r) {
  const m = new VoxelModel(1), fl = new VoxelModel(1);
  for (const [cx, cz, rad] of PADS) {
    const notch = r() * Math.PI * 2;
    for (let a = -rad; a <= rad; a++)
      for (let b = -rad; b <= rad; b++) {
        const d = Math.hypot(a, b);
        if (d > rad + 0.2) continue;
        const ang = Math.atan2(b, a), dn = Math.abs(((ang - notch + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        if (dn < 0.35 && d > 1) continue;
        m.set(cx + a, -3, cz + b, d > rad - 0.8 ? C.padDark : (a + b) % 5 === 0 ? C.pad[3] : pick(C.pad, r()));
      }
    if (rad >= 5 && r() < 0.55) {
      const fx = cx + Math.round((r() - 0.5) * rad), fz = cz + Math.round((r() - 0.5) * rad), col = pick([C.lotus[1], C.white[0], C.flower[2]], r());
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) m.set(fx + a, -2, fz + b, col);
      m.set(fx, -1, fz, C.lotusIn[0]);
      fl.set(fx, 0, fz, C.lotusIn[1]);
    }
  }
  return { m, fl };
}

export function buildCattails(r) {
  const [cx, cz] = P.CATTAIL, stalks = new VoxelModel(1), heads = new VoxelModel(1), fluff = new VoxelModel(1);
  const spots = [[0, 0, 16], [3, 1, 14], [-3, 2, 13], [1, -3, 15], [-2, -2, 12], [4, -2, 12], [-4, -1, 11], [2, 3, 12]];
  for (const [a, b, h] of spots) {
    for (let y = 0; y < h; y++) stalks.set(cx + a, y, cz + b, pick(C.reed, r()));
    stalks.set(cx + a, h, cz + b, pick(C.reedDry, r()));
    for (let y = h - 6; y < h - 1; y++) {
      heads.set(cx + a, y, cz + b, pick(C.cattail, r()));
      if (y > h - 6 && y < h - 2) heads.set(cx + a + 1, y, cz + b, pick(C.cattail, r()));
    }
    for (let y = h - 8; y < h + 1; y++)
      for (let i = -1; i <= 2; i++)
        for (let k = -1; k <= 1; k++) {
          if (Math.hypot(i - 0.5, k, (y - (h - 3.5)) / 2.6) > 1.7 || r() < 0.2) continue;
          fluff.set(cx + a + i, y, cz + b + k, pick(C.fluff, r()));
        }
    for (let i = 0; i < 2; i++) stalks.set(cx + a + (i ? 1 : -1), Math.floor(h * 0.4) + i, cz + b, pick(C.reed, r()));
  }
  return { stalks, heads, fluff, center: [cx, 11, cz] };
}
