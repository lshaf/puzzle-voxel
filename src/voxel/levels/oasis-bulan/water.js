import * as THREE from "three";
import { POND, POOL, ISLET, CHANNEL, FOUNT, inEllipse } from "./layout.js";
import { RIM } from "./ruins.js";
import { C } from "./palette.js";

export const uTime = { value: 0 };
export const uGlow = { value: 0 };
export const uLumi = { value: new THREE.Vector3() };
export const uBright = { value: 0 };

const lin = (hex) => new THREE.Color(hex);

const VS = `
  attribute float along;
  varying vec3 vW, vC;
  varying float vA;
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    vC = color;
    vA = along;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const FS = `
  uniform float uTime, uGlow, uFlow, uBright;
  uniform vec3 uLumi, cGlint, cGlow;
  varying vec3 vW, vC;
  varying float vA;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  void main() {
    if (vA > uFlow) discard;
    float s = (vW.x * 0.7 + vW.z * 0.5) * 0.05 - uTime * 0.07;
    float band = pow(0.5 + 0.5 * sin(s * 6.2832), 16.0) * 0.22 + pow(0.5 + 0.5 * sin(s * 15.0 + 1.3 + vW.x * 0.02), 30.0) * 0.12;
    vec2 cell = floor(vW.xz * 0.8);
    float tw = step(0.975, hash(cell)) * pow(0.5 + 0.5 * sin(uTime * 2.4 + hash(cell + 3.0) * 40.0), 10.0);
    float streak = smoothstep(9.0, 0.0, abs(vW.x - 46.0 + (vW.z - 100.0) * 0.32)) * (0.5 + 0.5 * sin(vW.z * 1.3 - uTime * 1.6 + sin(vW.x * 0.7) * 2.0));
    float front = smoothstep(0.06, 0.0, uFlow - vA) * step(uFlow, 0.999);
    float d = length(vW.xz - uLumi.xz);
    vec3 col = vC * (1.0 + uBright * 0.8);
    col += cGlint * (band + tw * 1.4 + streak * 0.28 + front * 0.9);
    col += cGlow * uGlow * exp(-d * d / 500.0) * 0.6;
    col += vec3(0.25, 0.7, 0.8) * uBright * (0.15 + band);
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function material(flow) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime, uGlow, uLumi, uBright, uFlow: { value: flow }, cGlint: { value: lin(0xbfeaff) }, cGlow: { value: lin(0xffd890) } },
    vertexShader: VS,
    fragmentShader: FS,
    vertexColors: true,
  });
}

function quads(list) {
  const P = [], Cl = [], A = [], I = [];
  for (const [x0, z0, x1, z1, y, c0, c1, a0, a1] of list) {
    const b = P.length / 3;
    P.push(x0, y, z0, x1, y, z0, x0, y, z1, x1, y, z1);
    for (const c of [c0, c1, c0, c1]) Cl.push(c.r, c.g, c.b);
    A.push(a0, a1 ?? a0, a0, a1 ?? a0);
    I.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(Cl, 3));
  g.setAttribute("along", new THREE.Float32BufferAttribute(A, 1));
  g.setIndex(I);
  g.computeBoundingSphere();
  return g;
}

const isle = { x: ISLET.x, z: ISLET.z, rx: ISLET.r - 0.5, rz: ISLET.r * 0.8 - 0.5 };

export function pondMesh() {
  const deep = lin(C.water[0]), mid = lin(C.water[2]), shore = lin(C.waterShore), list = [], c = new THREE.Color();
  for (const o of [POND, POOL])
    for (let x = Math.floor(o.x - o.rx) - 2; x < o.x + o.rx + 2; x += 2)
      for (let z = Math.floor(o.z - o.rz) - 2; z < o.z + o.rz + 2; z += 2) {
        const cx = x + 1, cz = z + 1;
        if (!inEllipse(o, cx, cz, 1.2) || inEllipse(isle, cx, cz)) continue;
        const e = Math.sqrt(((cx - o.x) / o.rx) ** 2 + ((cz - o.z) / o.rz) ** 2), ie = Math.hypot((cx - ISLET.x) / ISLET.r, (cz - ISLET.z) / (ISLET.r * 0.8));
        const k = Math.min(1, Math.max(0, (e - 0.55) / 0.5)) + (o === POND ? Math.max(0, 1.4 - ie) * 0.6 : 0);
        c.copy(deep).lerp(mid, Math.min(1, k * 1.4)).lerp(shore, Math.max(0, k - 0.75) * 2.4);
        const c1 = c.clone();
        list.push([x, z, x + 2, z + 2, 0, c1, c1, 0]);
      }
  const m = new THREE.Mesh(quads(list), material(2));
  m.position.y = -1.3;
  m.castShadow = m.receiveShadow = false;
  return m;
}

export function channelMesh() {
  const list = [], c = lin(C.water[2]), c2 = lin(C.water[1]);
  let total = 0;
  for (let i = 0; i < CHANNEL.length - 1; i++) total += Math.hypot(CHANNEL[i + 1][0] - CHANNEL[i][0], CHANNEL[i + 1][1] - CHANNEL[i][1]);
  let acc = 0;
  const W = 2.6;
  const P = [], Cl = [], A = [], I = [];
  for (let i = 0; i < CHANNEL.length - 1; i++) {
    const [ax, az] = CHANNEL[i], [bx, bz] = CHANNEL[i + 1], L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L, nx = -dz * W, nz = dx * W;
    const steps = Math.ceil(L / 2);
    for (let s = 0; s < steps; s++) {
      const k0 = s / steps, k1 = (s + 1) / steps, x0 = ax + (bx - ax) * k0, z0 = az + (bz - az) * k0, x1 = ax + (bx - ax) * k1, z1 = az + (bz - az) * k1;
      const a0 = (acc + L * k0) / total, a1 = (acc + L * k1) / total, b = P.length / 3, cc = s & 1 ? c : c2;
      P.push(x0 + nx, 0, z0 + nz, x0 - nx, 0, z0 - nz, x1 + nx, 0, z1 + nz, x1 - nx, 0, z1 - nz);
      for (let q = 0; q < 4; q++) Cl.push(cc.r, cc.g, cc.b);
      A.push(a0, a0, a1, a1);
      I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
    }
    acc += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(Cl, 3));
  g.setAttribute("along", new THREE.Float32BufferAttribute(A, 1));
  g.setIndex(I);
  g.computeBoundingSphere();
  const mat = material(0), m = new THREE.Mesh(g, mat);
  m.position.y = -0.9;
  m.renderOrder = 1;
  return { mesh: m, flow: mat.uniforms.uFlow };
}

export function basinMesh() {
  const list = [], deep = lin(C.water[1]), mid = lin(C.water[3]), c = new THREE.Color(), R = RIM - 1.4;
  for (let x = -R - 1; x < R + 1; x += 1)
    for (let z = -R - 1; z < R + 1; z += 1) {
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d > R || d < 2.4) continue;
      c.copy(deep).lerp(mid, d / R);
      const cc = c.clone();
      list.push([x, z, x + 1, z + 1, 0, cc, cc, 0]);
    }
  const m = new THREE.Mesh(quads(list), material(2));
  m.position.set(FOUNT.x, 1.1, FOUNT.z);
  return m;
}

const BGEO = new THREE.IcosahedronGeometry(1, 3);
let bmat = null;
export function bubbleMaterial() {
  if (bmat) return bmat;
  bmat = new THREE.ShaderMaterial({
    uniforms: { uTime },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 p = position;
        p *= 1.0 + sin(uTime * 3.1 + p.y * 3.0) * 0.03 + sin(uTime * 2.3 + p.x * 4.0) * 0.02;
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
        vec3 col = mix(vec3(0.9, 0.97, 1.0), iri, 0.5) * (0.25 + rim * 1.3);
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
  return bmat;
}

export function bubbleShell() {
  const m = new THREE.Mesh(BGEO, bubbleMaterial());
  m.renderOrder = 6;
  m.castShadow = m.receiveShadow = false;
  return m;
}

export function waterBlob() {
  const g = new THREE.IcosahedronGeometry(1, 1), n = g.attributes.position.count, col = new Float32Array(n * 3), a = lin(C.turq[0]), b = lin(0xbff8ff);
  for (let i = 0; i < n; i++) {
    const y = g.attributes.position.getY(i), c = a.clone().lerp(b, Math.max(0, y));
    col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.color.setScalar(1.3);
  const m = new THREE.Mesh(g, mat);
  m.castShadow = m.receiveShadow = false;
  return m;
}
