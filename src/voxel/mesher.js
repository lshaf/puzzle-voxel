import * as THREE from "three";

const FACES = [
  { dir: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]] },
  { dir: [1, 0, 0], corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]] },
  { dir: [0, -1, 0], corners: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]] },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },
  { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },
];
const AO = [0.55, 0.72, 0.87, 1];

const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export class VoxelModel {
  constructor(size = 1) {
    this.size = size;
    this.cells = new Map();
  }

  key(x, y, z) {
    return `${x},${y},${z}`;
  }

  set(x, y, z, color) {
    if (color === null || color === undefined) this.cells.delete(this.key(x, y, z));
    else this.cells.set(this.key(x, y, z), typeof color === "number" ? color : new THREE.Color(color).getHex());
  }

  has(x, y, z) {
    return this.cells.has(this.key(x, y, z));
  }

  box(x, y, z, w, h, d, color) {
    for (let i = 0; i < w; i++)
      for (let j = 0; j < h; j++)
        for (let k = 0; k < d; k++) this.set(x + i, y + j, z + k, typeof color === "function" ? color(i, j, k) : color);
  }

  boxW(xw, yw, zw, ww, hw, dw, color) {
    const s = this.size, x0 = Math.round(xw / s), y0 = Math.round(yw / s), z0 = Math.round(zw / s);
    const x1 = Math.max(x0 + 1, Math.round((xw + ww) / s)), y1 = Math.max(y0 + 1, Math.round((yw + hw) / s)), z1 = Math.max(z0 + 1, Math.round((zw + dw) / s));
    this.box(x0, y0, z0, x1 - x0, y1 - y0, z1 - z0, color);
  }

  geometry(jitter = 0.06) {
    const pos = [], nor = [], col = [], idx = [], s = this.size, c = new THREE.Color();
    for (const [k, hex] of this.cells) {
      const [x, y, z] = k.split(",").map(Number);
      const shade = 1 - jitter + hash(x, y, z) * jitter * 1.6;
      for (const f of FACES) {
        const [nx, ny, nz] = f.dir;
        if (this.has(x + nx, y + ny, z + nz)) continue;
        const base = pos.length / 3;
        const axes = [0, 1, 2].filter((a) => f.dir[a] === 0);
        for (const corner of f.corners) {
          pos.push((x + corner[0]) * s, (y + corner[1]) * s, (z + corner[2]) * s);
          nor.push(nx, ny, nz);
          const o = [x + nx, y + ny, z + nz];
          const du = corner[axes[0]] ? 1 : -1, dv = corner[axes[1]] ? 1 : -1;
          const a = [...o], b = [...o], cc = [...o];
          a[axes[0]] += du;
          b[axes[1]] += dv;
          cc[axes[0]] += du;
          cc[axes[1]] += dv;
          const s1 = this.has(...a) ? 1 : 0, s2 = this.has(...b) ? 1 : 0, s3 = this.has(...cc) ? 1 : 0;
          const ao = s1 && s2 ? 0 : 3 - (s1 + s2 + s3);
          c.setHex(hex);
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

let solid = null;
export function solidMaterial() {
  if (!solid) solid = new THREE.MeshLambertMaterial({ vertexColors: true });
  return solid;
}
