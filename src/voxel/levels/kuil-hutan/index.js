import * as THREE from "three";
import { glowMat } from "../../kit.js";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { SUN, P } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Pintu Batu Matahari";
export const WIN = "Lumi, Pebble, dan Biscuit mengembalikan tiga batu matahari, sehingga pintu Kuil Hutan terbuka dan bunga mekar di seluruh hutan.";
export const meta = { id: "kuil-hutan", name: NAME, win: WIN };

export function build({ scene, camera }) {
  scene.add(new THREE.HemisphereLight(0xd8f4c8, 0x5a7a3a, 1.35));
  const sun = new THREE.DirectionalLight(0xfff0c8, 3.4);
  sun.position.set(120 + SUN[0], SUN[1], 80 + SUN[2]);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -170, right: 170, top: 140, bottom: -140, near: 60, far: 760 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xbfe8ff, 0.5);
  fill.position.set(400, 160, 260);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);

  function tick(dt, t, lumi, awake) {
    glowMat.color.setScalar(0.9 + 0.12 * Math.sin(t * 2.2));
    sky(dt, t);
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow"],
    camera: { pos: [120, 255, 410], look: [120, 10, 74] },
    exposure: 1.02,
    bloom: [0.5, 0.5, 0.88],
    glowColor: 0x8a7444,
    cast: {
      lumi: { x: 104, y: 92, height: 18, bounds: { x0: 8, x1: 232, y0: 30, y1: 154 } },
      pebble: { x: 116, y: 86, stops: [104, 134, 112, 128] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 15 },
      biscuit: { x: P.BISCUIT[0], y: P.BISCUIT[1] },
    },
    confetti: [[120, 70], [80, 96], [166, 92]],
    mission,
  };
}
