import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { smallCloud } from "./clouds.js";
import { mistMaterial, mistPuffs } from "./mist.js";

const col = (h) => new THREE.Color(h);
export const SUN = { x: 22, z: -250, y0: -34, y1: 10, r: 30 };

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uRise: { value: 0 },
      uSun: { value: new THREE.Vector3(SUN.x - 120, -270, SUN.z - 400).normalize() },
      cHigh: { value: col(0xffbcc0) }, cMid: { value: col(0xeaa4d0) }, cLow: { value: col(0xb4a0ea) }, cDeep: { value: col(0x86b8ee) },
      cGlow: { value: col(0xffd8a8) }, cDawn: { value: col(0xfff0d0) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = (modelMatrix * vec4(position, 0.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uRise;
      uniform vec3 uSun, cHigh, cMid, cLow, cDeep, cGlow, cDawn;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float v = d.y;
        vec3 c = cHigh;
        c = mix(c, cMid, smoothstep(-0.12, -0.32, v));
        c = mix(c, cLow, smoothstep(-0.3, -0.55, v));
        c = mix(c, cDeep, smoothstep(-0.55, -0.9, v));
        float s = max(dot(d, normalize(uSun)), 0.0);
        c += cGlow * (pow(s, 6.0) * (0.3 + 0.1 * uRise) + pow(s, 40.0) * 0.25);
        c = mix(c, c * vec3(1.04, 1.0, 0.97), uRise);
        vec2 g = floor(vec2(atan(d.z, d.x) * 140.0, v * 140.0));
        float h = hash(g);
        float tw = step(0.985, h) * pow(0.5 + 0.5 * sin(uTime * (1.5 + h * 3.0) + h * 60.0), 6.0);
        c += vec3(1.0, 0.95, 0.9) * tw * (0.55 - 0.3 * uRise) * smoothstep(-0.05, -0.4, v);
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

function sunHalo() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uRise: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime, uRise;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p), a = atan(p.y, p.x);
        float glow = exp(-r * 4.5) * (0.45 + 0.15 * uRise) * smoothstep(1.0, 0.6, r);
        float rays = pow(0.5 + 0.5 * sin(a * 12.0 + uTime * 0.15), 8.0) * exp(-r * 3.0) * (0.15 + 0.12 * uRise) * smoothstep(1.0, 0.5, r);
        vec3 c = vec3(1.0, 0.82, 0.62) * glow + vec3(1.0, 0.9, 0.7) * rays;
        gl_FragColor = vec4(c, 1.0);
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

function islet(seed, rad, castle) {
  const r = rng(seed), m = new Vox(2);
  for (let y = 0; y > -rad * 1.4; y--)
    for (let x = -rad - 1; x <= rad + 1; x++)
      for (let z = -rad - 1; z <= rad + 1; z++) {
        const k = rad * (1 + y / (rad * 1.5)) + r() * 0.8;
        if (x * x + z * z > k * k) continue;
        m.set(x, y, z, y === 0 ? pick(C.cloudTop, r()) : y > -2 ? pick(C.cloudSide, r()) : y > -rad * 0.8 ? pick(C.cloudLow, r()) : pick(C.cloudDeep, r()));
      }
  if (castle) {
    m.box(-1, 1, -1, 3, 5, 3, C.stone[0]);
    m.box(-1, 6, -1, 3, 1, 3, C.roof[0]);
    m.set(0, 7, 0, C.gold[0]);
    m.box(-3, 1, 1, 2, 3, 2, C.stone[1]);
    m.set(-3, 4, 1, C.roof[1]);
    m.set(-2, 4, 2, C.roof[1]);
  } else
    for (let i = 0; i < 3; i++) {
      const x = Math.round((r() - 0.5) * rad), z = Math.round((r() - 0.5) * rad);
      m.set(x, 1, z, C.stalk[0]);
      m.box(x - 1, 2, z - 1, 3, 2, 3, pick([C.pink, C.peach, C.mint, C.lilac[2]], r()));
    }
  return m;
}

function podGeo() {
  const m = new Vox(1);
  for (let x = -5; x <= 5; x++) for (let y = -5; y <= 6; y++) for (let z = -5; z <= 5; z++) {
    const d = (x * x + z * z) / 25 + (y * y) / 36;
    if (d > 1 || d < 0.6) continue;
    const seg = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 4));
    m.set(x, y, z, seg & 1 ? C.peach : C.pink);
  }
  for (const [x, z] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) m.box(x, -10, z, 1, 5, 1, C.rope);
  m.box(-2, -13, -2, 5, 3, 5, (i, j) => (j === 2 ? C.gold[0] : C.wood[(i + j) & 1]));
  m.set(0, 7, 0, C.gold[2]);
  return m.geometry(0.04);
}

export function addSky(scene, camera) {
  const r = rng(4242);
  scene.background = new THREE.Color(0xe8c0dc);
  scene.fog = new THREE.Fog(0xeec4da, 520, 1250);
  const root = new THREE.Group();
  scene.add(root);
  const sky = dome();
  root.add(sky);

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe6b8, fog: false });
  sunMat.color.multiplyScalar(1.6);
  const sun = new THREE.Mesh(new THREE.CircleGeometry(SUN.r, 40), sunMat);
  sun.position.set(SUN.x, SUN.y0, SUN.z);
  sun.lookAt(camera.position);
  const halo = sunHalo();
  halo.scale.setScalar(SUN.r * 4);
  halo.position.set(SUN.x, SUN.y0, SUN.z - 2);
  halo.lookAt(camera.position);
  root.add(halo, sun);

  const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a2236 });
  const puffs = [];
  const seaGeo = smallCloud(71, 10, 6, 5), bankGeo = smallCloud(83, 12, 6, 6);
  const sea = new THREE.InstancedMesh(seaGeo, cloudMat, 14), bank = new THREE.InstancedMesh(bankGeo, cloudMat, 10);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + r() * 0.3, d = 150 + r() * 220;
    puffs.push({ mesh: sea, i, x: 120 + Math.cos(a) * d * 1.4, y: -95 - r() * 60, z: 60 + Math.sin(a) * d * 0.9, s: 2 + r() * 1.4, v: 1 + r() * 2 });
  }
  for (let i = 0; i < 10; i++) puffs.push({ mesh: bank, i, x: -200 + i * 62 + r() * 20, y: -36 - r() * 26, z: -190 - r() * 60, s: 2.4 + r() * 1.2, v: 0.6 + r() * 0.8 });
  for (const c of [sea, bank]) {
    c.frustumCulled = false;
    c.castShadow = false;
    c.receiveShadow = false;
    root.add(c);
  }
  const ml = [];
  for (let i = 0; i < 16; i++) ml.push([-140 + r() * 520, -70 - r() * 50, -160 + r() * 380, 90 + r() * 90, pick([0xffe4ee, 0xf2dcf6, 0xffead8, 0xe8e4fa], r())]);
  const seaMist = mistPuffs(ml, mistMaterial({ opacity: 0.38, breathe: 0.05 }));
  root.add(seaMist);

  const isles = new THREE.Group();
  const im = new Vox(2);
  const spots = [[-70, -18, 30, 7, true], [300, -26, 90, 6, false], [262, 4, -60, 8, true], [-40, -40, 190, 5, false]];
  for (const [x, y, z, rad, castle] of spots) {
    const m = islet(500 + x, rad, castle);
    m.each((a, b, c, v) => im.set(a + Math.round(x / 2), b + Math.round(y / 2), c + Math.round(z / 2), v));
  }
  const isleMesh = new THREE.Mesh(im.geometry(0.04), cloudMat);
  isles.add(isleMesh);
  root.add(isles);

  const pods = new THREE.InstancedMesh(podGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x24141c }), 4);
  pods.frustumCulled = false;
  const podP = [[-60, 40, -40], [290, 30, 20], [250, 60, -120], [-20, 20, 120]].map(([x, y, z], i) => ({ x, y, z, p: i * 1.7 }));
  root.add(pods);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  const state = { rise: 0 };
  let slow = 0;

  function update(dt, t) {
    sky.position.copy(camera.position);
    sky.material.uniforms.uTime.value = t;
    sky.material.uniforms.uRise.value = state.rise;
    halo.material.uniforms.uTime.value = t;
    halo.material.uniforms.uRise.value = state.rise;
    const sy = SUN.y0 + (SUN.y1 - SUN.y0) * state.rise + Math.sin(t * 0.2) * 0.6;
    sun.position.y = sy;
    halo.position.y = sy;
    sunMat.color.setRGB(1, 0.82, 0.62).multiplyScalar(1 + state.rise * 0.15);
    slow -= dt;
    if (slow > 0) return;
    slow = 0.05;
    const k = 0.05 + dt;
    for (const p of puffs) {
      p.x += p.v * k;
      if (p.x > 560) p.x = -320;
      m4.makeScale(p.s, p.s * 0.85, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
      p.mesh.setMatrixAt(p.i, m4);
    }
    sea.instanceMatrix.needsUpdate = true;
    bank.instanceMatrix.needsUpdate = true;
    isles.position.y = Math.sin(t * 0.4) * 2.5;
    isles.rotation.y = Math.sin(t * 0.07) * 0.01;
    podP.forEach((p, i) => {
      q.setFromEuler(e.set(Math.sin(t * 0.6 + p.p) * 0.06, t * 0.1 + p.p, Math.cos(t * 0.5 + p.p) * 0.06));
      m4.compose(pv.set(p.x + Math.sin(t * 0.05 + p.p) * 20, p.y + Math.sin(t * 0.4 + p.p) * 4, p.z), q, sv.set(1.2, 1.2, 1.2));
      pods.setMatrixAt(i, m4);
    });
    pods.instanceMatrix.needsUpdate = true;
  }

  return { update, state };
}
