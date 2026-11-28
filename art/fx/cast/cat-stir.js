import { wrap, TAU, hex, clamp } from "../../core/index.js";
import { catGrid, cat, catFB } from "./_cat.js";
import { INK, shadow } from "./_cast.js";

export const meta = {
  name: "Cat stir",
  desc: "Biscuit half wakes when Lumi is too noisy: an ear flicks, one green eye opens and looks about, her tail thumps once, then she settles and the eye drifts shut.",
  tags: ["cat", "character", "npc", "hazard", "wake", "warning", "loop"],
  size: [72, 56],
  origin: [34, 48],
  duration: 2.4,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { seed: 1 },
};

const D = meta.duration, G = catGrid();
const WARN = hex("#ffd27a");

export function draw(p, time, o) {
  const fb = o.dir && o.dir !== "side", hx = fb ? -3 : -14;
  const t = wrap(time, D), br = 0.5 + 0.5 * Math.sin((t / D) * TAU);
  const ear = t > 0.15 && t < 0.3 ? 2 : t > 0.35 && t < 0.45 ? 1 : 0;
  const eye = t > 0.5 && t < 1.7 ? 1 : 0;
  const tail = t > 0.9 && t < 1.25 ? Math.sin(((t - 0.9) / 0.35) * Math.PI) * 1.4 : 0;
  shadow(p, 2, 20);
  if (fb) catFB(G, o.dir, { breathe: br, ear, eye, tail });
  else cat(G, { breathe: br, ear, eye, tail });
  G.draw(p, 1, 0, 0);
  const a = clamp((t - 0.45) / 0.1) * (1 - clamp((t - 1.6) / 0.2));
  if (a > 0) {
    const y = -36 + Math.round(Math.sin(t * 10));
    p.glow(hx, y + 4, 8, WARN, 0.25 * a);
    p.text("!", hx, y, WARN, { font: "big", align: "center", outline: INK, a });
  }
}
