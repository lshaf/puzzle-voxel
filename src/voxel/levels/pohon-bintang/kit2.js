import * as THREE from "three";
import { Vox } from "./vox.js";

export const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
export const softLambert = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1a1426 });

export function basic(k = 1) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.color.setScalar(k);
  return m;
}

export function mk(v, mat = lambert, cast = false, opts = {}) {
  return v.mesh(mat, { cast, receive: true, jitter: 0.06, ...opts });
}

export function ball(v, cx, cy, cz, rx, ry, rz, color, shell = 99) {
  for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
        const dx = (x + 0.5 - cx) / rx, dy = (y + 0.5 - cy) / ry, dz = (z + 0.5 - cz) / rz, d = Math.hypot(dx, dy, dz);
        if (d > 1 || d < 1 - shell) continue;
        v.set(x, y, z, typeof color === "function" ? color(dx, dy, dz, x, y, z) : color);
      }
}

export function cyl(v, cx, cz, r, y0, y1, color, hollow = 0) {
  for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++)
    for (let z = Math.floor(cz - r); z <= Math.ceil(cz + r); z++) {
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (d > r || (hollow && d < r - hollow)) continue;
      for (let y = y0; y < y1; y++) v.set(x, y, z, typeof color === "function" ? color(x, y, z, d) : color);
    }
}

export function line(v, a, b, color, w = 0) {
  const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2])));
  for (let i = 0; i <= n; i++) {
    const k = i / (n || 1), x = Math.round(a[0] + (b[0] - a[0]) * k), y = Math.round(a[1] + (b[1] - a[1]) * k), z = Math.round(a[2] + (b[2] - a[2]) * k);
    for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) v.set(x + dx, y, z + dz, typeof color === "function" ? color(i) : color);
  }
}

export function star(v, cx, cy, cz, R, color, face = null) {
  for (let x = -R; x <= R; x++)
    for (let y = -R; y <= R; y++) {
      const a = Math.atan2(y, x) + Math.PI / 2, d = Math.hypot(x, y);
      const k = Math.cos(((a % (Math.PI * 0.4)) + Math.PI * 0.4) % (Math.PI * 0.4) - Math.PI * 0.2);
      const lim = R * (0.42 + 0.58 * Math.pow(Math.max(0, k), 14));
      if (d > lim + 0.3) continue;
      for (let z = -1; z <= 0; z++) v.set(cx + x, cy + y, cz + z, color);
    }
  if (face) {
    v.set(cx - 2, cy, cz + 1, face);
    v.set(cx + 2, cy, cz + 1, face);
    v.set(cx - 1, cy - 2, cz + 1, face);
    v.set(cx, cy - 2, cz + 1, face);
    v.set(cx + 1, cy - 2, cz + 1, face);
  }
}

export function unitBox(color) {
  const g = new THREE.BoxGeometry(1, 1, 1);
  g.translate(0, 0, 0.5);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color }));
}

export { Vox };
