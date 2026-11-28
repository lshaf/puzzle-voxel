import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { C } from "./palette.js";

const lin = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFest: { value: 0 },
      uSun: { value: new THREE.Vector2(-0.44, 0.26) },
      cTop: { value: lin(0x5aa8ec) },
      cMid: { value: lin(0x9adcf0) },
      cLow: { value: lin(0xd8f0e8) },
      cHaze: { value: lin(0xffe6c4) },
      cSun: { value: lin(0xfff0c8) },
      cCloud: { value: lin(0xffffff) },
      cCloudS: { value: lin(0xd8e4f4) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uFest;
      uniform vec2 uSun;
      uniform vec3 cTop, cMid, cLow, cHaze, cSun, cCloud, cCloudS;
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
        col = mix(col, cLow, smoothstep(-0.45, -0.08, v));
        col = mix(col, cMid, smoothstep(-0.1, 0.18, v));
        col = mix(col, cTop, smoothstep(0.14, 0.55, v));
        float md = length((q - uSun) * vec2(1.0, 1.25));
        col += cSun * (exp(-md * 4.5) * (0.45 + uFest * 0.3) + exp(-md * 1.6) * (0.12 + uFest * 0.12));
        vec2 w = q * vec2(1.4, 6.0) + vec2(uTime * 0.004, 0.0);
        float n = fbm(w), n2 = fbm(w * 2.1 + 5.0);
        float cl = smoothstep(0.55, 0.78, n) * smoothstep(-0.05, 0.12, v) * (1.0 - smoothstep(0.45, 0.7, v));
        vec3 cc = mix(cCloudS, cCloud, clamp(n2 * 1.4 - 0.1 + exp(-md * 2.0), 0.0, 1.0));
        col = mix(col, cc, cl * 0.55);
        col = mix(col, col * vec3(1.06, 1.03, 0.96), uFest);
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
  m.castShadow = false;
  return m;
}

function cloudGeo() {
  const m = new VoxelModel(5);
  const blobs = [[0, 0, 0, 3.2], [4, 0.4, 0.5, 2.6], [-4, 0, -0.5, 2.5], [1.5, 1.6, 0, 2.2], [6.5, -0.3, 0, 1.7], [-6.5, -0.4, 0.5, 1.6]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -4; x <= 4; x++)
      for (let y = -3; y <= 4; y++)
        for (let z = -3; z <= 3; z++) {
          const yy = y * 1.7;
          if (x * x + yy * yy + z * z * 1.3 > rad * rad) continue;
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 1 ? 0xffffff : y > 0 ? 0xfff8ee : y === 0 ? 0xf4ead8 : 0xdcd8e8);
        }
  const g = m.geometry(0.03);
  g.center();
  return g;
}

function islets() {
  const r = rng(1212), m = new VoxelModel(2);
  const spots = [[-56, -10, 30, 6, C.bloom], [300, -4, 76, 5, C.petal.white], [270, 12, -50, 6, C.bloom], [-36, -24, 150, 4, C.petal.white]];
  for (const [ox, oy, oz, rad, fam] of spots) {
    const bx = Math.round(ox / 2), by = Math.round(oy / 2), bz = Math.round(oz / 2);
    for (let y = 0; y > -rad * 1.7; y--)
      for (let x = -rad; x <= rad; x++)
        for (let z = -rad; z <= rad; z++) {
          const k = rad * (1 + y / (rad * 1.8)) + r() * 0.8;
          if (x * x + z * z > k * k) continue;
          m.set(bx + x, by + y, bz + z, y === 0 ? pick(r() < 0.25 ? C.meadow : C.grass, r()) : y > -3 ? pick(C.soil, r()) : pick(C.under, r()));
        }
    for (let y = 1; y < 5; y++) m.set(bx, by + y, bz, C.bark[0]);
    const R = Math.max(2, rad - 3);
    for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) for (let z = -R; z <= R; z++) if (x * x + y * y * 1.4 + z * z <= R * R + 1) m.set(bx + x, by + 6 + R + y, bz + z, pick(fam, r()));
  }
  const mesh = m.mesh();
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function birds() {
  const m = new VoxelModel(1);
  for (let i = -4; i <= 4; i++) m.set(i, Math.abs(i) > 1 ? Math.round(Math.abs(i) * 0.5) : 0, 0, 0x4a4a6a);
  m.set(0, -1, 0, 0x4a4a6a);
  const g = m.geometry(0);
  g.center();
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }), 7);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return mesh;
}

export function addSky(scene, camera) {
  const r = rng(7373);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0xbfe2f2);
  scene.fog = new THREE.Fog(0xf2e8dc, 520, 1300);
  const sky = dome();
  domeG.add(sky);

  const N = 10, sea = new THREE.InstancedMesh(cloudGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2a30 }), N);
  const puffs = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + r() * 0.3, d = 230 + r() * 180;
    puffs.push({ i, x: 120 + Math.cos(a) * d * 1.3, y: -120 - r() * 60, z: 40 + Math.sin(a) * d * 0.8, s: 0.8 + r() * 0.7, v: 1.5 + r() * 1.5 });
  }
  sea.frustumCulled = false;
  sea.castShadow = false;
  sea.receiveShadow = false;
  root.add(sea);
  const isle = islets();
  root.add(isle);
  const flock = birds();
  root.add(flock);

  const U = sky.material.uniforms, m4 = new THREE.Matrix4(), BX = [0, -9, -9, -18, -18, -27, -27], BZ = [0, -7, 7, -13, 13, -19, 19];
  let bx = -300;
  return {
    sky: U,
    setFest(k) {
      U.uFest.value = k;
    },
    update(dt, t) {
      domeG.position.copy(camera.position);
      domeG.quaternion.copy(camera.quaternion);
      U.uTime.value = t;
      for (let j = 0; j < N; j++) {
        const p = puffs[j];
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
