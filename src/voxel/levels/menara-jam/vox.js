import * as THREE from "three";
import { solidMaterial } from "../../kit.js";
import { EYE, SUN } from "./layout.js";

const SL = Math.hypot(SUN[0], SUN[1], SUN[2]), SX = SUN[0] / SL, SY = SUN[1] / SL, SZ = SUN[2] / SL;

const FACES = [
  { dir: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]] },
  { dir: [1, 0, 0], corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]] },
  { dir: [0, -1, 0], corners: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]] },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },
  { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },
];
for (const f of FACES) f.axes = [0, 1, 2].filter((a) => f.dir[a] === 0);
const AO = [0.55, 0.72, 0.87, 1];
const O = 1024, K = 2048;
const pack = (x, y, z) => ((x + O) * K + (y + O)) * K + (z + O);

const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export class Vox {
  constructor(size = 1, solid = null) {
    this.size = size;
    this.map = new Map();
    this.solid = solid;
  }

  set(x, y, z, color) {
    const k = pack(x, y, z);
    if (color === null || color === undefined) this.map.delete(k);
    else this.map.set(k, { x, y, z, c: typeof color === "number" ? color : new THREE.Color(color).getHex() });
  }

  has(x, y, z) {
    return this.map.has(pack(x, y, z));
  }

  get cells() {
    const out = new Map();
    for (const v of this.map.values()) out.set(`${v.x},${v.y},${v.z}`, v.c);
    return out;
  }

  each(fn) {
    for (const v of this.map.values()) fn(v.x, v.y, v.z, v.c);
  }

  box(x, y, z, w, h, d, color) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) this.set(x + i, y + j, z + k, typeof color === "function" ? color(i, j, k) : color);
  }

  geometry(jitter = 0.06, { cull = false, cast = false, at = null, margin = 1 } = {}) {
    const pos = [], nor = [], col = [], idx = [], s = this.size, c = new THREE.Color();
    const ox = at ? at[0] : 0, oy = at ? at[1] : 0, oz = at ? at[2] : 0;
    const m = this.map, sol = this.solid;
    const occ = sol ? (x, y, z) => m.has(pack(x, y, z)) || sol(x, y, z) : (x, y, z) => m.has(pack(x, y, z));
    const o = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], cc = [0, 0, 0];
    for (const v of m.values()) {
      const { x, y, z } = v;
      const shade = 1 - jitter + hash(x, y, z) * jitter * 1.6;
      c.setHex(v.c);
      for (const f of FACES) {
        const [nx, ny, nz] = f.dir;
        if (occ(x + nx, y + ny, z + nz)) continue;
        if (cull) {
          if (ny < 0 && y * s + oy < 0.5) continue;
          const px = (x + 0.5 + nx * 0.5) * s + ox, py = (y + 0.5 + ny * 0.5) * s + oy, pz = (z + 0.5 + nz * 0.5) * s + oz;
          const seen = nx * (EYE[0] - px) + ny * (EYE[1] - py) + nz * (EYE[2] - pz) > -margin;
          if (!seen && !(cast && nx * SX + ny * SY + nz * SZ < 0)) continue;
        }
        const base = pos.length / 3, [u, w] = f.axes;
        for (const corner of f.corners) {
          pos.push((x + corner[0]) * s, (y + corner[1]) * s, (z + corner[2]) * s);
          nor.push(nx, ny, nz);
          o[0] = x + nx; o[1] = y + ny; o[2] = z + nz;
          const du = corner[u] ? 1 : -1, dv = corner[w] ? 1 : -1;
          a[0] = o[0]; a[1] = o[1]; a[2] = o[2];
          b[0] = o[0]; b[1] = o[1]; b[2] = o[2];
          cc[0] = o[0]; cc[1] = o[1]; cc[2] = o[2];
          a[u] += du;
          b[w] += dv;
          cc[u] += du;
          cc[w] += dv;
          const s1 = occ(a[0], a[1], a[2]) ? 1 : 0, s2 = occ(b[0], b[1], b[2]) ? 1 : 0, s3 = occ(cc[0], cc[1], cc[2]) ? 1 : 0;
          const ao = s1 && s2 ? 0 : 3 - (s1 + s2 + s3);
          const lit = shade * AO[ao];
          col.push(c.r * lit, c.g * lit, c.b * lit);
        }
        idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeBoundingSphere();
    return g;
  }

  mesh(material, { cast = true, cull = true, jitter = 0.06, at = null } = {}) {
    const m = new THREE.Mesh(this.geometry(jitter, { cull, cast, at }), material ?? solidMaterial());
    m.castShadow = cast;
    m.receiveShadow = true;
    if (at) m.position.set(at[0], at[1], at[2]);
    return m;
  }

  get size3() {
    return this.map.size;
  }
}

export function solids(list, fn = null) {
  return (x, y, z) => {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      if (x >= b[0] && x <= b[3] && y >= b[1] && y <= b[4] && z >= b[2] && z <= b[5]) return true;
    }
    return fn ? fn(x, y, z) : false;
  };
}

export function shadowProxy(models, k = 2) {
  const P = [], I = [], cells = new Set(), key = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);
  let s = 1;
  const sols = [];
  for (const v of models) {
    s = v.size * k;
    v.each((x, y, z) => cells.add(key(Math.floor(x / k), Math.floor(y / k), Math.floor(z / k))));
    if (v.solid) sols.push(v.solid);
  }
  const has = (x, y, z) => cells.has(key(x, y, z)) || sols.some((f) => f(x * k + (k >> 1), y * k + (k >> 1), z * k + (k >> 1)));
  const dirs = FACES.map((f) => f.dir[0] * SX + f.dir[1] * SY + f.dir[2] * SZ < 0);
  for (const c of cells) {
    const z = (c % 1024) - 512, y = (Math.floor(c / 1024) % 1024) - 512, x = Math.floor(c / 1048576) - 512;
    for (let f = 0; f < 6; f++) {
      if (!dirs[f]) continue;
      const d = FACES[f].dir;
      if (d[1] < 0 && y * s < 0.5) continue;
      if (has(x + d[0], y + d[1], z + d[2])) continue;
      const base = P.length / 3;
      for (const cc of FACES[f].corners) P.push((x + cc[0]) * s, (y + cc[1]) * s, (z + cc[2]) * s);
      I.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  mesh.castShadow = true;
  mesh.receiveShadow = false;
  return mesh;
}
