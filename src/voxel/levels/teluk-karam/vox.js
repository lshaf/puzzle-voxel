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

export const CAM = [120, 236, 376];

export function cullTo(geo, cam = CAM, ox = 0, oy = 0, oz = 0, keepBottom = false) {
  const idx = geo.index.array, nor = geo.attributes.normal.array, pos = geo.attributes.position.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, nx = nor[a], ny = nor[a + 1], nz = nor[a + 2];
    if (!keepBottom && ny < -0.5) continue;
    const dx = cam[0] - pos[a] - ox, dy = cam[1] - pos[a + 1] - oy, dz = cam[2] - pos[a + 2] - oz;
    if (nx * dx + ny * dy + nz * dz < 0) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  return geo;
}

export function mergeGeo(list, attr = null) {
  let nv = 0, ni = 0;
  for (const { g } of list) {
    nv += g.attributes.position.count;
    ni += g.index.count;
  }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), ext = attr ? new Float32Array(nv) : null;
  let ov = 0, oi = 0;
  for (const { g, x = 0, y = 0, z = 0, a = 0, s = 1, k = null } of list) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, ix = g.index.array, cnt = g.attributes.position.count;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < cnt; i++) {
      const px = p[i * 3] * s, py = p[i * 3 + 1] * s, pz = p[i * 3 + 2] * s, nx = n[i * 3], nz = n[i * 3 + 2];
      pos[(ov + i) * 3] = x + px * ca + pz * sa;
      pos[(ov + i) * 3 + 1] = y + py;
      pos[(ov + i) * 3 + 2] = z - px * sa + pz * ca;
      nor[(ov + i) * 3] = nx * ca + nz * sa;
      nor[(ov + i) * 3 + 1] = n[i * 3 + 1];
      nor[(ov + i) * 3 + 2] = -nx * sa + nz * ca;
      col[(ov + i) * 3] = c[i * 3];
      col[(ov + i) * 3 + 1] = c[i * 3 + 1];
      col[(ov + i) * 3 + 2] = c[i * 3 + 2];
      if (ext) ext[ov + i] = k ? k(px, py, pz) : 0;
    }
    for (let i = 0; i < ix.length; i++) idx[oi + i] = ix[i] + ov;
    ov += cnt;
    oi += ix.length;
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  if (ext) g.setAttribute(attr, new THREE.BufferAttribute(ext, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

export function lambert() {
  return new THREE.MeshLambertMaterial({ vertexColors: true });
}

export function solid(geo, mat, cast = false) {
  const m = new THREE.Mesh(geo, mat ?? lambert());
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}
