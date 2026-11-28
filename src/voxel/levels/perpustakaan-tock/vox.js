import * as THREE from "three";
import { solidMaterial } from "../../kit.js";
import { EYE, SUN } from "./layout.js";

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
const sunDir = new THREE.Vector3(SUN[0], SUN[1], SUN[2]).normalize();
const eye = new THREE.Vector3(...EYE);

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

  get count() {
    return this.map.size;
  }

  box(x, y, z, w, h, d, color) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) this.set(x + i, y + j, z + k, typeof color === "function" ? color(i, j, k) : color);
  }

  fill(x0, y0, z0, x1, y1, z1, color) {
    const s = this.size, a = Math.round(x0 / s), b = Math.round(y0 / s), c = Math.round(z0 / s);
    const w = Math.max(1, Math.round(x1 / s) - a), h = Math.max(1, Math.round(y1 / s) - b), d = Math.max(1, Math.round(z1 / s) - c);
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) this.set(a + i, b + j, c + k, typeof color === "function" ? color(i, j, k, w, h, d) : color);
  }

  geometry(jitter = 0.06, trim = null) {
    const pos = [], nor = [], col = [], idx = [], s = this.size, c = new THREE.Color();
    const m = this.map;
    const o = [0, 0, 0], a = [0, 0, 0], b = [0, 0, 0], cc = [0, 0, 0];
    const off = trim?.offset ?? [0, 0, 0], cast = trim?.cast ?? true, margin = trim?.margin ?? 1;
    for (const v of m.values()) {
      const { x, y, z } = v;
      const shade = 1 - jitter + hash(x, y, z) * jitter * 1.6;
      c.setHex(v.c);
      for (const f of FACES) {
        const [nx, ny, nz] = f.dir;
        if (m.has(pack(x + nx, y + ny, z + nz))) continue;
        if (trim) {
          const px = off[0] + (x + 0.5 + nx * 0.5) * s, py = off[1] + (y + 0.5 + ny * 0.5) * s, pz = off[2] + (z + 0.5 + nz * 0.5) * s;
          const seen = nx * (eye.x - px) + ny * (eye.y - py) + nz * (eye.z - pz) > -margin;
          const shadow = cast && nx * sunDir.x + ny * sunDir.y + nz * sunDir.z < 0;
          if (!seen && !shadow) continue;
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

  mesh(material, { cast = true, receive = true, trim = null, jitter = 0.06 } = {}) {
    const m = new THREE.Mesh(this.geometry(jitter, trim ? { cast, ...trim } : null), material ?? solidMaterial());
    m.castShadow = cast;
    m.receiveShadow = receive;
    return m;
  }
}
