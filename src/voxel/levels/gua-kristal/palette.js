import * as THREE from "three";
import { voxGeometry } from "./mesh.js";

export const C = {
  rock: [0x1e2638, 0x252e44, 0x2c364e, 0x343f5a],
  rockLit: [0x3c4866, 0x46527a],
  violet: [0x2a2646, 0x332c54, 0x3c3462],
  deep: [0x141a28, 0x181f30],
  moss: [0x1a4444, 0x205250, 0x28625a, 0x2f7262],
  mossLit: 0x47967a,
  wet: [0x162030, 0x1a2638],
  worn: [0x384058, 0x404a62],
  bed: [0x0f2a34, 0x13343e, 0x173c46],
  carved: [0x46506a, 0x525c78, 0x3c4660],
  stem: [0xa8b6c8, 0xc8d2e2],
  teal: [0x22c8bc, 0x52e2d6, 0xa8fff4],
  pink: [0xff4a9e, 0xff86c4, 0xffd0ea],
  gold: [0xffa83a, 0xffcc6a, 0xfff0c0],
  red: [0xff2e62, 0xff6a92, 0xffc8d8],
  blue: [0x2e5cff, 0x5c8cff, 0xbcd4ff],
  green: [0x1ed874, 0x5cf09a, 0xc4ffd8],
  fluff: [0xc8b48a, 0xd8c8a0, 0xb8a078],
  leaf: [0x3f8a52, 0x4f9a5a],
};

export const CRYSTAL = { red: C.red, blue: C.blue, green: C.green };
export const HUE = { red: 0xff4a7a, blue: 0x4a7aff, green: 0x3ae88a };

export function glowMaterial(k = 1, opts = {}) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, ...opts });
  m.color.setScalar(k);
  return m;
}

const SHADE = [0.72, 0.84, 0.55, 1, 0.66, 0.9];

export function facet(geometry) {
  const n = geometry.attributes.normal, c = geometry.attributes.color;
  for (let i = 0; i < n.count; i++) {
    const nx = n.getX(i), ny = n.getY(i), nz = n.getZ(i);
    const k = nx < -0.5 ? SHADE[0] : nx > 0.5 ? SHADE[1] : ny < -0.5 ? SHADE[2] : ny > 0.5 ? SHADE[3] : nz < -0.5 ? SHADE[4] : SHADE[5];
    c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k);
  }
  c.needsUpdate = true;
  return geometry;
}

export function glowMesh(model, material, opts = {}) {
  const parts = Array.isArray(model) ? model : [model];
  const mesh = new THREE.Mesh(facet(voxGeometry(parts.map((m) => ({ model: m, jitter: 0, ...opts })))), material);
  mesh.castShadow = !!opts.cast;
  mesh.receiveShadow = false;
  return mesh;
}

export const TAIL = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
