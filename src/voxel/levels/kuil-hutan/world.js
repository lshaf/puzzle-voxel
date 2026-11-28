import * as THREE from "three";
import { rng, pick, wind, makeCollider } from "../../kit.js";
import { C } from "./palette.js";
import { P, PIT, SHRINE, inShrine } from "./layout.js";
import { buildTerrain } from "./terrain.js";
import { buildTemple } from "./temple.js";
import { buildFlora } from "./flora.js";
import { buildWater } from "./water.js";
import { buildStones, buildVine, buildCurtain, buildFan, buildLift, buildFlower, buildSneeze, buildBeam, buildCatnip, shadowRoof } from "./mechs.js";
import { clock } from "./geo.js";
import { pool } from "./particles.js";

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(6061);

  const ter = buildTerrain(r);
  const tem = buildTemple(r);
  const flo = buildFlora(r);
  const wat = buildWater();
  root.add(ter.mesh, tem.big, tem.det, tem.carve, tem.gem, tem.heart, ...tem.runes, tem.doorL, tem.doorR);
  root.add(flo.trunk, flo.canopy, flo.under, flo.lianas, flo.bloom);
  root.add(wat.upper, wat.lower, wat.surf, shadowRoof());
  tem.heart.visible = false;

  const stones = buildStones(r), vine = buildVine(r), curtain = buildCurtain(r), fan = buildFan(r), lift = buildLift(r), flower = buildFlower(r), sneeze = buildSneeze(r), beam = buildBeam(), catnip = buildCatnip(r);
  root.add(...stones.list, vine.group, curtain.group, fan.group, fan.rope, lift.group, flower.group, flower.seed, sneeze.group, beam.mesh, catnip);

  const shrineLight = new THREE.PointLight(0x9cffb0, 0, 70, 1.5);
  shrineLight.position.set(61, 16, 96);
  const doorLight = new THREE.PointLight(0xffd27a, 0, 120, 1.4);
  doorLight.position.set(120, 18, 50);
  root.add(shrineLight, doorLight);

  const glow = new THREE.MeshBasicMaterial({ color: 0xffffff });
  glow.color.setScalar(2.2);
  const fx = {
    puff: pool(root, 70, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x335555 }), { grow: 1.4, drag: 0.95, spin: 0.8, fadeIn: 0.1 }),
    spark: pool(root, 90, glow, { gravity: -3, drag: 0.97, spin: 5, fadeIn: 0.05 }),
    bit: pool(root, 50, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 18, drag: 0.96, spin: 6, fadeIn: 0.02 }),
  };

  const state = {
    vine: 0, swing: 0, plank: 0, bulb: 0,
    part: 0, billow: 0,
    reveal: 0, flower: 0, petal: 0, tilt: 0,
    leaf: 0, spin: 0, angle: 0, lower: 0, held: 0, wOnLift: true, swat: 0, catnip: 0,
    stones: [
      { id: "W", x: P.LIFT[0], y: 25, z: P.LIFT[1], roll: 0, yaw: 0, placed: false },
      { id: "S", x: PIT.x, y: -PIT.d, z: PIT.z, roll: 0, yaw: 0, placed: false },
      { id: "E", x: P.STONE_E[0], y: 0, z: P.STONE_E[1], roll: 0, yaw: 0.3, placed: false },
    ],
    socket: [0, 0, 0], sneeze: 0, recoil: 0,
    gem: 0, door: 0, beam: 0, bloom: 0, celebrate: 0,
  };
  const byId = (id) => state.stones.find((s) => s.id === id);

  const curtainBlock = { box: [SHRINE.g0, SHRINE.z1 - 5, SHRINE.g1, SHRINE.z1 + 1] };
  const obstacles = [
    { box: [0, 0, 64, 36] }, { box: [36, 34, 60, 47] }, { x: P.FAN[0], z: P.FAN[1], r: 3 },
    { box: [84, 0, 156, 34] }, { box: [86, 34, 98, 44] }, { box: [142, 34, 154, 44] }, { x: P.TOCK[0], z: P.TOCK[1], r: 4 },
    { box: [SHRINE.x0, SHRINE.z0, SHRINE.x1, SHRINE.z0 + 4] }, { box: [SHRINE.x0, SHRINE.z0, SHRINE.x0 + 4, SHRINE.z1] }, { box: [SHRINE.x1 - 4, SHRINE.z0, SHRINE.x1, SHRINE.z1] },
    { box: [SHRINE.x0, SHRINE.z1 - 6, SHRINE.g0, SHRINE.z1 + 2] }, { box: [SHRINE.g1, SHRINE.z1 - 6, SHRINE.x1, SHRINE.z1 + 2] }, curtainBlock,
    { x: 218, z: 18, r: 8 }, { x: 226, z: 136, r: 2 }, { x: 30, z: 152, r: 2 },
  ];
  const collide = makeCollider(obstacles);

  const sg = (s) => stones.list[state.stones.indexOf(s)];
  const objects = {
    vine: vine.group, curtain: curtain.group, carving: tem.carve, seed: flower.group, fan: fan.group, lift: lift.plat,
    stoneW: sg(byId("W")), stoneS: sg(byId("S")), stoneE: sg(byId("E")), door: tem.doorL, sneeze: sneeze.group, falls: wat.upper, parrot: null,
  };
  const SW = byId("W"), SS = byId("S"), SE = byId("E");
  const interact = [
    { tag: "vine", x: P.VINE[0] - 6, y: P.VINE[1] + 8, r: 20 },
    { tag: "curtain", x: 60, y: SHRINE.z1 + 10, r: 16 },
    { tag: "carving", x: 61, y: SHRINE.z0 + 12, r: 12 },
    { tag: "seed", x: P.SEED[0], y: P.SEED[1] + 6, r: 11 },
    { tag: "fan", x: P.FAN[0] + 2, y: P.FAN[1] + 16, r: 15 },
    { tag: "lift", x: P.LIFT[0], y: P.LIFT[1] + 12, r: 12 },
    { tag: "stoneW", get x() { return SW.x; }, get y() { return SW.z + (SW.z < 50 ? 10 : 2); }, r: 13 },
    { tag: "stoneS", get x() { return SS.x; }, get y() { return SS.z + 2; }, r: 12 },
    { tag: "stoneE", get x() { return SE.x; }, get y() { return SE.z + 2; }, r: 14 },
    { tag: "door", x: 120, y: 56, r: 16 },
    { tag: "sneeze", x: P.SNEEZE[0], y: P.SNEEZE[1] + 2, r: 12 },
    { tag: "falls", x: P.FALL[0] + 4, y: P.FALL[1] + 26, r: 14 },
    { tag: "parrot", x: P.PARROT[0] - 4, y: P.PARROT[2] + 16, r: 16 },
  ];

  let lastLower = -1, lastBloom = -1, vineSig = -1, foamCd = 0;
  const flick = (t) => 0.92 + 0.08 * Math.sin(t * 7.1) * Math.sin(t * 2.3);

  function update(dt, t, lumi) {
    const s = state;
    wind.value = t;
    clock.value = t;
    wat.update(t);

    const sig = s.vine + s.swing * 3 + s.plank * 7 + s.bulb * 13;
    if (sig !== vineSig || (s.vine > 0 && s.swing < 1)) {
      vineSig = sig;
      vine.update(t, s.vine, s.swing, s.plank, s.bulb);
    }

    curtain.update(t, s.part, s.billow);

    s.angle += s.spin * dt * 5;
    fan.update(s.angle, s.leaf);
    const bob = s.lower >= 1 && s.wOnLift ? Math.abs(Math.sin(t * 2.6)) * 3.5 * (1 - s.held) : 0;
    const ly = 24 * (1 - s.lower) + bob;
    if (ly !== lastLower) {
      lastLower = ly;
      lift.update(ly);
    }
    if (s.wOnLift) s.stones[0].y = ly + 1;
    catnip.scale.setScalar(Math.max(0.001, s.catnip));
    catnip.rotation.y = Math.sin(t * 1.3) * 0.08 * s.catnip;

    flower.update(s.flower, s.petal, s.tilt, s.reveal, t);
    sneeze.update(s.sneeze, s.recoil, t);

    for (let i = 0; i < 3; i++) {
      const st = s.stones[i], g = stones.list[i];
      g.position.set(st.x, st.y, st.z);
      g.rotation.y = st.yaw;
      g.userData.body.rotation.x = st.roll;
    }
    stones.glowMat.color.setScalar(1 + 0.25 * Math.sin(t * 2.4));

    tem.carveMat.color.setScalar(0.1 + s.reveal * 2.2 * flick(t));
    shrineLight.intensity = s.reveal * 140 * flick(t);
    for (let i = 0; i < 3; i++) tem.runeMats[i].color.setScalar(0.3 + s.socket[i] * (2.2 + 0.3 * Math.sin(t * 3 + i)));
    tem.gemMat.color.setScalar(0.45 + s.gem * (2.6 + 0.4 * Math.sin(t * 5)));
    tem.doorL.position.x = 120 - s.door * 11.5;
    tem.doorR.position.x = 120 + s.door * 11.5;
    tem.heart.visible = s.door > 0.05;
    tem.heart.rotation.y = t * 0.8;
    tem.heart.position.y = 6 + Math.sin(t * 2) * 0.6;
    tem.heartMat.color.setScalar(1.4 + Math.sin(t * 3) * 0.3);
    beam.mesh.visible = s.beam > 0.01;
    beam.mat.uniforms.uK.value = s.beam;
    beam.mat.uniforms.uTime.value = t;
    doorLight.intensity = s.beam * 420 + s.gem * 60;
    if (s.bloom !== lastBloom) {
      lastBloom = s.bloom;
      flo.setBloom(s.bloom);
    }

    foamCd -= dt;
    if (foamCd < 0) {
      foamCd = 0.06;
      fx.puff.emit(P.FALL[0] + (r() - 0.5) * 10, -0.5, P.FALL[1] + 4 + r() * 3, (r() - 0.5) * 8, 6 + r() * 6, 3 + r() * 5, 1.2 + r() * 1.4, 0.9 + r() * 0.5, pick([0xffffff, 0xe8fbff, 0xd4f4fa], r()));
      if (r() < 0.6) fx.puff.emit(16 + (r() - 0.5) * 10, -1, 159 + r() * 2, (r() - 0.5) * 4, 2 + r() * 3, 4 + r() * 4, 0.9 + r() * 0.8, 0.7, 0xffffff);
      if (r() < 0.25) fx.spark.emit(P.FALL[0] + (r() - 0.5) * 10, 2 + r() * 20, P.FALL[1] + 3, 0, 2, 2, 0.4 + r() * 0.3, 0.6, 0xd8ffff);
      if (s.reveal > 0.5 && s.flower < 0.05 && r() < 0.3) fx.spark.emit(P.SEED[0] + (r() - 0.5) * 3, 1 + r() * 2, P.SEED[1] + 7, 0, 4, 0, 0.35, 0.8, 0xb8ff8a);
      if (s.spin > 0.2 && r() < s.spin * 0.6) {
        const a = s.angle + r() * 6.28;
        fx.bit.emit(P.FAN[0] + Math.cos(a) * 12, P.HUB_Y + Math.sin(a) * 12, P.FAN[1] + 4, (r() - 0.5) * 10, 4, 8 + r() * 6, 0.6 + r() * 0.5, 1.2, pick(C.leaf, r()));
      }
      if (s.beam > 0.3 && r() < 0.8) fx.spark.emit(120 + (r() - 0.5) * 16, 4 + r() * 10, 44 + (r() - 0.5) * 16, (r() - 0.5) * 4, 20 + r() * 30, (r() - 0.5) * 4, 0.6 + r() * 0.6, 1.6, pick([0xffe08a, 0xffffff, 0xffc850], r()));
    }
    fx.puff.update(dt);
    fx.spark.update(dt);
    fx.bit.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx, curtainBlock, byId, flowerHead: flower.headPos, heads: flo.heads,
    points: { ...P, PIT, SHRINE },
    inShrine,
  };
}
