import * as THREE from "three";
import { solidMaterial } from "../../kit.js";
import { EYE, SUN_POS } from "./layout.js";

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
const SUN = new THREE.Vector3(...SUN_POS).normalize();

const hash = (x, y, z) => {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};

const K = (x, y, z) => ((x + 512) * 1024 + (y + 512)) * 1024 + (z + 512);

export function voxGeo(model, { jitter = 0.06, cull = true, cast = false, margin = 2, offset = null, ao = true } = {}) {
  const cells = new Map();
  for (const [k, hex] of model.cells) {
    const c = k.split(",");
    cells.set(K(+c[0], +c[1], +c[2]), hex);
  }
  const has = (x, y, z) => cells.has(K(x, y, z));
  const pos = [], nor = [], col = [], idx = [], s = model.size, c = new THREE.Color();
  const ox = offset ? offset[0] : 0, oy = offset ? offset[1] : 0, oz = offset ? offset[2] : 0;
  const a = [0, 0, 0], b = [0, 0, 0], cc = [0, 0, 0];
  for (const [k, hex] of model.cells) {
    const p = k.split(","), x = +p[0], y = +p[1], z = +p[2];
    const shade = 1 - jitter + hash(x, y, z) * jitter * 1.6;
    for (let fi = 0; fi < 6; fi++) {
      const f = FACES[fi], nx = f.dir[0], ny = f.dir[1], nz = f.dir[2];
      if (has(x + nx, y + ny, z + nz)) continue;
      if (cull) {
        const fx = (x + 0.5 + nx * 0.5) * s + ox, fy = (y + 0.5 + ny * 0.5) * s + oy, fz = (z + 0.5 + nz * 0.5) * s + oz;
        const seen = nx * (EYE[0] - fx) + ny * (EYE[1] - fy) + nz * (EYE[2] - fz) > -margin;
        const shadow = cast && nx * SUN.x + ny * SUN.y + nz * SUN.z < 0;
        if (!seen && !shadow) continue;
      }
      const base = pos.length / 3, ax = AXES[fi];
      c.setHex(hex);
      for (const corner of f.corners) {
        pos.push((x + corner[0]) * s, (y + corner[1]) * s, (z + corner[2]) * s);
        nor.push(nx, ny, nz);
        let lit = shade;
        if (ao) {
          a[0] = b[0] = cc[0] = x + nx;
          a[1] = b[1] = cc[1] = y + ny;
          a[2] = b[2] = cc[2] = z + nz;
          const du = corner[ax[0]] ? 1 : -1, dv = corner[ax[1]] ? 1 : -1;
          a[ax[0]] += du;
          b[ax[1]] += dv;
          cc[ax[0]] += du;
          cc[ax[1]] += dv;
          const s1 = has(a[0], a[1], a[2]) ? 1 : 0, s2 = has(b[0], b[1], b[2]) ? 1 : 0, s3 = has(cc[0], cc[1], cc[2]) ? 1 : 0;
          lit *= AO[s1 && s2 ? 0 : 3 - (s1 + s2 + s3)];
        }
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

export function voxMesh(model, material, { cast = false, receive = true, ...opts } = {}) {
  const m = new THREE.Mesh(voxGeo(model, { cast, ...opts }), material ?? solidMaterial());
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

export function centeredMesh(model, material, { cast = false, cx = 0, cy = 0, cz = 0, ...opts } = {}) {
  const g = voxGeo(model, { cull: false, cast, ...opts });
  g.translate(-cx, -cy, -cz);
  const m = new THREE.Mesh(g, material ?? solidMaterial());
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}
