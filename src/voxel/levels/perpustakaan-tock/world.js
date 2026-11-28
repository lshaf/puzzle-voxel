import * as THREE from "three";
import { rng, wind, makeCollider } from "../../kit.js";
import { P, HOUSE, RAK, CLOCK, TALL, SLOT, LADDER, TABLE, CHAIR, SPINE_COLORS, inHouse, inSlot } from "./layout.js";
import { buildRoom } from "./room.js";
import { buildFurniture } from "./furn.js";
import { buildHouse, buildSpine, buildDrawer, buildBookmark, buildLadder, buildTallBits, buildChandelier, buildPot, buildTree, buildJug, buildGlobe, buildClock, buildGreatBook, buildBookworm } from "./props.js";
import { makeBubble, bubbleTime } from "./bubble.js";
import { pool } from "./particles.js";

const MARKS = ["red", "blue", "green"], MARK_SPARK = [0xff8a8a, 0x8ac8ff, 0x9aff9a];
const SPARK_OF = { red: 0xff6a6a, green: 0x7aff8a, blue: 0x6aa8ff, yellow: 0xffe070 };

function beamMesh() {
  const g = new THREE.BufferGeometry();
  const pos = new Float32Array([96, 76, 6, 144, 76, 6, 80, 0, 74, 160, 0, 74]);
  const uv = new Float32Array([0, 1, 1, 1, 0, 0, 1, 0]);
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.setIndex([0, 2, 1, 1, 2, 3]);
  g.computeBoundingSphere();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uK: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      uniform float uTime, uK;
      varying vec2 vUv;
      void main() {
        float edge = smoothstep(0.0, 0.28, vUv.x) * smoothstep(1.0, 0.72, vUv.x);
        float fall = smoothstep(0.0, 0.55, vUv.y) * (0.55 + 0.45 * vUv.y);
        float rays = 0.75 + 0.25 * sin(vUv.x * 23.0 + uTime * 0.4) * sin(vUv.x * 9.0 - uTime * 0.25);
        float a = edge * fall * rays * 0.16 * uK;
        gl_FragColor = vec4(vec3(0.62, 0.74, 1.0) * a, 1.0);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(g, mat);
  m.renderOrder = 4;
  return { mesh: m, mat };
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1414);

  const room = buildRoom(r);
  const furn = buildFurniture(r);
  root.add(...room.meshes, ...furn.meshes);
  const flames = furn.flames;

  const flameMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  flameMat.color.setScalar(1.7);

  const house = buildHouse(r, flames);
  root.add(house.group);

  const spines = SPINE_COLORS.map((c, i) => {
    const g = buildSpine(c, r);
    g.position.set(P.SPINES[i][0], 12, RAK.z1);
    root.add(g);
    return g;
  });
  const drawer = buildDrawer(r);
  drawer.position.set(P.DRAWER[0], 28, RAK.z1);
  root.add(drawer);

  const marks = { red: buildBookmark("red"), blue: buildBookmark("blue"), green: buildBookmark("green") };
  for (const m of Object.values(marks)) root.add(m);

  const ladder = buildLadder(r);
  root.add(ladder);
  const tall = buildTallBits(r);
  tall.lever.position.set(P.LEVER[0] - 2, 60, TALL.z1 - 2);
  tall.panel.position.set(212, 40, TALL.z1 - 1);
  tall.box.position.set(P.NICHE[0], 40, P.NICHE[1]);
  root.add(tall.lever, tall.panel, tall.box);

  const chand = buildChandelier(r, flameMat);
  chand.position.set(P.CHAND[0], P.CHAND_Y + 74, P.CHAND[1]);
  root.add(chand);

  const pot = buildPot(r);
  pot.group.position.set(P.POT[0], 0, P.POT[1]);
  const tree = buildTree(r);
  tree.group.position.set(0, 9, 0);
  tree.group.scale.setScalar(0.001);
  tree.group.visible = false;
  pot.group.add(tree.group);
  root.add(pot.group);

  const jug = buildJug(r);
  jug.position.set(P.JUG[0], TABLE.h, P.JUG[1]);
  const globe = buildGlobe(r);
  globe.group.position.set(P.GLOBE[0], TABLE.h, P.GLOBE[1]);
  const clock = buildClock(r);
  const book = buildGreatBook(r);
  const worm = buildBookworm(r);
  worm.group.position.set(P.WORM[0], 9, P.WORM[1]);
  root.add(jug, globe.group, clock.group, book.group, worm.group);

  const beam = beamMesh();
  root.add(beam.mesh);

  const FL = flames.length;
  const flameInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 2, 1.1), new THREE.MeshBasicMaterial({ color: 0xffc468 }), FL);
  flameInst.material.color.multiplyScalar(1.8);
  flameInst.frustumCulled = false;
  flameInst.castShadow = false;
  root.add(flameInst);

  const bub = { pebble: makeBubble(8.5), water: makeBubble(5) };
  root.add(bub.pebble.group, bub.water.group);
  const waterBall = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), new THREE.MeshBasicMaterial({ color: 0x6ac8ff }));
  waterBall.material.color.multiplyScalar(1.2);
  bub.water.group.add(waterBall);

  const chandLight = new THREE.PointLight(0xffb060, 240, 150, 1.4);
  chandLight.position.set(P.CHAND[0], P.CHAND_Y - 6, P.CHAND[1]);
  const magic = new THREE.PointLight(0xfff0c0, 0, 70, 1.5);
  const bookLight = new THREE.PointLight(0xffd88a, 0, 120, 1.4);
  bookLight.position.set(P.BOOK[0] + 4, 34, P.BOOK[1] + 12);
  root.add(chandLight, magic, bookLight);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2.2);
  const fx = {
    spark: pool(root, 120, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
    puff: pool(root, 50, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x403028 }), { grow: 1.5, drag: 0.95, spin: 0.7, fadeIn: 0.1 }),
    paper: pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x3a3020 }), { gravity: 6, drag: 0.95, spin: 4, fadeIn: 0.03 }),
    drop: pool(root, 40, new THREE.MeshBasicMaterial({ color: 0x9ad8ff }), { gravity: 50, drag: 0.99, spin: 0, fadeIn: 0.02 }),
  };
  for (const k of ["paper", "puff"]) fx[k].mesh.geometry = fx[k].mesh.geometry.clone().scale(1, 0.25, 1);

  const mk = (x, y, z) => ({ x, y, z, rx: 0, ry: 0, rz: 0, s: 1, vis: true });
  const state = {
    inside: 0, open: 0, read: 0, pull: [0, 0, 0, 0], drawer: 0,
    ladderX: LADDER.from, panel: 0, lever: 0, lid: 0, dance: 0, chandSway: 0, chandKick: 0,
    wet: 0, tree: 0, shake: 0, cover: 0, flip: -1, stars: 0, story: 0, glowAll: 0,
    globeSpin: 0, globeAngle: 0, worm: 0, catHold: 0,
    mark: {
      red: mk(P.DRAWER[0], 29.5, RAK.z1 - 4),
      blue: mk(P.NICHE[0], 42, P.NICHE[1]),
      green: mk(P.POT[0] + 1, 51, P.POT[1] + 1),
    },
    follow: null,
    bub: { pebble: bub.pebble, water: bub.water },
  };
  state.mark.red.rx = -Math.PI / 2;
  state.mark.red.vis = false;
  state.mark.blue.vis = false;
  state.mark.green.vis = false;

  const doorPlug = { box: [HOUSE.door0, HOUSE.z1 - 4, HOUSE.door1, HOUSE.z1] };
  const slotPlug = { box: [SLOT.x0, SLOT.z0, SLOT.x1, SLOT.z1] };
  const ladderBox = { box: [LADDER.from - 6, 18, LADDER.from + 6, 31] };
  const { x0: hx0, x1: hx1, z0: hz0, z1: hz1 } = HOUSE;
  const obstacles = [
    { box: [0, 0, SLOT.x0, 13] }, { box: [SLOT.x1, 0, 240, 13] }, { box: [SLOT.x0, 0, SLOT.x1, 5] },
    { box: [0, 0, 9, 136] }, { box: [231, 0, 240, 136] },
    { box: [RAK.x0, 0, RAK.x1, RAK.z1] },
    { x: P.TOCK[0], z: P.TOCK[1], r: 4 },
    { box: P.LECTERN },
    { box: [CLOCK.x0, 0, CLOCK.x1, CLOCK.z1] }, { box: [TALL.x0, 0, TALL.x1, TALL.z1] },
    slotPlug, ladderBox,
    { x: P.POT[0], z: P.POT[1], r: 7 },
    { box: [hx0, hz0, hx1, hz0 + 4] }, { box: [hx0, hz0, hx0 + 4, hz1] }, { box: [hx1 - 4, hz0, hx1, hz1] },
    { box: [hx0, hz1 - 4, HOUSE.door0, hz1] }, { box: [HOUSE.door1, hz1 - 4, hx1, hz1] }, doorPlug,
    { box: [TABLE.x0, TABLE.z0, TABLE.x1, TABLE.z1] },
    { box: [CHAIR.x0, CHAIR.z0, CHAIR.x1, CHAIR.z0 + 6] }, { box: [CHAIR.x0, CHAIR.z0, CHAIR.x0 + 4, CHAIR.z1] }, { box: [CHAIR.x1 - 4, CHAIR.z0, CHAIR.x1, CHAIR.z1] },
    ...P.CANDLES.map(([x, z]) => ({ x, z, r: 3 })),
    ...P.PILES.map(([x, z]) => ({ x, z, r: 6 })),
  ];
  const base = makeCollider(obstacles);
  function collide(p, radius = 5) {
    const small = !!p.small;
    doorPlug.off = small;
    slotPlug.off = small;
    if (!small && inSlot(p.x, p.y)) p.y = SLOT.z1 + radius;
    base(p, radius);
  }

  const objects = {
    house: house.group, riddle: house.group, drawer, ladder, musicbox: tall.box, chandelier: chand, pot: pot.group, jug, globe: globe.group,
    slot: marks.green, clock: clock.group, book: book.group, worm: worm.group,
  };
  SPINE_COLORS.forEach((c, i) => (objects[`spine_${c}`] = spines[i]));

  const interact = [
    { tag: "house", x: (HOUSE.door0 + HOUSE.door1) / 2, y: HOUSE.z1 + 7, r: 12 },
    { tag: "riddle", x: P.RIDDLE[0], y: P.RIDDLE[1] + 5, get r() { return inHouseNow ? 10 : -30; } },
    ...SPINE_COLORS.map((c, i) => ({ tag: `spine_${c}`, x: P.SPINES[i][0], y: RAK.z1 + 6, r: 4 })),
    { tag: "drawer", x: P.DRAWER[0], y: RAK.z1 + 8, get r() { return state.drawer > 0.5 && state.mark.red.vis ? 6 : -30; } },
    { tag: "ladder", get x() { return state.ladderX; }, y: LADDER.z0 + 6, r: 12 },
    { tag: "musicbox", x: P.NICHE[0], y: TALL.z1 + 8, get r() { return state.panel > 0.5 ? 10 : -30; } },
    { tag: "chandelier", x: P.CHAND[0], y: P.CHAND[1], r: 12 },
    { tag: "pot", x: P.POT[0], y: P.POT[1] + 9, r: 10 },
    { tag: "jug", x: P.JUG[0], y: TABLE.z1 + 7, r: 10 },
    { tag: "globe", x: P.GLOBE[0], y: TABLE.z1 + 7, r: 10 },
    { tag: "slot", x: (SLOT.x0 + SLOT.x1) / 2, y: SLOT.z1 + 4, r: 6 },
    { tag: "clock", x: (CLOCK.x0 + CLOCK.x1) / 2 - 2, y: CLOCK.z1 + 6, r: 5 },
    { tag: "book", x: P.BOOK[0], y: P.LECTERN[3] + 7, r: 14 },
    { tag: "worm", x: P.WORM[0], y: P.WORM[1] - 4, r: 8 },
  ];

  const dummy = new THREE.Object3D();
  let inHouseNow = false, smokeCd = 0, sparkCd = 0;
  const flick = (t, i) => 0.82 + 0.1 * Math.sin(t * 11 + i * 1.7) + 0.08 * Math.sin(t * 23.3 + i * 4.1);

  function update(dt, t, lumi) {
    const s = state;
    wind.value = t;
    bubbleTime.value = t;
    inHouseNow = inHouse(lumi.x, lumi.y);
    const openTarget = inHouseNow ? 1 : 0;
    s.open += (openTarget - s.open) * Math.min(1, dt * 3.2);
    house.roof.position.y = s.open * 22 + Math.sin(t * 1.6) * 0.6 * s.open;
    house.roof.position.z = -s.open * 14;
    house.roof.rotation.x = -s.open * 0.3;
    house.pageMat.color.setScalar(0.22 + s.read * (1.35 + 0.15 * Math.sin(t * 3)));

    for (let i = 0; i < 4; i++) {
      const sp = spines[i], k = s.pull[i];
      sp.position.z = RAK.z1 + k * 4;
      sp.rotation.x = k * 0.22;
    }
    drawer.position.z = RAK.z1 + s.drawer * 8;

    ladder.position.set(s.ladderX, 0, LADDER.z0);
    ladderBox.box[0] = s.ladderX - 6;
    ladderBox.box[2] = s.ladderX + 6;
    tall.lever.rotation.x = s.lever * 0.55;
    tall.panel.rotation.y = s.panel * 1.9;
    tall.lid.rotation.x = -s.lid * 1.6;
    tall.dancer.scale.setScalar(Math.max(0.001, s.dance));
    tall.dancer.rotation.y = t * 3;
    tall.dancer.position.y = 4 + s.dance * 3;

    s.chandKick *= Math.pow(0.4, dt);
    chand.rotation.z = Math.sin(t * 0.8) * 0.012 + Math.sin(t * 2.6) * s.chandKick * 0.08;
    chand.rotation.x = Math.cos(t * 0.7) * 0.01 + Math.cos(t * 2.2) * s.chandKick * 0.05;
    chandLight.intensity = 230 * flick(t, 0);
    flameMat.color.setScalar(1.6 * flick(t, 3));

    pot.soilMat.color.setScalar(1 - s.wet * 0.55);
    tree.group.visible = s.tree > 0.002;
    tree.group.scale.set(0.2 + s.tree * 0.8, Math.max(0.001, s.tree), 0.2 + s.tree * 0.8);
    tree.group.rotation.z = Math.sin(t * 9) * s.shake * 0.06;
    tree.group.rotation.x = Math.cos(t * 7) * s.shake * 0.04;

    s.globeAngle += (0.15 + s.globeSpin * 9) * dt;
    s.globeSpin *= Math.pow(0.5, dt);
    globe.sphere.rotation.y = s.globeAngle;

    clock.pend.rotation.z = Math.sin(t * Math.PI) * 0.22;
    clock.hands[0].rotation.z = -t * 0.01 - 1.2;
    clock.hands[1].rotation.z = -t * 0.12;

    book.cover.rotation.z = s.cover * Math.PI;
    book.leftPages.scale.y = Math.max(0.001, s.cover * 3);
    if (s.flip >= 0) {
      book.flip.visible = true;
      book.flip.rotation.z = s.flip * Math.PI;
      book.flip.position.y = P.LECTERN_H + 4 + Math.sin(s.flip * Math.PI) * 2;
    } else book.flip.visible = false;
    book.starMesh.visible = s.stars > 0.01;
    book.starMat.color.setScalar(s.stars * (1.3 + 0.25 * Math.sin(t * 2.5)) + s.story * 0.6);
    bookLight.intensity = s.stars * 160 + s.story * 260 + s.glowAll * 120;
    beam.mat.uniforms.uTime.value = t;
    beam.mat.uniforms.uK.value = 1 + s.story * 1.2;

    worm.head.position.y = 1 + Math.max(0, Math.sin(t * 0.9)) * 2.4 + s.worm * 2;
    worm.head.rotation.y = Math.sin(t * 1.7) * 0.5;

    for (let mi = 0; mi < 3; mi++) {
      const key = MARKS[mi], m = s.mark[key], g = marks[key];
      g.visible = m.vis;
      if (!m.vis) continue;
      if (s.follow === key) {
        const sm = lumi.small ? 0.55 : 1;
        m.x = lumi.x + 4 * sm;
        m.y = 13 + Math.sin(t * 4) * 0.5;
        m.z = lumi.y + 3;
        m.rx = 0;
        m.rz = 0.3;
        m.ry = Math.sin(t * 2) * 0.3;
        m.s = sm;
      }
      g.position.set(m.x, m.y, m.z);
      g.rotation.set(m.rx, m.ry, m.rz);
      g.scale.setScalar(m.s);
    }

    for (let bi = 0; bi < 2; bi++) {
      const b = bi ? bub.water : bub.pebble;
      b.group.visible = b.on > 0.01;
      if (!b.group.visible) continue;
      b.group.position.set(b.x, b.y, b.z);
      b.group.scale.setScalar(Math.max(0.001, b.on) * (1 + Math.sin(t * 3.1) * 0.03));
    }

    let mag = 0;
    if (s.read > 0 && s.read < 1 || inHouseNow && lumi.glowing) {
      magic.position.set(P.RIDDLE[0], 16, P.RIDDLE[1] + 4);
      magic.color.setHex(0xfff0c0);
      mag = 90 * Math.max(s.read > 0 && s.read < 1 ? 1 : 0, lumi.glowing && inHouseNow ? 0.6 : 0);
    } else if (s.panel > 0.05 && s.lid < 1) {
      magic.position.set(P.NICHE[0], 50, TALL.z1 + 6);
      magic.color.setHex(0xffd0f0);
      mag = 110 * s.panel;
    }
    magic.intensity += (mag - magic.intensity) * Math.min(1, dt * 5);

    for (let i = 0; i < FL; i++) {
      const [x, y, z, k] = flames[i], f = flick(t, i);
      dummy.position.set(x + Math.sin(t * 13 + i) * 0.12, y + (f - 0.9) * 0.6, z);
      dummy.scale.set(k * (0.9 + 0.2 * f), k * (0.7 + 0.5 * f) * (1 + s.glowAll * 0.4), k * (0.9 + 0.2 * f));
      dummy.rotation.set(0, t * 0.5 + i, 0);
      dummy.updateMatrix();
      flameInst.setMatrixAt(i, dummy.matrix);
    }
    flameInst.instanceMatrix.needsUpdate = true;

    smokeCd -= dt;
    if (smokeCd < 0) {
      smokeCd = 0.35;
      const [sx, sy, sz] = house.smoke;
      fx.puff.emit(sx + (r() - 0.5), sy + house.roof.position.y, sz + house.roof.position.z, (r() - 0.5) * 2, 5 + r() * 3, (r() - 0.5) * 2, 1.2 + r(), 2.4, 0xd8c8c0);
    }
    sparkCd -= dt;
    if (sparkCd < 0) {
      sparkCd = 0.12;
      if (s.read >= 1 && s.drawer < 1 && r() < 0.5) {
        const i = Math.floor(r() * 4);
        fx.spark.emit(P.SPINES[i][0] + (r() - 0.5) * 5, 14 + r() * 12, RAK.z1 + 1, 0, 3, 2, 0.35, 0.8, SPARK_OF[SPINE_COLORS[i]]);
      }
      for (let mi = 0; mi < 3; mi++) {
        const m = s.mark[MARKS[mi]];
        if (m.vis && r() < 0.45) fx.spark.emit(m.x + (r() - 0.5) * 3, m.y + r() * 8 * m.s, m.z + 1, 0, 3, 0, 0.3, 0.7, MARK_SPARK[mi]);
      }
      if (s.tree >= 1 && s.mark.green.vis && s.follow !== "green" && r() < 0.3) fx.spark.emit(P.POT[0] + (r() - 0.5) * 20, 30 + r() * 20, P.POT[1] + (r() - 0.5) * 14, 0, -2, 0, 0.3, 1, 0xe8ffc0);
    }
    fx.spark.update(dt);
    fx.puff.update(dt);
    fx.paper.update(dt);
    fx.drop.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx, marks, book, tree, spines,
    points: { ...P, HOUSE, SLOT, LADDER, TALL, RAK, TABLE, CHAIR, CLOCK },
    flames,
  };
}
