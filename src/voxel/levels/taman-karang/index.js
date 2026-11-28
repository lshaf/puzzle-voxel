import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { CAM, LOOK, SUN, P } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Taman Karang";
export const WIN = "Lumi, Pebble, Biscuit, dan penyu laut mengembalikan tiga mutiara ke Mahkota Karang, sehingga Taman Karang di bawah laut bersinar dan mekar lagi.";
export const meta = { id: "taman-karang", name: NAME, win: WIN };

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xa8ecff, 0x2a5a6a, 1.45);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xe0f8ff, 2.5);
  sun.position.set(120 + SUN[0], SUN[1], 80 + SUN[2]);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 120, bottom: -120, near: 120, far: 620 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0x7ad8e8, 0.55);
  fill.position.set(420, 120, 300);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene);
  const ambient = addAmbient(scene, world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t);
    hemi.intensity = 1.45 + s.bloom * 0.2;
    sun.intensity = 2.5 + s.bloom * 0.4;
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: CAM, look: LOOK },
    exposure: 1.0,
    bloom: [0.5, 0.5, 0.86],
    glowColor: 0x6a5a3e,
    haloColor: 0xc8fbff,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 6, x1: 234, y0: 12, y1: 156 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [78, 104, 86, 98] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 11 },
      biscuit: { x: P.BED[0], y: P.BED[1], height: 0 },
    },
    confetti: [[92, 80], [60, 110], [130, 104]],
    mission,
  };
}
