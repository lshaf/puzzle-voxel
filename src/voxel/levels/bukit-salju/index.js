import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import mission from "./mission.js";

export const NAME = "Kincir Beku";
export const WIN = "Lumi mencairkan kincir dengan bara api, Pebble menggelindingkan bola salju, dan rumah di Bukit Salju kembali terang dan hangat.";

export function build({ scene, camera }) {
  scene.add(new THREE.HemisphereLight(0xa8c8ff, 0x9aaecc, 1.3));
  const sun = new THREE.DirectionalLight(0xffeed6, 2.9);
  sun.position.set(-120, 280, 280);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 156, bottom: -123, near: 240, far: 570 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.7;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xa8c4ff, 0.45);
  fill.position.set(380, 140, 220);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);

  function tick(dt, t, lumi, awake) {
    sky(dt, t);
    ambient(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    camera: { pos: [120, 258, 412], look: [120, 14, 72] },
    exposure: 0.98,
    bloom: [0.5, 0.45, 0.94],
    glowColor: 0x6e4c22,
    cast: {
      lumi: { x: 118, y: 116, height: 18, bounds: { x0: 8, x1: 232, y0: 10, y1: 152 } },
      pebble: { x: 116, y: 124, stops: [116, 78, 104, 128] },
      tock: { x: 28.5, y: 64.5, height: 16 },
      biscuit: { x: 33, y: 120 },
    },
    confetti: [[120, 92], [64, 96], [180, 96]],
    mission,
  };
}
