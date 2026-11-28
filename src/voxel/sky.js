import * as THREE from "three";
import { VoxelModel } from "./mesher.js";

const D_SKY = 1500, D_STAR = 1420, D_AURORA = 1350, D_SHOOT = 1380, D_MOON = 1200, D_HALO = 1215;
const MOON_R = 12, MOON_V = 3;
const FAR_V = 4;
const WARM = 0xffc46a, PINK = 0xff8ccf, TEAL = 0x7ff0e0, HAZE = 0x3e3070;

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const lin = (hex) => new THREE.Color(hex);
const tintHex = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color(HAZE), k).getHex();

const TAIL = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;

function skyDome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uMoon: { value: new THREE.Vector2(-0.4, 0.215) },
      cTop: { value: lin(0x06051a) },
      cHigh: { value: lin(0x12123f) },
      cMid: { value: lin(0x2a2163) },
      cGlow: { value: lin(0x86508e) },
      cLow: { value: lin(0x3a2254) },
      cDeep: { value: lin(0x140c2a) },
      cMoon: { value: lin(0x9c8cff) },
      cNebA: { value: lin(0x7a52d8) },
      cNebB: { value: lin(0x2f9ab8) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uMoon;
      uniform vec3 cTop, cHigh, cMid, cGlow, cLow, cDeep, cMoon, cNebA, cNebB;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        vec2 q = d.xy / max(-d.z, 0.05);
        float v = q.y;
        vec3 col = cDeep;
        col = mix(col, cLow, smoothstep(-0.5, -0.22, v));
        col = mix(col, cGlow, smoothstep(-0.2, 0.05, v));
        col = mix(col, cMid, smoothstep(0.06, 0.17, v));
        col = mix(col, cHigh, smoothstep(0.15, 0.29, v));
        col = mix(col, cTop, smoothstep(0.27, 0.46, v));
        float bv = (v - 0.06) / 0.1;
        float band = exp(-bv * bv);
        col += cGlow * band * 0.22 * (0.85 + 0.15 * sin(q.x * 3.0 + uTime * 0.12));
        float md = length(q - uMoon);
        col += cMoon * (exp(-md * 10.0) * 0.32 + exp(-md * 3.2) * 0.1);
        float n = fbm(q * vec2(5.0, 9.0) + vec2(uTime * 0.004, 0.0));
        float n2 = fbm(q * vec2(9.0, 14.0) - vec2(0.0, uTime * 0.003) + 4.0);
        float neb = smoothstep(0.48, 0.86, n) * smoothstep(-0.05, 0.22, v);
        col += mix(cNebA, cNebB, n2) * neb * 0.16;
        col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
        gl_FragColor = vec4(col, 1.0);
        ${TAIL}
      }
    `,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(D_SKY, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function starField(r) {
  const N = 620, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N), phase = new Float32Array(N), kind = new Float32Array(N);
  const soft = [0xffffff, 0xdfe8ff, 0xcfd8ff, 0xe8dcff, 0xfff2dc].map(lin);
  const bright = [0xffb3e6, 0xffe08a, 0xa8ffe0, 0xc9b3ff, 0x9ad8ff].map(lin);
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    const u = (r() * 2 - 1) * 0.86, v = i < N * 0.2 ? 0.12 + r() * 0.36 : -0.5 + r() * 0.98;
    pos.set([u * D_STAR, v * D_STAR, -D_STAR], i * 3);
    const roll = r();
    if (roll < 0.075) {
      kind[i] = 1;
      size[i] = 8 + r() * 5;
      c.copy(bright[Math.floor(r() * bright.length)]).multiplyScalar(2.2 + r() * 0.8);
    } else if (roll < 0.22) {
      size[i] = 2.6 + r() * 1.2;
      c.copy(soft[Math.floor(r() * soft.length)]).multiplyScalar(1.05 + r() * 0.3);
    } else {
      size[i] = 1.5 + r() * 1.2;
      c.copy(soft[Math.floor(r() * soft.length)]).multiplyScalar(0.35 + r() * 0.45);
    }
    col.set([c.r, c.g, c.b], i * 3);
    phase[i] = r() * Math.PI * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("aColor", new THREE.BufferAttribute(col, 3));
  g.setAttribute("aSize", new THREE.BufferAttribute(size, 1));
  g.setAttribute("aPhase", new THREE.BufferAttribute(phase, 1));
  g.setAttribute("aKind", new THREE.BufferAttribute(kind, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uScale: { value: 1 } },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aPhase;
      attribute float aKind;
      uniform float uTime;
      uniform float uScale;
      varying vec3 vColor;
      varying float vKind;
      varying float vTw;
      void main() {
        float sp = 0.9 + fract(aPhase * 7.13) * 2.6;
        float tw = 0.62 + 0.38 * sin(uTime * sp + aPhase);
        tw *= 0.88 + 0.12 * sin(uTime * 5.3 + aPhase * 3.0);
        vTw = tw;
        vColor = aColor;
        vKind = aKind;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = aSize * uScale * (aKind > 0.5 ? 0.75 + 0.4 * tw : 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vKind;
      varying float vTw;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float a;
        if (vKind > 0.5) {
          float r = length(p);
          float spike = max(exp(-abs(p.x) * 16.0) * (1.0 - abs(p.y)), exp(-abs(p.y) * 16.0) * (1.0 - abs(p.x)));
          a = clamp(exp(-r * r * 20.0) + spike * 0.9 + exp(-r * r * 5.0) * 0.18, 0.0, 1.0);
        } else {
          a = 1.0 - smoothstep(0.5, 1.0, max(abs(p.x), abs(p.y)));
        }
        gl_FragColor = vec4(vColor * vTw, a * vTw);
        ${TAIL}
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const pts = new THREE.Points(g, mat);
  pts.frustumCulled = false;
  const buf = new THREE.Vector2();
  pts.onBeforeRender = (renderer) => {
    renderer.getDrawingBufferSize(buf);
    mat.uniforms.uScale.value = buf.y / 1000;
  };
  return pts;
}

function aurora() {
  const ribbons = [
    { u0: -0.9, u1: 0.42, v: 0.125, a: 0.03, f: 6.5, p: 0.4, h: 0.15, c0: 0x2fe8c8, c1: 0x6f9bff },
    { u0: -0.32, u1: 0.92, v: 0.17, a: 0.035, f: 5.2, p: 2.1, h: 0.13, c0: 0x8cffc4, c1: 0x46d6ff },
    { u0: -0.66, u1: 0.64, v: 0.235, a: 0.03, f: 4.4, p: 4.2, h: 0.2, c0: 0xc8a0ff, c1: 0xff9ee6 },
  ];
  const N = 96, pos = [], uv = [], rib = [], c0 = [], c1 = [], idx = [];
  ribbons.forEach((b, k) => {
    const base = pos.length / 3, A = lin(b.c0), B = lin(b.c1);
    for (let i = 0; i <= N; i++) {
      const s = i / N, u = b.u0 + (b.u1 - b.u0) * s, vb = b.v + b.a * Math.sin(u * b.f + b.p), vt = vb + b.h * (0.82 + 0.18 * Math.sin(u * 11 + b.p * 2));
      pos.push(u * D_AURORA, vb * D_AURORA, -D_AURORA, (u + 0.015 * Math.sin(u * 7 + b.p)) * D_AURORA, vt * D_AURORA, -D_AURORA);
      uv.push(s, 0, s, 1);
      rib.push(k, k);
      c0.push(A.r, A.g, A.b, A.r, A.g, A.b);
      c1.push(B.r, B.g, B.b, B.r, B.g, B.b);
      if (i < N) {
        const j = base + i * 2;
        idx.push(j, j + 2, j + 1, j + 1, j + 2, j + 3);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aRib", new THREE.Float32BufferAttribute(rib, 1));
  g.setAttribute("aC0", new THREE.Float32BufferAttribute(c0, 3));
  g.setAttribute("aC1", new THREE.Float32BufferAttribute(c1, 3));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uStrength: { value: 0.55 } },
    vertexShader: `
      attribute float aRib;
      attribute vec3 aC0;
      attribute vec3 aC1;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vC0;
      varying vec3 vC1;
      varying float vRib;
      void main() {
        vUv = uv;
        vC0 = aC0;
        vC1 = aC1;
        vRib = aRib;
        vec3 p = position;
        float w = sin(uv.x * 8.0 + uTime * 0.32 + aRib * 2.3) * 0.6 + sin(uv.x * 19.0 - uTime * 0.55 + aRib * 1.3) * 0.4;
        p.y += w * 16.0 * (0.4 + uv.y);
        p.x += sin(uv.x * 4.0 + uTime * 0.18 + aRib) * 14.0 * uv.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uStrength;
      varying vec2 vUv;
      varying vec3 vC0;
      varying vec3 vC1;
      varying float vRib;
      void main() {
        float x = vUv.x, y = vUv.y;
        float r1 = sin(x * 90.0 + uTime * 0.5 + sin(x * 13.0 - uTime * 0.3 + vRib) * 3.0) * 0.5 + 0.5;
        float r2 = sin(x * 37.0 - uTime * 0.8 + vRib * 4.0) * 0.5 + 0.5;
        float rays = 0.35 + 0.65 * r1 * (0.5 + 0.5 * r2);
        float body = smoothstep(0.0, 0.1, y) * pow(1.0 - y, 1.8);
        float ends = smoothstep(0.0, 0.2, x) * (1.0 - smoothstep(0.8, 1.0, x));
        float pulse = 0.7 + 0.3 * sin(uTime * 0.4 + vRib * 2.1 + x * 5.0);
        float a = clamp(body * ends * rays * pulse * uStrength, 0.0, 1.0);
        vec3 col = mix(vC0, vC1, smoothstep(0.1, 0.9, y)) * (1.0 + 0.5 * exp(-y * 12.0));
        gl_FragColor = vec4(col, a);
        ${TAIL}
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  return m;
}

function moonModel() {
  const m = new VoxelModel(MOON_V), R = MOON_R;
  const L = new THREE.Vector3(-0.5, 0.55, 0.67).normalize();
  const craters = [[-4, 3, 2.6], [3, -4, 3.2], [5, 4, 1.8], [-2, -7, 1.6], [-7, -2, 1.5], [1, 1, 1.2], [7, -2, 1.3]];
  const tones = [0x9a9ad4, 0xbcbde8, 0xd9daf5, 0xf2f0ff];
  for (let x = -R; x <= R; x++)
    for (let y = -R; y <= R; y++) {
      const d2 = x * x + y * y;
      if (d2 > (R + 0.4) ** 2) continue;
      const nx = x / R, ny = y / R, nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lam = nx * L.x + ny * L.y + nz * L.z;
      let t = lam > 0.78 ? 3 : lam > 0.5 ? 2 : lam > 0.2 ? 1 : 0;
      for (const [cx, cy, cr] of craters) {
        const dx = x - cx, dy = y - cy, dd = Math.hypot(dx, dy);
        if (dd < cr) t = (dx * L.x + dy * L.y) / cr < -0.35 ? Math.min(3, t + 1) : Math.max(0, t - 1);
      }
      let hex = tones[t];
      if (Math.sqrt(d2) > R - 1.1 && lam > 0.15) hex = 0xffffff;
      const h = Math.floor(Math.sqrt(Math.max(0, R * R - d2)) * 0.5);
      for (let z = 0; z <= h; z++) m.set(x, y, z, hex);
    }
  const g = m.geometry(0.04);
  g.translate(-MOON_V / 2, -MOON_V / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  mat.color.setScalar(1.12);
  return new THREE.Mesh(g, mat);
}

function haloSprite() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d"), grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,246,255,1)");
  grad.addColorStop(0.27, "rgba(240,232,255,0.9)");
  grad.addColorStop(0.31, "rgba(214,200,255,0.55)");
  grad.addColorStop(0.4, "rgba(176,156,255,0.24)");
  grad.addColorStop(0.58, "rgba(138,116,240,0.09)");
  grad.addColorStop(0.8, "rgba(110,90,210,0.03)");
  grad.addColorStop(1, "rgba(100,80,200,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
  s.userData.size = MOON_R * MOON_V * 2 * 3.4;
  s.scale.setScalar(s.userData.size);
  return s;
}

function shootingStar() {
  const pos = new Float32Array(12);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  g.setAttribute("aT", new THREE.Float32BufferAttribute([0, 0, 1, 1], 1));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uAlpha: { value: 0 }, uTail: { value: lin(0xb49cff) }, uHead: { value: lin(0xfff6dc) } },
    vertexShader: `
      attribute float aT;
      varying float vT;
      void main() {
        vT = aT;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uAlpha;
      uniform vec3 uTail;
      uniform vec3 uHead;
      varying float vT;
      void main() {
        vec3 col = mix(uTail, uHead, vT) * (0.6 + 3.2 * pow(vT, 6.0));
        gl_FragColor = vec4(col, pow(vT, 1.6) * uAlpha);
        ${TAIL}
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const m = new THREE.Mesh(g, mat);
  m.frustumCulled = false;
  m.visible = false;
  return m;
}

function farIsle(body, light, o, r) {
  const { gx, gy, gz, rad, haze } = o, t = (hex) => tintHex(hex, haze);
  const top = t(0x2c2654), rim = t(0x3d346e), side = t(0x221a42), deep = t(0x170f2c), wall = t(0x3a2f60), cap = t(0x4c2656), leaf = t(0x1c2a48);
  const depth = Math.round(rad * 1.5);
  for (let y = 0; y >= -depth; y--) {
    const k = rad * (1 + y / (rad * 1.65));
    for (let x = -rad; x <= rad; x++)
      for (let z = -rad; z <= rad; z++) {
        const kk = k + r() * 0.9 - 0.3, d2 = x * x + z * z;
        if (d2 > kk * kk) continue;
        const c = y === 0 ? (d2 > (kk - 1.3) ** 2 && x + z < 0 ? rim : top) : y < -depth * 0.55 ? deep : side;
        body.set(gx + x, gy + y, gz + z, c);
      }
  }
  const lit = (x, y, z, c) => {
    body.set(x, y, z, null);
    light.set(x, y, z, c);
  };
  for (const [type, fx, fz, a] of o.feats) {
    const x = gx + fx, z = gz + fz, y = gy + 1;
    if (type === "house") {
      body.box(x - 1, y, z - 1, 3, 3, 3, wall);
      lit(x, y + 1, z + 1, WARM);
      for (let dy = 0; dy < 3; dy++) {
        const cr = 3 - dy;
        for (let i = -cr; i <= cr; i++) for (let j = -cr; j <= cr; j++) if (i * i + j * j <= cr * cr + 1) body.set(x + i, y + 3 + dy, z + j, cap);
      }
      light.set(x + 2, y + 4, z + 1, PINK);
    } else if (type === "tower") {
      body.box(x, y, z, 2, a, 2, wall);
      lit(x, y + 1, z + 1, WARM);
      lit(x + 1, y + a - 2, z + 1, WARM);
      body.box(x - 1, y + a, z - 1, 4, 1, 4, cap);
      body.box(x, y + a + 1, z, 2, 1, 2, cap);
      light.set(x, y + a + 2, z, PINK);
    } else if (type === "pine") {
      body.set(x, y, z, deep);
      for (let i = 0; i < a; i++) {
        const cr = Math.max(0, Math.round((a - i - 1) * 0.45));
        body.box(x - cr, y + 1 + i, z - cr, cr * 2 + 1, 1, cr * 2 + 1, leaf);
      }
    } else if (type === "lamp") {
      body.set(x, y, z, deep);
      light.set(x, y + 1, z, a);
    } else if (type === "crystal") {
      for (let i = 0; i < a; i++) light.set(x, y + i, z, i === a - 1 ? 0xd8fff8 : TEAL);
    }
  }
  if (o.drip) {
    body.set(gx, gy - depth - 1, gz, deep);
    light.set(gx, gy - depth - 2, gz, TEAL);
  }
}

const ISLES = [
  { u: -0.47, v: 0.06, z: -480, rad: 9, drip: true, feats: [["house", -2, 0], ["pine", 3, -3, 5], ["pine", 4, 1, 4], ["lamp", -5, 3, WARM], ["lamp", 5, 4, PINK]] },
  { u: -0.05, v: 0.135, z: -640, rad: 6, feats: [["tower", 0, -1, 6], ["lamp", -3, 2, TEAL]] },
  { u: 0.07, v: 0.205, z: -700, rad: 11, drip: true, feats: [["house", -4, 0], ["house", 4, -3], ["pine", 7, 2, 5], ["pine", 0, 5, 3], ["crystal", -7, -3, 3], ["lamp", 2, 3, WARM], ["lamp", -2, 5, PINK]] },
  { u: 0.36, v: 0.16, z: -520, rad: 8, feats: [["pine", -3, -2, 5], ["pine", 0, -4, 6], ["pine", 3, -1, 4], ["lamp", -4, 3, WARM], ["crystal", 3, 4, 3]] },
  { u: 0.5, v: 0.03, z: -420, rad: 6, feats: [["house", 0, 0], ["lamp", 3, 2, TEAL]] },
  { u: -0.62, v: -0.12, z: -430, rad: 6, drip: true, feats: [["crystal", 0, 0, 4], ["pine", -2, 2, 3]] },
  { u: 0.24, v: 0.265, z: -690, rad: 4, feats: [["lamp", 0, 0, PINK]] },
  { u: -0.3, v: 0.275, z: -600, rad: 3, feats: [["crystal", 0, 0, 2]] },
  { u: 0.12, v: 0.37, z: -700, rad: 6, drip: true, feats: [["tower", 0, 0, 5]] },
];

const CLOUDS = [
  [0.11, -400, 1.15, 3.0],
  [0.2, -460, 1.0, 2.2],
  [0.15, -380, 0.85, 4.0],
  [0.25, -440, 1.3, 2.6],
  [0.06, -420, 1.05, 3.4],
];

function cloudGeometry() {
  const m = new VoxelModel(6);
  for (const [cx, cy, rad] of [[0, 0, 3.2], [4, 0.5, 2.6], [-4, 0, 2.4], [1.5, 1.5, 2.2], [7, 0, 1.8], [-7, -0.5, 1.6]])
    for (let x = -4; x <= 4; x++)
      for (let y = -3; y <= 3; y++)
        for (let z = -3; z <= 3; z++)
          if (x * x + y * y * 2.2 + z * z * 1.4 <= rad * rad) m.set(Math.round(cx) + x, Math.round(cy) + y, z, y > 0 ? 0x5d5296 : 0x3d3470);
  const g = m.geometry(0.05);
  g.center();
  return g;
}

/**
 * @param {THREE.Scene} scene
 * @param {THREE.PerspectiveCamera} camera
 * @returns {(dt: number, t: number) => void}
 */
export function addSky(scene, camera) {
  const r = rng(4242);
  const root = new THREE.Group(), dome = new THREE.Group(), far = new THREE.Group();
  root.name = "sky";
  root.add(dome, far);
  scene.add(root);
  scene.background = new THREE.Color(0x0b0a22);

  const sky = skyDome(), stars = starField(r), aur = aurora(), moon = moonModel(), halo = haloSprite(), shoot = shootingStar();
  for (const o of [stars, aur, halo, shoot]) o.renderOrder = -5;
  dome.add(sky, stars, aur, moon, halo, shoot);

  const cam = camera.position.clone();
  const F = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
  const U = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
  const R = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
  const ray = new THREE.Vector3();
  const atZ = (u, v, z, out) => {
    ray.copy(F).addScaledVector(R, u).addScaledVector(U, v);
    return out.copy(cam).addScaledVector(ray, (z - cam.z) / ray.z);
  };

  const body = new VoxelModel(FAR_V), light = new VoxelModel(FAR_V), p = new THREE.Vector3();
  ISLES.forEach((o, i) => {
    atZ(o.u, o.v, o.z, p);
    farIsle(body, light, { ...o, gx: Math.round(p.x / FAR_V), gy: Math.round(p.y / FAR_V), gz: Math.round(p.z / FAR_V), haze: Math.min(0.45, ((-o.z - 400) / 300) * 0.4) }, rng(900 + i * 37));
  });
  const isles = new THREE.Mesh(body.geometry(0.05), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  const lightMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  const lamps = new THREE.Mesh(light.geometry(0), lightMat);
  far.add(isles, lamps);

  const cloudMesh = new THREE.InstancedMesh(cloudGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.4, depthWrite: false, fog: false }), CLOUDS.length);
  cloudMesh.frustumCulled = false;
  const clouds = CLOUDS.map(([v, z, s, speed]) => {
    atZ(0, v, z, p);
    return { x: -650 + r() * 1550, y: p.y, z: p.z, s, speed };
  });
  far.add(cloudMesh);

  const mtx = new THREE.Matrix4(), q = new THREE.Vector3(), zAxis = new THREE.Vector3(0, 0, 1);
  const haloBase = halo.userData.size;
  let lastFov = -1, lastAspect = -1;
  const placeMoon = () => {
    lastFov = camera.fov;
    lastAspect = camera.aspect;
    const th = Math.tan((camera.fov * Math.PI) / 360), hw = th * camera.aspect;
    let u, v;
    if (camera.aspect < 1.4) {
      u = -0.5 * hw;
      v = 0.78 * th;
    } else {
      u = Math.max(-0.4, -0.8 * hw);
      v = Math.min(th - 0.04, 0.215 + (0.4 + u) * 0.6);
    }
    moon.position.set(u * D_MOON, v * D_MOON, -D_MOON);
    q.copy(moon.position).negate().normalize();
    moon.quaternion.setFromUnitVectors(zAxis, q);
    halo.position.set(u * D_HALO, v * D_HALO, -D_HALO);
    sky.material.uniforms.uMoon.value.set(u, v);
  };

  const sPos = shoot.geometry.attributes.position, sArr = sPos.array, sU = shoot.material.uniforms;
  const ss = { age: -1, next: 3 + r() * 4, u: 0, v: 0, du: 0, dv: 0, speed: 0, life: 1 };
  const put = (i, u, v) => {
    sArr[i * 3] = u * D_SHOOT;
    sArr[i * 3 + 1] = v * D_SHOOT;
    sArr[i * 3 + 2] = -D_SHOOT;
  };
  const spawn = () => {
    const dir = r() < 0.5 ? -1 : 1, ang = 0.3 + r() * 0.45;
    ss.u = -0.3 + r() * 0.65;
    ss.v = 0.17 + r() * 0.11;
    ss.du = Math.cos(ang) * dir;
    ss.dv = -Math.sin(ang);
    ss.speed = 0.38 + r() * 0.18;
    ss.life = 0.8 + r() * 0.45;
    ss.age = 0;
    shoot.visible = true;
  };

  return function update(dt, t) {
    dome.position.copy(camera.position);
    dome.quaternion.copy(camera.quaternion);
    if (camera.fov !== lastFov || camera.aspect !== lastAspect) placeMoon();

    sky.material.uniforms.uTime.value = t;
    stars.material.uniforms.uTime.value = t;
    aur.material.uniforms.uTime.value = t;
    halo.scale.setScalar(haloBase * (1 + 0.035 * Math.sin(t * 0.8)));
    lightMat.color.setScalar(1.45 + 0.25 * Math.sin(t * 1.7));

    for (let i = 0; i < clouds.length; i++) {
      const c = clouds[i];
      c.x += c.speed * dt;
      if (c.x > 900) c.x = -650;
      mtx.makeScale(c.s, c.s * 0.8, c.s).setPosition(c.x, c.y, c.z);
      cloudMesh.setMatrixAt(i, mtx);
    }
    cloudMesh.instanceMatrix.needsUpdate = true;

    if (ss.age < 0) {
      ss.next -= dt;
      if (ss.next <= 0) spawn();
    }
    if (ss.age >= 0) {
      ss.age += dt;
      const k = ss.age / ss.life;
      if (k >= 1) {
        ss.age = -1;
        ss.next = 6 + r() * 6;
        shoot.visible = false;
      } else {
        const hu = ss.u + ss.du * ss.speed * ss.age, hv = ss.v + ss.dv * ss.speed * ss.age;
        const len = Math.min(ss.age * ss.speed, 0.11) * (1 - k * 0.5), w = 0.0024, pu = -ss.dv * w, pv = ss.du * w;
        const tu = hu - ss.du * len, tv = hv - ss.dv * len;
        put(0, tu + pu * 0.15, tv + pv * 0.15);
        put(1, tu - pu * 0.15, tv - pv * 0.15);
        put(2, hu + pu, hv + pv);
        put(3, hu - pu, hv - pv);
        sPos.needsUpdate = true;
        sU.uAlpha.value = Math.min(1, k * 6) * Math.pow(1 - k, 1.4);
      }
    }
  };
}
