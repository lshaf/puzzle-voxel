import * as THREE from "three";
import { VoxelModel, rng, windMaterial, makeCollider, solidMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { buildGround, groundY } from "./ground.js";
import { buildFlora, tallPalm, saplingModel, lilyModels, cactusFlower } from "./flora.js";
import { fountainModel, budModel, steleModel, archModel, grateModel, plateModel, moonStoneModel, plugModel, driftModel, duneModel, buildRuins, GLYPH, SPOUT_A, SPOUT_PHASE, RIM, PILLAR_TOP, PANELS } from "./ruins.js";
import { pondMesh, channelMesh, basinMesh, bubbleShell, waterBlob, uTime, uGlow, uLumi, uBright } from "./water.js";
import { pool } from "./particles.js";
import { trimMesh, mergeInto, shadowProxy } from "./trim.js";
import { P, FOUNT, DUNE, CHANNEL, PALMS, COLUMNS, POND } from "./layout.js";

const basic = (o = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, ...o });

function glyphGeo(i) {
  const m = new VoxelModel(0.7), rows = GLYPH[i];
  for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (rows[y][x] === "X") m.set(x, 4 - y, 0, y === 0 || x === 0 ? 0xbfe8ff : 0xffffff);
  const g = m.geometry(0);
  g.translate(-1.75, 0, 0);
  return g;
}

function beamMesh() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0 }, uTime },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOp, uTime;
      varying vec2 vUv;
      void main() {
        float a = pow(vUv.y, 0.7) * (1.0 - smoothstep(0.85, 1.0, vUv.y)) * (0.75 + 0.25 * sin(vUv.x * 37.7 + uTime * 2.0) * sin(vUv.y * 9.0 - uTime * 1.3));
        gl_FragColor = vec4(vec3(0.6, 0.85, 1.0) * a * uOp, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(new THREE.CylinderGeometry(9, 4.5, 260, 20, 1, true), mat);
  m.position.set(FOUNT.x + 0.5, 130, FOUNT.z + 0.5);
  m.renderOrder = 7;
  m.visible = false;
  return m;
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(808);
  const VIEW = [], CAST = [];

  const solid = (model, mat, cast = false) => {
    const m = model.mesh(mat);
    m.castShadow = cast;
    m.receiveShadow = true;
    return m;
  };
  const view = (model, mat, k = 0) => {
    const m = solid(model, mat);
    VIEW.push(m);
    if (k) CAST.push({ model, k, obj: m });
    return m;
  };
  const flat = (model, mat, trim = true) => {
    const m = new THREE.Mesh(model.geometry(0), mat);
    m.castShadow = m.receiveShadow = false;
    if (trim) VIEW.push(m);
    return m;
  };

  const gm = buildGround(r);
  const ground = view(gm);
  root.add(ground);
  CAST.push({ model: gm, k: 2, obj: ground, filter: (x, y) => y >= 1 });

  const props = new VoxelModel(1), glow = new VoxelModel(1);
  buildRuins(props, glow, r);
  const flora = buildFlora(r);
  for (const [k, c] of flora.m.cells) props.cells.set(k, c);
  for (const [k, c] of flora.buds.cells) props.cells.set(k, c);
  root.add(view(props, undefined, 2));
  const crownMat = windMaterial(0.022, 12);
  root.add(view(flora.can, crownMat, 2));
  root.add(view(flora.sway, windMaterial(0.07, -1)));
  const flameMat = basic();
  root.add(flat(glow, flameMat));

  const fountain = view(fountainModel(r), undefined, 2);
  fountain.position.set(FOUNT.x, 0, FOUNT.z);
  root.add(fountain);

  const spoutCaps = new THREE.InstancedMesh(budModel().geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), 3);
  spoutCaps.castShadow = false;
  spoutCaps.receiveShadow = true;
  root.add(spoutCaps);
  const spoutLocal = SPOUT_A.map((a) => [Math.round(Math.cos(a) * (RIM - 0.5)), Math.round(Math.sin(a) * (RIM - 0.5))]);
  const spoutW = spoutLocal.map(([sx, sz]) => [FOUNT.x + sx, FOUNT.z + sz]);

  const sy0 = groundY(P.CARVING[0], P.CARVING[1]);
  const stele = view(steleModel(r), undefined, 1);
  stele.position.set(P.CARVING[0], sy0, P.CARVING[1]);
  root.add(stele);

  const glyphMat = [0, 1, 2].map(() => basic());
  const glyphs = [0, 1, 2].map((i) => {
    const g = glyphGeo(i), s = SPOUT_PHASE.indexOf(i), [sx, sz] = spoutLocal[s];
    const A = new THREE.Matrix4().makeTranslation(P.CARVING[0] + 0.5, sy0 + PANELS[i] + 0.25, P.CARVING[1] + 2.02);
    const B = new THREE.Matrix4().makeTranslation(FOUNT.x + sx, 3.4, FOUNT.z + sz + 2.02);
    const mesh = new THREE.Mesh(mergeInto([[g, A], [g, B]]), glyphMat[i]);
    g.dispose();
    mesh.castShadow = mesh.receiveShadow = false;
    root.add(mesh);
    return mesh;
  });

  const ay0 = groundY(P.ARCH[0], P.ARCH[1]);
  const arch = view(archModel(r), undefined, 2);
  arch.position.set(P.ARCH[0], ay0, P.ARCH[1]);
  root.add(arch);
  const grate = solid(grateModel());
  grate.position.set(P.ARCH[0], ay0 + 2, P.ARCH[1] + 3);
  root.add(grate);
  const py0 = groundY(P.PLATE[0], P.PLATE[1]);
  const plate = solid(plateModel(r));
  plate.position.set(P.PLATE[0], py0, P.PLATE[1]);
  root.add(plate);

  const ms = moonStoneModel(), stoneMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a3c5a }), coreMat = basic();
  const sGeo = ms.m.geometry(0.03), cGeo = ms.core.geometry(0), sc = new THREE.Vector3();
  sGeo.computeBoundingBox();
  sGeo.boundingBox.getCenter(sc);
  sGeo.translate(-sc.x, -sc.y, -sc.z);
  cGeo.translate(-sc.x, -sc.y, -sc.z);
  const stoneG = new THREE.Group(), stoneM = new THREE.Mesh(sGeo, stoneMat), coreM = new THREE.Mesh(cGeo, coreMat);
  stoneM.castShadow = coreM.castShadow = false;
  stoneG.add(stoneM, coreM);
  root.add(stoneG);
  const STONE_IN = { x: P.ARCH[0] + 0.5, y: ay0 + 6, z: P.ARCH[1] - 1 };

  const shell = bubbleShell();
  shell.visible = false;
  root.add(shell);
  const blob = waterBlob();
  blob.visible = false;
  root.add(blob);

  const pg = plugModel(r), springG = new THREE.Group(), plug = solid(pg.m), rope = solid(pg.rope);
  plug.position.set(-0.5, 0, -0.5);
  rope.position.set(-0.5, 0, -0.5);
  springG.add(plug, rope);
  springG.position.set(P.SPRING[0], 0.6, P.SPRING[1]);
  root.add(springG);

  const drift = solid(driftModel(r));
  drift.position.set(P.DRIFT[0], 0, P.DRIFT[1]);
  root.add(drift);
  const dune = solid(duneModel(r));
  dune.position.set(DUNE.x, 0, DUNE.z);
  root.add(dune);

  const sapMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const sapling = solid(saplingModel(r), sapMat);
  const gy = groundY(P.SAPLING[0], P.SAPLING[1]);
  sapling.position.set(P.SAPLING[0], gy, P.SAPLING[1]);
  root.add(sapling);
  const tp = tallPalm(r), palmG = new THREE.Group(), trunk = solid(tp.m, undefined, true), crown = solid(tp.can, crownMat, true);
  palmG.add(trunk, crown);
  palmG.position.set(P.SAPLING[0], gy, P.SAPLING[1]);
  palmG.visible = false;
  root.add(palmG);

  const lm = lilyModels(), lily = {
    bud: new THREE.InstancedMesh(lm.bud.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a1a2a }), 4),
    pad: new THREE.InstancedMesh(lm.pad.geometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), 4),
    flower: new THREE.InstancedMesh(lm.flower.geometry(0), basic(), 4),
  };
  for (const k in lily) {
    lily[k].castShadow = false;
    lily[k].receiveShadow = k === "pad";
    root.add(lily[k]);
  }
  lily.flower.material.color.setScalar(1.4);

  const cy = groundY(P.CACTUS[0], P.CACTUS[1]);
  const cflower = flat(cactusFlower(), basic(), false);
  cflower.position.set(P.CACTUS[0] + 0.1, cy + 14, P.CACTUS[1] + 0.1);
  cflower.scale.setScalar(0.01);
  root.add(cflower);

  const bloomMat = basic();
  const bloom = flat(flora.bloom, bloomMat, false);
  bloom.visible = false;
  root.add(bloom);

  const pond = pondMesh(), ch = channelMesh(), basin = basinMesh();
  basin.visible = false;
  root.add(pond, ch.mesh, basin);

  const beam = beamMesh();
  root.add(beam);

  const fountLight = new THREE.PointLight(0x9fe8ff, 0, 100, 1.5);
  fountLight.position.set(FOUNT.x, 20, FOUNT.z + 6);
  root.add(fountLight);
  const warmLight = new THREE.PointLight(0xffa458, 260, 90, 1.6);
  warmLight.position.set(124, 14, 62);
  root.add(warmLight);

  root.updateMatrixWorld(true);
  for (const m of VIEW) trimMesh(m);
  root.add(shadowProxy(CAST.map(({ model, k, obj, filter }) => ({ model, k, filter, matrix: obj.matrixWorld }))));

  const fx = {
    splash: pool(root, 90, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: 70, drag: 0.98, spin: 6, floor: -1 }),
    sand: pool(root, 110, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 10, drag: 0.965, spin: 3, grow: 0.6 }),
    glint: pool(root, 80, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -3, drag: 0.98, spin: 4 }),
    jet: pool(root, 140, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: 60, drag: 0.995, spin: 3, floor: 1.5 }),
  };
  fx.glint.mesh.material.color.setScalar(2.6);
  fx.splash.mesh.material.color.setScalar(1.5);
  fx.jet.mesh.material.color.setScalar(1.7);

  const NF = 48, flowX = new Float32Array(NF + 1), flowZ = new Float32Array(NF + 1);
  {
    const lens = [];
    let total = 0;
    for (let i = 0; i < CHANNEL.length - 1; i++) {
      const L = Math.hypot(CHANNEL[i + 1][0] - CHANNEL[i][0], CHANNEL[i + 1][1] - CHANNEL[i][1]);
      lens.push(L);
      total += L;
    }
    for (let j = 0; j <= NF; j++) {
      let d = (j / NF) * total, i = 0;
      while (i < lens.length - 1 && d > lens[i]) d -= lens[i++];
      const k = Math.min(1, d / lens[i]);
      flowX[j] = CHANNEL[i][0] + (CHANNEL[i + 1][0] - CHANNEL[i][0]) * k;
      flowZ[j] = CHANNEL[i][1] + (CHANNEL[i + 1][1] - CHANNEL[i][1]) * k;
    }
  }

  const state = {
    carry: null, carryAt: { x: P.START[0], y: 22, z: P.START[1] }, shellR: 0, blob: 0,
    sap: 0, palm: 0, lily: 0, spring: 0, rope: true, plugAt: null, pondRise: 0,
    drift: 1, dune: 1, flow: 0, fill: 0, plate: 0, grate: 0,
    stoneMode: "inside", stoneAt: { ...STONE_IN }, stoneGlow: 0,
    glyph: [0, 0, 0], read: 0, spout: [0, 0, 0], spoutFlash: [0, 0, 0],
    cactus: 0, bloom: 0, beam: 0, finale: 0, glowK: 0, actors: null,
  };

  const palmObs = { x: P.SAPLING[0] + 1, z: P.SAPLING[1] + 0.5, r: 2.5, off: true };
  const obstacles = [
    ...PALMS.filter(([x, z]) => x > 4 && x < 236 && z > 4 && z < 156).map(([x, z]) => ({ x: x + 1, z: z + 1, r: 2.6 })),
    ...COLUMNS.filter((c) => c[3] !== 2).map(([x, z]) => ({ x: x + 0.5, z: z + 0.5, r: 3.8 })),
    { box: [168, 44, 186, 48] },
    { x: P.STATUE[0], z: P.STATUE[1], r: 10 },
    { x: P.CAMEL[0], z: P.CAMEL[1], r: 8 }, { x: P.CAMEL[0] - 12, z: P.CAMEL[1], r: 4 },
    { x: P.CAMEL2[0], z: P.CAMEL2[1], r: 8 }, { x: P.CAMEL2[0] + 12, z: P.CAMEL2[1], r: 4 },
    { x: FOUNT.x + 0.5, z: FOUNT.z + 0.5, r: 4 },
    { x: P.CARVING[0] + 0.5, z: P.CARVING[1], r: 4.5 },
    { box: [P.ARCH[0] - 11, P.ARCH[1] - 8, P.ARCH[0] + 11, P.ARCH[1] + 5] },
    { x: P.CACTUS[0] + 0.5, z: P.CACTUS[1] + 0.5, r: 3.5 },
    ...P.LAMPS.map(([x, z]) => ({ x: x + 0.5, z: z + 0.5, r: 3 })),
    palmObs,
  ];
  const collide = makeCollider(obstacles);

  const scarab = { x: P.SCARAB[0], z: P.SCARAB[1] };
  const objects = {
    pond, spring: springG, drift, carving: stele, arch, plate,
    get palm() { return state.palm > 0.3 ? palmG : sapling; },
    get fountain() { return state.dune > 0.35 ? dune : fountain; },
    get stone() { return stoneG; },
    camel: null, statue: null, cactus: null, scarab: null,
  };
  const interact = [
    { tag: "pond", x: 84, y: 124, r: 20 },
    { tag: "spring", x: P.SPRING[0], y: P.SPRING[1] + 3, r: 12 },
    { tag: "palm", x: P.SAPLING[0], y: P.SAPLING[1] + 5, r: 14 },
    { tag: "drift", x: P.DRIFT[0], y: P.DRIFT[1] + 4, r: 14 },
    { tag: "fountain", x: FOUNT.x, y: FOUNT.z + 17, r: 18 },
    { tag: "carving", x: P.CARVING[0], y: P.CARVING[1] + 5, r: 12 },
    { tag: "arch", x: P.ARCH[0], y: P.ARCH[1] + 12, r: 14 },
    { tag: "plate", x: P.PLATE[0], y: P.PLATE[1] + 3, r: 9 },
    { tag: "stone", get x() { return state.stoneMode === "out" ? state.stoneAt.x : -999; }, get y() { return state.stoneAt.z + 3; }, r: 12 },
    { tag: "camel", x: P.CAMEL[0], y: P.CAMEL[1] + 9, r: 13 },
    { tag: "statue", x: P.STATUE[0], y: P.STATUE[1] + 11, r: 13 },
    { tag: "cactus", x: P.CACTUS[0], y: P.CACTUS[1] - 4, r: 11 },
    { tag: "scarab", get x() { return scarab.x; }, get y() { return scarab.z; }, r: 10 },
  ];

  const o = new THREE.Object3D(), col = new THREE.Color();
  const seedPads = P.LILY.map(([x, z], i) => ({ x, z, a: i * 1.7 + 0.4 }));
  let jetCd = 0, frontCd = 0, springCd = 0, lastLily = -1, lastSpout = -1;

  function setLily(t) {
    for (let i = 0; i < 4; i++) {
      const p = seedPads[i], k = Math.max(0, Math.min(1, state.lily * 4 - i)), e = k * k * (3 - 2 * k);
      const wy = -1.25 + state.pondRise * 0.8 + Math.sin(t * 1.1 + i) * 0.08;
      o.position.set(p.x, wy, p.z);
      o.rotation.set(0, p.a + Math.sin(t * 0.4 + i) * 0.05, 0);
      o.scale.setScalar(state.lily > 0 ? 0.001 : 1);
      o.updateMatrix();
      lily.bud.setMatrixAt(i, o.matrix);
      o.scale.set(Math.max(0.001, e), 1, Math.max(0.001, e));
      o.updateMatrix();
      lily.pad.setMatrixAt(i, o.matrix);
      o.position.y = wy + 0.4;
      o.scale.setScalar(Math.max(0.001, Math.max(0, k * 1.4 - 0.4) * (1 + state.finale * 0.15)));
      o.updateMatrix();
      lily.flower.setMatrixAt(i, o.matrix);
    }
    lily.bud.instanceMatrix.needsUpdate = lily.pad.instanceMatrix.needsUpdate = lily.flower.instanceMatrix.needsUpdate = true;
  }

  function setSpouts(t) {
    for (let i = 0; i < 3; i++) {
      const k = state.spout[i], [sx, sz] = spoutW[i];
      o.position.set(sx - 0.35, 8 + k * 1.2, sz - 0.35);
      o.rotation.set(0, k * 0.785 + Math.sin(t * 6) * 0.05 * state.spoutFlash[i], 0);
      o.scale.set(1 + k * 0.35, 1 - k * 0.45, 1 + k * 0.35);
      o.updateMatrix();
      spoutCaps.setMatrixAt(i, o.matrix);
      spoutCaps.setColorAt(i, col.setScalar(1 + k * 0.6 + state.spoutFlash[i] * 1.4));
    }
    spoutCaps.instanceMatrix.needsUpdate = true;
    spoutCaps.instanceColor.needsUpdate = true;
  }

  function flowAt(a) {
    const j = Math.max(0, Math.min(NF, Math.round(a * NF)));
    return j;
  }

  function update(dt, t, lumi) {
    const s = state;
    uTime.value = t;
    s.glowK += ((lumi.glowing ? 1 : 0) - s.glowK) * Math.min(1, dt * 4);
    uGlow.value = s.glowK;
    uLumi.value.set(lumi.x, 18, lumi.y);
    uBright.value = s.finale;

    const cr = s.carry === "water" ? 4.6 : s.carry === "stone" ? 7.2 : 0;
    s.shellR += (cr - s.shellR) * Math.min(1, dt * (cr ? 5 : 9));
    const ca = s.carryAt, tx = lumi.x + 4 + Math.sin(t * 2.1) * 0.8, ty = 23 + Math.sin(t * 2.7) * 1.2, tz = lumi.y + 5;
    if (s.carry) {
      const k = Math.min(1, dt * 6);
      ca.x += (tx - ca.x) * k;
      ca.y += (ty - ca.y) * k;
      ca.z += (tz - ca.z) * k;
    }
    shell.visible = s.shellR > 0.25;
    if (shell.visible) {
      shell.position.set(ca.x, ca.y, ca.z);
      shell.scale.setScalar(s.shellR);
    }
    s.blob += ((s.carry === "water" ? 1 : 0) - s.blob) * Math.min(1, dt * 6);
    blob.visible = s.blob > 0.05;
    if (blob.visible) {
      blob.position.set(ca.x, ca.y - 0.6, ca.z);
      blob.scale.set(3 * s.blob * (1 + Math.sin(t * 5) * 0.06), 2.6 * s.blob * (1 - Math.sin(t * 5) * 0.06), 3 * s.blob);
      blob.rotation.y = t * 0.8;
    }

    if (s.stoneMode === "float") {
      s.stoneAt.x = ca.x;
      s.stoneAt.y = ca.y;
      s.stoneAt.z = ca.z;
    }
    const st = s.stoneAt;
    stoneG.position.set(st.x, st.y + (s.stoneMode === "placed" ? Math.sin(t * 1.4) * 0.4 : 0), st.z);
    stoneG.rotation.set(0, s.stoneMode === "float" || s.stoneMode === "placed" ? t * 0.7 : 0.15, s.stoneMode === "out" ? 0.2 : 0);
    const sg = s.stoneGlow, fl = 0.9 + 0.1 * Math.sin(t * 2.3);
    coreMat.color.setScalar((0.55 + sg * 2.2 + s.finale * 1.2) * fl);
    stoneMat.emissive.setRGB(0.16 + sg * 0.3, 0.24 + sg * 0.4, 0.36 + sg * 0.5);
    fountLight.intensity = (sg * 160 + s.finale * 520) * fl;

    sapMat.color.setRGB(1 - 0.05 * (1 - s.sap), 0.72 + 0.28 * s.sap, 0.45 + 0.55 * s.sap);
    const pk = s.palm, pe = pk * pk * (3 - 2 * pk);
    sapling.visible = pk < 0.35;
    sapling.scale.setScalar(1 + pk * 0.6);
    palmG.visible = pk > 0.02;
    if (palmG.visible) palmG.scale.set(0.15 + 0.85 * pe, 0.1 + 0.9 * pe, 0.15 + 0.85 * pe);
    palmObs.off = pk < 0.5;

    if (s.lily !== lastLily || s.lily > 0) {
      lastLily = s.lily;
      setLily(t);
    }

    rope.visible = s.rope;
    if (s.plugAt) plug.position.set(s.plugAt.x, s.plugAt.y, s.plugAt.z);
    plug.rotation.z = s.plugAt ? s.plugAt.rz ?? 0 : 0;
    plug.visible = !s.plugAt || s.plugAt.y > -2;
    pond.position.y = -1.3 + s.pondRise * 0.8;
    if (s.spring > 0.5) {
      springCd -= dt;
      if (springCd < 0) {
        springCd = s.spring < 1 ? 0.02 : 0.09;
        const p = s.spring < 1 ? 1 : 0.4;
        fx.splash.emit(P.SPRING[0] + (Math.random() - 0.5) * 2, 1.5, P.SPRING[1] + (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 10 * p, (24 + Math.random() * 20) * p, (Math.random() - 0.5) * 10 * p, 0.7 + Math.random() * 0.5, 0.9, Math.random() < 0.5 ? 0x9ff0ff : 0x50c8d8);
      }
    }

    drift.visible = s.drift > 0.02;
    if (drift.visible) drift.scale.set(1 + (1 - s.drift) * 0.3, s.drift, 1 + (1 - s.drift) * 0.2);
    dune.visible = s.dune > 0.02;
    if (dune.visible) dune.scale.set(1 + (1 - s.dune) * 0.12, s.dune, 1 + (1 - s.dune) * 0.12);

    const target = s.spring < 0.5 ? 0 : s.drift > 0.15 ? 0.3 : s.dune > 0.15 ? 0.9 : 1;
    if (s.flow < target) s.flow = Math.min(target, s.flow + dt * 0.22);
    else s.flow = Math.max(target, s.flow - dt * 0.1);
    ch.flow.value = s.flow < 0.005 ? -1 : s.flow;
    if (s.flow > 0.01) {
      frontCd -= dt;
      if (frontCd < 0) {
        frontCd = s.flow < target - 0.01 ? 0.03 : 0.25;
        const j = flowAt(s.flow);
        fx.splash.emit(flowX[j] + (Math.random() - 0.5) * 3, -0.6, flowZ[j] + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6, 8 + Math.random() * 8, (Math.random() - 0.5) * 6, 0.5 + Math.random() * 0.3, 0.6, 0xbff4ff);
      }
    }
    if (s.flow >= 0.999 && s.fill < 1) s.fill = Math.min(1, s.fill + dt * 0.28);
    basin.visible = s.fill > 0.005;
    basin.position.y = 1.1 + s.fill * 2.5;

    plate.position.y = py0 - s.plate * 0.7;
    grate.position.y = ay0 + 2 + s.grate * 7.5;

    for (let i = 0; i < 3; i++) {
      s.glyph[i] = Math.max(0, s.glyph[i] - dt * 0.9);
      s.spoutFlash[i] = Math.max(0, s.spoutFlash[i] - dt * 0.9);
      const lit = s.spout[SPOUT_PHASE.indexOf(i)];
      glyphMat[i].color.setScalar(0.18 + s.read * 0.35 + s.glyph[i] * 2.6 + lit * 0.9 + s.finale * 1.2 + s.glowK * 0.12);
    }
    const flashing = s.spoutFlash[0] > 0 || s.spoutFlash[1] > 0 || s.spoutFlash[2] > 0, key = s.spout[0] + s.spout[1] * 3.1 + s.spout[2] * 9.7;
    if (key !== lastSpout || flashing) {
      lastSpout = key;
      setSpouts(t);
    }

    cflower.scale.setScalar(Math.max(0.01, s.cactus));
    bloom.visible = s.bloom > 0.01;
    if (bloom.visible) {
      bloom.scale.set(1, Math.max(0.01, s.bloom), 1);
      bloomMat.color.setScalar(1.1 + 0.25 * Math.sin(t * 2));
    }
    beam.visible = s.beam > 0.01;
    beam.material.uniforms.uOp.value = s.beam * (0.8 + 0.2 * Math.sin(t * 1.7));
    flameMat.color.setScalar(1.6 + 0.3 * Math.sin(t * 9.1) * Math.sin(t * 3.7) + 0.15 * Math.sin(t * 23));
    warmLight.intensity = 240 + 40 * Math.sin(t * 9.1) * Math.sin(t * 3.7);

    if (s.finale > 0.2) {
      jetCd -= dt;
      if (jetCd < 0) {
        jetCd = 0.016;
        for (let i = 0; i < 3; i++) {
          const [sx, sz] = spoutW[i], dx = FOUNT.x - sx, dz = FOUNT.z - sz, d = Math.hypot(dx, dz);
          fx.jet.emit(sx + 0.5, 9, sz + 0.5, (dx / d) * 9 + (Math.random() - 0.5) * 1.5, 16 + Math.random() * 4, (dz / d) * 9 + (Math.random() - 0.5) * 1.5, 0.7 + Math.random() * 0.4, 1.2, Math.random() < 0.4 ? 0xffffff : 0x7ff0f0);
        }
        const a = Math.random() * 6.28;
        fx.jet.emit(FOUNT.x + 0.5, PILLAR_TOP + 6, FOUNT.z + 0.5, Math.cos(a) * 7, 30 + Math.random() * 10, Math.sin(a) * 7, 0.8 + Math.random() * 0.5, 1.6, Math.random() < 0.5 ? 0xd8fbff : 0x8ff8ff);
      }
    }
    for (const k in fx) fx[k].update(dt);
  }

  function onSkill(id, lumi) {
    const f = lumi.face ?? { x: 1, y: 0 };
    if (id === "gust") {
      for (let i = 0; i < 14; i++) {
        const d = 6 + Math.random() * 30, x = lumi.x + f.x * d + (Math.random() - 0.5) * 10, z = lumi.y + f.y * d + (Math.random() - 0.5) * 10, gy0 = groundY(x, z);
        fx.sand.emit(x, gy0 + 1 + Math.random() * 2, z, f.x * (30 + Math.random() * 30), 4 + Math.random() * 6, f.y * (30 + Math.random() * 30), 0.6 + Math.random() * 0.6, 0.9 + Math.random() * 0.6, Math.random() < 0.5 ? C.sand[0] : C.sand[3]);
      }
      world.hooks.gust?.(lumi.x, lumi.y, f.x, f.y);
    } else if (id === "grow") {
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * 6.28, x = lumi.x + Math.cos(a) * 14, z = lumi.y + Math.sin(a) * 14;
        fx.glint.emit(x, groundY(x, z) + 1, z, 0, 6 + Math.random() * 6, 0, 0.8, 0.9, i & 1 ? 0xb8ff8a : 0xfff0a0);
      }
    } else if (id === "bubble") world.hooks.bubble?.(lumi.x, lumi.y);
  }

  const world = {
    root, state, objects, interact, update, collide, onSkill, fx, hooks: {}, scarab, spoutW, flowX, flowZ,
    pondAt: POND, STONE_IN, PILLAR_TOP,
    points: { ...P, FOUNT: [FOUNT.x, FOUNT.z] },
  };
  return world;
}
