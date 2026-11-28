import { fit, wrap, TAU, cycle } from "../../core/index.js";
import { GRID, STEP_A, STEP_B, BODY, WET_HAIR, PAL, body, wing, WINGS, WG, fairyFB } from "./_fairy.js";
import { hex } from "../../core/index.js";

export const meta = {
  name: "Fairy walk wet",
  desc: "Lumi's wings are soaked, so she trudges along the floor: wings drooped and dull, a step every quarter second, drips falling off the wing tips and her damp hair.",
  tags: ["fairy", "character", "hero", "walk", "wet", "ground", "loop"],
  size: [64, 44],
  origin: [36, 38],
  duration: 1.0,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"], seed: 1 },
};

const D = meta.duration, WATER = hex("#7fc8ff"), WATER_LIGHT = hex("#d8f2ff");
const WET_WINGS = WINGS.map((W) => ({ ...W, len: W.len * 0.72 }));

export function draw(p, time, o) {
  const t = wrap(time, D), C = fit(o.palette, 5), step = Math.floor((t / D) * 4) % 4;
  const rows = step === 0 ? STEP_A : step === 2 ? STEP_B : BODY, bob = step % 2 === 1 ? -1 : 0;
  const x = 0, y = -6 + bob, droop = 0.06 * Math.sin((t / D) * TAU * 4);
  const fb = o.dir && o.dir !== "side";
  if (fb) {
    fairyFB(p, C, x, y, o.dir, {
      key: step === 0 ? "STEP_A" : step === 2 ? "STEP_B" : "BODY", swing: droop, open: 0.45, lean: 1.2, lenK: 0.7,
      pal: WET_HAIR, wingAlpha: 0.85, wingC: [C[0], C[0], C[1], C[2], C[3]], glow: false,
    });
  } else {
    WG.clear();
    for (const W of WET_WINGS) wing(WG, [C[0], C[0], C[1], C[2], C[3]], W, droop, 0.45, -1.2);
    WG.draw(p, 0.85, x, y);
    GRID.clear();
    GRID.sprite(rows, WET_HAIR, 0, 0, { ax: 5, ay: 9 });
    GRID.outline(hex("#2b1d3a"));
    GRID.draw(p, 1, x, y);
  }
  cycle(t, D, 6, o.seed * 3 + 7, (r) => r.range(0.35, 0.55), (age, L, r, i) => {
    const side = r.chance(0.5) ? (fb ? (r.chance(0.5) ? -10 : 10) : -11) : 0;
    const sx = side ? side + r.range(-2, 2) : r.range(-3, 2), sy = side ? 4 : -8;
    const yy = y + sy + 0.5 * 600 * age * age;
    if (yy > 0) return;
    p.px(sx, yy, i % 2 ? WATER : WATER_LIGHT);
    if (age < 0.08) p.px(sx, yy - 1, WATER);
  });
  if (step === 1 || step === 3) {
    const fx = step === 1 ? 3 : -2;
    p.px(fx - 2, 0, WATER); p.px(fx + 2, 0, WATER); p.px(fx - 3, -1, WATER_LIGHT); p.px(fx + 3, -1, WATER_LIGHT);
  }
}
