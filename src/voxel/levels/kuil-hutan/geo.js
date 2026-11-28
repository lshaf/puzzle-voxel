import * as THREE from "three";

export function mergeGeo(list, attr = null) {
  let nv = 0, ni = 0;
  for (const { g } of list) {
    nv += g.attributes.position.count;
    ni += g.index.count;
  }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni), ext = attr ? new Float32Array(nv) : null;
  let ov = 0, oi = 0;
  for (const { g, x = 0, y = 0, z = 0, a = 0, k = null } of list) {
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

export const clock = { value: 0 };

export function hangMaterial(k) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = clock;
    sh.vertexShader = "uniform float uTime;\nattribute float aHang;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float hh = aHang;
      transformed.x += sin(uTime * 1.1 + position.z * 0.07 + position.x * 0.05) * hh * ${k.toFixed(3)};
      transformed.z += cos(uTime * 0.9 + position.x * 0.06) * hh * ${(k * 0.7).toFixed(3)};`,
    );
  };
  m.customProgramCacheKey = () => `hang${k}`;
  return m;
}
