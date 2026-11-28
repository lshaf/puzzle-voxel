import * as base from "./fairy-fly.js";

export const meta = {
  ...base.meta,
  name: `${base.meta.name} front`,
  tags: [...base.meta.tags, "front"],
  options: { ...base.meta.options, dir: "front" },
};

export const draw = base.draw;
