import { wrap, TAU, hex } from "../../core/index.js";
import { Grid } from "../critters/_lib.js";
import { mouseGrid, mouse, mouseFB, MOUSE } from "./_mouse.js";
import { INK, puff, shadow } from "./_cast.js";

export const meta = {
  name: "Mouse push",
  desc: "Pebble pushes a wooden toy block: head down and leaning in, feet scrabbling, the block shuddering forward a little with each shove and dust puffing up from behind.",
  tags: ["mouse", "character", "partner", "co-op", "push", "strength", "loop"],
  size: [72, 40],
  origin: [30, 32],
  duration: 0.9,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { seed: 1 },
};

const D = meta.duration, G = mouseGrid(), B = new Grid(0, -16, 18, 18);
const WOOD = hex("#d89a5e"), WOOD_D = hex("#a0623a"), WOOD_L = hex("#f4d29c"), RED = hex("#e0505a");

function block(g) {
  g.clear();
  g.shade(0, -14, 14, 0, (x, y) => (x < 1.5 || y < -12.5 ? WOOD_L : x > 12.5 || y > -1.5 ? WOOD_D : WOOD));
  for (const [x, y] of [[5, -4], [5, -5], [5, -6], [5, -7], [5, -8], [6, -9], [7, -10], [8, -9], [9, -8], [9, -7], [9, -6], [9, -5], [9, -4], [6, -7], [7, -7], [8, -7]]) g.set(x, y, RED);
  g.outline(INK);
}

function drawFB(p, t, o) {
  const ph = t / D, step = Math.floor(ph * 6) % 4, shove = Math.max(0, Math.sin(ph * TAU * 2)), front = o.dir === "front";
  const by = front ? 4 + Math.round(shove) : -11 - Math.round(shove);
  shadow(p, 0, 8);
  if (!front) { shadow(p, 0, 9); block(B); B.draw(p, 1, -7, by); }
  mouseFB(G, o.dir, { step, tail: ph * TAU, scarf: 1.5, paws: true });
  G.draw(p, 1, 0, front ? -6 - Math.round(shove) : Math.round(shove));
  if (front) { block(B); B.draw(p, 1, -7, by); }
  for (let i = 0; i < 2; i++) puff(p, (i ? 4 : -4), front ? -1 : 1, ((t + i * D / 2) % D) - 0.05, 0.4, MOUSE.M);
}

export function draw(p, time, o) {
  if (o.dir && o.dir !== "side") return drawFB(p, wrap(time, D), o);
  const t = wrap(time, D), ph = t / D, step = Math.floor(ph * 6) % 4;
  const shove = Math.max(0, Math.sin(ph * TAU * 2));
  const bx = 11 + Math.round(shove);
  shadow(p, 0, 8);
  shadow(p, bx + 7, 9);
  block(B);
  B.draw(p, 1, bx, 0);
  mouse(G, { lean: 2 + Math.round(shove), step, tail: ph * TAU, scarf: 1.5 });
  G.draw(p, 1, Math.round(shove), 0);
  for (let i = 0; i < 2; i++) puff(p, -6 - i * 2, -1, ((t + i * D / 2) % D) - 0.05, 0.4, MOUSE.M);
}
