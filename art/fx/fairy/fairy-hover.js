import { fit, wrap, TAU } from "../../core/index.js";
import { shift } from "../critters/_lib.js";
import { GRID, body, wings, dust, fairyFB, flapFB } from "./_fairy.js";

export const meta = {
  name: "Fairy hover",
  desc: "Lumi, a tiny leaf-capped fairy, hovers in place facing right: four glassy mint wings beat fast, the body bobs, and a trickle of glowing dust falls from the wings.",
  tags: ["fairy", "character", "hero", "flying", "hover", "glow", "loop"],
  size: [64, 56],
  origin: [36, 32],
  duration: 1.2,
  loop: true,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"],
    seed: 1,
  },
};

const D = meta.duration, FLAPS = 6;

function pose(t) {
  const ph = wrap(t, D) / D;
  return { x: 0, y: Math.round(1.6 * Math.sin(ph * TAU)), beat: ph * FLAPS };
}

export function draw(p, time, o) {
  const t = shift(time, D, o.seed), C = fit(o.palette, 5), S = pose(t);
  const swing = 0.42 * Math.cos(S.beat * TAU), open = 0.55 + 0.45 * Math.abs(Math.cos(S.beat * TAU));
  dust(p, C, t, D, 14, o.seed * 5 + 3, pose);
  if (o.dir && o.dir !== "side") return fairyFB(p, C, S.x, S.y, o.dir, flapFB(S.beat));
  wings(p, C, S.x, S.y, swing, open);
  body(GRID);
  GRID.draw(p, 1, S.x, S.y);
  p.glow(S.x - 3, S.y - 3, 22, C[2], 0.14);
  p.glow(S.x - 2, S.y - 2, 9, C[3], 0.08);
}
