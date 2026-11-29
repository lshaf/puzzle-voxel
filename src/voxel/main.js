import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createInput } from "../engine/input.js";
import { loadLibrary } from "../engine/library.js";
import { Lumi, Pebble, Tock, Biscuit } from "../actors/cast.js";
import { createUi } from "../game/ui.js";
import { createMission } from "../game/mission.js";
import { updateTweens } from "../game/tween.js";
import { createMusic } from "../audio/music.js";
import { loadSong } from "../audio/songs/index.js";
import { audio } from "../audio/context.js";
import { LumiModel } from "./chars/lumi.js";
import { PebbleModel } from "./chars/pebble.js";
import { OwlModel } from "./chars/owl.js";
import { CatModel } from "./chars/cat.js";
import { createCubeFx } from "./fx.js";
import { LEVELS } from "./levels/index.js";
import { renderIcons } from "./icons.js";
import { GlowOutlinePass } from "./outline.js";
import { SKILLS } from "../game/skills.js";
import { createSkillFx } from "./skillfx.js";

const stage = document.getElementById("stage");
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
stage.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(32, 16 / 9, 1, 2000);
const idx = Math.max(0, LEVELS.findIndex((m) => `#${m.id}` === location.hash));
const meta = { index: idx, number: idx + 1, name: LEVELS[idx].name, win: LEVELS[idx].win };
document.title = `Lumi · ${meta.name}`;
const level = (await LEVELS[idx].load()).build({ scene, camera, renderer });
const { world, cast } = level;
const view = level.camera ?? {};
camera.position.set(...(view.pos ?? [120, 250, 400]));
const LOOK = new THREE.Vector3(...(view.look ?? [120, 18, 66]));
camera.lookAt(LOOK);
const camOffset = camera.position.clone().sub(LOOK);
const BASE = LOOK.clone();
const pan = view.pan ?? null;
const camTarget = LOOK.clone();
const frameBox = { cx: 0, cz: 0, x0: 0, x1: 0, z0: 0, z1: 0 };
const EDGE = 20, FOV = 33, PX = 3.6;
function fitCamera(w, h) {
  const d = camOffset.length(), aspect = w / h, s0 = 2 * d * Math.tan((FOV * Math.PI) / 360);
  const short = Math.min(w, h) / PX, span = Math.min(s0, aspect < 1 ? short / aspect : short);
  camera.aspect = aspect;
  camera.fov = (2 * Math.atan(span / (2 * d)) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  const top = document.getElementById("top").getBoundingClientRect().bottom;
  const bar = document.getElementById("skills-wrap").getBoundingClientRect().top;
  const ny0 = 1 - (2 * Math.min(top, h * 0.4)) / h, ny1 = 1 - (2 * Math.max(bar, h * 0.6)) / h;
  const saved = camera.position.clone();
  camera.position.copy(BASE).add(camOffset);
  camera.updateMatrixWorld();
  const hit = (nx, ny) => {
    const p = new THREE.Vector3(nx, ny, 0.5).unproject(camera).sub(camera.position);
    return camera.position.clone().addScaledVector(p, (H.lumi - camera.position.y) / Math.min(p.y, -1e-4));
  };
  const mid = (ny0 + ny1) / 2, c = hit(0, mid);
  Object.assign(frameBox, { cx: c.x, cz: c.z, x0: hit(-1, ny1).x, x1: hit(1, ny1).x, z0: hit(0, ny0).z, z1: hit(0, ny1).z });
  camera.position.copy(saved);
  camera.updateMatrixWorld();
}
function followCamera(dt, snap) {
  const b = lumi.bounds, f = frameBox;
  const lo = (edge, view, p) => Math.min(p ?? Infinity, Math.min(0, edge - EDGE - view));
  const hi = (edge, view, p) => Math.max(p ?? -Infinity, Math.max(0, edge + EDGE - view));
  const x = BASE.x + lumi.x - f.cx, z = BASE.z + lumi.y - f.cz;
  const xa = BASE.x + lo(b.x0, f.x0, pan && pan.x0 - BASE.x), xb = BASE.x + hi(b.x1, f.x1, pan && pan.x1 - BASE.x);
  const za = BASE.z + lo(b.y0, f.z0, pan && pan.z0 - BASE.z), zb = BASE.z + hi(b.y1, f.z1, pan && pan.z1 - BASE.z);
  camTarget.set(Math.min(xb, Math.max(xa, x)), BASE.y, Math.min(zb, Math.max(za, z)));
  if (snap) LOOK.copy(camTarget);
  else LOOK.lerp(camTarget, Math.min(1, dt * 2.6));
  camera.position.copy(LOOK).add(camOffset);
}
if (level.exposure) renderer.toneMappingExposure = level.exposure;

const lib = loadLibrary();
const lumi = new Lumi(lib);
Object.assign(lumi, { x: cast.lumi.x, y: cast.lumi.y, bounds: cast.lumi.bounds });
lumi.collide = (p) => {
  world.collide(p, p.small ? 2 : 5);
  if (actors.biscuit) {
    const dx = p.x - biscuit.x, dz = p.y - biscuit.y, d = Math.hypot(dx, dz), min = p.small ? 5 : 9;
    if (d < min && d > 0.001) {
      p.x = biscuit.x + (dx / d) * min;
      p.y = biscuit.y + (dz / d) * min;
    }
  }
};
const pebble = new Pebble(lib);
Object.assign(pebble, cast.pebble ?? { x: -999, y: -999, scripted: true });
const tock = new Tock(lib);
Object.assign(tock, { x: cast.tock.x, y: cast.tock.y });
const biscuit = new Biscuit(lib);
Object.assign(biscuit, cast.biscuit ?? { x: -999, y: -999 });
const H = { lumi: cast.lumi.height ?? 18, tock: cast.tock.height ?? 0, pebble: cast.pebble?.height ?? 0, biscuit: cast.biscuit?.height ?? 0 };

lumi.small = false;
const lumiM = new LumiModel(lumi), pebbleM = new PebbleModel(pebble), tockM = new OwlModel(tock), catM = new CatModel(biscuit);
for (const m of [lumiM, pebbleM, tockM, catM]) scene.add(m.root);
const lumiBase = lumiM.root.scale.x;
let lumiScale = 1;
pebbleM.root.visible = !!cast.pebble;
catM.root.visible = !!cast.biscuit;
const actors = { pebble: !!cast.pebble, biscuit: !!cast.biscuit };

const auraTex = (() => {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.35, "rgba(255,255,255,0.45)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
const aura = new THREE.Sprite(new THREE.SpriteMaterial({ map: auraTex, color: level.haloColor ?? 0xbffcff, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }));
aura.scale.setScalar(20);
scene.add(aura);

const glowLight = new THREE.PointLight(level.glowColor ?? 0xffd27a, 0, 110, 1.4);
scene.add(glowLight);

const fx = createCubeFx(scene);
const skillFx = createSkillFx(scene);
const project = (x, y) => {
  const v = new THREE.Vector3(x, 14, y).project(camera), r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + ((v.x + 1) / 2) * r.width, y: r.top + ((1 - v.y) / 2) * r.height };
};
let musicOn = true, woke = false;
const skillIds = level.skills ?? ["glow"];
const ui = createUi({ toClient: project }, LEVELS, {
  current: idx,
  skills: skillIds,
  icons: renderIcons(["owl", "menu", "scroll", "star", "hand", "lock", ...Object.values(SKILLS).map((s) => s.icon), ...LEVELS.map((l) => l.theme?.glyph).filter(Boolean)]),
  musicOn,
  onSkill: (id) => useSkill(id),
  onAction: () => doAction(),
  onMusic(on) {
    musicOn = on;
    if (on) music.start();
    else music.stop();
  },
});
const music = createMusic(await loadSong(LEVELS[idx].id));
const input = createInput();

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), ...(level.bloom ?? [0.55, 0.5, 0.82]));
composer.addPass(bloom);
const outline = new GlowOutlinePass(scene, camera, { colorA: level.haloColor ?? 0xbffcff, colorB: 0xffd27a });
outline.set(0, [lumiM.root]);
composer.addPass(outline);
composer.addPass(new OutputPass());

const MAX_PIXELS = 2.2e6;
let quality = 1, qualityLock = false;
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  const pr = Math.max(0.5, Math.min(devicePixelRatio, Math.sqrt(MAX_PIXELS / (w * h))) * quality);
  renderer.setPixelRatio(pr);
  composer.setPixelRatio(pr);
  renderer.setSize(w, h);
  composer.setSize(w, h);
}
function layout() {
  resize();
  fitCamera(stage.clientWidth, stage.clientHeight);
  followCamera(0, true);
}
layout();
window.addEventListener("resize", layout);

const mission = createMission({ world, lumi, pebble, tock, biscuit, vfx: fx, ui, music, confetti: level.confetti }, level.mission, meta);
mission.start();

function interactables() {
  const list = world.interact.map((i) => ({ ...i, obj: world.objects[i.tag] }));
  if (actors.pebble && pebbleM.root.visible) list.push({ tag: "pebble", x: pebble.x, y: pebble.y, r: 18, obj: pebbleM.root });
  if (actors.biscuit) list.push({ tag: "biscuit", x: biscuit.x, y: biscuit.y, r: 18, obj: catM.root });
  list.push({ tag: "tock", x: tock.x, y: tock.y - 6, r: 16, obj: tockM.root });
  return list;
}

function nearest() {
  let best = null, bd = Infinity;
  for (const i of interactables()) {
    const d = Math.hypot(lumi.x - i.x, lumi.y - i.y);
    if (d < i.r + 10 && d < bd) {
      best = i;
      bd = d;
    }
  }
  return best;
}

const ready = {};
function useSkill(id) {
  const s = SKILLS[id];
  if (ui.paused || !s || !skillIds.includes(id) || (ready[id] ?? 0) > t) return;
  wake();
  if (id === "glow") {
    lumi.glowing = !lumi.glowing;
    ui.setSkill("glow", lumi.glowing);
  }
  if (id === "shrink") {
    lumi.small = !lumi.small;
    ui.setSkill("shrink", lumi.small);
  }
  if (s.cooldown) {
    ready[id] = t + s.cooldown;
    ui.cooldown(id, s.cooldown);
  }
  skillFx.cast(id, lumi, H.lumi);
  world.onSkill?.(id, lumi);
  mission.skill(id);
}
function doAction() {
  if (ui.paused) return;
  wake();
  const n = nearest();
  if (n) mission.action(n.tag);
}
input.on("action", doAction);
input.on("skill", (i) => skillIds[i] && useSkill(skillIds[i]));
document.getElementById("hint").addEventListener("click", () => {
  wake();
  mission.hint();
});

function wake() {
  if (woke) return;
  woke = true;
  audio();
  if (musicOn) music.start();
}
window.addEventListener("pointerdown", wake, { once: true });
window.addEventListener("keydown", wake, { once: true });

let last = performance.now(), t = 0, perfT = 0, perfN = 0, pausedDrawn = false;
function adapt(real) {
  if (qualityLock || document.hidden || real > 0.25) return;
  perfT += real;
  perfN++;
  if (perfT < 2) return;
  const ms = (perfT / perfN) * 1000;
  perfT = perfN = 0;
  if (ms > 21 && quality > 0.55) {
    quality = Math.max(0.55, quality - 0.15);
    resize();
  } else if (ms < 13.5 && quality < 1) {
    quality = Math.min(1, quality + 0.1);
    resize();
  }
}
function frame(now) {
  if (!ui.paused) adapt((now - last) / 1000);
  const dt = ui.paused ? 0 : Math.min((now - last) / 1000, 0.05);
  last = now;
  t += dt;
  updateTweens(dt);
  lumi.update(dt, input);
  followCamera(dt, false);
  if (actors.pebble) pebble.update(dt);
  tock.update(dt);
  if (actors.biscuit) biscuit.update(dt, lumi);
  if (pebble.riding) {
    pebble.x = pebble.riding.x;
    pebble.y = pebble.riding.y;
  }
  world.update(dt, t, lumi);
  level.tick?.(dt, t, lumi, woke);
  fx.update(dt);
  skillFx.update(dt, t, lumi);
  mission.update(dt);
  lumiM.update(dt, t, H.lumi);
  lumiScale += ((lumi.small ? 0.45 : 1) - lumiScale) * Math.min(1, dt * 8);
  lumiM.root.scale.setScalar(lumiBase * lumiScale);
  if (actors.pebble) pebbleM.update(dt, t, pebble.riding ? H.biscuit + (pebble.riding.height ?? 0) + (pebble.riding.backHeight ?? 7) : H.pebble + (pebble.lift ?? 0));
  tockM.update(dt, t, H.tock, lumi);
  if (actors.biscuit) catM.update(dt, t, H.biscuit);
  glowLight.position.set(lumi.x, H.lumi + 4, lumi.y);
  aura.position.set(lumi.x, H.lumi + 3, lumi.y);
  aura.scale.setScalar(20 * lumiScale);
  aura.material.opacity = 0.26 + Math.sin(t * 3) * 0.06;
  glowLight.intensity += ((lumi.glowing ? 2600 : 0) - glowLight.intensity) * Math.min(1, dt * 6);
  const n = !mission.busy ? nearest() : null;
  outline.set(1, n?.obj ? [n.obj] : []);
  if (!ui.paused || !pausedDrawn) composer.render();
  pausedDrawn = ui.paused;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

if (import.meta.env.DEV) window.__game = { music, lockQuality(q) { qualityLock = q != null; if (q != null) quality = q; resize(); }, THREE, ui, meta, renderer, composer, bloom, outline, camera, LOOK, scene, lumi, pebble, tock, biscuit, world, level, nearest, mission };
