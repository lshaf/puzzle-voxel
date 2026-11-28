import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { P, EYE, LOOK, SUN_POS } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Rawa Kunang-Kunang";
export const WIN = "Lumi menuntun kunang-kunang ke lentera, Biscuit dan Pebble berlayar ke pulau dedalu, dan paduan suara kodok menyalakan Lentera Besar di Rawa Kunang-Kunang.";

const EXPOSURE = 1.08;

export function build({ scene, camera, renderer }) {
  const hemi = new THREE.HemisphereLight(0x8a8ad8, 0x3a4a3a, 1.45);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffa070, 2.3);
  sun.position.set(120 + SUN_POS[0], SUN_POS[1], 80 + SUN_POS[2]);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 140, bottom: -140, near: 60, far: 640 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.7;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0x9ab8ff, 0.55);
  fill.position.set(360, 160, 300);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  const sunA = new THREE.Color(0xffa070), sunB = new THREE.Color(0xa8b0ff), hemiA = new THREE.Color(0x8a8ad8), hemiB = new THREE.Color(0x7a90e0);
  let last = -1;

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t);
    ambient(dt, t, lumi, awake);
    const f = world.state.finale;
    if (f !== last) {
      last = f;
      sun.intensity = 2.3 - 1.1 * f;
      sun.color.copy(sunA).lerp(sunB, f);
      hemi.color.copy(hemiA).lerp(hemiB, f);
      hemi.intensity = 1.45 + 0.1 * f;
      sky.sky.uNight.value = f;
      if (renderer) renderer.toneMappingExposure = EXPOSURE + 0.06 * f;
    }
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble"],
    camera: { pos: EYE, look: LOOK },
    exposure: EXPOSURE,
    bloom: [0.62, 0.5, 0.82],
    glowColor: 0xe8ff9a,
    haloColor: 0xf0ffc8,
    cast: {
      lumi: { x: P.START[0], y: P.START[1], height: 18, bounds: { x0: 8, x1: 232, y0: 8, y1: 152 } },
      pebble: { x: 60, y: 128, stops: [48, 72, 92, 62] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 17 },
      biscuit: { x: P.CAT[0], y: P.CAT[1], height: 0 },
    },
    confetti: [[120, 92], [64, 104], [182, 92]],
    mission,
  };
}
