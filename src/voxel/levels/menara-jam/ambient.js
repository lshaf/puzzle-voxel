import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P } from "./layout.js";
import { pool } from "./particles.js";
import { tick as tickSnd, coo, whoosh, windup, sparkle } from "./sfx.js";

const MOTES = 70, FLIES = 4;

function shafts() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uK: { value: 1 } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
      uniform float uTime, uK;
      varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
        float fade = smoothstep(0.0, 0.5, vUv.y) * smoothstep(1.0, 0.8, vUv.y);
        float flick = 0.8 + 0.2 * sin(uTime * 0.6 + vUv.x * 4.0);
        gl_FragColor = vec4(vec3(1.0, 0.82, 0.55) * edge * fade * flick * 0.11 * uK, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const g = new THREE.BufferGeometry(), pos = [], uv = [], idx = [];
  const rays = [[30, 100, 22], [96, 120, 16], [170, 90, 26]];
  for (const [x, z, w] of rays) {
    const b = pos.length / 3, top = [x - 110, 150, z - 90], bot = [x + 18, 0, z + 14];
    pos.push(top[0] - w, top[1], top[2], top[0] + w, top[1], top[2], bot[0] - w * 1.6, bot[1], bot[2], bot[0] + w * 1.6, bot[1], bot[2]);
    uv.push(0, 1, 1, 1, 0, 0, 1, 0);
    idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
  }
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 4;
  m.frustumCulled = false;
  return m;
}

function beetle() {
  const g = new THREE.Group(), v = new Vox(0.5);
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = -4; z <= 4; z++) {
    if ((x / 5.2) ** 2 + (y / 5) ** 2 + (z / 4.2) ** 2 > 1) continue;
    v.set(x, y + 1, z, y > 3 ? C.brassLit : z === 0 && y > 1 ? C.copper[1] : (x + z) & 1 ? C.copper[0] : C.copper[2]);
  }
  for (let y = 0; y <= 3; y++) for (let z = -2; z <= 2; z++) if (z * z + (y - 1.5) ** 2 < 4) v.set(6, y + 1, z, C.iron[0]);
  v.set(7, 3, -1, C.white);
  v.set(7, 3, 1, C.white);
  for (const z of [-4, 4]) for (const x of [-3, 0, 3]) v.set(x, 0, z, C.iron[2]);
  const body = new THREE.Mesh(v.geometry(0.03), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x201000 }));
  g.add(body);
  const kv = new Vox(0.5);
  kv.box(0, 0, 0, 1, 3, 1, C.iron[0]);
  kv.box(-2, 3, 0, 5, 2, 1, C.brass[0]);
  kv.box(-2, 5, 0, 1, 1, 1, C.brass[1]);
  kv.box(2, 5, 0, 1, 1, 1, C.brass[1]);
  const key = new THREE.Mesh(kv.geometry(0.02), body.material);
  key.position.set(-0.6, 3.6, 0);
  g.add(key);
  g.userData.key = key;
  return g;
}

export function addAmbient(scene, world) {
  const r = rng(915);
  const root = new THREE.Group();
  scene.add(root);
  const s = world.state;

  const mm = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), mm, MOTES);
  motes.frustumCulled = false;
  motes.castShadow = false;
  const MP = [], c = new THREE.Color();
  for (let i = 0; i < MOTES; i++) {
    MP.push({ x: 10 + r() * 220, y: 6 + r() * 60, z: 20 + r() * 130, p: r() * 20, sp: 0.3 + r() * 0.6, s: 0.6 + r() * 0.9 });
    motes.setColorAt(i, c.setHex(pick(C.dust, r())).multiplyScalar(1.8));
  }
  root.add(motes);

  const rays = shafts();
  root.add(rays);

  const fm = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide, emissive: 0x302020 });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, -1.6, 0, -1.4, -1.8, 0, 1.2, 0, 0, 0, 1.6, 0, -1.4, 1.8, 0, 1.2], 3));
  wingGeo.computeVertexNormals();
  const flies = new THREE.InstancedMesh(wingGeo, fm, FLIES);
  flies.frustumCulled = false;
  const FP = [[104, 150], [226, 120], [6, 120], [180, 150]].map(([x, z], i) => ({ x, z, p: i * 1.7 }));
  for (let i = 0; i < FLIES; i++) flies.setColorAt(i, c.setHex([0xff9ac0, 0xffd23a, 0xa8e0ff, 0xffffff][i]));
  root.add(flies);

  const leaves = pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x2a1000 }), { gravity: 2.5, drag: 0.99, spin: 2.2, fadeIn: 0.1 });
  const smoke = pool(root, 24, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x403030, transparent: true, opacity: 0.6, depthWrite: false }), { grow: 1.6, drag: 0.97, spin: 0.4, fadeIn: 0.15 });

  const bug = beetle();
  root.add(bug);

  const o = new THREE.Object3D();
  let moteCd = 0, leafCd = 0, smokeCd = 0, tickCd = 0, tickHi = true, cooCd = 9, windCd = 12, bugT = 0, bugStop = 0, bugCd = 6;

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (const p of MP) {
        const dx = p.x - lumi.x, dz = p.z - lumi.y, d = Math.hypot(dx, dz);
        if (d < 50 && (dx * f.x + dz * f.y) > 0) {
          p.x += f.x * 14;
          p.z += f.y * 14;
        }
      }
      for (let i = 0; i < 6; i++) leaves.emit(lumi.x + f.x * 10, 16, lumi.y + f.y * 10, f.x * 30 + (r() - 0.5) * 10, 4 + r() * 4, f.y * 30 + (r() - 0.5) * 10, 0.8 + r() * 0.5, 1.6, pick(C.leaf, r()));
    }
    if (id === "grow") for (let i = 0; i < 12; i++) {
      const a = r() * 6.28, rr = 6 + r() * 20;
      world.fx.spark.emit(lumi.x + Math.cos(a) * rr, 1 + r() * 3, lumi.y + Math.sin(a) * rr, 0, 7 + r() * 6, 0, 0.6, 1, pick([C.ivyHi[0], C.flower[0], C.flower[1], 0xffffff], r()));
    }
    if (id === "song") {
      sparkle(3);
      for (let i = 0; i < 8; i++) world.fx.spark.emit(lumi.x + (r() - 0.5) * 20, 18 + r() * 8, lumi.y + (r() - 0.5) * 10, (r() - 0.5) * 6, 6 + r() * 6, (r() - 0.5) * 6, 0.7, 1.4, pick([C.pink, C.yellow, C.moonSym, 0xffffff], r()));
    }
  }

  function update(dt, t, lumi, awake) {
    rays.material.uniforms.uTime.value = t;
    rays.material.uniforms.uK.value = 1 - s.finale * 0.5;
    moteCd -= dt;
    if (moteCd <= 0) {
      moteCd = 1 / 30;
      for (let i = 0; i < MOTES; i++) {
        const p = MP[i];
        p.y += p.sp * (1 / 30) * 2;
        p.x += Math.sin(t * 0.3 + p.p) * 0.05 + 0.03;
        if (p.y > 70) { p.y = 4; p.x = 10 + r() * 220; p.z = 20 + r() * 130; }
        if (p.x > 240) p.x = 0;
        const k = 0.5 + 0.5 * Math.sin(t * 1.4 + p.p);
        o.position.set(p.x + Math.sin(t * 0.7 + p.p) * 2, p.y, p.z + Math.cos(t * 0.5 + p.p) * 2);
        o.rotation.set(t + p.p, t * 0.7, 0);
        o.scale.setScalar(p.s * (0.35 + k * 0.65) * (1 + s.finale));
        o.updateMatrix();
        motes.setMatrixAt(i, o.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < FLIES; i++) {
        const f = FP[i], a = t * 0.6 + f.p;
        o.position.set(f.x + Math.sin(a) * 9 + Math.sin(a * 2.3) * 3, 8 + Math.sin(a * 1.7) * 3, f.z + Math.cos(a * 0.8) * 7);
        o.rotation.set(0, -a, 0);
        const flap = Math.sin(t * 22 + f.p);
        o.scale.set(1, 1, 1);
        o.rotation.z = flap * 0.9;
        o.updateMatrix();
        flies.setMatrixAt(i, o.matrix);
      }
      flies.instanceMatrix.needsUpdate = true;
    }

    leafCd -= dt;
    if (leafCd <= 0) {
      leafCd = 0.45;
      leaves.emit(P.TREE[0] + (r() - 0.5) * 20, 26 + r() * 6, P.TREE[1] + (r() - 0.5) * 14, 3 + r() * 4, -2 - r(), (r() - 0.3) * 3, 0.7 + r() * 0.4, 9, pick(C.leaf, r()));
    }
    leaves.update(dt);
    smokeCd -= dt;
    if (smokeCd <= 0) {
      smokeCd = 0.5;
      smoke.emit(171 + (r() - 0.5), 23, 17, 1.5 + r(), 5 + r() * 2, (r() - 0.5), 1 + r() * 0.6, 3, pick([0xfff4ec, 0xf4e4e0, 0xffe8d8], r()));
    }
    smoke.update(dt);

    bugCd -= dt;
    if (bugStop > 0) {
      bugStop -= dt;
      bug.userData.key.rotation.z = 0;
    } else {
      bugT += dt * 0.09 * (1 + s.run * 0.4);
      bug.userData.key.rotation.x += dt * 6;
      if (bugCd < 0) {
        bugCd = 9 + r() * 6;
        bugStop = 2.4;
        if (awake && Math.hypot(lumi.x - bug.position.x, lumi.y - bug.position.z) < 70) windup();
      }
    }
    const bx = 122 + Math.cos(bugT) * 36, bz = 96 + Math.sin(bugT) * 20;
    bug.position.set(bx, Math.abs(Math.sin(t * 18)) * 0.25 * (bugStop > 0 ? 0 : 1), bz);
    bug.rotation.y = -bugT - Math.PI / 2 + Math.PI;

    if (!awake) return;
    if (s.run > 0.5) {
      tickCd -= dt;
      if (tickCd < 0) {
        tickCd = 0.7;
        tickHi = !tickHi;
        const d = Math.hypot(lumi.x - 120, lumi.y - 40);
        tickSnd(tickHi, Math.max(0.25, 1 - d / 160));
      }
    }
    cooCd -= dt;
    if (cooCd < 0) {
      cooCd = 12 + r() * 10;
      coo();
    }
    windCd -= dt;
    if (windCd < 0) {
      windCd = 14 + r() * 10;
      whoosh();
    }
  }

  return { update, onSkill, bug };
}
