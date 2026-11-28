import { PAN } from "./layout.js";
import * as THREE from "three";

export const lit = new THREE.MeshLambertMaterial({ vertexColors: true });

export function cull(geo, world = false) {
  const idx = geo.index.array, nor = geo.attributes.normal.array, pos = geo.attributes.position.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, nx = nor[a], ny = nor[a + 1], nz = nor[a + 2], x = pos[a];
    if (ny < -0.5 || nz < -0.5) continue;
    if (world && ((nx > 0.5 && x >= PAN.x1) || (nx < -0.5 && x <= PAN.x0))) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  return geo;
}

export function mesh(geo, mat = lit, cast = false) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

export function vmesh(v, { mat = lit, cast = false, jitter = 0.06, keep = false } = {}) {
  const g = v.geometry(jitter);
  if (!keep) cull(g);
  return mesh(g, mat, cast);
}

export function ball(v, cx, cy, cz, rx, ry, rz, col) {
  const nx = Math.ceil(rx), ny = Math.ceil(ry), nz = Math.ceil(rz);
  for (let i = -nx; i <= nx; i++)
    for (let j = -ny; j <= ny; j++)
      for (let k = -nz; k <= nz; k++) if ((i / rx) ** 2 + (j / ry) ** 2 + (k / rz) ** 2 <= 1.05) v.set(cx + i, cy + j, cz + k, typeof col === "function" ? col(i, j, k) : col);
}

export function gemShape(v, cx, cy, cz, r, h, col) {
  for (let j = -h; j <= h; j++) {
    const w = Math.round(r * (1 - Math.abs(j) / (h + 1)) + (j > 0 ? 0 : 0.3));
    for (let i = -w; i <= w; i++)
      for (let k = -w; k <= w; k++) if (Math.abs(i) + Math.abs(k) <= w + 0.5) v.set(cx + i, cy + j, cz + k, typeof col === "function" ? col(i, j, k) : col);
  }
}

export function crystal(v, x, y, z, h, lean, col, tip) {
  const lx = lean[0], lz = lean[1];
  for (let j = 0; j < h; j++) {
    const ox = Math.round(lx * j), oz = Math.round(lz * j), w = j < h - 2 ? 1 : 0;
    for (let i = -w; i <= 0; i++) for (let k = -w; k <= 0; k++) v.set(x + ox + i, y + j, z + oz + k, j >= h - 2 ? tip : col);
  }
}

const FACE = [
  [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, -1],
];

export class Boxes {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.idx = [];
    this.c = new THREE.Color();
  }

  add(cx, cy, cz, w, h, d, yaw, color, shade = 1) {
    const ca = Math.cos(yaw), sa = Math.sin(yaw), hw = w / 2, hh = h / 2, hd = d / 2;
    this.c.setHex(color);
    const r = this.c.r * shade, g = this.c.g * shade, b = this.c.b * shade;
    for (const [fx, fy, fz] of FACE) {
      const nx = fx * ca + fz * sa, nz = -fx * sa + fz * ca, ny = fy;
      if (nz < -0.5 || ny < -0.5) continue;
      const base = this.pos.length / 3;
      let u, vv;
      if (fx) { u = [0, 0, 1]; vv = [0, 1, 0]; }
      else if (fy) { u = [1, 0, 0]; vv = [0, 0, 1]; }
      else { u = [1, 0, 0]; vv = [0, 1, 0]; }
      const su = [u[0] * hw, u[1] * hh, u[2] * hd], sv = [vv[0] * hw, vv[1] * hh, vv[2] * hd];
      const lo = fy ? 1 : 0.86;
      for (const [a, bq] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        const lx = fx * hw + su[0] * a + sv[0] * bq, ly = fy * hh + su[1] * a + sv[1] * bq, lz = fz * hd + su[2] * a + sv[2] * bq;
        this.pos.push(cx + lx * ca + lz * sa, cy + ly, cz - lx * sa + lz * ca);
        this.nor.push(nx, ny, nz);
        const k = bq < 0 && !fy ? lo : 1;
        this.col.push(r * k, g * k, b * k);
      }
      const ccw = fx ? -fx : fy ? -fy : fz;
      if (ccw > 0) this.idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      else this.idx.push(base, base + 2, base + 1, base + 2, base + 3, base + 1);
    }
  }

  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }
}

export function mergeGeo(list) {
  let nv = 0, ni = 0;
  for (const { g } of list) {
    nv += g.attributes.position.count;
    ni += g.index.count;
  }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const { g, x = 0, y = 0, z = 0, a = 0 } of list) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, ix = g.index.array, cnt = g.attributes.position.count;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < cnt; i++) {
      const px = p[i * 3], py = p[i * 3 + 1], pz = p[i * 3 + 2], nx = n[i * 3], nz = n[i * 3 + 2];
      pos[(ov + i) * 3] = x + px * ca + pz * sa;
      pos[(ov + i) * 3 + 1] = y + py;
      pos[(ov + i) * 3 + 2] = z - px * sa + pz * ca;
      nor[(ov + i) * 3] = nx * ca + nz * sa;
      nor[(ov + i) * 3 + 1] = n[i * 3 + 1];
      nor[(ov + i) * 3 + 2] = -nx * sa + nz * ca;
      col[(ov + i) * 3] = c[i * 3];
      col[(ov + i) * 3 + 1] = c[i * 3 + 1];
      col[(ov + i) * 3 + 2] = c[i * 3 + 2];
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
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}
