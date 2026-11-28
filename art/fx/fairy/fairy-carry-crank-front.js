import * as base from "./fairy-carry-front.js";

export const meta = {
  ...base.meta,
  name: `${base.meta.name} crank`,
  desc: "Lumi hauls the music box crank: she hugs the brass handle in front of her, wings beating hard, sagging with every stroke.",
  tags: [...base.meta.tags, "crank"],
  options: { ...base.meta.options, item: "crank" },
};

export const draw = base.draw;
