import { wrap, TAU, hex } from "../../core/index.js";
import { shadow } from "./_cast.js";
import { mouseGrid, mouse, whiskers, mouseFB, whiskersFB, MOUSE } from "./_mouse.js";

export const meta = {
  name: "Mouse walk",
  desc: "Pebble scurries along the floor to the right: quick little steps, a bounce in his body, his tail trailing in a wave and the ends of his blue scarf flapping behind.",
  tags: ["mouse", "character", "partner", "co-op", "walk", "run", "loop"],
  size: [56, 32],
  origin: [28, 26],
  duration: 0.4,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { seed: 1 },
};

const D = meta.duration, G = mouseGrid();

export function draw(p, time, o) {
  const fb = o.dir && o.dir !== "side";
  const t = wrap(time, D), ph = t / D, step = Math.floor(ph * 4) % 4;
  const bob = step % 2 === 0 ? 0 : -1;
  shadow(p, 0, 8);
  const st = { step, tail: ph * TAU * 2, scarf: 1 + Math.sin(ph * TAU * 2) * 0.8 };
  if (fb) mouseFB(G, o.dir, st);
  else mouse(G, st);
  G.draw(p, 1, 0, bob);
  if (!fb) whiskers(p, G, 5, -7 + bob, 0, MOUSE.belly);
  else if (o.dir === "front") whiskersFB(p, 0, MOUSE.belly, -9 + bob);
}
