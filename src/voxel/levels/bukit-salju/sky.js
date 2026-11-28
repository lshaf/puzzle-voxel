import * as THREE from "three";
import { VoxelModel, rng, pick, patch } from "../../kit.js";
import { C } from "./palette.js";
import { facing, notDown } from "./trim.js";

const lin = (hex) => new THREE.Color(hex);

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector2(-0.42, 0.24) },
      cTop: { value: lin(0x3a7fd2) },
      cMid: { value: lin(0x76b0e8) },
      cLow: { value: lin(0xb6d4f0) },
      cHaze: { value: lin(0xcfe2f4) },
      cSun: { value: lin(0xfff2d6) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec2 uSun;
      uniform vec3 cTop, cMid, cLow, cHaze, cSun;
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
        col = mix(col, cLow, smoothstep(-0.45, -0.12, v));
        col = mix(col, cMid, smoothstep(-0.1, 0.16, v));
        col = mix(col, cTop, smoothstep(0.14, 0.45, v));
        float md = length((q - uSun) * vec2(1.0, 1.15));
        col += cSun * (exp(-md * 9.0) * 0.42 + exp(-md * 2.6) * 0.14);
        vec2 w = q * vec2(2.2, 6.5) + vec2(uTime * 0.004, 0.0);
        float n = fbm(w), n2 = fbm(w * 1.9 + 5.0);
        float cl = smoothstep(0.5, 0.78, n) * smoothstep(-0.2, 0.06, v);
        col = mix(col, mix(vec3(0.97, 0.98, 1.0), cLow, 0.35 * (1.0 - n2)), cl * 0.75);
        col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) / 255.0;
        gl_FragColor = vec4(col * 0.9, 1.0);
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

function cloudGeo(r, s, flat) {
  const m = new VoxelModel(s);
  const blobs = [[0, 0, 0, 3.4], [4, 0.4, 0.5, 2.8], [-4, 0, -0.5, 2.6], [1.5, 1.6, 0, 2.3], [7, -0.3, 0, 1.9], [-7, -0.4, 0.5, 1.7], [2, -0.5, 2.5, 2.2]];
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -5; x <= 5; x++)
      for (let y = -3; y <= 4; y++)
        for (let z = -4; z <= 4; z++) {
          const yy = y * (flat ? 2.6 : 1.9);
          if (x * x + yy * yy + z * z * 1.3 > rad * rad) continue;
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 0 ? 0xffffff : y === 0 ? 0xe6eef8 : 0xc2d2ea);
        }
  const g = m.geometry(0.03);
  g.center();
  return facing(g, null, notDown);
}

function islet(r, rad) {
  const m = new VoxelModel(2);
  for (let y = 0; y > -rad * 1.7; y--)
    for (let x = -rad; x <= rad; x++)
      for (let z = -rad; z <= rad; z++) {
        const k = rad * (1 + y / (rad * 1.8)) + r() * 0.8;
        if (x * x + z * z > k * k) continue;
        m.set(x, y, z, y === 0 ? pick(C.snow, r()) : y === -1 ? C.snow[0] : y > -3 ? pick(C.soil, r()) : pick(C.stone, r()));
      }
  for (let i = 0; i < 3; i++) {
    const x = Math.round((r() - 0.5) * rad), z = Math.round((r() - 0.5) * rad), h = 3 + Math.floor(r() * 4);
    for (let y = 1; y <= h; y++) {
      const w = Math.max(0, Math.round((h - y) * 0.45));
      for (let dx = -w; dx <= w; dx++) for (let dz = -w; dz <= w; dz++) m.set(x + dx, y, z + dz, y === h || (Math.abs(dx) === w && r() < 0.4) ? C.snow[3] : pick(C.needle, r()));
    }
  }
  for (let i = 0; i < rad; i++) {
    const a = r() * 6.28, d = rad * 0.8;
    const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
    for (let y = -1; y > -1 - (2 + Math.floor(r() * 4)); y--) m.set(x, y - 1, z, C.ice[2]);
  }
  const o = m.mesh();
  o.geometry = facing(o.geometry, null, notDown);
  o.castShadow = false;
  o.receiveShadow = false;
  return o;
}

export function addSky(scene, camera) {
  const r = rng(7171);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0xb8d4f0);
  scene.fog = new THREE.Fog(0xc4dcf2, 560, 1300);
  const sky = dome();
  domeG.add(sky);

  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const puffs = [];
  const high = new THREE.InstancedMesh(cloudGeo(r, 6, false), mat, 12);
  for (let i = 0; i < 12; i++) puffs.push({ mesh: high, i, x: -260 + r() * 760, y: 30 + r() * 110, z: -220 - r() * 360, s: 0.8 + r() * 0.8, v: 2 + r() * 3 });
  const sea = new THREE.InstancedMesh(cloudGeo(r, 5, false), mat, 16);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + r() * 0.3, d = 220 + r() * 200;
    puffs.push({ mesh: sea, i, x: 120 + Math.cos(a) * d * 1.3, y: -120 - r() * 50, z: 40 + Math.sin(a) * d * 0.8, s: 0.8 + r() * 0.7, v: 1 + r() * 1.5 });
  }
  for (const c of [high, sea]) {
    c.frustumCulled = false;
    c.castShadow = false;
    c.receiveShadow = false;
    root.add(c);
  }

  const isles = [[-62, -14, 30, 6], [300, -22, 60, 5], [262, 6, -40, 7], [-40, -30, 170, 4], [150, -10, -110, 5]].map(([x, y, z, rad], i) => {
    const g = islet(rng(500 + i), rad);
    g.position.set(x, y, z);
    g.userData = { y, p: i * 1.9 };
    root.add(g);
    return g;
  });

  const m4 = new THREE.Matrix4();
  return function update(dt, t) {
    domeG.position.copy(camera.position);
    domeG.quaternion.copy(camera.quaternion);
    sky.material.uniforms.uTime.value = t;
    for (let i = 0; i < puffs.length; i++) {
      const p = puffs[i];
      p.x += p.v * dt;
      if (p.x > 620) p.x = -380;
      m4.makeScale(p.s, p.s * 0.8, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
      p.mesh.setMatrixAt(p.i, m4);
    }
    high.instanceMatrix.needsUpdate = true;
    sea.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < isles.length; i++) {
      const g = isles[i];
      g.position.y = g.userData.y + Math.sin(t * 0.5 + g.userData.p) * 3;
      g.rotation.y = Math.sin(t * 0.12 + g.userData.p) * 0.25;
    }
  };
}
