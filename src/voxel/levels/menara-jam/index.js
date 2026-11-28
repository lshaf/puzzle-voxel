import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { SUN, P } from "./layout.js";
import mission from "./mission.js";

export const meta = {
  id: "menara-jam",
  name: "Menara Jam",
  win: "Lumi, Pebble, dan Biscuit memasang roda gigi, menyetel jarum jam, dan membunyikan lonceng, sehingga burung kukuk Menara Jam bernyanyi lagi di senja keemasan.",
};

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xffe2c4, 0x7a5a7a, 1.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc894, 3.1);
  sun.position.set(120 + SUN[0] * 1.6, SUN[1] * 1.6, 80 + SUN[2] * 1.6);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 150, bottom: -150, near: 40, far: 900 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xb8b4ff, 0.55);
  fill.position.set(420, 160, 260);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xff9a6a, 0.8);
  rim.position.set(60, 90, -320);
  scene.add(rim);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  world.ambient = ambient;
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;
  const day = new THREE.Color(0xffc894), dusk = new THREE.Color(0xff9a8a), hDay = new THREE.Color(0xffe2c4), hDusk = new THREE.Color(0xffc8d8);

  function tick(dt, t, lumi, awake) {
    sky.state.set = s.finale;
    sky.state.run = s.run;
    sky.update(dt, t);
    sun.color.copy(day).lerp(dusk, s.finale * 0.6);
    sun.intensity = 3.1 - s.finale * 0.5;
    hemi.color.copy(hDay).lerp(hDusk, s.finale * 0.5);
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: [120, 240, 420], look: [120, 20, 70] },
    exposure: 0.98,
    bloom: [0.48, 0.5, 0.88],
    glowColor: 0x8a6a40,
    haloColor: 0xfff0d0,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 8, x1: 232, y0: 10, y1: 154 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [52, 92, 66, 112] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 23 },
      biscuit: { x: P.BISCUIT[0], y: P.BISCUIT[1] - 2, height: 0 },
    },
    confetti: [[120, 60], [70, 100], [180, 96]],
    mission,
  };
}
