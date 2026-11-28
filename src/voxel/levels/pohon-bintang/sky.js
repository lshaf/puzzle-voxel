import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";

const col = (h) => new THREE.Color(h);
const PAIRS = {
  cTop: [0x14143c, 0x2a2a62], cVio: [0x4a3078, 0x7a5098], cRose: [0xd8709a, 0xff8ea0],
  cPeach: [0xffb48a, 0xffcc8a], cGold: [0xffc870, 0xffe6a0],
};

function backdrop() {
  const uniforms = { uTime: { value: 0 }, uDawn: { value: 0 }, uRise: { value: 0 } };
  for (const k in PAIRS) uniforms[k] = { value: col(PAIRS[k][0]) };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDawn, uRise;
      uniform vec3 cTop, cVio, cRose, cPeach, cGold;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float u = clamp((d.y + 0.9) / 0.74, 0.0, 1.3);
        vec3 col = mix(cGold, cPeach, smoothstep(0.0, 0.25, u));
        col = mix(col, cRose, smoothstep(0.2, 0.5, u));
        col = mix(col, cVio, smoothstep(0.45, 0.75, u));
        col = mix(col, cTop, smoothstep(0.72, 1.05, u));
        vec3 sunDir = normalize(vec3(-0.55, -0.3, -0.78));
        float sd = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.78, 0.45) * (pow(sd, 10.0) * (0.25 + uDawn * 0.9) + pow(sd, 60.0) * (0.3 + uDawn * 1.6 + uRise));
        vec2 g = vec2(atan(d.z, d.x) * 90.0, d.y * 150.0);
        vec2 cell = floor(g), f = fract(g) - 0.5;
        float h = hash(cell);
        float tw = 0.6 + 0.4 * sin(uTime * (1.5 + h * 3.0) + h * 40.0);
        float star = step(0.975, h) * smoothstep(0.28, 0.0, length(f)) * tw;
        float sky = smoothstep(0.5, 0.95, u);
        col += mix(vec3(0.85, 0.9, 1.0), vec3(1.0, 0.85, 0.5), uRise) * star * sky * (max(0.0, 1.0 - uDawn * 1.1) + uRise * 1.2);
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 18), mat);
  m.position.set(180, 0, 160);
  m.renderOrder = -10;
  m.frustumCulled = false;
  m.castShadow = false;
  m.receiveShadow = false;
  return { mesh: m, mat };
}

function aurora() {
  const pos = [], uv = [], rib = [], idx = [], N = 56;
  const ribbons = [[-170, -110, 60, 0.0], [-215, -120, 90, 1.0], [-255, -95, 80, 2.0]];
  ribbons.forEach(([zc, y0, y1, r]) => {
    const base = pos.length / 3;
    for (let i = 0; i <= N; i++) {
      const u = i / N, x = -220 + u * 800, z = zc + Math.sin(u * 7.3 + r * 2.1) * 34 + Math.sin(u * 17 + r) * 9;
      const lift = Math.sin(u * 5.1 + r * 1.7) * 18;
      pos.push(x, y0 + lift * 0.4, z, x, y1 + lift, z - 6);
      uv.push(u, 0, u, 1);
      rib.push(r, r);
      if (i < N) {
        const a = base + i * 2;
        idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute("aR", new THREE.Float32BufferAttribute(rib, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uK: { value: 1 }, cA: { value: col(0x5affc8) }, cB: { value: col(0x7ae0ff) }, cC: { value: col(0xff8ad8) } },
    vertexShader: `
      uniform float uTime;
      attribute float aR;
      varying vec2 vUv;
      varying float vR;
      void main() {
        vUv = uv;
        vR = aR;
        vec3 p = position;
        p.y += sin(uTime * 0.3 + position.x * 0.02 + aR * 2.0) * 8.0 * uv.y;
        p.z += sin(uTime * 0.22 + position.x * 0.013 + aR) * 10.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uK;
      uniform vec3 cA, cB, cC;
      varying vec2 vUv;
      varying float vR;
      void main() {
        float curtain = smoothstep(0.0, 0.14, vUv.y) * (1.0 - smoothstep(0.3, 1.0, vUv.y));
        float streak = 0.55 + 0.45 * sin(vUv.x * 190.0 + uTime * 0.6 + vR * 3.0) * sin(vUv.x * 67.0 - uTime * 0.4);
        float wave = 0.55 + 0.45 * sin(vUv.x * 11.0 + uTime * 0.25 + vR * 1.3);
        float edge = smoothstep(0.0, 0.1, vUv.x) * smoothstep(1.0, 0.9, vUv.x);
        vec3 col = mix(cA, cB, smoothstep(0.1, 0.7, vUv.y));
        col = mix(col, cC, smoothstep(0.45, 1.0, vUv.y) * (0.4 + 0.3 * sin(vR * 2.0 + vUv.x * 5.0)));
        float a = curtain * streak * wave * edge * uK * 0.34;
        gl_FragColor = vec4(col * a, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = -5;
  m.frustumCulled = false;
  m.castShadow = false;
  return { mesh: m, mat };
}

function clouds() {
  const S = 6, v = new Vox(S), r = rng(2020);
  const top = [0xffffff, 0xfff0f6, 0xfff4ec], mid = [0xffd8e8, 0xf8d0e8, 0xffe0d0], low = [0xd8b8e0, 0xe8c0d8, 0xc8b0e0];
  for (let n = 0; n < 78; n++) {
    const wx = -320 + r() * 1000, wz = -360 + r() * 880;
    if (wx > 24 && wx < 336 && wz > 110 && wz < 300) continue;
    const cx = Math.round(wx / S), cz = Math.round(wz / S), cy = Math.round((-62 + r() * 20) / S);
    const rx = 2 + r() * 3.5, ry = 0.9 + r() * 1.2, rz = 1.8 + r() * 2.6;
    for (let i = -Math.ceil(rx); i <= rx; i++)
      for (let k = -Math.ceil(rz); k <= rz; k++)
        for (let j = -1; j <= Math.ceil(ry); j++) {
          if ((i / rx) ** 2 + (j / ry) ** 2 + (k / rz) ** 2 > 1) continue;
          const c = j >= Math.ceil(ry) - 0.5 ? pick(top, r()) : j <= 0 ? pick(low, r()) : pick(mid, r());
          v.set(cx + i, cy + j, cz + k, c);
        }
  }
  const islets = [[-150, -26, 70, 4], [520, -36, 130, 3], [430, -18, -120, 3]];
  for (const [wx, wy, wz, rad] of islets) {
    const cx = Math.round(wx / S), cy = Math.round(wy / S), cz = Math.round(wz / S);
    for (let i = -rad; i <= rad; i++)
      for (let k = -rad; k <= rad; k++) {
        const d = Math.hypot(i, k);
        if (d > rad + 0.3) continue;
        const depth = Math.max(1, Math.round((rad - d) * 1.4 + 1));
        for (let j = 0; j < depth; j++) v.set(cx + i, cy - j, cz + k, j === 0 ? pick(C.moss, r()) : j === 1 ? pick(C.cliffWarm, r()) : pick(C.cliff, r()));
        if (r() < 0.12) v.set(cx + i, cy + 1, cz + k, pick(C.pink, r()));
      }
    v.set(cx, cy + 1, cz, pick(C.leaf, r()));
    v.set(cx, cy + 2, cz, pick(C.leafHi, r()));
  }
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2a4a });
  const m = v.mesh(mat, { cast: false, receive: false, trim: true, jitter: 0.05 });
  m.frustumCulled = false;
  return { mesh: m, mat };
}

export function addSky(scene) {
  const bgA = col(0x2a2050), bgB = col(0x8a6a98), fogA = col(0x4a3a72), fogB = col(0xd8a0b0);
  const emA = col(0x3a2a4a), emB = col(0x6a4a40);
  scene.background = bgA.clone();
  scene.fog = new THREE.Fog(fogA.getHex(), 520, 1250);
  const back = backdrop(), aur = aurora(), cl = clouds();
  scene.add(back.mesh, aur.mesh, cl.mesh);
  const tmp = new THREE.Color(), U = back.mat.uniforms;
  let lastDawn = -1;

  function update(dt, t, s) {
    const dawn = s.dawn ?? 0, rise = s.rise ?? 0;
    U.uTime.value = t;
    U.uDawn.value = dawn;
    U.uRise.value = rise;
    aur.mat.uniforms.uTime.value = t;
    aur.mat.uniforms.uK.value = (0.82 + 0.18 * Math.sin(t * 0.37)) * (1 - dawn * 0.72) + rise * 0.55;
    cl.mesh.position.set(Math.sin(t * 0.012) * 40, Math.sin(t * 0.21) * 1.2, Math.cos(t * 0.009) * 18);
    if (Math.abs(dawn - lastDawn) < 0.002) return;
    lastDawn = dawn;
    for (const k in PAIRS) U[k].value.setHex(PAIRS[k][0]).lerp(tmp.setHex(PAIRS[k][1]), dawn);
    scene.background.copy(bgA).lerp(bgB, dawn);
    scene.fog.color.copy(fogA).lerp(fogB, dawn);
    cl.mat.emissive.copy(emA).lerp(emB, dawn);
  }

  return { update, backdrop: back.mesh, aurora: aur.mesh, clouds: cl.mesh };
}
