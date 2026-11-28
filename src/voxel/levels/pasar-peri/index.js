import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { SUN } from "./trim.js";
import { P, EYE, BOUNDS } from "./layout.js";
import { firework } from "./sfx.js";
import mission from "./mission.js";

export const NAME = "Pasar Malam Peri";
export const WIN = "Lumi bernyanyi untuk korsel dan para pedagang pemalu, Biscuit dan Pebble memutar kotak musik, dan gerbang terbuka sehingga lampion terbang menerangi Pasar Malam Peri.";
export const meta = { id: "pasar-peri", name: NAME, win: WIN };

const EXPOSURE = 1.08;
const BURST = [0xff7ab0, 0xffd25a, 0x8ad8ff, 0xc8a0ff, 0xff8a3a, 0x9affc8];

export function build({ scene, camera, renderer }) {
  const hemi = new THREE.HemisphereLight(0x7a8ae0, 0x4a3050, 1.35);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xb8c8ff, 1.7);
  moon.position.set(120, 0, 80).addScaledVector(SUN, 420);
  moon.target.position.set(120, 0, 80);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -170, right: 170, top: 150, bottom: -150, near: 150, far: 700 });
  moon.shadow.bias = -0.0005;
  moon.shadow.normalBias = 0.7;
  scene.add(moon, moon.target);
  const warm = new THREE.DirectionalLight(0xffa878, 0.75);
  warm.position.set(260, 120, 360);
  scene.add(warm);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;
  let burstCd = 0, n = 0;

  function tick(dt, t, lumi, awake) {
    sky.state.festival = s.festival;
    sky.update(dt, t);
    ambient.update(dt, t, lumi, awake);
    hemi.intensity = 1.35 + 0.35 * s.festival;
    warm.intensity = 0.75 + 0.5 * s.festival;
    if (renderer) renderer.toneMappingExposure = EXPOSURE + 0.08 * s.festival;
    if (s.festival > 0.05) {
      burstCd -= dt;
      if (burstCd < 0) {
        burstCd = 0.45 + Math.random() * 0.5;
        n++;
        sky.burst(40 + Math.random() * 160, 78 + Math.random() * 26, -10 + Math.random() * 36, BURST[n % BURST.length]);
        if (awake) firework();
      }
    }
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song"],
    camera: { pos: EYE, look: [120, 14, 74] },
    exposure: EXPOSURE,
    bloom: [0.62, 0.5, 0.82],
    glowColor: 0xffd090,
    haloColor: 0xffe8f4,
    cast: {
      lumi: { x: P.START[0], y: P.START[1], height: 18, bounds: BOUNDS },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [100, 136, 108, 128] },
      tock: { x: P.TOCK[0] + 0.5, y: P.TOCK[1] + 0.5, height: 25 },
      biscuit: { x: P.BISCUIT[0], y: P.BISCUIT[1] },
    },
    confetti: [[120, 70], [60, 104], [180, 100]],
    mission,
  };
}
