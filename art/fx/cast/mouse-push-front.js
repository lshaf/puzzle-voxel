import * as base from "./mouse-push.js";

export const meta = {
  ...base.meta,
  name: `${base.meta.name} front`,
  tags: [...base.meta.tags, "front"],
  options: { ...base.meta.options, dir: "front" },
};

export const draw = base.draw;
