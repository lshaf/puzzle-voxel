import * as THREE from "three";
import { glowMat, wind } from "../../kit.js";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { P, CAM, LOOK, SUN_DIR } from "./layout.js";
import mission from "./mission.js";

export const NAME = "Hutan Bambu Angin";
export const WIN = "Lumi, Pebble, Biscuit, dan burung bulbul memainkan lagu pagi di seruling bambu, sehingga Gerbang Angin terbuka dan kabut pagi menghilang.";
export const meta = { id: "bambu-angin", name: NAME, win: WIN };

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xfff0dc, 0x6a8a5a, 1.3);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2bc, 2.7);
  sun.position.set(120 + SUN_DIR[0], SUN_DIR[1], 80 + SUN_DIR[2]);
  sun.target.position.set(120, 0, 80);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -175, right: 175, top: 150, bottom: -150, near: 40, far: 800 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xc8e4ff, 0.55);
  fill.position.set(420, 160, 260);
  scene.add(fill);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const ambient = addAmbient(world);
  const s = world.state;
  const cool = new THREE.Color(0xffe2bc), warm = new THREE.Color(0xfff0d0);

  function tick(dt, t, lumi, awake) {
    wind.value = t;
    glowMat.color.setScalar(0.92 + 0.1 * Math.sin(t * 2.2));
    sky.state.dawn = s.dawn;
    sky.update(dt, t);
    sun.intensity = 2.7 + s.dawn * 0.5;
    sun.color.copy(cool).lerp(warm, s.dawn);
    hemi.intensity = 1.3 + s.dawn * 0.15;
    ambient(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble", "song", "shrink"],
    camera: { pos: CAM, look: LOOK },
    exposure: 1.0,
    bloom: [0.45, 0.5, 0.88],
    glowColor: 0x7a6844,
    haloColor: 0xf0fff0,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 8, x1: 232, y0: 42, y1: 156 } },
      pebble: { x: P.PEBBLE_ISLE[0], y: P.PEBBLE_ISLE[1], stops: [137, 142, 139, 143] },
      tock: { x: P.TOCK[0], y: P.TOCK[1], height: 24 },
      biscuit: { x: P.CAT_STONE[0], y: P.CAT_STONE[1] },
    },
    confetti: [[120, 70], [70, 110], [170, 104]],
    mission,
  };
}
