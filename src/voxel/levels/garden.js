import * as THREE from "three";
import { buildGarden, EYE } from "../world.js";
import { addLife } from "../life.js";
import { addCritters } from "../critters.js";
import { addFlora } from "../flora.js";
import { addSky } from "../sky.js";
import { chirp } from "../../audio/sfx.js";
import gardenMission from "../../game/missions/garden.js";

export function build({ scene, camera }) {
  scene.add(new THREE.HemisphereLight(0x6a7ad0, 0x2a1810, 1.25));
  const moon = new THREE.DirectionalLight(0xb8c8ff, 1.7);
  moon.position.set(-60, 260, -120);
  moon.target.position.set(120, 0, 80);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -150, right: 150, top: 136, bottom: -110, near: 180, far: 500 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.8;
  scene.add(moon, moon.target);
  const fill = new THREE.DirectionalLight(0xffd2a0, 0.35);
  fill.position.set(260, 120, 300);
  scene.add(fill);

  const world = buildGarden(scene);
  const life = addLife(scene, world);
  const critters = addCritters(scene, world);
  const flora = addFlora(scene, world);
  const sky = addSky(scene, camera);
  let cricket = 2;

  function tick(dt, t, lumi, awake) {
    life(dt, t, lumi);
    critters(dt, t);
    flora(dt, t);
    sky(dt, t);
    cricket -= dt;
    if (awake && cricket < 0) {
      cricket = 0.8 + Math.random() * 2.5;
      chirp();
    }
  }

  return {
    world,
    tick,
    camera: { pos: [...EYE], look: [120, 18, 66] },
    cast: {
      lumi: { x: 62, y: 84, height: 18, bounds: { x0: 8, x1: 232, y0: 8, y1: 150 } },
      pebble: { x: 104, y: 128, stops: [104, 92, 110, 98] },
      tock: { x: 58, y: 122, height: 22 },
      biscuit: { x: 206, y: 128 },
    },
    confetti: [[120, 90], [70, 110], [170, 110]],
    mission: gardenMission,
  };
}
