import * as THREE from "three";
import { VoxelModel, rng, makeCollider, solidMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { P, TREES, WATER_Y, isWater } from "./layout.js";
import { buildGround } from "./ground.js";
import { voxMesh, centeredMesh, voxGeo } from "./vox.js";
import { waterMaterial, bubbleMaterial, bubbleTime } from "./water.js";
import { swayMaterial, bobMaterial, reedBed, buildAmbientReeds, buildTufts, buildPads, buildCattails, gustK } from "./flora.js";
import * as PR from "./props.js";
import { createFlies } from "./swarm.js";
import { pool } from "./particles.js";

const basic = (hex = 0xffffff) => new THREE.MeshBasicMaterial({ vertexColors: true, color: hex });

function glowPools(root) {
  const mat = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vC;
      void main() {
        vUv = uv;
        vC = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vC;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = pow(max(0.0, 1.0 - d), 2.2);
        gl_FragColor = vec4(vC * a, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const g = new THREE.PlaneGeometry(1, 1);
  g.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(g, mat, 5);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.renderOrder = 3;
  const col = new THREE.Color(0, 0, 0);
  for (let i = 0; i < 5; i++) mesh.setColorAt(i, col);
  root.add(mesh);
  return mesh;
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(909);

  const G = buildGround(r);
  const ground = voxMesh(G.model, solidMaterial(), { cast: false, margin: 3 });
  root.add(ground);
  const water = waterMaterial();
  const waterMesh = new THREE.Mesh(G.water, water.mat);
  waterMesh.renderOrder = 2;
  root.add(waterMesh);

  const avoid = [[P.TOCK, 7], [P.CAT, 10], [P.CATTAIL, 8], [P.REEDS, 14], [P.SHROOM, 13], [P.L2POST, 4], [P.KODOK, 8], [P.POST, 4], [P.WILLOW, 11], [P.LEDGE, 8], [P.BOG_W, 6], [P.BOG_E, 6], [P.CAT_POST, 6]];
  const blocked = (x, z) => avoid.some(([p, rr]) => Math.hypot(x - p[0], z - p[1]) < rr) || (x > P.DOCK[0] - 2 && x < P.DOCK[1] + 2 && z > P.DOCK[2] - 2 && z < P.DOCK[3] + 2);

  const props = new VoxelModel(1), glowS = new VoxelModel(1);
  PR.buildDock(props, r);
  PR.buildLanternPost(props, r, P.L1POST, -1);
  PR.buildLanternPost(props, r, P.L2POST, 1);
  PR.buildStump(props, r);
  PR.buildLog(props, glowS, r);
  PR.buildRocks(props, r);
  PR.buildCushion(props, r);
  PR.logFloat(props, r);
  PR.sprinkle(props, r, 70, (x, z) => blocked(x, z) || G.kindAt(x, z) !== 1);
  const propMesh = voxMesh(props, solidMaterial(), { cast: true });
  root.add(propMesh);

  const shroomModel = new VoxelModel(1);
  for (const [k, c] of glowS.cells) shroomModel.cells.set(k, c);
  const shroomMat = basic(0xffffff);
  const shroom = new THREE.Mesh(voxGeo(shroomModel, { ao: false }), shroomMat);
  root.add(shroom);

  const postM = new VoxelModel(1);
  PR.buildPost(postM, r);
  const post = voxMesh(postM, solidMaterial(), { cast: true });
  root.add(post);

  const trunk = new VoxelModel(1), canopy = new VoxelModel(2), tips = new VoxelModel(1);
  PR.buildWillow(trunk, canopy, tips, r);
  PR.buildTrees(trunk, canopy, tips, r);
  root.add(voxMesh(trunk, solidMaterial(), { cast: true }));
  const canopyMesh = voxMesh(canopy, swayMaterial(0.0075, 0, false, 72), { cast: true });
  root.add(canopyMesh);
  const tipMat = swayMaterial(0.0075, 0, true, 72);
  const tipMesh = voxMesh(tips, tipMat, { ao: false });
  tipMesh.receiveShadow = false;
  root.add(tipMesh);

  const amb = buildAmbientReeds(r, G.kindAt);
  const tuft = buildTufts(r, G.kindAt, blocked);
  for (const [k, c] of tuft.cells) amb.m.cells.set(k, c);
  const reedMat = swayMaterial(0.022, -4);
  root.add(voxMesh(amb.m, reedMat, { ao: false }));
  root.add(voxMesh(amb.hm, reedMat, { ao: false }));

  const pads = buildPads(r);
  const padMesh = voxMesh(pads.m, bobMaterial(), {});
  padMesh.receiveShadow = true;
  root.add(padMesh);
  const padGlowMat = basic(0xffffff);
  const padGlow = new THREE.Mesh(voxGeo(pads.fl, { ao: false }), padGlowMat);
  root.add(padGlow);

  const reedObj = new THREE.Group(), rb = reedBed(r, P.REEDS[0], P.REEDS[1], 11, 70, 0.35);
  reedObj.add(voxMesh(rb.m, reedMat, { ao: false }), voxMesh(rb.hm, reedMat, { ao: false }));
  root.add(reedObj);

  const ct = buildCattails(r), cattail = new THREE.Group();
  const ctMat = swayMaterial(0.012, 0);
  const ctHeadMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  cattail.add(voxMesh(ct.stalks, ctMat, { ao: false }), new THREE.Mesh(voxGeo(ct.heads, { cull: false }), ctHeadMat));
  const fluff = centeredMesh(ct.fluff, new THREE.MeshLambertMaterial({ vertexColors: true }), { cx: ct.center[0], cy: ct.center[1], cz: ct.center[2] });
  fluff.position.set(...ct.center);
  fluff.scale.setScalar(0.01);
  fluff.visible = false;
  cattail.add(fluff);
  root.add(cattail);

  const lanternAt = [], lanterns = [P.L1, P.L2].map(([x, z]) => {
    const g = new THREE.Group(), f = PR.lanternFrame(false), off = { cx: f.w / 2, cy: f.h + 5, cz: f.w / 2 };
    const frame = centeredMesh(f.m, solidMaterial(), { cast: true, ...off });
    const gm = basic(C.glassDim), glass = centeredMesh(PR.lanternGlass(f.w, f.h), gm, off);
    glass.castShadow = false;
    g.add(frame, glass);
    g.position.set(x, 21, z);
    root.add(g);
    lanternAt.push(new THREE.Vector3(x, 21 - f.h - 5 + f.h / 2, z));
    return { g, gm, col: new THREE.Color() };
  });
  const lampLight = new THREE.PointLight(0xffd27a, 0, 90, 1.5);
  lampLight.position.set(P.L1[0], 12, P.L1[1] + 4);
  root.add(lampLight);

  const gf = PR.lanternFrame(true), goff = { cx: gf.w / 2, cy: gf.h + 5, cz: gf.w / 2 };
  const great = new THREE.Group();
  great.add(centeredMesh(gf.m, solidMaterial(), { cast: true, ...goff }));
  const greatGlassMat = basic(C.glassDim), greatGlass = centeredMesh(PR.lanternGlass(gf.w, gf.h, true), greatGlassMat, goff);
  great.add(greatGlass);
  const door = new THREE.Group(), doorFrame = centeredMesh(PR.doorModel(gf.w, gf.h), solidMaterial(), {});
  const doorGlass = centeredMesh(PR.doorGlass(gf.w, gf.h), greatGlassMat, {});
  door.add(doorFrame, doorGlass);
  door.position.set(-gf.w / 2 + 1, -(gf.h + 5), gf.w / 2 - 1);
  great.add(door);
  great.position.set(P.GREAT[0], 46, P.GREAT[1]);
  root.add(great);
  const greatAt = new THREE.Vector3(P.GREAT[0], 0, P.GREAT[1]);
  const greatLight = new THREE.PointLight(0xe8ff9a, 0, 150, 1.3);
  root.add(greatLight);

  const coil = new THREE.Group(), coilM = new VoxelModel(1);
  for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (let y = 0; y < 2; y++) {
    const d = Math.hypot(a, b);
    if (d > 3.2 || d < 1.2 - y) continue;
    coilM.set(a, y, b, (a + b + y) % 2 ? C.rope : C.ropeDark);
  }
  coil.add(centeredMesh(coilM, solidMaterial(), {}));
  coil.position.set(P.LEDGE[0] + 2, 10, P.LEDGE[1] + 1);
  root.add(coil);

  const ropes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: C.rope }), 3);
  ropes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  ropes.frustumCulled = false;
  ropes.castShadow = false;
  root.add(ropes);

  const bt = PR.boatModel(r), boat = new THREE.Group();
  const boatMesh = centeredMesh(bt.m, solidMaterial(), { cast: true, cx: bt.L / 2, cy: 0, cz: 0 });
  boat.add(boatMesh);
  root.add(boat);

  const lotus = [P.LOTUS_A, P.LOTUS_B].map(([x, z], i) => {
    const g = new THREE.Group(), white = i === 1;
    const padM = centeredMesh(PR.padUnder(r), new THREE.MeshLambertMaterial({ vertexColors: true }), {});
    padM.position.y = -1;
    const budMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
    const bud = centeredMesh(PR.budModel(r, white), budMat, {});
    const bloom = centeredMesh(PR.bloomModel(r, white), new THREE.MeshLambertMaterial({ vertexColors: true }), {});
    bloom.scale.setScalar(0.01);
    bloom.visible = false;
    g.add(padM, bud, bloom);
    g.position.set(x, WATER_Y + 0.4, z);
    root.add(g);
    return { g, bud, bloom, budMat };
  });

  const frogs = P.FROGS.map(([x, z], i) => {
    const g = new THREE.Group(), body = centeredMesh(PR.frogModel(i), new THREE.MeshLambertMaterial({ vertexColors: true }), {});
    const sm = new THREE.MeshBasicMaterial({ color: C.frogs[i] });
    const sac = centeredMesh(PR.sacModel(), sm, {});
    sac.position.set(0, 2.4, 2.6);
    sac.scale.setScalar(0.4);
    g.add(body, sac);
    g.position.set(x, WATER_Y - 0.4, z);
    g.rotation.y = 0.25 - i * 0.12;
    root.add(g);
    return { g, sac, sm, base: new THREE.Color(C.frogs[i]), pulse: 0, hop: 0 };
  });

  const toad = new THREE.Group(), toadBody = centeredMesh(PR.toadModel(r), new THREE.MeshLambertMaterial({ vertexColors: true }), { cast: true });
  const toadSacMat = new THREE.MeshBasicMaterial({ color: 0xf2e8b0 });
  const toadSac = centeredMesh(PR.sacModel(), toadSacMat, {});
  toadSac.position.set(0, 3, 4);
  toadSac.scale.setScalar(0.5);
  toad.add(toadBody, toadSac);
  toad.position.set(P.KODOK[0], 3, P.KODOK[1]);
  toad.rotation.y = 0.5;
  root.add(toad);
  const leaf = new THREE.Group(), leafMesh = centeredMesh(PR.leafModel(r), new THREE.MeshLambertMaterial({ vertexColors: true }), { cast: true });
  leaf.add(leafMesh);
  const leafHome = new THREE.Vector3(P.KODOK[0] + 1, 16, P.KODOK[1] + 1), leafAway = new THREE.Vector3(38, WATER_Y + 0.6, 40);
  leaf.position.copy(leafHome);
  leaf.rotation.set(0.25, 0, -0.15);
  root.add(leaf);

  const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), bubbleMaterial());
  bubble.scale.setScalar(11);
  bubble.renderOrder = 6;
  bubble.visible = false;
  root.add(bubble);
  const NB = 14, rise = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), bubbleMaterial(), NB);
  rise.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  rise.frustumCulled = false;
  rise.renderOrder = 6;
  root.add(rise);
  const RB = Array.from({ length: NB }, () => ({ x: 0, y: -99, z: 0, v: 0, s: 0, on: false }));

  const pools = glowPools(root);
  const flies = createFlies(root, r, [
    { x: P.REEDS[0], y: 9, z: P.REEDS[1] },
    { x: P.LOTUS_A[0], y: 4, z: P.LOTUS_A[1], hidden: true },
  ]);

  const fx = {
    glint: pool(root, 70, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -3, drag: 0.97, spin: 4 }),
    puff: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: -2, drag: 0.96, spin: 3 }),
  };
  fx.glint.mesh.material.color.setScalar(2.4);

  const state = {
    lit: [0, 0], bloom: [0, 0], ripe: 0, fluffGone: 0, boatUp: 0, tied: true,
    boat: { x: P.BOAT0[0], z: P.BOAT0[1], a: 2.38, va: 0 }, bub: { on: 0, x: 0, z: 0, y: 12 }, cat: "dock",
    ropeDown: 0, ropeEnd: { x: P.LEDGE[0] + 2, y: 10, z: P.LEDGE[1] + 1 }, lower: 0, door: 0, leafOff: 0, peek: 0,
    sing: [0, 0, 0, 0], toadSing: 0, choir: 0, finale: 0, glowK: 0, actors: null, blinkA: 1, gustT: 0, lampFlick: [0, 0],
  };

  const greatObs = { x: P.GREAT[0], z: P.GREAT[1], r: 5, off: true };
  const obstacles = [
    { x: P.TOCK[0], z: P.TOCK[1], r: 4 }, { x: P.L1POST[0] + 0.5, z: P.L1POST[1] + 0.5, r: 1.6 }, { x: P.L2POST[0] + 0.5, z: P.L2POST[1] + 0.5, r: 1.6 },
    { x: P.WILLOW[0], z: P.WILLOW[1], r: 8 }, { x: P.POST[0] + 0.5, z: P.POST[1] + 0.5, r: 1.6 }, { x: 232, z: 134, r: 2.5 }, greatObs,
    ...TREES.map(([x, z]) => ({ x, z, r: 3.5 })),
  ];
  const collide = makeCollider(obstacles);

  const objects = {
    reeds: reedObj, lantern1: lanterns[0].g, lantern2: lanterns[1].g, lotusA: lotus[0].g, lotusB: lotus[1].g, shroom, cattail, boat, post, great, ledge: coil,
    get kodok() { return state.leafOff > 0.5 ? toad : leaf; },
    frog0: frogs[0].g, frog1: frogs[1].g, frog2: frogs[2].g, frog3: frogs[3].g,
  };
  const interact = [
    { tag: "reeds", x: P.REEDS[0], y: P.REEDS[1] + 3, r: 15 },
    { tag: "lantern1", x: P.L1[0], y: P.L1[1] + 5, r: 15 },
    { tag: "lantern2", x: P.L2[0], y: P.L2[1] + 5, r: 15 },
    { tag: "lotusA", x: P.LOTUS_A[0], y: P.LOTUS_A[1] + 4, r: 14 },
    { tag: "lotusB", x: P.LOTUS_B[0], y: P.LOTUS_B[1] + 4, r: 14 },
    { tag: "shroom", x: P.SHROOM[0], y: P.SHROOM[1] + 4, r: 13 },
    { tag: "cattail", x: P.CATTAIL[0], y: P.CATTAIL[1] + 4, r: 11 },
    { tag: "boat", get x() { return state.boat.x; }, get y() { return state.boat.z + 4; }, r: 15 },
    { tag: "post", x: P.POST[0], y: P.POST[1] + 5, r: 11 },
    { tag: "great", get x() { return P.GREAT[0]; }, y: P.GREAT[1] + 6, r: 15 },
    { tag: "ledge", x: P.LEDGE[0], y: P.LEDGE[1] + 6, r: 12 },
    { tag: "kodok", x: P.KODOK[0], y: P.KODOK[1] + 5, r: 14 },
    ...P.FROGS.map(([x, z], i) => ({ tag: `frog${i}`, x, y: z + 4, r: 10 })),
  ];

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), va = new THREE.Vector3(), vb = new THREE.Vector3(), vd = new THREE.Vector3(), vs = new THREE.Vector3(), zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function seg(i, ax, ay, az, bx, by, bz, w = 0.7) {
    va.set(ax, ay, az);
    vb.set(bx, by, bz);
    vd.subVectors(vb, va);
    const len = vd.length();
    if (len < 0.01) return ropes.setMatrixAt(i, zero);
    q.setFromUnitVectors(UP, vd.multiplyScalar(1 / len));
    m4.compose(va.lerp(vb, 0.5), q, vs.set(w, len, w));
    ropes.setMatrixAt(i, m4);
  }
  const dm = new THREE.Matrix4(), dq = new THREE.Quaternion(), dp = new THREE.Vector3(), ds = new THREE.Vector3();
  const POOL = [[P.L1[0], 0.5, P.L1[1] + 2, 40], [P.L2[0], 0.5, P.L2[1] + 2, 40], [P.GREAT[0] + 4, 0.5, P.GREAT[1] + 6, 80], [P.LOTUS_A[0], WATER_Y + 0.5, P.LOTUS_A[1], 34], [P.SHROOM[0], 0.5, P.SHROOM[1] + 4, 34]];
  const poolCol = new THREE.Color(), cWarm = new THREE.Color(0xffd27a), cLime = new THREE.Color(0xd8ff7a), cTeal = new THREE.Color(0x4ad8d0), cDim = new THREE.Color(C.glassDim), cLit = new THREE.Color(C.glassLit);

  function setPool(i, intensity, c) {
    const [x, y, z, s] = POOL[i];
    dm.compose(dp.set(x, y, z), dq, ds.set(s, 1, s));
    pools.setMatrixAt(i, dm);
    pools.setColorAt(i, poolCol.copy(c).multiplyScalar(intensity));
    water.uniforms.uL.value[i].set(x, z, intensity * 0.55, s * 0.32);
    water.uniforms.uLC.value[i].copy(c);
  }

  function update(dt, t, lumi) {
    const s = state;
    bubbleTime.value = t;
    water.uniforms.uTime.value = t;
    water.uniforms.uNight.value = s.finale;
    water.uniforms.uMoon.value = 0.5 + s.choir * 0.5;
    s.glowK += ((lumi.glowing ? 1 : 0) - s.glowK) * Math.min(1, dt * 4);
    s.gustT = Math.max(0, s.gustT - dt * 1.4);
    gustK.value = Math.sin(Math.min(1, s.gustT) * Math.PI) * 0.6;

    for (let i = 0; i < 2; i++) {
      const L = lanterns[i], k = s.lit[i], fl = 1 + 0.07 * Math.sin(t * 7.3 + i * 2) * Math.sin(t * 2.1 + i);
      L.col.copy(cDim).multiplyScalar(0.35 + 0.15 * Math.sin(t * 1.2 + i)).lerp(cLit, k).multiplyScalar(1 + k * 1.5 * fl);
      L.gm.color.copy(L.col);
      L.g.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.04;
      L.g.rotation.x = Math.sin(t * 0.8 + i) * 0.03;
      setPool(i, k * 0.55 * fl, cWarm);
    }
    lampLight.intensity = 420 * s.lit[0] * (1 + 0.06 * Math.sin(t * 7.3));

    const gy = 46 - 16 * s.lower;
    great.position.y = gy;
    great.rotation.z = Math.sin(t * 0.9) * 0.03 * (1 - s.finale * 0.5);
    greatAt.set(P.GREAT[0], gy - gf.h / 2 - 5, P.GREAT[1]);
    door.rotation.y = -1.8 * s.door;
    const gk = s.finale, gfl = 1 + 0.05 * Math.sin(t * 5.1) * Math.sin(t * 1.7);
    greatGlassMat.color.copy(cDim).multiplyScalar(0.4).lerp(cLit, gk).multiplyScalar(1 + gk * 1.8 * gfl);
    greatLight.position.set(P.GREAT[0], gy - 8, P.GREAT[1] + 5);
    greatLight.intensity = 1300 * gk * gfl;
    greatObs.off = s.lower < 0.6;
    setPool(2, gk * 0.75 * gfl, cLime);
    tipMat.color.setScalar(0.35 + gk * 2.2 + (gk > 0 ? 0.25 * Math.sin(t * 3) : 0));
    padGlowMat.color.setScalar(0.6 + gk * 2 + 0.2 * Math.sin(t * 2.3));

    for (let i = 0; i < 2; i++) {
      const L = lotus[i], k = s.bloom[i];
      L.bud.visible = k < 0.98;
      L.bud.scale.set(1 - k * 0.6, Math.max(0.01, 1 - k), 1 - k * 0.6);
      L.bloom.visible = k > 0.02;
      L.bloom.scale.setScalar(Math.max(0.01, k));
      L.bloom.rotation.y = (1 - k) * 1.2;
      L.g.position.y = WATER_Y + 0.4 + Math.sin(t * 1.2 + i * 3) * 0.2;
    }
    const blink = i0(s) ? Math.pow(Math.max(0, Math.sin(t * 2.6)), 6) * s.blinkA : 0;
    lotus[0].budMat.emissive.setRGB(0.55 * blink, 0.75 * blink, 0.2 * blink);
    setPool(3, (blink * 0.35 + s.bloom[0] * 0.15 * (flies.swarms[1].mode === "home" ? 1 : 0)) , cLime);
    shroomMat.color.setScalar(1.3 + 0.35 * Math.sin(t * 1.9) * Math.sin(t * 0.7));
    setPool(4, 0.28 + 0.06 * Math.sin(t * 1.9), cTeal);
    pools.instanceMatrix.needsUpdate = true;
    if (pools.instanceColor) pools.instanceColor.needsUpdate = true;

    const rp = s.ripe;
    ctHeadMat.color.setRGB(1 - rp * 0.1, 1 - rp * 0.05, 1);
    fluff.visible = rp > 0.02 && s.fluffGone < 0.98;
    fluff.scale.setScalar(Math.max(0.01, rp * (1 - s.fluffGone * 0.85)) * (1 + Math.sin(t * 2) * 0.03));

    const b = s.boat, up = s.boatUp;
    const by = -8.2 + (WATER_Y - 1.2 + 8.2) * up + Math.sin(t * 1.4) * 0.35 * up;
    boat.position.set(b.x, by, b.z);
    boat.rotation.set((1 - up) * 0.18 + Math.sin(t * 1.1) * 0.03 * up, b.a, (1 - up) * 0.3 + Math.cos(t * 1.3) * 0.04 * up);
    b.y = by;
    const bowX = b.x + Math.cos(b.a) * 10, bowZ = b.z - Math.sin(b.a) * 10;
    if (s.tied) seg(2, P.POST[0] + 0.5, 9.5, P.POST[1] + 0.5, bowX, by + 4, bowZ, 0.6);
    else ropes.setMatrixAt(2, zero);

    const px = P.PULLEY[0], py = P.PULLEY[1] - 2, pz = P.PULLEY[2];
    seg(0, px, py, pz, P.GREAT[0], gy + 0.5, P.GREAT[1]);
    const e = s.ropeEnd;
    seg(1, px + 1, py, pz, e.x, e.y, e.z);
    coil.visible = s.ropeDown < 0.5;
    ropes.instanceMatrix.needsUpdate = true;

    const bu = s.bub;
    bubble.visible = bu.on > 0.01;
    if (bubble.visible) {
      bubble.position.set(bu.x, bu.y + Math.sin(t * 1.8) * 0.8, bu.z);
      bubble.scale.setScalar(11 * bu.on);
    }
    for (let i = 0; i < NB; i++) {
      const o = RB[i];
      if (!o.on) {
        rise.setMatrixAt(i, zero);
        continue;
      }
      o.y += o.v * dt;
      o.x += Math.sin(t * 5 + i) * dt * 2;
      if (o.y > WATER_Y + 1) {
        o.on = false;
        fx.glint.emit(o.x, WATER_Y + 0.5, o.z, 0, 4, 0, 0.9, 0.4, 0xd8f8ff);
      }
      m4.makeScale(o.s, o.s, o.s).setPosition(o.x, o.y, o.z);
      rise.setMatrixAt(i, m4);
    }
    rise.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < 4; i++) {
      const f = frogs[i];
      f.pulse = Math.max(0, f.pulse - dt * 1.6);
      const sing = Math.max(f.pulse, s.choir > 0.5 ? Math.pow(Math.max(0, Math.sin(t * 4 - i * 1.4)), 4) * 0.8 : 0);
      f.sac.scale.setScalar(0.4 + sing * 0.9);
      f.sm.color.copy(f.base).multiplyScalar(0.8 + sing * 2.2);
      f.hop = Math.max(0, f.hop - dt * 3);
      f.g.position.y = WATER_Y - 0.4 + Math.sin(t * 1.2 + i * 1.7) * 0.2 + Math.sin(f.hop * Math.PI) * 3;
    }
    s.toadSing = Math.max(0, s.toadSing - dt * 1.4);
    toadSac.scale.setScalar(0.5 + s.toadSing * 0.9);
    toadSacMat.color.setScalar(0.9 + s.toadSing * 1.2);
    toad.position.y = 3 + Math.sin(t * 0.9) * 0.15 + s.peek * 1.2;
    const lo = s.leafOff, pk = s.peek;
    leaf.position.lerpVectors(leafHome, leafAway, lo);
    leaf.position.y += Math.sin(lo * Math.PI) * 18 + pk * 3;
    leaf.rotation.set(0.25 * (1 - lo) + lo * 0.05 + Math.sin(lo * Math.PI) * 1.2 - pk * 0.5, lo * 2.4, -0.15 * (1 - lo) + pk * 0.3);
    if (lo > 0.99) leaf.position.y += Math.sin(t * 1.2) * 0.2;

    flies.update(dt, t, lumi, lanternAt, greatAt, s.finale);
    for (const k in fx) fx[k].update(dt);
  }

  function i0(s) {
    return s.bloom[0] < 0.5;
  }

  function bubbleUp(x, z) {
    for (let n = 0; n < NB; n++) {
      const o = RB[n];
      o.on = true;
      o.x = x + (Math.random() - 0.5) * 14;
      o.z = z + (Math.random() - 0.5) * 8;
      o.y = -8 - Math.random() * 4;
      o.v = 4 + Math.random() * 6;
      o.s = 0.8 + Math.random() * 1.6;
    }
  }

  function onSkill(id, lumi) {
    if (id !== "gust") return;
    const f = lumi.face ?? { x: 1, y: 0 };
    state.gustT = 1;
    flies.gust(lumi.x, lumi.y, f.x, f.y);
  }

  return {
    root, state, objects, interact, update, collide, onSkill, flies, fx, lanternAt, greatAt, bubbleUp, frogs, isWater, kindAt: G.kindAt,
    points: { ...P },
  };
}
