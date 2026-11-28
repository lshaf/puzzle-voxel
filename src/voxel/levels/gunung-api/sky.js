import * as THREE from "three";
import { VoxelModel, rng, pick, patch } from "../../kit.js";
import { C } from "./palette.js";
import { U } from "./mats.js";
import { shore, SEA } from "./ground.js";
import { facing, notDown } from "./trim.js";

const col = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime, cTop: { value: col(0x5a3a8a) }, cMid: { value: col(0xd06a8a) }, cLow: { value: col(0xf6a882) }, uDusk: { value: 0 } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uDusk;
      uniform vec3 cTop, cMid, cLow;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float v = d.y / max(-d.z, 0.05);
        vec3 c = mix(cLow, cMid, smoothstep(0.1, 0.32, v));
        c = mix(c, cTop, smoothstep(0.3, 0.55, v));
        c = mix(c, c * vec3(0.78, 0.7, 0.95), uDusk);
        float st = step(0.997, hash(floor(gl_FragCoord.xy / 3.0))) * smoothstep(0.32, 0.5, v) * uDusk;
        c += st * 0.8;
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 12), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function sea() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: U.uTime, uDusk: { value: 0 },
      cNear: { value: col(0x3a7aa8) }, cMid: { value: col(0x7a6ab0) }, cHaze: { value: col(0xf2a48a) }, cPink: { value: col(0xe88aa0) },
      uGlint: { value: new THREE.Vector3(-0.42, 0.2, -1).normalize() },
    },
    vertexShader: `
      varying vec3 vWp;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWp = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime, uDusk;
      uniform vec3 cNear, cMid, cHaze, cPink, uGlint;
      varying vec3 vWp;
      void main() {
        float dist = length(vWp.xz - vec2(190.0, 112.0));
        float w = sin(vWp.x * 0.08 + uTime * 0.6) * sin(vWp.z * 0.11 - uTime * 0.45) + 0.6 * sin((vWp.x + vWp.z) * 0.05 + uTime * 0.3);
        vec3 c = mix(cNear, cMid, smoothstep(200.0, 640.0, dist));
        c = mix(c, cPink, smoothstep(0.4, 1.4, w) * 0.22);
        c += 0.035 * w;
        vec3 v = normalize(vWp - cameraPosition);
        vec3 n = normalize(vec3(w * 0.08 + sin(vWp.x * 0.9 + uTime * 2.0) * 0.04, 1.0, w * 0.06 + sin(vWp.z * 0.8 - uTime * 1.7) * 0.04));
        float g = pow(max(dot(reflect(v, n), uGlint), 0.0), 14.0);
        float sp = smoothstep(0.55, 1.0, sin(vWp.x * 0.6 + uTime * 2.6) * sin(vWp.z * 0.7 - uTime * 2.1));
        c += vec3(1.0, 0.82, 0.55) * g * (0.35 + sp * 1.6) * (1.0 - uDusk * 0.6);
        c = mix(c, cHaze * (1.0 - uDusk * 0.25), smoothstep(420.0, 1100.0, dist));
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    fog: false,
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(3600, 3600).rotateX(-Math.PI / 2), mat);
  m.position.set(190, SEA, 100);
  m.receiveShadow = false;
  return m;
}

function foam(r) {
  const m = new VoxelModel(1);
  for (let x = -50; x < 432; x++)
    for (let z = -70; z < 296; z++) {
      const s = shore(x, z);
      if (s < 1 || s > 1.013) continue;
      if (patch(x * 2.1, z * 1.7) < -0.55) continue;
      m.set(x, 0, z, s < 1.006 ? 0xfff6ee : 0xd8eef4);
    }
  const geo = facing(m.geometry(0), null, (n) => n.y > 0.5);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float ph = sin(uTime * 1.2 + position.x * 0.13 + position.z * 0.11);
      transformed.y += ph * 0.25 - 0.3;`,
    );
  };
  mat.customProgramCacheKey = () => "gunung-foam";
  mat.color.setScalar(0.92);
  const o = new THREE.Mesh(geo, mat);
  o.position.y = SEA - 0.4;
  o.castShadow = false;
  o.receiveShadow = false;
  return o;
}

function islets() {
  const m = new VoxelModel(3), r = rng(919);
  const spots = [[-170, -160, 7, 0], [520, -220, 9, 1], [-230, 190, 5, 0], [600, 110, 6, 0], [200, -360, 6, 0]];
  for (const [ix, iz, rad, volc] of spots) {
    const cx = Math.round(ix / 3), cz = Math.round(iz / 3);
    for (let x = -rad - 3; x <= rad + 3; x++)
      for (let z = -rad - 3; z <= rad + 3; z++) {
        const d = Math.hypot(x, z * 1.2) + patch(x * 7 + ix, z * 7) * 1.4;
        if (d > rad) continue;
        const h = volc ? Math.round((1 - d / rad) * rad * 1.3) : Math.round((1 - (d / rad) ** 2) * rad * 0.5 + r() * 1.2);
        for (let y = -1; y <= h; y++) m.set(cx + x, y, cz + z, y === h ? (volc && d < 1.5 ? 0xff9a3a : d < rad * 0.6 && !volc ? pick(C.palmLeaf, r()) : 0x6a5a7a) : y < 0 ? 0xf2c68e : 0x5a4a6a);
      }
  }
  const o = new THREE.Mesh(facing(m.geometry(0.05), null, notDown), new THREE.MeshLambertMaterial({ vertexColors: true }));
  o.position.y = SEA - 2;
  o.castShadow = false;
  o.receiveShadow = false;
  return o;
}

function cloudGeo(r) {
  const m = new VoxelModel(5);
  const blobs = [[0, 0, 0, 3.2], [4, 0.3, 0.4, 2.5], [-4, 0, -0.3, 2.4], [1.5, 1.2, 0, 2.1], [7, -0.3, 0, 1.6], [-7, -0.2, 0.4, 1.5]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -5; x <= 5; x++)
      for (let y = -2; y <= 3; y++)
        for (let z = -3; z <= 3; z++) {
          const yy = y * 2.6;
          if (x * x + yy * yy + z * z * 1.4 > rad * rad) continue;
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 0 ? 0xffe0b0 : y === 0 ? 0xf6a890 : 0xb87aa8);
        }
  const g = m.geometry(0.03);
  g.center();
  return facing(g, null, notDown);
}

export function addSky(scene, camera) {
  const r = rng(5151);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0xf2a48a);
  scene.fog = new THREE.Fog(0xf0a088, 640, 1500);
  const sky = dome();
  domeG.add(sky);
  const water = sea();
  root.add(water, foam(r), islets());
  const cmat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: true });
  const clouds = new THREE.InstancedMesh(cloudGeo(r), cmat, 9);
  clouds.frustumCulled = false;
  clouds.castShadow = false;
  const puffs = [];
  for (let i = 0; i < 9; i++) puffs.push({ x: -300 + r() * 980, y: 20 + r() * 70, z: -240 - r() * 260, s: 0.7 + r() * 0.8, v: 1.5 + r() * 2.5 });
  root.add(clouds);
  const m4 = new THREE.Matrix4();
  const dusk = (k) => {
    sky.material.uniforms.uDusk.value = k;
    water.material.uniforms.uDusk.value = k;
    cmat.color.setRGB(1 - k * 0.25, 1 - k * 0.3, 1 - k * 0.05);
  };
  function update(dt, t) {
    domeG.position.copy(camera.position);
    domeG.quaternion.copy(camera.quaternion);
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      p.x += p.v * dt;
      if (p.x > 720) p.x = -360;
      m4.makeScale(p.s * 1.4, p.s * 0.6, p.s).setPosition(p.x, p.y + Math.sin(t * 0.15 + i) * 2, p.z);
      clouds.setMatrixAt(i, m4);
    }
    clouds.instanceMatrix.needsUpdate = true;
  }
  return { update, dusk };
}
