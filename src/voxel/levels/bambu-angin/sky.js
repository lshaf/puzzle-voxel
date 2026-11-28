import * as THREE from "three";
import { rng, pick, patch } from "../../kit.js";
import { Vox } from "./vox.js";
import { facing } from "./terrain.js";
import { mistMaterial, mistPuffs } from "./mist.js";

const col = (h) => new THREE.Color(h);
export const SUN = { x: -40, y: 40, z: -420, r: 26 };

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uDawn: { value: 0 },
      uSun: { value: new THREE.Vector3(SUN.x - 120, SUN.y - 250, SUN.z - 408).normalize() },
      cTop: { value: col(0x8cc4e6) }, cMid: { value: col(0xcfe6e4) }, cLow: { value: col(0xffe6c4) }, cDeep: { value: col(0xe8d0c8) },
      cGlow: { value: col(0xffd49a) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = (modelMatrix * vec4(position, 0.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDawn;
      uniform vec3 uSun, cTop, cMid, cLow, cDeep, cGlow;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float v = d.y;
        vec3 c = cTop;
        c = mix(c, cMid, smoothstep(0.0, -0.3, v));
        c = mix(c, cLow, smoothstep(-0.28, -0.5, v));
        c = mix(c, cDeep, smoothstep(-0.5, -0.9, v));
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += cGlow * (pow(s, 5.0) * (0.35 + 0.25 * uDawn) + pow(s, 48.0) * 0.4);
        float band = sin(atan(d.z, d.x) * 9.0 + v * 30.0 + uTime * 0.02) * sin(v * 55.0 - uTime * 0.03);
        c += vec3(1.0, 0.96, 0.9) * smoothstep(0.75, 1.0, band) * 0.06 * smoothstep(-0.05, -0.35, v);
        c = mix(c, c * vec3(1.04, 1.02, 0.96) + vec3(0.02), uDawn);
        c += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function halo() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uDawn: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime, uDawn;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p), a = atan(p.y, p.x);
        float glow = exp(-r * 4.0) * (0.4 + 0.25 * uDawn) * smoothstep(1.0, 0.55, r);
        float rays = pow(0.5 + 0.5 * sin(a * 10.0 + uTime * 0.1), 10.0) * exp(-r * 2.6) * (0.1 + 0.2 * uDawn) * smoothstep(1.0, 0.45, r);
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.62) * glow + vec3(1.0, 0.92, 0.75) * rays, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  m.renderOrder = -5;
  return m;
}

function ridge(m, r, z, y0, amp, freq, cols, step, seed) {
  for (let x = -260; x < 520; x += step) {
    const n = patch(x * freq + seed, seed * 3, 1) * amp + Math.sin(x * freq * 0.37 + seed) * amp * 0.6;
    const peak = Math.sin(x * freq * 2.3 + seed * 2) > 0.6 ? amp * 0.4 : 0;
    const h = Math.max(4, Math.round((y0 + n + peak) / step));
    for (let y = -6; y < h; y++) {
      const c = y >= h - 1 ? cols[0] : y > h - 4 ? cols[1] : cols[2];
      m.set(Math.round(x / step), y, Math.round(z / step), c);
    }
    if (r() < 0.25) for (let k = 0; k < 3; k++) m.set(Math.round(x / step), h + k, Math.round(z / step), cols[3]);
  }
}

export function addSky(scene, camera) {
  const r = rng(1717);
  scene.background = new THREE.Color(0xf2dcc8);
  scene.fog = new THREE.Fog(0xf0dccc, 460, 1300);
  const root = new THREE.Group();
  scene.add(root);
  const sky = dome();
  root.add(sky);

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff0d0, fog: false });
  sunMat.color.multiplyScalar(1.5);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(SUN.r, 40), sunMat);
  sun.position.set(SUN.x, SUN.y, SUN.z);
  sun.lookAt(camera.position);
  const h = halo();
  h.scale.setScalar(SUN.r * 5);
  h.position.set(SUN.x, SUN.y, SUN.z + 4);
  h.lookAt(camera.position);
  root.add(h, sun);

  const hills = new Vox(4);
  ridge(hills, r, -420, 70, 40, 0.012, [0xb4c8cc, 0xa8bec4, 0x9cb4bc, 0xc0d0d0], 4, 1.3);
  ridge(hills, r, -320, 36, 26, 0.018, [0x98b8a8, 0x8aac9c, 0x7ea090, 0xa8c4b0], 4, 4.1);
  ridge(hills, r, -220, 8, 18, 0.026, [0x84aa84, 0x76a078, 0x6a946c, 0x94b890], 4, 7.7);
  const hm = new THREE.Mesh(facing(hills.geometry(0.03), 0, -60, 0), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x30383a }));
  hm.position.y = -60;
  hm.castShadow = false;
  hm.receiveShadow = false;
  root.add(hm);

  const pagoda = new Vox(2);
  const px = 300, pz = -200, py = 10;
  for (let tier = 0; tier < 4; tier++) {
    const w = 5 - tier, y = tier * 5;
    pagoda.box(Math.round(px / 2) - w + 2, py + y, Math.round(pz / 2) - w + 2, w * 2 - 3, 3, w * 2 - 3, 0xe8dccc);
    pagoda.box(Math.round(px / 2) - w, py + y + 3, Math.round(pz / 2) - w, w * 2 + 1, 1, w * 2 + 1, 0x6a7a84);
  }
  pagoda.box(Math.round(px / 2), py + 20, Math.round(pz / 2), 1, 4, 1, 0xc8a050);
  const pm = new THREE.Mesh(pagoda.geometry(0.03), hm.material);
  pm.position.y = -60;
  root.add(pm);

  const list = [];
  for (let i = 0; i < 14; i++) list.push([-200 + r() * 640, -40 - r() * 40, -380 + r() * 200, 110 + r() * 90, pick([0xfff0e0, 0xf6ece6, 0xffe8d8, 0xeef0f0], r())]);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    list.push([120 + Math.cos(a) * (190 + r() * 60), -46 - r() * 30, 80 + Math.sin(a) * (130 + r() * 40), 110 + r() * 60, pick([0xffffff, 0xf8f0ea, 0xfff4e8], r())]);
  }
  const far = mistPuffs(list, mistMaterial({ opacity: 0.55, breathe: 0.05 }));
  root.add(far);

  const cloudGeo = new THREE.BoxGeometry(1, 1, 1);
  const clouds = new THREE.InstancedMesh(cloudGeo, new THREE.MeshBasicMaterial({ color: 0xfff6ee, fog: false }), 10);
  clouds.frustumCulled = false;
  const cp = [];
  for (let i = 0; i < 10; i++) cp.push({ x: -300 + r() * 800, y: 150 + r() * 120, z: -600 - r() * 200, w: 50 + r() * 90, h: 6 + r() * 8, v: 1 + r() * 2 });
  root.add(clouds);

  const state = { dawn: 0 };
  const o = new THREE.Object3D();
  let slow = 0;

  function update(dt, t) {
    sky.position.copy(camera.position);
    sky.material.uniforms.uTime.value = t;
    sky.material.uniforms.uDawn.value = state.dawn;
    h.material.uniforms.uTime.value = t;
    h.material.uniforms.uDawn.value = state.dawn;
    sun.position.y = SUN.y + state.dawn * 30;
    h.position.y = sun.position.y;
    slow -= dt;
    if (slow > 0) return;
    slow = 0.05;
    for (let i = 0; i < cp.length; i++) {
      const c = cp[i];
      c.x += c.v * 0.05;
      if (c.x > 560) c.x = -320;
      o.position.set(c.x, c.y, c.z);
      o.scale.set(c.w, c.h, 20);
      o.updateMatrix();
      clouds.setMatrixAt(i, o.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;
  }

  return { update, state };
}
