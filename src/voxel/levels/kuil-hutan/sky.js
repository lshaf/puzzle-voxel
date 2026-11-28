import * as THREE from "three";
import { VoxelModel, rng, pick, patch } from "../../kit.js";

const lin = (hex) => new THREE.Color(hex);
const CAM = new THREE.Vector3(120, 255, 410);

const P = {
  leaf: [0x2f8a3a, 0x3d9e3f, 0x4fae45, 0x2a7a3c, 0x5cbc4a, 0x46a442],
  leafHi: [0x7acb52, 0x9ad65c, 0x8bd04e],
  grass: [0x5bb04a, 0x6cbc4c, 0x62b446],
  soil: [0x7a6a3e, 0x6e6038],
  rock: [0xa8987a, 0x9a8a6e, 0x8a7b62, 0xb2a282],
  rockDark: [0x7c6e58, 0x6a604e],
  moss: [0x5a8a3e, 0x6a9a44, 0x4e7a38],
  stone: [0xc8b890, 0xb8a880, 0xd4c49c],
  water: [0xf4fcff, 0xd6f2fa, 0xffffff],
  bloom: [0xff7aa0, 0xffd34a, 0xff9a5a],
  mist: [0xfffdf2, 0xf4f0dc, 0xdedcc2],
  cloud: [0xffffff, 0xf2f4ea, 0xd8e2d6],
  bow: [0xb05aff, 0x5a6aff, 0x45b8ff, 0x5ee05a, 0xffe14a, 0xff9a3a, 0xff4a4a],
};

function dome() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSun: { value: new THREE.Vector2(-0.5, 0.3) },
      cTop: { value: lin(0x1d9ec4) },
      cMid: { value: lin(0x62cad4) },
      cLow: { value: lin(0xb4e6d2) },
      cHaze: { value: lin(0xf0e2a8) },
      cSun: { value: lin(0xfff0c4) },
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
        col = mix(col, cLow, smoothstep(-0.42, -0.1, v));
        col = mix(col, cMid, smoothstep(-0.12, 0.14, v));
        col = mix(col, cTop, smoothstep(0.12, 0.42, v));
        float md = length((q - uSun) * vec2(1.0, 1.15));
        col += cSun * (exp(-md * 8.0) * 0.5 + exp(-md * 2.2) * 0.2);
        col = mix(col, cHaze, smoothstep(0.1, -0.45, v) * 0.35 * (0.6 + 0.4 * exp(-abs(q.x - uSun.x) * 1.5)));
        vec2 w = q * vec2(2.0, 6.0) + vec2(uTime * 0.005, uTime * 0.0012);
        float n = fbm(w), n2 = fbm(w * 1.9 + 5.0);
        float cl = smoothstep(0.52, 0.8, n) * smoothstep(-0.25, 0.04, v);
        vec3 cc = mix(vec3(1.0, 0.99, 0.94), cLow, 0.3 * (1.0 - n2));
        cc += cSun * exp(-md * 3.0) * 0.25;
        col = mix(col, cc, cl * 0.7);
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 12), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function cull(g, keep) {
  const p = g.attributes.position, n = g.attributes.normal, idx = g.index.array, out = [];
  for (let i = 0; i < idx.length; i += 6) {
    const v = idx[i];
    if (keep(n.getX(v), n.getY(v), n.getZ(v), p.getX(v), p.getY(v), p.getZ(v))) for (let k = 0; k < 6; k++) out.push(idx[i + k]);
  }
  g.setIndex(out);
  return g;
}

const facing = (e) => (nx, ny, nz, x, y, z) => nx * (e.x - x) + ny * (e.y - y) + nz * (e.z - z) > 0;

function puff(seed) {
  const r = rng(seed), m = new VoxelModel(10);
  const blobs = [[0, 0, 0, 2.3]];
  for (let i = 0; i < 4; i++) blobs.push([(r() - 0.5) * 8, (r() - 0.4) * 1.2, (r() - 0.5) * 3, 1.3 + r() * 0.8]);
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -3; x <= 3; x++)
      for (let y = -2; y <= 2; y++)
        for (let z = -2; z <= 2; z++) {
          const yy = y * 1.6;
          if (x * x + yy * yy + z * z * 1.3 > rad * rad) continue;
          const Y = Math.round(cy) + y;
          m.set(Math.round(cx) + x, Y, Math.round(cz) + z, Y > 0 ? P.mist[0] : Y === 0 ? P.mist[1] : P.mist[2]);
        }
  const g = m.geometry(0.04);
  g.center();
  return cull(g, (nx, ny) => ny >= 0);
}

function mesa(m, r, [px, py, pz, rad, depth, cliff, fall, shrine]) {
  const ox = Math.round(px / 5), oy = Math.round(py / 5), oz = Math.round(pz / 5);
  const S = (x, y, z, c) => m.set(ox + x, oy + y, oz + z, c), H = (x, y, z) => m.has(ox + x, oy + y, oz + z);
  for (let y = 0; y > -depth; y--) {
    const f = y > -cliff ? 1 : Math.pow(1 - (-y - cliff) / (depth - cliff), 0.75);
    for (let x = -rad - 1; x <= rad + 1; x++)
      for (let z = -rad - 1; z <= rad + 1; z++) {
        const k = (rad + patch(x * 10, z * 10 + y * 3) * 0.9) * f + r() * 0.6;
        if (x * x + z * z > k * k) continue;
        const band = Math.abs(patch(y * 15, x * 5 + z * 5)) > 0.45;
        S(x, y, z, y === 0 ? pick(P.grass, r()) : y === -1 ? (r() < 0.5 ? pick(P.moss, r()) : pick(P.soil, r())) : r() < 0.16 ? pick(P.moss, r()) : band ? pick(P.rockDark, r()) : pick(P.rock, r()));
      }
  }
  const trees = Math.max(2, Math.round(rad * rad * 0.12));
  for (let i = 0; i < trees; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * (rad - 1);
    const tx = Math.round(Math.cos(a) * d), tz = Math.round(Math.sin(a) * d);
    const h = 1 + Math.floor(r() * 2), cr = 1.3 + r() * 1.5;
    for (let y = 1; y <= h; y++) S(tx, y, tz, 0x6a5232);
    const cy = Math.round(h + cr * 0.5);
    for (let x = -3; x <= 3; x++)
      for (let y = -1; y <= 3; y++)
        for (let z = -3; z <= 3; z++) {
          if (x * x + (y * 1.35) * (y * 1.35) + z * z > cr * cr || cy + y < 1) continue;
          S(tx + x, cy + y, tz + z, y >= 1 && r() < 0.55 ? pick(P.leafHi, r()) : r() < 0.05 ? pick(P.bloom, r()) : pick(P.leaf, r()));
        }
  }
  if (shrine) {
    const sx = Math.round((r() - 0.5) * rad * 0.5), sz = Math.round((r() - 0.5) * rad * 0.5);
    for (let s = 0; s < 3; s++) {
      const w = 2 - s;
      for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) S(sx + x, 1 + s, sz + z, r() < 0.2 ? pick(P.moss, r()) : pick(P.stone, r()));
    }
    S(sx, 4, sz, 0xffd34a);
  }
  for (let i = 0; i < rad; i++) {
    const a = r() * 6.28, d = rad + 0.9;
    const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d), len = 1 + Math.floor(r() * 4);
    for (let y = 0; y > -len; y--) if (!H(x, y, z)) S(x, y, z, pick(P.leaf, r()));
  }
  if (fall) {
    const a = 1.2 + r() * 0.8, d = rad + 1.2;
    const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d);
    for (let y = 0; y > -depth - 6; y--) S(x, y, z, pick(P.water, r()));
  }
}

function isles() {
  const m = new VoxelModel(5);
  [
    [-125, -15, 40, 7, 10, 4, true, false],
    [365, -5, 30, 6, 9, 4, false, true],
    [40, -8, -265, 8, 11, 4, true, true],
    [230, -20, -300, 4, 22, 18, true, false],
    [-120, 0, -170, 4, 20, 16, false, false],
  ].forEach((o, i) => mesa(m, rng(700 + i * 13), o));
  const me = new THREE.Mesh(cull(m.geometry(0.07), facing(CAM)), new THREE.MeshLambertMaterial({ vertexColors: true }));
  me.castShadow = false;
  me.receiveShadow = false;
  return me;
}

function mountains() {
  const m = new VoxelModel(24), lo = lin(0xd8e8de), c = new THREE.Color(), cap = lin(0xeef4f0);
  for (const [z0, top, amp, ph] of [[0, 0x86aebc, 1.0, 0.0], [-3, 0xa9c8d0, 1.3, 2.3]]) {
    const hi = lin(top);
    for (let x = -36; x <= 42; x++) {
      const h = Math.round((3 + Math.sin(x * 0.2 + ph) * 2 + Math.sin(x * 0.5 + ph * 2) * 1 + Math.max(0, Math.sin(x * 0.11 + ph) * 3)) * amp);
      for (let y = -5; y <= h; y++) {
        c.copy(lo).lerp(hi, Math.pow(Math.max(0, Math.min(1, (y + 5) / (h + 5))), 0.8));
        if (y === h && (x + Math.round(ph)) % 3 === 0) c.lerp(cap, 0.4);
        m.set(x, y, z0, c.getHex());
      }
    }
  }
  const me = new THREE.Mesh(m.geometry(0.02), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }));
  me.position.set(0, 0, -780);
  cull(me.geometry, facing(CAM.clone().sub(me.position)));
  me.castShadow = false;
  return me;
}

function birdGeo() {
  const m = new VoxelModel(1.4), col = 0x2c3a30;
  m.set(0, 0, 0, col);
  m.set(0, 0, 1, col);
  m.set(0, 0, -1, col);
  for (let i = 1; i <= 4; i++) {
    m.set(i, Math.min(i, 3) - 1, i > 2 ? -1 : 0, col);
    m.set(-i, Math.min(i, 3) - 1, i > 2 ? -1 : 0, col);
  }
  const g = m.geometry(0);
  g.translate(-0.7, -0.7, -0.7);
  return g;
}

function mistDisc() {
  const g = new THREE.RingGeometry(1, 1150, 32, 5);
  g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, n = p.count, cols = new Float32Array(n * 4), c = lin(0xf6f2dc);
  for (let i = 0; i < n; i++) {
    const a = 0.62 * (1 - THREE.MathUtils.smoothstep(Math.hypot(p.getX(i), p.getZ(i)), 260, 1150));
    cols[i * 4] = c.r;
    cols[i * 4 + 1] = c.g;
    cols[i * 4 + 2] = c.b;
    cols[i * 4 + 3] = a;
  }
  g.setAttribute("color", new THREE.BufferAttribute(cols, 4));
  const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
  me.scale.set(1.3, 1, 1);
  me.position.set(120, -98, 60);
  me.renderOrder = 2;
  return me;
}

function rainbow() {
  const m = new VoxelModel(4), R0 = 12;
  for (let x = -19; x <= 19; x++)
    for (let y = -6; y <= 19; y++) {
      const b = Math.floor(Math.hypot(x + 0.5, y + 0.5) - R0);
      if (b >= 0 && b < 7) m.set(x, y, 0, P.bow[b]);
    }
  const g = m.geometry(0.02);
  g.translate(0, 0, -2);
  const me = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
  me.position.set(-12, -100, 224);
  me.lookAt(CAM);
  me.updateMatrixWorld(true);
  cull(g, facing(me.worldToLocal(CAM.clone())));
  me.renderOrder = 1;
  return me;
}

export function addSky(scene, camera) {
  const r = rng(4242);
  const root = new THREE.Group(), domeG = new THREE.Group();
  scene.add(root, domeG);
  scene.background = new THREE.Color(0xbfe4d4);
  scene.fog = new THREE.Fog(0xe2e6c4, 600, 1400);
  const sky = dome();
  domeG.add(sky);

  const MIST = 34, HIGH = 8;
  const puffs = new THREE.InstancedMesh(puff(31), new THREE.MeshLambertMaterial({ vertexColors: true }), MIST + HIGH);
  puffs.frustumCulled = false;
  puffs.castShadow = false;
  puffs.receiveShadow = false;
  const mist = [], clouds = [], tint = new THREE.Color();
  for (let i = 0; i < MIST; i++) {
    const d = 60 + Math.pow(r(), 0.85) * 860;
    mist.push({ i, a: r() * 6.28, d, y: -96 - r() * 30, s: 1.1 + r() * 1.1 + d / 900, w: (2 + r() * 2.5) / d, rot: r() * 6.28, ph: r() * 6.28 });
    puffs.setColorAt(i, tint.setHex(0xfff6e2));
  }
  for (let i = 0; i < HIGH; i++) {
    clouds.push({ i: MIST + i, x: -500 + r() * 1260, y: -5 + r() * 80 + (i % 3 === 0 ? 60 : 0), z: -140 - r() * 260, s: 0.9 + r() * 0.7, v: 2 + r() * 3, ph: r() * 6.28 });
    puffs.setColorAt(MIST + i, tint.setHex(0xffffff));
  }
  root.add(puffs);
  root.add(mistDisc());

  const bow = rainbow();
  root.add(bow);

  const land = isles();
  root.add(land, mountains());

  const N = 7;
  const birds = new THREE.InstancedMesh(birdGeo(), new THREE.MeshBasicMaterial({ color: 0x2c3a30 }), N);
  birds.frustumCulled = false;
  birds.castShadow = false;
  const flock = [];
  for (let i = 0; i < N; i++) flock.push({ o: (i / N) * 0.9 + r() * 0.12, rr: 60 + r() * 26, y: 4 + r() * 18, f: 7 + r() * 3, ph: r() * 6.28, s: 0.8 + r() * 0.4 });
  root.add(birds);

  const m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), sc = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  return function update(dt, t) {
    domeG.position.copy(camera.position);
    domeG.quaternion.copy(camera.quaternion);
    sky.material.uniforms.uTime.value = t;
    for (const p of mist) {
      p.a += p.w * dt;
      sc.set(p.s, p.s * 0.55, p.s);
      m4.makeRotationY(p.rot + p.a * 0.3).scale(sc).setPosition(120 + Math.cos(p.a) * p.d * 1.3, p.y + Math.sin(t * 0.3 + p.ph) * 2.5, 60 + Math.sin(p.a) * p.d);
      puffs.setMatrixAt(p.i, m4);
    }
    for (const c of clouds) {
      c.x += c.v * dt;
      if (c.x > 760) c.x = -520;
      m4.makeScale(c.s, c.s * 0.7, c.s).setPosition(c.x, c.y + Math.sin(t * 0.2 + c.ph) * 2, c.z);
      puffs.setMatrixAt(c.i, m4);
    }
    puffs.instanceMatrix.needsUpdate = true;
    land.position.y = Math.sin(t * 0.4) * 2;
    bow.material.opacity = 0.4 + Math.sin(t * 0.7) * 0.07 + Math.sin(t * 1.9 + 1.3) * 0.03;
    for (let i = 0; i < N; i++) {
      const b = flock[i], a = t * 0.11 + b.o * 6.28;
      v3.set(120 + Math.cos(a) * b.rr * 1.4, b.y + Math.sin(t * 0.6 + b.ph) * 3, -230 + Math.sin(a) * b.rr * 0.7);
      q.setFromAxisAngle(up, Math.atan2(-Math.sin(a) * 1.4, Math.cos(a) * 0.7));
      sc.set(b.s, b.s * (0.25 + Math.sin(t * b.f + b.ph) * 0.85), b.s);
      m4.compose(v3, q, sc);
      birds.setMatrixAt(i, m4);
    }
    birds.instanceMatrix.needsUpdate = true;
  };
}
