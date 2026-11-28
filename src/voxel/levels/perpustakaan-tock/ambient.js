import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, WIN } from "./layout.js";
import { tick as tickSfx, rustle, flutter } from "./sfx.js";

export function addAmbient(world) {
  const root = world.root, s = world.state, fx = world.fx, r = rng(77);
  const dummy = new THREE.Object3D(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), col = new THREE.Color();

  const NB = 5;
  const pagesGeo = new THREE.BoxGeometry(6, 1.4, 8);
  const coverGeo = new THREE.BoxGeometry(6.4, 0.6, 8.6).translate(3.2, 0, 0);
  const pages = new THREE.InstancedMesh(pagesGeo, new THREE.MeshLambertMaterial({ color: 0xfff0d0, emissive: 0x2a2010 }), NB);
  const covers = new THREE.InstancedMesh(coverGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a1008 }), NB * 2);
  for (const m of [pages, covers]) {
    m.frustumCulled = false;
    m.castShadow = false;
    root.add(m);
  }
  const books = [];
  for (let i = 0; i < NB; i++) {
    books.push({ cx: 120 + (r() - 0.5) * 30, cy: 46 + i * 4, cz: 66 + (r() - 0.5) * 10, rad: 46 + i * 9, sp: (0.18 + r() * 0.12) * (i % 2 ? -1 : 1), ph: r() * 6.28 });
    const c = col.setHex(C.books[(i * 5 + 2) % C.books.length]);
    covers.setColorAt(i * 2, c);
    covers.setColorAt(i * 2 + 1, c);
  }

  const NM = 10;
  const moths = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: 0xfff2a0 }), NM);
  moths.material.color.multiplyScalar(2);
  moths.frustumCulled = false;
  root.add(moths);
  const homes = world.flames.filter((f, i) => i % 2 === 0).slice(0, NM);
  const mothS = [];
  for (let i = 0; i < NM; i++) {
    const h = homes[i % homes.length];
    mothS.push({ x: h[0], y: h[1] + 3, z: h[2], hx: h[0], hy: h[1] + 3, hz: h[2], ph: r() * 6.28, sp: 1.5 + r() * 2, rad: 3 + r() * 4 });
  }

  const ND = 40;
  const dust = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), new THREE.MeshBasicMaterial({ color: 0xdfe8ff }), ND);
  dust.material.color.multiplyScalar(1.3);
  dust.frustumCulled = false;
  root.add(dust);
  const motes = [];
  for (let i = 0; i < ND; i++) {
    const v = r();
    motes.push({ u: r(), v, ph: r() * 6.28, sp: 0.02 + r() * 0.03 });
  }

  const NBIRD = 12;
  const wingGeo = new THREE.BoxGeometry(3.4, 0.3, 2.4).translate(1.7, 0, 0);
  const wings = new THREE.InstancedMesh(wingGeo, new THREE.MeshBasicMaterial({ color: 0xfff4d8 }), NBIRD * 2);
  wings.material.color.multiplyScalar(1.4);
  wings.frustumCulled = false;
  wings.count = 0;
  root.add(wings);
  const birds = [];
  for (let i = 0; i < NBIRD; i++) birds.push({ a: (i / NBIRD) * 6.28, rad: 20 + r() * 70, h: 30 + r() * 50, sp: 0.4 + r() * 0.5, delay: i * 0.12 });

  const sv = new Vox(2);
  const shapes = [[[0, 0], [3, 2], [6, 1], [9, 3], [11, 6]], [[0, 4], [2, 1], [5, 0], [7, 3], [5, 5]], [[0, 0], [2, 3], [4, 1], [6, 4], [8, 2], [10, 5]]];
  const bases = [[4, 47], [20, 50], [40, 46], [76, 48], [96, 51], [58, 52]];
  bases.forEach(([bx, by], i) => {
    const pts = shapes[i % shapes.length];
    for (let k = 0; k < pts.length; k++) {
      const [px, py] = pts[k];
      sv.set(bx + px * 2, by + py, 3, k % 2 ? 0xd8e8ff : 0xfff4c0);
      if (k < pts.length - 1) {
        const [qx, qy] = pts[k + 1], n = Math.max(Math.abs(qx - px) * 2, Math.abs(qy - py));
        for (let j = 1; j < n; j++) sv.set(bx + Math.round(px * 2 + ((qx - px) * 2 * j) / n), by + Math.round(py + ((qy - py) * j) / n), 3, 0x6a7ab8);
      }
    }
  });
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(r() * 118) + 1, y = 46 + Math.floor(r() * 9);
    if (Math.abs(x * 2 - WIN.x) < 30) continue;
    sv.set(x, y, 3, pick(C.star, r()));
  }
  const starMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const stars = sv.mesh(starMat, { cast: false, receive: false, jitter: 0.02 });
  stars.visible = false;
  root.add(stars);

  let tickCd = 1, tickHi = false, rustleCd = 9, bookKick = 0, dance = 0, mothPull = 0;

  function onSkill(id, lumi) {
    if (id === "gust") {
      bookKick = 1;
      const f = lumi.face ?? { x: 1, y: 0 };
      for (let i = 0; i < 8; i++) fx.paper.emit(lumi.x + f.x * 8 + (r() - 0.5) * 6, 6 + r() * 10, lumi.y + f.y * 8 + (r() - 0.5) * 6, f.x * 40 + (r() - 0.5) * 14, 6 + r() * 10, f.y * 40 + (r() - 0.5) * 14, 0.9 + r() * 0.6, 1.4, pick(C.pages, r()));
    } else if (id === "song") {
      dance = 4;
      for (let i = 0; i < 10; i++) fx.spark.emit(lumi.x + (r() - 0.5) * 20, 16 + r() * 14, lumi.y + (r() - 0.5) * 14, 0, 6, 0, 0.4, 1.2, pick([0xff9ab8, 0xffd27a, 0x7fe8dc, 0xd8a8ff], r()));
    } else if (id === "grow") {
      for (let i = 0; i < 12; i++) {
        const a = r() * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 18, 1, lumi.y + Math.sin(a) * 14, 0, 8 + r() * 6, 0, 0.45, 0.9, pick([0x9be86a, 0xe8ff9a, 0xffd27a], r()));
      }
    } else if (id === "shrink") {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 6, 18, lumi.y + Math.sin(a) * 6, -Math.cos(a) * 10, 2, -Math.sin(a) * 10, 0.4, 0.6, lumi.small ? 0xd8b8ff : 0xfff2a0);
      }
    }
  }

  function update(dt, t, lumi, awake) {
    bookKick *= Math.pow(0.3, dt);
    dance = Math.max(0, dance - dt);
    const dk = Math.min(1, dance) + s.story * 1.5;
    for (let i = 0; i < NB; i++) {
      const b = books[i], a = b.ph + t * b.sp * (1 + dk * 1.5), y = b.cy + Math.sin(t * 1.3 + b.ph) * 3 + dk * Math.sin(t * 4 + i) * 4;
      const x = b.cx + Math.cos(a) * b.rad, z = b.cz + Math.sin(a) * b.rad * 0.45;
      dummy.position.set(x, y, z);
      dummy.rotation.set(Math.sin(t * 2 + i) * 0.15, -a + (b.sp > 0 ? 0 : Math.PI), Math.sin(t * 1.7 + i) * 0.1);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      pages.setMatrixAt(i, dummy.matrix);
      const f = 0.45 + 0.35 * Math.sin(t * (6 + dk * 6 + bookKick * 10) + b.ph) + bookKick * 0.4;
      mA.copy(dummy.matrix);
      mB.makeRotationZ(f);
      covers.setMatrixAt(i * 2, mB.premultiply(mA));
      mB.makeRotationZ(Math.PI - f);
      covers.setMatrixAt(i * 2 + 1, mB.premultiply(mA));
    }
    pages.instanceMatrix.needsUpdate = true;
    covers.instanceMatrix.needsUpdate = true;

    mothPull += ((lumi.glowing ? 1 : 0) - mothPull) * Math.min(1, dt * 1.5);
    for (let i = 0; i < NM; i++) {
      const m = mothS[i], tx = m.hx + (lumi.x - m.hx) * mothPull * (i % 2 ? 1 : 0.6), ty = m.hy + (18 - m.hy) * mothPull, tz = m.hz + (lumi.y - m.hz) * mothPull * (i % 2 ? 1 : 0.6);
      m.x += (tx - m.x) * Math.min(1, dt * 1.2);
      m.y += (ty - m.y) * Math.min(1, dt * 1.2);
      m.z += (tz - m.z) * Math.min(1, dt * 1.2);
      const a = t * m.sp + m.ph;
      dummy.position.set(m.x + Math.cos(a) * m.rad, m.y + Math.sin(a * 1.7) * 1.5, m.z + Math.sin(a) * m.rad * 0.7);
      dummy.rotation.set(0, a, 0);
      dummy.scale.set(1, 0.5 + 0.5 * Math.abs(Math.sin(t * 18 + i)), 1);
      dummy.updateMatrix();
      moths.setMatrixAt(i, dummy.matrix);
    }
    moths.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < ND; i++) {
      const m = motes[i], v = (m.v + t * m.sp) % 1, u = m.u + Math.sin(t * 0.3 + m.ph) * 0.04;
      const zTop = 8, zBot = 72, x0 = 98 - 16 * v, x1 = 142 + 16 * v;
      dummy.position.set(x0 + (x1 - x0) * u, 70 * (1 - v) + Math.sin(t + m.ph) * 1.5, zTop + (zBot - zTop) * v);
      dummy.rotation.set(t + m.ph, t * 0.7, 0);
      dummy.scale.setScalar(0.6 + 0.4 * Math.sin(t * 2 + m.ph));
      dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;

    if (s.story > 0.01) {
      wings.count = NBIRD * 2;
      for (let i = 0; i < NBIRD; i++) {
        const b = birds[i], k = Math.max(0, Math.min(1, s.story * 1.4 - b.delay)), a = b.a + t * b.sp;
        const x = P.BOOK[0] + Math.cos(a) * b.rad * k, z = P.BOOK[1] + 30 * k + Math.sin(a) * b.rad * 0.5 * k, y = 24 + b.h * k + Math.sin(t * 2 + i) * 2;
        const flap = Math.sin(t * 10 + i) * 0.7;
        dummy.position.set(x, y, z);
        dummy.rotation.set(0, -a, 0);
        dummy.scale.setScalar(Math.max(0.001, k));
        dummy.updateMatrix();
        mA.copy(dummy.matrix);
        mB.makeRotationZ(flap);
        wings.setMatrixAt(i * 2, mB.premultiply(mA));
        mB.makeRotationZ(Math.PI - flap);
        wings.setMatrixAt(i * 2 + 1, mB.premultiply(mA));
      }
      wings.instanceMatrix.needsUpdate = true;
    }

    stars.visible = s.glowAll > 0.01;
    starMat.color.setScalar(s.glowAll * (1.2 + 0.3 * Math.sin(t * 2.2)));

    if (!awake) return;
    tickCd -= dt;
    if (tickCd <= 0) {
      tickCd += 1;
      tickHi = !tickHi;
      tickSfx(tickHi);
    }
    rustleCd -= dt;
    if (rustleCd <= 0) {
      rustleCd = 9 + r() * 8;
      if (r() < 0.5) rustle();
      else flutter();
    }
  }

  return { update, onSkill };
}
