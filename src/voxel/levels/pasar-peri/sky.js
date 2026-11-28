import * as THREE from "three";
import { VoxelModel, rng, pick } from "../../kit.js";
import { EYE } from "./layout.js";

const lin = (hex) => new THREE.Color(hex);
const STONE = [0x2e2a52, 0x37305e, 0x282448, 0x332c58];
const TOP = [0x34406a, 0x2e3a62, 0x3a4672];
const WALL = [0x3e3466, 0x463a72, 0x3a3060];
const ROOF = [[0x5a2e5e, 0x6a3468], [0x2e4a6a, 0x365476], [0x6a3a4a, 0x7a4456]];
const WIN = [0xffb860, 0xffd890, 0xff9a6a, 0xffc878];
const LANTERN = [0xff8a3a, 0xff6a7a, 0xffc94a, 0xff9ab8, 0xffb050];

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uFest: { value: 0 },
      cTop: { value: lin(0x0a1238) },
      cMid: { value: lin(0x1c2a6a) },
      cGlow: { value: lin(0xc05a8a) },
      cHot: { value: lin(0xff9a6a) },
      cLow: { value: lin(0x3a2a6a) },
      cDeep: { value: lin(0x0c1436) },
      cCloudA: { value: lin(0xffa890) },
      cCloudB: { value: lin(0x6a5a9a) },
      cBand: { value: lin(0x8aa0ff) },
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
      uniform vec3 cTop, cMid, cGlow, cHot, cLow, cDeep, cCloudA, cCloudB, cBand;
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
        float wide = 0.75 + 0.25 * cos(q.x * 2.2);
        vec3 col = cDeep;
        col = mix(col, cLow, smoothstep(-0.4, -0.08, v));
        col = mix(col, cGlow, smoothstep(-0.1, 0.05, v) * (0.75 + 0.25 * wide));
        col = mix(col, cMid, smoothstep(0.1, 0.22, v));
        col = mix(col, cTop, smoothstep(0.2, 0.34, v));
        float hot = exp(-pow((v - 0.07) * 13.0, 2.0)) * wide;
        col += cHot * hot * (0.32 + uFest * 0.4);
        col += cGlow * exp(-pow((v - 0.12) * 6.0, 2.0)) * (0.12 + uFest * 0.18);
        vec2 w = q * vec2(1.4, 10.0) + vec2(uTime * 0.004, 0.0);
        float n = fbm(w), n2 = fbm(w * 1.8 + 5.0);
        float cl = smoothstep(0.55, 0.78, n) * smoothstep(0.0, 0.07, v) * (1.0 - smoothstep(0.16, 0.26, v));
        vec3 cc = mix(cCloudB, cCloudA, clamp(n2 * 1.2 - 0.3 + hot * 0.9, 0.0, 1.0));
        col = mix(col, cc * (0.75 + uFest * 0.25), cl * 0.55);
        float up = smoothstep(0.13, 0.3, v);
        float band = exp(-pow((v - 0.3 - q.x * 0.22) * 7.0, 2.0)) * fbm(q * 7.0 + 2.0);
        col += cBand * band * 0.1 * up;
        vec2 sq = q * 240.0, cell = floor(sq);
        float h = hash(cell), h2 = hash(cell + 17.3);
        vec2 off = vec2(hash(cell + 3.1), hash(cell + 9.7)) * 0.5 + 0.25;
        float sd = length(fract(sq) - off);
        float star = step(0.9955, h) * smoothstep(0.42, 0.08, sd);
        float tw = 0.55 + 0.45 * sin(uTime * (1.2 + h2 * 3.5) + h2 * 40.0);
        float big = step(0.9992, h) * smoothstep(0.5, 0.0, sd) * (0.6 + 0.4 * sin(uTime * 2.4 + h2 * 20.0));
        col += (star * tw * 0.75 + big * 1.1) * up * (1.0 - cl) * (1.0 - 0.45 * uFest);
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
          m.set(Math.round(cx) + x, Math.round(cy) + y, Math.round(cz) + z, y > 1 ? 0xd8a8c0 : y > 0 ? 0x9a88c8 : y === 0 ? 0x6a64a8 : 0x3a3a78);
        }
  const g = m.geometry(0.03);
  g.center();
  return g;
}

function cull(g, ox, oy, oz) {
  const pos = g.attributes.position.array, nor = g.attributes.normal.array, idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3;
    if (nor[a] * (EYE[0] - ox - pos[a]) + nor[a + 1] * (EYE[1] - oy - pos[a + 1]) + nor[a + 2] * (EYE[2] - oz - pos[a + 2]) > 0) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  g.setIndex(keep);
  return g;
}

function town() {
  const r = rng(7707), m = new VoxelModel(2), w = new VoxelModel(2);
  const win = (x, y, z) => {
    m.set(x, y, z, null);
    w.set(x, y, z, pick(WIN, r()));
  };

  function rock(bx, by, bz, rad) {
    for (let y = 0; y > -rad * 1.8; y--)
      for (let x = -rad; x <= rad; x++)
        for (let z = -rad; z <= rad; z++) {
          const k = rad * (1 + y / (rad * 1.9)) + r() * 0.9;
          if (x * x + z * z * 1.3 > k * k) continue;
          m.set(bx + x, by + y, bz + z, y === 0 ? pick(TOP, r()) : pick(STONE, r()));
        }
    for (let i = 0; i < rad; i++) {
      const x = bx + Math.round((r() - 0.5) * rad), z = bz + Math.round((r() - 0.5) * rad * 0.8), len = 2 + Math.floor(r() * 4);
      let y0 = by;
      while (m.has(x, y0 - 1, z)) y0--;
      for (let j = 1; j <= len; j++) m.set(x, y0 - j, z, 0x241e3c);
    }
  }

  function house(x, y, z, wd, h, d, roof) {
    m.box(x, y, z, wd, h, d, () => pick(WALL, r()));
    for (let k = 0; k <= Math.ceil(wd / 2); k++) m.box(x - 1 + k, y + h + k, z - 1, Math.max(1, wd + 2 - k * 2), 1, d + 2, () => pick(roof, r()));
    for (let i = 1; i < wd - 1; i += 2) for (let j = 1; j < h - 1; j += 2) if (r() < 0.75) win(x + i, y + j, z + d - 1);
    if (r() < 0.6) m.box(x + wd - 2, y + h, z + 1, 1, 3, 1, 0x2a2244);
  }

  function shroom(x, y, z, h, cr) {
    m.box(x - 1, y, z - 1, 3, h, 3, () => pick([0x5a4e7a, 0x52466e], r()));
    for (let j = 2; j < h - 1; j += 3) win(x, y + j, z + 1);
    for (let yy = 0; yy <= cr; yy++)
      for (let xx = -cr - 1; xx <= cr + 1; xx++)
        for (let zz = -cr - 1; zz <= cr + 1; zz++) {
          const e = xx * xx + zz * zz + yy * yy * 2.2;
          if (e > (cr + 0.6) * (cr + 0.6)) continue;
          m.set(x + xx, y + h + yy, z + zz, r() < 0.12 && yy > 0 ? 0xb8a8d8 : pick([0x7a2e5a, 0x8a3a66, 0x6e2852], r()));
        }
  }

  function pagoda(x, y, z, levels) {
    let s = 7, yy = y;
    for (let l = 0; l < levels; l++) {
      const o = (7 - s) / 2;
      m.box(x + o, yy, z + o, s, 3, s, () => pick(WALL, r()));
      for (let i = 1; i < s - 1; i += 2) win(x + o + i, yy + 1, z + o + s - 1);
      m.box(x + o - 1, yy + 3, z + o - 1, s + 2, 1, s + 2, () => pick(ROOF[1], r()));
      yy += 4;
      s = Math.max(3, s - 2);
    }
    m.box(x + 3, yy, z + 3, 1, 3, 1, 0x2a2244);
    w.set(x + 3, yy + 3, z + 3, 0xffe0a0);
  }

  rock(-35, -30, -105, 11);
  house(-44, -29, -110, 6, 5, 5, ROOF[0]);
  shroom(-30, -29, -100, 9, 4);
  house(-24, -29, -112, 5, 4, 4, ROOF[2]);
  pagoda(-41, -29, -102, 3);

  rock(100, -40, -150, 14);
  house(86, -39, -156, 7, 6, 5, ROOF[0]);
  pagoda(96, -39, -150, 4);
  shroom(110, -39, -146, 11, 5);
  house(114, -39, -160, 6, 5, 5, ROOF[2]);
  shroom(90, -39, -142, 6, 3);

  rock(175, -32, -115, 10);
  house(168, -31, -118, 6, 5, 5, ROOF[1]);
  shroom(180, -31, -110, 8, 4);
  house(176, -31, -124, 5, 7, 4, ROOF[0]);

  rock(20, -26, -170, 7);
  pagoda(17, -25, -173, 2);

  const solid = new THREE.Mesh(cull(m.geometry(), 0, 0, 0), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x0c0a20 }));
  solid.castShadow = solid.receiveShadow = false;
  const winMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  winMat.color.setScalar(1.4);
  const lit = new THREE.Mesh(cull(w.geometry(0), 0, 0, 0), winMat);
  lit.castShadow = lit.receiveShadow = false;
  return { solid, lit, winMat };
}

function lanternGeo() {
  const m = new VoxelModel(0.66);
  for (let y = 0; y < 4; y++) {
    const c = y === 0 ? 0xfff4c0 : y === 3 ? 0xffd8a8 : 0xffffff;
    for (let x = 0; x < 3; x++) for (let z = 0; z < 3; z++) if (y < 3 || (x === 1 || z === 1)) m.set(x, y, z, c);
  }
  const g = m.geometry(0);
  g.center();
  return g;
}

export function addSky(scene, camera) {
  const r = rng(1010);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0x121a46);
  scene.fog = new THREE.Fog(0x23285c, 520, 1300);
  const sky = dome(), U = sky.material.uniforms;
  domeG.add(sky);
  const state = { festival: 0 };

  const sea = new THREE.InstancedMesh(cloudGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1a1840 }), 12);
  const puffs = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + r() * 0.3, d = 230 + r() * 180;
    puffs.push({ i, x: 120 + Math.cos(a) * d * 1.3, y: -130 - r() * 60, z: 40 + Math.sin(a) * d * 0.8, s: 0.8 + r() * 0.7, v: 1.5 + r() * 1.5 });
  }
  sea.frustumCulled = false;
  sea.castShadow = sea.receiveShadow = false;
  root.add(sea);

  const tw = town(), townG = new THREE.Group();
  townG.add(tw.solid, tw.lit);
  root.add(townG);

  const NL = 40, lan = new THREE.InstancedMesh(lanternGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), NL);
  const lx = new Float32Array(NL), ly = new Float32Array(NL), lz = new Float32Array(NL), lv = new Float32Array(NL), lp = new Float32Array(NL), ls = new Float32Array(NL);
  const col = new THREE.Color();
  for (let i = 0; i < NL; i++) {
    lx[i] = -220 + r() * 680;
    lz[i] = -60 - r() * 360;
    ly[i] = -170 + r() * 250;
    lv[i] = 4 + r() * 5;
    lp[i] = r() * 6.28;
    ls[i] = 2 + r() * 1.4;
    lan.setColorAt(i, col.setHex(pick(LANTERN, r())).multiplyScalar(2));
  }
  lan.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  lan.frustumCulled = false;
  lan.castShadow = lan.receiveShadow = false;
  lan.count = 10;
  root.add(lan);

  const NF = 200, cube = new THREE.BoxGeometry(1.2, 1.2, 1.2), fw = new THREE.InstancedMesh(cube, new THREE.MeshBasicMaterial({ color: 0xffffff }), NF);
  const fx = new Float32Array(NF), fy = new Float32Array(NF), fz = new Float32Array(NF), fvx = new Float32Array(NF), fvy = new Float32Array(NF), fvz = new Float32Array(NF);
  const fa = new Float32Array(NF), fl = new Float32Array(NF), fs = new Float32Array(NF), dead = new Uint8Array(NF).fill(1);
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), m4 = new THREE.Matrix4();
  for (let i = 0; i < NF; i++) {
    fw.setMatrixAt(i, zero);
    fw.setColorAt(i, col.setRGB(1, 1, 1));
  }
  fw.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fw.frustumCulled = false;
  fw.castShadow = fw.receiveShadow = false;
  root.add(fw);
  let next = 0, live = 0;

  function burst(x, y, z, hex = 0xffc94a) {
    for (let k = 0; k < 40; k++) {
      const i = next;
      next = (next + 1) % NF;
      if (dead[i]) live++;
      const u = r() * 2 - 1, a = r() * 6.2832, q = Math.sqrt(1 - u * u), sp = 34 + r() * 14;
      fx[i] = x; fy[i] = y; fz[i] = z;
      fvx[i] = q * Math.cos(a) * sp; fvy[i] = u * sp + 6; fvz[i] = q * Math.sin(a) * sp;
      fa[i] = 0; fl[i] = 1.3 + r() * 0.6; fs[i] = 1.3 + r() * 0.7; dead[i] = 0;
      fw.setColorAt(i, col.setHex(k % 6 === 0 ? 0xfff4d8 : hex).multiplyScalar(2.5));
    }
    fw.instanceColor.needsUpdate = true;
  }

  function fireworks(dt) {
    if (!live) return;
    const k = Math.pow(0.965, dt * 60);
    for (let i = 0; i < NF; i++) {
      if (dead[i]) continue;
      fa[i] += dt;
      if (fa[i] >= fl[i]) {
        dead[i] = 1;
        live--;
        fw.setMatrixAt(i, zero);
        continue;
      }
      fvy[i] -= 22 * dt;
      fvx[i] *= k; fvy[i] *= k; fvz[i] *= k;
      fx[i] += fvx[i] * dt; fy[i] += fvy[i] * dt; fz[i] += fvz[i] * dt;
      const u = fa[i] / fl[i];
      let s = fs[i] * Math.sqrt(1 - u) * (u < 0.08 ? u / 0.08 : 1);
      if (u > 0.55 && Math.sin(fa[i] * 45 + i * 1.7) < -0.2) s *= 0.25;
      fw.setMatrixAt(i, m4.makeScale(s, s, s).setPosition(fx[i], fy[i], fz[i]));
    }
    fw.instanceMatrix.needsUpdate = true;
  }

  return {
    state,
    burst,
    update(dt, t) {
      const f = state.festival;
      domeG.position.copy(camera.position);
      domeG.quaternion.copy(camera.quaternion);
      U.uTime.value = t;
      U.uFest.value = f;
      for (let i = 0; i < 12; i++) {
        const p = puffs[i];
        p.x += p.v * dt;
        if (p.x > 620) p.x = -380;
        m4.makeScale(p.s, p.s * 0.7, p.s).setPosition(p.x, p.y + Math.sin(t * 0.2 + p.i) * 2, p.z);
        sea.setMatrixAt(i, m4);
      }
      sea.instanceMatrix.needsUpdate = true;
      townG.position.y = Math.sin(t * 0.3) * 2;
      tw.winMat.color.setScalar(1.35 + 0.3 * f + 0.06 * Math.sin(t * 2.3) * Math.sin(t * 0.9));
      const n = Math.min(NL, 10 + Math.round(30 * f));
      lan.count = n;
      for (let i = 0; i < n; i++) {
        ly[i] += lv[i] * dt;
        if (ly[i] > 80) {
          ly[i] = -170;
          lx[i] = -220 + r() * 680;
        }
        const e = Math.min(1, (ly[i] + 170) / 30, (80 - ly[i]) / 30), s = ls[i] * e;
        m4.makeScale(s, s, s).setPosition(lx[i] + Math.sin(t * 0.5 + lp[i]) * 3, ly[i], lz[i] + Math.cos(t * 0.4 + lp[i]) * 2);
        lan.setMatrixAt(i, m4);
      }
      lan.instanceMatrix.needsUpdate = true;
      fireworks(dt);
    },
  };
}
