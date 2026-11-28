import * as base from "./fairy-fly.js";

export const meta = {
  ...base.meta,
  name: `${base.meta.name} back`,
  tags: [...base.meta.tags, "back"],
  options: { ...base.meta.options, dir: "back" },
};

export const draw = base.draw;
