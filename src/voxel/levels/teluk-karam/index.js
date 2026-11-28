import * as THREE from "three";
import { glowMat } from "../../kit.js";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { P } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Teluk Kapal Karam";
export const WIN = "Lumi, Pebble, Biscuit, dan Gurita Oki memperbaiki kapal karam, lalu kapal itu berlayar lagi di bawah langit senja.";
export const meta = { id: "teluk-karam", name: NAME, win: WIN };

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xc8b4f0, 0x4a3a6a, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffbe9a, 2.5);
  sun.position.set(-40, 230, 210);
  sun.target.position.set(120, 0, 76);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -150, right: 150, top: 120, bottom: -120, near: 40, far: 620 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0xff8a6a, 1.1);
  rim.position.set(60, 90, -300);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0x8a9cff, 0.45);
  fill.position.set(420, 140, 240);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene);
  const ambient = addAmbient(scene, world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;
  const warm = new THREE.Color(0xffd0a8), dusk = new THREE.Color(0xffbe9a);

  function tick(dt, t, lumi, awake) {
    glowMat.color.setScalar(0.9 + 0.12 * Math.sin(t * 2.2));
    sky(dt, t);
    ambient.update(dt, t, lumi, awake);
    sun.color.copy(dusk).lerp(warm, s.celebrate);
    hemi.intensity = 1.3 + s.celebrate * 0.15;
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song"],
    camera: { pos: [120, 236, 376], look: [120, 6, 76] },
    exposure: 1.0,
    bloom: [0.55, 0.5, 0.86],
    glowColor: 0x7a5a6a,
    haloColor: 0xd8f4ff,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 42, x1: 204, y0: 30, y1: 150 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [118, 146, 126, 138] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 22 },
      biscuit: { x: P.CAT[0], y: P.CAT[1], height: world.boatTop },
    },
    confetti: [[124, 84], [84, 112], [170, 104]],
    mission,
  };
}
