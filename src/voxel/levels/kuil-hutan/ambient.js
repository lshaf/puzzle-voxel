import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { C } from "./palette.js";
import { P, POOL, SUN } from "./layout.js";
import { addCritters } from "./critters.js";
import { startFalls, fallsNear, birdCall, ribbit, squawk, rustle } from "./sfx.js";

function sunbeams(root) {
  const d = new THREE.Vector3(...SUN).normalize(), up = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion().setFromUnitVectors(up, d);
  const spots = [[204, 74, 14, 120], [146, 96, 10, 110], [84, 60, 12, 120], [40, 106, 9, 100], [182, 136, 8, 90]];
  const pos = [], col = [], idx = [];
  spots.forEach(([x, z, w, L], s) => {
    const g = new THREE.BoxGeometry(w, L, w * 0.5);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(q);
    g.translate(x, 0, z);
    const p = g.attributes.position.array, base = pos.length / 3;
    for (let i = 0; i < p.length; i += 3) {
      pos.push(p[i], p[i + 1], p[i + 2]);
      const u = Math.min(1, Math.max(0, (p[i + 1]) / (L * d.y)));
      col.push(u, s / spots.length, 0);
    }
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      attribute vec3 color;
      varying vec3 vC;
      void main() {
        vC = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vC;
      void main() {
        float u = vC.x;
        float a = pow(sin(clamp(u, 0.0, 1.0) * 3.14159), 1.4) * smoothstep(0.0, 0.25, u);
        a *= 0.55 + 0.45 * sin(uTime * 0.45 + vC.y * 17.0);
        gl_FragColor = vec4(vec3(1.0, 0.9, 0.6) * a * 0.11, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 4;
  m.frustumCulled = false;
  root.add(m);
  return { mat, spots, dir: d };
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(9090);
  const beams = sunbeams(root);
  const critters = addCritters(root, { flowers: world.heads, pool: [POOL.x, POOL.z, POOL.r], perch: P.PARROT });
  world.objects.parrot = critters.parrot.group;

  const NM = 46, motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), NM);
  motes.material.color.setScalar(2.2);
  motes.frustumCulled = false;
  motes.castShadow = false;
  const mx = new Float32Array(NM), my = new Float32Array(NM), mz = new Float32Array(NM), mp = new Float32Array(NM);
  const mc = new THREE.Color();
  for (let i = 0; i < NM; i++) {
    const [x, z, w, L] = beams.spots[i % beams.spots.length], u = r() * 0.8;
    mx[i] = x + beams.dir.x * L * u + (r() - 0.5) * w;
    my[i] = beams.dir.y * L * u + 2;
    mz[i] = z + beams.dir.z * L * u + (r() - 0.5) * w;
    mp[i] = r() * 6.28;
    motes.setColorAt(i, mc.setHex(pick([0xfff2c0, 0xffe08a, 0xe8ffd0], r())));
  }
  root.add(motes);

  const NL = 12, leaves = new THREE.InstancedMesh(new THREE.BoxGeometry(2.2, 0.4, 1.4), new THREE.MeshLambertMaterial({ color: 0xffffff }), NL);
  leaves.frustumCulled = false;
  leaves.castShadow = false;
  const L = [];
  const drop = (l, first) => {
    const a = r() < 0.6;
    l.x = a ? 180 + r() * 56 : 20 + r() * 50;
    l.z = a ? 20 + r() * 40 : 20 + r() * 30;
    l.y = first ? 10 + r() * 60 : a ? 60 + r() * 15 : 75 + r() * 10;
    l.p = r() * 6.28;
    l.v = 4 + r() * 3;
    l.rest = 0;
  };
  for (let i = 0; i < NL; i++) {
    const l = {};
    drop(l, true);
    L.push(l);
    leaves.setColorAt(i, mc.setHex(pick([...C.leaf, ...C.leafHi, 0xd8b040, 0xc8902a], r())));
  }
  root.add(leaves);

  const o = new THREE.Object3D();
  let bird = 3, frog = 6, parrotT = 12;

  function update(dt, t, lumi, awake) {
    beams.mat.uniforms.uTime.value = t;
    for (let i = 0; i < NM; i++) {
      const k = t * 0.3 + mp[i];
      const tw = Math.pow(Math.max(0, Math.sin(t * 1.3 + mp[i] * 3)), 3);
      o.position.set(mx[i] + Math.sin(k) * 3, my[i] + Math.sin(k * 0.7) * 2, mz[i] + Math.cos(k * 0.9) * 3);
      o.rotation.set(k, k * 0.6, 0);
      o.scale.setScalar(0.25 + tw * 0.9);
      o.updateMatrix();
      motes.setMatrixAt(i, o.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NL; i++) {
      const l = L[i];
      if (l.y > 0.4) {
        l.y -= l.v * dt;
        l.x += Math.sin(t * 1.4 + l.p) * dt * 8 + dt * 2;
        l.z += Math.cos(t * 1.1 + l.p) * dt * 5;
        if (l.y < 0.4) l.y = 0.4;
        o.rotation.set(Math.sin(t * 2 + l.p) * 0.9, t + l.p, Math.cos(t * 1.7 + l.p) * 0.7);
      } else {
        l.rest += dt;
        o.rotation.set(0, l.p, 0);
        if (l.rest > 4) drop(l, false);
      }
      o.position.set(l.x, l.y, l.z);
      o.scale.setScalar(l.rest > 3 ? Math.max(0.01, 4 - l.rest) : 1);
      o.updateMatrix();
      leaves.setMatrixAt(i, o.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;
    critters.update(dt, t, lumi);
    parrotT -= dt;
    if (parrotT < 0) {
      parrotT = 14 + r() * 12;
      critters.parrot.squawk();
      if (awake) squawk();
    }
    if (!awake) return;
    startFalls();
    fallsNear(Math.max(0, 1 - Math.hypot(lumi.x - P.FALL[0], lumi.y - P.FALL[1] - 20) / 90));
    bird -= dt;
    if (bird < 0) {
      bird = 4 + r() * 6;
      birdCall();
    }
    frog -= dt;
    if (frog < 0) {
      frog = 7 + r() * 9;
      if (Math.hypot(lumi.x - POOL.x, lumi.y - POOL.z) < 90) ribbit();
    }
  }

  function onSkill(id, lumi) {
    if (id === "gust") {
      critters.gust(lumi);
      const fx = lumi.face?.x ?? 1, fz = lumi.face?.y ?? 0;
      for (let i = 0; i < 10; i++) world.fx.bit.emit(lumi.x + fx * (8 + r() * 20) + (r() - 0.5) * 10, 1 + r() * 4, lumi.y + fz * (8 + r() * 20) + (r() - 0.5) * 10, fx * 40 + (r() - 0.5) * 10, 8 + r() * 10, fz * 40 + (r() - 0.5) * 10, 0.6 + r() * 0.6, 1.1, pick(C.leaf, r()));
      rustle();
    } else if (id === "grow") {
      critters.grow(lumi);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * 6.28;
        world.fx.spark.emit(lumi.x + Math.cos(a) * 14, 1, lumi.y + Math.sin(a) * 14, 0, 10 + r() * 10, 0, 0.5 + r() * 0.4, 1, pick([0xb8ff8a, 0xffe08a, 0xff9ac0], r()));
      }
    }
  }

  return { update, onSkill, critters };
}
