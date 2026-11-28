import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, H } from "./layout.js";

const N = 150, LEAVES = 12, FLOWERS = 7;

function leafGeo() {
  const m = new Vox(0.8);
  for (let x = 0; x <= 7; x++) for (let z = -3; z <= 3; z++) {
    const w = Math.sin((x / 7) * Math.PI) * 3.4;
    if (Math.abs(z) > w) continue;
    m.set(x, Math.round(x * 0.15), z, z === 0 ? C.stalkDark : pick(C.leaf, ((x * 7 + z * 3) % 10) / 10));
  }
  return m.geometry(0.05);
}

function flowerGeo() {
  const m = new Vox(0.7);
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) {
    const a = Math.atan2(z, x), d = Math.hypot(x, z), lim = 2 + 2.3 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3);
    if (d > lim) continue;
    m.set(x, 0, z, d < 1.5 ? 0xffffff : d < 2.6 ? 0xffffff : 0xf8f0ff);
    if (d < 1.5) m.set(x, 1, z, 0xffffff);
  }
  return m.geometry(0.02);
}

export function buildBeanstalk() {
  const r = rng(515);
  const group = new THREE.Group();
  const base = new THREE.Vector3(P.POT[0], 7, P.POT[1]);
  const tip = new THREE.Vector3(P.TOWER[0] + 9, H.tower + 2, P.TOWER[1] + 9);
  const pts = [], cols = [];
  const v = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1), a = u * Math.PI * 2 * 3.2, rad = 4.2 * (1 - u * 0.55);
    v.lerpVectors(base, tip, u);
    pts.push(new THREE.Vector3(v.x + Math.cos(a) * rad, v.y, v.z + Math.sin(a) * rad));
    cols.push(new THREE.Color(i % 9 === 0 ? C.stalkDark : pick(C.stalk, r())));
  }
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const stalk = new THREE.InstancedMesh(cube, new THREE.MeshLambertMaterial({ color: 0xffffff }), N);
  stalk.castShadow = true;
  stalk.receiveShadow = true;
  for (let i = 0; i < N; i++) stalk.setColorAt(i, cols[i]);
  stalk.count = 0;
  stalk.frustumCulled = false;

  const leaves = new THREE.InstancedMesh(leafGeo(), new THREE.MeshLambertMaterial({ vertexColors: true }), LEAVES);
  leaves.castShadow = true;
  leaves.frustumCulled = false;
  const leafAt = [];
  for (let i = 0; i < LEAVES; i++) {
    const k = Math.floor(((i + 0.6) / LEAVES) * (N - 6));
    const p = pts[k], c = base.clone().lerp(tip, k / (N - 1));
    leafAt.push({ k, p, yaw: Math.atan2(-(p.z - c.z), p.x - c.x) + (r() - 0.5) * 0.6 });
  }

  const flowerMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const flowers = new THREE.InstancedMesh(flowerGeo(), flowerMat, FLOWERS);
  flowers.frustumCulled = false;
  const steps = [];
  for (let i = 0; i < FLOWERS; i++) {
    const k = Math.floor(((i + 0.8) / FLOWERS) * (N - 10));
    const p = pts[k], c = base.clone().lerp(tip, k / (N - 1)), out = new THREE.Vector3(p.x - c.x, 0, p.z - c.z).normalize();
    steps.push({ k, p: new THREE.Vector3(p.x + out.x * 2.2, p.y + 0.8, p.z + out.z * 2.2) });
  }
  steps.push({ k: N - 1, p: new THREE.Vector3(P.TOWER[0] + 2, H.tower + 1, P.TOWER[1] + 3) });
  group.add(stalk, leaves, flowers);

  const o = new THREE.Object3D(), col = new THREE.Color(), sleep = new THREE.Color(C.starSleep[0]), awake = new THREE.Color(C.star[1]);
  let lastG = -1, lastB = -1;

  function apply(grow, bloom, t) {
    const n = Math.ceil(grow * N);
    if (grow !== lastG) {
      stalk.count = n;
      for (let i = 0; i < n; i++) {
        const near = Math.min(1, (n - i) / 8), s = (2.6 - (i / N) * 0.9) * (0.35 + 0.65 * near);
        o.position.copy(pts[i]);
        o.rotation.set(0, i * 0.4, 0);
        o.scale.setScalar(s);
        o.updateMatrix();
        stalk.setMatrixAt(i, o.matrix);
      }
      stalk.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < LEAVES; i++) {
        const L = leafAt[i], s = Math.max(0, Math.min(1, (n - L.k) / 14));
        o.position.copy(L.p);
        o.rotation.set(0, L.yaw, -0.25 + Math.sin(i * 1.7) * 0.2);
        o.scale.setScalar(s * (0.9 + (i % 3) * 0.12) + 0.0001);
        o.updateMatrix();
        leaves.setMatrixAt(i, o.matrix);
      }
      leaves.instanceMatrix.needsUpdate = true;
    }
    if (grow !== lastG || bloom > 0 || bloom !== lastB) {
      for (let i = 0; i < FLOWERS; i++) {
        const S = steps[i], g = Math.max(0, Math.min(1, (n - S.k) / 10));
        const b = Math.max(0, Math.min(1, bloom * (FLOWERS + 2) - i));
        o.position.copy(S.p);
        o.rotation.set(0.12 * (1 - b), t * 0.4 * b + i, 0);
        o.scale.set(g * (0.55 + 0.6 * b), g * (0.9 + 0.5 * b) + 0.0001, g * (0.55 + 0.6 * b));
        if (b <= 0) o.scale.set(g * 0.45 + 0.0001, g * 1.6 + 0.0001, g * 0.45 + 0.0001);
        o.updateMatrix();
        flowers.setMatrixAt(i, o.matrix);
        col.copy(sleep).lerp(awake, b).multiplyScalar(0.8 + 0.55 * b * (0.9 + 0.1 * Math.sin(t * 3 + i)));
        flowers.setColorAt(i, col);
      }
      flowers.instanceMatrix.needsUpdate = true;
      flowers.instanceColor.needsUpdate = true;
    }
    lastG = grow;
    lastB = bloom;
  }
  apply(0, 0, 0);

  return { group, apply, steps, pts, tip };
}
