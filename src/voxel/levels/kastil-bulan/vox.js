import * as THREE from "three";
import { solidMaterial } from "../../kit.js";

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
  constructor(size = 1) {
    this.size = size;
    this.map = new Map();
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

  geometry(jitter = 0.06) {
    const pos = [], nor = [], col = [], idx = [], s = this.size, c = new THREE.Color();
    const m = this.map;
    const o = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], cc = [0, 0, 0];
    for (const v of m.values()) {
      const { x, y, z } = v;
      const shade = 1 - jitter + hash(x, y, z) * jitter * 1.6;
      c.setHex(v.c);
      for (const f of FACES) {
        const [nx, ny, nz] = f.dir;
        if (m.has(pack(x + nx, y + ny, z + nz))) continue;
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
          const s1 = m.has(pack(a[0], a[1], a[2])) ? 1 : 0, s2 = m.has(pack(b[0], b[1], b[2])) ? 1 : 0, s3 = m.has(pack(cc[0], cc[1], cc[2])) ? 1 : 0;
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

  mesh(material) {
    const m = new THREE.Mesh(this.geometry(), material ?? solidMaterial());
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

export function cull(geo, keepDown = false) {
  const idx = geo.index.array, nor = geo.attributes.normal.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3;
    if (!keepDown && nor[a + 1] < -0.5) continue;
    if (nor[a + 2] < -0.5) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  return geo;
}

export function vmesh(v, mat, { cast = false, jitter = 0.06, down = false } = {}) {
  const m = new THREE.Mesh(cull(v.geometry(jitter), down), mat ?? solidMaterial());
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function ball(v, cx, cy, cz, rad, col, sy = 1) {
  const n = Math.ceil(rad);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++)
      for (let k = -n; k <= n; k++) if (i * i + (j / sy) * (j / sy) + k * k <= rad * rad + 0.3) v.set(cx + i, cy + j, cz + k, typeof col === "function" ? col(i, j, k) : col);
}

export function disc(v, cx, cy, cz, rad, h, col) {
  const n = Math.ceil(rad);
  for (let i = -n; i <= n; i++)
    for (let k = -n; k <= n; k++) if (i * i + k * k <= rad * rad + 0.3) for (let j = 0; j < h; j++) v.set(cx + i, cy + j, cz + k, typeof col === "function" ? col(i, j, k) : col);
}
