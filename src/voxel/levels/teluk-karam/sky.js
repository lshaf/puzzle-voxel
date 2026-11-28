import * as THREE from "three";
import { rng, pick, patch } from "../../kit.js";
import { Vox, cullTo } from "./vox.js";
import { C } from "./palette.js";

function stack(m, r, cx, cz, rad, h, palm) {
  for (let y = -6; y <= h; y++) {
    const k = rad * (1 - Math.max(0, y - h * 0.6) / (h * 0.8)) * (y < 0 ? 1.15 : 1);
    for (let x = -rad - 1; x <= rad + 1; x++)
      for (let z = -rad - 1; z <= rad + 1; z++) {
        const kk = k + patch(x * 9 + cx, z * 9 + y * 4) * 0.8;
        if (x * x + z * z > kk * kk) continue;
        const top = y === h || !(x * x + z * z <= (k * 0.8) ** 2) ? 0 : 1;
        m.set(cx + x, y, cz + z, y >= h - 1 && top === 0 ? pick(C.cliffTop, r()) : y < 1 ? pick(C.rockWet, r()) : (y % 3 === 0 ? pick(C.rockDark, r()) : pick(C.rock, r())));
      }
  }
  if (!palm) return;
  for (let y = 1; y <= 4; y++) m.set(cx, h + y, cz, C.palm[0]);
  for (let f = 0; f < 5; f++) {
    const a = (f / 5) * 6.28;
    for (let j = 1; j <= 3; j++) m.set(cx + Math.round(Math.cos(a) * j), h + 5 - (j > 2 ? 1 : 0), cz + Math.round(Math.sin(a) * j), pick(C.frond, r()));
  }
}

function puffGeo(seed) {
  const r = rng(seed), m = new Vox(6);
  const blobs = [[0, 0, 0, 2.4]];
  for (let i = 0; i < 4; i++) blobs.push([(r() - 0.5) * 9, (r() - 0.3) * 1.2, (r() - 0.5) * 2, 1.2 + r() * 0.9]);
  for (const [cx, cy, cz, rad] of blobs)
    for (let x = -3; x <= 3; x++)
      for (let y = -2; y <= 2; y++)
        for (let z = -2; z <= 2; z++) {
          if (x * x + (y * 1.6) ** 2 + z * z * 1.3 > rad * rad) continue;
          const Y = Math.round(cy) + y;
          m.set(Math.round(cx) + x, Y, Math.round(cz) + z, Y > 0 ? 0xffd0d8 : Y === 0 ? 0xf0a8c0 : 0xb890c8);
        }
  const g = m.geometry(0.03);
  g.center();
  return g;
}

export function addSky(scene) {
  const r = rng(1313);
  scene.background = new THREE.Color(0x4a3468);
  scene.fog = new THREE.Fog(0xd88a98, 520, 1350);
  const root = new THREE.Group();
  scene.add(root);

  const m = new Vox(3);
  stack(m, r, -18, -20, 6, 16, true);
  stack(m, r, -6, -34, 3, 9, false);
  stack(m, r, 58, -26, 5, 13, true);
  stack(m, r, 70, -40, 3, 7, false);
  stack(m, r, 26, -48, 4, 6, false);
  const stacks = new THREE.Mesh(cullTo(m.geometry(0.05)), new THREE.MeshLambertMaterial({ vertexColors: true }));
  stacks.castShadow = false;
  stacks.receiveShadow = false;
  root.add(stacks);

  const N = 9;
  const puffs = new THREE.InstancedMesh(puffGeo(77), new THREE.MeshBasicMaterial({ vertexColors: true, fog: true }), N);
  puffs.frustumCulled = false;
  puffs.castShadow = false;
  const list = [];
  for (let i = 0; i < N; i++) list.push({ x: -400 + r() * 1040, y: 20 + r() * 40, z: -180 - r() * 220, s: 0.8 + r() * 0.8, v: 1.5 + r() * 2.5, ph: r() * 6.28 });
  root.add(puffs);

  const m4 = new THREE.Matrix4();
  return function update(dt, t) {
    for (let i = 0; i < N; i++) {
      const c = list[i];
      c.x += c.v * dt;
      if (c.x > 700) c.x = -460;
      m4.makeScale(c.s, c.s * 0.55, c.s).setPosition(c.x, c.y + Math.sin(t * 0.2 + c.ph) * 2, c.z);
      puffs.setMatrixAt(i, m4);
    }
    puffs.instanceMatrix.needsUpdate = true;
  };
}
