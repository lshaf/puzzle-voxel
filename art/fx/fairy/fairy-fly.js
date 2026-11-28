import { fit, hex, wrap, cycle, sparkle, TAU } from "../../core/index.js";
import { shift } from "../critters/_lib.js";
import { BODY, GRID, DUST, body, wings, shear, dust, fairyFB, flapFB } from "./_fairy.js";

export const meta = {
  name: "Fairy fly",
  desc: "Lumi darts to the right: she leans into the flight, her wings sweep back and blur with fast beats, and a ribbon of twinkling dust streams out behind her.",
  tags: ["fairy", "character", "hero", "flying", "fly", "trail", "glow", "loop"],
  size: [96, 80],
  origin: [64, 34],
  duration: 0.8,
  loop: true,
  fps: 30,
  bg: "dark",
  options: {
    palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"],
    seed: 1,
  },
};

const D = meta.duration, FLAPS = 8, SPEED = 70;
const LEAN = shear(BODY.slice(0, 13).concat(["...k.k.....", "..k.k......"]), 0.22);

function pose(t) {
  const ph = wrap(t, D) / D;
  return { x: 0, y: Math.round(1.2 * Math.sin(ph * TAU * 2)), beat: ph * FLAPS };
}

export function draw(p, time, o) {
  const t = shift(time, D, o.seed), C = fit(o.palette, 5), S = pose(t);
  const swing = 0.3 * Math.cos(S.beat * TAU), open = 0.45 + 0.4 * Math.abs(Math.cos(S.beat * TAU));
  if (o.dir && o.dir !== "side") {
    const back = o.dir === "back", sgn = back ? 1 : -1;
    const trail = () => cycle(t, D, 36, o.seed * 3 + 1, (r) => r.range(0.35, 0.7), (age, L, r, i) => {
      const k = age / L, spread = 2 + age * 22;
      const x = r.range(-1, 1) * spread * 0.6 + Math.sin(age * 9 + i) * 1.5;
      const y = S.y + (back ? 6 : -10) + sgn * age * (back ? 48 : 30) + r.range(-1, 1) * spread * 0.25;
      const tw = 0.5 + 0.5 * Math.sin(age * 15 + i * 2.3), a = Math.min(1, k * 8) * (1 - k);
      p.dot(x, y, tw > 0.7 ? C[4] : r.chance(0.3) ? DUST : C[3], a);
      p.glow(x, y, 5, C[2], 0.4 * a * tw);
      if (i % 6 === 0 && tw > 0.85 && k < 0.35) sparkle(p, x, y, 1, C[4], C[3], 0.25 * a);
    });
    if (!back) trail();
    const F = flapFB(S.beat * 1.2);
    fairyFB(p, C, S.x, S.y, o.dir, { ...F, lean: -0.4, open: F.open * 0.85, key: back ? "STEP_A" : "BODY" });
    if (back) trail();
    return;
  }
  cycle(t, D, 44, o.seed * 3 + 1, (r) => r.range(0.35, 0.7), (age, L, r, i) => {
    const B = pose(wrap(t - age, D)), k = age / L;
    const x = -6 - age * SPEED + r.range(-2, 2), y = B.y - 1 + r.range(-3, 3) + Math.sin(age * 9 + i) * 2 + 8 * age * age;
    const tw = 0.5 + 0.5 * Math.sin(age * 15 + i * 2.3), a = Math.min(1, k * 8) * (1 - k);
    p.dot(x, y, tw > 0.7 ? C[4] : r.chance(0.3) ? DUST : C[3], a);
    p.glow(x, y, 5, C[2], 0.4 * a * tw);
    if (k < 0.5) p.blend(x + 1, y, C[2], 0.5 * a);
    if (i % 6 === 0 && tw > 0.85 && k < 0.35) sparkle(p, x, y, 1, C[4], C[3], 0.25 * a);
  });
  wings(p, C, S.x - 1, S.y, swing, open, -0.45);
  body(GRID, LEAN, 7);
  GRID.draw(p, 1, S.x, S.y);
  p.glow(S.x - 3, S.y - 3, 22, C[2], 0.16);
  p.glow(S.x + 1, S.y - 2, 9, C[3], 0.08);
}
