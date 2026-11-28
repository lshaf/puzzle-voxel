import { wrap, seg } from "../../core/index.js";
import { OWL_SETS, owlBody, branch, OWL_GRID } from "./_owl.js";

export const meta = {
  name: "Owl idle",
  desc: "Tock, the old workshop owl and hint helper, sits on his perch: he breathes slowly, blinks his big amber eyes, and tilts his head one way and then the other.",
  tags: ["owl", "character", "helper", "npc", "idle", "loop"],
  size: [56, 48],
  origin: [28, 34],
  duration: 4,
  loop: true,
  fps: 30,
  bg: "dark",
  options: { seed: 1 },
};

const D = meta.duration, G = OWL_GRID();

export function draw(p, time, o) {
  const set = OWL_SETS[o.dir ?? "front"];
  const t = wrap(time, D);
  const blink = (t > 1.1 && t < 1.22) || (t > 3.3 && t < 3.42);
  const tilt = t > 1.8 && t < 2.5 ? 1 : t > 2.6 && t < 3.1 ? -1 : 0;
  const breathe = Math.sin((t / D) * Math.PI * 4) > 0 ? 1 : 0;
  branch(p, 0);
  owlBody(G, blink ? set.blink : set.base, o.dir === "back" ? 0 : tilt);
  G.draw(p, 1, 0, -9 + 1 - breathe);
}
