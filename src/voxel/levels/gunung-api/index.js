import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { EYE, LOOK, PAN } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Gunung Api Mungil";
export const WIN = "Lumi, Pebble, dan Biscuit menyembuhkan cegukan Gunung Api Mungil dengan seteguk air, sebuah kejutan, dan lagu yang lembut, sampai gunungnya menyalakan pertunjukan cahaya senja.";

const EXPOSURE = 1.04;

export function build({ scene, camera, renderer }) {
  const hemi = new THREE.HemisphereLight(0xffa8b8, 0x5a3a5a, 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffa868, 2.8);
  sun.position.set(-148, 208, 320);
  sun.target.position.set(190, 0, 120);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -246, right: 242, top: 150, bottom: -128, near: 180, far: 700 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.7;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0x9a8ae0, 0.55);
  fill.position.set(560, 200, 300);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  const sunA = new THREE.Color(0xffa868), sunB = new THREE.Color(0xff8aa0), hemiA = new THREE.Color(0xffa8b8), hemiB = new THREE.Color(0xc0a0ff);
  const fogA = new THREE.Color(0xf0a088), fogB = new THREE.Color(0xc888b0);
  let last = -1;

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t);
    ambient(dt, t, lumi, awake);
    const f = world.state.finale;
    if (f !== last) {
      last = f;
      sun.intensity = 2.8 - 0.9 * f;
      sun.color.copy(sunA).lerp(sunB, f);
      hemi.color.copy(hemiA).lerp(hemiB, f);
      hemi.intensity = 1.35 - 0.2 * f;
      fill.intensity = 0.55 + 0.35 * f;
      scene.fog.color.copy(fogA).lerp(fogB, f);
      scene.background.copy(fogA).lerp(fogB, f);
      sky.dusk(f);
      if (renderer && "toneMappingExposure" in renderer) renderer.toneMappingExposure = EXPOSURE + 0.06 * f;
    }
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song"],
    camera: { pos: EYE, look: LOOK, pan: PAN },
    exposure: EXPOSURE,
    bloom: [0.6, 0.5, 0.88],
    glowColor: 0xffb070,
    haloColor: 0xffe0c0,
    cast: {
      lumi: { x: 190, y: 228, height: 18, bounds: { x0: 8, x1: 372, y0: 46, y1: 246 } },
      pebble: { x: 196, y: 192, stops: [184, 206, 190, 200] },
      tock: { x: 156, y: 214, height: 17 },
      biscuit: { x: 236, y: 206 },
    },
    confetti: [[190, 170], [120, 176], [260, 176]],
    mission,
  };
}
