import { wrap, TAU, hex } from "../../core/index.js";
import { catGrid, cat, catFB } from "./_cat.js";
import { zees, shadow } from "./_cast.js";

export const meta = {
  name: "Cat sleep",
  desc: "Biscuit, the toymaker's ginger tabby, sleeps curled on the rug: her sides rise and fall, her tail tip twitches now and then, and soft Zs float up from her head.",
  tags: ["cat", "character", "npc", "hazard", "sleep", "idle", "loop"],
  size: [72, 52],
  origin: [34, 46],
  duration: 3.2,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { seed: 1 },
};

const D = meta.duration, G = catGrid();

export function draw(p, time, o) {
  const fb = o.dir && o.dir !== "side";
  const t = wrap(time, D), br = 0.5 + 0.5 * Math.sin((t / D) * TAU * 2);
  const tail = t > 2.2 && t < 2.6 ? Math.sin(((t - 2.2) / 0.4) * Math.PI) : 0;
  shadow(p, 2, 20);
  if (fb) catFB(G, o.dir, { breathe: br, tail });
  else cat(G, { breathe: br, tail });
  G.draw(p, 1, 0, 0);
  zees(p, t, fb ? -2 : -12, fb ? -24 : -22, D / 2, hex("#cfe6ff"), hex("#8fb8ff"));
}
