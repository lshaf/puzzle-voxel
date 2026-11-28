import * as THREE from "three";
import { buildCave } from "./world.js";
import { addAmbient } from "./ambient.js";
import { addBackdrop } from "./sky.js";
import * as L from "./layout.js";
import crystalMission from "./mission.js";

const VIEW = L.VIEW;

export function build({ scene }) {
  scene.background = new THREE.Color(0x020408);
  scene.fog = new THREE.Fog(0x03080c, 480, 1000);
  const hemi = new THREE.HemisphereLight(0x3a6a8c, 0x0a0e16, 1.1);
  const sky = new THREE.DirectionalLight(0x8ac8ff, 1.0);
  sky.position.set(...L.SUN.pos);
  sky.target.position.set(...L.SUN.at);
  sky.castShadow = true;
  sky.shadow.mapSize.set(2048, 2048);
  Object.assign(sky.shadow.camera, { left: -190, right: 190, top: 190, bottom: -190, near: 10, far: 800 });
  sky.shadow.bias = -0.0006;
  sky.shadow.normalBias = 0.8;
  scene.add(hemi, sky, sky.target);

  const world = buildCave(scene, { hemi, sky });
  const ambient = addAmbient(scene, world);
  const backdrop = addBackdrop(scene, VIEW.pos, VIEW.look);

  function tick(dt, t, lumi, awake) {
    ambient(dt, t, lumi, awake);
    backdrop(dt, t, world.state.sun);
  }

  return {
    world,
    tick,
    camera: VIEW,
    exposure: 1.15,
    bloom: [0.55, 0.4, 0.6],
    glowColor: 0xffdca0,
    cast: {
      lumi: { x: L.LUMI[0], y: L.LUMI[1], height: 18, bounds: { x0: 14, x1: 224, y0: 18, y1: 152 } },
      pebble: { x: 62, y: 130, stops: [62, 78, 56, 72] },
      tock: { x: L.PERCH[0], y: L.PERCH[1], height: L.PERCH[2] },
      biscuit: null,
    },
    confetti: [[120, 60], [76, 96], [164, 96]],
    mission: crystalMission,
  };
}
