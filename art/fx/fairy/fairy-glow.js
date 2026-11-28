import { fit, hex, wrap, cycle, sparkle, flare, TAU } from "../../core/index.js";
import { shift } from "../critters/_lib.js";
import { GRID, body, wings, dust, fairyFB, flapFB } from "./_fairy.js";

export const meta = {
  name: "Fairy glow",
  desc: "Lumi's glow ability: she hugs herself, flares warm-white, and holds a soft pool of light around her that pushes back the dark, with motes circling slowly in it.",
  tags: ["fairy", "character", "hero", "ability", "light", "glow", "loop"],
  size: [112, 96],
  origin: [56, 50],
  duration: 2.4,
  loop: true,
  fps: 30,
  bg: "black",
  options: {
    palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"],
    warm: ["#5a3a1a", "#c88a3a", "#ffd27a", "#fff6d6"],
    seed: 1,
  },
};

const D = meta.duration, FLAPS = 10;

function pose(t) {
  const ph = wrap(t, D) / D;
  return { x: 0, y: Math.round(1.6 * Math.sin(ph * TAU * 2)), beat: ph * FLAPS, ph };
}

export function draw(p, time, o) {
  const t = shift(time, D, o.seed), C = fit(o.palette, 5), W = fit(o.warm, 4), S = pose(t);
  const swing = 0.42 * Math.cos(S.beat * TAU), open = 0.55 + 0.45 * Math.abs(Math.cos(S.beat * TAU));
  const breathe = 0.5 + 0.5 * Math.sin(S.ph * TAU);
  p.glow(S.x - 2, S.y - 3, 46, W[1], 0.22 + 0.06 * breathe);
  p.glow(S.x - 2, S.y - 3, 26, W[2], 0.1 + 0.05 * breathe);
  cycle(t, D, 10, o.seed * 11 + 2, D, (age, L, r, i) => {
    const a0 = r.range(0, TAU) + (age / L) * TAU * (r.chance(0.5) ? 1 : -1), rad = r.range(12, 30);
    const x = S.x - 2 + Math.cos(a0) * rad, y = S.y - 3 + Math.sin(a0) * rad * 0.7;
    const tw = 0.5 + 0.5 * Math.sin(age * 6 + i * 1.3);
    p.dot(x, y, tw > 0.7 ? W[3] : W[2], 0.5 + 0.5 * tw);
    p.glow(x, y, 4, W[2], 0.3 * tw);
  });
  dust(p, C, t, D, 10, o.seed * 5 + 3, pose);
  if (o.dir && o.dir !== "side") fairyFB(p, C, S.x, S.y, o.dir, { ...flapFB(S.beat), glow: false });
  else {
    wings(p, C, S.x, S.y, swing, open);
    body(GRID);
    GRID.draw(p, 1, S.x, S.y);
  }
  const sh = 0.5 + 0.5 * Math.sin(S.ph * TAU * 2);
  flare(p, S.x + 1, S.y + 2, 4 + 2 * sh, 0.25 + 0.15 * sh, o.warm);
}
