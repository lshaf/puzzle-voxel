import * as THREE from "three";
import { glowMat } from "../../kit.js";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { P, SUN, EYE, LOOK, CHAIR } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Perpustakaan Tock";
export const WIN = "Lumi, Pebble, dan Biscuit menemukan tiga pembatas buku ajaib, sehingga Buku Besar Tock terbuka dan cerita-ceritanya terbang menerangi perpustakaan.";
export const meta = { id: "perpustakaan-tock", name: NAME, win: WIN };

export function build({ scene }) {
  scene.background = new THREE.Color(0x150b16);
  const hemi = new THREE.HemisphereLight(0xa090d0, 0x5a3420, 1.05);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffd6a0, 2.3);
  key.position.set(120 + SUN[0], SUN[1], 70 + SUN[2]);
  key.target.position.set(120, 0, 70);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -175, right: 175, top: 150, bottom: -150, near: 60, far: 820 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.8;
  scene.add(key, key.target);
  const moon = new THREE.DirectionalLight(0x8aa4ff, 0.55);
  moon.position.set(150, 220, -240);
  scene.add(moon);

  const world = buildWorld(scene);
  const ambient = addAmbient(world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state, warm = new THREE.Color(0xffd6a0), gold = new THREE.Color(0xffe8b8);

  function tick(dt, t, lumi, awake) {
    glowMat.color.setScalar(0.92 + 0.1 * Math.sin(t * 2.2));
    key.color.copy(warm).lerp(gold, s.glowAll);
    hemi.intensity = 1.05 + s.glowAll * 0.25;
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: EYE, look: LOOK },
    exposure: 1.0,
    bloom: [0.55, 0.5, 0.84],
    glowColor: 0x7a5a38,
    haloColor: 0xfff0d8,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 12, x1: 228, y0: 6, y1: 152 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [96, 132, 108, 140] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 29 },
      biscuit: { x: P.BISCUIT[0], y: P.BISCUIT[1], height: CHAIR.seat },
    },
    confetti: [[120, 70], [70, 110], [176, 96]],
    mission,
  };
}
