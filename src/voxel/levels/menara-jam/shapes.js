import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";

export function gearVox(m, ox, oy, oz, { r, teeth, thick = 2, body = C.brass, dark = C.brassDark, lit = C.brassLit, spokes = 4, rnd = Math.random, axis = "z" }) {
  const R = Math.ceil(r + 1);
  const put = (a, b, k, c) => (axis === "z" ? m.set(ox + a, oy + b, oz + k, c) : m.set(ox + a, oy + k, oz + b, c));
  for (let a = -R; a <= R; a++)
    for (let b = -R; b <= R; b++) {
      const d = Math.hypot(a + 0.5, b + 0.5), ang = Math.atan2(b + 0.5, a + 0.5);
      const tooth = Math.cos(ang * teeth) > 0.1;
      const outer = d <= r - 1.2 || (tooth && d <= r + 0.4);
      if (!outer) continue;
      const rim = d > r - 3.2, hub = d < Math.max(1.6, r * 0.28);
      const spoke = Math.abs(Math.sin((ang + 0.4) * spokes / 2)) < 0.22 + 0.4 / Math.max(1, d);
      if (!rim && !hub && !spoke && r > 4.5) continue;
      for (let k = 0; k < thick; k++) {
        const front = k === thick - 1;
        let c = hub ? (d < 1 ? C.iron[0] : lit) : d > r - 1.2 ? pick(dark, rnd()) : front && rim && d < r - 2.4 ? lit : pick(body, rnd());
        if (!front && !hub) c = pick(dark, rnd());
        put(a, b, k, c);
      }
    }
}

export function gearGeo(r, teeth, opts = {}) {
  const m = new Vox(1);
  gearVox(m, 0, 0, 0, { r, teeth, ...opts });
  const g = m.geometry(0.05);
  g.translate(0, 0, -(opts.thick ?? 2) / 2);
  return g;
}

export function bellVox(m, ox, oy, oz, ribbon, rnd) {
  for (let y = 0; y < 9; y++) {
    const rr = y < 2 ? 4.4 : y < 6 ? 3.6 - (y - 2) * 0.3 : 2.4 - (y - 6) * 0.5;
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const d = Math.hypot(x, z);
        if (d > rr || (y > 0 && d < rr - 1.6 && y < 7)) continue;
        const c = y === 0 ? C.brassDark[0] : y === 1 ? C.brassLit : y === 7 ? ribbon : pick(C.brass, rnd());
        m.set(ox + x, oy + y, oz + z, c);
      }
  }
  m.set(ox, oy + 9, oz, C.iron[0]);
  m.set(ox, oy + 10, oz, C.iron[1]);
  m.box(ox - 1, oy - 2, oz - 1, 2, 2, 2, C.iron[2]);
}

export function bellGeo(ribbon, rnd) {
  const m = new Vox(1);
  bellVox(m, 0, -10, 0, ribbon, rnd);
  return m.geometry(0.04);
}

export function handGeo(len, wide, tip) {
  const m = new Vox(0.5);
  const L = Math.round(len * 2), w = Math.round(wide * 2);
  for (let y = -3; y < L; y++) {
    const ww = y < 0 ? w : y > L - 6 ? Math.max(1, Math.round((L - y) * 0.6)) : y > L * 0.55 && y < L * 0.55 + 3 ? w + 2 : w;
    for (let x = -Math.floor(ww / 2); x < Math.ceil(ww / 2); x++) m.box(x, y, 0, 1, 1, 2, y > L - 6 || (y > L * 0.55 && y < L * 0.55 + 3) ? tip : C.hand);
  }
  m.box(-2, -2, 0, 4, 4, 3, C.brass[0]);
  m.box(-1, -1, 2, 2, 2, 1, C.brassLit);
  return m.geometry(0.02);
}

export function pigeonGeo() {
  const m = new Vox(0.5);
  for (let x = -5; x <= 5; x++)
    for (let y = 0; y <= 6; y++)
      for (let z = -3; z <= 3; z++) {
        const d = (x / 5.2) ** 2 + ((y - 3) / 3.2) ** 2 + (z / 3.2) ** 2;
        if (d > 1) continue;
        m.set(x, y, z, y < 2 ? C.white : pick(C.pigeon, Math.random()));
      }
  for (let x = 3; x <= 7; x++) for (let y = 4; y <= 8; y++) for (let z = -2; z <= 2; z++) if ((x - 5) ** 2 + (y - 6.5) ** 2 + z * z < 5.5) m.set(x, y, z, y < 6 ? C.pigeonNeck : C.pigeon[0]);
  m.box(8, 6, -1, 2, 1, 2, C.copper[0]);
  m.set(7, 7, 2, C.ink);
  m.set(7, 7, -3, C.ink);
  m.box(-8, 2, -2, 3, 2, 4, C.pigeon[1]);
  m.box(-2, 3, -4, 5, 3, 1, C.pigeon[1]);
  m.box(-2, 3, 4, 5, 3, 1, C.pigeon[1]);
  m.box(0, -2, -1, 1, 2, 1, C.copper[1]);
  m.box(0, -2, 1, 1, 2, 1, C.copper[1]);
  return m.geometry(0.05);
}

export function keyGeo() {
  const m = new Vox(0.5);
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) {
    const d = Math.hypot(x, y);
    if (d < 3.4 && d > 1.4) m.box(x, y + 8, 0, 1, 1, 2, C.brass[d > 2.6 ? 1 : 0]);
  }
  m.box(-1, -4, 0, 2, 9, 2, C.brass[0]);
  m.box(1, -4, 0, 2, 2, 2, C.brass[1]);
  m.box(1, -1, 0, 2, 1, 2, C.brass[1]);
  m.set(0, 8, 1, C.red);
  return m.geometry(0.03);
}

export function yarnGeo() {
  const m = new Vox(0.5);
  for (let x = -6; x <= 6; x++) for (let y = -6; y <= 6; y++) for (let z = -6; z <= 6; z++) {
    const d = Math.hypot(x, y, z);
    if (d > 5.8) continue;
    const band = Math.floor((x * 0.6 + y + z * 0.4 + 20) / 2) % 3;
    m.set(x, y, z, C.yarn[band]);
  }
  for (let i = 0; i < 6; i++) m.set(6 + i, -5 + (i > 3 ? 1 : 0), Math.round(Math.sin(i) * 1.5), C.yarn[1]);
  return m.geometry(0.04);
}

export function cuckooGeo() {
  const m = new Vox(0.5);
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 9; y++) for (let z = -5; z <= 6; z++) {
    const d = (x / 4.6) ** 2 + ((y - 4) / 4.4) ** 2 + ((z - 0.5) / 5) ** 2;
    if (d > 1) continue;
    m.set(x, y, z, y < 3 && z > 1 ? C.yellow : z > 4 && y > 3 && y < 7 ? C.red : pick([0x6aa0e0, 0x5a90d8], Math.random()));
  }
  for (let x = -3; x <= 3; x++) for (let y = 8; y <= 13; y++) for (let z = -2; z <= 4; z++) if (x * x / 9 + (y - 10.5) ** 2 / 7 + (z - 1) ** 2 / 9 < 1) m.set(x, y, z, 0x6aa0e0);
  m.box(-1, 10, 5, 2, 1, 3, C.brass[2]);
  m.box(-1, 9, 5, 2, 1, 2, C.brass[1]);
  m.box(-3, 11, 3, 1, 2, 1, C.ink);
  m.box(2, 11, 3, 1, 2, 1, C.ink);
  m.box(-1, 14, 0, 2, 2, 2, C.red);
  m.box(-6, 3, -3, 1, 4, 6, 0x4a80c8);
  m.box(5, 3, -3, 1, 4, 6, 0x4a80c8);
  m.box(-1, 2, -8, 2, 4, 3, 0x4a80c8);
  m.box(-5, -2, -1, 10, 2, 4, C.wood[0]);
  return m.geometry(0.03);
}

export function bubbleMaterial(uTime) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 p = position;
        p *= 1.0 + sin(uTime * 3.1 + p.y * 3.0) * 0.025 + sin(uTime * 2.3 + p.x * 4.0) * 0.02;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), vV));
        float rim = pow(f, 2.2);
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + f * 2.4 + vP.y * 0.8 + uTime * 0.25));
        vec3 col = mix(vec3(1.0, 0.96, 0.88), iri, 0.5) * (0.25 + rim * 1.3);
        float spot = smoothstep(0.86, 0.95, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.65))));
        col += vec3(1.0) * spot * 1.6;
        gl_FragColor = vec4(col, clamp(0.08 + rim * 0.7 + spot * 0.9, 0.0, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}
