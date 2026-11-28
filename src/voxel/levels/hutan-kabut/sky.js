import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { C } from "./palette.js";

export const SUN_DIR = new THREE.Vector3(0.55, 0.42, -0.72).normalize();
const lin = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWarm: { value: 0 },
      uSun: { value: new THREE.Vector2(0.46, 0.13) },
      cTop: { value: lin(0x24184e) },
      cMid: { value: lin(0x7a3a78) },
      cLow: { value: lin(0xe46c4e) },
      cHaze: { value: lin(0xffb468) },
      cSun: { value: lin(0xffe0a0) },
      cCloudA: { value: lin(0xff8a78) },
      cCloudB: { value: lin(0x5a3a7a) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uWarm;
      uniform vec2 uSun;
      uniform vec3 cTop, cMid, cLow, cHaze, cSun, cCloudA, cCloudB;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      float fbm(vec2 p) {
        float a = 0.5, s = 0.0;
        for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.07 + vec2(3.1, 7.7); a *= 0.5; }
        return s;
      }
      void main() {
        vec3 d = normalize(vDir);
        vec2 q = d.xy / max(-d.z, 0.05);
        float v = q.y;
        vec3 col = cHaze;
        col = mix(col, cLow, smoothstep(-0.5, -0.05, v));
        col = mix(col, cMid, smoothstep(0.0, 0.26, v));
        col = mix(col, cTop, smoothstep(0.24, 0.6, v));
        float md = length((q - uSun) * vec2(1.0, 1.2));
        float disc = smoothstep(0.052, 0.046, md);
        col += cSun * (exp(-md * 7.0) * (0.55 + uWarm * 0.35) + exp(-md * 2.2) * (0.2 + uWarm * 0.2));
        col = mix(col, vec3(1.0, 0.86, 0.6) * 1.15, disc);
        vec2 w = q * vec2(1.6, 9.0) + vec2(uTime * 0.003, 0.0);
        float n = fbm(w), n2 = fbm(w * 1.7 + 4.0);
        float cl = smoothstep(0.52, 0.74, n) * smoothstep(-0.35, 0.02, v) * (1.0 - smoothstep(0.32, 0.5, v));
        float lit = exp(-md * 2.6);
        vec3 cc = mix(cCloudB, cCloudA, clamp(n2 * 1.3 - 0.2 + lit * 0.8, 0.0, 1.0));
        col = mix(col, cc + cSun * lit * 0.5, cl * 0.8);
        float stars = step(0.997, hash(floor(q * 220.0))) * smoothstep(0.3, 0.6, v) * (1.0 - uWarm);
        col += stars * 0.5;
        col *= 1.0 + uWarm * 0.12;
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

function cloudGeo() {
  const m = new VoxelModel(5);
  const blobs = [[0, 0, 0, 3.2], [4, 0.4, 0.5, 2.6], [-4, 0, -0.5, 2.5], [1.5, 1.5, 0, 2.1], [7, -0.3, 0, 1.7], [-7, -0.4, 0.5, 1.6]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -5; x <= 5; x++)
      for (let y = -3; y <= 4; y++)
        for (let z = -4; z <= 4; z++) {
          const yy = y * 1.7;
          if (x * x + yy * yy + z * z * 1.3 > rad * rad) continue;
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 1 ? 0xffd6c4 : y > 0 ? 0xf4b0b0 : y === 0 ? 0xc890b0 : 0x8a6aa0);
        }
  const g = m.geometry(0.03);
  g.center();
  return g;
}

function islets() {
  const r = rng(919), m = new VoxelModel(2);
  for (const [ox, oy, oz, rad, fam] of [[-48, -12, 22, 6, C.crimson], [292, -6, 70, 5, C.gold], [262, 10, -46, 7, C.amber], [-30, -26, 150, 4, C.amber]]) {
    const bx = Math.round(ox / 2), by = Math.round(oy / 2), bz = Math.round(oz / 2);
    for (let y = 0; y > -rad * 1.7; y--)
      for (let x = -rad; x <= rad; x++)
        for (let z = -rad; z <= rad; z++) {
          const k = rad * (1 + y / (rad * 1.8)) + r() * 0.8;
          if (x * x + z * z > k * k) continue;
          m.set(bx + x, by + y, bz + z, y === 0 ? pick(r() < 0.3 ? C.rust : C.grass, r()) : y > -3 ? pick(C.soil, r()) : pick(C.under, r()));
        }
    for (let y = 1; y < 5; y++) m.set(bx, by + y, bz, C.bark[0]);
    const R = Math.max(2, rad - 3);
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) if (x * x + y * y * 1.4 + z * z <= R * R + 1) m.set(bx + x, by + 6 + R + y, bz + z, pick(fam, r()));
  }
  return m.mesh();
}

function rays() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0.05 }, uTime: { value: 0 }, cRay: { value: lin(0xffb070) } },
    vertexShader: `
      varying vec2 vUv;
      varying float vI;
      void main() {
        vUv = uv;
        vI = float(gl_InstanceID);
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOp, uTime;
      uniform vec3 cRay;
      varying vec2 vUv;
      varying float vI;
      void main() {
        float a = pow(sin(vUv.x * 3.14159), 2.0) * pow(vUv.y, 1.6) * smoothstep(0.0, 0.12, 1.0 - vUv.y);
        a *= 0.7 + 0.3 * sin(uTime * 0.4 + vI * 1.7);
        gl_FragColor = vec4(cRay * a * uOp, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    fog: false,
  });
  const N = 6, mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, N);
  const o = new THREE.Object3D(), L = SUN_DIR.clone().negate(), Y = new THREE.Vector3(0, 1, 0), cam = new THREE.Vector3(120, 236, 380);
  const x0 = new THREE.Vector3(), z0 = new THREE.Vector3(), want = new THREE.Vector3();
  const spots = [[60, 70], [104, 90], [140, 60], [176, 100], [90, 130], [200, 64]];
  spots.forEach(([gx, gz], i) => {
    const len = 240, w = 14 + (i % 3) * 7;
    const end = new THREE.Vector3(gx, 0, gz), mid = end.clone().addScaledVector(L, -len / 2);
    o.position.copy(mid);
    o.quaternion.setFromUnitVectors(Y, L.clone().negate());
    x0.set(1, 0, 0).applyQuaternion(o.quaternion);
    z0.set(0, 0, 1).applyQuaternion(o.quaternion);
    want.copy(cam).sub(mid);
    want.addScaledVector(L, -want.dot(L));
    o.rotateY(Math.atan2(want.dot(x0), want.dot(z0)));
    o.scale.set(w, len, 1);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.renderOrder = 6;
  return mesh;
}

function birds() {
  const m = new VoxelModel(1);
  for (let i = -4; i <= 4; i++) m.set(i, Math.abs(i) > 1 ? Math.round(Math.abs(i) * 0.5) : 0, 0, 0x2a1830);
  m.set(0, -1, 0, 0x2a1830);
  const g = m.geometry(0);
  g.center();
  const N = 7, mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), N);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return mesh;
}

export function addSky(scene, camera) {
  const r = rng(5151);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0xd8805e);
  scene.fog = new THREE.Fog(0xb8708a, 520, 1300);
  const sky = dome();
  domeG.add(sky);

  const sea = new THREE.InstancedMesh(cloudGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), 14);
  const puffs = [];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r() * 0.3, d = 230 + r() * 180;
    puffs.push({ i, x: 120 + Math.cos(a) * d * 1.3, y: -130 - r() * 60, z: 40 + Math.sin(a) * d * 0.8, s: 0.8 + r() * 0.7, v: 1.5 + r() * 1.5 });
  }
  sea.frustumCulled = false;
  sea.castShadow = false;
  root.add(sea);
  const isle = islets();
  isle.castShadow = false;
  root.add(isle);
  const ray = rays();
  root.add(ray);
  const flock = birds();
  root.add(flock);

  const m4 = new THREE.Matrix4(), BX = [0, -9, -9, -18, -18, -27, -27], BZ = [0, -7, 7, -13, 13, -19, 19];
  let bx = -300;
  return {
    rays: ray.material.uniforms,
    sky: sky.material.uniforms,
    update(dt, t) {
      domeG.position.copy(camera.position);
      domeG.quaternion.copy(camera.quaternion);
      sky.material.uniforms.uTime.value = t;
      ray.material.uniforms.uTime.value = t;
      for (const p of puffs) {
        p.x += p.v * dt;
        if (p.x > 620) p.x = -380;
        m4.makeScale(p.s, p.s * 0.7, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
        sea.setMatrixAt(p.i, m4);
      }
      sea.instanceMatrix.needsUpdate = true;
      isle.position.y = Math.sin(t * 0.4) * 3;
      bx += dt * 14;
      if (bx > 620) bx = -320;
      for (let i = 0; i < 7; i++) {
        const f = 0.4 + Math.abs(Math.sin(t * 5 + i * 0.8)) * 1.2;
        m4.makeScale(1.4, f, 1.4).setPosition(bx + BX[i], 120 + Math.sin(t * 0.6 + i) * 2 + i * 0.5, -260 + BZ[i]);
        flock.setMatrixAt(i, m4);
      }
      flock.instanceMatrix.needsUpdate = true;
    },
  };
}
