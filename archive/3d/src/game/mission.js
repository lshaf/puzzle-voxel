import * as THREE from "three";
import { wait } from "./tween.js";

export const MISSIONS = [
  { id: "misi-1", name: "Kunci di Toples", load: () => import("./missions/jar.js") },
  { id: "misi-2", name: "Lagu Kotak Musik", load: () => import("./missions/music.js") },
];

export function missionIndex() {
  const i = MISSIONS.findIndex((m) => `#${m.id}` === location.hash);
  return i < 0 ? 0 : i;
}

export function createMission(ctx, def, meta) {
  const { ui, tock, views, vfx, lumi, music } = ctx;
  let step = null;
  let busy = false;
  let idle = 0;
  let markerFor = 0;

  const shown = (o) => {
    for (let p = o; p; p = p.parent) if (!p.visible) return false;
    return true;
  };

  function say(text, seconds = 7) {
    ui.say(text, seconds);
    tock.hint();
  }

  const api = {
    say,
    shown,
    get step() { return step; },
    goTo(next) {
      step = next;
      idle = 0;
      markerFor = 0;
      const s = m.steps[next];
      if (s?.hint) say(s.hint, 9);
    },
    async run(fn) {
      busy = true;
      try {
        await fn();
      } finally {
        busy = false;
      }
    },
    hint,
    hideMarker() {
      markerFor = 0;
    },
    async celebrate(line) {
      step = "done";
      const toCam = views.toCamera(), side = new THREE.Vector3().crossVectors(toCam, new THREE.Vector3(0, 1, 0)).normalize();
      const center = new THREE.Vector3(toCam.x, 0, toCam.z).normalize().multiplyScalar(40).setY(1);
      vfx.spawn("confetti", center.clone(), 0, { onTop: true });
      say(line, 6);
      lumi.cheer();
      music?.playJingle();
      await wait(0.5);
      vfx.spawn("confetti", center.clone().addScaledVector(side, 90), 0, { onTop: true });
      await wait(0.4);
      vfx.spawn("confetti", center.clone().addScaledVector(side, -90), 0, { onTop: true });
      await wait(3.4);
      ui.win(meta);
    },
  };

  const m = def(ctx, api);

  function hint() {
    const custom = m.hint?.(step);
    say(custom ?? m.steps[step].hint);
    markerFor = 6;
  }

  function onTap(tag) {
    idle = 0;
    if (busy || step === "done") return true;
    if (tag === "tock") {
      hint();
      return true;
    }
    return m.onTap(tag) ?? false;
  }

  function update(dt) {
    m.update?.(dt);
    idle += dt;
    if (idle > 20 && step !== "done" && !busy) {
      idle = 0;
      markerFor = 6;
    }
    markerFor = Math.max(0, markerFor - dt);
    const g = markerFor > 0 && !busy && step !== "done" ? m.goalPoint(m.steps[step]?.goal) : null;
    if (g?.isVector3) {
      const s = g.clone().project(views.camera);
      ui.marker(s.x, s.y);
    } else if (g instanceof Element) ui.markerOn(g);
    else ui.marker(null);
  }

  step = m.first;
  say(`Misi ${meta.number}: ${meta.name}. ${m.steps[step].hint}`, 10);
  return {
    onTap,
    update,
    hint,
    get busy() { return busy; },
    get goal() { return m.steps[step]?.goal; },
  };
}
