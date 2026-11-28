import * as THREE from "three";
import { rng, wind, makeCollider, glowMat } from "../../kit.js";
import { P, HOUSE, CASTLE, DOOR, GEAR, FUNGI, TRUNK, RAISE, DECK, VOID_L, VOID_R, BEHIND, PLAT_L, PLAT_R, inHouse, inCastle, onPlatL, onPlatR } from "./layout.js";
import { buildTerrain } from "./terrain.js";
import { buildTree } from "./tree.js";
import { buildHouse, buildLantern, buildRing, buildHeart, buildCave, buildBoulder, buildFountain, buildCatmint, buildSeed, buildBeam } from "./props1.js";
import { buildDoor, buildWindmill, buildClock, buildFungi, buildGear, buildHive, buildVolcano, buildNest, buildGlyphs, buildStar } from "./props2.js";
import { buildPlatforms } from "./props3.js";
import { makeBubble, bubbleTime } from "./bubble.js";
import { pool } from "./particles.js";

const STAR_HOME = [[P.BELL[0], 34, P.BELL[1] + 1], [P.STAR_CASTLE[0], 9, P.STAR_CASTLE[1]], [P.POT[0], 38, P.POT[1] + 1]];
const NEST_SPOT = [[-4.5, 6, -2], [4.5, 6, -2], [0, 6, 3.5]];

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(2020);
  const ter = buildTerrain(r);
  const tree = buildTree(r);
  root.add(ter.mesh, ter.ground, ter.flowers, ...Object.values(tree.meshes), tree.eyes, tree.smile);

  const house = buildHouse(r), lantern = buildLantern(r), ring = buildRing(r), heart = buildHeart(r), cave = buildCave(r), boulder = buildBoulder(r);
  const fountain = buildFountain(r), catmint = buildCatmint(r), seed = buildSeed(r), beam = buildBeam();
  const door = buildDoor(r), mill = buildWindmill(r), clock = buildClock(r), fungi = buildFungi(r), gear = buildGear(r), hive = buildHive(r), volcano = buildVolcano(r);
  const nest = buildNest(r), glyphs = buildGlyphs(), stars = [0, 1, 2].map((i) => buildStar(r, i));
  const plat = buildPlatforms(r);
  root.add(house.group, lantern.group, ring.group, heart.group, cave.group, boulder.group, fountain.group, catmint.group, seed.mesh, beam);
  root.add(door.group, mill.group, clock.group, fungi.mesh, gear, hive.group, volcano.group, nest.group, glyphs.mesh, plat.L.group, plat.R.group);
  for (const s of stars) root.add(s.mesh);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2);
  const fx = {
    spark: pool(root, 160, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
    puff: pool(root, 70, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x4a3a5a }), { grow: 1.4, drag: 0.95, spin: 0.7, fadeIn: 0.1 }),
    leaf: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a3a3a }), { gravity: 5, drag: 0.95, spin: 4, fadeIn: 0.03 }),
    drop: pool(root, 60, new THREE.MeshBasicMaterial({ color: 0x9ad8ff }), { gravity: 50, drag: 0.99, spin: 0, fadeIn: 0.02 }),
  };
  fx.leaf.mesh.geometry = fx.leaf.mesh.geometry.clone().scale(1, 0.25, 1);

  const FOGN = 34;
  const fogMat = new THREE.MeshLambertMaterial({ color: 0xe8dcff, emissive: 0x4a3a6a, transparent: true, opacity: 0.55, depthWrite: false });
  const fogMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), fogMat, FOGN);
  fogMesh.frustumCulled = false;
  fogMesh.renderOrder = 3;
  root.add(fogMesh);
  const fogP = [];
  for (let i = 0; i < FOGN; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * (P.FOG_R - 6);
    fogP.push({ x: P.FOG[0] + Math.cos(a) * d, z: P.FOG[1] + Math.sin(a) * d * 0.8, y: 3 + r() * 12, s: 10 + r() * 9, ph: r() * 6.28, vx: 0, vz: 0 });
  }

  const bub = { water: makeBubble(5), sap: makeBubble(7), star: makeBubble(6), pebble: makeBubble(8) };
  for (const b of Object.values(bub)) root.add(b.group);
  const waterBall = new THREE.Mesh(new THREE.IcosahedronGeometry(3.2, 1), new THREE.MeshBasicMaterial({ color: 0x6ac8ff }));
  waterBall.material.color.multiplyScalar(1.2);
  bub.water.group.add(waterBall);

  const heartLight = new THREE.PointLight(0xffb8e8, 0, 120, 1.3);
  heartLight.position.set(P.HEART[0], 16, P.HEART[1] + 4);
  const doorLight = new THREE.PointLight(0xffd88a, 0, 130, 1.3);
  doorLight.position.set(DOOR.x, 18, DOOR.front + 8);
  const magic = new THREE.PointLight(0xbffcff, 0, 90, 1.4);
  root.add(heartLight, doorLight, magic);

  const star = (i) => ({ x: STAR_HOME[i][0], y: STAR_HOME[i][1], z: STAR_HOME[i][2], s: 1, vis: false, b: 0.3, spin: 0, sleep: 1 });
  const state = {
    act: 1, dawn: 0, rise: 0, party: 0, hiveKick: 0,
    fog: 1, lamp: 0, houseDoor: 0, houseLid: 0, ring: 0,
    seed: { x: HOUSE.x - 3, y: 5.5, z: HOUSE.z - 3, vis: true, follow: false },
    boulder: { x: P.BOULDER[0], z: P.BOULDER[1], rot: 0 }, crystal: 0, beam: 0,
    catmint: 0, cork: 0, water: 0, lever: 0, orbs: [0, 0, 0], heart: 0, veins: 0, fruit: 0.25,
    ice: 1, sailSpeed: 0, sailAng: 0, stoneL: 0, stoneR: 0,
    fungi: [0, 0, 0], gear: { x: GEAR[0], y: GEAR[2], z: GEAR[1], rx: 0, rz: 0, vis: true, at: "trunk" }, clock: 0, cuckoo: 0,
    plate: 0, button: 0, door: 0, sun: 0, sap: { x: P.SAP[0], y: 6, z: P.SAP[1], vis: true },
    platL: 1, platR: 1, nest: 1, lamp3: 0, beamAng: 0, cloud: 1, bellSwing: 0, dandelion: 0, fluff: 1,
    shipKick: 0, pineKick: 0, volcanoKick: 0, catmintKick: 0,
    stars: [star(0), star(1), star(2)], glyph: glyphs.uB, glyphShow: 0, wake: 0,
    bub, follow: null,
  };
  const s = state;

  const housePlug = { box: [HOUSE.x - 3, HOUSE.front - 4, HOUSE.x + 3, HOUSE.front] };
  const castlePlug = { box: [317 - 4, CASTLE.z1 - 3, 317 + 4, CASTLE.z1] };
  const voidL = { box: VOID_L }, voidR = { box: VOID_R };
  const nestBlock = { x: P.NEST[0], z: P.NEST[1], r: 10, off: true };
  const boulderBlock = { x: P.BOULDER[0], z: P.BOULDER[1], r: 7 };
  const hx0 = HOUSE.x - 12, hx1 = HOUSE.x + 12, hz0 = HOUSE.z - 12, hz1 = HOUSE.front;
  const act3 = [
    { x: P.LIGHTHOUSE[0], z: P.LIGHTHOUSE[1], r: 6 }, { x: P.BELL[0] - 8, z: P.BELL[1], r: 2 }, { x: P.BELL[0] + 9, z: P.BELL[1], r: 2 },
    { x: P.SHIP[0], z: P.SHIP[1], r: 7 }, { x: P.POT[0], z: P.POT[1], r: 5 }, { x: P.PINECONE[0] - 4, z: P.PINECONE[1], r: 2 }, { x: P.PINECONE[0] + 4, z: P.PINECONE[1], r: 2 },
    { box: [CASTLE.x0, CASTLE.z0, CASTLE.x1, CASTLE.z0 + 3] }, { box: [CASTLE.x0, CASTLE.z0, CASTLE.x0 + 3, CASTLE.z1] }, { box: [CASTLE.x1 - 3, CASTLE.z0, CASTLE.x1, CASTLE.z1] },
    { box: [CASTLE.x0, CASTLE.z1 - 3, 313, CASTLE.z1] }, { box: [321, CASTLE.z1 - 3, CASTLE.x1, CASTLE.z1] },
  ];
  for (const o of act3) o.off = true;
  const obstacles = [
    { x: TRUNK.x, z: TRUNK.z, r: 37 }, { box: BEHIND }, voidL, voidR,
    { box: [hx0, hz0, hx1, hz0 + 4] }, { box: [hx0, hz0, hx0 + 4, hz1] }, { box: [hx1 - 4, hz0, hx1, hz1] },
    { box: [hx0, hz1 - 4, HOUSE.x - 3, hz1] }, { box: [HOUSE.x + 3, hz1 - 4, hx1, hz1] }, housePlug,
    { x: P.LANTERN[0], z: P.LANTERN[1], r: 3 }, { x: P.HEART[0], z: P.HEART[1], r: 9 }, boulderBlock,
    { box: [286, 204, 326, 234] }, { x: P.FOUNTAIN[0], z: P.FOUNTAIN[1], r: 10 },
    { x: P.WINDMILL[0], z: P.WINDMILL[1], r: 7 }, { box: [P.CLOCK[0] - 6, P.CLOCK[1] - 5, P.CLOCK[0] + 6, P.CLOCK[1] + 5] },
    { x: P.HIVE[0] - 6, z: P.HIVE[1], r: 2 }, { x: P.VOLCANO[0], z: P.VOLCANO[1], r: 11 }, nestBlock,
    ...P.TOCK.map(([x, z]) => ({ x, z, r: 3 })),
    ...act3,
  ];
  const base = makeCollider(obstacles);
  function collide(p, radius = 5) {
    const small = !!p.small;
    housePlug.off = small && s.houseDoor >= 1;
    castlePlug.off = small;
    if (!small && inHouse(p.x, p.y)) p.y = HOUSE.front + radius + 1;
    if (!small && inCastle(p.x, p.y) && s.act >= 3) p.y = CASTLE.z1 + radius + 1;
    base(p, radius);
    if (s.act >= 3 && !castlePlug.off) {
      const [x0, z0, x1, z1] = castlePlug.box, cx = Math.max(x0, Math.min(x1, p.x)), cz = Math.max(z0, Math.min(z1, p.y));
      const d = Math.hypot(p.x - cx, p.y - cz);
      if (d < radius && d > 0.001) {
        p.x = cx + ((p.x - cx) / d) * radius;
        p.y = cz + ((p.y - cz) / d) * radius;
      } else if (d <= 0.001) p.y = z1 + radius;
    }
  }
  function openAct3() {
    voidL.off = true;
    voidR.off = true;
    nestBlock.off = false;
    for (const o of act3) o.off = false;
  }

  const objects = {
    house: house.group, lantern: lantern.group, ring: ring.group, heart: heart.group, boulder: boulder.group, cave: cave.group, fountain: fountain.group,
    windmill: mill.group, clock: clock.group, fungi: gear, gear, door: door.group, hive: hive.group, volcano: volcano.group, nest: nest.group,
    lighthouse: plat.L.lighthouse.group, bell: plat.L.bell.group, ship: plat.L.ship.group, castle: plat.R.castle.group, pot: plat.R.pot.group, pinecone: plat.R.pine.group,
  };
  const up = (k) => (k < 0.99 ? -30 : 0);
  const interact = [
    { tag: "house", x: HOUSE.x, y: HOUSE.front + 7, r: 12 },
    { tag: "lantern", x: P.LANTERN[0], y: P.LANTERN[1] + 6, r: 10 },
    { tag: "ring", x: P.RING[0], y: P.RING[1] + 4, r: 12 },
    { tag: "heart", x: P.HEART[0], y: P.HEART[1] + 13, r: 14 },
    { tag: "boulder", get x() { return s.boulder.x - 4; }, get y() { return s.boulder.z + 8; }, get r() { return s.boulder.rot > 0 ? -30 : 10; } },
    { tag: "cave", x: P.MOUTH[0], y: P.MOUTH[1] + 7, r: 12 },
    { tag: "fountain", x: P.FOUNTAIN[0] + 4, y: P.FOUNTAIN[1] + 13, r: 14 },
    { tag: "windmill", x: P.WINDMILL[0], y: P.WINDMILL[1] + 14, r: 12 },
    { tag: "clock", x: P.CLOCK[0], y: P.CLOCK[1] + 13, r: 12 },
    { tag: "fungi", x: FUNGI[0][0] + 4, y: FUNGI[0][1] + 13, get r() { return s.gear.at === "trunk" ? 12 : -30; } },
    { tag: "gear", get x() { return s.gear.x; }, get y() { return s.gear.z + 6; }, get r() { return s.gear.at === "ground" ? 10 : -30; } },
    { tag: "door", x: DOOR.x, y: DOOR.front + 12, r: 14 },
    { tag: "hive", x: P.HIVE[0], y: P.HIVE[1] + 10, r: 10 },
    { tag: "volcano", x: P.VOLCANO[0], y: P.VOLCANO[1] + 14, r: 12 },
    { tag: "nest", x: P.NEST[0], y: P.NEST[1] + 14, get r() { return s.nest < 0.02 ? 14 : -30; } },
    { tag: "lighthouse", x: P.LIGHTHOUSE[0] + 4, y: P.LIGHTHOUSE[1] + 12, get r() { return up(1 - s.platL) + 12; } },
    { tag: "bell", x: P.BELL[0], y: P.BELL[1] + 12, get r() { return up(1 - s.platL) + 12; } },
    { tag: "ship", x: P.SHIP[0], y: P.SHIP[1] + 10, get r() { return up(1 - s.platL) + 10; } },
    { tag: "castle", x: 317, y: CASTLE.z1 + 7, get r() { return up(1 - s.platR) + 12; } },
    { tag: "pot", x: P.POT[0], y: P.POT[1] + 10, get r() { return up(1 - s.platR) + 10; } },
    { tag: "pinecone", x: P.PINECONE[0], y: P.PINECONE[1] + 9, get r() { return up(1 - s.platR) + 10; } },
  ];

  const platY = (k) => k * RAISE;
  function groundAt(x, z) {
    let h = tree.groundH(x, z);
    if (onPlatL(x, z)) h = Math.max(h, platY(s.platL) + DECK);
    if (onPlatR(x, z)) h = Math.max(h, platY(s.platR) + DECK);
    return h;
  }

  const dummy = new THREE.Object3D(), m4 = new THREE.Matrix4(), v3 = new THREE.Vector3(), v3b = new THREE.Vector3();
  let fogShown = FOGN, lastAct = 0;
  const heartGemCol = new THREE.Color(), dull = new THREE.Color(0xb89ad0), bright = new THREE.Color(0xffe8f8);

  function update(dt, t, lumi) {
    wind.value = t;
    bubbleTime.value = t;
    tree.veinMat.uniforms.uTime.value = t;
    tree.veinMat.uniforms.uProg.value = s.veins;
    tree.meshes.veins.visible = s.veins > 0.001;
    tree.fruitMat.color.setScalar(s.fruit * (1 + 0.12 * Math.sin(t * 2)));
    glowMat.color.setScalar(0.9 + 0.1 * Math.sin(t * 2.2));
    tree.eyes.visible = s.wake > 0.01;
    tree.eyes.scale.y = Math.max(0.05, s.wake);
    tree.smile.visible = s.wake > 0.01;
    tree.smile.scale.setScalar(Math.max(0.001, s.wake));
    tree.lidMat.color.setScalar(1.4 + 0.2 * Math.sin(t * 3));

    const lin = inHouse(lumi.x, lumi.y);
    s.houseLid += ((lin ? 1 : 0) - s.houseLid) * Math.min(1, dt * 3);
    house.lid.position.y = s.houseLid * 16;
    house.lid.position.z = -s.houseLid * 10;
    house.lid.rotation.x = -s.houseLid * 0.35;
    house.door.rotation.y = -s.houseDoor * 1.6;
    house.winMat.color.setScalar(0.22 + s.lamp * 1.25);
    lantern.glowMat.color.setScalar(0.2 + s.lamp * (1.5 + 0.15 * Math.sin(t * 4)));
    ring.group.scale.y = 1 + Math.sin(t * 9) * 0.12 * s.ring;
    ring.mat.emissive.setScalar(0.12 + s.ring * 0.25);
    s.ring = Math.max(0, s.ring - dt * 0.4);

    const sd = s.seed;
    seed.mesh.visible = sd.vis;
    if (sd.vis) {
      if (sd.follow) {
        const k = lumi.small ? 0.5 : 1;
        sd.x = lumi.x + 4 * k;
        sd.y = 14 + Math.sin(t * 4) * 0.6;
        sd.z = lumi.y + 3;
        seed.mesh.scale.setScalar(k);
      } else seed.mesh.scale.setScalar(1);
      seed.mesh.position.set(sd.x, sd.y, sd.z);
      seed.mesh.rotation.y = t * 1.5;
      seed.mat.color.setScalar(1.3 + 0.3 * Math.sin(t * 5));
    }

    let fi = 0;
    fogShown = s.fog > 0.01 ? FOGN : 0;
    for (let i = 0; i < FOGN && s.fog > 0.01; i++) {
      const f = fogP[i];
      f.x += f.vx * dt;
      f.z += f.vz * dt;
      dummy.position.set(f.x + Math.sin(t * 0.3 + f.ph) * 3, f.y + Math.sin(t * 0.5 + f.ph) * 1, f.z + Math.cos(t * 0.25 + f.ph) * 2);
      const sc = f.s * Math.min(1, s.fog * 1.2);
      dummy.scale.set(sc, sc * 0.55, sc * 0.8);
      dummy.rotation.set(0, f.ph + t * 0.05, 0);
      dummy.updateMatrix();
      fogMesh.setMatrixAt(fi++, dummy.matrix);
    }
    fogMesh.count = fi;
    fogMesh.visible = fi > 0;
    if (fi) fogMesh.instanceMatrix.needsUpdate = true;
    fogMat.opacity = 0.55 * Math.min(1, s.fog * 1.5);

    for (let i = 0; i < 3; i++) {
      const k = s.orbs[i], sk = heart.sockets[i];
      dummy.position.set(sk[0], sk[1] + 2 + Math.sin(t * 2 + i) * 0.5 * k, sk[2]);
      dummy.scale.setScalar(Math.max(0.0001, k));
      dummy.rotation.set(t, t * 0.7, 0);
      dummy.updateMatrix();
      heart.orbs.setMatrixAt(i, dummy.matrix);
    }
    heart.orbs.instanceMatrix.needsUpdate = true;
    const hk = (s.orbs[0] + s.orbs[1] + s.orbs[2]) / 3 * 0.5 + s.heart * 0.5;
    heartGemCol.copy(dull).lerp(bright, hk);
    heart.gemMat.color.copy(heartGemCol).multiplyScalar(0.75 + hk * 1.1 + 0.12 * Math.sin(t * 1.6) + s.heart * 0.25 * Math.sin(t * 3));
    heart.gem.position.y = Math.sin(t * 1.5) * 0.4 * (0.3 + s.heart);
    heart.gem.rotation.y = t * 0.3;
    heartLight.intensity = 40 + hk * 200 + s.heart * 120;

    boulder.group.position.set(s.boulder.x, 6, s.boulder.z);
    boulder.ball.rotation.z = -s.boulder.rot;
    boulderBlock.x = s.boulder.x;
    boulderBlock.z = s.boulder.z;
    cave.mat.color.setScalar(0.16 + s.crystal * (1.1 + 0.25 * Math.sin(t * 3.3)));
    beam.visible = s.beam > 0.01;
    if (beam.visible) {
      v3.set(P.CRYSTAL[0], 12, P.CRYSTAL[1]);
      v3b.set(P.HEART[0] + heart.sockets[1][0], 6, P.HEART[1] + heart.sockets[1][2]);
      beam.position.copy(v3);
      beam.lookAt(v3b);
      const L = v3.distanceTo(v3b);
      beam.scale.set(0.9 + Math.sin(t * 20) * 0.2, 0.9, L * Math.min(1, s.beam * 2));
      beam.material.color.setHSL((t * 0.4) % 1, 0.7, 0.75).multiplyScalar(1.6 * Math.min(1, (1 - s.beam) * 4 + 0.2));
    }
    catmint.big.visible = s.catmint > 0.01;
    catmint.small.visible = s.catmint < 0.5;
    catmint.big.scale.set(Math.max(0.001, s.catmint), Math.max(0.001, s.catmint) * (1 + Math.sin(t * 6) * 0.04 * s.catmintKick), Math.max(0.001, s.catmint));

    fountain.water.visible = s.water > 0.01;
    fountain.water.position.y = 0.6 + s.water * 3.2;
    fountain.waterMat.color.setScalar(1 + 0.1 * Math.sin(t * 3));
    fountain.cork.visible = s.cork < 1;
    fountain.cork.position.x = P.CORK[0] - P.FOUNTAIN[0] + s.cork * 18;
    fountain.cork.position.y = 4 + Math.sin(s.cork * Math.PI) * 12;
    fountain.cork.rotation.z = Math.PI / 2 + s.cork * 6;
    fountain.lever.position.y = 1.5 - s.lever * 1.2;

    mill.ice.visible = s.ice > 0.01;
    mill.ice.scale.setScalar(Math.max(0.001, 0.6 + s.ice * 0.4));
    mill.ice.children[0].visible = s.ice > 0.3;
    s.sailAng += s.sailSpeed * dt;
    mill.sails.rotation.z = s.sailAng + (s.ice > 0.5 ? Math.sin(t * 30) * 0.01 * s.ice : 0);
    const ys = [3 + s.stoneL * (P.SOCKET_Y - 3), 3 + s.stoneR * (P.SOCKET_Y - 3)];
    for (let i = 0; i < 2; i++) {
      const st = door.stones[i], k = i ? s.stoneR : s.stoneL;
      st.mesh.position.y = ys[i];
      st.mat.color.setScalar(0.4 + (k >= 1 ? 1.1 + 0.15 * Math.sin(t * 3 + i) : k * 0.3));
      const tp = door.ropes.top[i];
      dummy.position.set(tp[0], tp[1], tp[2]);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, Math.max(0.1, tp[1] - ys[i] - 3), 1);
      dummy.updateMatrix();
      door.ropes.setMatrixAt(i, dummy.matrix);
      st.mesh.rotation.z = k < 1 && k > 0 ? Math.sin(t * 6) * 0.15 : 0;
    }
    door.ropes.instanceMatrix.needsUpdate = true;
    door.sunMat.color.setScalar(0.25 + s.sun * (1.4 + 0.2 * Math.sin(t * 2.5)));
    door.leaves[0].position.y = -s.door * 31;
    door.plate.position.y = -s.plate * 1.2;
    door.button.position.y = -s.button * 1.4;
    door.sap.visible = s.sap.vis;
    door.sap.position.set(s.sap.x, s.sap.y + Math.sin(t * 2) * 0.4, s.sap.z);
    door.sapMat.color.setScalar(0.6 + s.door * 1.1 + 0.15 * Math.sin(t * 3));
    doorLight.intensity = s.door * 160 * (s.sap.vis ? 1 : 0.4) + s.sun * 60 + s.wake * 200;

    for (let i = 0; i < 2; i++) {
      dummy.position.set(0, 0, i * 0.3);
      dummy.rotation.set(0, 0, i ? -t * 0.08 * s.clock - 2.2 : -t * 0.6 * s.clock - 0.7);
      dummy.scale.set(1, i ? 2.2 : 3.4, 1);
      dummy.updateMatrix();
      clock.hands.setMatrixAt(i, dummy.matrix);
    }
    clock.hands.instanceMatrix.needsUpdate = true;
    clock.pend.rotation.z = Math.sin(t * Math.PI) * 0.3 * s.clock;
    clock.bird.scale.setScalar(Math.max(0.001, s.cuckoo));
    clock.bird.position.z = 3 + s.cuckoo * 4;
    clock.faceMat.color.setScalar(0.85 + s.clock * 0.3);
    fungi.mesh.visible = s.fungi[0] > 0.002;
    for (let i = 0; i < 3; i++) {
      const k = Math.max(0.0001, s.fungi[i]);
      dummy.position.set(FUNGI[i][0], FUNGI[i][2], FUNGI[i][1]);
      dummy.rotation.set(0, fungi.yaw[i], 0);
      dummy.scale.setScalar(k);
      dummy.updateMatrix();
      fungi.mesh.setMatrixAt(i, dummy.matrix);
    }
    fungi.mesh.instanceMatrix.needsUpdate = true;
    gear.visible = s.gear.vis;
    gear.position.set(s.gear.x, s.gear.y, s.gear.z);
    gear.rotation.set(s.gear.rx, 0, s.gear.rz + (s.clock > 0 && s.gear.y < 20 ? -t * 1.2 : 0));

    s.hiveKick = Math.max(0, s.hiveKick - dt * 0.25);
    hive.group.rotation.z = Math.sin(t * 7) * 0.03 * s.hiveKick;
    s.volcanoKick = Math.max(0, s.volcanoKick - dt * 0.8);
    volcano.lavaMat.color.setScalar(1 + 0.25 * Math.sin(t * 4) + s.volcanoKick);
    volcano.group.scale.y = 1 + Math.sin(t * 14) * 0.03 * s.volcanoKick;

    nest.group.position.y = s.nest * 110;
    nest.group.visible = s.nest < 0.99 || s.act >= 3;
    glyphs.mesh.visible = s.glyphShow > 0.01;
    glyphs.mat.uniforms.uShow.value = s.glyphShow;

    const L = plat.L, R = plat.R;
    L.group.position.y = platY(s.platL) + Math.sin(t * 0.7) * 0.8 * s.platL;
    R.group.position.y = platY(s.platR) + Math.sin(t * 0.7 + 1.3) * 0.8 * s.platR;
    L.group.rotation.z = 0.05 * s.platL;
    R.group.rotation.z = -0.05 * s.platR;
    L.vines.scale.y = Math.max(0.05, (110 - L.group.position.y) / 110);
    R.vines.scale.y = Math.max(0.05, (110 - R.group.position.y) / 110);
    const lh = L.lighthouse;
    lh.lampMat.color.setScalar(0.25 + s.lamp3 * (1.6 + 0.15 * Math.sin(t * 5)));
    lh.beam.visible = s.lamp3 > 0.05;
    s.beamAng += dt * (0.9 + s.party);
    lh.beam.rotation.y = s.beamAng;
    lh.beamMat.uniforms.uK.value = s.lamp3;
    const bl = L.bell;
    bl.pivot.rotation.z = Math.sin(t * 5) * s.bellSwing * 0.5;
    s.bellSwing = Math.max(0, s.bellSwing - dt * 0.35);
    bl.cloud.visible = s.cloud > 0.01;
    bl.cloud.position.x = (1 - s.cloud) * -40;
    bl.cloud.position.y = (1 - s.cloud) * 14;
    bl.cloud.scale.setScalar(Math.max(0.001, 0.4 + s.cloud * 0.6));
    s.shipKick = Math.max(0, s.shipKick - dt * 0.5);
    L.ship.group.rotation.z = Math.sin(t * 3) * 0.1 * s.shipKick + Math.sin(t * 0.9) * 0.02;
    L.ship.sail.scale.x = 1 + s.shipKick * 0.5;
    R.castle.winMat.color.setScalar(0.5 + 0.6 * (s.act >= 3 ? 1 : 0) + 0.1 * Math.sin(t * 2));
    const pt = R.pot;
    pt.stem.visible = s.dandelion > 0.002;
    pt.stem.scale.y = Math.max(0.001, s.dandelion);
    pt.stem.rotation.z = Math.sin(t * 1.3) * 0.03 * s.dandelion;
    pt.fluff.visible = s.dandelion > 0.9 && s.fluff > 0.01;
    pt.fluff.position.y = 7 + 24 * s.dandelion;
    pt.fluff.scale.setScalar(Math.max(0.001, (s.dandelion - 0.9) * 10 * s.fluff));
    s.pineKick = Math.max(0, s.pineKick - dt * 0.5);
    R.pine.cone.rotation.y = t * 0.4 + s.pineKick * t * 8;
    R.pine.cone.rotation.z = Math.sin(t * 2) * 0.08 + Math.sin(t * 8) * 0.3 * s.pineKick;
    R.pine.mat.emissive.setScalar(0.25 + s.pineKick * 0.5 + (lumi.glowing && Math.hypot(lumi.x - P.PINECONE[0], lumi.y - P.PINECONE[1]) < 40 ? 0.5 : 0));

    for (let i = 0; i < 3; i++) {
      const st = s.stars[i], m = stars[i];
      m.mesh.visible = st.vis;
      if (!st.vis) continue;
      m.mesh.position.set(st.x, st.y + Math.sin(t * 2 + i) * 0.6 * (1 - st.sleep), st.z);
      m.mesh.rotation.set(0, st.spin, Math.sin(t * 1.5 + i) * 0.1);
      m.mesh.scale.setScalar(st.s);
      m.mat.color.setScalar(st.b * (1 + 0.15 * Math.sin(t * 3 + i * 2)));
    }

    let mg = 0;
    if (s.act === 1 && s.crystal > 0 && s.beam < 1) {
      magic.position.set(P.CRYSTAL[0], 14, P.CRYSTAL[1] + 8);
      magic.color.setHex(0x9afff0);
      mg = 150 * s.crystal;
    } else if (s.act === 1 && s.lamp > 0) {
      magic.position.set(HOUSE.x, 10, HOUSE.front + 4);
      magic.color.setHex(0xffd8a0);
      mg = 60 * s.lamp;
    } else if (s.act >= 3) {
      magic.position.set(P.NEST[0], 22, P.NEST[1] + 6);
      magic.color.setHex(0xfff0c0);
      mg = 40 + s.glyphShow * 90 + s.party * 200;
    } else if (s.act === 2 && s.clock > 0) {
      magic.position.set(P.CLOCK[0], 26, P.CLOCK[1] + 10);
      magic.color.setHex(0xffe0a0);
      mg = 60;
    }
    magic.intensity += (mg - magic.intensity) * Math.min(1, dt * 4);

    for (const k in bub) {
      const b = bub[k];
      b.group.visible = b.on > 0.01;
      if (!b.group.visible) continue;
      b.group.position.set(b.x, b.y, b.z);
      b.group.scale.setScalar(Math.max(0.001, b.on) * (1 + Math.sin(t * 3.1) * 0.03));
    }
    if (s.act !== lastAct) {
      lastAct = s.act;
      if (s.act >= 3) openAct3();
    }
    fx.spark.update(dt);
    fx.puff.update(dt);
    fx.leaf.update(dt);
    fx.drop.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx, groundAt, openAct3,
    points: { ...P, HOUSE, CASTLE, DOOR, TRUNK, PLAT_L, PLAT_R, GEAR, FUNGI },
    glyphs, nestSpot: NEST_SPOT, starHome: STAR_HOME, fogP, heartSockets: heart.sockets,
  };
}
