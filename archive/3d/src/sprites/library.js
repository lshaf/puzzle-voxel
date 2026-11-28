import { loadSheet } from "./sheet.js";

const jsons = import.meta.glob("../../art/sprites/*/*/*.json", { eager: true, import: "default" });
const pngs = import.meta.glob(["../../art/sprites/*/*/*.png", "!**/contact.png"], { eager: true, query: "?url", import: "default" });

export function loadLibrary() {
  const lib = {};
  for (const [path, json] of Object.entries(jsons)) {
    const name = path.split("/").at(-2);
    const png = path.replace(/\.json$/, ".png");
    if (pngs[png]) lib[name] = loadSheet(json, pngs[png]);
  }
  return lib;
}
