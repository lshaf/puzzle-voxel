import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { chirp } from "../../../audio/sfx.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { tick as tickSfx, rustle, buzz } from "./sfx.js";

function inst(geo, mat, n, root) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  m.frustumCulled = false;
  m.castShadow = false;
  m.receiveShadow = false;
  root.add(m);
  return m;
}

function voxGeo(size, cells) {
  const v = new Vox(size);
  for (const [x, y, z, c] of cells) v.set(x, y, z, c);
  return v.geometry(0.02, null);
}

export function addAmbient(world) {
  const root = world.root, s = world.state, fx = world.fx, P = world.points, r = rng(2026);
  const dummy = new THREE.Object3D(), mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), c = new THREE.Color();
  const HIVE = P.HIVE ?? [60, 178], NEST = P.NEST ?? [180, 190];

  const NF = 24;
  const flyMat = new THREE.MeshBasicMaterial({ color: 0xe8ff7a });
  flyMat.color.multiplyScalar(2.2);
  const flies = inst(new THREE.BoxGeometry(0.9, 0.9, 0.9), flyMat, NF, root);
  const fl = [];
  for (let i = 0; i < NF; i++) {
    const x = 20 + r() * 320, z = 200 + r() * 110;
    fl.push({ x, y: 5 + r() * 14, z, hx: x, hz: z, ph: r() * 6.28, sp: 0.4 + r() * 0.7, rad: 4 + r() * 8 });
  }

  const NBEE = 7;
  const beeGeo = voxGeo(0.55, [
    [0, 0, 0, 0xffc83a], [1, 0, 0, 0x3a2a20], [2, 0, 0, 0xffc83a], [3, 0, 0, 0x3a2a20],
    [0, 1, 0, 0xffd44a], [1, 1, 0, 0x3a2a20], [2, 1, 0, 0xffd44a], [3, 1, 0, 0x2a1e18],
    [1, 2, -1, 0xf4fbff], [1, 2, 1, 0xf4fbff], [2, 2, -1, 0xe8f4ff], [2, 2, 1, 0xe8f4ff],
  ]);
  beeGeo.translate(-1.1, -0.5, -0.3);
  const beeMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2010 });
  const bees = inst(beeGeo, beeMat, NBEE, root);
  const bz = [];
  for (let i = 0; i < NBEE; i++) bz.push({ ph: (i / NBEE) * 6.28, sp: 1.6 + r() * 1.2, rad: 5 + r() * 4, h: r() * 6 });

  const NBF = 6;
  const wingGeo = new THREE.BoxGeometry(2.2, 0.2, 1.8).translate(1.1, 0, 0);
  const bfMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a2a3a });
  const wings = inst(wingGeo, bfMat, NBF * 2, root);
  const BF_COL = [0xff9ac0, 0xffd27a, 0xc8a8ff, 0x9ad8ff, 0xfff4a8, 0xffb8d8];
  const HOMES = [[100, 200], [150, 262], [222, 252], [262, 204], [124, 172], [300, 282]];
  const bf = [];
  for (let i = 0; i < NBF; i++) {
    c.setHex(BF_COL[i]);
    wings.setColorAt(i * 2, c);
    wings.setColorAt(i * 2 + 1, c);
    bf.push({ cx: HOMES[i][0], cz: HOMES[i][1], ph: r() * 6.28, a: 0.25 + r() * 0.2, b: 0.2 + r() * 0.2, R: 16 + r() * 16 });
  }
  wings.instanceColor.needsUpdate = true;

  const NL = 28;
  const leafMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a2a2a });
  const leaves = inst(new THREE.BoxGeometry(2, 0.3, 1.4), leafMat, NL, root);
  const lv = [];
  for (let i = 0; i < NL; i++) {
    c.setHex(i % 4 === 0 ? pick(C.leafGold, r()) : i % 5 === 1 ? pick(C.pink, r()) : pick(C.leafHi, r()));
    leaves.setColorAt(i, c);
    lv.push({ x: 50 + r() * 260, y: r() * 105, z: 40 + r() * 160, sp: 4 + r() * 4, ph: r() * 6.28, sw: 3 + r() * 4 });
  }
  leaves.instanceColor.needsUpdate = true;

  const NB = 6;
  const birdMat = new THREE.MeshBasicMaterial({ color: 0x3a2a5a });
  const birdW = inst(new THREE.BoxGeometry(5, 0.5, 1.6).translate(2.5, 0, 0), birdMat, NB * 2, root);
  birdW.count = 0;
  const bd = [];
  for (let i = 0; i < NB; i++) bd.push({ x: -250 + r() * 860, y: 40 + r() * 70, z: -60 - r() * 140, sp: 14 + r() * 10, ph: r() * 6.28 });

  const NS = 50;
  const SHAPE = ["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", "##...##"];
  const cells = [];
  for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (SHAPE[y][x] === "#") cells.push([x, 6 - y, 0, 0xffffff]);
  const starGeo = voxGeo(0.7, cells);
  starGeo.translate(-2.45, -2.45, -0.35);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  starMat.color.multiplyScalar(1.9);
  const stars = inst(starGeo, starMat, NS, root);
  stars.count = 0;
  const st = [];
  for (let i = 0; i < NS; i++) {
    c.setHex(i % 3 === 0 ? 0xffffff : i % 3 === 1 ? 0xfff2a8 : 0xffd27a);
    stars.setColorAt(i, c);
    const x = 80 + r() * 200, y = 100 + r() * 40, z = 60 + r() * 100;
    st.push({ x, y, z, ex: x + (x - 180) * 0.8 + (r() - 0.5) * 60, ey: y + 70 + r() * 110, ez: -120 - r() * 200, ph: r(), sp: 0.07 + r() * 0.06, rot: r() * 6.28, sc: 0.8 + r() * 0.9 });
  }
  stars.instanceColor.needsUpdate = true;

  let swirl = 0, chirpCd = 3, rustleCd = 9, tickCd = 1, buzzCd = 2, tickHi = false;

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (let i = 0; i < 8; i++) fx.leaf.emit(lumi.x + f.x * 8 + (r() - 0.5) * 6, 6 + r() * 10, lumi.y + f.y * 8 + (r() - 0.5) * 6, f.x * 44 + (r() - 0.5) * 14, 5 + r() * 8, f.y * 44 + (r() - 0.5) * 14, 0.9 + r() * 0.6, 1.5, i % 3 ? pick(C.leafHi, r()) : pick(C.pink, r()));
    } else if (id === "song") {
      swirl = 4;
      for (let i = 0; i < 12; i++) fx.spark.emit(lumi.x + (r() - 0.5) * 20, 16 + r() * 12, lumi.y + (r() - 0.5) * 14, (r() - 0.5) * 4, 7, (r() - 0.5) * 4, 0.45, 1.3, pick([0xff9ab8, 0xffd27a, 0x7fe8dc, 0xd8a8ff], r()));
    } else if (id === "grow") {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 20, 1, lumi.y + Math.sin(a) * 15, 0, 8 + r() * 6, 0, 0.45, 0.9, i % 2 ? 0x9be86a : 0xff9ac0);
      }
    } else if (id === "bubble") {
      for (let i = 0; i < 8; i++) fx.spark.emit(lumi.x + f.x * 10 + (r() - 0.5) * 8, 14 + r() * 8, lumi.y + f.y * 10 + (r() - 0.5) * 8, (r() - 0.5) * 6, 6 + r() * 4, (r() - 0.5) * 6, 0.35, 0.9, 0xffffff);
    } else if (id === "glow") {
      if (lumi.glowing) for (let i = 0; i < 6; i++) fx.spark.emit(lumi.x + (r() - 0.5) * 10, 16 + r() * 6, lumi.y + (r() - 0.5) * 8, 0, 4, 0, 0.35, 0.8, 0xfff2a0);
    } else if (id === "shrink") {
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * 6.28;
        fx.spark.emit(lumi.x + Math.cos(a) * 7, 18, lumi.y + Math.sin(a) * 7, -Math.cos(a) * 10, 2, -Math.sin(a) * 10, 0.4, 0.6, lumi.small ? 0xd8b8ff : 0xfff2a0);
      }
    }
  }

  function update(dt, t, lumi, awake) {
    const dawn = s.dawn ?? 0, rise = s.rise ?? 0, party = s.party ?? 0, kick = s.hiveKick ?? 0;
    swirl = Math.max(0, swirl - dt);
    const glow = lumi.glowing ? 1 : 0, sw = Math.min(1, swirl);

    const nf = Math.round(6 + 18 * Math.max(0, 1 - dawn));
    flies.count = nf;
    for (let i = 0; i < nf; i++) {
      const p = fl[i], dl = Math.hypot(lumi.x - p.hx, lumi.y - p.hz), pull = glow && dl < 90 ? 0.8 : sw && dl < 60 ? 0.6 : 0;
      const tx = p.hx + (lumi.x - p.hx) * pull, tz = p.hz + (lumi.y - p.hz) * pull, ty = pull ? 16 : 6 + (i % 5) * 2.6;
      const k = Math.min(1, dt * (pull ? 1.4 : 0.5));
      p.x += (tx - p.x) * k;
      p.z += (tz - p.z) * k;
      p.y += (ty - p.y) * k;
      const a = t * p.sp * (1 + sw * 3) + p.ph, rad = p.rad * (pull ? 0.6 : 1);
      dummy.position.set(p.x + Math.cos(a) * rad, p.y + Math.sin(a * 1.6) * 2, p.z + Math.sin(a) * rad * 0.7);
      dummy.rotation.set(0, a, 0);
      dummy.scale.setScalar(0.5 + 0.5 * Math.max(0, Math.sin(t * 3.1 + p.ph * 5)) + 0.25);
      dummy.updateMatrix();
      flies.setMatrixAt(i, dummy.matrix);
    }
    flies.instanceMatrix.needsUpdate = true;

    const hx = HIVE[0] + (NEST[0] - HIVE[0]) * party, hz = HIVE[1] + 4 + (NEST[1] - HIVE[1]) * party, hy = 14 + party * 12;
    for (let i = 0; i < NBEE; i++) {
      const b = bz[i], a = b.ph + t * b.sp * (1 + kick * 2 + party), rad = b.rad + kick * 8 + party * 10;
      const x = hx + Math.cos(a) * rad, z = hz + Math.sin(a) * rad * 0.6, y = hy + b.h * 0.5 + Math.sin(t * 4 + i) * (1 + party * 3);
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, -a - Math.PI / 2, Math.sin(t * 30 + i) * 0.15);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bees.setMatrixAt(i, dummy.matrix);
    }
    bees.instanceMatrix.needsUpdate = true;

    const act = 0.4 + 0.6 * dawn + party * 0.5;
    for (let i = 0; i < NBF; i++) {
      const b = bf[i], q = t * act + b.ph;
      const x = b.cx + Math.sin(q * b.a * 2.3) * b.R, z = b.cz + Math.cos(q * b.b * 2.1) * b.R * 0.6, y = 7 + Math.sin(q * 1.3) * 3 + party * 6;
      const flap = Math.sin(t * 14 + i * 2) * 0.9;
      dummy.position.set(x, y, z);
      dummy.rotation.set(0, Math.cos(q * b.a * 2.3) > 0 ? 0.6 : 2.5, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      mA.copy(dummy.matrix);
      mB.makeRotationZ(flap);
      wings.setMatrixAt(i * 2, mB.premultiply(mA));
      mB.makeRotationZ(Math.PI - flap);
      wings.setMatrixAt(i * 2 + 1, mB.premultiply(mA));
    }
    wings.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < NL; i++) {
      const l = lv[i];
      l.y -= l.sp * dt;
      if (l.y < 0.3) {
        l.y = 100 + r() * 12;
        l.x = 50 + r() * 260;
        l.z = 40 + r() * 160;
      }
      const a = t * 1.3 + l.ph;
      dummy.position.set(l.x + Math.sin(a) * l.sw, l.y, l.z + Math.cos(a * 0.7) * l.sw * 0.5);
      dummy.rotation.set(Math.sin(a * 1.7) * 0.8, a, Math.cos(a * 1.3) * 0.6);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      leaves.setMatrixAt(i, dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate = true;

    if (dawn > 0.2) {
      birdW.count = NB * 2;
      const k = Math.min(1, (dawn - 0.2) * 4);
      for (let i = 0; i < NB; i++) {
        const b = bd[i];
        b.x += b.sp * dt;
        if (b.x > 620) b.x = -260;
        const flap = Math.sin(t * 5 + b.ph) * 0.55;
        dummy.position.set(b.x, b.y + Math.sin(t * 0.7 + b.ph) * 4, b.z);
        dummy.rotation.set(0, -Math.PI / 2, 0);
        dummy.scale.setScalar(k);
        dummy.updateMatrix();
        mA.copy(dummy.matrix);
        mB.makeRotationZ(flap);
        birdW.setMatrixAt(i * 2, mB.premultiply(mA));
        mB.makeRotationZ(Math.PI - flap);
        birdW.setMatrixAt(i * 2 + 1, mB.premultiply(mA));
      }
      birdW.instanceMatrix.needsUpdate = true;
    } else birdW.count = 0;

    if (rise > 0.001) {
      const n = Math.min(NS, Math.ceil(rise * 1.6 * NS));
      stars.count = n;
      for (let i = 0; i < n; i++) {
        const q = st[i], u = (q.ph + t * q.sp) % 1, e = u * u * (3 - 2 * u);
        const fade = Math.min(1, u * 8) * Math.min(1, (1 - u) * 5);
        const tw = 0.75 + 0.25 * Math.sin(t * 6 + i * 1.7);
        dummy.position.set(q.x + (q.ex - q.x) * e + Math.sin(t * 1.3 + i) * 3, q.y + (q.ey - q.y) * e, q.z + (q.ez - q.z) * e);
        dummy.rotation.set(0, q.rot + t * 1.5, Math.sin(t + i) * 0.3);
        dummy.scale.setScalar(Math.max(0.001, q.sc * fade * tw * (1 + rise * 0.4)));
        dummy.updateMatrix();
        stars.setMatrixAt(i, dummy.matrix);
      }
      stars.instanceMatrix.needsUpdate = true;
    } else stars.count = 0;

    if (!awake) return;
    chirpCd -= dt;
    if (chirpCd <= 0) {
      chirpCd = 6 - dawn * 4.2 + r() * 3;
      if (dawn > 0.05 || r() < 0.3) chirp();
    }
    rustleCd -= dt;
    if (rustleCd <= 0) {
      rustleCd = 9 + r() * 8;
      rustle();
    }
    if (dawn < 0.6) {
      tickCd -= dt;
      if (tickCd <= 0) {
        tickCd = 0.45 + r() * 0.5 + dawn * 2;
        tickHi = !tickHi;
        if (r() < 1 - dawn * 1.5) tickSfx(tickHi);
      }
    }
    buzzCd -= dt;
    if (buzzCd <= 0) {
      buzzCd = 2.5 + r() * 2;
      if (Math.hypot(lumi.x - HIVE[0], lumi.y - HIVE[1]) < 40) buzz();
    }
  }

  return { update, onSkill };
}
