import * as THREE from "three";
import { VoxelModel, rng, pick, glowMat, windMaterial, makeCollider } from "../../kit.js";
import { SEA, POOLS, STACK, POINT, classify, buildTerrain, waterGeometry, waterMaterial, trim, BACK, HIDDEN } from "./terrain.js";
import { lighthouse, seaStack, mound, clam, palms, umbrella, towel, castle, bucket, beachBall, driftwood, rock, starfish, shell, dock, sailboat, pearlGeometry } from "./props.js";

const MOUND = { x: 76, y: 112 }, CLAM = { x: 172, y: 110 }, CASTLE = { x: 128, y: 120 }, DRIFT = { x: 100, y: 48 }, TOWEL = { x: 150, y: 72 };
const PALMS = [[50, 70, -14, 4, 44], [94, 33, -8, -8, 50], [150, 38, 6, -10, 46], [198, 84, 14, 6, 40]];
const BOAT_A = { x: 20, y: 160 }, BOAT_B = { x: 84, y: 152 };

function solid(model, drop, cast, material) {
  const m = model.mesh(material);
  m.geometry = trim(m.geometry, drop);
  m.castShadow = cast;
  return m;
}

function scatter(field, rocks, decor, grass, avoid) {
  const { kind, top, at } = field, r = rng(515);
  const free = (x, z, pad = 0) => !avoid.some(([ax, az, ar]) => Math.hypot(x - ax, z - az) < ar + pad);
  const cell = (x, z) => {
    const cx = Math.floor(x / 2), cz = Math.floor(z / 2);
    return { k: kind[at(cx, cz)], t: top[at(cx, cz)] };
  };
  for (const p of POOLS) {
    const n = Math.round(p.r * (p.clam ? 0.9 : 1.1));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + r() * 0.2;
      if (p.clam && Math.sin(a) > 0.45) continue;
      const big = p.clam ? 2.4 + r() * 1.6 : 1.4 + r() * 1;
      rock(rocks, Math.round(p.x + Math.cos(a) * (p.r + 1)), Math.round(p.z + Math.sin(a) * (p.r + 1)), big, big * (p.clam ? 1 : 0.8), big * 0.9, r);
    }
  }
  for (let i = 0; i < 10; i++) {
    const a = r() * Math.PI * 2, d = 14 + r() * 12, x = Math.round(POINT.x + Math.cos(a) * d), z = Math.round(POINT.z + Math.sin(a) * d);
    const c = cell(x, z);
    if (c.k === 3 || c.k === 2 || c.k === 0) rock(rocks, x, z, 2 + r() * 3, 2 + r() * 3, 2 + r() * 2.5, r, c.t - 1);
  }
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3, d = STACK.r + 3 + r() * 4;
    rock(rocks, Math.round(STACK.x + Math.cos(a) * d), Math.round(STACK.z + Math.sin(a) * d), 2 + r() * 2.5, 1 + r() * 3, 2 + r() * 2, r, -8);
  }
  for (const [x, z, s] of [[30, 84, 3], [34, 60, 2.6], [206, 70, 3.2], [222, 98, 2.4], [110, 136, 2.2], [88, 30, 2.6], [214, 116, 2.2]]) {
    const c = cell(x, z);
    rock(rocks, x, z, s, s * 0.9, s * 0.8, r, Math.min(-2, c.t - 1));
  }
  const STAR = [0xf08850, 0xe86a50, 0xf07a9a, 0xffa860];
  let stars = 0, shells = 0;
  for (let i = 0; i < 900 && (stars < 6 || shells < 18); i++) {
    const x = Math.round(20 + r() * 200), z = Math.round(20 + r() * 124), c = cell(x, z);
    if (!free(x, z, 8)) continue;
    if (c.k === 1 && stars < 6 && r() < 0.25) {
      starfish(decor, x, 0, z, r() * 6, pick(STAR, r()));
      stars++;
    } else if ((c.k === 1 || c.k === 2) && shells < 18) {
      shell(decor, x, c.k === 2 ? -4 : 0, z, r);
      shells++;
    }
  }
  for (let i = 0; i < 1000; i++) {
    const x = Math.round(r() * 240), z = Math.round(r() * 160), c = cell(x, z);
    if (!free(x, z, 4)) continue;
    const dune = c.k === 5, edge = c.k === 1 && z < 60;
    if (!dune && !(edge && r() < 0.15)) continue;
    const y = dune ? c.t : 0, kind2 = r();
    if (kind2 < 0.7) {
      const n = 2 + Math.floor(r() * 4);
      for (let b = 0; b < n; b++) {
        const bx = x + Math.round((r() - 0.5) * 3), bz = z + Math.round((r() - 0.5) * 3), h = 2 + Math.floor(r() * 4);
        for (let j = 0; j < h; j++) grass.set(bx + (j > 2 ? (b % 2 ? 1 : -1) : 0), y + j, bz, j === h - 1 ? 0xc8c878 : pick([0x8aa85a, 0x7a9a4a, 0x9ab862, 0xb0b868], r()));
      }
    } else if (kind2 < 0.88) {
      for (let j = 0; j < 6; j++) {
        const vx = x + j, vz = z + Math.round(Math.sin(j * 1.3) * 1.5);
        decor.set(vx, y, vz, 0x4a8a44);
        if (j % 2 === 0) decor.set(vx, y + 1, vz, j % 4 === 0 ? 0xf27ab0 : 0xffb0d0);
      }
    } else {
      decor.set(x, y, z, 0x5a9a4a);
      decor.set(x, y + 1, z, 0xfff0a0);
    }
  }
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const field = classify();
  const { terrain, sea, bed, weed, under } = buildTerrain(field);
  const bedMesh = solid(bed, HIDDEN, false), weedMesh = solid(weed, HIDDEN, false, windMaterial(0.05, -14));
  const um = solid(under, HIDDEN, false);
  um.position.y = 2;
  root.add(solid(terrain, BACK, true), solid(sea, HIDDEN, false), bedMesh, weedMesh, um);

  const waterU = { uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1920, 1080) }, uSunX: { value: 0.42 } };
  const water = new THREE.Mesh(waterGeometry(field), waterMaterial(field, waterU));
  water.receiveShadow = true;
  water.renderOrder = 1;
  water.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(waterU.uRes.value);
  root.add(water);

  const L = lighthouse();
  L.group.position.set(POINT.x, 6, POINT.z);
  root.add(L.group);
  const ST = seaStack();
  ST.group.position.set(STACK.x, 0, STACK.z);
  root.add(ST.group);
  const MD = mound();
  MD.group.position.set(MOUND.x, 0, MOUND.y);
  root.add(MD.group);
  const CL = clam();
  CL.group.position.set(CLAM.x, 2, CLAM.y);
  root.add(CL.group);
  const CA = castle();
  CA.position.set(CASTLE.x, 0, CASTLE.y);
  root.add(CA);
  const UM = umbrella();
  UM.position.set(164, 0, 62);
  root.add(UM);

  const decor = new VoxelModel(1), grass = new VoxelModel(1), lampOff = new VoxelModel(1), lampOn = new VoxelModel(1), big = new VoxelModel(1);
  towel(decor, TOWEL.x, TOWEL.y);
  bucket(decor, 142, 114);
  beachBall(decor, 134, 3, 88);
  driftwood(big, DRIFT.x, DRIFT.y);
  dock(big, { off: lampOff, on: lampOn });
  scatter(field, big, decor, grass, [[MOUND.x, MOUND.y, 13], [CLAM.x, CLAM.y, 16], [CASTLE.x, CASTLE.y, 13], [DRIFT.x, DRIFT.y, 16], [TOWEL.x, TOWEL.y, 19], [164, 62, 5], [POINT.x, POINT.z, 14], [66, 140, 26], [142, 116, 8], [134, 88, 5], ...PALMS.map(([x, z]) => [x, z, 4])]);
  root.add(solid(big, BACK, true), solid(decor, HIDDEN, false), solid(grass, HIDDEN, false, windMaterial(0.12, 0)));
  const dockOff = solid(lampOff, HIDDEN, false), dockOn = new THREE.Mesh(lampOn.geometry(0), glowMat);
  dockOn.visible = false;
  root.add(dockOff, dockOn);

  const PM = palms(PALMS);
  root.add(solid(PM.trunk, BACK, true, windMaterial(0.012, 0)), solid(PM.fronds, BACK, true, windMaterial(0.05, 30)), solid(PM.nuts, HIDDEN, false, windMaterial(0.012, 0)));

  const BT = sailboat();
  root.add(BT.group);

  const pearlMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lampPos = L.lamp.clone().add(L.group.position);
  const sockets = L.sockets.map((v) => v.clone().add(L.group.position));
  const nest = ST.nest.clone().add(ST.group.position), perch = ST.perch.clone().add(ST.group.position);
  const clamPearl = CL.pearl.clone().add(CL.group.position);
  const moundRest = new THREE.Vector3(MOUND.x, 2.2, MOUND.y + 1);
  const pearls = [
    { id: "stack", name: "merah muda", tint: 0xffa8cc, mode: "nest", rest: nest },
    { id: "mound", name: "emas", tint: 0xffd66a, mode: "buried", rest: moundRest },
    { id: "clam", name: "biru", tint: 0x8aeeff, mode: "shut", rest: clamPearl },
  ].map((p) => {
    const mesh = new THREE.Mesh(pearlGeometry(p.tint), pearlMat);
    root.add(mesh);
    return { ...p, mesh, pos: p.rest.clone(), slot: -1 };
  });

  const lampLight = new THREE.PointLight(0xffd890, 0, 300, 1.2);
  lampLight.position.copy(lampPos);
  const sweep = new THREE.PointLight(0xffe2a8, 0, 110, 1.4);
  const pearlLight = new THREE.PointLight(0xffe6d0, 0, 46, 1.6);
  root.add(lampLight, sweep, pearlLight);

  const state = { pearls, carry: null, dig: 0, digging: false, clam: 0, lamp: 0, beam: 0, boat: 0, gullGone: false, hand: new THREE.Vector3(), crab: { x: 152, z: 130, tickle: 0 } };
  const boatPos = { x: BOAT_A.x, y: BOAT_A.y };

  const trunkAt = ([x, z, dx, dz, H]) => ({ x: x + dx * (18 / H) ** 2, z: z + dz * (18 / H) ** 2, r: 3 });
  const obstacles = [
    { x: POINT.x, z: POINT.z, r: 13 },
    { x: STACK.x, z: STACK.z, r: 10 },
    { x: 158, z: 63, r: 2.5 },
    ...PALMS.map(trunkAt),
  ];
  const collide = makeCollider(obstacles);
  const objects = { stack: ST.group, mound: MD.group, clam: CL.group, lighthouse: L.group, castle: CA, boat: BT.group, crab: null, tock: null };
  const interact = [
    { tag: "stack", x: STACK.x, y: STACK.z + 18, r: 16 },
    { tag: "mound", x: MOUND.x, y: MOUND.y + 2, r: 15 },
    { tag: "clam", x: CLAM.x, y: CLAM.y + 6, r: 17 },
    { tag: "lighthouse", x: POINT.x, y: POINT.z + 24, r: 18 },
    { tag: "castle", x: CASTLE.x, y: CASTLE.y + 4, r: 11 },
    { tag: "crab", get x() { return state.crab.x; }, get y() { return state.crab.z + 2; }, r: 8 },
    { tag: "boat", get x() { return boatPos.x; }, get y() { return boatPos.y; }, r: 13 },
  ];

  const head = { x: 0, z: 1, lx: 0, ly: 0 };
  function update(dt, t, lumi) {
    waterU.uTime.value = t;
    const dx = lumi.x - head.lx, dz = lumi.y - head.ly, sp = Math.hypot(dx, dz);
    head.lx = lumi.x;
    head.ly = lumi.y;
    const tx = sp > 0.05 && sp < 30 ? dx / sp : 0, tz = sp > 0.05 && sp < 30 ? dz / sp : 1, k = Math.min(1, dt * (sp > 0.05 ? 8 : 2.5));
    head.x += (tx - head.x) * k;
    head.z += (tz - head.z) * k;
    const hl = Math.hypot(head.x, head.z) || 1;

    state.hand.set(lumi.x + (head.x / hl) * 3.4, 15.5 + Math.sin(t * 3.3) * 0.6, lumi.y + (head.z / hl) * 3.4);
    let carried = null;
    for (const p of pearls) {
      const m = p.mesh;
      m.visible = true;
      if (p.mode === "nest" || p.mode === "free") p.pos.set(p.rest.x, p.rest.y + Math.sin(t * 2 + p.tint) * 0.35, p.rest.z);
      else if (p.mode === "shut") {
        p.pos.copy(p.rest);
        m.visible = state.clam > 0.12;
      } else if (p.mode === "buried") m.visible = false;
      else if (p.mode === "carried") {
        p.pos.copy(state.hand);
        carried = p;
      } else if (p.mode === "placed") p.pos.copy(sockets[p.slot]);
      m.position.copy(p.pos);
      m.rotation.y += dt * 1.4;
      m.scale.setScalar(p.mode === "placed" ? 1.15 + Math.sin(t * 3 + p.slot) * 0.06 : 1);
    }
    pearlMat.color.setScalar(1.5 + Math.sin(t * 3.1) * 0.25);
    pearlLight.intensity += ((carried ? 260 : 0) - pearlLight.intensity) * Math.min(1, dt * 5);
    if (carried) {
      pearlLight.color.setHex(carried.tint);
      pearlLight.position.copy(carried.pos);
    }

    MD.body.scale.set(1 + state.dig * 0.18, Math.max(0.05, 1 - state.dig * 0.9), 1 + state.dig * 0.18);
    MD.pile.visible = state.dig > 0.02;
    MD.pile.scale.set(0.3 + state.dig * 0.7, Math.max(0.001, state.dig), 0.3 + state.dig * 0.7);
    MD.shine.visible = state.dig === 0 && Math.sin(t * 2.6) > -0.2;

    CL.lid.rotation.x = -state.clam * 1.05 - (state.clam === 0 ? Math.max(0, Math.sin(t * 1.1)) ** 8 * 0.08 : Math.sin(t * 1.6) * 0.03);

    const lit = state.lamp > 0.04;
    L.on.visible = dockOn.visible = BT.on.visible = lit;
    L.off.visible = dockOff.visible = BT.off.visible = !lit;
    L.on.scale.setScalar(1);
    lampLight.intensity = state.lamp * 620 * (0.94 + 0.06 * Math.sin(t * 7));
    L.beamMat.opacity += (state.beam * 0.15 - L.beamMat.opacity) * Math.min(1, dt * 1.5);
    L.beam.visible = L.beamMat.opacity > 0.005;
    const ang = t * 0.85;
    L.beam.rotation.y = ang;
    sweep.position.set(lampPos.x + Math.cos(ang) * 72, 10, lampPos.z - Math.sin(ang) * 72);
    sweep.intensity = L.beamMat.opacity * 2800;

    const b = state.boat, e = b;
    boatPos.x = BOAT_A.x + (BOAT_B.x - BOAT_A.x) * e;
    boatPos.y = BOAT_A.y + (BOAT_B.y - BOAT_A.y) * e + Math.sin(e * Math.PI) * 8;
    BT.group.position.set(boatPos.x, SEA - 1.2 + Math.sin(t * 1.4) * 0.35, boatPos.y);
    BT.group.rotation.y = -Math.cos(e * Math.PI) * 0.12 * (b > 0 && b < 1 ? 1 : 0) + 0.1;
    BT.roll.rotation.x = Math.sin(t * 1.2) * 0.06;
    BT.roll.rotation.z = Math.sin(t * 0.9 + 1) * 0.04;
    BT.sail.rotation.y = Math.sin(t * 1.7) * 0.05;
  }

  return {
    root, state, objects, interact, update, collide, water, waterU,
    points: { MOUND, CLAM, CASTLE, DRIFT, TOWEL, BOAT_A, BOAT_B, NEST: nest, PERCH: perch, LAMP: lampPos, SOCKETS: sockets, STACK: { x: STACK.x, y: STACK.z }, LIGHT: { x: POINT.x, y: POINT.z }, STACK_SPOT: { x: STACK.x, y: STACK.z + 19 }, LIGHT_SPOT: { x: POINT.x, y: POINT.z + 21 }, CLAM_SPOT: { x: CLAM.x, y: CLAM.y + 18 }, MOUND_SPOT: { x: MOUND.x + 2, y: MOUND.y + 12 } },
  };
}
