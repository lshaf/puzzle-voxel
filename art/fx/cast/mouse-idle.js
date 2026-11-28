import { wrap, TAU, hex } from "../../core/index.js";
import { shadow } from "./_cast.js";
import { mouseGrid, mouse, whiskers, mouseFB, whiskersFB, MOUSE } from "./_mouse.js";

export const meta = {
  name: "Mouse idle",
  desc: "Pebble, a small grey mouse in a blue scarf and Lumi's ground-floor partner, waits on the floor: nose twitching, whiskers quivering, tail swaying, an ear flick and a blink.",
  tags: ["mouse", "character", "partner", "co-op", "idle", "loop"],
  size: [56, 32],
  origin: [28, 26],
  duration: 2.4,
  loop: true,
  fps: 30,
  bg: "ground",
  options: { seed: 1 },
};

const D = meta.duration, G = mouseGrid();

export function draw(p, time, o) {
  const fb = o.dir && o.dir !== "side";
  const t = wrap(time, D);
  const sniff = (t > 0.3 && t < 0.8) || (t > 1.6 && t < 1.9) ? (Math.floor(t * 20) % 2) : 0;
  const blink = t > 1.2 && t < 1.3, ear = t > 2.0 && t < 2.1 ? 1 : 0;
  const tail = (t / D) * TAU;
  shadow(p, 0, 8);
  const st = { sniff, blink, tail, ear, scarf: Math.sin((t / D) * TAU) * 0.5 };
  if (fb) mouseFB(G, o.dir, st);
  else mouse(G, st);
  G.draw(p, 1, 0, 0);
  if (!fb) whiskers(p, G, 5, -7, sniff, MOUSE.belly);
  else if (o.dir === "front") whiskersFB(p, sniff, MOUSE.belly);
}
