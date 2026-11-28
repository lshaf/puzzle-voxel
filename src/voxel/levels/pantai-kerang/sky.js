import * as THREE from "three";
import { VoxelModel, rng } from "../../kit.js";
import { trim, BACK } from "./terrain.js";

const D_SKY = 1500, D_SUN = 1250, D_CLOUD = 1120;
const col = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector2(-0.05, 0.16) },
      uHor: { value: 0.085 },
      cTop: { value: col(0x6a4a9a) },
      cHigh: { value: col(0xc070a8) },
      cMid: { value: col(0xf68c9a) },
      cLow: { value: col(0xffa876) },
      cHor: { value: col(0xffd08a) },
      cSea: { value: col(0xe9a0b4) },
      cSeaDeep: { value: col(0x8a5e9e) },
      cSun: { value: col(0xffc070) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uHor;
      uniform vec2 uSun;
      uniform vec3 cTop, cHigh, cMid, cLow, cHor, cSea, cSeaDeep, cSun;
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
        float v = q.y - uHor;
        vec3 c = cHor;
        c = mix(c, cLow, smoothstep(0.0, 0.05, v));
        c = mix(c, cMid, smoothstep(0.04, 0.13, v));
        c = mix(c, cHigh, smoothstep(0.12, 0.24, v));
        c = mix(c, cTop, smoothstep(0.22, 0.42, v));
        float sd = length((q - uSun) * vec2(1.0, 1.25));
        c += cSun * (exp(-sd * 9.0) * 0.55 + exp(-sd * 2.6) * 0.22);
        float streak = fbm(vec2(q.x * 2.2 + uTime * 0.004, v * 26.0));
        c = mix(c, cHor * 1.08, smoothstep(0.55, 0.8, streak) * smoothstep(0.02, 0.06, v) * (1.0 - smoothstep(0.12, 0.2, v)) * 0.35);
        if (v < 0.0) {
          float k = -v;
          float puff = fbm(vec2(q.x * 7.0 + uTime * 0.006, k * 30.0 - uTime * 0.01));
          vec3 sea = mix(cSea, cSeaDeep, smoothstep(0.0, 0.32, k));
          sea = mix(sea, cHor, (1.0 - smoothstep(0.0, 0.03, k)) * 0.7);
          sea += cSun * exp(-abs(q.x - uSun.x) * 9.0) * exp(-k * 9.0) * 0.4;
          sea = mix(sea, sea * 1.18 + vec3(0.06, 0.03, 0.05), smoothstep(0.5, 0.78, puff));
          c = mix(c, sea, smoothstep(0.0, 0.006, k));
        }
        c += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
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

function sunModel() {
  const R = 14, m = new VoxelModel(1);
  const ramp = [0xff7a4a, 0xff9050, 0xffaa58, 0xffc462, 0xffd870, 0xffe88a, 0xfff2b0];
  for (let x = -R; x <= R; x++)
    for (let y = -R; y <= R; y++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d > R) continue;
      const k = (y + R) / (2 * R), c = ramp[Math.min(ramp.length - 1, Math.floor(k * ramp.length))];
      m.set(x, y, 0, d > R - 1.2 ? new THREE.Color(c).lerp(new THREE.Color(0xffffff), 0.15).getHex() : c);
    }
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
  mat.color.setScalar(1.9);
  const mesh = new THREE.Mesh(trim(m.geometry(0), BACK), mat);
  mesh.geometry.translate(0, 0, -0.5);
  return mesh;
}

function cloudGeometry(r, w, h) {
  const m = new VoxelModel(1);
  const blobs = [];
  for (let i = 0; i < 4 + Math.floor(r() * 3); i++) blobs.push([(r() - 0.5) * w, (r() - 0.3) * h * 0.6, h * (0.45 + r() * 0.45)]);
  for (const [bx, by, br] of blobs)
    for (let x = Math.floor(bx - br * 1.6); x <= bx + br * 1.6; x++)
      for (let y = Math.floor(by - br); y <= by + br; y++)
        for (let z = -2; z <= 2; z++) {
          if (((x - bx) / 1.6) ** 2 + (y - by) ** 2 + (z * br * 0.4) ** 2 > br * br || y < -h * 0.25) continue;
          const k = (y + h * 0.25) / (h * 1.2);
          m.set(x, y, z, k < 0.18 ? 0xffd49a : k < 0.42 ? 0xffb6a6 : k < 0.7 ? 0xf49ab8 : 0xd894c8);
        }
  return trim(m.geometry(0.02), BACK);
}

export function addSky(scene, camera) {
  const r = rng(5151), root = new THREE.Group();
  root.name = "sky";
  scene.add(root);
  scene.background = new THREE.Color(0xf0a090);
  const sky = dome(), sun = sunModel();
  root.add(sky, sun);
  const cloudMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, depthWrite: false });
  const geos = [0, 1, 2, 3].map((i) => cloudGeometry(rng(40 + i), 18 + i * 4, 6 + (i % 2) * 2));
  const CL = [[-0.42, 0.06, 2.6, 0], [-0.16, 0.025, 3.2, 1], [0.12, 0.05, 2.4, 2], [0.38, 0.1, 2.8, 3], [0.6, 0.035, 3.0, 1], [-0.7, 0.13, 2.2, 2], [0.0, 0.2, 1.8, 3], [-0.3, 0.24, 2.0, 0], [0.34, 0.27, 1.7, 2]];
  const herds = geos.map((g, i) => {
    const im = new THREE.InstancedMesh(g, cloudMat, CL.filter((c) => c[3] === i).length);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.renderOrder = -4;
    im.userData.n = 0;
    root.add(im);
    return im;
  });
  const clouds = CL.map(([u, v, s, g]) => {
    const im = herds[g], slot = im.userData.n++;
    return { im, slot, u, v, s, speed: 0.0016 + r() * 0.0018 };
  });
  const mtx = new THREE.Matrix4();
  const bank = new THREE.Mesh(cloudGeometry(rng(99), 60, 4), cloudMat);
  bank.userData = { u: -0.04, v: -0.004, s: 3.6 };
  bank.renderOrder = -3;
  root.add(bank);
  sun.renderOrder = -5;

  const state = { sunX: 0.5, hor: 0.085 };
  let lastFov = -1, lastAspect = -1;
  const place = () => {
    lastFov = camera.fov;
    lastAspect = camera.aspect;
    const th = Math.tan((camera.fov * Math.PI) / 360), hw = th * camera.aspect;
    const portrait = camera.aspect < 1.4;
    const sx = portrait ? -0.12 : 0.02, sy = portrait ? 0.5 : 0.62;
    const hor = sy * th - (portrait ? 0.03 : 0.045);
    const u = sx * hw, v = sy * th;
    sun.position.set(u * D_SUN, v * D_SUN, -D_SUN);
    sun.scale.setScalar(portrait ? 4.6 : 5.6);
    sky.material.uniforms.uSun.value.set(u, v);
    sky.material.uniforms.uHor.value = hor;
    state.sunX = (sx + 1) / 2;
    state.hor = hor;
    bank.position.set(u * D_CLOUD, (hor + 0.004) * D_CLOUD, -D_CLOUD);
    bank.scale.setScalar(bank.userData.s);
    state.hw = hw;
  };

  function update(dt, t) {
    root.position.copy(camera.position);
    root.quaternion.copy(camera.quaternion);
    if (camera.fov !== lastFov || camera.aspect !== lastAspect) place();
    sky.material.uniforms.uTime.value = t;
    sun.material.color.setScalar(1.85 + Math.sin(t * 0.7) * 0.08);
    const span = state.hw * 1.3;
    for (let i = 0; i < clouds.length; i++) {
      const d = clouds[i];
      d.u += d.speed * dt;
      if (d.u > 1.3) d.u = -1.3;
      mtx.makeScale(d.s, d.s, d.s).setPosition(d.u * span * D_CLOUD, (state.hor + d.v) * D_CLOUD, -D_CLOUD);
      d.im.setMatrixAt(d.slot, mtx);
    }
    for (let i = 0; i < herds.length; i++) herds[i].instanceMatrix.needsUpdate = true;
  }

  return { update, state };
}
