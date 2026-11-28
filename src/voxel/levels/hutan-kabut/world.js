import * as THREE from "three";
import { VoxelModel, rng, windMaterial, makeCollider, solidMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { buildGround, buildLitter, groundY } from "./ground.js";
import { buildFlora } from "./flora.js";
import { buildSign, buildLog, buildWell, buildWhirlPost, rotorModel, hubModel, buildChimeFrame, tubeModel, catcherModel, doorModel, keyModel, hedgehogModel, moundModel } from "./props.js";
import { createFog } from "./fog.js";
import { createLeaves } from "./leaves.js";
import { pool } from "./particles.js";
import { P, TREES, TOADS, BUSHES } from "./layout.js";

const TUBE_X = [-5.5, -1.8, 1.9], TUBE_LEN = [8, 10, 7], CATCH_X = 5.6;

const flatMesh = (model, mat) => {
  const m = new THREE.Mesh(model.geometry(0), mat);
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
};

const centered = (model, mat, shadow = true) => {
  const g = model.geometry();
  const m = new THREE.Mesh(g, mat ?? solidMaterial());
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(2024);

  const ground = buildGround(r).mesh();
  ground.castShadow = false;
  root.add(ground);

  const avoid = [[P.TREE[0], P.TREE[1], 20], [P.LOG[0], P.LOG[1], 14], [P.WELL[0], P.WELL[1], 9], [P.SIGN[0], P.SIGN[1], 4], [P.PILE_H[0], P.PILE_H[1], 10], [P.PILE_K[0], P.PILE_K[1], 10]];
  const blocked = (x, z) => avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar);
  const flora = buildFlora(r), m = flora.m;
  const lit = buildLitter(r, blocked);
  for (const [k, c] of lit.cells) m.cells.set(k, c);
  buildSign(m, r);
  buildLog(m, r);
  buildWell(m, r);
  buildChimeFrame(m, r);
  for (const w of P.WH) buildWhirlPost(m, r, w);
  root.add(m.mesh());

  const canopy = flora.can.mesh(windMaterial(0.0028, 10));
  root.add(canopy);
  const warmMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  root.add(flatMesh(flora.glow, warmMat));
  const tufts = new THREE.Mesh(flora.tufts.geometry(), windMaterial(0.07, 0));
  root.add(tufts);

  const lampMat = [new THREE.MeshBasicMaterial({ vertexColors: true }), new THREE.MeshBasicMaterial({ vertexColors: true })];
  const caps = [flatMesh(flora.cap1, lampMat[0]), flatMesh(flora.cap2, lampMat[1])];
  root.add(...caps);
  const lampAt = [P.MUSH1, P.MUSH2].map(([x, z]) => new THREE.Vector3(x, groundY(x, z) + 14, z));
  const lampLight = lampAt.map((p) => {
    const l = new THREE.PointLight(0x7affd0, 0, 85, 1.6);
    l.position.copy(p);
    root.add(l);
    return l;
  });

  const whirls = P.WH.map(([x, z], i) => {
    const g = new THREE.Group();
    g.position.set(x + 0.5, groundY(x, z) + 15.8, z + 1.6);
    const rotor = new THREE.Group(), rm = centered(rotorModel(C.whirl[i]), undefined, false);
    rm.position.set(-0.375, -0.375, 0);
    rotor.add(rm);
    const hm = new THREE.MeshBasicMaterial({ color: C.whirl[i][0] }), hub = flatMesh(hubModel(), hm);
    hub.position.set(-0.75, -0.75, -0.4);
    hub.material.color.setHex(C.whirl[i][0]);
    rotor.add(hub);
    g.add(rotor);
    root.add(g);
    return { g, rotor, hm, base: new THREE.Color(C.whirl[i][0]), speed: 0, target: 0, angle: i, glow: 0 };
  });

  const chime = new THREE.Group(), cy0 = groundY(P.CHIMES[0], P.CHIMES[1]);
  chime.position.set(P.CHIMES[0] + 0.5, cy0 + 24, P.CHIMES[1] + 0.5);
  root.add(chime);
  const tubes = TUBE_X.map((ox, i) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
    const piv = new THREE.Group(), mm = centered(tubeModel(C.whirl[i][0], TUBE_LEN[i]), mat, false);
    mm.position.set(-0.8, 0, -0.8);
    piv.position.x = ox;
    piv.add(mm);
    chime.add(piv);
    return { piv, mat, amp: 0, flash: 0, col: new THREE.Color(C.whirl[i][0]) };
  });
  const catcher = new THREE.Group();
  catcher.position.x = CATCH_X;
  const cm = centered(catcherModel(), undefined, false);
  cm.position.set(-0.4, 0, -0.4);
  catcher.add(cm);
  chime.add(catcher);

  const doorZ = 33, dy = groundY(P.TREE[0], P.TREE[1]) + 8;
  const door = new THREE.Group();
  door.position.set(P.TREE[0] - 7, dy, doorZ);
  const dm = centered(doorModel(r));
  door.add(dm);
  const lockRotor = new THREE.Group(), lr = centered(rotorModel([C.gold[1], C.white], 0.45), undefined, false);
  lr.position.set(-0.22, -0.22, 0);
  lockRotor.add(lr);
  lockRotor.position.set(7.5, 4.6, 2.4);
  door.add(lockRotor);
  root.add(door);
  const doorLight = new THREE.PointLight(0xffb060, 0, 70, 1.5);
  doorLight.position.set(P.TREE[0], dy, doorZ - 6);
  root.add(doorLight);

  const keyG = new THREE.Group(), km = centered(keyModel(), undefined, false);
  km.position.set(-1.5, -0.25, -0.25);
  keyG.add(km);
  root.add(keyG);

  const mound = [P.PILE_H, P.PILE_K].map(([x, z], i) => {
    const g = new THREE.Group(), mm = centered(moundModel(rng(70 + i)), undefined, true);
    mm.position.set(-0.5, 0, -0.5);
    g.add(mm);
    g.position.set(x, groundY(x, z), z);
    root.add(g);
    return g;
  });
  const hog = new THREE.Group(), hm = centered(hedgehogModel(r), undefined, false);
  hog.add(hm);
  hog.position.set(P.PILE_H[0], groundY(P.PILE_H[0], P.PILE_H[1]) + 0.2, P.PILE_H[1]);
  hog.rotation.y = 0.5;
  root.add(hog);

  const fog = createFog(root, r);
  const spots = [...TREES.map(([x, z, h, rad]) => [x, h + 8, z, rad * 2]), [P.TREE[0], 66, P.TREE[1] + 6, 26], [P.TREE[0] - 22, 56, P.TREE[1] + 4, 16], [P.TREE[0] + 24, 54, P.TREE[1] + 4, 16]];
  const leaves = createLeaves(root, r, [{ x: P.PILE_H[0], z: P.PILE_H[1], rad: 8, h: 5 }, { x: P.PILE_K[0], z: P.PILE_K[1], rad: 8, h: 5 }], spots);

  const fx = {
    glint: pool(root, 70, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -3, drag: 0.98, spin: 4 }),
    dust: pool(root, 50, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 40, drag: 0.95, spin: 5 }),
  };
  fx.glint.mesh.material.color.setScalar(2.6);

  const state = {
    lamp: [0, 0], whirls, tubes, door: 0, lock: 0, inner: 0, mound: [1, 1], keyAt: { x: P.PILE_K[0], y: groundY(P.PILE_K[0], P.PILE_K[1]) + 0.1, z: P.PILE_K[1] }, keyShown: false, keyHeld: false, keyGone: false,
    hog: 0, hogT: 0, finale: 0, lost: true, bump: 0, glowK: 0, actors: null,
  };

  const DEEP = { x: P.DEEP[0], z: P.DEEP[1], r: 27 };
  const obstacles = [
    { x: P.TREE[0], z: P.TREE[1], r: 15 }, DEEP, { x: P.TREE[0] - 20, z: P.TREE[1] + 19, r: 2 }, { x: P.TREE[0] + 20, z: P.TREE[1] + 19, r: 2 }, { box: [61, 51, 87, 65] }, { x: P.WELL[0], z: P.WELL[1], r: 7 }, { x: P.SIGN[0] + 1, z: P.SIGN[1] + 1, r: 2 },
    { x: P.MUSH1[0], z: P.MUSH1[1], r: 2 }, { x: P.MUSH2[0], z: P.MUSH2[1], r: 2 }, { x: P.CHIMES[0] - 8, z: P.CHIMES[1], r: 1.5 }, { x: P.CHIMES[0] + 8, z: P.CHIMES[1], r: 1.5 },
    ...P.WH.map(([x, z]) => ({ x, z, r: 1.5 })),
    ...TREES.map(([x, z]) => ({ x, z, r: 3 })),
    ...TOADS.map(([x, z, , rad]) => ({ x, z, r: rad * 0.32 + 1 })),
    ...BUSHES.map(([x, z, rad]) => ({ x, z, r: rad * 0.7 })),
  ];
  const baseCollide = makeCollider(obstacles);
  function collide(p, radius = 5) {
    baseCollide(p, radius);
    if (!DEEP.off && Math.hypot(p.x - DEEP.x, p.y - DEEP.z) < DEEP.r + radius + 0.6) state.bump += 1;
  }

  const objects = {
    mush1: caps[0], mush2: caps[1], chimes: chime, wh1: whirls[0].g, wh2: whirls[1].g, wh3: whirls[2].g, door,
    get pileH() { return state.mound[0] > 0.1 ? mound[0] : hog; },
    get pileK() { return state.mound[1] > 0.1 ? mound[1] : keyG; },
    well: null, log: null, toad: null,
  };
  const interact = [
    { tag: "mush1", x: P.MUSH1[0], y: P.MUSH1[1] + 6, r: 18 },
    { tag: "mush2", x: P.MUSH2[0], y: P.MUSH2[1] + 6, r: 18 },
    { tag: "pileH", x: P.PILE_H[0], y: P.PILE_H[1] + 6, r: 16 },
    { tag: "pileK", x: P.PILE_K[0], y: P.PILE_K[1] + 6, r: 16 },
    { tag: "chimes", x: P.CHIMES[0], y: P.CHIMES[1] + 8, r: 18 },
    ...P.WH.map(([x, z], i) => ({ tag: `wh${i + 1}`, x, y: z + 6, r: 12 })),
    { tag: "door", x: P.DOOR[0], y: P.DOOR[1] + 10, r: 20 },
    { tag: "well", x: P.WELL[0], y: P.WELL[1] + 8, r: 15 },
    { tag: "log", x: P.LOG[0], y: P.LOG[1] + 10, r: 16 },
    { tag: "toad", x: TOADS[0][0] + 4, y: TOADS[0][1] + 8, r: 15 },
  ];

  const U = fog.uniforms;
  function update(dt, t, lumi) {
    const s = state;
    s.glowK += ((lumi.glowing ? 1 : 0) - s.glowK) * Math.min(1, dt * 4);
    U.uLumi.value.set(lumi.x, 18, lumi.y);
    U.uGlow.value = s.glowK * (1 - s.finale);
    U.uWarm.value = s.finale;
    for (let j = 0; j < 2; j++) {
      const k = s.lamp[j], fl = 1 + 0.05 * Math.sin(t * 3.1 + j * 2) * Math.sin(t * 1.3 + j);
      lampMat[j].color.setScalar((0.22 + 2.1 * k) * fl);
      lampLight[j].intensity = 300 * k * fl;
      U.uLamp.value[j].set(lampAt[j].x, lampAt[j].y, lampAt[j].z, k);
    }
    const peb = s.actors?.pebble;
    fog.update(dt, t, lumi, s.glowK, peb && peb.x > -100 ? peb : null);
    leaves.update(dt, t);

    for (const w of whirls) {
      w.speed += (w.target - w.speed) * Math.min(1, dt * (w.target > w.speed ? 3 : 0.8));
      w.angle += w.speed * dt;
      w.rotor.rotation.z = -w.angle;
      w.glow = Math.max(0, w.glow - dt * 0.8);
      const on = w.target > 4 ? 1 : 0;
      w.hm.color.copy(w.base).multiplyScalar(0.45 + on * 1.6 + w.glow * 2.2);
    }
    const breeze = 0.04 + 0.03 * Math.sin(t * 0.7);
    for (let i = 0; i < 3; i++) {
      const tb = tubes[i];
      tb.amp = Math.max(breeze, tb.amp * Math.exp(-dt * 1.1));
      tb.piv.rotation.z = Math.sin(t * 4.2 + i * 1.9) * tb.amp * 0.6;
      tb.piv.rotation.x = Math.cos(t * 3.3 + i * 2.7) * tb.amp * 0.35;
      tb.flash = Math.max(0, tb.flash - dt * 1.4);
      tb.mat.emissive.copy(tb.col).multiplyScalar(tb.flash * 1.4);
    }
    catcher.rotation.z = Math.sin(t * 2.1) * (tubes[1].amp * 0.9);
    catcher.rotation.y = Math.sin(t * 0.8) * 0.4;

    door.rotation.y = -1.75 * s.door;
    lockRotor.rotation.z -= s.lock * dt * 14;
    doorLight.intensity = 240 * s.inner * (0.9 + 0.1 * Math.sin(t * 5));
    warmMat.color.setScalar(1.5 + 0.25 * Math.sin(t * 2.3) * Math.sin(t * 5.1));

    keyG.visible = (s.keyShown || s.mound[1] < 1) && !s.keyHeld && !s.keyGone;
    keyG.position.set(s.keyAt.x, s.keyAt.y, s.keyAt.z);
    keyG.rotation.set(s.keyAt.rx ?? -1.4, s.keyAt.ry ?? 0.6, s.keyAt.rz ?? 0.2);

    for (let i = 0; i < 2; i++) {
      const k = s.mound[i];
      mound[i].visible = k > 0.02;
      mound[i].scale.set(0.7 + 0.3 * k, Math.max(0.01, k), 0.7 + 0.3 * k);
    }
    s.hogT += dt;
    hog.scale.set(1 + Math.sin(t * 2.2) * 0.03, 1 + Math.sin(t * 2.2) * 0.06, 1);
    hog.rotation.z = s.hog > 0 ? Math.sin(s.hogT * 6) * 0.08 * s.hog : 0;
    hog.position.y = groundY(P.PILE_H[0], P.PILE_H[1]) + 0.2 + s.hog * Math.abs(Math.sin(s.hogT * 5)) * 0.6;

    for (const k in fx) fx[k].update(dt);
  }

  function onSkill(id, lumi) {
    if (id !== "gust") return;
    const f = lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
    fog.puff(lumi.x, lumi.y, f.x, f.y, 60, 0.7);
    leaves.gust(lumi.x, lumi.y, f.x, f.y);
    const cd = Math.hypot(P.CHIMES[0] - lumi.x, P.CHIMES[1] - lumi.y);
    if (cd < 70) for (const tb of tubes) tb.amp = Math.max(tb.amp, 0.5 * (1 - cd / 70) + 0.1);
    for (let i = 0; i < 3; i++) {
      const w = whirls[i], d = Math.hypot(P.WH[i][0] - lumi.x, P.WH[i][1] - lumi.y);
      if (d < 70) w.speed = Math.max(w.speed, 9 * (1 - d / 70));
    }
  }

  return {
    root, state, objects, interact, update, collide, onSkill, fog, leaves, fx, tubes, whirls, deep: DEEP, lampAt,
    points: { ...P, DOOR_Z: doorZ, DOOR_Y: dy },
  };
}
