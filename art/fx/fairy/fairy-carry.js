import { fit, wrap, TAU } from "../../core/index.js";
import { shift, Grid } from "../critters/_lib.js";
import { ARMS_FRONT, ITEMS, PAL, OUTLINE, wings, dust, fairyFB, flapFB } from "./_fairy.js";

export const meta = {
  name: "Fairy carry",
  desc: "Lumi hauls a brass key almost as long as she is: she hugs it in front of her, her wings beat hard and fast, and she sags and labours with every stroke.",
  tags: ["fairy", "character", "hero", "carry", "item", "flying", "loop"],
  size: [72, 60],
  origin: [36, 32],
  duration: 0.8,
  loop: true,
  fps: 30,
  bg: "dark",
  options: { palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"], item: "key", seed: 1 },
};

const D = meta.duration, FLAPS = 6, CG = new Grid(-14, -10, 32, 20);

function pose(t) {
  const ph = wrap(t, D) / D, beat = ph * FLAPS;
  return { x: 0, y: Math.round(1.5 + 1.5 * Math.cos(beat * TAU)), beat };
}

export function draw(p, time, o) {
  const t = shift(time, D, o.seed), C = fit(o.palette, 5), S = pose(t), [ITEM, ITEM_PAL] = ITEMS[o.item ?? "key"];
  const swing = 0.55 * Math.cos(S.beat * TAU), open = 0.5 + 0.5 * Math.abs(Math.cos(S.beat * TAU));
  dust(p, C, t, D, 8, o.seed * 5 + 3, pose);
  if (o.dir && o.dir !== "side") {
    const F = flapFB(S.beat), front = o.dir === "front";
    const key = (g) => g.sprite(ITEM, ITEM_PAL, front ? -5 : -12, front ? 0 : -1);
    fairyFB(p, C, S.x, S.y, o.dir, { ...F, swing: F.swing * 1.6, grid: CG, glow: false, ...(front ? { over: key } : { under: key }) });
    p.glow(S.x, S.y - 3, 20, C[2], 0.12);
    return;
  }
  wings(p, C, S.x, S.y, swing, open, 0.15);
  CG.clear();
  CG.sprite(ARMS_FRONT, PAL, 0, 0, { ax: 5, ay: 9 });
  CG.sprite(ITEM, ITEM_PAL, 2, 0);
  CG.outline(OUTLINE);
  CG.draw(p, 1, S.x, S.y);
  
  p.glow(S.x - 3, S.y - 3, 20, C[2], 0.12);
}
