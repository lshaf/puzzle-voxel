import * as THREE from "three";
import { VoxelModel, rng, pick, patch, shadeOf } from "../../kit.js";

export const SEA = -2;
export const GRID = { x0: -8, x1: 128, z0: -8, z1: 88 };
export const ISLE = { x: 120, z: 80, rx: 92, rz: 58 };
export const POINT = { x: 190, z: 24, r: 25 };
export const STACK = { x: 54, z: 14, r: 9 };
export const POOLS = [{ x: 172, z: 110, r: 12, clam: true }, { x: 100, z: 126, r: 5 }, { x: 52, z: 92, r: 5 }];
const LAGOON = { x: 40, z: 150, r: 48 };

const C = {
  sand: [0xe6c08a, 0xeccb96, 0xf2d4a2, 0xf6dcae],
  sandLit: 0xfbe6c0, damp: [0xd6ac78, 0xdcb482], wet: [0xbf9566, 0xc89e6c, 0xb48a5e],
  dune: [0xf4d8a6, 0xf8e0b4],
  floor: [0xe2c896, 0xd8bd8a, 0xead2a2], mid: [0xbfae86, 0xb4a47e], deep: [0x8e8a7e, 0x84806f],
  rock: [0x8c7270, 0x9a807a, 0x7a625f, 0xa88e86], rockDark: 0x664e52, barnacle: 0xf2e6d6, algae: [0x5a8a5e, 0x4a7a5a],
  strata: [[0xd8b07a, 0xcfa470], [0xc29262, 0xb88a5c], [0xa87262, 0x9a6658], [0x7e5660, 0x74505a], [0x5e4258, 0x543a52]],
  under: [0x5a3e58, 0x4e3650, 0x664662, 0x70506a], kelp: [0x3a7a64, 0x2e6a58],
};

const FACES = [
  { n: [-1, 0, 0], c: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]] },
  { n: [1, 0, 0], c: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]] },
  { n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },
  { n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },
];

function strata(y, v) {
  const band = y > -8 ? 0 : y > -14 ? 1 : y > -19 ? 2 : y > -23 ? 3 : 4;
  return C.strata[band][v > 0.2 ? 1 : 0];
}

export function classify() {
  const { x0, x1, z0, z1 } = GRID, NX = x1 - x0, NZ = z1 - z0;
  const top = new Int16Array(NX * NZ), kind = new Uint8Array(NX * NZ), dist = new Float32Array(NX * NZ);
  const at = (cx, cz) => (cz - z0) * NX + (cx - x0);
  for (let cz = z0; cz < z1; cz++)
    for (let cx = x0; cx < x1; cx++) {
      const x = cx * 2 + 1, z = cz * 2 + 1, i = at(cx, cz);
      const n = patch(x * 1.4, z * 1.4) * 0.05 + patch(x * 3.1 + 40, z * 2.7) * 0.025;
      const e = Math.hypot((x - ISLE.x) / ISLE.rx, (z - ISLE.z) / ISLE.rz) + n;
      const rp = Math.hypot(x - POINT.x, z - POINT.z) / POINT.r + n * 1.4;
      const sd = Math.hypot(x - STACK.x, z - STACK.z);
      let k = 0, t = 0;
      if (rp < 0.97) {
        const h = Math.max(0, Math.min(4, Math.round((1 - rp) * 5.5 + patch(x * 2.3, z * 2.1) * 1.4)));
        t = Math.hypot(x - POINT.x, z - POINT.z) < 12.5 ? 6 : h * 2;
        k = t === 0 && e < 0.94 ? 1 : 3;
      } else if (sd < STACK.r + 2) {
        k = 3;
        t = sd < STACK.r ? 2 : 0;
      } else if (e < 0.94) {
        k = 1;
        if (z < 54 && e < 0.84 && patch(x * 0.8, z * 0.8 + 30) > 0.3 && Math.abs(x - 100) > 16) {
          k = 5;
          t = patch(x * 1.6 + 9, z * 1.3) > 0.55 ? 4 : 2;
        }
      } else if (e < 1.0) {
        k = 2;
        t = -4;
      }
      for (const p of POOLS) {
        const d = Math.hypot(x - p.x, z - p.z) / p.r;
        if (d < 1 && k === 1) {
          k = 4;
          t = d < 0.55 ? -6 : -4;
        }
      }
      kind[i] = k;
      top[i] = t;
      dist[i] = k === 1 || k === 3 || k === 5 ? 0 : 1e4;
    }
  const W = [[-1, -1, 1.414], [0, -1, 1], [1, -1, 1.414], [-1, 0, 1]];
  for (let pass = 0; pass < 2; pass++)
    for (let a = 0; a < NX * NZ; a++) {
      const i = pass ? NX * NZ - 1 - a : a, cx = i % NX, cz = (i - cx) / NX;
      for (const [dx, dz, w] of W) {
        const nx = pass ? cx - dx : cx + dx, nz = pass ? cz - dz : cz + dz;
        if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ) continue;
        const v = dist[nz * NX + nx] + w;
        if (v < dist[i]) dist[i] = v;
      }
    }
  for (let cz = z0; cz < z1; cz++)
    for (let cx = x0; cx < x1; cx++) {
      const i = at(cx, cz);
      if (kind[i] !== 0) continue;
      const x = cx * 2 + 1, z = cz * 2 + 1, lag = Math.hypot(x - LAGOON.x, z - LAGOON.z) / LAGOON.r;
      let cells = Math.max(1, Math.min(6, Math.floor(dist[i] * 0.34 + (patch(x * 1.2, z * 1.2) + 1) * 0.6)));
      if (lag < 1) cells = Math.min(cells, 1 + Math.floor(lag * 2.2));
      top[i] = -2 - cells * 2;
    }
  return { top, kind, dist, at, NX, NZ };
}

export function buildTerrain(field) {
  const { top, kind, dist, at, NX, NZ } = field, { x0, x1, z0, z1 } = GRID, r = rng(321);
  const t = new VoxelModel(2), sea = new VoxelModel(2), bed = new VoxelModel(1), weed = new VoxelModel(1), BASE = -13;
  const T = (cx, cz) => (cx < x0 || cz < z0 || cx >= x1 || cz >= z1 ? -999 : top[at(cx, cz)] / 2 - 1);
  for (let cz = z0; cz < z1; cz++)
    for (let cx = x0; cx < x1; cx++) {
      const i = at(cx, cz), k = kind[i], ty = top[i] / 2 - 1, x = cx * 2 + 1, z = cz * 2 + 1, n = patch(x * 1.7, z * 1.7);
      const edge = cx === x0 || cz === z0 || cx === x1 - 1 || cz === z1 - 1, out = k === 0 || k === 2 ? sea : t;
      const low = edge ? BASE : Math.min(ty - 2, T(cx - 1, cz), T(cx + 1, cz), T(cx, cz - 1), T(cx, cz + 1)) + 1;
      for (let y = ty; y >= Math.min(low, ty - 1); y--) {
        let c;
        const d = ty - y, wy = y * 2;
        if (k === 1) c = d === 0 ? (r() < 0.05 ? C.sandLit : dist[i] === 0 && edgeDamp(field, cx, cz) ? pick(C.damp, r()) : shadeOf(C.sand, n)) : d < 2 ? shadeOf(C.damp, n) : strata(wy, patch(x, z + wy * 9));
        else if (k === 5) c = d === 0 ? pick(C.dune, r()) : d < 3 ? shadeOf(C.sand, n) : strata(wy, patch(x, z + wy * 9));
        else if (k === 3) c = d === 0 ? (r() < 0.12 && ty < 3 ? C.barnacle : shadeOf(C.rock, patch(x * 2.2, z * 2.4))) : wy < -2 && wy > -6 && r() < 0.5 ? pick(C.algae, r()) : wy > -8 ? pick(C.rock, r()) : strata(wy, patch(x, z + wy * 9));
        else if (k === 2) c = d === 0 ? shadeOf(C.wet, n) : strata(wy, patch(x, z + wy * 9));
        else if (k === 4) c = d === 0 ? (r() < 0.15 ? pick(C.rock, r()) : shadeOf(C.floor, n)) : strata(wy, patch(x, z + wy * 9));
        else {
          const depth = -top[i];
          c = d === 0 ? shadeOf(depth <= 6 ? C.floor : depth <= 10 ? C.mid : C.deep, n) : strata(wy, patch(x, z + wy * 9));
        }
        out.set(cx, y, cz, c);
      }
    }
  scatterSeabed(field, bed, weed);
  const under = new VoxelModel(4), ur = rng(77);
  const ux0 = x0 / 2, ux1 = x1 / 2, uz0 = z0 / 2, uz1 = z1 / 2;
  for (let j = 0; j < 9; j++)
    for (let cx = ux0; cx < ux1; cx++)
      for (let cz = uz0; cz < uz1; cz++) {
        const e = Math.min(cx - ux0, ux1 - 1 - cx, cz - uz0, uz1 - 1 - cz), x = cx * 4, z = cz * 4;
        const need = j * 1.35 + (patch(x * 0.9, z * 0.9 + j * 7) + 1) * 1.1 + (j > 5 ? (j - 5) * 1.3 : 0);
        if (e >= need) under.set(cx, -8 - j, cz, j === 0 ? C.strata[4][ur() < 0.5 ? 0 : 1] : ur() < 0.12 ? C.under[3] : shadeOf(C.under, patch(x + j * 11, z)));
        else if (e >= need - 1 && j > 0 && ur() < 0.05) for (let d = 0; d < 1 + Math.floor(ur() * 3); d++) under.set(cx, -8 - j - d, cz, pick(C.kelp, ur()));
      }
  return { terrain: t, sea, bed, weed, under };
}

function edgeDamp(field, cx, cz) {
  const { kind, at } = field, { x0, x1, z0, z1 } = GRID;
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const nx = cx + dx, nz = cz + dz;
    if (nx < x0 || nz < z0 || nx >= x1 || nz >= z1) continue;
    const k = kind[at(nx, nz)];
    if (k === 2 || k === 0 || k === 4) return true;
  }
  return false;
}

export function scatterSeabed(field, bed, weed) {
  const { top, kind, at } = field, { x0, x1, z0, z1 } = GRID, r = rng(808);
  const CORAL = [0xf07a8a, 0xff9a6a, 0xc878c8, 0xffc070, 0xe85a7a];
  for (let i = 0; i < 520; i++) {
    const cx = x0 + 1 + Math.floor(r() * (x1 - x0 - 2)), cz = z0 + 1 + Math.floor(r() * (z1 - z0 - 2)), k = kind[at(cx, cz)];
    if (k !== 0) continue;
    const y = top[at(cx, cz)], x = cx * 2 + Math.floor(r() * 2), z = cz * 2 + Math.floor(r() * 2), kind2 = r();
    if (y < -12 && kind2 < 0.5) continue;
    if (kind2 < 0.42) {
      const h = Math.min(SEA - 1 - y, 2 + Math.floor(r() * (y < -8 ? 8 : 4)));
      for (let j = 0; j < h; j++) weed.set(x + (j % 3 === 2 ? 1 : 0), y + j, z, j > h - 2 ? 0x7ac46a : j & 1 ? 0x3e9a5a : 0x4aa866);
    } else if (kind2 < 0.72) {
      const c = pick(CORAL, r()), h = Math.min(SEA - 2 - y, 2 + Math.floor(r() * 3));
      for (let j = 0; j < h; j++) {
        bed.set(x, y + j, z, c);
        if (j > 0 && r() < 0.6) bed.set(x + (r() < 0.5 ? 1 : -1), y + j, z, c);
        if (j > 0 && r() < 0.5) bed.set(x, y + j, z + (r() < 0.5 ? 1 : -1), c);
      }
      bed.set(x, y + h, z, 0xffe0c0);
    } else if (kind2 < 0.82 && y >= -8) {
      const c = pick([0xf08850, 0xe86a50, 0xf07a9a], r());
      bed.set(x, y, z, c);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) bed.set(x + dx, y, z + dz, c);
    } else {
      const s = 1 + Math.floor(r() * 2);
      bed.box(x, y, z, s + 1, s, s, pick(C.rock, r()));
      if (r() < 0.5) bed.set(x, y + s, z, C.barnacle);
    }
  }
}

export function trim(geo, drop) {
  const n = geo.attributes.normal.array, faces = n.length / 12, keep = [];
  for (let f = 0; f < faces; f++) {
    const i = f * 12;
    if (!drop.some((d) => n[i] === d[0] && n[i + 1] === d[1] && n[i + 2] === d[2])) keep.push(f);
  }
  const out = new THREE.BufferGeometry(), idx = [];
  for (const name of Object.keys(geo.attributes)) {
    const a = geo.attributes[name].array, w = geo.attributes[name].itemSize, dst = new Float32Array(keep.length * 4 * w);
    keep.forEach((f, j) => dst.set(a.subarray(f * 4 * w, f * 4 * w + 4 * w), j * 4 * w));
    out.setAttribute(name, new THREE.BufferAttribute(dst, w));
  }
  for (let j = 0; j < keep.length; j++) {
    const b = j * 4;
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  }
  out.setIndex(idx);
  out.computeBoundingSphere();
  geo.dispose();
  return out;
}

export const BACK = [[0, 0, -1]], HIDDEN = [[0, 0, -1], [0, -1, 0]];

export function waterGeometry(field) {
  const { top, kind, at } = field, { x0, x1, z0, z1 } = GRID;
  const pos = [], nor = [], idx = [];
  const face = (f, x, yb, z, h) => {
    const b = pos.length / 3;
    for (const c of f.c) {
      pos.push(x + c[0] * 2, yb + c[1] * h, z + c[2] * 2);
      nor.push(...f.n);
    }
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  };
  const wet = (cx, cz) => cx < x1 && cz < z1 && kind[at(cx, cz)] !== 1 && kind[at(cx, cz)] !== 3 && kind[at(cx, cz)] !== 5;
  const B = 2, quad = (x, z, s) => {
    const b = pos.length / 3;
    pos.push(x, SEA, z + s, x + s, SEA, z + s, x, SEA, z, x + s, SEA, z);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  };
  for (let cz = z0; cz < z1; cz += B)
    for (let cx = x0; cx < x1; cx += B) {
      let any = false;
      for (let dz = 0; dz < B && !any; dz++) for (let dx = 0; dx < B && !any; dx++) any = wet(cx + dx, cz + dz);
      if (any) quad(cx * 2, cz * 2, B * 2);
    }
  for (let cz = z0; cz < z1; cz++)
    for (let cx = x0; cx < x1; cx++) {
      const i = at(cx, cz), k = kind[i];
      if (k === 1 || k === 3 || k === 5) continue;
      const x = cx * 2, z = cz * 2, tp = top[i], h = SEA - tp;
      if (cx === x0) face(FACES[0], x, tp, z, h);
      if (cx === x1 - 1) face(FACES[1], x, tp, z, h);
      if (cz === z0) face(FACES[3], x, tp, z, h);
      if (cz === z1 - 1) face(FACES[4], x, tp, z, h);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

export function fieldTexture(field) {
  const { top, kind, dist, NX, NZ } = field, data = new Uint8Array(NX * NZ * 4);
  for (let i = 0; i < NX * NZ; i++) {
    const k = kind[i];
    data[i * 4] = Math.min(255, Math.round(dist[i] >= 1e4 ? 255 : dist[i]));
    data[i * 4 + 1] = k === 1 || k === 3 || k === 5 ? 0 : Math.min(255, Math.round(((SEA - top[i]) / 13) * 255));
    data[i * 4 + 2] = k === 4 ? 255 : 0;
    data[i * 4 + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, NX, NZ, THREE.RGBAFormat);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}

export function waterMaterial(field, uniforms) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false });
  const { x0, z0 } = GRID;
  Object.assign(uniforms, {
    uField: { value: fieldTexture(field) },
    uOrigin: { value: new THREE.Vector2(x0, z0) },
    uSize: { value: new THREE.Vector2(field.NX, field.NZ) },
    cShallow: { value: new THREE.Color(0x5ee6d2) },
    cMid: { value: new THREE.Color(0x2fb0b8) },
    cDeep: { value: new THREE.Color(0x1f6a92) },
    cSky: { value: new THREE.Color(0xf6a0a8) },
    cFoam: { value: new THREE.Color(0xfff4ec) },
    cGlint: { value: new THREE.Color(0xffd890) },
  });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    const wave = `(sin(uTime * 1.3 + p.x * 0.11 + p.z * 0.05) * 0.22 + sin(uTime * 0.9 - p.z * 0.17 + p.x * 0.03) * 0.16)`;
    sh.vertexShader = "uniform float uTime;\nvarying vec3 vW;\n" + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
      if (normal.y > 0.5) {
        vec3 p = position;
        objectNormal.x -= cos(uTime * 1.3 + p.x * 0.11 + p.z * 0.05) * 0.024;
        objectNormal.z += sin(uTime * 0.9 - p.z * 0.17 + p.x * 0.03) * 0.027;
      }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
      if (position.y > ${(SEA - 0.01).toFixed(2)}) { vec3 p = position; transformed.y += ${wave}; }`)
      .replace("#include <project_vertex>", `#include <project_vertex>
      vW = (modelMatrix * vec4(transformed, 1.0)).xyz;`);
    sh.fragmentShader = `uniform float uTime;
      uniform sampler2D uField;
      uniform vec2 uOrigin, uSize, uRes;
      uniform float uSunX;
      uniform vec3 cShallow, cMid, cDeep, cSky, cFoam, cGlint;
      varying vec3 vW;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float wFoam;
      float wSpark;
      ` + sh.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
      vec2 cell = floor(vW.xz / 2.0);
      vec4 fd = texture2D(uField, (cell - uOrigin + 0.5) / uSize);
      float shore = fd.r * 255.0, depth = fd.g, pool = fd.b, hc = h21(cell);
      float wall = vW.y < ${(SEA - 0.6).toFixed(2)} ? 1.0 : 0.0;
      vec3 wc = mix(cShallow, cMid, smoothstep(0.05, 0.4, depth));
      wc = mix(wc, cDeep, smoothstep(0.4, 1.0, depth));
      float far = smoothstep(130.0, -20.0, vW.z);
      float sx = gl_FragCoord.x / uRes.x;
      float path = exp(-pow((sx - uSunX) * 5.5, 2.0));
      wc = mix(wc, cSky, far * 0.42 * (1.0 - pool));
      wc += cGlint * path * far * 0.22;
      float ca = sin(vW.x * 0.45 + uTime * 1.3 + sin(vW.z * 0.3 + uTime)) * sin(vW.z * 0.5 - uTime * 1.1);
      wc += vec3(0.5, 1.0, 0.9) * 0.16 * smoothstep(0.55, 1.0, ca) * (1.0 - smoothstep(0.0, 0.35, depth));
      float wv = sin(shore * 1.05 - uTime * 1.6 + hc * 0.5);
      float band = step(0.84, wv) * (1.0 - smoothstep(2.0, 7.5, shore)) * (1.0 - pool) * step(1.5, shore);
      float lap = 0.5 + 0.5 * sin(uTime * 1.15 + cell.x * 0.23 + cell.y * 0.19);
      float lip = step(shore, 1.0 + lap * 1.25) * step(0.5, shore);
      wFoam = max(band * 0.8, lip * mix(1.0, 0.45, pool)) * (1.0 - wall);
      wc = mix(wc, cFoam, wFoam);
      wc = mix(wc, cDeep * 0.55, wall * smoothstep(-2.0, -15.0, vW.y));
      float tw = pow(max(0.0, sin(uTime * (1.3 + hc * 2.4) + hc * 70.0)), 26.0);
      vec2 sub = abs(fract(vW.xz / 2.0) - 0.5);
      float dot2 = step(max(sub.x, sub.y), 0.2);
      float dens = mix(0.86, 0.55, path * (0.4 + far));
      wSpark = tw * dot2 * step(dens, h21(cell + 7.3)) * (0.35 + 1.4 * path) * (1.0 - wFoam) * (1.0 - wall) * (1.0 - pool);
      diffuseColor.rgb = wc;
      diffuseColor.a = mix(mix(mix(0.6, 0.9, smoothstep(0.0, 0.45, depth)), 1.0, wFoam), 0.78, wall);`)
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      totalEmissiveRadiance += cGlint * wSpark * 3.2 + cFoam * wFoam * 0.12;`);
  };
  m.customProgramCacheKey = () => "pantai-water";
  return m;
}
