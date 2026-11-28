import * as THREE from "three";
import { VoxelModel, rng, wind, glowMat } from "../../kit.js";
import { C } from "./palette.js";
import { P } from "./layout.js";
import { carouselLoop, cricket, trickle } from "./sfx.js";

function fireflies(root, r) {
  const N = 30, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const c = new THREE.Color(), zones = [[P.FLOWER[0], P.FLOWER[1], 26], [P.MOTH[0], P.MOTH[1], 26], [P.CAROUSEL[0], P.CAROUSEL[1] + 10, 34], [P.GATE[0], 44, 40], [P.STAGE[0], 80, 26], [20, 40, 24], [224, 60, 20]];
  const F = [];
  for (let i = 0; i < N; i++) {
    const [zx, zz, zr] = zones[i % zones.length];
    F.push({ cx: zx + (r() - 0.5) * zr, cz: zz + (r() - 0.5) * zr, y: 6 + r() * 22, a: r() * 6.28, w: 0.3 + r() * 0.5, rad: 4 + r() * 9, ph: r() * 6.28, bl: 0.7 + r() * 1.4 });
    mesh.setColorAt(i, c.setHex(i % 3 === 0 ? 0xffd88a : i % 3 === 1 ? 0xb8f0ff : 0xffb8e0).multiplyScalar(2.4));
  }
  const m4 = new THREE.Matrix4();
  return {
    mesh,
    update(dt, t, lumi, fest) {
      for (let i = 0; i < N; i++) {
        const f = F[i];
        f.a += f.w * dt;
        let x = f.cx + Math.cos(f.a) * f.rad, z = f.cz + Math.sin(f.a * 1.3) * f.rad * 0.6;
        const y = f.y + Math.sin(t * 0.9 + f.ph) * 3;
        const dx = x - lumi.x, dz = z - lumi.y, d = Math.hypot(dx, dz);
        if (d < 14) {
          x += (dx / (d || 1)) * (14 - d) * 0.6;
          z += (dz / (d || 1)) * (14 - d) * 0.6;
        }
        const k = Math.pow(Math.max(0, Math.sin(t * f.bl + f.ph)), 3) * (0.7 + fest * 0.5);
        m4.makeScale(k, k, k).setPosition(x, y, z);
        mesh.setMatrixAt(i, m4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function fishes(root) {
  const m = new VoxelModel(0.5);
  for (let x = -3; x <= 2; x++) for (let z = -1; z <= 1; z++) if (Math.abs(z) < 1 || (x > -2 && x < 2)) m.set(x, 0, z, x === 1 && z !== 0 ? 0x1a1018 : 0xff7a3a);
  for (const z of [-2, -1, 1, 2]) m.set(-4, 0, z, 0xffb070);
  m.set(-4, 0, 0, 0xffb070);
  const g = m.geometry(0);
  g.translate(0.25, 0, 0.25);
  const N = 3, mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a1408 }), N);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const o = new THREE.Object3D(), [fx, fz] = P.FOUNTAIN;
  return {
    mesh,
    update(dt, t, jump) {
      for (let i = 0; i < N; i++) {
        const a = t * (0.5 + i * 0.13) + i * 2.1, rad = 4.2 + i * 1.1 + Math.sin(t * 0.7 + i) * 0.6;
        const j = Math.max(0, Math.sin(jump * Math.PI)) * (i === 1 ? 6 : 3.5);
        o.position.set(fx + 0.5 + Math.cos(a) * rad, 2.75 + j, fz + 0.5 + Math.sin(a) * rad);
        o.rotation.set(0, -a - Math.PI / 2 + Math.sin(t * 9 + i) * 0.25, j > 0.1 ? 0.5 : 0);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(77), s = world.state, fx = world.fx;
  const flies = fireflies(root, r), fish = fishes(root);
  root.add(flies.mesh, fish.mesh);
  let dropCd = 0, steamCd = 0, noteCd = 0, loopCd = 0, cricketCd = 3, trickleCd = 1, jump = 0;
  const [fxx, fxz] = P.FOUNTAIN;

  function update(dt, t, lumi, awake) {
    wind.value = t;
    glowMat.color.setScalar(0.95 + 0.1 * Math.sin(t * 2.2));
    flies.update(dt, t, lumi, s.festival);
    jump = Math.max(0, jump - dt * 1.3);
    fish.update(dt, t, jump);

    dropCd -= dt;
    if (dropCd < 0) {
      dropCd = 0.05;
      const a = r() * 6.28, sp = 3 + r() * 3;
      fx.drop.emit(fxx + 0.5, 8.6, fxz + 0.5, Math.cos(a) * sp, 9 + r() * 5, Math.sin(a) * sp, 0.45 + r() * 0.25, 0.9, r() < 0.5 ? 0x9ae8ff : 0xd8f8ff);
    }
    steamCd -= dt;
    if (steamCd < 0) {
      steamCd = 0.35 - s.oven * 0.2;
      fx.dust.emit(P.BAKER[0] - 7 + (r() - 0.5), 21, P.BAKER[1] - 1 + (r() - 0.5), (r() - 0.5) * 2, 6 + r() * 3, (r() - 0.5) * 2, 0.8 + r() * 0.6, 1.6, 0xd8d0e0);
    }
    noteCd -= dt;
    if (s.car > 0.3 && noteCd < 0) {
      noteCd = 0.6 / (0.5 + s.car);
      const a = r() * 6.28;
      fx.note(P.CAROUSEL[0] + Math.cos(a) * 20, 26 + r() * 6, P.CAROUSEL[1] + Math.sin(a) * 20 + 6, C.animal[Math.floor(r() * 4)], 1);
    }
    if (!awake) return;
    loopCd -= dt;
    if (s.car > 0.5 && loopCd < 0) {
      loopCd = 1.3;
      const d = Math.hypot(lumi.x - P.CAROUSEL[0], lumi.y - P.CAROUSEL[1]);
      carouselLoop(Math.max(0.25, 1 - d / 200) * (1 + s.festival));
    }
    cricketCd -= dt;
    if (cricketCd < 0) {
      cricketCd = 2 + r() * 4;
      cricket();
    }
    trickleCd -= dt;
    if (trickleCd < 0) {
      trickleCd = 0.7 + r() * 0.6;
      if (Math.hypot(lumi.x - fxx, lumi.y - fxz) < 50) trickle();
    }
  }

  function onSkill(id, lumi) {
    const near = Math.hypot(lumi.x - fxx, lumi.y - fxz) < 40;
    if (id === "song") {
      for (let i = 0; i < 6; i++) fx.note(lumi.x + (r() - 0.5) * 16, 18 + r() * 6, lumi.y + (r() - 0.5) * 8, C.bell[i % 4], 0.9);
      if (near) jump = 1;
    }
    if (id === "gust") {
      s.swing = 1;
      const f = lumi.face ?? { x: 1, y: 0 };
      for (let i = 0; i < 8; i++) fx.dust.emit(lumi.x + f.x * 10 + (r() - 0.5) * 6, 2, lumi.y + f.y * 10 + (r() - 0.5) * 6, f.x * 30 + (r() - 0.5) * 10, 6 + r() * 6, f.y * 30 + (r() - 0.5) * 10, 0.6 + r() * 0.5, 0.8, 0xb8a8c8);
      if (near) jump = 0.7;
    }
    if (id === "grow") for (let i = 0; i < 10; i++) fx.glint.emit(lumi.x + (r() - 0.5) * 30, 1, lumi.y + (r() - 0.5) * 30, 0, 6 + r() * 6, 0, 0.6 + r() * 0.5, 0.9, r() < 0.5 ? 0x9aff8a : 0xfff0a0);
    if (id === "bubble" && near) jump = 1;
  }

  return { update, onSkill };
}
