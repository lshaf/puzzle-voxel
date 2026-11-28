import * as THREE from "three";

const lin = (h) => new THREE.Color(h);
const CAM = [120, 255, 410];
const RAD = Math.PI / 180;
const LIGHT = new THREE.Vector3(0.55, 0.45, 0.7).normalize();

const dirOf = (yaw, pitch) => new THREE.Vector3(Math.sin(yaw * RAD) * Math.cos(pitch * RAD), Math.sin(pitch * RAD), -Math.cos(yaw * RAD) * Math.cos(pitch * RAD));

function backdrop(time, wake) {
  const band = new THREE.Vector3().crossVectors(dirOf(30, -17), dirOf(-30, -50)).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: time,
      uWake: wake,
      cZen: { value: lin(0x070a26) },
      cMidA: { value: lin(0x141a4e) },
      cMidB: { value: lin(0x23286a) },
      cHazeA: { value: lin(0x5a60b0) },
      cHazeB: { value: lin(0x8a90d8) },
      cDeep: { value: lin(0x0a0c2a) },
      cDust: { value: lin(0x7c8ad0) },
      cNebA: { value: lin(0x6a3aa8) },
      cNebB: { value: lin(0x2a8a9a) },
      cAurA: { value: lin(0xb8c4ff) },
      cAurB: { value: lin(0xe8b860) },
      nBand: { value: band },
      nebA: { value: dirOf(-14, -27) },
      nebB: { value: dirOf(24, -44) },
    },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uWake;
      uniform vec3 cZen, cMidA, cMidB, cHazeA, cHazeB, cDeep, cDust, cNebA, cNebB, cAurA, cAurB, nBand, nebA, nebB;
      varying vec3 vW;
      float pxa;
      mat3 vr;
      vec3 hash33(vec3 p) {
        p = fract(p * vec3(0.1031, 0.1030, 0.0973));
        p += dot(p, p.yxz + 33.33);
        return fract((p.xxy + p.yxx) * p.zyx);
      }
      float hash13(vec3 p) {
        p = fract(p * 0.1031);
        p += dot(p, p.zyx + 31.32);
        return fract((p.x + p.y) * p.z);
      }
      float vnoise(vec3 p) {
        vec3 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = mix(mix(hash13(i), hash13(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 0.0)), hash13(i + vec3(1.0, 1.0, 0.0)), f.x), f.y);
        float b = mix(mix(hash13(i + vec3(0.0, 0.0, 1.0)), hash13(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash13(i + vec3(0.0, 1.0, 1.0)), hash13(i + vec3(1.0)), f.x), f.y);
        return mix(a, b, f.z);
      }
      float fbm(vec3 p) {
        float s = 0.0, a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p = p * 2.03 + vec3(1.7, 9.2, 4.1);
          a *= 0.5;
        }
        return s / 0.9375;
      }
      vec3 starLayer(vec3 d, float sc, float dens, float m, vec2 sz, vec2 br, float seed, float glint) {
        vec3 c = floor(d * sc);
        vec3 h = hash33(c + seed);
        if (h.x > dens) return vec3(0.0);
        vec3 j = hash33(c.zxy - seed * 1.37 + 17.0);
        vec3 sp = normalize(c + m + (1.0 - 2.0 * m) * j);
        vec3 q = sp * sc - c;
        if (min(q.x, min(q.y, q.z)) < m || max(q.x, max(q.y, q.z)) > 1.0 - m) return vec3(0.0);
        float room = m / (sc * pxa);
        vec2 o = (vr * (d - sp)).xy / pxa;
        float tw = 1.0 - (0.32 + 0.38 * uWake) * (0.5 + 0.5 * sin(uTime * (0.7 + 2.1 * h.y) + h.z * 60.0));
        float s = min(mix(sz.x, sz.y, h.y), room);
        float core = clamp(s + 0.5 - length(o), 0.0, 1.0);
        float arm = max(min(5.0, room) * tw * glint * step(0.5, h.z), 0.001);
        float g = clamp(1.0 - abs(o.y), 0.0, 1.0) * max(0.0, 1.0 - abs(o.x) / arm) + clamp(1.0 - abs(o.x), 0.0, 1.0) * max(0.0, 1.0 - abs(o.y) / arm);
        vec3 tint = mix(vec3(0.72, 0.8, 1.0), vec3(1.0, 0.9, 0.74), h.z * h.z * h.y);
        return tint * mix(br.x, br.y, fract(h.y * 7.31)) * tw * max(core, g * 0.55);
      }
      void main() {
        vec3 d = normalize(vW - cameraPosition);
        pxa = max(max(length(dFdx(d)), length(dFdy(d))), 0.00002);
        vr = mat3(viewMatrix);
        float v = d.y;
        vec3 col = cDeep;
        col = mix(col, cMidA, smoothstep(-0.82, -0.6, v));
        col = mix(col, cMidB, smoothstep(-0.6, -0.49, v));
        col = mix(col, cMidA, smoothstep(-0.45, -0.32, v));
        col = mix(col, cZen, smoothstep(-0.32, 0.12, v));
        col *= 0.6;
        float f = fbm(d * 3.1);
        float dn = vnoise(d * vec3(6.0, 15.0, 6.0) + 3.0);
        float e = (v + 0.5) / 0.055;
        float haze = exp(-e * e);
        col += cHazeA * haze * (0.08 + 0.09 * f) + cHazeB * exp(-e * e * 9.0) * (0.03 + 0.03 * dn);
        float bd = dot(d, nBand) / 0.13;
        float mw = exp(-bd * bd);
        float dust = mw * smoothstep(0.3, 0.85, f * 0.75 + dn * 0.45);
        col += cDust * (mw * 0.25 + dust * 0.75) * 0.12;
        float wisp = smoothstep(0.45, 0.85, f * 0.8 + dn * 0.4);
        col += cNebA * smoothstep(0.9, 0.995, dot(d, nebA)) * wisp * 0.07 + cNebB * smoothstep(0.93, 0.997, dot(d, nebB)) * wisp * 0.06;
        float sd = 1.0 - haze * 0.45;
        col += starLayer(d, 90.0, 0.02, 0.3, vec2(1.2, 1.9), vec2(0.75, 1.3), 3.0, 1.0);
        col += starLayer(d, 190.0, 0.02 * sd, 0.24, vec2(0.85, 1.35), vec2(0.3, 0.62), 41.0, 0.0);
        col += starLayer(d, 360.0, 0.014 * sd, 0.22, vec2(0.65, 0.95), vec2(0.12, 0.3), 87.0, 0.0);
        col += starLayer(d, 560.0, mw * 0.026, 0.22, vec2(0.55, 0.8), vec2(0.1, 0.24), 131.0, 0.0);
        float az = atan(d.x, -d.z);
        float y0 = -0.375 + 0.028 * sin(az * 2.3 + uTime * 0.13) + 0.01 * sin(az * 6.1 - uTime * 0.21);
        float ea = v - y0;
        float cur = smoothstep(-0.02, 0.0, ea) * exp(-max(ea, 0.0) / 0.05);
        float rays = 0.6 + 0.25 * sin(az * 150.0 + 5.0 * sin(az * 9.0 + uTime * 0.35) + uTime * 0.4) + 0.15 * sin(az * 61.0 - uTime * 0.3);
        vec3 aur = mix(cAurA, cAurB, smoothstep(0.0, 0.06, ea)) * cur * rays + cAurB * exp(-ea * ea / 0.012) * 0.1;
        col = col * (1.0 + uWake * 0.2) + aur * (uWake * 0.2);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1400, 32, 16), mat);
  m.position.set(...CAM);
  m.renderOrder = -10;
  m.frustumCulled = false;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

const planetVert = `
  attribute float kind;
  varying vec3 vN, vP, vW;
  varying float vK;
  void main() {
    vP = position;
    vK = kind;
    vN = normalize(mat3(modelMatrix) * normal);
    vec4 w = modelMatrix * vec4(position, 1.0);
    vW = w.xyz;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

const planetFrag = `
  uniform float uWake, uRad, uBand, uStripe, uRin, uRout;
  uniform vec3 cLit, cDark, cRim, cRing, lDir;
  varying vec3 vN, vP, vW;
  varying float vK;
  void main() {
    vec3 col;
    if (vK < 0.5) {
      vec3 n = normalize(vN);
      vec3 vd = normalize(cameraPosition - vW);
      float lit = smoothstep(-0.16, 0.32, dot(n, lDir));
      float s = vP.y / uRad;
      float bands = 0.5 + 0.5 * sin(s * uBand + sin(vP.x / uRad * 3.0 + s * 2.0) * 0.9);
      float spots = smoothstep(0.55, 0.95, sin(vP.x / uRad * 5.3 + 1.0) * sin(vP.y / uRad * 4.7) * sin(vP.z / uRad * 6.1 + 2.0) + 0.5);
      vec3 base = cLit * (1.0 - uStripe * bands - (0.18 - uStripe) * spots);
      col = mix(cDark, base, lit);
      float fr = 1.0 - max(dot(n, vd), 0.0);
      col += cRim * fr * fr * fr * (0.3 + 0.7 * lit);
    } else {
      float rr = (length(vP) - uRin) / (uRout - uRin);
      if (abs(rr - 0.64) < 0.045) discard;
      float b = 0.62 + 0.38 * sin(rr * 29.0) * sin(rr * 7.0 + 1.0);
      float bq = dot(vP, lDir), cq = dot(vP, vP) - uRad * uRad;
      float sh = (bq < 0.0 && bq * bq > cq) ? 0.22 : 1.0;
      col = cRing * b * sh * (1.0 - 0.35 * rr);
    }
    col *= 1.0 + uWake * 0.25;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function planet(wake, o) {
  const sph = new THREE.SphereGeometry(o.r, o.seg ?? 22, o.seg ? Math.round(o.seg * 0.65) : 14);
  const parts = [sph];
  if (o.ring) {
    const ring = new THREE.RingGeometry(o.ring[0], o.ring[1], 48, 1);
    ring.rotateX(-Math.PI / 2);
    ring.rotateZ(o.tilt[0]);
    ring.rotateX(o.tilt[1]);
    parts.push(ring);
  }
  let n = 0, ni = 0;
  for (const g of parts) {
    n += g.attributes.position.count;
    ni += g.index.count;
  }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), kind = new Float32Array(n), idx = new Uint16Array(ni);
  let off = 0, io = 0;
  parts.forEach((g, k) => {
    pos.set(g.attributes.position.array, off * 3);
    nor.set(g.attributes.normal.array, off * 3);
    kind.fill(k, off, off + g.attributes.position.count);
    const src = g.index.array;
    for (let i = 0; i < src.length; i++) idx[io + i] = src[i] + off;
    io += src.length;
    off += g.attributes.position.count;
    g.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  geo.setAttribute("kind", new THREE.BufferAttribute(kind, 1));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  geo.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uWake: wake,
      uRad: { value: o.r },
      uBand: { value: o.band },
      uStripe: { value: o.stripe },
      uRin: { value: o.ring ? o.ring[0] : 0 },
      uRout: { value: o.ring ? o.ring[1] : 1 },
      cLit: { value: lin(o.lit).multiplyScalar(o.gain ?? 1) },
      cDark: { value: lin(o.dark) },
      cRim: { value: lin(o.rim) },
      cRing: { value: lin(o.ringCol ?? 0x000000) },
      lDir: { value: LIGHT },
    },
    vertexShader: planetVert,
    fragmentShader: planetFrag,
    side: o.ring ? THREE.DoubleSide : THREE.FrontSide,
    fog: false,
  });
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...o.at);
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function streaks() {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  geo.translate(-0.5, 0, 0);
  const p = geo.attributes.position, col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = 1 + p.getX(i) * 0.86;
    col[i * 3] = k * 0.92;
    col[i * 3 + 1] = k * 0.95;
    col[i * 3 + 2] = k;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  mat.color.setScalar(1.6);
  const m = new THREE.InstancedMesh(geo, mat, 3);
  m.frustumCulled = false;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

const hh = (n, k) => {
  const s = Math.sin(n * 127.1 + k * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function addSky(scene, camera) {
  scene.background = lin(0x0a0d30);
  scene.fog = new THREE.Fog(0x141a4a, 460, 1100);
  const time = { value: 0 }, wake = { value: 0 };
  const back = backdrop(time, wake);
  const ringed = planet(wake, { at: [-280, -184, -575], r: 18, seg: 26, band: 14.0, stripe: 0.16, lit: 0xa898e0, gain: 0.62, dark: 0x120f30, rim: 0x6a6ab8, ring: [26, 41], tilt: [0.38, 0.32], ringCol: 0x9890c0 });
  const teal = planet(wake, { at: [505, -168, -471], r: 11, band: 5.0, stripe: 0.05, lit: 0x7ad0d0, gain: 0.5, dark: 0x0a1c2a, rim: 0x4a8aa8 });
  const rose = planet(wake, { at: [379, -204, -778], r: 6, seg: 14, band: 3.0, stripe: 0.04, lit: 0xf0c8b0, gain: 0.5, dark: 0x1a1230, rim: 0x8a6a90 });
  const shoot = streaks();
  const group = new THREE.Group();
  group.add(back, ringed, teal, rose, shoot);
  scene.add(group);

  const dummy = new THREE.Object3D(), axis = new THREE.Vector3(1, 0, 0), dir = new THREE.Vector3();
  const st = new Float64Array(3), du = new Float64Array(3), live = new Uint8Array(3), len = new Float32Array(3);
  const P = new Float32Array(9), V = new Float32Array(9);
  dummy.scale.set(0, 0, 0);
  dummy.updateMatrix();
  for (let i = 0; i < 3; i++) shoot.setMatrixAt(i, dummy.matrix);
  shoot.instanceMatrix.needsUpdate = true;
  let nextAt = 2.5, seq = 0, last = 0;

  function spawn(t) {
    let s = -1;
    for (let i = 0; i < 3; i++) if (!live[i]) { s = i; break; }
    if (s < 0) return;
    const sx = hh(seq, 1) < 0.5 ? 1 : -1;
    const yaw = (sx > 0 ? -26 + 30 * hh(seq, 2) : -4 + 30 * hh(seq, 2)) * RAD;
    const pitch = (-20.5 - 3.5 * hh(seq, 3)) * RAD;
    const D = 950 + 260 * hh(seq, 4);
    const cp = Math.cos(pitch);
    P[s * 3] = CAM[0] + Math.sin(yaw) * cp * D;
    P[s * 3 + 1] = CAM[1] + Math.sin(pitch) * D;
    P[s * 3 + 2] = CAM[2] - Math.cos(yaw) * cp * D;
    const a = (8 + 15 * hh(seq, 5)) * RAD, sp = 330 + 110 * hh(seq, 6);
    V[s * 3] = sx * Math.cos(a) * sp;
    V[s * 3 + 1] = -0.809 * Math.sin(a) * sp;
    V[s * 3 + 2] = 0.588 * Math.sin(a) * sp;
    st[s] = t;
    du[s] = 0.75 + 0.3 * hh(seq, 8);
    len[s] = 45 + 25 * hh(seq, 9);
    live[s] = 1;
  }

  function update(dt, t) {
    time.value = t;
    if (camera) group.position.set(camera.position.x - CAM[0], camera.position.y - CAM[1], camera.position.z - CAM[2]);
    if (t < last - 1) {
      nextAt = t + 2.5;
      dummy.scale.set(0, 0, 0);
      dummy.updateMatrix();
      for (let i = 0; i < 3; i++) {
        live[i] = 0;
        shoot.setMatrixAt(i, dummy.matrix);
      }
      shoot.instanceMatrix.needsUpdate = true;
    }
    last = t;
    if (t >= nextAt) {
      spawn(t);
      seq++;
      nextAt = t + 4 + 5 * hh(seq, 7);
    }
    let dirty = false;
    for (let i = 0; i < 3; i++) {
      if (!live[i]) continue;
      const u = Math.max(0, (t - st[i]) / du[i]);
      dirty = true;
      if (u >= 1) {
        live[i] = 0;
        dummy.scale.set(0, 0, 0);
        dummy.updateMatrix();
        shoot.setMatrixAt(i, dummy.matrix);
        continue;
      }
      const age = t - st[i], o = i * 3;
      dir.set(V[o], V[o + 1], V[o + 2]).normalize();
      dummy.position.set(P[o] + V[o] * age, P[o + 1] + V[o + 1] * age, P[o + 2] + V[o + 2] * age);
      dummy.quaternion.setFromUnitVectors(axis, dir);
      const fade = 1 - THREE.MathUtils.smoothstep(u, 0.5, 1), grow = Math.min(1, u / 0.18);
      dummy.scale.set(len[i] * grow * (0.35 + 0.65 * fade), 1.25 * fade + 0.05, 1.25 * fade + 0.05);
      dummy.updateMatrix();
      shoot.setMatrixAt(i, dummy.matrix);
    }
    if (dirty) shoot.instanceMatrix.needsUpdate = true;
  }

  return { update, wake };
}
