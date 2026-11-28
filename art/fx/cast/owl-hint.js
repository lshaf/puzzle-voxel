import { wrap, clamp, hex, ease, TAU } from "../../core/index.js";
import { OWL_SETS, OWL_PAL, WING_UP, owlBody, branch, OWL_GRID } from "./_owl.js";
import { INK, sparkle } from "./_cast.js";

export const meta = {
  name: "Owl hint",
  desc: "Tock gives a hint: he hoots, lifts one wing to point the way, and a glowing question mark bobs over his head while sparkles wink off his wing tip.",
  tags: ["owl", "character", "helper", "npc", "hint", "point", "loop"],
  size: [64, 60],
  origin: [30, 46],
  duration: 2.4,
  loop: true,
  fps: 30,
  bg: "dark",
  options: { seed: 1 },
};

const D = meta.duration, G = OWL_GRID();
const GOLD = hex("#ffd27a"), GOLD_HOT = hex("#fff6d6");

export function draw(p, time, o) {
  const set = OWL_SETS[o.dir ?? "front"];
  const t = wrap(time, D);
  const lift = clamp(ease.outBack ? ease.outBack(clamp(t / 0.3)) : t / 0.3) * (1 - clamp((t - 2.0) / 0.3));
  const hoot = (t > 0.1 && t < 0.35) || (t > 0.5 && t < 0.75);
  branch(p, 0);
  owlBody(G, hoot ? set.hoot : set.base, o.dir === "back" ? 0 : 1, (g) => {
    if (lift > 0.3) g.sprite(WING_UP, OWL_PAL, set.wingX, -6 - Math.round(lift * 3));
  });
  G.draw(p, 1, 0, -9);
  if (lift > 0.3) {
    const tw = 0.5 + 0.5 * Math.sin(t * 9);
    sparkle(p, set.wingX + 8, -18 - Math.round(lift * 3), 2 + tw * 1.5, GOLD_HOT, GOLD, 0.4);
  }
  const qa = clamp(t / 0.25) * (1 - clamp((t - 2.05) / 0.3));
  if (qa > 0) {
    const qy = -34 + Math.round(Math.sin(t * 4) * 1.5);
    p.glow(0, qy + 4, 10, GOLD, 0.3 * qa);
    p.text("?", 0, qy, GOLD, { font: "big", align: "center", outline: INK, a: qa });
  }
}
