import * as THREE from "three";
import { VoxelModel, solidMaterial, rng } from "../../kit.js";

const TAU = Math.PI * 2;
const ease = (k) => k * k * (3 - 2 * k);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const inEll = (x, y, z, cx, cy, cz, rx, ry, rz) => ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + ((z + 0.5 - cz) / rz) ** 2 <= 1;
const _v = new THREE.Vector3();
const _o = new THREE.Object3D();

function geo(size, build, pivot = [0, 0, 0], jitter = 0.05) {
  const m = new VoxelModel(size);
  build(m);
  const g = m.geometry(jitter);
  g.translate(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
  return g;
}

function merge(parts) {
  const pos = [], nor = [], col = [], tint = [], idx = [];
  for (const [g, k] of parts) {
    const base = pos.length / 3, p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array;
    for (let i = 0; i < p.length; i++) {
      pos.push(p[i]);
      nor.push(n[i]);
      col.push(c[i]);
    }
    for (let i = 0; i < p.length / 3; i++) tint.push(k);
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("aTint", new THREE.Float32BufferAttribute(tint, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

function topOnly(g) {
  const n = g.attributes.normal.array, idx = g.index.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) if (n[idx[i] * 3 + 1] > 0.5) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  g.setIndex(keep);
  return g;
}

function tintMat(key, opts = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, ...opts });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = "attribute float aTint;\n" + sh.vertexShader.replace(
      "#include <color_vertex>",
      "#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.xyz = color.xyz * mix(vec3(1.0), instanceColor.xyz, aTint);\n#endif",
    );
  };
  m.customProgramCacheKey = () => key;
  return m;
}

function mk(g, mat, cast = false, receive = false) {
  const o = new THREE.Mesh(g, mat ?? solidMaterial());
  o.castShadow = cast;
  o.receiveShadow = receive;
  return o;
}

function inst(g, mat, count) {
  const o = new THREE.InstancedMesh(g, mat ?? solidMaterial(), count);
  o.castShadow = false;
  o.receiveShadow = false;
  o.frustumCulled = false;
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  return o;
}

function part(size, build, pivot = [0, 0, 0], cast = false) {
  const g = new THREE.Group();
  g.add(mk(geo(size, build, pivot), null, cast, true));
  g.position.set(pivot[0] * size, pivot[1] * size, pivot[2] * size);
  return g;
}

function turn(obj, dx, dz, dt, speed) {
  if (dx * dx + dz * dz < 1e-8) return;
  const d = wrap(Math.atan2(dx, dz) - obj.rotation.y);
  obj.rotation.y += d * Math.min(1, dt * speed);
}

function settle(obj, tx, tz, k) {
  obj.rotation.x = wrap(obj.rotation.x);
  obj.rotation.z = wrap(obj.rotation.z);
  obj.rotation.x += (tx - obj.rotation.x) * k;
  obj.rotation.z += (tz - obj.rotation.z) * k;
}

function rig(n) {
  const g = new THREE.Object3D(), tilt = new THREE.Object3D(), kids = [];
  g.add(tilt);
  for (let i = 0; i < n; i++) {
    const k = new THREE.Object3D();
    tilt.add(k);
    kids.push(k);
  }
  return { g, tilt, kids };
}

const WING = [".bbbb..", "aaacbb.", "aaccaab", "aaaaab.", "aaab...", "aab....", "aacb...", ".abb...", "..b...."];
const BTINT = [0x3aa8ff, 0xff8a1a, 0xffe23a, 0xff78b8].map((h) => new THREE.Color(h));
const BS = 0.55, DANCE = 3.4, NB = 9;

function pickFlower(b, lumi, flowers) {
  b.mode = "fly";
  b.timer = 14;
  b.curve = (Math.random() - 0.5) * 1.6;
  if (!flowers.length) {
    b.flower = -1;
    b.tgt.set(10 + Math.random() * 220, 5 + Math.random() * 9, 10 + Math.random() * 140);
    return;
  }
  let i = 0;
  for (let k = 0; k < 8; k++) {
    i = Math.floor(Math.random() * flowers.length);
    if (i === b.flower && flowers.length > 1) continue;
    if (!lumi || Math.hypot(flowers[i][0] - lumi.x, flowers[i][2] - lumi.y) > 24) break;
  }
  b.flower = i;
  const f = flowers[i];
  b.tgt.set(f[0] + (Math.random() - 0.5) * 1.6, f[1] + 1.2, f[2] + (Math.random() - 0.5) * 1.6);
}

function flee(b, dx, dz, d) {
  if (d < 0.01) {
    dx = Math.random() - 0.5;
    dz = Math.random() - 0.5;
    d = Math.hypot(dx, dz) || 1;
  }
  b.mode = "flee";
  b.timer = 6;
  b.curve = (Math.random() - 0.5) * 0.8;
  b.tgt.set(clamp(b.pos.x + (dx / d) * 28 + (Math.random() - 0.5) * 10, 5, 235), 8 + Math.random() * 8, clamp(b.pos.z + (dz / d) * 28 + (Math.random() - 0.5) * 10, 5, 155));
  b.vel.y += 4;
}

function makeButterflies(root, flowers, r) {
  const bodyGeo = geo(BS, (m) => {
    m.box(0, 0, -3, 1, 1, 6, 0x241c30);
    m.set(0, 0, 3, 0x332a44);
    m.set(-1, 1, 4, 0x241c30);
    m.set(1, 1, 4, 0x241c30);
    m.set(-1, 2, 5, 0x1a1420);
    m.set(1, 2, 5, 0x1a1420);
  }, [0.5, 0.5, 0]);
  const cells = (keep, c) => (m) => WING.forEach((row, j) => [...row].forEach((ch, x) => {
    if (keep.includes(ch)) m.set(x, 0, 3 - j, c[ch]);
  }));
  const C = { a: 0xffffff, b: 0x383838, c: 0xfffbf0 };
  const wingGeo = topOnly(merge([[geo(BS, cells("ab", C), [0, 0.5, 0]), 1], [geo(BS, cells("c", C), [0, 0.5, 0]), 0]]));
  const bodies = inst(bodyGeo, null, NB), wingsIM = inst(wingGeo, tintMat("kh-bfly", { side: THREE.DoubleSide }), NB * 2);
  root.add(bodies, wingsIM);
  const list = [];
  for (let i = 0; i < NB; i++) {
    const { g, tilt, kids } = rig(3), body = kids[0], wings = [kids[1], kids[2]];
    wings.forEach((w, k) => {
      const side = k ? 1 : -1;
      w.scale.x = side;
      w.position.x = side * 0.45 * BS;
      wingsIM.setColorAt(i * 2 + k, BTINT[i % BTINT.length]);
    });
    const b = {
      idx: i, g, tilt, body, wings, pos: new THREE.Vector3(), vel: new THREE.Vector3(), tgt: new THREE.Vector3(), spin: new THREE.Vector3(),
      mode: "land", flower: -1, timer: r() * 4, calm: 0, curve: 0, fr: 9 + r() * 4, ph: r() * TAU, a: r() * TAU, w: 0.5, da: 0, dr: 0, dy: 0,
    };
    if (flowers.length) {
      b.flower = i % flowers.length;
      const f = flowers[b.flower];
      b.tgt.set(f[0] + (r() - 0.5) * 1.6, f[1] + 1.2, f[2] + (r() - 0.5) * 1.6);
    } else b.tgt.set(20 + r() * 200, 6 + r() * 6, 20 + r() * 120);
    b.pos.copy(b.tgt);
    if (i % 2) {
      b.pos.x += (r() - 0.5) * 30;
      b.pos.z += (r() - 0.5) * 30;
      b.pos.y += r() * 5;
      b.mode = "fly";
      b.timer = 14;
      b.curve = (r() - 0.5) * 1.6;
    }
    g.rotation.y = r() * TAU;
    g.position.copy(b.pos);
    list.push(b);
  }
  const write = () => {
    for (let i = 0; i < list.length; i++) {
      const b = list[i];
      b.g.updateMatrixWorld(true);
      bodies.setMatrixAt(i, b.body.matrixWorld);
      wingsIM.setMatrixAt(i * 2, b.wings[0].matrixWorld);
      wingsIM.setMatrixAt(i * 2 + 1, b.wings[1].matrixWorld);
    }
    bodies.instanceMatrix.needsUpdate = true;
    wingsIM.instanceMatrix.needsUpdate = true;
  };
  write();
  return { list, write };
}

function stepButterfly(b, dt, t, lumi, flowers) {
  const { g, tilt, pos, vel, tgt } = b;
  b.calm -= dt;
  if (lumi && b.calm <= 0 && (b.mode === "fly" || b.mode === "land")) {
    const dx = pos.x - lumi.x, dz = pos.z - lumi.y, d = Math.hypot(dx, dz);
    if (d < 16) flee(b, dx, dz, d);
  }
  let wa = 0.5, tx = -0.25, tz = 0, bob = 0;
  if (b.mode === "land") {
    pos.lerp(tgt, Math.min(1, dt * 5));
    b.timer -= dt;
    g.rotation.y += Math.sin(t * 0.4 + b.ph) * dt * 0.3;
    b.a += dt * 1.6;
    wa = 0.25 + 1.1 * (0.5 + 0.5 * Math.sin(b.a));
    tx = 0;
    if (b.timer <= 0) {
      pickFlower(b, lumi, flowers);
      vel.set(0, 6, 0);
    }
  } else if (b.mode === "blown") {
    pos.addScaledVector(vel, dt);
    vel.multiplyScalar(Math.exp(-dt * 1.2));
    vel.y -= dt * 3;
    if (pos.y < 2) {
      pos.y = 2;
      vel.y = Math.abs(vel.y) * 0.4 + 1;
    }
    pos.x = clamp(pos.x, -5, 245);
    pos.z = clamp(pos.z, -5, 165);
    tilt.rotation.x += b.spin.x * dt;
    tilt.rotation.z += b.spin.z * dt;
    g.rotation.y += b.spin.y * dt;
    b.spin.multiplyScalar(Math.exp(-dt * 0.7));
    b.a += dt * 26;
    wa = 0.5 + 0.7 * Math.sin(b.a);
    b.timer -= dt;
    if (b.timer <= 0) {
      pickFlower(b, lumi, flowers);
      vel.multiplyScalar(0.3);
      b.calm = 1;
    }
  } else if (b.mode === "dance") {
    b.timer -= dt;
    const k = clamp(1 - b.timer / DANCE, 0, 1), cx = lumi ? lumi.x : tgt.x, cz = lumi ? lumi.y : tgt.z;
    b.da += dt * 2.8;
    const rad = b.dr + (6.5 + Math.sin(t * 3 + b.ph) - b.dr) * ease(Math.min(1, k * 2.5));
    const y = b.dy + (17 + (b.idx % 3) * 2.5 + Math.sin(k * TAU * 1.5 + b.ph) * 1.5 - b.dy) * ease(Math.min(1, k * 1.8));
    _v.set(cx + Math.cos(b.da) * rad, y, cz + Math.sin(b.da) * rad);
    pos.lerp(_v, Math.min(1, dt * 5));
    vel.set(-Math.sin(b.da) * 6, 0, Math.cos(b.da) * 6);
    turn(g, vel.x, vel.z, dt, 8);
    b.a += dt * b.fr * 1.5;
    const f = Math.sin(b.a);
    wa = 0.65 + 0.55 * f;
    bob = -f * 0.3;
    tz = 0.3;
    if (b.timer <= 0) {
      pickFlower(b, lumi, flowers);
      b.calm = 2.5;
    }
  } else {
    b.timer -= dt;
    _v.subVectors(tgt, pos);
    const d = _v.length(), fleeing = b.mode === "flee";
    if (d < 1.6 || b.timer <= 0) {
      if (!fleeing && b.flower >= 0) {
        b.mode = "land";
        b.timer = 2.5 + Math.random() * 4;
        vel.set(0, 0, 0);
      } else pickFlower(b, lumi, flowers);
    } else {
      _v.multiplyScalar(1 / d);
      const k = Math.min(1, d / 14) * b.curve, px = -_v.z, pz = _v.x;
      _v.x += px * k;
      _v.z += pz * k;
      _v.y += Math.sin(t * 1.7 + b.ph) * 0.25 * Math.min(1, d / 6);
      _v.normalize().multiplyScalar((fleeing ? 20 : 9) * Math.min(1, 0.3 + d / 7));
      vel.lerp(_v, Math.min(1, dt * ((fleeing ? 5 : 3) + 8 / Math.max(d, 1))));
    }
    pos.addScaledVector(vel, dt);
    if (pos.y < 2) pos.y = 2;
    turn(g, vel.x, vel.z, dt, 6);
    b.a += dt * b.fr * (fleeing ? 1.7 : 1);
    const f = Math.sin(b.a);
    wa = 0.65 + 0.55 * f;
    bob = -f * 0.35;
    tx = -0.25 - f * 0.08;
    tz = Math.sin(t * 1.1 + b.ph) * 0.15;
  }
  if (b.mode !== "blown") settle(tilt, tx, tz, Math.min(1, dt * 6));
  b.w += (wa - b.w) * Math.min(1, dt * 25);
  b.wings[0].rotation.z = -b.w;
  b.wings[1].rotation.z = b.w;
  g.position.set(pos.x, pos.y + bob, pos.z);
}

const DS = 0.5, ND = 4;
const DTINT = [0x2ed0c0, 0x3ad880].map((h) => new THREE.Color(h));

function pickDragon(out, from, pool) {
  for (let i = 0; i < 6; i++) {
    if (pool && Math.random() < 0.6) {
      const a = Math.random() * TAU, rr = Math.random() * (pool[2] + 8);
      out.set(pool[0] + Math.cos(a) * rr, 4 + Math.random() * 10, pool[1] + Math.sin(a) * rr);
    } else out.set(4 + Math.random() * 102, 4 + Math.random() * 10, 34 + Math.random() * 72);
    out.x = clamp(out.x, 2, 108);
    out.z = clamp(out.z, 32, 108);
    if (!from || out.distanceTo(from) > 10) break;
  }
  return out;
}

function makeDragonflies(root, pool, r) {
  const wingMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a8a9a, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
  const bodyGeo = merge([
    [geo(DS, (m) => {
      m.box(0, 0, -10, 1, 1, 9, (i, j, k) => (k % 2 ? 0xffffff : 0x6a6a6a));
      m.set(0, 1, -10, 0x6a6a6a);
      m.box(-1, 0, -1, 3, 2, 3, 0xffffff);
      m.box(-1, 0, 2, 3, 2, 1, 0xffffff);
      m.set(0, 0, 3, 0x6a6a6a);
    }, [0.5, 1, 0]), 1],
    [geo(DS, (m) => {
      m.box(-1, 0, 3, 1, 2, 1, 0x3a5aff);
      m.box(1, 0, 3, 1, 2, 1, 0x3a5aff);
    }, [0.5, 1, 0]), 0],
  ]);
  const wingGeo = topOnly(geo(DS, (m) => {
    for (let x = 0; x < 10; x++) {
      const c = x >= 7 ? 0x9ad0ff : x % 3 === 0 ? 0xc8ecff : 0xe8f8ff;
      m.set(x, 0, 0, c);
      if (x > 0 && x < 9) m.set(x, 0, -1, c);
    }
  }, [0, 0.5, 0], 0));
  const bodies = inst(bodyGeo, tintMat("kh-drag"), ND), wingsIM = inst(wingGeo, wingMat, ND * 4);
  root.add(bodies, wingsIM);
  const list = [];
  for (let i = 0; i < ND; i++) {
    const { g, tilt, kids } = rig(5), wings = kids.slice(1);
    bodies.setColorAt(i, DTINT[i % DTINT.length]);
    wings.forEach((w, k) => {
      const side = k < 2 ? -1 : 1, hind = k % 2;
      w.scale.x = side;
      w.position.set(side * 1.5 * DS, 1.05 * DS, hind ? -0.7 * DS : 0.9 * DS);
      w.rotation.y = side * (hind ? 0.3 : -0.12);
      w.userData.side = side;
      w.userData.ph = hind ? 1.6 : 0;
    });
    const d = {
      g, tilt, body: kids[0], wings, mode: "hover", pos: new THREE.Vector3(), at: new THREE.Vector3(), next: new THREE.Vector3(), from: new THREE.Vector3(),
      vel: new THREE.Vector3(), spin: new THREE.Vector3(), timer: 0.5 + r() * 1.5, dur: 1, ph: r() * TAU,
    };
    if (pool) d.at.set(pool[0] + (r() - 0.5) * pool[2], 5 + r() * 8, pool[1] + (r() - 0.5) * pool[2]);
    else d.at.set(10 + r() * 90, 5 + r() * 8, 40 + r() * 60);
    d.at.x = clamp(d.at.x, 2, 108);
    d.at.z = clamp(d.at.z, 32, 108);
    d.pos.copy(d.at);
    pickDragon(d.next, d.at, pool);
    g.position.copy(d.pos);
    list.push(d);
  }
  const write = () => {
    for (let i = 0; i < list.length; i++) {
      const d = list[i];
      d.g.updateMatrixWorld(true);
      bodies.setMatrixAt(i, d.body.matrixWorld);
      for (let k = 0; k < 4; k++) wingsIM.setMatrixAt(i * 4 + k, d.wings[k].matrixWorld);
    }
    bodies.instanceMatrix.needsUpdate = true;
    wingsIM.instanceMatrix.needsUpdate = true;
  };
  write();
  return { list, wingMat, write };
}

function stepDragon(d, dt, t, pool) {
  const { g, tilt, pos } = d;
  d.timer -= dt;
  let tx = 0;
  if (d.mode === "hover") {
    pos.set(d.at.x + Math.sin(t * 2.1 + d.ph) * 0.4, d.at.y + Math.sin(t * 3.3 + d.ph) * 0.6, d.at.z + Math.cos(t * 1.7 + d.ph) * 0.4);
    turn(g, d.next.x - d.at.x, d.next.z - d.at.z, dt, 3);
    if (d.timer <= 0) {
      d.mode = "dash";
      d.from.copy(pos);
      d.dur = 0.3 + d.from.distanceTo(d.next) / 110;
      d.timer = d.dur;
    }
  } else if (d.mode === "dash") {
    const k = clamp(1 - d.timer / d.dur, 0, 1), e = ease(k);
    pos.lerpVectors(d.from, d.next, e);
    pos.y += Math.sin(k * Math.PI) * 1.5;
    turn(g, d.next.x - d.from.x, d.next.z - d.from.z, dt, 18);
    tx = 0.3 * Math.sin(k * Math.PI);
    if (d.timer <= 0) {
      d.mode = "hover";
      d.at.copy(d.next);
      pickDragon(d.next, d.at, pool);
      d.timer = 0.8 + Math.random() * 2;
    }
  } else {
    pos.addScaledVector(d.vel, dt);
    d.vel.multiplyScalar(Math.exp(-dt * 1.4));
    d.vel.y -= dt * 3;
    if (pos.y < 2) {
      pos.y = 2;
      d.vel.y = Math.abs(d.vel.y) * 0.4 + 1;
    }
    pos.x = clamp(pos.x, -5, 245);
    pos.z = clamp(pos.z, -5, 165);
    tilt.rotation.x += d.spin.x * dt;
    tilt.rotation.z += d.spin.z * dt;
    g.rotation.y += d.spin.y * dt;
    d.spin.multiplyScalar(Math.exp(-dt * 0.7));
    if (d.timer <= 0) {
      d.mode = "dash";
      d.from.copy(pos);
      pickDragon(d.next, null, pool);
      d.dur = 0.6 + d.from.distanceTo(d.next) / 70;
      d.timer = d.dur;
    }
  }
  if (d.mode !== "blown") settle(tilt, tx, 0, Math.min(1, dt * 6));
  const amp = d.mode === "blown" ? 0.6 : 0.3;
  for (let i = 0; i < 4; i++) {
    const w = d.wings[i];
    w.rotation.z = w.userData.side * (0.12 + amp * Math.sin(t * 72 + w.userData.ph + d.ph));
  }
  g.position.copy(pos);
}

const F = { green: 0x5cc85a, lit: 0x9ae86a, dark: 0x2f7a3a, belly: 0xf4f0a8, eye: 0x1e1820, white: 0xffffff, blush: 0xff9aa8, mouth: 0x2a5a2a };
const FS = 0.42, NP = 5;

function makeFrogs(root, pool, r) {
  if (!pool) return null;
  const [px, pz, pr] = pool, WY = -1.5, sc = clamp(pr / 13, 0.5, 1.2);
  const padGeo = topOnly(geo(0.6, (m) => {
    for (let x = -5; x <= 4; x++)
      for (let z = -5; z <= 4; z++) {
        const cx = x + 0.5, cz = z + 0.5, rr = Math.hypot(cx, cz);
        if (rr > 5 || (cz > 0 && Math.abs(cx) < cz * 0.4)) continue;
        m.set(x, 0, z, rr > 4.2 ? 0x2e7a30 : (x + z) & 1 ? 0x5ab84a : 0x4aa83e);
      }
  }, [0, 0.5, 0], 0.08));
  const padIM = inst(padGeo, null, NP);
  padIM.receiveShadow = true;
  const lotus = mk(geo(0.5, (m) => {
    for (const [x, z] of [[-2, 0], [1, 0], [0, -2], [0, 1], [-1, -2], [-1, 1], [-2, -1], [1, -1]]) m.set(x, 0, z, 0xff9ac8);
    for (const [x, z] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) {
      m.set(x, 0, z, 0xffffff);
      m.set(x, 1, z, 0xffd84a);
    }
    m.set(-2, 1, -2, 0xff7ab0);
    m.set(1, 1, 1, 0xff7ab0);
    m.set(1, 1, -2, 0xff7ab0);
    m.set(-2, 1, 1, 0xff7ab0);
  }));
  lotus.scale.setScalar(sc);
  const pads = [];
  for (let i = 0; i < NP; i++) {
    const a = (i / NP) * TAU + r() * 0.6, rr = pr * (0.42 + r() * 0.18);
    pads.push({ x: px + Math.cos(a) * rr, y: WY + 0.1, z: pz + Math.sin(a) * rr, ry: r() * TAU, ph: r() * TAU, dip: 0, frog: null, lotus: i === NP - 1 });
  }
  lotus.rotation.y = pads[NP - 1].ry;
  const bodyGeo = geo(FS, (m) => {
    m.box(-3, 1, -3, 7, 3, 8, F.green);
    m.box(-2, 1, -2, 5, 1, 7, F.belly);
    m.box(-1, 4, -2, 3, 1, 5, F.lit);
    m.set(0, 4, 0, F.dark);
    m.set(-2, 3, -2, F.dark);
    m.set(2, 3, 1, F.dark);
    m.box(-2, 2, 4, 5, 1, 1, F.mouth);
    m.set(-3, 3, 4, F.blush);
    m.set(3, 3, 4, F.blush);
    m.box(-3, 0, 3, 2, 1, 2, F.dark);
    m.box(2, 0, 3, 2, 1, 2, F.dark);
    for (const x of [-3, 2]) {
      m.box(x, 4, 1, 2, 2, 1, F.green);
      m.box(x, 4, 2, 2, 2, 1, F.eye);
      m.set(x, 5, 2, F.white);
    }
    for (const x of [-4, 4]) {
      m.box(x, 0, -3, 1, 3, 3, F.green);
      m.box(x + (x < 0 ? -1 : 1), 0, -2, 1, 1, 3, F.dark);
    }
  }, [0.5, 0, 0]);
  const throatGeo = geo(FS, (m) => m.box(-1, 1, 5, 3, 1, 1, F.belly), [0.5, 1.5, 5]);
  const bodyIM = inst(bodyGeo, null, 2), throatIM = inst(throatGeo, null, 2);
  root.add(padIM, lotus, bodyIM, throatIM);
  const frogs = [0, 2].map((pi) => {
    const { g, tilt, kids } = rig(2);
    kids[1].position.set(0, 1.5 * FS, 5 * FS);
    g.scale.setScalar(sc);
    g.rotation.y = (r() - 0.5) * 1.4;
    const f = { g, tilt, body: kids[0], throat: kids[1], pad: pi, to: -1, mode: "idle", p: 0, timer: 3 + r() * 6, ry0: 0, ry1: 0, puff: 0, ribbit: 1 + r() * 4, land: 0 };
    pads[pi].frog = f;
    return f;
  });
  const update = (dt, t) => {
    for (let i = 0; i < NP; i++) {
      const pd = pads[i];
      pd.dip *= Math.exp(-dt * 4);
      pd.y = WY + 0.1 + Math.sin(t * 1.3 + pd.ph) * 0.06 - pd.dip;
      _o.position.set(pd.x, pd.y, pd.z);
      _o.rotation.set(0, pd.ry, 0);
      _o.scale.setScalar(sc);
      _o.updateMatrix();
      padIM.setMatrixAt(i, _o.matrix);
      if (pd.lotus) lotus.position.set(pd.x, pd.y + 0.3 * sc, pd.z);
    }
    padIM.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < frogs.length; i++) {
      const f = frogs[i], from = pads[f.pad];
      let hop = 0, x = from.x, z = from.z, y = from.y + 0.3 * sc;
      f.timer -= dt;
      if (f.mode === "idle") {
        if (f.timer <= 0) {
          let j = -1;
          for (let k = 0; k < 8 && j < 0; k++) {
            const c = Math.floor(Math.random() * NP);
            if (c !== f.pad && !pads[c].frog && !pads[c].lotus) j = c;
          }
          if (j < 0) f.timer = 2;
          else {
            f.to = j;
            f.mode = "turn";
            f.p = 0;
            f.ry0 = f.g.rotation.y;
            f.ry1 = f.ry0 + wrap(Math.atan2(pads[j].x - from.x, pads[j].z - from.z) - f.ry0);
            pads[j].frog = f;
          }
        }
        f.ribbit -= dt;
        if (f.ribbit <= 0 && f.mode === "idle") {
          f.puff = 0.7;
          f.ribbit = 2.5 + Math.random() * 5;
        }
      } else if (f.mode === "turn") {
        f.p = Math.min(1, f.p + dt / 0.35);
        f.g.rotation.y = f.ry0 + (f.ry1 - f.ry0) * ease(f.p);
        if (f.p >= 1) {
          f.mode = "hop";
          f.p = 0;
          from.dip = 0.2;
        }
      } else {
        f.p = Math.min(1, f.p + dt / 0.65);
        const to = pads[f.to];
        hop = Math.sin(f.p * Math.PI);
        x = from.x + (to.x - from.x) * f.p;
        z = from.z + (to.z - from.z) * f.p;
        y = from.y + (to.y - from.y) * f.p + 0.3 * sc + hop * 3.5 * sc;
        if (f.p >= 1) {
          from.frog = null;
          f.pad = f.to;
          f.to = -1;
          f.mode = "idle";
          f.timer = 4 + Math.random() * 6;
          f.land = 0.35;
          to.dip = 0.3;
        }
      }
      f.land = Math.max(0, f.land - dt);
      const sq = f.land > 0 ? Math.sin((f.land / 0.35) * Math.PI) * 0.12 : 0;
      f.g.position.set(x, y, z);
      f.tilt.rotation.x = hop > 0 ? -0.35 * Math.sin(f.p * TAU) : 0;
      f.tilt.scale.set(1 + sq * 0.6, 1 + hop * 0.08 - sq, 1 + sq * 0.6);
      f.puff = Math.max(0, f.puff - dt);
      const pf = f.puff > 0 ? Math.abs(Math.sin((1 - f.puff / 0.7) * TAU)) : 0;
      f.throat.scale.set(1 + pf * 0.6, 1 + pf * 1.1, 1 + pf * 1.3);
      f.g.updateMatrixWorld(true);
      bodyIM.setMatrixAt(i, f.body.matrixWorld);
      throatIM.setMatrixAt(i, f.throat.matrixWorld);
    }
    bodyIM.instanceMatrix.needsUpdate = true;
    throatIM.instanceMatrix.needsUpdate = true;
  };
  update(0, 0);
  return { update, frogs, pads };
}

const P = { red: 0xe0322a, lit: 0xf24c3a, dark: 0xb42422, yellow: 0xf6c834, yLit: 0xffe060, green: 0x3aa860, blue: 0x2a62d8, bLit: 0x3a86f0, bDark: 0x1c3e9a, face: 0xf6f2ea, beak: 0xf2e6cc, beakTip: 0x4a4044, jaw: 0x3a3034, ink: 0x1e1820, leg: 0x7a7280 };
const PS = 0.7, HEAD = [0, 9.2 * PS, 0.5 * PS], WING_AT = 3, WING_Y = 8.4, RUF = 1.2, SQ = 0.8, HOP = 0.4;

function makeParrot(root, perch) {
  const g = new THREE.Group(), hopper = new THREE.Group(), torso = new THREE.Group();
  g.add(hopper);
  hopper.add(torso);
  const body = part(PS, (m) => {
    for (let x = -4; x <= 3; x++)
      for (let y = 0; y <= 11; y++)
        for (let z = -4; z <= 4; z++) {
          if (!inEll(x, y, z, 0, 5.8, -0.2, 2.8, 4.4, 2.6)) continue;
          m.set(x, y, z, z >= 1 ? (y > 6 ? P.lit : P.red) : z <= -2 ? P.dark : y > 8 ? P.lit : P.red);
        }
    m.box(-2, 0, -1, 2, 1, 3, P.leg);
    m.box(0, 0, -1, 2, 1, 3, P.leg);
    m.set(-1, 1, 0, P.leg);
    m.set(0, 1, 0, P.leg);
  }, [0, 0, 0], true);
  torso.add(body);
  const eyeCells = [];
  const headGeo = geo(PS, (m) => {
    for (let x = -3; x <= 2; x++)
      for (let y = -1; y <= 5; y++)
        for (let z = -3; z <= 3; z++) {
          if (!inEll(x, y, z, 0, 2.0, 0.6, 2.6, 2.5, 2.6)) continue;
          const xc = Math.abs(x + 0.5);
          m.set(x, y, z, y >= 4 ? P.lit : z >= 1 && xc >= 1 && y >= 0 && y <= 3 ? P.face : P.red);
        }
    for (const side of [-1, 1])
      for (let k = 0; k <= 4; k++) {
        const x = side > 0 ? 3 - k : -4 + k;
        if (m.has(x, 2, 2)) {
          m.set(x, 2, 2, P.ink);
          eyeCells.push(x);
          break;
        }
      }
    m.box(-1, 1, 3, 2, 2, 1, P.beak);
    m.box(-1, 0, 4, 2, 3, 1, P.beak);
    m.box(-1, -1, 5, 2, 3, 1, P.beak);
    m.box(-1, -2, 5, 2, 1, 1, P.beakTip);
  });
  const head = new THREE.Group();
  head.add(mk(headGeo, null, false, true));
  const lidGeo = geo(PS, (m) => eyeCells.forEach((x) => m.set(x, 2, 2, P.face)), [0, 0, 0], 0);
  const lp = lidGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const cx = (lp.getX(i) < 0 ? Math.min(...eyeCells) + 0.5 : Math.max(...eyeCells) + 0.5) * PS, c = 2.5 * PS;
    lp.setXYZ(i, cx + (lp.getX(i) - cx) * 1.15, c + (lp.getY(i) - c) * 1.15, c + (lp.getZ(i) - c) * 1.15);
  }
  lidGeo.computeBoundingSphere();
  const lids = mk(lidGeo);
  lids.visible = false;
  head.add(lids);
  const jaw = part(PS, (m) => {
    m.box(-1, -1, 3, 2, 2, 1, P.jaw);
    m.box(-1, -1, 4, 2, 1, 1, P.jaw);
  }, [0, 0.6, 3.2]);
  head.add(jaw);
  head.position.set(HEAD[0], HEAD[1], HEAD[2]);
  torso.add(head);
  const wingGeo = geo(PS, (m) => {
    const rows = [[-2, 1, P.red], [-3, 1, P.red], [-3, 1, P.yLit], [-3, 1, P.yellow], [-4, 0, P.green], [-4, 0, P.blue], [-5, -1, P.bLit], [-5, -2, P.blue], [-6, -3, P.bDark]];
    rows.forEach(([z0, z1, c], i) => {
      for (let z = z0; z <= z1; z++) m.set(0, -i, z, c);
    });
  });
  const wingIM = inst(wingGeo, null, 2);
  wingIM.receiveShadow = true;
  torso.add(wingIM);
  const wings = [-1, 1].map((side) => {
    const p = new THREE.Object3D(), o = new THREE.Object3D();
    o.position.x = side > 0 ? 0 : -PS;
    p.add(o);
    p.position.set(side * WING_AT * PS, WING_Y * PS, -0.4 * PS);
    p.userData.side = side;
    p.userData.o = o;
    return p;
  });
  const tail = part(PS, (m) => {
    for (let i = 0; i <= 10; i++) {
      const y = 1 - i, z = -3 - Math.floor(i / 2), c = i < 2 ? P.red : i >= 9 ? P.bDark : i % 2 ? P.blue : P.bLit;
      for (let x = i < 5 ? -2 : -1; x <= (i < 5 ? 1 : 0); x++) {
        m.set(x, y, z, Math.abs(x + 0.5) > 1 && i > 1 ? P.bDark : c);
        m.set(x, y, z + 1, c);
      }
    }
  }, [0, 1.5, -2.5]);
  torso.add(tail);
  g.position.set(perch[0], perch[1], perch[2]);
  g.rotation.y = -0.38;
  root.add(g);
  const st = { hopT: -9, hopNext: 4 + Math.random() * 4, from: 0, to: 0, look: 0, lookTo: 0, tilt: 0, tiltTo: 0, lookNext: 1, blinkT: -9, blinkNext: 2, bobT: -9, bobNext: 3, ruffle: 0, squawk: 0, wa: -1, wp: -1 };
  const writeWings = (a, puff) => {
    if (Math.abs(a - st.wa) < 1e-4 && Math.abs(puff - st.wp) < 1e-4) return;
    st.wa = a;
    st.wp = puff;
    for (let i = 0; i < 2; i++) {
      const w = wings[i], s = w.userData.side;
      w.rotation.z = s * a;
      w.position.x = s * (WING_AT + puff * 3) * PS;
      w.position.y = WING_Y * PS * (1 + puff * 0.6);
      w.updateMatrixWorld(true);
      wingIM.setMatrixAt(i, w.userData.o.matrixWorld);
    }
    wingIM.instanceMatrix.needsUpdate = true;
  };
  writeWings(0.04, 0);
  const update = (dt, t, lumi) => {
    if (t >= st.hopNext) {
      st.hopT = t;
      st.from = hopper.rotation.y;
      st.to = clamp(st.from + (Math.random() - 0.5) * 0.9, -0.6, 0.6);
      st.hopNext = t + 5 + Math.random() * 6;
    }
    const hp = (t - st.hopT) / HOP, hop = hp >= 0 && hp < 1 ? Math.sin(hp * Math.PI) : 0;
    if (hp >= 0 && hp < 1) hopper.rotation.y = st.from + (st.to - st.from) * ease(hp);
    else if (hp >= 1 && hp < 2) hopper.rotation.y = st.to;
    hopper.position.y = hop * 1.4;
    const land = hp >= 1 && hp < 1.5 ? Math.sin((hp - 1) * 2 * Math.PI) * 0.08 : 0;
    st.ruffle = Math.max(0, st.ruffle - dt);
    st.squawk = Math.max(0, st.squawk - dt);
    const rf = st.ruffle > 0 ? Math.sin((1 - st.ruffle / RUF) * Math.PI) : 0;
    const sp = 1 - st.squawk / SQ, sq = st.squawk > 0 ? Math.sin(sp * Math.PI) : 0;
    const breath = Math.sin(t * 2.2) * 0.025, puff = rf * (0.16 + 0.05 * Math.sin(t * 34));
    body.scale.set(1 + breath + puff + land * 0.6, 1 - breath + puff * 0.6 - land, 1 + breath + puff + land * 0.6);
    torso.rotation.z = rf * Math.sin(t * 26) * 0.08;
    torso.rotation.x = sq * 0.18;
    let a = 0.04 + hop * (0.5 + 0.5 * Math.sin(t * 40));
    a = Math.max(a, rf * (0.3 + 1.2 * Math.abs(Math.sin(t * 24))), sq * 1.2);
    writeWings(a, puff);
    if (t >= st.lookNext) {
      if (lumi && Math.random() < 0.5 && Math.hypot(lumi.x - perch[0], lumi.y - perch[2]) < 110) st.lookTo = clamp(wrap(Math.atan2(lumi.x - perch[0], lumi.y - perch[2]) - g.rotation.y - hopper.rotation.y), -0.8, 0.8);
      else st.lookTo = (Math.random() - 0.5) * 1.4;
      st.tiltTo = Math.random() < 0.45 ? (Math.random() < 0.5 ? -1 : 1) * (0.2 + Math.random() * 0.2) : 0;
      st.lookNext = t + 0.9 + Math.random() * 1.8;
    }
    st.look += (st.lookTo - st.look) * Math.min(1, dt * 8);
    st.tilt += (st.tiltTo - st.tilt) * Math.min(1, dt * 6);
    if (t >= st.bobNext) {
      st.bobT = t;
      st.bobNext = t + 3 + Math.random() * 5;
    }
    const bp = (t - st.bobT) / 0.9, bob = bp >= 0 && bp < 1 ? Math.abs(Math.sin(bp * 3 * Math.PI)) : 0;
    head.rotation.y = st.look;
    head.rotation.z = st.tilt + rf * Math.sin(t * 30) * 0.12;
    head.rotation.x = bob * 0.25 - sq * 0.2;
    head.position.y = HEAD[1] * body.scale.y + bob * 0.45;
    head.position.z = HEAD[2] + sq * 0.9 + bob * 0.2;
    jaw.rotation.x = sq * 0.7 * (0.6 + 0.4 * Math.abs(Math.sin(sp * Math.PI * 3)));
    if (t >= st.blinkNext) {
      st.blinkT = t;
      st.blinkNext = t + (Math.random() < 0.2 ? 0.25 : 2 + Math.random() * 3.5);
    }
    lids.visible = t - st.blinkT < 0.12;
    tail.rotation.z = Math.sin(t * 1.3) * 0.07 + rf * Math.sin(t * 20) * 0.1;
    tail.rotation.x = Math.sin(t * 0.9) * 0.04 - hop * 0.25 + sq * 0.15 - rf * 0.1;
  };
  return {
    group: g,
    pos: new THREE.Vector3(perch[0], perch[1], perch[2]),
    update,
    ruffle() {
      st.ruffle = RUF;
    },
    squawk() {
      st.squawk = SQ;
    },
  };
}

function blow(o, fx, fz, d) {
  const s = Math.max(25, 52 - d * 0.4);
  o.mode = "blown";
  o.vel.set(fx * s + (Math.random() - 0.5) * 8, 4 + Math.random() * 5, fz * s + (Math.random() - 0.5) * 8);
  o.spin.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 20);
  o.timer = 2 + Math.random() * 0.8;
}

export function addCritters(root, { flowers = [], pool = null, perch = [224, 30, 46] } = {}) {
  const r = rng(731905);
  const flies = makeButterflies(root, flowers, r);
  const drag = makeDragonflies(root, pool, r);
  const frogs = makeFrogs(root, pool, r);
  const parrot = makeParrot(root, perch);
  let last = null;
  const front = (pos, lumi, fx, fz, range) => {
    const dx = pos.x - lumi.x, dz = pos.z - lumi.y, d = Math.hypot(dx, dz);
    return d < range && (d < 1 || (fx * dx + fz * dz) / d > 0.2) ? d : -1;
  };
  return {
    update(dt, t, lumi) {
      const d = Math.min(Math.max(dt, 0), 0.1);
      if (lumi) last = lumi;
      const L = lumi ?? last;
      for (let i = 0; i < flies.list.length; i++) stepButterfly(flies.list[i], d, t, L, flowers);
      flies.write();
      drag.wingMat.emissive.setHSL(0.5 + 0.08 * Math.sin(t * 1.7), 0.7, 0.2 + 0.06 * Math.sin(t * 5.3));
      drag.wingMat.opacity = 0.5 + 0.1 * Math.sin(t * 9);
      for (let i = 0; i < drag.list.length; i++) stepDragon(drag.list[i], d, t, pool);
      drag.write();
      if (frogs) frogs.update(d, t);
      parrot.update(d, t, L);
    },
    gust(lumi) {
      if (!lumi) return;
      const fl = Math.hypot(lumi.face.x, lumi.face.y) || 1, fx = lumi.face.x / fl, fz = lumi.face.y / fl;
      for (const b of flies.list) {
        const d = front(b.pos, lumi, fx, fz, 70);
        if (d >= 0) blow(b, fx, fz, d);
      }
      for (const o of drag.list) {
        const d = front(o.pos, lumi, fx, fz, 70);
        if (d >= 0) blow(o, fx, fz, d);
      }
      if (front(parrot.pos, lumi, fx, fz, 80) >= 0) parrot.ruffle();
    },
    grow(lumi) {
      if (!lumi) return;
      last = lumi;
      for (const b of flies.list) {
        const dx = b.pos.x - lumi.x, dz = b.pos.z - lumi.y, d = Math.hypot(dx, dz);
        if (d > 40) continue;
        b.mode = "dance";
        b.timer = DANCE;
        b.da = Math.atan2(dz, dx);
        b.dr = Math.max(2, d);
        b.dy = b.pos.y;
        b.calm = DANCE;
      }
    },
    parrot: { group: parrot.group, ruffle: parrot.ruffle, squawk: parrot.squawk },
  };
}
