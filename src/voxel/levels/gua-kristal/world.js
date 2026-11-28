import * as THREE from "three";
import { makeCollider } from "../../kit.js";
import * as L from "./layout.js";
import { HUE } from "./palette.js";
import { buildTerrain, inPool } from "./terrain.js";
import { buildWater } from "./water.js";
import { singer, noteGlyph, mural, gate, gateFrame, plate, boulder, pulley, chain, nest, daylight } from "./props.js";
import { sing as singNote, chord as chordNote } from "./sound.js";

const COLORS = ["red", "blue", "green"];

export function buildCave(scene, rig) {
  const root = new THREE.Group();
  scene.add(root);
  const terrain = buildTerrain(root);
  const water = buildWater(root);

  const singers = {};
  COLORS.forEach((c, i) => {
    const s = singer(c, 31 + i * 17, L.SINGERS[c][0], L.SINGERS[c][1], [0.5, -0.2, -0.7][i]);
    s.phase = i * 2.1;
    root.add(s.group);
    singers[c] = s;
  });

  const mur = mural(), gt = gate(), frame = gateFrame(), pl = plate(), bo = boulder(), pu = pulley(), ch = chain(), ne = nest(), day = daylight();
  root.add(mur.group, gt.group, frame.group, pl.group, bo.group, pu.group, ch.mesh, ne, day.group);

  const RINGS = 12, NOTES = 8, o = new THREE.Object3D(), tint = new THREE.Color();
  const ringMesh = new THREE.InstancedMesh(new THREE.RingGeometry(0.86, 1, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), RINGS);
  const noteMesh = new THREE.InstancedMesh(noteGlyph(), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), NOTES);
  for (const m of [ringMesh, noteMesh]) {
    o.scale.setScalar(0);
    o.updateMatrix();
    for (let i = 0; i < m.count; i++) {
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, tint.setRGB(0, 0, 0));
    }
    m.frustumCulled = false;
    root.add(m);
  }
  const rings = Array.from({ length: RINGS }, () => ({ age: 9, x: 0, y: 0, z: 0, color: new THREE.Color() }));
  const notes = Array.from({ length: NOTES }, () => ({ age: 9, x: 0, z: 0, y: 0, dx: 0, color: new THREE.Color() }));
  let ringI = 0, noteI = 0, now = 0;
  const songLight = new THREE.PointLight(0xffffff, 0, 90, 1.5);
  const songAt = (c) => songLight.position.set(L.SINGERS[c][0], 18, L.SINGERS[c][1] + 6);
  songAt("blue");
  root.add(songLight);
  let song = "blue";
  const muralAt = new THREE.Vector3(L.MURAL[0], 22, 16), dayAt = new THREE.Vector3(L.GATE[0], 34, 4);
  const muralC = new THREE.Color(0xa8e0ff), dayC = new THREE.Color(0xffd49a), allC = new THREE.Color(0xe0e4ff);

  const state = {
    mural: 0, muralFlash: [0, 0, 0, 0], input: 0, lock: 0, plate: 0, gate: 0, chain: 0, sun: 0, chord: 0,
    lit: { red: 0, blue: 0, green: 0 }, flash: { red: 0, blue: 0, green: 0 },
    boulder: { x: L.BOULDER[0], z: L.BOULDER[1] },
  };

  function ring(c, x, z, y, delay) {
    const u = rings[ringI];
    ringI = (ringI + 1) % RINGS;
    u.x = x;
    u.y = y;
    u.z = z;
    u.age = -delay;
    u.color.setHex(HUE[c]).multiplyScalar(1.6);
  }

  function note(c, x, z) {
    const u = notes[noteI];
    noteI = (noteI + 1) % NOTES;
    u.age = 0;
    u.x = x;
    u.z = z;
    u.y = 34;
    u.dx = (Math.random() - 0.5) * 10;
    u.color.setHex(HUE[c]).multiplyScalar(1.8);
  }

  function sing(c, gain = 0.5) {
    state.flash[c] = 1;
    song = c;
    songAt(c);
    const [x, z] = L.SINGERS[c];
    ring(c, x, z, 8, 0);
    ring(c, x, z, 14, 0.14);
    note(c, x, z);
    if (gain > 0) singNote(c, 0, gain);
  }

  function chord() {
    for (const c of COLORS) sing(c, 0);
    song = "all";
    songLight.position.set(L.SINGERS.blue[0], 22, (L.SINGERS.red[1] + L.SINGERS.blue[1] + L.SINGERS.green[1]) / 3 + 6);
    chordNote();
  }

  function splash(x, z, k = 1) {
    water.addDrop(x, z, k, now);
  }

  const obstacles = [
    ...COLORS.map((c) => ({ x: L.SINGERS[c][0], z: L.SINGERS[c][1], r: 9 })),
    ...terrain.colliders,
    { get x() { return state.boulder.x; }, get z() { return state.boulder.z; }, r: 8 },
  ];
  const collide = makeCollider(obstacles);

  const objects = { mural: mur.group, red: singers.red.group, blue: singers.blue.group, green: singers.green.group, gate: frame.group, boulder: bo.group, nest: ne, tock: null };
  const interact = [
    { tag: "mural", x: L.MURAL[0], y: 22, r: 18 },
    ...COLORS.map((c) => ({ tag: c, x: L.SINGERS[c][0], y: L.SINGERS[c][1] + 6, r: 16 })),
    { tag: "gate", x: L.GATE[0], y: 30, r: 18 },
    { tag: "boulder", get x() { return state.boulder.x; }, get y() { return state.boulder.z + 4; }, r: 16 },
    { tag: "nest", x: L.NEST[0], y: L.NEST[1], r: 12 },
    { tag: "pool", x: 178, y: 122, r: 16 },
  ];

  const last = new THREE.Vector3(state.boulder.x, 0, state.boulder.z), axis = new THREE.Vector3(), q = new THREE.Quaternion();
  const cool = { hemiSky: new THREE.Color(rig.hemi.color), hemiGround: new THREE.Color(rig.hemi.groundColor), sky: new THREE.Color(rig.sky.color), hemiI: rig.hemi.intensity, skyI: rig.sky.intensity };
  const warm = { hemiSky: new THREE.Color(0xffd8a8), hemiGround: new THREE.Color(0x3a2a20), sky: new THREE.Color(0xffe2b0) };
  let chainShift = -1;

  function update(dt, t, lumi) {
    now = t;
    let songI = 0;
    for (let i = 0; i < 3; i++) {
      const c = COLORS[i], s = singers[c], f = (state.flash[c] = Math.max(0, state.flash[c] - dt * 1.5)), lit = state.lit[c], k = state.chord;
      const v = 0.42 + 0.1 * Math.sin(t * 1.3 + s.phase) + lit * 0.85 + f * 1.7 + k * (0.35 + 0.25 * Math.sin(t * 4 + s.phase));
      s.mat.color.setScalar(v);
      s.body.scale.set(1 - f * 0.03, 1 + f * 0.06 + k * 0.02 * Math.sin(t * 6 + s.phase), 1 - f * 0.03);
      const e = 90 + lit * 650 + f * 1500 + k * 300;
      if (song === "all") songI += e * 0.55;
      else if (song === c) songI = e;
    }
    songLight.intensity = songI;
    if (song === "all") {
      songLight.color.copy(allC);
      songLight.distance = 150;
    } else {
      songLight.color.setHex(HUE[song]);
      songLight.distance = 90;
    }

    const flash = state.muralFlash;
    let fsum = 0;
    for (let i = 0; i < flash.length; i++) {
      flash[i] = Math.max(0, flash[i] - dt * 1.8);
      fsum += flash[i];
      mur.circles[i].color.setScalar(0.005 + state.mural * (0.85 + 0.12 * Math.sin(t * 2 + i)) + flash[i] * 1.9);
    }
    mur.paintMat.color.setScalar(0.005 + state.mural * (1.05 + 0.1 * Math.sin(t * 1.5)));

    const opening = state.gate > 0 && state.gate < 1;
    gt.group.position.set(L.GATE[0] + (opening ? Math.sin(t * 47) * 0.3 : 0), state.gate * 36, 2);
    const lockPulse = 0.85 + 0.15 * Math.sin(t * 3);
    gt.runeMat.color.setScalar(0.22 + state.lock * 1.1 * lockPulse);
    gt.keyMat.color.setScalar(0.15 + state.lock * 1.8 * lockPulse);
    for (let i = 0; i < gt.gemMats.length; i++) gt.gemMats[i].color.setScalar(i < state.input || state.lock > 0 ? 1.5 + state.lock * 0.4 * lockPulse : 0.025);
    frame.glowMat.color.setScalar(0.45 + 0.1 * Math.sin(t * 1.7) + state.lock * 0.7);
    frame.sunMat.color.setScalar(0.3 + state.sun * 2.2 + state.chord * 0.6);

    pl.group.position.y = -1.2 - state.plate * 1.1;
    pl.mat.color.setScalar(0.3 + state.plate * 1.6 + state.lock * (0.25 + 0.2 * Math.sin(t * 3)));

    bo.group.position.set(state.boulder.x, 0, state.boulder.z);
    const dx = state.boulder.x - last.x, dz = state.boulder.z - last.z, d = Math.hypot(dx, dz);
    if (d > 0.0001) {
      axis.set(dz, 0, -dx).normalize();
      q.setFromAxisAngle(axis, d / bo.R);
      bo.roll.quaternion.premultiply(q);
      last.set(state.boulder.x, 0, state.boulder.z);
    }

    if (state.chain !== chainShift) {
      chainShift = state.chain;
      ch.place(state.chain * 16);
      pu.wheel.rotation.z = -state.chain * 4;
    }

    const sun = state.sun;
    day.back.material.color.setScalar(0.15 + sun * 2.8);
    day.shaftMat.uniforms.uAmt.value = sun;
    day.shaftMat.uniforms.uTime.value = t;
    const dk = Math.min(1, sun * 4), sk = dk * dk * (3 - 2 * dk);
    day.light.intensity = (state.mural * 260 + fsum * 380) * (1 - sk) + sun * 3200 * sk;
    day.light.position.lerpVectors(muralAt, dayAt, sk);
    day.light.color.lerpColors(muralC, dayC, sk);
    day.light.distance = 70 + 250 * sk;
    day.light.decay = 1.4 - 0.3 * sk;
    rig.hemi.color.lerpColors(cool.hemiSky, warm.hemiSky, sun * 0.55);
    rig.hemi.groundColor.lerpColors(cool.hemiGround, warm.hemiGround, sun * 0.5);
    rig.hemi.intensity = cool.hemiI + sun * 0.15;
    rig.sky.color.lerpColors(cool.sky, warm.sky, sun);
    rig.sky.intensity = cool.skyI + sun * 0.35;

    let dirty = false;
    for (let i = 0; i < RINGS; i++) {
      const u = rings[i];
      if (u.age > 1.3) continue;
      u.age += dt;
      dirty = true;
      const on = u.age > 0 && u.age < 1.3;
      o.position.set(u.x, u.y + Math.max(0, u.age) * 5, u.z);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(on ? 6 + u.age * 20 : 0);
      o.updateMatrix();
      ringMesh.setMatrixAt(i, o.matrix);
      ringMesh.setColorAt(i, tint.copy(u.color).multiplyScalar(on ? 0.85 * (1 - u.age / 1.3) : 0));
    }
    if (dirty) {
      ringMesh.instanceMatrix.needsUpdate = true;
      ringMesh.instanceColor.needsUpdate = true;
    }
    dirty = false;
    for (let i = 0; i < NOTES; i++) {
      const u = notes[i];
      if (u.age > 1.8) continue;
      u.age += dt;
      dirty = true;
      const on = u.age < 1.8, k = u.age / 1.8;
      o.position.set(u.x + u.dx * k + Math.sin(u.age * 5) * 1.5, u.y + k * 18, u.z + 2);
      o.rotation.set(0, Math.sin(u.age * 3) * 0.4, 0);
      o.scale.setScalar(on ? 1.6 * (k < 0.15 ? k / 0.15 : 1) : 0);
      o.updateMatrix();
      noteMesh.setMatrixAt(i, o.matrix);
      noteMesh.setColorAt(i, tint.copy(u.color).multiplyScalar(on ? (k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4) : 0));
    }
    if (dirty) {
      noteMesh.instanceMatrix.needsUpdate = true;
      noteMesh.instanceColor.needsUpdate = true;
    }

    water.update(t, sun, 0.35 + state.lit.green * 0.5 + state.flash.green * 0.8 + state.chord * 0.6);
  }

  return {
    root, state, objects, interact, update, collide, sing, chord, splash, inPool,
    terrain, water, singers,
    points: { GATE: L.GATE, MURAL: L.MURAL, SINGERS: L.SINGERS, PLATE: L.PLATE, BOULDER: L.BOULDER, NEST: L.NEST, POOL: [L.POOL.x, L.POOL.z], SEQ: L.SEQ },
  };
}
