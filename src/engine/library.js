import { loadSheet } from "./sheet.js";

const jsons = import.meta.glob("../../art/sprites/*/*/*.json", { eager: true, import: "default" });
const pngs = import.meta.glob(["../../art/sprites/*/*/*.png", "!**/contact.png", "!**/*-front.png", "!**/*-back.png", "!**/*-front/*.png", "!**/*-back/*.png", "!**/*-side/*.png"], { eager: true, query: "?url", import: "default" });

export function loadLibrary() {
  const lib = {};
  for (const [path, json] of Object.entries(jsons)) {
    const png = path.replace(/\.json$/, ".png");
    if (pngs[png]) lib[path.split("/").at(-2)] = loadSheet(json, pngs[png]);
  }
  return lib;
}
