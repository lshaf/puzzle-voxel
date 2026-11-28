import * as THREE from "three";
import { WIDTH, HEIGHT } from "./pixel.js";

export const RING = ["front", "right", "back", "left"];
const AZ = { front: 0, right: 90, back: 180, left: 270 };
const PITCH = THREE.MathUtils.degToRad(30);
const DIST = 900;
const TWEEN = 0.45;
const TARGET = new THREE.Vector3(0, 80, 0);

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export function createViews(walls) {
  const camera = new THREE.OrthographicCamera(-WIDTH / 2, WIDTH / 2, HEIGHT / 2, -HEIGHT / 2, 1, 2000);
  const state = { name: "front", az: 0, from: 0, to: 0, t: 1 };
  const listeners = [];

  function place(az) {
    const a = THREE.MathUtils.degToRad(az);
    camera.position.set(
      TARGET.x + DIST * Math.sin(a) * Math.cos(PITCH),
      TARGET.y + DIST * Math.sin(PITCH),
      TARGET.z + DIST * Math.cos(a) * Math.cos(PITCH),
    );
    camera.lookAt(TARGET);
    camera.updateMatrixWorld();
    const h = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    for (const w of walls) w.group.visible = w.normal.dot(h) < 0.3;
  }

  function go(name) {
    if (!(name in AZ) || (name === state.name && state.t >= 1)) return;
    let d = AZ[name] - state.az;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    state.from = state.az;
    state.to = state.az + d;
    state.t = 0;
    state.name = name;
    for (const f of listeners) f(name);
  }

  function turn(dir) {
    const i = RING.indexOf(state.name);
    go(RING[(i + dir + RING.length) % RING.length]);
  }

  function update(dt) {
    if (state.t < 1) {
      state.t = Math.min(1, state.t + dt / TWEEN);
      state.az = state.from + (state.to - state.from) * ease(state.t);
      if (state.t >= 1) state.az = ((state.to % 360) + 360) % 360;
    }
    place(state.az);
  }

  place(state.az);
  return {
    camera,
    state,
    go,
    turn,
    update,
    onChange: (f) => listeners.push(f),
    toCamera: () => new THREE.Vector3().subVectors(camera.position, TARGET).normalize(),
  };
}
