import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { buzz, birdsong } from "./sfx.js";
import { VIEW, SUN } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Taman Lebah";
export const WIN = "Lumi menenangkan lebah, menari bersama Lala, dan bersama Pebble dan Biscuit mengalirkan madu untuk Pesta Musim Semi di Taman Lebah.";

const EXPOSURE = 1.0;

export function build({ scene, camera, renderer }) {
  const hemi = new THREE.HemisphereLight(0xcfeaff, 0x8ab860, 1.45);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff2d8, 2.8);
  sun.position.set(...SUN.pos);
  sun.target.position.set(...SUN.at);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -138, right: 138, top: 162, bottom: -125, near: 270, far: 580 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.7;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffd8ec, 0.5);
  fill.position.set(380, 160, 240);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  const P = world.points;
  let hum = 2, bird = 5, last = -1;

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t);
    ambient(dt, t, lumi, awake);
    const s = world.state;
    if (s.fest !== last) {
      last = s.fest;
      sky.setFest(s.fest);
      sun.intensity = 2.8 + 0.5 * s.fest;
      hemi.intensity = 1.45 + 0.25 * s.fest;
      if (renderer) renderer.toneMappingExposure = EXPOSURE + 0.08 * s.fest;
    }
    if (!awake) return;
    hum -= dt;
    if (hum < 0) {
      hum = 1.6 + Math.random() * 2.4;
      const d = Math.min(Math.hypot(lumi.x - P.SWARM[0], lumi.y - P.SWARM[1]), Math.hypot(lumi.x - P.HIVE[0], lumi.y - P.HIVE[1]) + 10, Math.hypot(lumi.x - P.SKEPS[0], lumi.y - P.SKEPS[1]) + 10);
      const k = Math.max(0, 1 - d / 110) * (s.calm > 0.5 ? 0.6 : 1.3);
      if (k > 0.05) buzz(0.03 * k);
    }
    bird -= dt;
    if (bird < 0) {
      bird = 7 + Math.random() * 8;
      birdsong();
    }
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song"],
    camera: { pos: VIEW.pos, look: VIEW.look },
    exposure: EXPOSURE,
    bloom: [0.4, 0.45, 0.92],
    glowColor: 0xffe2a0,
    haloColor: 0xfff0c8,
    cast: {
      lumi: { x: P.START[0], y: P.START[1], height: 18, bounds: { x0: 8, x1: 232, y0: 10, y1: 152 } },
      pebble: { x: 88, y: 146, stops: [70, 104, 80, 112] },
      tock: { x: P.TOCK[0] + 0.5, y: P.TOCK[1], height: 15 },
      biscuit: { x: P.BASKET[0], y: P.BASKET[1] },
    },
    confetti: [[116, 96], [60, 100], [180, 96]],
    mission,
  };
}
