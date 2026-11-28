import { wait } from "./tween.js";

export function createMission(ctx, def, meta) {
  const { ui, tock, vfx, lumi, music } = ctx;
  let step = null;
  let busy = false;
  let idle = 0;
  let markerFor = 0;
  let tier = 0;

  function say(text, seconds = 7) {
    ui.say(text, seconds);
    tock.hint();
  }

  const api = {
    say,
    get step() { return step; },
    goTo(next) {
      step = next;
      idle = 0;
      markerFor = 0;
      tier = 1;
      if (m.steps[next]?.hint) say(m.steps[next].hint, 9);
    },
    async run(fn) {
      busy = true;
      lumi.locked = true;
      try {
        await fn();
      } finally {
        busy = false;
        lumi.locked = false;
      }
    },
    hint,
    async celebrate(line) {
      step = "done";
      say(line, 6);
      const spots = ctx.confetti ?? [[240, 252], [120, 252], [360, 252]];
      vfx.spawn("confetti", ...spots[0], { onTop: true });
      lumi.cheer();
      music?.playJingle();
      await wait(0.5);
      vfx.spawn("confetti", ...spots[1], { onTop: true });
      await wait(0.4);
      vfx.spawn("confetti", ...spots[2], { onTop: true });
      await wait(3.6);
      ui.win(meta);
    },
  };

  const m = def(ctx, api);

  function hint() {
    const st = m.steps[step];
    const tiers = st ? [st.hint, st.hint2, st.hint3].filter(Boolean) : [];
    const pick = Math.min(tier, tiers.length - 1);
    const line = m.hint?.(step, tier) ?? tiers[pick];
    if (!line) return;
    say(line, 9);
    if (!m.vague || pick >= tiers.length - 1) markerFor = 6;
    tier++;
  }

  return {
    get busy() { return busy; },
    get goal() { return m.steps[step]?.goal; },
    hint,
    action(tag) {
      idle = 0;
      if (busy || step === "done") return;
      if (tag === "tock") return hint();
      m.onAction(tag);
    },
    glow() {
      if (!busy && step !== "done") m.onAction("glow");
    },
    skill(id) {
      if (!busy && step !== "done") m.onAction(id);
    },
    update(dt) {
      m.update?.(dt);
      idle += dt;
      if (idle > (m.vague ? 45 : 20) && step !== "done" && !busy) {
        idle = 0;
        if (m.vague) {
          if (m.steps[step]?.hint) say(m.steps[step].hint, 8);
        } else markerFor = 6;
      }
      markerFor = Math.max(0, markerFor - dt);
      const g = markerFor > 0 && !busy && step !== "done" ? m.goalPoint(m.steps[step]?.goal) : null;
      if (g instanceof Element) ui.markerOn(g);
      else if (g) ui.marker(g.x, g.y);
      else ui.marker(null);
    },
    start() {
      step = m.first;
      tier = 1;
      say(`Misi ${meta.number}: ${meta.name}. ${m.steps[step].hint}`, 10);
    },
  };
}
