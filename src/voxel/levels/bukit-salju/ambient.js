import * as THREE from "three";
import { rng, pick, wind } from "../../kit.js";
import { chirp } from "../../../audio/sfx.js";
import { groundY, inside, inCrev, pondIn, POND, V } from "./ground.js";
import { makeRobin, makeRabbit } from "./critters.js";
import { crackle, gust } from "./sfx.js";

const FLAME = [0xffe08a, 0xffc050, 0xff9a3a, 0xff6a28, 0xff4a20];
const FLAME_CORE = FLAME.slice(0, 2);
const SPARK = [0xffe08a, 0xffb040, 0xff7a2a];

function snowfall(root, r) {
  const N = 360, mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  mesh.material.color.setScalar(0.86);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const x = new Float32Array(N), y = new Float32Array(N), z = new Float32Array(N), v = new Float32Array(N), s = new Float32Array(N), p = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    x[i] = -70 + r() * 380;
    y[i] = -50 + r() * 230;
    z[i] = -60 + r() * 300;
    v[i] = 5 + r() * 7;
    s[i] = 0.55 + r() * 0.75;
    p[i] = r() * 6.28;
  }
  root.add(mesh);
  const m = new THREE.Matrix4();
  return (dt, t) => {
    for (let i = 0; i < N; i++) {
      y[i] -= v[i] * dt;
      if (y[i] < -60) {
        y[i] = 180;
        x[i] = -70 + Math.random() * 380;
      }
      const k = t * 0.8 + p[i];
      m.makeScale(s[i], s[i], s[i]).setPosition(x[i] + Math.sin(k) * 3, y[i], z[i] + Math.cos(k * 0.7) * 2);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function sparkles(root, r, state) {
  const N = 110, mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), mat, N);
  mat.color.setScalar(2.6);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const pts = new Float32Array(N * 5);
  for (let n = 0; n < N; ) {
    const x = 6 + r() * 228, z = 6 + r() * 150, cx = Math.floor(x / V), cz = Math.floor(z / V);
    if (!inside(cx, cz) || inCrev(cx) || pondIn(cx * V + 1, cz * V + 1)) continue;
    pts.set([x, groundY(x, z) + 0.4, z, r() * 6.28, 0.6 + r() * 1.6], n * 5);
    n++;
  }
  root.add(mesh);
  const m = new THREE.Matrix4();
  return (dt, t) => {
    const boost = state.sparkle;
    for (let i = 0; i < N; i++) {
      const j = i * 5, x = pts[j], y = pts[j + 1], z = pts[j + 2], ph = pts[j + 3], w = pts[j + 4], on = i < N * (0.45 + 0.55 * boost);
      const k = on ? Math.pow(Math.max(0, Math.sin(t * w + ph)), 14 - boost * 6) * (0.9 + boost * 0.8) : 0;
      m.makeScale(k, k, k).setPosition(x, y + boost * k * 0.6, z);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function robins(root, r) {
  const zones = [[84, 136, 12], [146, 84, 8], [206, 112, 12]];
  const rig = new THREE.Group(), slots = [], wingSlots = [];
  let bodyGeo = null, wingGeo = null, mat = null;
  const swap = (mesh) => {
    const o = new THREE.Object3D();
    o.position.copy(mesh.position);
    mesh.parent.add(o);
    mesh.parent.remove(mesh);
    return o;
  };
  const birds = zones.map(([cx, cz, rad], i) => {
    const b = makeRobin();
    b.group.scale.setScalar(0.9);
    rig.add(b.group);
    const bm = b.body.children[0];
    bodyGeo = bm.geometry;
    mat = bm.material;
    slots.push(swap(bm));
    for (const w of b.wings) {
      const wm = w.children[0];
      wingGeo = wm.geometry;
      wingSlots.push(swap(wm));
    }
    const o = { b, cx, cz, rad, x: cx, z: cz, tx: cx, tz: cz, hop: 0, fx: cx, fz: cz, idle: 1 + i, peck: 0, high: 1.4, speed: 0.24 };
    b.group.position.set(cx, groundY(cx, cz), cz);
    return o;
  });
  const bodies = new THREE.InstancedMesh(bodyGeo, mat, slots.length), wings = new THREE.InstancedMesh(wingGeo, mat, wingSlots.length);
  for (const m of [bodies, wings]) {
    m.frustumCulled = false;
    m.castShadow = false;
    m.receiveShadow = true;
    root.add(m);
  }
  const sync = () => {
    rig.updateMatrixWorld(true);
    for (let i = 0; i < slots.length; i++) bodies.setMatrixAt(i, slots[i].matrixWorld);
    for (let i = 0; i < wingSlots.length; i++) wings.setMatrixAt(i, wingSlots[i].matrixWorld);
    bodies.instanceMatrix.needsUpdate = true;
    wings.instanceMatrix.needsUpdate = true;
  };
  sync();
  return { birds, sync };
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(808), s = world.state, P = world.points, fx = world.fx;
  const snow = snowfall(root, r), glint = sparkles(root, r, s), flock = robins(root, r), birds = flock.birds;
  const pools = Object.values(fx);
  const bunny = makeRabbit();
  bunny.group.position.set(P.BURROW[0], -8, P.BURROW[1]);
  bunny.group.rotation.y = -0.3;
  root.add(bunny.group);
  const rab = { phase: "hidden", t: 2.5, y: -8 };

  let flameAcc = 0, sparkAcc = 0, smokeAcc = 0, fsmokeAcc = 0, mistAcc = 0, lumiBreath = 1.5, pebBreath = 2.3, chirpCd = 3, crackCd = 0.5, gustCd = 8;

  function hopBird(o, dt, t, lumi) {
    const g = o.b.group;
    const near = Math.hypot(lumi.x - o.x, lumi.y - o.z) < 20;
    if (o.hop > 0) {
      o.hop += dt / o.speed;
      const k = Math.min(1, o.hop), dx = o.tx - o.fx, dz = o.tz - o.fz, d = Math.hypot(dx, dz), step = Math.min(d, o.high > 3 ? 14 : 3.2);
      const nx = o.fx + (d ? (dx / d) * step * k : 0), nz = o.fz + (d ? (dz / d) * step * k : 0);
      g.position.set(nx, groundY(nx, nz) + Math.sin(k * Math.PI) * o.high, nz);
      for (let i = 0; i < 2; i++) o.b.wings[i].rotation.z = o.b.wings[i].userData.side * (o.high > 3 ? 0.3 + 0.9 * Math.abs(Math.sin(t * 28)) : 0.15);
      if (k >= 1) {
        o.x = nx;
        o.z = nz;
        o.hop = 0;
        o.fx = nx;
        o.fz = nz;
        if (Math.hypot(o.tx - o.x, o.tz - o.z) < 0.6) o.idle = 0.8 + Math.random() * 2.4;
      }
    } else if (near) {
      const a = Math.atan2(o.z - lumi.y, o.x - lumi.x) + (Math.random() - 0.5);
      o.tx = o.cx + Math.cos(a) * o.rad;
      o.tz = o.cz + Math.sin(a) * o.rad;
      o.high = 5;
      o.speed = 0.4;
      o.hop = 0.001;
      o.fx = o.x;
      o.fz = o.z;
      g.rotation.y = Math.atan2(o.tx - o.x, o.tz - o.z);
    } else if (o.idle > 0) {
      o.idle -= dt;
      o.peck = Math.max(0, o.peck - dt);
      if (o.peck <= 0 && Math.random() < dt * 0.9) o.peck = 0.35;
      o.b.body.rotation.x = o.peck > 0 ? Math.sin((o.peck / 0.35) * Math.PI) * 0.7 : 0;
      for (let i = 0; i < 2; i++) o.b.wings[i].rotation.z = o.b.wings[i].userData.side * 0.05;
    } else {
      if (Math.hypot(o.tx - o.x, o.tz - o.z) < 0.6) {
        const a = Math.random() * 6.28, d = Math.random() * o.rad;
        o.tx = o.cx + Math.cos(a) * d;
        o.tz = o.cz + Math.sin(a) * d;
      }
      o.high = 1.5;
      o.speed = 0.22;
      o.hop = 0.001;
      o.fx = o.x;
      o.fz = o.z;
      g.rotation.y = Math.atan2(o.tx - o.x, o.tz - o.z);
    }
  }

  function rabbit(dt, t, lumi) {
    const near = Math.hypot(lumi.x - P.BURROW[0], lumi.y - P.BURROW[1]) < 28;
    rab.t -= dt;
    let target = -8;
    if (rab.phase === "hidden") {
      if (rab.t < 0 && !near) {
        rab.phase = "peek";
        rab.t = 3 + Math.random() * 2;
      }
    } else {
      target = rab.t > 1.6 ? 0.6 : -1.2;
      if (near) rab.t = Math.min(rab.t, 0.2);
      if (rab.t < 0) {
        rab.phase = "hidden";
        rab.t = 4 + Math.random() * 5;
      }
      if (Math.random() < dt * 0.7) fx.mist.emit(P.BURROW[0] + 0.5, rab.y + 4.2, P.BURROW[1] + 4, 0, 1.5, 2.5, 0.5, 1, 0xffffff);
    }
    rab.y += (target - rab.y) * Math.min(1, dt * (target < rab.y ? 9 : 5));
    bunny.group.position.y = rab.y;
    bunny.group.rotation.y = -0.3 + Math.sin(t * 0.9) * 0.5;
    for (let i = 0; i < 2; i++) bunny.ears[i].rotation.x = Math.max(0, Math.sin(t * 5 + i * 2) - 0.7) * 1.2 - 0.1;
    bunny.body.rotation.x = Math.sin(t * 11) * 0.02;
  }

  return function tick(dt, t, lumi, awake) {
    wind.value = t;
    snow(dt, t);
    glint(dt, t);

    const flick = 0.82 + 0.12 * Math.sin(t * 13.7) + 0.08 * Math.sin(t * 31.3 + 1.2) + 0.06 * Math.sin(t * 5.1);
    world.fireLight.intensity = 360 * flick;
    world.fireLight.position.set(P.FIRE[0] + Math.sin(t * 7) * 0.8, 10 + Math.sin(t * 11) * 0.8, P.FIRE[1] + Math.cos(t * 9) * 0.8);
    world.hotMat.color.setScalar(1.9 + 0.7 * flick);

    flameAcc += dt * 70;
    while (flameAcc > 1) {
      flameAcc--;
      const a = Math.random() * 6.28, d = Math.random() * 2.8, core = d < 1.2;
      fx.flame.emit(P.FIRE[0] + Math.cos(a) * d, 1.5 + Math.random(), P.FIRE[1] + Math.sin(a) * d, (Math.random() - 0.5) * 2, 3 + Math.random() * 5, (Math.random() - 0.5) * 2, 1.6 + Math.random() * 1.6, 0.45 + Math.random() * 0.4, core ? pick(FLAME_CORE, Math.random()) : pick(FLAME, Math.random()));
    }
    sparkAcc += dt * 9;
    while (sparkAcc > 1) {
      sparkAcc--;
      fx.spark.emit(P.FIRE[0] + (Math.random() - 0.5) * 3, 6, P.FIRE[1] + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 10, 16 + Math.random() * 16, (Math.random() - 0.5) * 10, 0.35 + Math.random() * 0.35, 1 + Math.random() * 0.8, pick(SPARK, Math.random()));
    }
    fsmokeAcc += dt * 2.5;
    while (fsmokeAcc > 1) {
      fsmokeAcc--;
      fx.smoke.emit(P.FIRE[0] + (Math.random() - 0.5) * 2, 14, P.FIRE[1], 1.5 + Math.random(), 6 + Math.random() * 3, (Math.random() - 0.5), 1.2 + Math.random(), 2.6, 0xc8cdd6);
    }
    smokeAcc += dt * (5 + 4 * s.lights);
    while (smokeAcc > 1) {
      smokeAcc--;
      const C0 = P.CHIMNEY;
      fx.smoke.emit(C0[0] + (Math.random() - 0.5) * 2, C0[1], C0[2] + (Math.random() - 0.5) * 2, 2.5 + Math.random() * 1.5, 7 + Math.random() * 3, (Math.random() - 0.5) * 1.5, 1.8 + Math.random() * 1.2, 4.2 + Math.random(), Math.random() < 0.5 ? 0xf4f6fa : 0xe2e7ef);
    }
    mistAcc += dt * 0.9;
    while (mistAcc > 1) {
      mistAcc--;
      const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * 0.8;
      fx.mist.emit(POND.x + Math.cos(a) * POND.rx * d, 0.5, POND.z + Math.sin(a) * POND.rz * d, 2 + Math.random() * 2, 0.6, (Math.random() - 0.5), 1 + Math.random() * 0.8, 3, 0xf2f8ff);
    }

    lumiBreath -= dt;
    if (lumiBreath < 0) {
      lumiBreath = 2.2 + Math.random() * 1.2;
      for (let i = 0; i < 3; i++) fx.mist.emit(lumi.x + (Math.random() - 0.5), 22.5, lumi.y + 4, (Math.random() - 0.5) * 2, 1.5, 4 + Math.random() * 2, 0.6 + i * 0.15, 1 + i * 0.15, 0xffffff);
    }
    const peb = s.actors?.pebble;
    if (peb && peb.x > -100) {
      pebBreath -= dt;
      if (pebBreath < 0) {
        pebBreath = 2 + Math.random() * 1.4;
        const dir = peb.view?.flip ? -1 : 1;
        for (let i = 0; i < 3; i++) fx.mist.emit(peb.x + dir * 4, 7.5, peb.y + 2.5, dir * (2 + Math.random() * 2), 1.2, 1.5, 0.55 + i * 0.15, 1 + i * 0.15, 0xffffff);
      }
    }

    for (let i = 0; i < birds.length; i++) hopBird(birds[i], dt, t, lumi);
    flock.sync();
    rabbit(dt, t, lumi);

    for (let i = 0; i < pools.length; i++) pools[i].update(dt);

    if (!awake) return;
    chirpCd -= dt;
    if (chirpCd < 0) {
      chirpCd = 2.5 + Math.random() * 5;
      chirp();
    }
    const fd = Math.hypot(lumi.x - P.FIRE[0], lumi.y - P.FIRE[1]);
    crackCd -= dt;
    if (crackCd < 0) {
      crackCd = 0.15 + Math.random() * 0.6;
      if (fd < 90) crackle(Math.max(0.15, 1 - fd / 90));
    }
    gustCd -= dt;
    if (gustCd < 0) {
      gustCd = 12 + Math.random() * 10;
      gust();
    }
  };
}
