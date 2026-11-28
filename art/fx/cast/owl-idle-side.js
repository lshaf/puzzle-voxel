import * as base from "./owl-idle.js";

export const meta = {
  ...base.meta,
  name: `${base.meta.name} side`,
  tags: [...base.meta.tags, "side"],
  options: { ...base.meta.options, dir: "side" },
};

export const draw = base.draw;
