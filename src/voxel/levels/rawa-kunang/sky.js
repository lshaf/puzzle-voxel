import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { C } from "./palette.js";
import { voxGeo } from "./vox.js";

const lin = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uNight: { value: 0 },
      uMoon: { value: new THREE.Vector2(0.3, 0.2) },
      cTop: { value: lin(0x161a46) },
      cMid: { value: lin(0x4a2e6e) },
      cLow: { value: lin(0xc8607a) },
      cHaze: { value: lin(0xf6a070) },
      cTeal: { value: lin(0x3a7a86) },
      cCloud: { value: lin(0x8a5a8a) },
      cCloudLit: { value: lin(0xffa888) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uNight;
      uniform vec2 uMoon;
      uniform vec3 cTop, cMid, cLow, cHaze, cTeal, cCloud, cCloudLit;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + vec2(3.1, 7.7); a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        vec2 q = d.xy / max(-d.z, 0.05);
        float v = q.y;
        vec3 col = cHaze;
        col = mix(col, cLow, smoothstep(-0.55, -0.12, v));
        col = mix(col, cMid, smoothstep(-0.1, 0.2, v));
        col = mix(col, cTop, smoothstep(0.18, 0.55, v));
        col = mix(col, cTeal, exp(-pow((v + 0.3) * 4.0, 2.0)) * 0.25 * (1.0 - uNight));
        col = mix(col, col * vec3(0.55, 0.6, 0.85), uNight * 0.55);
        vec2 mq = (q - uMoon) * vec2(1.0, 1.15);
        float md = length(mq);
        float disc = smoothstep(0.05, 0.044, md);
        float bite = smoothstep(0.046, 0.04, length(mq - vec2(0.022, 0.012)));
        float moon = disc * (1.0 - bite);
        col += vec3(0.75, 0.8, 1.0) * (exp(-md * 9.0) * (0.35 + uNight * 0.3) + exp(-md * 2.5) * 0.08);
        col = mix(col, vec3(1.0, 0.97, 0.85) * (1.1 + uNight * 0.4), moon);
        vec2 w = q * vec2(1.4, 8.0) + vec2(uTime * 0.004, 0.0);
        float n = fbm(w), n2 = fbm(w * 1.6 + 4.0);
        float cl = smoothstep(0.55, 0.78, n) * smoothstep(-0.42, -0.05, v) * (1.0 - smoothstep(0.25, 0.45, v));
        vec3 cc = mix(cCloud, cCloudLit, clamp(1.0 - (v + 0.3) * 2.2 + n2 * 0.4, 0.0, 1.0));
        col = mix(col, cc * (1.0 - uNight * 0.4), cl * 0.7);
        float st = step(0.9965, hash(floor(q * 230.0)));
        float tw = 0.6 + 0.4 * sin(uTime * 2.0 + hash(floor(q * 230.0) + 3.0) * 30.0);
        col += st * tw * smoothstep(0.05, 0.45, v) * (0.35 + uNight * 0.55);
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

function mistGeo() {
  const m = new VoxelModel(5);
  const blobs = [[0, 0, 0, 3.4], [4, 0.2, 0.5, 2.7], [-4, 0, -0.5, 2.6], [1.5, 1.2, 0, 2], [7, -0.3, 0, 1.8], [-7, -0.4, 0.5, 1.7]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -5; x <= 5; x++)
      for (let y = -3; y <= 4; y++)
        for (let z = -4; z <= 4; z++) {
          const yy = y * 1.8;
          if (x * x + yy * yy + z * z * 1.3 > rad * rad) continue;
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 1 ? 0xd8b8d8 : y > 0 ? 0xb898c0 : y === 0 ? 0x8a78a8 : 0x5a5888);
        }
  const g = voxGeo(m, { cull: false, jitter: 0.03 });
  g.center();
  return g;
}

function islets() {
  const r = rng(919), m = new VoxelModel(2);
  for (const [ox, oy, oz, rad] of [[-56, -18, 30, 6], [300, -10, 80, 5], [270, 6, -40, 7], [-36, -30, 160, 4]]) {
    const bx = Math.round(ox / 2), by = Math.round(oy / 2), bz = Math.round(oz / 2);
    for (let y = 0; y > -rad * 1.7; y--)
      for (let x = -rad; x <= rad; x++)
        for (let z = -rad; z <= rad; z++) {
          const k = rad * (1 + y / (rad * 1.8)) + r() * 0.8;
          if (x * x + z * z > k * k) continue;
          m.set(bx + x, by + y, bz + z, y === 0 ? (x * x + z * z < (rad - 2) * (rad - 2) ? pick(C.floor, r()) : pick(C.grass, r())) : y > -3 ? pick(C.mud, r()) : pick(C.under, r()));
        }
    for (let y = 1; y < 7; y++) m.set(bx, by + y, bz, C.bark[0]);
    const R = Math.max(2, rad - 2);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        if (x * x + z * z > R * R + 1) continue;
        const hang = Math.floor(2 + r() * 4 * (1 - Math.hypot(x, z) / (R + 1)) + (x * x + z * z > (R - 1) * (R - 1) ? 2 : 0));
        for (let y = 0; y < hang; y++) m.set(bx + x, by + 8 - y, bz + z, y === hang - 1 ? pick(C.willowTip, r()) : pick(C.willow, r()));
      }
  }
  const mesh = new THREE.Mesh(voxGeo(m, { cull: false }), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function bats() {
  const m = new VoxelModel(1);
  for (let i = -4; i <= 4; i++) m.set(i, Math.abs(i) > 1 ? Math.round(Math.abs(i) * 0.5) : 0, 0, 0x1e1428);
  m.set(-1, 1, 0, 0x1e1428);
  m.set(1, 1, 0, 0x1e1428);
  const g = voxGeo(m, { cull: false, ao: false });
  g.center();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 4);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return mesh;
}

export function addSky(scene, camera) {
  const r = rng(5151);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0x5a3a6a);
  scene.fog = new THREE.Fog(0x6a4a7a, 560, 1400);
  const sky = dome();
  domeG.add(sky);

  const N = 12, sea = new THREE.InstancedMesh(mistGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), N);
  const puffs = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + r() * 0.3, d = 230 + r() * 170;
    puffs.push({ i, x: 120 + Math.cos(a) * d * 1.3, y: -120 - r() * 60, z: 50 + Math.sin(a) * d * 0.8, s: 0.8 + r() * 0.7, v: 1.2 + r() * 1.4 });
  }
  sea.frustumCulled = false;
  sea.castShadow = false;
  root.add(sea);
  const isle = islets();
  root.add(isle);
  const flock = bats();
  root.add(flock);
  const m4 = new THREE.Matrix4(), SC = new THREE.Vector3();
  const B = [{ x: -60, z: -40, y: 110, r: 70, w: 0.21, p: 0 }, { x: 260, z: -10, y: 96, r: 60, w: -0.26, p: 2 }, { x: 120, z: -90, y: 130, r: 90, w: 0.17, p: 4 }, { x: 300, z: 60, y: 80, r: 40, w: 0.3, p: 1 }];

  return {
    sky: sky.material.uniforms,
    update(dt, t) {
      domeG.position.copy(camera.position);
      domeG.quaternion.copy(camera.quaternion);
      sky.material.uniforms.uTime.value = t;
      for (const p of puffs) {
        p.x += p.v * dt;
        if (p.x > 620) p.x = -380;
        m4.makeScale(p.s, p.s * 0.7, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
        sea.setMatrixAt(p.i, m4);
      }
      sea.instanceMatrix.needsUpdate = true;
      isle.position.y = Math.sin(t * 0.4) * 3;
      for (let i = 0; i < 4; i++) {
        const b = B[i], a = t * b.w + b.p, f = 0.35 + Math.abs(Math.sin(t * 9 + i * 1.3)) * 1.1;
        m4.makeRotationY(-a - (b.w > 0 ? 0 : Math.PI));
        m4.scale(SC.set(1.1, f, 1.1));
        m4.setPosition(b.x + Math.cos(a) * b.r, b.y + Math.sin(t * 1.3 + i) * 5, b.z + Math.sin(a) * b.r * 0.6);
        flock.setMatrixAt(i, m4);
      }
      flock.instanceMatrix.needsUpdate = true;
    },
  };
}
