import * as THREE from "three";
import { EYE as E } from "./layout.js";

export const EYE = new THREE.Vector3(...E);
export const SUN = new THREE.Vector3(-200, 300, 160).normalize();

const FACES = [
  { dir: [-1, 0, 0], corners: [[0, 1, 0], [0, 0, 0], [0, 1, 1], [0, 0, 1]] },
  { dir: [1, 0, 0], corners: [[1, 1, 1], [1, 0, 1], [1, 1, 0], [1, 0, 0]] },
  { dir: [0, -1, 0], corners: [[1, 0, 1], [0, 0, 1], [1, 0, 0], [0, 0, 0]] },
  { dir: [0, 1, 0], corners: [[0, 1, 1], [1, 1, 1], [0, 1, 0], [1, 1, 0]] },
  { dir: [0, 0, -1], corners: [[1, 0, 0], [0, 0, 0], [1, 1, 0], [0, 1, 0]] },
  { dir: [0, 0, 1], corners: [[0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]] },
];

const _p = new THREE.Vector3(), _n = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();

export const seen = (n, p) => n.x * (EYE.x - p.x) + n.y * (EYE.y - p.y) + n.z * (EYE.z - p.z) > 1e-3;
export const notDown = (n) => n.y > -0.5 && n.z > -0.5;
export const front = (n) => n.z > -0.5;

export function facing(geo, matrix = null, keep = seen) {
  const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, col = geo.attributes.color ? geo.attributes.color.array : null, idx = geo.index.array;
  const map = new Int32Array(pos.length / 3).fill(-1), P = [], N = [], C = [], I = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i];
    _p.fromArray(pos, a * 3);
    _n.fromArray(nor, a * 3);
    if (matrix) {
      _p.applyMatrix4(matrix);
      _n.transformDirection(matrix);
    }
    if (keep.length > 2) {
      _b.fromArray(pos, idx[i + 1] * 3);
      _c.fromArray(pos, idx[i + 2] * 3);
      if (matrix) {
        _b.applyMatrix4(matrix);
        _c.applyMatrix4(matrix);
      }
    }
    if (!keep(_n, _p, _b, _c)) continue;
    for (let j = 0; j < 3; j++) {
      const v = idx[i + j];
      if (map[v] < 0) {
        map[v] = P.length / 3;
        P.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]);
        N.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]);
        if (col) C.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]);
      }
      I.push(map[v]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  if (col) g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeBoundingSphere();
  geo.dispose();
  return g;
}

export function trimMesh(mesh, keep = seen) {
  mesh.geometry = facing(mesh.geometry, mesh.matrixWorld, keep);
  return mesh;
}

export function mergeInto(geos) {
  const P = [], N = [], C = [], I = [];
  for (const [geo, matrix] of geos) {
    const pos = geo.attributes.position.array, nor = geo.attributes.normal.array, col = geo.attributes.color.array, idx = geo.index.array, base = P.length / 3;
    for (let v = 0; v < pos.length; v += 3) {
      _p.fromArray(pos, v).applyMatrix4(matrix);
      _n.fromArray(nor, v).transformDirection(matrix);
      P.push(_p.x, _p.y, _p.z);
      N.push(_n.x, _n.y, _n.z);
      C.push(col[v], col[v + 1], col[v + 2]);
    }
    for (let i = 0; i < idx.length; i++) I.push(base + idx[i]);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I);
  g.computeBoundingSphere();
  return g;
}

export function shadowProxy(parts) {
  const P = [], I = [];
  for (const { model, k = 1, matrix, filter } of parts) {
    const cells = new Set();
    for (const key of model.cells.keys()) {
      const c = key.split(",");
      const x = +c[0], y = +c[1], z = +c[2];
      if (filter && !filter(x, y, z)) continue;
      cells.add(`${Math.floor(x / k)},${Math.floor(y / k)},${Math.floor(z / k)}`);
    }
    const s = model.size * k;
    const dirs = FACES.map((f) => {
      _n.set(f.dir[0], f.dir[1], f.dir[2]);
      if (matrix) _n.transformDirection(matrix);
      return _n.dot(SUN) < 0;
    });
    for (const key of cells) {
      const c = key.split(",");
      const x = +c[0], y = +c[1], z = +c[2];
      for (let f = 0; f < 6; f++) {
        if (!dirs[f]) continue;
        const d = FACES[f].dir;
        if (cells.has(`${x + d[0]},${y + d[1]},${z + d[2]}`)) continue;
        const base = P.length / 3;
        for (const cc of FACES[f].corners) {
          _p.set((x + cc[0]) * s, (y + cc[1]) * s, (z + cc[2]) * s);
          if (matrix) _p.applyMatrix4(matrix);
          P.push(_p.x, _p.y, _p.z);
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
