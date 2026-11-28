import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { SUN } from "./trim.js";
import mission from "./mission.js";

export const NAME = "Oasis Bulan";
export const WIN = "Lumi membawa air dengan gelembung, meniup pasir dari reruntuhan, dan bersama Pebble dan Biscuit membangunkan Air Mancur Bulan.";

const EXPOSURE = 1.04;

export function build({ scene, camera, renderer }) {
  const hemi = new THREE.HemisphereLight(0x8a9ae0, 0x8a6a5a, 1.45);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xc4d4ff, 2.5);
  moon.position.set(120, 0, 80).addScaledVector(SUN, 420);
  moon.target.position.set(120, 0, 80);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -165, right: 165, top: 150, bottom: -150, near: 220, far: 640 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.7;
  scene.add(moon, moon.target);
  const fill = new THREE.DirectionalLight(0xffc89a, 0.35);
  fill.position.set(380, 120, 300);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  const hemiA = new THREE.Color(0x8a9ae0), hemiB = new THREE.Color(0xa8c8ff);
  let last = -1;

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t);
    ambient(dt, t, lumi, awake);
    const f = world.state.finale;
    if (f !== last) {
      last = f;
      moon.intensity = 2.5 + 0.9 * f;
      hemi.intensity = 1.45 + 0.4 * f;
      hemi.color.copy(hemiA).lerp(hemiB, f);
      sky.sky.uGlow.value = f;
      if (renderer) renderer.toneMappingExposure = EXPOSURE + 0.08 * f;
    }
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble"],
    camera: { pos: [120, 240, 390], look: [120, 12, 72] },
    exposure: EXPOSURE,
    bloom: [0.6, 0.5, 0.82],
    glowColor: 0xffd890,
    haloColor: 0xd8ecff,
    cast: {
      lumi: { x: 124, y: 136, height: 18, bounds: { x0: 8, x1: 232, y0: 10, y1: 152 } },
      pebble: { x: 132, y: 118, stops: [104, 132, 116, 136] },
      tock: { x: 100.5, y: 141.5, height: 18 },
      biscuit: { x: 148, y: 124 },
    },
    confetti: [[124, 62], [76, 104], [176, 92]],
    mission,
  };
}
