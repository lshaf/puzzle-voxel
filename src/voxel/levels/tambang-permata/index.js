import * as THREE from "three";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky, skyLift } from "./sky.js";
import { CAM, LOOK, PAN, SUN, P, MAPW, MAPD } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Tambang Permata";
export const WIN = "Lumi, Pebble, dan Biscuit mengendarai gerobak tambang, membawa pulang tiga kristal warna, dan mencampur cahayanya sampai Prisma Agung menyalakan pelangi di seluruh Tambang Permata.";
export const meta = { id: "tambang-permata", name: NAME, win: WIN };

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xb8a8e0, 0x4a2a24, 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xc8d4ff, 2.1);
  const cx = MAPW / 2, cz = MAPD / 2;
  sun.position.set(cx + SUN[0], SUN[1], cz + SUN[2]);
  sun.target.position.set(cx, 0, cz);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -205, right: 205, top: 170, bottom: -170, near: 150, far: 700 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffa870, 0.45);
  fill.position.set(cx + 300, 120, cz + 260);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(scene, world);
  world.onSkill = (id, lumi) => ambient.onSkill(id, lumi);
  const s = world.state;

  function tick(dt, t, lumi, awake) {
    skyLift.value = s.finale;
    sky.update(t);
    hemi.intensity = 1.35 + s.finale * 0.35;
    sun.intensity = 2.1 + s.finale * 0.4;
    ambient.update(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: CAM, look: LOOK, pan: PAN },
    exposure: 1.05,
    bloom: [0.55, 0.5, 0.84],
    glowColor: 0xffd8a0,
    haloColor: 0xffe0f8,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 8, x1: MAPW - 8, y0: 20, y1: MAPD - 8 } },
      pebble: { x: P.PEBBLE[0], y: P.PEBBLE[1], stops: [140, 176, 150, 168] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 13 },
      biscuit: { x: P.BED[0], y: P.BED[1], height: 0 },
    },
    confetti: [[192, 60], [130, 120], [260, 120]],
    mission,
  };
}
