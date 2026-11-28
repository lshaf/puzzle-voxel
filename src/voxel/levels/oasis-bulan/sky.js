import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { C } from "./palette.js";
import { palm } from "./flora.js";

const lin = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGlow: { value: 0 },
      uMoon: { value: new THREE.Vector2(-0.3, 0.27) },
      cTop: { value: lin(0x070b24) },
      cMid: { value: lin(0x142a5a) },
      cLow: { value: lin(0x3a4a86) },
      cHaze: { value: lin(0x8a6a9a) },
      cMoon: { value: lin(0xfff4d8) },
      cBand: { value: lin(0x6a7ac8) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uGlow;
      uniform vec2 uMoon;
      uniform vec3 cTop, cMid, cLow, cHaze, cMoon, cBand;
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
        vec3 col = cHaze;
        col = mix(col, cLow, smoothstep(-0.45, -0.08, v));
        col = mix(col, cMid, smoothstep(-0.08, 0.2, v));
        col = mix(col, cTop, smoothstep(0.16, 0.55, v));
        float md = length((q - uMoon) * vec2(1.0, 1.15));
        col += cMoon * (exp(-md * 9.0) * (0.42 + uGlow * 0.3) + exp(-md * 2.6) * (0.12 + uGlow * 0.12));
        float disc = smoothstep(0.066, 0.06, md);
        float crater = fbm((q - uMoon) * 60.0) * 0.35 + fbm((q - uMoon) * 22.0 + 3.0) * 0.25;
        vec3 moon = cMoon * (1.75 + uGlow * 0.5) * (1.0 - crater * 0.5);
        col = mix(col, moon, disc);
        float bandA = q.x * 0.55 + q.y - 0.18;
        float milky = exp(-bandA * bandA * 26.0) * (0.35 + 0.65 * fbm(q * vec2(5.0, 8.0) + 2.0)) * smoothstep(-0.05, 0.25, v);
        col += cBand * milky * 0.32 * (1.0 - smoothstep(0.3, 0.0, md));
        vec2 sc = floor(q * 240.0);
        float h = hash(sc);
        float star = step(0.9935, h) * (0.55 + 0.45 * sin(uTime * (1.5 + hash(sc + 2.0) * 3.0) + h * 80.0));
        float big = step(0.9988, hash(floor(q * 90.0))) * (0.7 + 0.3 * sin(uTime * 2.0 + h * 30.0));
        float starMask = smoothstep(-0.05, 0.2, v) * smoothstep(0.08, 0.2, md);
        col += (star * 0.75 + big * 1.4 + milky * step(0.985, h) * 0.6) * starMask * vec3(0.9, 0.95, 1.0);
        float ph = fract(uTime * 0.045);
        vec2 sp = vec2(0.55 - ph * 1.6, 0.42 - ph * 0.5);
        vec2 rel = q - sp;
        float along = dot(rel, normalize(vec2(-1.6, -0.5)));
        float across = abs(dot(rel, normalize(vec2(0.5, -1.6))));
        float trail = smoothstep(0.003, 0.0, across) * smoothstep(-0.18, 0.0, along) * smoothstep(0.01, 0.0, along) * step(ph, 0.3) * step(0.5, fract(uTime * 0.0225));
        col += vec3(1.0, 0.95, 0.85) * trail * (1.0 + along * 5.0) * 1.6;
        col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function hazeGeo() {
  const m = new VoxelModel(6);
  const blobs = [[0, 0, 0, 3.4], [4, 0.3, 0.5, 2.6], [-4.5, 0, -0.5, 2.4], [7.5, -0.3, 0, 1.7], [-8, -0.4, 0.5, 1.5]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -5; x <= 5; x++)
      for (let y = -2; y <= 3; y++)
        for (let z = -4; z <= 4; z++) {
          const yy = y * 1.9;
          if (x * x + yy * yy + z * z * 1.3 > rad * rad) continue;
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 1 ? 0x8a8ac8 : y > 0 ? 0x6a6aa8 : y === 0 ? 0x4c4a88 : 0x34346a);
        }
  const g = m.geometry(0.03);
  g.center();
  return g;
}

function islets() {
  const r = rng(808), m = new VoxelModel(2), top = new VoxelModel(1);
  for (const [ox, oy, oz, rad] of [[-110, -30, 10, 6], [350, -24, 30, 5], [290, 6, -90, 7], [-90, -60, 150, 4]]) {
    const bx = Math.round(ox / 2), by = Math.round(oy / 2), bz = Math.round(oz / 2);
    for (let y = 0; y > -rad * 1.8; y--)
      for (let x = -rad; x <= rad; x++)
        for (let z = -rad; z <= rad; z++) {
          const k = rad * (1 + y / (rad * 1.9)) + r() * 0.8;
          if (x * x + z * z > k * k) continue;
          m.set(bx + x, by + y, bz + z, y === 0 ? pick(C.sand, r()) : y > -3 ? pick(C.strata[0], r()) : y > -6 ? pick(C.strata[2], r()) : pick(C.under, r()));
        }
    const tr = new VoxelModel(1), cr = new VoxelModel(1);
    palm(tr, cr, r, ox + 1, oz, 10 + rad, r() < 0.5 ? 1 : -1, C.frond, 0.8);
    for (const src of [tr, cr])
      for (const [k, c] of src.cells) {
        const [x, y, z] = k.split(",").map(Number);
        top.set(x, y + oy + 2, z, c);
      }
  }
  const g = new THREE.Group(), a = m.mesh(), b = top.mesh();
  a.castShadow = b.castShadow = false;
  g.add(a, b);
  return g;
}

export function addSky(scene, camera) {
  const r = rng(4242);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0x101a40);
  scene.fog = new THREE.Fog(0x2a2a5a, 560, 1400);
  const sky = dome();
  domeG.add(sky);

  const N = 12, sea = new THREE.InstancedMesh(hazeGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), N);
  const puffs = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + r() * 0.3, d = 240 + r() * 180;
    puffs.push({ i, x: 120 + Math.cos(a) * d * 1.3, y: -140 - r() * 50, z: 40 + Math.sin(a) * d * 0.8, s: 0.8 + r() * 0.7, v: 1.2 + r() * 1.2 });
  }
  sea.frustumCulled = false;
  sea.castShadow = false;
  root.add(sea);
  const isle = islets();
  root.add(isle);

  const m4 = new THREE.Matrix4();
  return {
    sky: sky.material.uniforms,
    update(dt, t) {
      domeG.position.copy(camera.position);
      domeG.quaternion.copy(camera.quaternion);
      sky.material.uniforms.uTime.value = t;
      for (let i = 0; i < N; i++) {
        const p = puffs[i];
        p.x += p.v * dt;
        if (p.x > 640) p.x = -400;
        m4.makeScale(p.s, p.s * 0.6, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
        sea.setMatrixAt(i, m4);
      }
      sea.instanceMatrix.needsUpdate = true;
      isle.position.y = Math.sin(t * 0.35) * 3;
    },
  };
}
