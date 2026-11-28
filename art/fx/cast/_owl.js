import { hex } from "../../core/index.js";
import { Grid } from "../critters/_lib.js";
import { INK, mirror, edit } from "./_cast.js";

const HALF = [
  "...B......",
  "...BB.....",
  "..BbbBBBBB",
  ".BbLLLLLbb",
  ".BbLcccccL",
  "BbLcRRRRcc",
  "BbcRyyyyRc",
  "BbcRyeewRo",
  "BbcRyeeyRo",
  "BbLcRyyRcO",
  "BbLLcRRccc",
  "BbbLccCccc",
  "BBbbcCccCc",
  "BBbbccCccC",
  ".BBbcCccCc",
  ".BBbLcccCc",
  "..BBbLcccc",
  "...BBbLLcc",
  "....BBbbLL",
  "......ff..",
];
export const OWL = edit(mirror(HALF), { 7: [[12, "w"], [13, "e"]], 9: [[10, "o"]] });
export const OWL_BLINK = edit(OWL, {
  6: [[4, "R"], [5, "R"], [6, "R"], [7, "R"], [12, "R"], [13, "R"], [14, "R"], [15, "R"]],
  7: [[4, "c"], [5, "c"], [6, "c"], [7, "c"], [12, "c"], [13, "c"], [14, "c"], [15, "c"]],
  8: [[4, "R"], [5, "R"], [6, "R"], [7, "R"], [12, "R"], [13, "R"], [14, "R"], [15, "R"]],
  9: [[5, "c"], [6, "c"], [13, "c"], [14, "c"]],
});
export const OWL_HOOT = edit(OWL, { 9: [[9, "O"], [10, "O"]], 10: [[9, "o"], [10, "o"]] });
export const OWL_PAL = {
  B: "#4a2e22", b: "#7a4e34", L: "#a8744a", c: "#f2dfbc", C: "#cfae80",
  R: "#6b4a3a", y: "#ffd24a", e: "#2b1d3a", w: "#ffffff", o: "#f0a040", O: "#b8702a", f: "#e8a04a",
};
export const WING_UP = [
  ".....LL",
  "....LbL",
  "...LbbL",
  "..LbbB.",
  ".LbbB..",
  "LbbB...",
  "bbB....",
];
export const BRANCH = hex("#6b3f26"), BRANCH_LIGHT = hex("#a0623a");

export const OWL_SIDE = [
  ".......BB.......",
  "......BbB.......",
  "....BBbbbBB.....",
  "...BbLLLLLbB....",
  "..BbLLLccccLB...",
  "..BbLLcRRRRcB...",
  ".BbLLcRyyyyRcB..",
  ".BbLLcRyywwRco..",
  ".BbLLcRyyeeRcoO.",
  ".BbLLLcRRRRccO..",
  ".BbbLLLccccccB..",
  ".BbbbbLLcCcCcB..",
  "BBbBbbbLccCccB..",
  "BbBbbBbbLcCcB...",
  "BbbBbbBbbLccB...",
  ".BbbBbbBbbLcB...",
  "..BBbbBbbbLB....",
  "...BBBbbbBB.....",
  "....BBBBBB......",
  ".......ff.......",
];
export const OWL_SIDE_BLINK = edit(OWL_SIDE, {
  6: [[7, "R"], [8, "R"], [9, "R"], [10, "R"]],
  7: [[7, "c"], [8, "c"], [9, "c"], [10, "c"]],
  8: [[7, "R"], [8, "R"], [9, "R"], [10, "R"]],
});
export const OWL_SIDE_HOOT = edit(OWL_SIDE, { 8: [[14, "."]], 9: [[13, "O"], [14, "o"]] });
const BACK_HALF = [
  "...B......",
  "...BB.....",
  "..BbbBBBBB",
  ".BbbbbLLLL",
  ".BbbLLLLLL",
  "BbbLLbLLbL",
  "BbLLbLLbLL",
  "BbLLLLLLLL",
  "BbbLLbLLLb",
  "BbbbLLLLLL",
  "BbbbbLLLLL",
  "BBbbbbLbbb",
  "BBbBbbbLbb",
  "BBbbBbbbLb",
  ".BBbbBbbbL",
  ".BBbbbBbbb",
  "..BBbbbBbb",
  "...BBbbbBb",
  "....BBbbbb",
  "......ff..",
];
export const OWL_BACK = mirror(BACK_HALF);
export const OWL_SETS = {
  front: { base: OWL, blink: OWL_BLINK, hoot: OWL_HOOT, wingX: 9 },
  side: { base: OWL_SIDE, blink: OWL_SIDE_BLINK, hoot: OWL_SIDE_HOOT, wingX: 7 },
  back: { base: OWL_BACK, blink: OWL_BACK, hoot: OWL_BACK, wingX: 9 },
};

export function owlBody(g, rows, tilt = 0, extra) {
  g.clear();
  const head = rows.slice(0, 11), bodyRows = rows.slice(11), ax = rows[0].length / 2;
  g.sprite(bodyRows, OWL_PAL, 0, 0, { ax, ay: 0 });
  g.sprite(head, OWL_PAL, tilt, -11, { ax, ay: 0 });
  if (extra) extra(g);
  g.outline(INK);
}

export function branch(p, y) {
  for (let x = -18; x <= 18; x++) {
    const yy = y + Math.round(Math.sin(x * 0.18) * 0.6);
    p.px(x, yy, BRANCH_LIGHT); p.px(x, yy + 1, BRANCH); p.px(x, yy + 2, INK);
  }
}

export const OWL_GRID = () => new Grid(-16, -20, 32, 32);
