import * as THREE from "three";
import { rng, pick, wind, makeCollider } from "../../kit.js";
import { C } from "./palette.js";
import { P, TOWER, TINY, WALLG, GEARS, GEAR_Z, TREAD, LEVER, VINEPOT, PIT, HALL, PEND, LIFT, BELLS, CLOCK, inTiny } from "./layout.js";
import { buildGround } from "./ground.js";
import { buildTower } from "./tower.js";
import { buildMachine } from "./machine.js";
import { buildProps } from "./props.js";
import { pigeonGeo } from "./shapes.js";
import { pool } from "./particles.js";
import { shadowProxy } from "./vox.js";

const LIFT_T = 9;
const HANDS = ["hour", "minute"];
const PERCH = [[PEND.x - 2, 0, PEND.z + 0.5], [PEND.x + 3, 0, PEND.z - 0.5], [HALL.x0 + 8, HALL.beam + 7, HALL.z], [HALL.x1 - 12, HALL.beam + 7, HALL.z + 1]];
const ROOF = [[TOWER.x1 - 4, 66, TOWER.z1 + 1], [TOWER.x1 - 10, 66, TOWER.z1 + 1.5], [HALL.x0 + 2, HALL.beam + 7, HALL.z - 2], [TOWER.x1 - 16, 66, TOWER.z1 + 1]];

function liftY(tc) {
  if (tc < 3.6) return 0;
  if (tc < 5.1) { const k = (tc - 3.6) / 1.5; return LIFT.top * (k * k * (3 - 2 * k)); }
  if (tc < 7.5) return LIFT.top;
  const k = (tc - 7.5) / 1.5;
  return LIFT.top * (1 - k * k * (3 - 2 * k));
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1507);
  const uTime = { value: 0 };

  const ground = buildGround(r);
  const tower = buildTower(r);
  const mach = buildMachine(r, uTime);
  const props = buildProps(r);
  root.add(ground.mesh, tower.big, tower.glow, tower.flags, tower.tinyMesh, tower.boardMesh, tower.key, tower.hour, tower.minute, tower.hourKnob, tower.minuteKnob, tower.doorL, tower.doorR, tower.bird, ...tower.facade, tower.vane);
  root.add(mach.frame, mach.glowMesh, mach.sproutMesh, ...mach.gears, mach.treadGroup, mach.lever, mach.leverLamp, mach.pendulum, mach.platform, ...mach.bells, mach.vine, mach.bubble);
  mach.bigGear.rotation.order = "YXZ";
  root.add(props.main, props.glow, props.plants, props.canopy, props.yarn, props.bunt);

  root.add(shadowProxy([...tower.vox, ...mach.vox, ...props.vox], 2));

  const pigeons = new THREE.InstancedMesh(pigeonGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x18141c }), 4);
  pigeons.frustumCulled = false;
  pigeons.castShadow = false;
  root.add(pigeons);

  const clockLight = new THREE.PointLight(0xffc878, 0, 140, 1.4);
  clockLight.position.set(CLOCK.x, CLOCK.y + 4, CLOCK.z + 16);
  root.add(clockLight);

  const glowW = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glowW.color.setScalar(2.2);
  const fx = {
    spark: pool(root, 100, glowW, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
    puff: pool(root, 50, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x403028 }), { grow: 1.4, drag: 0.94, spin: 0.6, fadeIn: 0.1 }),
    bit: pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 30, drag: 0.98, spin: 6, fadeIn: 0.02 }),
  };

  const state = {
    yarn: { x: P.YARN[0], y: P.YARN[2], z: P.YARN[1], roll: 0, where: "shelf" },
    birds: 0, birdHop: 0,
    pend: { amp: 0, phase: 0, latched: false, idle: 0, kick: 0 },
    lift: { y: 0, tc: 0 },
    small: { where: "shelf", x: LIFT.x, y: LIFT.top + 1 + GEARS[3].r, z: LIFT.shelfZ - 2 },
    big: { where: "pit", x: PIT.x, y: -PIT.d + 1.5, z: PIT.z, flat: 1, spin: 0, roll: 0 },
    bub: { on: 0, x: PIT.x, y: 0, z: PIT.z, t: 0 },
    gearIn: [0, 0, 0, 0], placed: [false, true, true, false], meshed: 0, wob: [0, 0, 0, 0],
    belt: 0, lever: 0, tread: 0, treadSpin: 0, run: 0, ang: 0,
    reveal: 0, key: "table",
    hand: { hour: 0, minute: 3 }, handA: { hour: 0, minute: 3 },
    knob: { hour: 0, minute: 0 },
    bellSwing: [0, 0, 0, 0], bellLit: [0, 0, 0, 0],
    doors: 0, rattle: 0, cuckoo: 0, sing: 0, finale: 0, vane: 0, vaneV: 0,
  };

  const obstacles = [
    { box: [TOWER.x0 - 2, 0, TOWER.x1 + 2, TOWER.z1 + 2] },
    { box: [P.HOUR[0] - 3, 27, P.HOUR[0] + 3, 32] }, { box: [P.MINUTE[0] - 3, 27, P.MINUTE[0] + 3, 32] },
    { box: [TINY.x0 - 1, TINY.z0 - 4, TINY.x1 + 1, TINY.z0 + 2.5] },
    { box: [TINY.x0 - 1, TINY.z0, TINY.x0 + 2.5, TINY.z1] }, { box: [TINY.x1 - 2.5, TINY.z0, TINY.x1 + 1, TINY.z1] },
    { box: [TINY.x0 - 1, TINY.z1 - 3, TINY.gap0, TINY.z1 + 0.5] }, { box: [TINY.gap1, TINY.z1 - 3, TINY.x1 + 1, TINY.z1 + 0.5] },
    { box: [WALLG.x0, 0, WALLG.x1, WALLG.z1 + 1] },
    { box: [TREAD.x - TREAD.r - 1, TREAD.z - 7, TREAD.x + TREAD.r + 1, TREAD.z + 6] },
    { box: [HALL.x0, HALL.z - 5, HALL.x1, HALL.z + 5] },
    { box: [BELLS.xs[0] - 11, BELLS.z - 3, BELLS.xs[0] - 8, BELLS.z + 2] }, { box: [BELLS.xs[3] + 8, BELLS.z - 3, BELLS.xs[3] + 12, BELLS.z + 2] },
    { box: [P.YARN[0] - 7, P.YARN[1] - 4, P.YARN[0] + 7, P.YARN[1] + 3] },
    { x: P.TOCK[0], z: P.TOCK[1], r: 3 }, { x: P.TREE[0], z: P.TREE[1], r: 3 }, { x: P.SUNDIAL[0], z: P.SUNDIAL[1], r: 4 },
    ...P.LAMPS.map(([x, z]) => ({ x, z, r: 2 })),
  ];
  const gate = { box: [TINY.gap0 - 1, TINY.z1 - 3, TINY.gap1 + 1, TINY.z1 + 0.5], off: false };
  obstacles.push(gate);
  const solid = makeCollider(obstacles);
  const collide = (p, radius = 5) => {
    gate.off = radius < 3 || !!p.small;
    solid(p, radius);
  };

  const objects = {
    yarn: props.yarn, pendulum: mach.pendulum, platform: mach.platform,
    gear1: mach.gears[0], gear2: mach.gears[1], gear3: mach.gears[2], gear4: mach.gears[3],
    bigGear: mach.bigGear, tiny: tower.tinyMesh, board: tower.boardMesh, key: tower.key,
    tread: mach.treadGroup, lever: mach.lever, hourKnob: tower.hourKnob, minuteKnob: tower.minuteKnob,
    bell0: mach.bells[0], bell1: mach.bells[1], bell2: mach.bells[2], bell3: mach.bells[3],
    clock: tower.minute, sundial: null, beetle: null,
  };

  const S = state;
  const interact = [
    { tag: "yarn", x: P.YARN[0], y: P.YARN[1] + 10, r: 12 },
    { tag: "pendulum", x: PEND.x, y: HALL.z + 14, r: 18 },
    { tag: "platform", x: LIFT.x, y: LIFT.z + 10, r: 12 },
    ...GEARS.map((g, i) => ({ tag: `gear${i + 1}`, x: Math.round(g.x), y: 25, r: 7 })),
    { tag: "bigGear", get x() { return S.big.where === "wall" ? -999 : S.big.where === "pit" || S.big.where === "bubble" ? PIT.x : S.big.x; }, get y() { return S.big.where === "pit" || S.big.where === "bubble" ? PIT.z + 4 : S.big.z + 6; }, r: 15 },
    { tag: "tiny", x: (TINY.gap0 + TINY.gap1) / 2, y: TINY.z1 + 6, r: 10 },
    { tag: "board", x: P.BOARD[0], y: P.BOARD[1] + 6, r: 7 },
    { tag: "key", get x() { return S.key === "table" ? P.KEY[0] : -999; }, y: P.KEY[1] + 3, r: 6 },
    { tag: "tread", x: TREAD.x, y: TREAD.z + 12, r: 11 },
    { tag: "lever", x: LEVER.x1 - 4, y: LEVER.z + 6, r: 10 },
    { tag: "hourKnob", x: P.HOUR[0], y: 40, r: 9 },
    { tag: "minuteKnob", x: P.MINUTE[0], y: 40, r: 9 },
    { tag: "clock", x: CLOCK.x, y: 42, r: 9 },
    ...BELLS.xs.map((x, i) => ({ tag: `bell${i}`, x, y: BELLS.z + 10, r: 7 })),
    { tag: "sundial", x: P.SUNDIAL[0], y: P.SUNDIAL[1] + 6, r: 10 },
  ];

  const o = new THREE.Object3D(), va = new THREE.Vector3();
  const vineA = new THREE.Vector3(TREAD.x, TREAD.y, TREAD.z - 7), vineB = new THREE.Vector3(GEARS[0].x, GEARS[0].y, GEAR_Z + 1.6);
  const VN = 96, vdir = new THREE.Vector3().subVectors(vineB, vineA), vlen = vdir.length(), vn = new THREE.Vector3(-vdir.y, vdir.x, 0).normalize();
  vdir.normalize();
  let sparkCd = 0, lastBelt = -1;

  function placeVine(t) {
    const n = Math.floor(S.belt * VN);
    mach.vine.count = n;
    if (n === 0) return;
    const shift = S.ang * 0.6;
    for (let i = 0; i < n; i++) {
      let u = (i / VN + (S.run > 0 ? shift : 0)) % 1;
      if (u < 0) u += 1;
      const side = u < 0.5 ? 1 : -1, w = u < 0.5 ? u * 2 : (1 - u) * 2, rad = side > 0 ? 3.6 + w * 1.4 : 3.2 + w * 1.6;
      va.copy(vineA).addScaledVector(vdir, w * vlen).addScaledVector(vn, side * rad);
      const leaf = i % 5 === 0 || i % 7 === 3;
      o.position.copy(va);
      o.rotation.set(i * 0.7, i * 1.3, t * 0.3 * (leaf ? 1 : 0));
      const grow = Math.min(1, (S.belt * VN - i) / 6);
      o.scale.setScalar((leaf ? 1.5 : 1.05) * grow);
      o.updateMatrix();
      mach.vine.setMatrixAt(i, o.matrix);
    }
    mach.vine.instanceMatrix.needsUpdate = true;
  }

  function placeBirds(t) {
    const k = S.birds;
    pigeons.count = 4;
    for (let i = 0; i < 4; i++) {
      const a = PERCH[i], b = ROOF[i];
      let ax = a[0], ay = a[1], az = a[2];
      if (i < 2) {
        const ang = S.pend.amp * Math.sin(S.pend.phase);
        ax = PEND.x + Math.sin(ang) * (PEND.len - 11) + (a[0] - PEND.x);
        ay = PEND.y - Math.cos(ang) * (PEND.len - 11) + 0.6;
      }
      const kk = Math.min(1, Math.max(0, k * 1.4 - i * 0.12)), e = kk * kk * (3 - 2 * kk);
      const x = ax + (b[0] - ax) * e, y = ay + (b[1] - ay) * e + Math.sin(e * Math.PI) * 24, z = az + (b[2] - az) * e;
      const flying = kk > 0.02 && kk < 0.98;
      o.position.set(x, y + (flying ? 0 : Math.abs(Math.sin(t * 2 + i * 1.7)) * 0.3 * S.birdHop), z);
      o.rotation.set(0, flying ? (b[0] > ax ? 0 : Math.PI) : (i & 1 ? 0.5 : 2.6) + Math.sin(t * 0.6 + i) * 0.5, 0);
      const flap = flying ? 0.5 + Math.abs(Math.sin(t * 18 + i)) * 0.7 : 1;
      o.scale.set(1, flap, 1);
      o.updateMatrix();
      pigeons.setMatrixAt(i, o.matrix);
    }
    pigeons.instanceMatrix.needsUpdate = true;
  }

  function placeGears(t, dt) {
    const run = S.run, a = S.ang;
    for (let i = 0; i < 4; i++) {
      const g = GEARS[i], grp = mach.gears[i], spin = grp.userData.spin;
      S.wob[i] = Math.max(0, S.wob[i] - dt * 1.5);
      const atWall = S.placed[i];
      if (i === 0 && !atWall) continue;
      if (i === 3 && !atWall) continue;
      const out = 1 - S.gearIn[i];
      grp.position.set(g.x, g.y, GEAR_Z + out * 3.5);
      grp.rotation.set(0, out * 0.18 + Math.sin(t * 9) * 0.04 * S.wob[i], Math.sin(t * 11) * 0.05 * S.wob[i]);
      const ratio = GEARS[0].r / g.r * (i % 2 ? -1 : 1);
      spin.rotation.z = i < S.meshed || run > 0 ? a * ratio + (i % 2 ? Math.PI / g.teeth : 0) : spin.rotation.z + S.wob[i] * dt * 3;
    }
    const B = S.big, bg = mach.bigGear;
    if (!S.placed[0]) {
      bg.position.set(B.x, B.y, B.z);
      bg.rotation.set(-Math.PI / 2 * B.flat, B.spin, 0);
      bg.userData.spin.rotation.z = B.roll;
    }
    const sm = S.small, sg = mach.gears[3];
    if (!S.placed[3]) {
      sg.position.set(sm.x, sm.y, sm.z);
      sg.rotation.set(0, sm.where === "pebble" ? Math.sin(t * 6) * 0.2 : 0.3, 0);
      sg.userData.spin.rotation.z += dt * (sm.where === "shelf" ? 0.3 : 0);
    }
  }

  function update(dt, t, lumi) {
    wind.value = t;
    uTime.value = t;
    const p = S.pend;
    const T = 2.8, w = (Math.PI * 2) / T;
    p.phase += dt * w;
    if (p.phase > Math.PI * 2) p.phase -= Math.PI * 2;
    if (!p.latched) {
      p.idle += dt;
      if (p.idle > 7 && p.amp > 0) p.amp = Math.max(0, p.amp - dt * 0.03);
    } else p.amp += (0.38 - p.amp) * Math.min(1, dt * 0.8);
    p.kick = Math.max(0, p.kick - dt * 2);
    const ang = p.amp * Math.sin(p.phase);
    mach.pendulum.rotation.z = ang;
    const win = !p.latched && S.birds >= 1 && (p.amp < 0.03 || Math.abs(Math.sin(p.phase)) > 0.62);
    const gl = win ? 0.55 + 0.25 * Math.sin(t * 10) : p.latched ? 0.12 + 0.08 * Math.sin(t * 3) : 0;
    mach.bobMat.emissive.setRGB(gl, gl * 0.7, gl * 0.2);

    const L = S.lift;
    if (p.latched) L.tc = (L.tc + dt) % LIFT_T;
    L.y = p.latched ? liftY(L.tc) : 0;
    mach.platform.position.y = L.y;
    const down = L.y < 0.5 && L.tc < 3.6;
    mach.liftLampMat.color.setRGB(down ? 0.3 : 1.6, down ? 1.8 : 0.7, down ? 0.4 : 0.2);

    const Y = S.yarn;
    props.yarn.position.set(Y.x, Y.y, Y.z);
    props.yarn.rotation.set(Y.roll * 0.4, 0, -Y.roll);

    placeBirds(t);
    S.birdHop = 1;

    S.treadSpin += ((S.tread > 0 ? 2.4 : 0) - S.treadSpin) * Math.min(1, dt * 2);
    mach.treadGroup.rotation.z -= S.treadSpin * dt * 0.7 + (S.run > 0 ? dt * 0.5 * S.run : 0);
    mach.lever.rotation.z = 0.18 - S.lever * 0.32;
    mach.leverLampMat.color.setRGB(S.lever > 0.5 ? 0.3 : 1.7, S.lever > 0.5 ? 1.8 : 0.35, 0.3);
    S.ang += dt * (S.run * 0.9 + S.treadSpin * 0.25 * (S.meshed >= 4 && S.belt >= 1 ? 1 : 0));
    placeGears(t, dt);
    if (S.belt !== lastBelt || S.run > 0) {
      lastBelt = S.belt;
      placeVine(t);
    }

    const bb = S.bub;
    mach.bubble.visible = bb.on > 0.01;
    if (mach.bubble.visible) {
      mach.bubble.position.set(bb.x, bb.y, bb.z);
      const ww = Math.sin(t * 4.1) * 0.03, sc = 15 * bb.on;
      mach.bubble.scale.set(sc * (1 + ww), sc * (1 - ww), sc * (1 + ww));
    }

    for (let hk = 0; hk < 2; hk++) {
      const k = HANDS[hk];
      const target = S.hand[k];
      let cur = S.handA[k];
      let d = target - cur;
      while (d < 0) d += 4;
      if (d > 0.001) cur += Math.min(d, dt * 2.5);
      S.handA[k] = cur % 4;
    }
    const wiggle = S.run > 0.5 ? Math.sin(t * Math.PI * 2 / 1.4) * 0.012 : 0;
    tower.hour.rotation.z = -S.handA.hour * Math.PI / 2;
    tower.minute.rotation.z = -S.handA.minute * Math.PI / 2 + wiggle;
    tower.hourKnob.userData.wheel.rotation.z = S.knob.hour;
    tower.minuteKnob.userData.wheel.rotation.z = S.knob.minute;
    for (const f of tower.facade) f.rotation.z += dt * (0.05 + S.run * 0.8) * (f.position.x > 120 ? -1 : 1);

    tower.boardMat.color.setScalar(0.1 + S.reveal * 1.5 * (0.94 + 0.06 * Math.sin(t * 6)));
    tower.key.visible = S.key === "table";
    tower.key.rotation.y = Math.sin(t * 1.5) * 0.3;
    tower.key.position.y = 5.6 + Math.sin(t * 2) * 0.3 * S.reveal;
    tower.keyMat.emissive.setRGB(0.2 + 0.3 * S.reveal * (0.5 + 0.5 * Math.sin(t * 4)), 0.14 + 0.2 * S.reveal, 0);

    const rat = S.rattle > 0 ? Math.sin(t * 40) * 0.08 * S.rattle : 0;
    S.rattle = Math.max(0, S.rattle - dt * 0.8);
    tower.doorL.rotation.y = -S.doors * 1.9 + rat;
    tower.doorR.rotation.y = S.doors * 1.9 - rat;
    const cu = S.cuckoo, sing = S.sing;
    tower.bird.position.set(120, 68 + Math.abs(Math.sin(t * 9)) * 0.6 * sing, 21 + cu * 10);
    tower.bird.rotation.set(-Math.abs(Math.sin(t * 9)) * 0.25 * sing, Math.sin(t * 1.7) * 0.3 * cu, 0);
    tower.bird.visible = cu > 0.01 || S.doors > 0.05;
    S.vaneV *= Math.pow(0.4, dt);
    S.vane += dt * (0.3 * Math.sin(t * 0.2) + S.vaneV);
    tower.vane.rotation.y = S.vane;

    for (let i = 0; i < 4; i++) {
      const b = mach.bells[i];
      S.bellSwing[i] = Math.max(0, S.bellSwing[i] - dt * 0.7);
      S.bellLit[i] = Math.max(0, S.bellLit[i] - dt * 1.2);
      b.rotation.z = Math.sin(t * 7 + i) * 0.35 * S.bellSwing[i];
      const l = S.bellLit[i] + S.finale * 0.3 * (0.5 + 0.5 * Math.sin(t * 4 + i));
      b.userData.mat.emissive.setRGB(0.7 * l, 0.5 * l, 0.15 * l);
    }

    tower.glowMat.color.setScalar(1 + 0.05 * Math.sin(t * 2.1) + 0.4 * S.finale);
    props.glowMat.color.setScalar(0.95 + 0.08 * Math.sin(t * 2.7) + 0.5 * S.finale);
    clockLight.intensity = 60 * S.run + 260 * S.finale + 120 * S.sing;
    props.bunt.rotation.x = Math.sin(t * 1.1) * 0.004;

    sparkCd -= dt;
    if (sparkCd < 0) {
      sparkCd = 0.1;
      if (S.reveal > 0.5 && S.key === "table" && r() < 0.4) fx.spark.emit(P.KEY[0] + (r() - 0.5) * 3, 6, P.KEY[1] + (r() - 0.5) * 2, 0, 3, 0, 0.3, 0.8, C.brassLit);
      if (S.belt <= 0 && r() < 0.3) fx.spark.emit(VINEPOT[0] + (r() - 0.5) * 6, 7 + r() * 3, VINEPOT[1] + (r() - 0.5) * 4, 0, 3, 0, 0.3, 0.9, C.ivyHi[1]);
      if (S.big.where === "pit" && r() < 0.25) fx.spark.emit(PIT.x + (r() - 0.5) * 16, -8, PIT.z + (r() - 0.5) * 16, 0, 8, 0, 0.35, 1, C.brassLit);
      if (S.small.where === "shelf" && r() < 0.3) fx.spark.emit(LIFT.x + (r() - 0.5) * 8, LIFT.top + 8 + r() * 6, LIFT.shelfZ - 2, 0, 2, 0, 0.3, 0.8, C.brassLit);
      if (S.run > 0.5 && r() < 0.35) {
        const g = GEARS[Math.floor(r() * 4)];
        fx.spark.emit(g.x + (r() - 0.5) * g.r, g.y + g.r * 0.7, GEAR_Z + 2, (r() - 0.5) * 6, 4, 3, 0.25, 0.5, 0xffe8a0);
      }
      if (S.finale > 0.2) for (let i = 0; i < 2; i++) fx.spark.emit(20 + r() * 200, 10 + r() * 60, 20 + r() * 130, (r() - 0.5) * 4, 4 + r() * 4, (r() - 0.5) * 4, 0.7 + r() * 0.5, 1.6, pick([C.yellow, C.pink, C.moonSym, C.green, 0xffffff], r()));
    }
    fx.spark.update(dt);
    fx.puff.update(dt);
    fx.bit.update(dt);
  }

  const pendWindow = () => S.pend.amp < 0.03 || Math.abs(Math.sin(S.pend.phase)) > 0.62;
  const liftDown = () => S.lift.y < 0.5 && S.lift.tc < 3.6;
  const liftSoon = () => S.lift.tc > 8.2;

  return {
    root, state, objects, interact, update, collide, fx, mach, tower, props, pendWindow, liftDown, liftSoon, inTiny,
    points: { ...P, PIT, LIFT, TREAD, LEVER, GEARS, BELLS, CLOCK, TINY, VINEPOT, PEND, HALL },
  };
}
