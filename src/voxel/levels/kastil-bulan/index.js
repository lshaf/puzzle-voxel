import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { CAM, LOOK, PAN, SUN, P, W, D } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Kastil Bulan";
export const WIN = "Lumi, Pebble, dan Biscuit menemukan tiga bintang kecil, menyambungkan rasi Kelinci Bulan, dan membangunkan Bulan sehingga Kastil Bulan bersinar perak di langit malam.";
export const meta = { id: "kastil-bulan", name: NAME, win: WIN };

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xb8c4ff, 0x3a3470, 1.25);
  scene.add(hemi);
  const moon = new THREE.DirectionalLight(0xe4e8ff, 2.3);
  moon.position.set(170 + SUN[0], SUN[1], 110 + SUN[2]);
  moon.target.position.set(170, 0, 110);
  moon.castShadow = true;
  moon.shadow.mapSize.set(2048, 2048);
  Object.assign(moon.shadow.camera, { left: -215, right: 215, top: 165, bottom: -165, near: 120, far: 760 });
  moon.shadow.bias = -0.0006;
  moon.shadow.normalBias = 0.8;
  scene.add(moon, moon.target);
  const rim = new THREE.DirectionalLight(0x9a7aff, 0.5);
  rim.position.set(420, 160, -200);
  scene.add(rim);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;

  function tick(dt, t, lumi, awake) {
    sky.wake.value = s.wake;
    sky.update(dt, t);
    hemi.intensity = 1.25 + s.wake * 0.35;
    moon.intensity = 2.3 + s.wake * 0.5;
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: CAM, look: LOOK, pan: PAN },
    exposure: 1.02,
    bloom: [0.55, 0.5, 0.84],
    glowColor: 0x8a86b8,
    haloColor: 0xe0e8ff,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 6, x1: W - 6, y0: 8, y1: D - 6 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [146, 190, 160, 198] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 21 },
      biscuit: { x: P.HAMMOCK[0], y: P.HAMMOCK[1] + 5, height: 8 },
    },
    confetti: [[170, 110], [120, 150], [220, 150]],
    mission,
  };
}
