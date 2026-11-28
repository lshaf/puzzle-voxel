import * as THREE from "three";
import { P } from "./layout.js";

export const HOLD = 26;

const BANKS = [
  { id: "A", cx: 62, cz: 98, rx: 32, rz: 22, y1: 16, n: 30, s: [13, 21], op: 0.34, flat: 0.62 },
  { id: "D", cx: P.DEEP[0], cz: P.DEEP[1], rx: 32, rz: 30, y1: 28, n: 50, s: [16, 26], op: 0.5, flat: 0.72 },
  { id: "C", cx: 194, cz: 78, rx: 38, rz: 32, y1: 16, n: 34, s: [13, 21], op: 0.34, flat: 0.62 },
  { id: "LOW", cx: 120, cz: 90, rx: 116, rz: 70, y1: 2, n: 24, s: [26, 38], op: 0.13, flat: 0.22, low: true },
  { id: "EDGE", cx: 120, cz: 6, rx: 128, rz: 10, y1: 22, n: 12, s: [22, 34], op: 0.26, flat: 0.6, edge: true },
];

const col = (h) => new THREE.Color(h);

function material() {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSun: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() },
      cLow: { value: col(0x7a5f8e) },
      cHigh: { value: col(0xf0b49a) },
      cSun: { value: col(0xffa060) },
      cShade: { value: col(0x4a3a66) },
      cGlow: { value: col(0xffd896) },
      cLamp: { value: col(0x7affd0) },
      uLumi: { value: new THREE.Vector3(0, -100, 0) },
      uGlow: { value: 0 },
      uWarm: { value: 0 },
      uLamp: { value: [new THREE.Vector4(0, -200, 0, 0), new THREE.Vector4(0, -200, 0, 0)] },
    },
    vertexShader: `
      attribute float aOp;
      varying vec3 vW, vL, vN;
      varying float vOp;
      void main() {
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vL = position;
        vN = normal;
        vOp = aOp;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform vec3 uSun, cLow, cHigh, cSun, cShade, cGlow, cLamp, uLumi;
      uniform float uGlow, uWarm;
      uniform vec4 uLamp[2];
      varying vec3 vW, vL, vN;
      varying float vOp;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        vec3 a = abs(vN);
        vec2 f = a.x > 0.5 ? vL.yz : a.y > 0.5 ? vL.xz : vL.xy;
        float r = floor(length(f) * 2.0 * 6.0) / 6.0;
        float edge = 1.0 - smoothstep(0.4, 1.25, r);
        float n = hash(floor(vW * 0.4));
        float facing = abs(dot(vN, normalize(cameraPosition - vW)));
        float alpha = vOp * edge * (0.78 + 0.22 * n) * smoothstep(0.05, 0.45, facing);
        float h = clamp(vW.y / 30.0, 0.0, 1.0);
        vec3 c = mix(cLow, cHigh, h * 0.8 + 0.2 * vN.y);
        c += cSun * max(dot(vN, uSun), 0.0) * 0.34;
        c = mix(c, cShade, max(-vN.y, 0.0) * 0.55);
        float dl = distance(vW, uLumi);
        float g = uGlow * exp(-dl * dl / 1300.0);
        c += cGlow * g * 0.85;
        alpha *= 1.0 + g * 0.35;
        for (int i = 0; i < 2; i++) {
          float d = distance(vW, uLamp[i].xyz);
          c += cLamp * uLamp[i].w * exp(-d * d / 700.0) * 0.6;
        }
        c = mix(c, c * vec3(1.18, 1.0, 0.86) + vec3(0.06, 0.03, 0.0), uWarm);
        gl_FragColor = vec4(c, clamp(alpha, 0.0, 0.92));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
}

export function createFog(root, r) {
  const N = BANKS.reduce((a, b) => a + b.n, 0);
  const geo = new THREE.BoxGeometry(1, 1, 1), mat = material();
  const opA = new THREE.InstancedBufferAttribute(new Float32Array(N), 1);
  opA.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("aOp", opA);
  const mesh = new THREE.InstancedMesh(geo, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 5;
  root.add(mesh);

  const hx = new Float32Array(N), hy = new Float32Array(N), hz = new Float32Array(N);
  const ox = new Float32Array(N), oz = new Float32Array(N), oy = new Float32Array(N), vx = new Float32Array(N), vz = new Float32Array(N), vy = new Float32Array(N);
  const dx = new Float32Array(N), dz = new Float32Array(N), sz = new Float32Array(N), op = new Float32Array(N), ph = new Float32Array(N), fy = new Float32Array(N);
  const bi = new Uint8Array(N);
  const banks = {};
  let k = 0;
  BANKS.forEach((B, b) => {
    const bank = { ...B, i0: k, clear: 0, target: 0, hold: 0, anchored: false, cleared: false };
    banks[B.id] = bank;
    for (let i = 0; i < B.n; i++, k++) {
      let x, z, d;
      if (B.edge) {
        x = B.cx + (r() - 0.5) * 2 * B.rx;
        z = B.cz + (r() - 0.5) * 2 * B.rz;
        d = 0.5;
      } else {
        const a = r() * 6.283;
        d = B.low ? Math.sqrt(r()) : Math.pow(r(), 0.7);
        x = B.cx + Math.cos(a) * d * B.rx;
        z = B.cz + Math.sin(a) * d * B.rz;
      }
      const s = B.s[0] + r() * (B.s[1] - B.s[0]);
      hx[k] = x;
      hz[k] = z;
      hy[k] = B.low ? 1.5 + r() * B.y1 : s * B.flat * 0.35 + r() * B.y1 * (1 - d * 0.6);
      sz[k] = s * (1 - d * 0.25);
      fy[k] = B.flat;
      op[k] = B.op * (1 - d * d * 0.45);
      ph[k] = r() * 6.283;
      bi[k] = b;
    }
  });
  const list = BANKS.map((B) => banks[B.id]);
  const m4 = new THREE.Matrix4();
  let lift = 0;

  function blow(id, fx, fz, power = 1) {
    const B = banks[id];
    if (!B) return;
    B.target = 1;
    B.hold = HOLD;
    B.cleared = true;
    for (let i = B.i0; i < B.i0 + B.n; i++) {
      const rx = hx[i] - B.cx, rz = hz[i] - B.cz, rl = Math.hypot(rx, rz) || 1, kk = 0.7 + Math.random() * 0.6;
      vx[i] += (fx * 62 * kk + (rx / rl) * 26) * power;
      vz[i] += (fz * 62 * kk + (rz / rl) * 26) * power;
      vy[i] += (6 + Math.random() * 10) * power;
    }
  }

  function puff(x, z, fx, fz, range = 70, power = 1) {
    for (let i = 0; i < N; i++) {
      const px = hx[i] + ox[i] - x, pz = hz[i] + oz[i] - z, d = Math.hypot(px, pz);
      if (d > range) continue;
      const dot = d > 0.01 ? (px * fx + pz * fz) / d : 1;
      if (dot < 0.15 && d > 14) continue;
      const f = (1 - d / range) * power * (0.6 + dot * 0.6);
      vx[i] += (fx * 46 + (px / (d || 1)) * 12) * f;
      vz[i] += (fz * 46 + (pz / (d || 1)) * 12) * f;
      vy[i] += 4 * f;
    }
  }

  function anchor(id) {
    const B = banks[id];
    B.anchored = true;
    B.target = 1;
    B.hold = HOLD;
  }

  function release(id) {
    const B = banks[id];
    B.target = 1;
    B.hold = Math.max(B.hold, HOLD);
  }

  const isClear = (id) => banks[id].clear > 0.55;
  const inBank = (id, x, z, pad = 0) => {
    const B = banks[id];
    return ((x - B.cx) / (B.rx + pad)) ** 2 + ((z - B.cz) / (B.rz + pad)) ** 2 < 1;
  };

  function update(dt, t, lumi, glowK, peb) {
    for (const B of list) {
      if (!B.anchored && B.target > 0) {
        B.hold -= dt;
        if (B.hold <= 0) B.target = 0;
      }
      B.clear = B.target > B.clear ? Math.min(1, B.clear + dt * 1.5) : Math.max(0, B.clear - dt * 0.11);
    }
    const drag = Math.pow(0.965, dt * 60), lx = lumi.x, lz = lumi.y, lr = 12 + glowK * 5, lr2 = lr * lr;
    const px = peb ? peb.x : -999, pz = peb ? peb.y : -999;
    const arr = opA.array, lk = Math.min(1, dt * 3);
    for (let i = 0; i < N; i++) {
      const B = list[bi[i]], c = B.clear, spring = (1 - c) * (1 - c) * 0.55;
      vx[i] += -ox[i] * spring * dt;
      vz[i] += -oz[i] * spring * dt;
      vy[i] += -oy[i] * spring * 1.6 * dt;
      if (c > 0.3) {
        const rx = hx[i] - B.cx, rz = hz[i] - B.cz, rl = Math.hypot(rx, rz) || 1;
        vx[i] += (rx / rl) * c * 2.5 * dt;
        vz[i] += (rz / rl) * c * 2.5 * dt;
      }
      vx[i] *= drag;
      vz[i] *= drag;
      vy[i] *= drag;
      ox[i] += vx[i] * dt;
      oz[i] += vz[i] * dt;
      oy[i] += vy[i] * dt;
      const x0 = hx[i] + ox[i] + Math.sin(t * 0.11 + ph[i]) * 5, z0 = hz[i] + oz[i] + Math.cos(t * 0.09 + ph[i] * 1.3) * 2.5;
      let tx = 0, tz = 0;
      const ax = x0 - lx, az = z0 - lz, ad = ax * ax + az * az;
      if (ad < lr2) {
        const d = Math.sqrt(ad) || 1, f = (lr - d) / d;
        tx += ax * f;
        tz += az * f;
      }
      const bx = x0 - px, bz = z0 - pz, bd = bx * bx + bz * bz;
      if (bd < 196) {
        const d = Math.sqrt(bd) || 1, f = ((14 - d) / d) * 0.9;
        tx += bx * f;
        tz += bz * f;
      }
      dx[i] += (tx - dx[i]) * lk;
      dz[i] += (tz - dz[i]) * lk;
      const s = sz[i] * (1 + c * 0.55 + lift * 0.6), y = hy[i] + oy[i] + Math.sin(t * 0.4 + ph[i]) * 0.8 + lift * 26 * (0.5 + (ph[i] % 1));
      m4.makeScale(s, s * fy[i], s);
      m4.setPosition(x0 + dx[i], y, z0 + dz[i]);
      mesh.setMatrixAt(i, m4);
      arr[i] = op[i] * (1 - c * 0.96) * (1 - lift);
    }
    mesh.instanceMatrix.needsUpdate = true;
    opA.needsUpdate = true;
    mesh.visible = lift < 0.995;
  }

  return {
    mesh, banks, blow, puff, anchor, release, isClear, inBank, update, uniforms: mat.uniforms,
    get lift() { return lift; },
    set lift(v) { lift = v; },
  };
}
