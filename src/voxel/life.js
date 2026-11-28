import * as THREE from "three";
import { VoxelModel, solidMaterial } from "./mesher.js";
import { glowMat, wind, cullHidden } from "./world.js";

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

function islet(r, rad, crystal) {
  const m = new VoxelModel(2), glow = new VoxelModel(2);
  for (let y = 0; y > -rad * 1.6; y--)
    for (let x = -rad; x <= rad; x++)
      for (let z = -rad; z <= rad; z++) {
        const k = rad * (1 + y / (rad * 1.7)) + r() * 0.8;
        if (x * x + z * z <= k * k) m.set(x, y, z, y === 0 ? (r() < 0.2 ? 0x63a85a : 0x4f8a4a) : y > -2 ? 0x7a4a2c : r() < 0.5 ? 0x5e4e62 : 0x4e4256);
      }
  for (let i = 0; i < rad * 2; i++) {
    const x = Math.round((r() - 0.5) * rad * 1.4), z = Math.round((r() - 0.5) * rad * 1.4);
    if (x * x + z * z < rad * rad * 0.6) m.set(x, 1, z, r() < 0.3 ? 0x8cc860 : 0x46804a);
  }
  if (crystal)
    for (const [cx, cz, h] of [[0, 0, 6], [2, 1, 4], [-1, 2, 3]])
      for (let y = 1; y <= h; y++) glow.set(cx, y, cz, y === h ? 0xd8fff8 : y > h - 2 ? 0x7fe8dc : 0x4fd6c8);
  const g = new THREE.Group();
  g.add(m.mesh());
  if (glow.cells.size) g.add(new THREE.Mesh(glow.geometry(0), glowMat));
  return g;
}

function cloudGeometry() {
  const m = new VoxelModel(4);
  for (const [cx, cy, cz, rad] of [[0, 0, 0, 3.5], [4, 1, 0, 3], [-4, 0, 1, 2.6], [2, 2, 1, 2.4]])
    for (let x = -4; x <= 4; x++) for (let y = -2; y <= 3; y++) for (let z = -3; z <= 3; z++)
      if (x * x + y * y * 1.8 + z * z <= rad * rad) m.set(cx + x, cy + y, cz + z, y > 0 ? 0x5e5a8a : 0x4a4672);
  return m.geometry();
}

export function addLife(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  scene.fog = new THREE.Fog(0x1a1430, 520, 980);
  const r = rng(77), P = world.points;
  const dummy = new THREE.Object3D(), col = new THREE.Color();

  const islets = [[-46, -18, 40, 7, true], [292, -6, 118, 6, false], [270, -34, -14, 9, true], [130, -60, -60, 8, false]].map(([x, y, z, rad, c], i) => {
    const g = islet(rng(300 + i), rad, c);
    g.traverse((o) => (o.castShadow = false));
    g.position.set(x, y, z);
    g.userData = { y, p: i * 1.7 };
    root.add(g);
    return g;
  });

  const vines = new VoxelModel(2);
  for (let i = 0; i < 40; i++) {
    const front = r() < 0.6, x = front ? Math.round(r() * 118) : r() < 0.5 ? 0 : 119, z = front ? 80 : Math.round(r() * 78);
    if (front && x > 58 && x < 71) continue;
    const len = 2 + Math.floor(r() * 9);
    for (let y = 0; y < len; y++) vines.set(x, -7 - y, z, y === len - 1 && r() < 0.4 ? 0xe07a5a : r() < 0.3 ? 0x2f5a3a : 0x3f7a42);
  }
  root.add(new THREE.Mesh(cullHidden(vines.geometry()), solidMaterial()));

  const CLOUDS = 3, cloudData = [];
  const clouds = new THREE.InstancedMesh(cloudGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.85 }), CLOUDS);
  clouds.frustumCulled = false;
  for (let i = 0; i < CLOUDS; i++) cloudData.push({ x: -160 + i * 210, y: 30 + i * 16, z: -330 - i * 40, speed: 3 + i * 1.5 });
  root.add(clouds);

  const CORDS = 41, LANTERNS = 8, FOAM = 28, MOTHS = 3, TRAIL = 20, FLIES = 14;
  const B_CORD = 0, B_LANTERN = B_CORD + CORDS, B_FOAM = B_LANTERN + LANTERNS, B_MOTH = B_FOAM + FOAM, B_TRAIL = B_MOTH + MOTHS, B_FLY = B_TRAIL + TRAIL, BITS = B_FLY + FLIES;
  const bits = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), BITS);
  bits.frustumCulled = false;
  root.add(bits);
  const put = (i, x, y, z, s, ry = 0) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    bits.setMatrixAt(i, dummy.matrix);
  };

  const lanternHex = [0xffd27a, 0xff9ab8, 0x7fe8dc];
  const a = new THREE.Vector3(P.TREE[0] + 24, 62, P.TREE[1] + 2), b = new THREE.Vector3(P.HOUSE[0] - 32, 50, P.HOUSE[1] + 6);
  const cords = [], lanterns = [], p = new THREE.Vector3();
  for (let i = 0; i < CORDS; i++) {
    const t = i / (CORDS - 1);
    p.copy(a).lerp(b, t);
    p.y -= Math.sin(t * Math.PI) * 22;
    cords.push({ x: p.x, y: p.y, z: p.z, k: Math.sin(t * Math.PI) });
    bits.setColorAt(B_CORD + i, col.setHex(0x2b1d3a));
    if (i % 5 === 2 && lanterns.length < LANTERNS) lanterns.push({ x: p.x, y: p.y - 3, z: p.z, k: Math.sin(t * Math.PI), color: lanternHex[lanterns.length % 3] });
  }
  const lanternLight = new THREE.PointLight(0xffc890, 900, 120, 1.6);
  lanternLight.position.copy(a).lerp(b, 0.5);
  lanternLight.position.y -= 24;
  root.add(lanternLight);

  const foam = [];
  for (let i = 0; i < FOAM; i++) {
    foam.push({ x: 121 + r() * 18, z: r() * 160, v: 18 + r() * 14, fall: 0 });
    bits.setColorAt(B_FOAM + i, col.setHex(0xcfe6ff).multiplyScalar(0.85));
  }
  for (let i = 0; i < MOTHS; i++) bits.setColorAt(B_MOTH + i, col.setHex(0xfff6e8));
  const trailHex = [0xa8fff0, 0xfff3a0, 0xffffff], trail = [];
  for (let i = 0; i < TRAIL; i++) {
    trail.push({ x: 0, y: 0, z: 0, age: 1, spin: 0 });
    bits.setColorAt(B_TRAIL + i, col.setHex(trailHex[i % 3]));
  }
  const fr = rng(99), flies = [];
  for (let i = 0; i < FLIES; i++) {
    flies.push({ x: fr() * 240, z: fr() * 160, y: 8 + fr() * 40, p: fr() * 10 });
    bits.setColorAt(B_FLY + i, col.setHex(0xfff3a0));
  }
  let trailNext = 0, trailCd = 0;

  const MIST = 6, SMOKE = 7;
  const puffs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), MIST + SMOKE);
  puffs.frustumCulled = false;
  root.add(puffs);
  const mistCol = new THREE.Color(0xcfe6ff), smokeCol = new THREE.Color(0xc8c4dc);
  for (let i = 0; i < MIST + SMOKE; i++) puffs.setColorAt(i, col.setScalar(0));

  const fish = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xff8a40 }));
  fish.scale.set(5, 2.4, 2.4);
  fish.visible = false;
  root.add(fish);
  let fishT = 3;

  return function update(dt, t, lumi) {
    wind.value = t;
    glowMat.color.setScalar(0.82 + 0.18 * Math.sin(t * 2.2));
    for (let i = 0; i < islets.length; i++) {
      const g = islets[i];
      g.position.y = g.userData.y + Math.sin(t * 0.6 + g.userData.p) * 3;
      g.rotation.y = Math.sin(t * 0.15 + g.userData.p) * 0.2;
    }
    for (let i = 0; i < CLOUDS; i++) {
      const c = cloudData[i];
      c.x += c.speed * dt;
      if (c.x > 420) c.x = -220;
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      clouds.setMatrixAt(i, dummy.matrix);
    }
    clouds.instanceMatrix.needsUpdate = true;

    const sway = Math.sin(t * 1.4) * 2;
    for (let i = 0; i < CORDS; i++) {
      const c = cords[i];
      put(B_CORD + i, c.x, c.y, c.z + sway * c.k, 1);
    }
    for (let i = 0; i < LANTERNS; i++) {
      const l = lanterns[i];
      put(B_LANTERN + i, l.x, l.y, l.z + sway * l.k, 3, t + i);
      bits.setColorAt(B_LANTERN + i, col.setHex(l.color).multiplyScalar(0.8 + 0.25 * Math.sin(t * 3 + i * 1.3)));
    }
    for (let i = 0; i < FOAM; i++) {
      const u = foam[i];
      if (u.fall > 0) {
        u.fall += dt;
        put(B_FOAM + i, u.x, -6 - u.fall * u.fall * 60, 161 + u.fall * 6, 1.6);
        if (u.fall > 0.9) { u.fall = 0; u.z = 0; }
      } else {
        u.z += u.v * dt;
        put(B_FOAM + i, u.x + Math.sin(t * 2 + u.z * 0.2) * 0.8, -5.2, u.z, 1.6);
        if (u.z > 160) u.fall = 0.001;
      }
    }
    for (let i = 0; i < MOTHS; i++) {
      const k = t * 2.4 + i * 2.1;
      put(B_MOTH + i, P.HOUSE[0] - 10 + Math.cos(k) * 7, 28 + Math.sin(k * 1.7) * 4, P.HOUSE[1] + 22 + Math.sin(k) * 5, 1.4);
    }
    for (let i = 0; i < FLIES; i++) {
      const u = flies[i], k = t * 0.4 + u.p, on = Math.sin(t * 2 + u.p * 3) > -0.4;
      put(B_FLY + i, u.x + Math.sin(k * 1.3) * 14, u.y + Math.sin(k * 2.1) * 6, u.z + Math.cos(k) * 12, on ? 1.4 : 0);
    }

    trailCd -= dt;
    if (lumi && Math.hypot(lumi.vx, lumi.vy) + (lumi.auto ? 50 : 0) > 30 && trailCd <= 0) {
      trailCd = 0.04;
      const s = trail[trailNext];
      s.x = lumi.x + (Math.random() - 0.5) * 4;
      s.y = 24 + (Math.random() - 0.5) * 4;
      s.z = lumi.y + (Math.random() - 0.5) * 3;
      s.age = 0;
      s.spin = Math.random() * 6;
      trailNext = (trailNext + 1) % TRAIL;
    }
    for (let i = 0; i < TRAIL; i++) {
      const s = trail[i];
      if (s.age < 0.8) {
        s.age += dt;
        s.y -= dt * 6;
        s.spin += dt * 4;
      }
      put(B_TRAIL + i, s.x, s.y, s.z, s.age < 0.8 ? 1 - s.age / 0.8 : 0, s.spin);
    }
    bits.instanceMatrix.needsUpdate = true;
    bits.instanceColor.needsUpdate = true;

    for (let i = 0; i < MIST; i++) {
      const o = i / MIST, q = (t * 0.3 + o) % 1;
      dummy.position.set(122 + o * 16, -44 + q * 10, 166 + q * 8);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(4 * (1 + q * 2));
      dummy.updateMatrix();
      puffs.setMatrixAt(i, dummy.matrix);
      puffs.setColorAt(i, col.copy(mistCol).multiplyScalar(0.28 * (1 - q)));
    }
    for (let i = 0; i < SMOKE; i++) {
      const o = i / SMOKE, q = (t * 0.18 + o) % 1;
      dummy.position.set(P.HOUSE[0] + 16.5 + q * 8 + Math.sin(t * 1.3 + q * 6) * 2, 71 + q * 26, P.HOUSE[1] - 7.5 + q * 3);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(3 * (0.7 + q * 1.4));
      dummy.updateMatrix();
      puffs.setMatrixAt(MIST + i, dummy.matrix);
      puffs.setColorAt(MIST + i, col.copy(smokeCol).multiplyScalar(0.32 * Math.sin(Math.PI * Math.min(1, q * 1.2))));
    }
    puffs.instanceMatrix.needsUpdate = true;
    puffs.instanceColor.needsUpdate = true;

    fishT -= dt;
    if (fishT < 0) {
      const k = Math.min(1, -fishT / 1.1);
      fish.visible = k < 1;
      fish.position.set(130 + Math.sin(k * 3) * 2, -6 + Math.sin(k * Math.PI) * 22, 40 + k * 40);
      fish.rotation.x = -1.2 + k * 2.4;
      if (k >= 1) fishT = 6 + Math.random() * 6;
    }
  };
}
