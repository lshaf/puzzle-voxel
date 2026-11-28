import { fit, wrap, TAU, clamp, ease } from "../../core/index.js";
import { GRID, BODY, ARMS_UP, body, wings, dust, burstStars, fairyFB, flapFB } from "./_fairy.js";

export const meta = {
  name: "Fairy cheer",
  desc: "Lumi celebrates a solved puzzle: she dips, pops up with both arms in the air and a twirl, a ring of stars and dust bursts out round her, and she floats back down.",
  tags: ["fairy", "character", "hero", "cheer", "win", "celebrate", "loop"],
  size: [96, 88],
  origin: [48, 52],
  duration: 1.6,
  loop: true,
  fps: 30,
  bg: "dark",
  options: { palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"], seed: 1 },
};

const D = meta.duration, POP = 0.28;

function pose(t) {
  t = wrap(t, D);
  let y = 0;
  if (t < POP) y = 2.5 * Math.sin((t / POP) * Math.PI * 0.5);
  else if (t < 0.5) y = 2.5 - 11.5 * ease.outQuart((t - POP) / (0.5 - POP));
  else y = -9 * (1 - ease.inOutQuad(clamp((t - 0.5) / (D - 0.5)))) ;
  return { x: 0, y: Math.round(y), t };
}

export function draw(p, time, o) {
  const t = wrap(time, D), C = fit(o.palette, 5), S = pose(t);
  const beat = (t / D) * 10, up = t > POP - 0.04 && t < 1.25;
  const swing = (up ? 0.5 : 0.35) * Math.cos(beat * TAU), open = 0.55 + 0.45 * Math.abs(Math.cos(beat * TAU));
  dust(p, C, t, D, 10, o.seed * 5 + 3, pose);
  burstStars(p, C, t - POP, 12, o.seed, S.x - 1, S.y - 3, 46);
  const flip = t > 0.36 && t < 0.46;
  if (o.dir && o.dir !== "side") {
    const d = flip ? (o.dir === "front" ? "back" : "front") : o.dir;
    fairyFB(p, C, S.x, S.y, d, { ...flapFB(beat), key: up ? "ARMS_UP" : "BODY", glow: false });
  } else {
    wings(p, C, S.x + (flip ? 3 : 0), S.y, swing, open, flip ? 0.6 : 0);
    body(GRID, up ? ARMS_UP : BODY, 5, { flip });
    GRID.draw(p, 1, S.x, S.y);
  }
  const flash = clamp(1 - Math.abs(t - POP - 0.03) / 0.08);
  p.glow(S.x - 2, S.y - 3, 26, C[2], 0.12 + 0.12 * flash);
  if (flash > 0) p.glowRing(S.x - 1, S.y - 3, 6 + 14 * (1 - flash), 2, C[3], 0.5 * flash);
}
