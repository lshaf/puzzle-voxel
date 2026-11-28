import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addSky } from "./sky.js";
import { addAmbient } from "./ambient.js";
import { P, EYE, LOOK, PAN, SUN, MAP } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Pohon Bintang";
export const WIN = "Lumi, Pebble, Biscuit, dan Tock membangunkan akar, batang, dan mahkota Pohon Bintang, sehingga bintang-bintang pagi naik ke langit fajar.";
export const meta = { id: "pohon-bintang", name: NAME, win: WIN };

export function build({ scene }) {
  const hemi = new THREE.HemisphereLight(0xb8b0ff, 0x6a4a5a, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffc8b0, 2.1);
  sun.position.set(180 + SUN[0], SUN[1], 160 + SUN[2]);
  sun.target.position.set(180, 0, 160);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -230, right: 230, top: 200, bottom: -200, near: 80, far: 900 });
  sun.shadow.bias = -0.0008;
  sun.shadow.normalBias = 1.0;
  scene.add(sun, sun.target);
  const rim = new THREE.DirectionalLight(0x8ad8ff, 0.5);
  rim.position.set(420, 160, -200);
  scene.add(rim);

  const world = buildWorld(scene);
  const sky = addSky(scene);
  const ambient = addAmbient(world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;
  const c0 = new THREE.Color(0xffb0b8), c1 = new THREE.Color(0xffe6b8), h0 = new THREE.Color(0xa8a0f0), h1 = new THREE.Color(0xd8e8ff);

  function tick(dt, t, lumi, awake) {
    sky.update(dt, t, s);
    const d = s.dawn;
    sun.color.copy(c0).lerp(c1, d);
    sun.intensity = 2.0 + d * 0.8 + s.party * 0.3;
    hemi.color.copy(h0).lerp(h1, d);
    hemi.intensity = 1.2 + d * 0.35;
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: EYE, look: LOOK, pan: PAN },
    exposure: 1.0,
    bloom: [0.55, 0.5, 0.84],
    glowColor: 0x6a5a48,
    haloColor: 0xfff0d8,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: MAP.x0 + 10, x1: MAP.x1 - 10, y0: MAP.z0 + 10, y1: MAP.z1 - 8 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [150, 170, 158, 176] },
      tock: { x: P.TOCK[0][0], y: P.TOCK[0][1], height: P.TOCK_H },
      biscuit: { x: P.BISCUIT[0], y: P.BISCUIT[1], height: 0 },
    },
    confetti: [[180, 200], [130, 220], [230, 220]],
    mission,
  };
}
