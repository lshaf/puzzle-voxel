import * as THREE from "three";
import { glowMat, wind } from "../../kit.js";
import { buildWorld } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addSky } from "./sky.js";
import { buildRainbow } from "./rainbow.js";
import { mistTime } from "./mist.js";
import { P } from "./layout.js";
import mission from "./mission.js";

export const meta = { id: "istana-awan", name: "Lonceng Pelangi", win: "Lumi dan Pebble membunyikan lonceng pelangi di Istana Awan, sehingga pelangi tersambung lagi dan matahari terbit dengan indah." };

export function build({ scene, camera }) {
  const hemi = new THREE.HemisphereLight(0xffd6e6, 0xa898e0, 1.25);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffdcc0, 2.6);
  sun.position.set(-110, 260, 230);
  sun.target.position.set(120, 0, 70);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -180, right: 180, top: 170, bottom: -170, near: 10, far: 900 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.8;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xc8b0ff, 0.6);
  fill.position.set(380, 120, 240);
  scene.add(fill);
  const rim = new THREE.DirectionalLight(0xffc49a, 0.7);
  rim.position.set(20, 80, -300);
  scene.add(rim);

  const world = buildWorld(scene);
  const sky = addSky(scene, camera);
  const rainbow = buildRainbow(scene);
  const ambient = addAmbient(scene, world);
  const s = world.state;
  const warm = new THREE.Color(0xffe6c8), cool = new THREE.Color(0xffdcc0);

  function tick(dt, t, lumi, awake) {
    wind.value = t;
    mistTime.value = t;
    glowMat.color.setScalar(0.95 + 0.1 * Math.sin(t * 2.2));
    sky.state.rise = s.rise;
    rainbow.state.fix = s.rainbow;
    rainbow.state.glow = s.celebrate;
    sky.update(dt, t);
    rainbow.update(dt, t);
    sun.intensity = 2.6 + s.rise * 0.25;
    sun.color.copy(cool).lerp(warm, s.rise);
    hemi.intensity = 1.25 + s.rise * 0.05;
    ambient(dt, t, lumi, awake);
  }

  return {
    world,
    tick,
    skills: ["glow", "gust", "grow", "bubble"],
    camera: { pos: [120, 250, 402], look: [120, 16, 70] },
    exposure: 0.95,
    bloom: [0.5, 0.55, 0.86],
    glowColor: 0x54402e,
    haloColor: 0xfff0ff,
    cast: {
      lumi: { x: P.LUMI[0], y: P.LUMI[1], height: 18, bounds: { x0: 8, x1: 232, y0: 8, y1: 156 } },
      pebble: null,
      tock: { x: P.TOCK_TURRET[0], y: P.TOCK_TURRET[1], height: 34 },
      biscuit: { x: P.BISCUIT[0], y: P.BISCUIT[1], height: 0 },
    },
    confetti: [[120, 92], [70, 118], [176, 70]],
    mission,
  };
}
