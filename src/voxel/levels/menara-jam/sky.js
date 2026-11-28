import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { gearGeo } from "./shapes.js";

const col = (h) => new THREE.Color(h);
export const SUNDISC = { x: -60, y: -6, z: -330, r: 40 };

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uSet: { value: 0 },
      uSun: { value: new THREE.Vector3(SUNDISC.x - 120, SUNDISC.y - 250, SUNDISC.z - 410).normalize() },
      cHigh: { value: col(0xffc890) }, cMid: { value: col(0xf6a07a) }, cLow: { value: col(0xd88aa0) }, cDeep: { value: col(0x8a7ac0) },
      cGlow: { value: col(0xffd890) }, cDusk: { value: col(0xf08aa0) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = (modelMatrix * vec4(position, 0.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uSet;
      uniform vec3 uSun, cHigh, cMid, cLow, cDeep, cGlow, cDusk;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float v = d.y;
        vec3 c = mix(cHigh, cDusk, uSet * 0.5);
        c = mix(c, cMid, smoothstep(-0.1, -0.3, v));
        c = mix(c, cLow, smoothstep(-0.28, -0.52, v));
        c = mix(c, cDeep, smoothstep(-0.5, -0.9, v));
        float s = max(dot(d, uSun), 0.0);
        c += cGlow * (pow(s, 5.0) * (0.42 - 0.12 * uSet) + pow(s, 36.0) * 0.3);
        float band = sin(v * 60.0 + atan(d.z, d.x) * 3.0 + uTime * 0.05) * 0.5 + 0.5;
        c += vec3(1.0, 0.85, 0.7) * pow(band, 12.0) * 0.04 * smoothstep(-0.05, -0.35, v);
        vec2 g = floor(vec2(atan(d.z, d.x) * 140.0, v * 140.0));
        float h = hash(g);
        float tw = step(0.992, h) * pow(0.5 + 0.5 * sin(uTime * (1.2 + h * 2.0) + h * 50.0), 6.0);
        c += vec3(1.0, 0.95, 0.85) * tw * (0.15 + 0.35 * uSet) * smoothstep(-0.05, -0.3, v);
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
    uniforms: { uTime: { value: 0 }, uSet: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime, uSet;
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float r = length(p), a = atan(p.y, p.x);
        float glow = exp(-r * 4.0) * 0.55 * smoothstep(1.0, 0.55, r);
        float rays = pow(0.5 + 0.5 * sin(a * 14.0 + uTime * 0.12), 10.0) * exp(-r * 2.6) * 0.22 * smoothstep(1.0, 0.45, r);
        vec3 c = mix(vec3(1.0, 0.78, 0.5), vec3(1.0, 0.6, 0.55), uSet) * glow + vec3(1.0, 0.88, 0.62) * rays;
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

function puffGeo(seed, w, h, d) {
  const r = rng(seed), m = new Vox(2);
  for (let i = 0; i < 6; i++) {
    const cx = (r() - 0.5) * w, cy = r() * h * 0.4, cz = (r() - 0.5) * d, rr = 2 + r() * 3;
    for (let x = -6; x <= 6; x++) for (let y = -3; y <= 5; y++) for (let z = -6; z <= 6; z++) {
      if (Math.hypot(x, y * 1.3, z) > rr) continue;
      const yy = Math.round(cy + y);
      if (yy < 0) continue;
      m.set(Math.round(cx + x), yy, Math.round(cz + z), yy > 3 ? 0xfff0dc : yy > 1 ? pick([0xffd8bc, 0xffcfc0], r()) : pick([0xe8b0b8, 0xdca4c0], r()));
    }
  }
  const g = m.geometry(0.04), idx = g.index.array, nor = g.attributes.normal.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3;
    if (nor[a + 1] < -0.5 || nor[a + 2] < -0.5) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
  return g;
}

function islet(m, ox, oy, oz, rad, r, kind) {
  for (let y = 0; y > -rad * 1.5; y--)
    for (let x = -rad - 1; x <= rad + 1; x++)
      for (let z = -rad - 1; z <= rad + 1; z++) {
        const k = rad * (1 + y / (rad * 1.6)) + r() * 0.7;
        if (x * x + z * z > k * k) continue;
        m.set(ox + x, oy + y, oz + z, y === 0 ? pick(C.grass, r()) : y > -2 ? pick(C.cliff, r()) : pick(C.cliffDeep, r()));
      }
  if (kind === 0) {
    m.box(ox - 1, oy + 1, oz - 1, 3, 8, 3, C.stone[0]);
    m.box(ox - 1, oy + 5, oz + 2, 3, 3, 1, C.face[0]);
    m.set(ox, oy + 6, oz + 2, C.hand);
    for (let j = 0; j < 3; j++) m.box(ox - 2 + j, oy + 9 + j, oz - 2 + j, 5 - j * 2, 1, 5 - j * 2, C.roof[j % 3]);
  } else if (kind === 1) {
    m.box(ox - 2, oy + 1, oz - 2, 4, 4, 4, C.brick[0]);
    for (let j = 0; j < 3; j++) m.box(ox - 2 + j, oy + 5 + j, oz - 2, 4 - j * 2, 1, 4, C.tile[j % 3]);
    m.box(ox + 2, oy + 2, oz - 1, 1, 1, 1, C.window);
  } else {
    for (let i = 0; i < 3; i++) {
      const x = Math.round((r() - 0.5) * rad), z = Math.round((r() - 0.5) * rad);
      m.box(x + ox, oy + 1, z + oz, 1, 2, 1, C.bark[0]);
      m.box(x + ox - 1, oy + 3, z + oz - 1, 3, 2, 3, pick(C.leaf, r()));
    }
  }
}

export function addSky(scene, camera) {
  const r = rng(1515);
  scene.background = new THREE.Color(0xf0a888);
  scene.fog = new THREE.Fog(0xf4b494, 560, 1300);
  const root = new THREE.Group();
  scene.add(root);
  const sky = dome();
  root.add(sky);

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(SUNDISC.r, 40), sunMat);
  sun.position.set(SUNDISC.x, SUNDISC.y, SUNDISC.z);
  sun.lookAt(camera.position);
  const hl = halo();
  hl.scale.setScalar(SUNDISC.r * 5);
  hl.position.set(SUNDISC.x, SUNDISC.y, SUNDISC.z - 2);
  hl.lookAt(camera.position);
  root.add(hl, sun);

  const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a1c18 });
  const puffs = [];
  const sea = new THREE.InstancedMesh(puffGeo(71, 22, 6, 12), cloudMat, 18);
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + r() * 0.3, d = 170 + r() * 230;
    puffs.push({ i, x: 120 + Math.cos(a) * d * 1.4, y: -90 - r() * 70, z: 40 + Math.sin(a) * d * 0.8, s: 2.2 + r() * 1.6, v: 0.8 + r() * 1.6 });
  }
  for (let i = 0; i < 8; i++) puffs[i] = { i, x: -220 + i * 80 + r() * 30, y: -40 - r() * 30, z: -200 - r() * 80, s: 2.6 + r() * 1.4, v: 0.5 + r() * 0.6 };
  sea.frustumCulled = false;
  sea.castShadow = false;
  root.add(sea);

  const im = new Vox(2);
  [[-48, -12, 10, 6, 0], [150, -22, -60, 5, 1], [176, -8, -12, 4, 2], [-40, -30, 120, 5, 1], [182, -18, 110, 5, 2]].forEach(([x, y, z, rad, k]) => islet(im, x, y, z, rad, r, k));
  const isles = new THREE.Mesh(im.geometry(0.04, { cull: true, margin: 40 }), cloudMat);
  root.add(isles);

  const bigGearMat = new THREE.MeshLambertMaterial({ color: 0xf2b08a, emissive: 0x6a3428 });
  const bgGeo = gearGeo(14, 16, { thick: 2, rnd: r });
  const bgears = new THREE.InstancedMesh(bgGeo, bigGearMat, 2);
  const GP = [[-14, -4, -80, 2, 1], [44, 30, -200, 2.4, -1.3]];
  bgears.frustumCulled = false;
  bgears.castShadow = false;
  root.add(bgears);

  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -3, 1, -1, -1.2, 0, 0.4, 0, 0, 0, 3, 1, -1, 1.2, 0, 0.4], 3));
  birdGeo.computeVertexNormals();
  const birds = new THREE.InstancedMesh(birdGeo, new THREE.MeshBasicMaterial({ color: 0x5a3a4a, side: THREE.DoubleSide, fog: false }), 7);
  birds.frustumCulled = false;
  const BP = Array.from({ length: 7 }, (_, i) => ({ ox: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 7, oz: Math.ceil(i / 2) * 6, p: r() * 6 }));
  root.add(birds);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), pv = new THREE.Vector3(), sv = new THREE.Vector3();
  const state = { set: 0, run: 0 };
  let slow = 0, gearA = 0, flockX = -200;

  function update(dt, t) {
    sky.position.copy(camera.position);
    sky.material.uniforms.uTime.value = t;
    sky.material.uniforms.uSet.value = state.set;
    hl.material.uniforms.uTime.value = t;
    hl.material.uniforms.uSet.value = state.set;
    sun.position.y = SUNDISC.y - state.set * 26;
    hl.position.y = sun.position.y;
    sunMat.color.setRGB(1, 0.86 - state.set * 0.16, 0.62 - state.set * 0.12).multiplyScalar(1.5);
    gearA += dt * (0.05 + state.run * 0.25);
    for (let i = 0; i < GP.length; i++) {
      const [x, y, z, s, dir] = GP[i];
      q.setFromEuler(e.set(0, 0, gearA * dir * (6 / s)));
      bgears.setMatrixAt(i, m4.compose(pv.set(x, y, z), q, sv.set(s, s, s)));
    }
    bgears.instanceMatrix.needsUpdate = true;
    flockX += dt * 14;
    if (flockX > 460) flockX = -260;
    for (let i = 0; i < BP.length; i++) {
      const b = BP[i], flap = 0.4 + Math.abs(Math.sin(t * 7 + b.p)) * 0.9;
      q.setFromEuler(e.set(0, -Math.PI / 2, 0));
      birds.setMatrixAt(i, m4.compose(pv.set(flockX - b.oz, 120 + Math.sin(t * 0.8 + b.p) * 2, -160 + b.ox), q, sv.set(1.6, 1.6 * flap, 1.6)));
    }
    birds.instanceMatrix.needsUpdate = true;
    slow -= dt;
    if (slow > 0) return;
    slow = 0.06;
    for (const p of puffs) {
      p.x += p.v * 0.06;
      if (p.x > 560) p.x = -320;
      m4.makeScale(p.s, p.s * 0.8, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
      sea.setMatrixAt(p.i, m4);
    }
    sea.instanceMatrix.needsUpdate = true;
    isles.position.y = Math.sin(t * 0.35) * 2;
  }

  return { update, state };
}
