import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky, SUN_DIR } from "./sky.js";
import mission from "./mission.js";

export const NAME = "Jejak di Kabut";
export const WIN = "Lumi meniup kabut, menyalakan jamur lentera, dan menuntun Pebble pulang sampai matahari senja menyinari Hutan Kabut.";

const EXPOSURE = 1.06;

export function build({ scene, camera, renderer }) {
  const hemi = new THREE.HemisphereLight(0xa888d0, 0x8a5636, 1.5);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffa060, 2.7);
  sun.position.set(120, 0, 80).addScaledVector(SUN_DIR, 420);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 175, bottom: -175, near: 10, far: 900 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.7;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xc89ad8, 0.75);
  fill.position.set(-120, 160, 360);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  const sunA = new THREE.Color(0xffa060), sunB = new THREE.Color(0xffc488), fogA = new THREE.Color(0xb8708a), fogB = new THREE.Color(0xe8a070);
  let last = -1;

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t);
    ambient(dt, t, lumi, awake);
    const f = world.state.finale;
    if (f !== last) {
      last = f;
      sun.intensity = 2.7 + 1.1 * f;
      sun.color.copy(sunA).lerp(sunB, f);
      hemi.intensity = 1.5 + 0.35 * f;
      fill.intensity = 0.75 - 0.2 * f;
      sky.sky.uWarm.value = f;
      scene.fog.color.copy(fogA).lerp(fogB, f);
      if (renderer) renderer.toneMappingExposure = EXPOSURE + 0.12 * f;
    }
    sky.rays.uOp.value = 0.05 + 0.2 * f + 0.015 * Math.sin(t * 0.5);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust"],
    camera: { pos: [120, 236, 382], look: [120, 14, 74] },
    exposure: EXPOSURE,
    bloom: [0.55, 0.5, 0.86],
    glowColor: 0xffc070,
    haloColor: 0xffe2b8,
    cast: {
      lumi: { x: 120, y: 140, height: 18, bounds: { x0: 8, x1: 232, y0: 10, y1: 152 } },
      pebble: { x: 36, y: 44, stops: [26, 48, 34, 52] },
      tock: { x: 98.5, y: 129, height: 20 },
      biscuit: null,
    },
    confetti: [[120, 90], [70, 104], [182, 90]],
    mission,
  };
}
