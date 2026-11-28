import * as THREE from "three";
import { glowMat, wind } from "../../kit.js";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import mission from "./mission.js";

export const meta = { id: "pantai-kerang", name: "Mercusuar Kecil", win: "Lumi mengumpulkan tiga mutiara bercahaya dan menyalakan mercusuar kecil sehingga perahu bisa pulang ke dermaga." };

export function build({ scene, camera }) {
  scene.add(new THREE.HemisphereLight(0xffc4a4, 0x7a5a9e, 1.25));
  const sun = new THREE.DirectionalLight(0xffb06a, 4.2);
  sun.position.set(120 - 300, 150, 80 - 70);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -130, right: 130, top: 146, bottom: -86, near: 150, far: 510 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 0.9;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xb48cff, 0.95);
  fill.position.set(320, 140, 420);
  scene.add(fill);
  scene.fog = new THREE.Fog(0xf0a49a, 560, 1150);

  const world = buildWorld(scene);
  const ambient = addAmbient(scene, world);
  const sky = addSky(scene, camera);

  function tick(dt, t, lumi, awake) {
    wind.value = t;
    glowMat.color.setScalar(0.9 + 0.12 * Math.sin(t * 2.2));
    sky.update(dt, t);
    world.waterU.uSunX.value = sky.state.sunX;
    ambient(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    camera: { pos: [120, 245, 405], look: [120, 6, 74] },
    exposure: 1.0,
    bloom: [0.48, 0.5, 0.86],
    glowColor: 0xffd8a0,
    cast: {
      lumi: { x: 112, y: 92, height: 18, bounds: { x0: 8, x1: 232, y0: 6, y1: 164 } },
      pebble: { x: 116, y: 104, stops: [104, 132, 112, 136] },
      tock: { x: 100, y: 48, height: 5 },
      biscuit: { x: 150, y: 72, height: 0.5 },
    },
    confetti: [[120, 92], [76, 112], [172, 110]],
    mission,
  };
}
