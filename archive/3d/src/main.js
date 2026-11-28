import * as THREE from "three";
import { createPixelRenderer } from "./render/pixel.js";
import { createViews } from "./render/views.js";
import { buildWorkshop } from "./room/workshop.js";
import { loadLibrary } from "./sprites/library.js";
import { Lumi, Tock, Biscuit, Pebble } from "./actors/cast.js";
import { createVfx } from "./game/vfx.js";
import { MISSIONS, missionIndex, createMission } from "./game/mission.js";
import { createMusic } from "./audio/music.js";
import { audio } from "./audio/context.js";
import { updateTweens } from "./game/tween.js";
import { createUi } from "./game/ui.js";

const stage = document.getElementById("stage");
const { render, canvas } = createPixelRenderer(stage);

const roomScene = new THREE.Scene();
const spriteScene = new THREE.Scene();
const { room, walls, anim, props } = buildWorkshop();
roomScene.add(room);

roomScene.add(new THREE.HemisphereLight("#8e7a9e", "#3b2418", 1.4));
const key = new THREE.DirectionalLight("#fff0d8", 2.4);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
key.shadow.camera.left = -230;
key.shadow.camera.right = 230;
key.shadow.camera.top = 230;
key.shadow.camera.bottom = -230;
key.shadow.camera.near = 1;
key.shadow.camera.far = 1600;
key.shadow.bias = -0.0008;
key.shadow.normalBias = 1.2;
roomScene.add(key, key.target);
const moon = new THREE.DirectionalLight("#5f8fb8", 0.6);
moon.position.set(118, 140, -300);
roomScene.add(moon);

const views = createViews(walls);
const lib = loadLibrary();
const lumi = new Lumi(lib);
const tock = new Tock(lib);
tock.wall = walls[0].group;
const biscuit = new Biscuit(lib);
const pebble = new Pebble(lib);
const actors = [tock, biscuit, pebble, lumi];
for (const a of actors) spriteScene.add(a.view.sprite);
const vfx = createVfx(lib, spriteScene, views);
const ui = createUi(canvas);
const music = createMusic();
const glowLight = new THREE.PointLight("#ffd27a", 0, 80, 1.6);
roomScene.add(glowLight);
const idx = missionIndex();
const meta = { index: idx, number: idx + 1, name: MISSIONS[idx].name, winText: "" };
let puzzle = null;
MISSIONS[idx].load().then((mod) => {
  meta.winText = idx === 0
    ? "Lumi, Pebble, dan Tock berhasil mengambil kunci dari toples dan membuka pintu."
    : "Lumi dan Pebble menemukan engkol, memainkan lagu kotak musik, dan membuka laci rahasia.";
  puzzle = createMission({ props, room, lumi, pebble, tock, vfx, views, ui, music }, mod.default, meta);
});
document.getElementById("hint").addEventListener("click", () => puzzle?.hint());
const glowButton = document.getElementById("glow");
function toggleGlow() {
  lumi.toggleGlow();
  ui.setGlow(lumi.glowing);
  puzzle?.onTap("glow");
}
glowButton.addEventListener("click", toggleGlow);
const soundButton = document.getElementById("sound");
let musicOn = true;
soundButton.addEventListener("click", () => {
  musicOn = !musicOn;
  soundButton.setAttribute("aria-pressed", String(musicOn));
  if (musicOn) music.start();
  else music.stop();
});
window.addEventListener("pointerdown", () => {
  audio();
  if (musicOn && !music.playing) music.start();
}, { once: true });

const right = new THREE.Vector3(), up = new THREE.Vector3(), toCam = new THREE.Vector3();
function placeKeyLight() {
  views.camera.matrixWorld.extractBasis(right, up, toCam);
  key.position.set(0, 60, 0).addScaledVector(right, -380).addScaledVector(up, 480).addScaledVector(toCam, 300);
  key.target.position.set(0, 40, 0);
  key.target.updateMatrixWorld();
}

const buttons = [...document.querySelectorAll("#hud button[data-view]")];
function markView(name) {
  for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.view === name));
}
for (const b of buttons) b.addEventListener("click", () => views.go(b.dataset.view));
views.onChange(markView);

window.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight") views.turn(1);
  else if (e.key === "ArrowLeft") views.turn(-1);
  else if (e.key === "g" || e.key === "G") toggleGlow();
  else if (e.key === "c" || e.key === "C") lumi.cheer();
  else return;
  e.preventDefault();
});

const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
const shown = (o) => {
  for (let p = o; p; p = p.parent) if (!p.visible) return false;
  return true;
};
canvas.addEventListener("pointerdown", (e) => {
  const r = canvas.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, views.camera);
  if (tock.view.sprite.visible && ray.intersectObject(tock.view.sprite)[0]) {
    puzzle?.onTap("tock");
    return;
  }
  const hit = ray.intersectObject(room, true).find((h) => shown(h.object) && h.face);
  let tag = null;
  if (hit) for (let o = hit.object; o && !tag; o = o.parent) tag = o.userData.tag ?? null;
  const mouse = ray.intersectObject(pebble.view.sprite)[0];
  if (!puzzle) return;
  if (mouse && (puzzle.goal === "pebble" || !tag) && (!hit || mouse.distance < hit.distance + 20)) {
    puzzle.onTap("pebble");
    return;
  }
  if (!hit) return;
  if (puzzle.onTap(tag)) return;
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  const p = hit.point.clone().addScaledVector(n, 12);
  p.y += 6;
  lumi.flyTo(p);
});

if (import.meta.env.DEV) window.__game = { THREE, views, props, room, lumi, pebble, ray, ndc, canvas };
const clock = new THREE.Clock();
let t = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  t += dt;
  views.update(dt);
  updateTweens(dt);
  placeKeyLight();
  for (const f of anim) f(t);
  tock.update(dt, views, lumi);
  biscuit.update(dt, views, lumi);
  pebble.update(dt, views);
  lumi.update(dt, views);
  vfx.update(dt);
  puzzle?.update(dt);
  glowLight.position.copy(lumi.pos);
  glowLight.intensity += ((lumi.glowing ? 900 : 0) - glowLight.intensity) * Math.min(1, dt * 6);
  render(roomScene, spriteScene, views.camera);
  requestAnimationFrame(frame);
}
frame();
