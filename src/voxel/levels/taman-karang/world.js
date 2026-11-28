import * as THREE from "three";
import { rng, makeCollider, glowMat } from "../../kit.js";
import { P, CASTLE_BOX, inPassage, inGrotto, inDome } from "./layout.js";
import { buildTerrain } from "./terrain.js";
import { buildReef } from "./reef.js";
import { buildProps } from "./props.js";
import { buildDome } from "./dome.js";
import { seaTime, seaLift } from "./sea.js";
import { pool } from "./particles.js";

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1616);
  const ter = buildTerrain(r);
  const reef = buildReef(r, ter.groundY);
  root.add(ter.mesh, reef.solid, reef.sway, reef.glow, reef.grotto);
  const pr = buildProps(root, r);
  const dome = buildDome();
  root.add(dome.mesh);

  const domeLight = new THREE.PointLight(0xffe0b0, 260, 95, 1.3);
  domeLight.position.set(96, 34, 104);
  const grottoLight = new THREE.PointLight(0xff9ae0, 0, 44, 1.4);
  grottoLight.position.set(P.GROTTO[0], 14, P.GROTTO[1] + 4);
  const crownLight = new THREE.PointLight(0xfff0c8, 0, 130, 1.3);
  crownLight.position.set(P.CROWN[0], 24, P.CROWN[1] + 6);
  root.add(domeLight, grottoLight, crownLight);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2);
  const fx = {
    puff: pool(root, 70, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x335566 }), { grow: 1.3, drag: 0.95, spin: 0.8, fadeIn: 0.1 }),
    spark: pool(root, 90, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
  };

  const [cx, cz] = P.CROWN;
  const socket = (i) => ({ x: cx + P.SOCKETS[i][0], y: 13.2, z: cz + P.SOCKETS[i][1] });
  const state = {
    turtle: { x: P.TURTLE_HOME[0], z: P.TURTLE_HOME[1], alt: 1, yaw: Math.PI * 0.85, hide: 1, swim: 0, look: 0 },
    saddle: { on: 0, r: 12, x: 0, y: 0, z: 0 },
    pbub: { on: 0, r: 5.5, x: 0, y: 0, z: 0 },
    sand: 0, clamOpen: 0, tilt: 0,
    curtain: 0, reveal: 0, plug: { x: P.PLUG[0], y: 0, z: P.PLUG[1], rot: 0 },
    coral: 0, giggle: 0, sponge: { x: P.SPONGE0[0], z: P.SPONGE0[1] },
    pearls: [
      { x: P.CLAM[0], y: 3.6, z: P.CLAM[1] + 1, show: 0, bright: 1 },
      { x: P.PEARL_B[0], y: 3.2, z: P.PEARL_B[1], show: 1, bright: 0.12 },
      { x: P.TREE[0], y: 27.6, z: P.TREE[1] + 1.5, show: 1, bright: 1 },
    ],
    filled: [0, 0, 0],
    shellLit: [0, 0, 0, 0, 0], shellPop: [0, 0, 0, 0, 0],
    petal: 0, motherGlow: 0, awake: 0, bloom: 0,
    fishCall: 0, puff: 0, smallOpen: 0, chestOpen: 0,
  };
  const s = state;

  const castleBox = { box: CASTLE_BOX };
  const obstacles = [
    { x: cx, z: cz, r: 7 }, { x: P.TREE[0], z: P.TREE[1], r: 4 }, { x: P.TOCK[0], z: P.TOCK[1], r: 3 },
    { x: P.CLAM[0], z: P.CLAM[1], r: 8 }, { x: P.SEESAW[0], z: P.SEESAW[1], r: 3 }, { x: P.CHEST[0], z: P.CHEST[1], r: 5 },
  ];
  const base = makeCollider(obstacles), castle = makeCollider([castleBox]);
  const prev = { x: P.LUMI[0], y: P.LUMI[1], ok: false };
  const nearBox = (x, z, rad) => x > CASTLE_BOX[0] - rad && x < CASTLE_BOX[2] + rad && z > CASTLE_BOX[1] - rad && z < CASTLE_BOX[3] + rad;
  function collide(p, radius = 5) {
    base(p, radius);
    const open = s.curtain >= 1;
    if (p.small && open && inPassage(p.x, p.y)) {
      prev.x = p.x;
      prev.y = p.y;
      prev.ok = true;
      return;
    }
    if (nearBox(p.x, p.y, radius)) {
      if (!p.small && inPassage(p.x, p.y)) {
        p.x = P.MOUTH[0];
        p.y = P.MOUTH[1] + 9;
      } else if (p.small && prev.ok) {
        p.x = prev.x;
        p.y = prev.y;
        return;
      } else castle(p, radius);
    }
    prev.ok = false;
  }

  const objects = {
    turtle: pr.turtle.group, clam: pr.clam.group, seesaw: pr.clam.seesaw, crown: pr.crown.group, tree: pr.tree.group, sponge: pr.sponge,
    tunnel: pr.curtain, pearl: pr.pearls[1].mesh, port: null, puffer: pr.puffer, smallclam: pr.small.group, chest: pr.chest.group,
  };
  pr.shells.list.forEach((sh, i) => (objects[`shell${i}`] = sh.group));
  const T = s.turtle, PB = s.pearls[1];
  const interact = [
    { tag: "turtle", get x() { return T.x; }, get y() { return T.z + 6; }, r: 18 },
    { tag: "clam", x: P.CLAM[0], y: P.CLAM[1] + 12, r: 14 },
    { tag: "seesaw", x: P.SEESAW[0] - 4, y: P.SEESAW[1] + 8, r: 9 },
    { tag: "crown", x: cx, y: cz + 8, r: 11 },
    { tag: "tree", x: P.TREE[0] + 2, y: P.TREE[1] + 9, r: 12 },
    { tag: "sponge", get x() { return s.sponge.x; }, get y() { return s.sponge.z + 3; }, r: 8 },
    { tag: "tunnel", x: P.MOUTH[0], y: P.MOUTH[1] + 6, r: 13 },
    { tag: "pearl", get x() { return PB.x; }, get y() { return PB.z + 3; }, r: 11 },
    { tag: "port", x: P.PORT_IN[0], y: P.PORT_IN[1], r: 8 },
    { tag: "puffer", x: P.PUFFER[0], y: P.PUFFER[1] + 4, r: 12 },
    { tag: "smallclam", x: P.SMALL_CLAM[0], y: P.SMALL_CLAM[1] + 6, r: 11 },
    { tag: "chest", x: P.CHEST[0] + 2, y: P.CHEST[1] + 8, r: 12 },
    ...P.SHELLS.map(([x, z], i) => ({ tag: `shell${i}`, x, y: z + 3, r: 6.5 })),
  ];

  const pm = pr.pearls;
  let lastSig = -1;
  function update(dt, t, lumi) {
    seaTime.value = t;
    dome.update(dt);
    pr.turtle.update(t, s);
    pr.clam.update(t, s);
    pr.crown.update(t, s);
    pr.shells.update(t, s);
    pr.tree.update(t, s);
    pr.small.update(t, s);
    pr.chest.update(t, s);
    pr.lanterns.update(dt, t, s.fishCall);
    pr.sponge.position.set(s.sponge.x, 0, s.sponge.z);
    const sig = s.curtain;
    if (sig !== lastSig) {
      lastSig = sig;
      pr.curtain.position.x = P.MOUTH[0] + sig * 13;
      pr.curtain.rotation.z = -sig * 0.32;
    }
    pr.plug.position.set(s.plug.x, s.plug.y, s.plug.z);
    pr.plug.rotation.z = s.plug.rot;
    for (let i = 0; i < 3; i++) {
      const q = s.pearls[i], m = pm[i];
      m.mesh.visible = q.show > 0;
      m.mesh.position.set(q.x, q.y + (s.filled[i] ? Math.sin(t * 2 + i) * 0.3 : 0), q.z);
      m.mesh.rotation.y = t * 0.6 + i;
      m.mat.color.setScalar(q.bright * (1.05 + Math.sin(t * 2.6 + i * 2) * 0.15) + s.filled[i] * 0.5);
    }
    const sd = s.saddle;
    pr.saddle.visible = sd.on > 0.01;
    if (pr.saddle.visible) {
      pr.saddle.position.set(sd.x, sd.y, sd.z);
      pr.saddle.scale.setScalar(sd.r * sd.on);
    }
    const bb = s.pbub;
    pr.pearlBubble.visible = bb.on > 0.01;
    if (pr.pearlBubble.visible) {
      pr.pearlBubble.position.set(bb.x, bb.y, bb.z);
      pr.pearlBubble.scale.setScalar(bb.r * bb.on);
    }
    const pf = 1 + s.puff * 0.7;
    pr.puffer.scale.setScalar(pf);
    pr.puffer.position.set(P.PUFFER[0] + Math.sin(t * 0.4) * 6, 10 + Math.sin(t * 1.2) * 1.5, P.PUFFER[1] + Math.cos(t * 0.33) * 3);
    pr.puffer.rotation.y = Math.PI + Math.sin(t * 0.4) * 0.8;
    pr.puffer.rotation.z = Math.sin(t * 2) * 0.08;
    reef.grottoMat.color.setScalar(0.12 + s.reveal * (1.5 + Math.sin(t * 2.4) * 0.15));
    grottoLight.intensity = s.reveal * 140;
    crownLight.intensity = (s.filled[0] + s.filled[1] + s.filled[2]) * 40 + s.motherGlow * 520;
    domeLight.intensity = 260 + s.bloom * 120;
    seaLift.value = s.bloom;
    glowMat.color.setScalar(0.95 + 0.1 * Math.sin(t * 2.2) + s.bloom * 0.5);
    fx.puff.update(dt);
    fx.spark.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx, dome, socket,
    shelf: pr.tree.shelfAt,
    points: { ...P },
    inGrotto, inDome,
    groundY: ter.groundY,
  };
}
