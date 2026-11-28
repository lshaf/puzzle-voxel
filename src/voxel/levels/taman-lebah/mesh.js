import * as THREE from "three";
import { solidMaterial } from "../../kit.js";
import { VIEW, SUN as SUNL } from "./layout.js";

const FACES = [
  { dir: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]] },
  { dir: [1, 0, 0], corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]] },
  { dir: [0, -1, 0], corners: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]] },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },
  { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },
];
const AXES = FACES.map((f) => [0, 1, 2].filter((a) => f.dir[a] === 0));
const AO = [0.55, 0.72, 0.87, 1];

const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

export const EYE = new THREE.Vector3(...VIEW.pos);
export const SUN = new THREE.Vector3(...SUNL.pos).sub(new THREE.Vector3(...SUNL.at)).normalize();

export function voxGeometry(parts) {
  const pos = [], nor = [], col = [], idx = [], c = new THREE.Color(), n = new THREE.Vector3(), p = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { model, jitter = 0.06, matrix = null, trim = true, margin = 2, tint = null } of parts) {
    const s = model.size;
    if (matrix) nm.getNormalMatrix(matrix);
    for (const [k, hex] of model.cells) {
      const [x, y, z] = k.split(",").map(Number);
      const shade = 1 - jitter + hash(x, y, z) * jitter * 1.6;
      for (let fi = 0; fi < 6; fi++) {
        const f = FACES[fi], [nx, ny, nz] = f.dir;
        if (model.has(x + nx, y + ny, z + nz)) continue;
        if (trim) {
          n.set(nx, ny, nz);
          p.set((x + 0.5 + nx * 0.5) * s, (y + 0.5 + ny * 0.5) * s, (z + 0.5 + nz * 0.5) * s);
          if (matrix) {
            n.applyMatrix3(nm).normalize();
            p.applyMatrix4(matrix);
          }
          if (n.dot(p.sub(EYE).negate()) <= -margin) continue;
        }
        const base = pos.length / 3, axes = AXES[fi];
        c.setHex(hex);
        if (tint) c.multiply(tint);
        for (const corner of f.corners) {
          pos.push((x + corner[0]) * s, (y + corner[1]) * s, (z + corner[2]) * s);
          nor.push(nx, ny, nz);
          const ox = x + nx, oy = y + ny, oz = z + nz;
          const du = corner[axes[0]] ? 1 : -1, dv = corner[axes[1]] ? 1 : -1;
          const a = [ox, oy, oz], b = [ox, oy, oz], cc = [ox, oy, oz];
          a[axes[0]] += du;
          b[axes[1]] += dv;
          cc[axes[0]] += du;
          cc[axes[1]] += dv;
          const s1 = model.has(a[0], a[1], a[2]) ? 1 : 0, s2 = model.has(b[0], b[1], b[2]) ? 1 : 0, s3 = model.has(cc[0], cc[1], cc[2]) ? 1 : 0;
          const ao = s1 && s2 ? 0 : 3 - (s1 + s2 + s3), lit = shade * AO[ao];
          col.push(c.r * lit, c.g * lit, c.b * lit);
        }
        idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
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

export function voxMesh(parts, { cast = false, receive = true, material } = {}) {
  const list = Array.isArray(parts) ? parts : [parts];
  const m = new THREE.Mesh(voxGeometry(list), material ?? solidMaterial());
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function shadowProxy(parts) {
  const P = [], I = [], q = new THREE.Vector3(), d = new THREE.Vector3();
  for (const { model, k = 1, matrix = null, filter = null } of parts) {
    const cells = new Set();
    for (const key of model.cells.keys()) {
      const c = key.split(",");
      const x = +c[0], y = +c[1], z = +c[2];
      if (filter && !filter(x, y, z)) continue;
      cells.add(`${Math.floor(x / k)},${Math.floor(y / k)},${Math.floor(z / k)}`);
    }
    const s = model.size * k;
    const dirs = FACES.map((f) => {
      d.set(f.dir[0], f.dir[1], f.dir[2]);
      if (matrix) d.transformDirection(matrix);
      return d.dot(SUN) < 0;
    });
    for (const key of cells) {
      const c = key.split(",");
      const x = +c[0], y = +c[1], z = +c[2];
      for (let f = 0; f < 6; f++) {
        if (!dirs[f]) continue;
        const dd = FACES[f].dir;
        if (cells.has(`${x + dd[0]},${y + dd[1]},${z + dd[2]}`)) continue;
        const base = P.length / 3;
        for (const cc of FACES[f].corners) {
          q.set((x + cc[0]) * s, (y + cc[1]) * s, (z + cc[2]) * s);
          if (matrix) q.applyMatrix4(matrix);
          P.push(q.x, q.y, q.z);
        }
        I.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      }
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

export function centered(model, { jitter = 0.05, trim = false } = {}) {
  const g = voxGeometry([{ model, jitter, trim }]);
  return g;
}
