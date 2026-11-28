import { hex, clamp, wrap, cycle, sparkle, TAU } from "../../core/index.js";
import { Grid } from "../critters/_lib.js";

export const BODY = [
  "......G....",
  ".....Gg....",
  "...gGGGg...",
  "..gGGGGgn..",
  ".dhhHHHhhd.",
  ".dhHHhhhhh.",
  ".dhhhssssh.",
  ".dhhsesses.",
  ".ddhsssbss.",
  "..dhhkssk..",
  "...sgGGgs..",
  "....gGGg...",
  "...ngggggn.",
  ".....k.k...",
  "....k.k....",
];
export const PAL = {
  G: "#9be86a", g: "#4fb04a", n: "#2f7a3c",
  H: "#ffc2cf", h: "#f2708e", d: "#b8456a",
  s: "#ffe0c4", k: "#f0b096", b: "#ff9aa8", e: "#2b1d3a",
};
export const OUTLINE = hex("#2b1d3a");
export const GRID = new Grid(-8, -10, 16, 20), WG = new Grid(-26, -28, 40, 40);

export const WINGS = [
  { rx: -2, ry: -1, ang: -2.2, len: 17, wid: 4.6, far: false },
  { rx: -2, ry: 1, ang: -2.95, len: 11, wid: 3.4, far: false },
  { rx: -1, ry: -2, ang: -1.85, len: 12, wid: 3.4, far: true },
];

export function wing(g, C, W, swing, open, lean = 0) {
  const m = W.mir ? -1 : 1, a = W.ang + m * (lean + swing * (W.far ? -0.6 : 1)), ca = Math.cos(a), sa = Math.sin(a);
  const L = W.len, hw0 = W.wid * open, R = L + 2, x0 = W.rx, y0 = W.ry, dim = W.far ? 0.8 : 1;
  g.shade(x0 - R, y0 - R, x0 + R, y0 + R, (x, y, out) => {
    const dx = x - x0, dy = y - y0, u = dx * ca + dy * sa, v = -dx * sa + dy * ca;
    if (u < 0.5 || u > L) return 0;
    const k = u / L, hw = Math.max(0.6, hw0 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 0.7) * (0.7 + 0.4 * k));
    const e = hw - Math.abs(v);
    if (e < 0) return 0;
    if (e < 1) { out.a = 0.95 * dim; return k > 0.6 ? C[4] : C[3]; }
    if (Math.abs(v - 0.3) < 0.55 && k < 0.75) { out.a = 0.6 * dim; return C[3]; }
    out.a = (0.3 + 0.25 * k) * dim;
    if (W.far) return C[2];
    if (Math.abs(k - 0.62) < 0.08 && v < -0.5) { out.a = 0.7; return C[4]; }
    return k < 0.35 ? C[1] : C[2];
  });
}

export function wings(p, C, cx, cy, swing, open, lean = 0) {
  WG.clear();
  for (const W of WINGS) if (W.far) wing(WG, C, W, swing, open, lean);
  for (const W of WINGS) if (!W.far) wing(WG, C, W, swing, open, lean);
  WG.draw(p, 1, cx, cy);
  const a = WINGS[0].ang + lean + swing, L = WINGS[0].len * 0.7;
  p.glow(cx + WINGS[0].rx + Math.cos(a) * L, cy + WINGS[0].ry + Math.sin(a) * L, 9, C[2], 0.14);
}

export const shear = (rows, k, pivot = 9) =>
  rows.map((row, r) => {
    const d = Math.round((pivot - r) * k), pad = ".".repeat(Math.abs(d) + 2);
    const w = pad + row + pad, start = pad.length - d;
    return w.slice(start, start + row.length + 4);
  });

export function body(g, rows = BODY, ax = 5, opts = {}) {
  g.clear();
  g.sprite(rows, PAL, 0, 0, { ax, ay: 9, ...opts });
  g.outline(OUTLINE);
}

export const DUST = hex("#fff3a0");

export function dust(p, C, t, D, n, seed, at, spread = 1) {
  cycle(t, D, n, seed, (r) => r.range(0.6, 1.1), (age, L, r, i) => {
    const B = at(wrap(t - age, D)), k = age / L;
    const x = B.x - 4 + r.range(-6, 3) * spread + Math.sin(age * 5 + i) * 1.2, y = B.y + r.range(-4, 2) + 10 * age + 6 * age * age;
    const tw = 0.5 + 0.5 * Math.sin(age * 13 + i * 1.7), a = Math.min(1, k * 6) * (1 - k);
    p.dot(x, y, tw > 0.75 ? C[4] : r.chance(0.35) ? DUST : C[3], a);
    p.glow(x, y, 4, C[2], 0.35 * a * tw);
    if (i % 7 === 0 && tw > 0.9 && k < 0.3) sparkle(p, x, y, 1, C[4], C[3], 0.2 * a);
  });
}

const swap = (rows, edits) => rows.map((row, r) => {
  const e = edits[r];
  if (!e) return row;
  const a = [...row];
  for (const [c, ch] of e) a[c] = ch;
  return a.join("");
});

export const ARMS_UP = swap(BODY, { 8: [[0, "s"], [10, "s"]], 9: [[1, "s"], [9, "s"]], 10: [[3, "g"], [8, "g"]] });
export const ARMS_FRONT = swap(BODY, { 10: [[3, "g"], [8, "g"], [9, "s"], [10, "s"]] });
export const STEP_A = swap(BODY, { 13: [[5, "."], [7, "."], [4, "k"], [8, "k"]], 14: [[4, "."], [6, "."], [3, "k"], [9, "k"]] });
export const STEP_B = swap(BODY, { 13: [[5, "k"], [7, "."], [6, "k"]], 14: [[4, "."], [6, "k"], [5, "k"]] });
export const BLINK = swap(BODY, { 7: [[5, "s"], [8, "s"]], 8: [[5, "e"], [6, "e"], [8, "e"]] });
export const WET_HAIR = { ...PAL, H: "#d88aa0", h: "#c4587a", d: "#8a3550" };

export const KEY = [".yYy.......", "yY.yy......", "y...yyYYyyy", "yy.yy..y.y.", ".yyy.......", ];
export const KEY_PAL = { y: "#d89a3a", Y: "#ffe08a" };
export const CRANK = ["YY.........", "yy.........", "yyYYyyyyyy.", "........yy.", "........yy.", ".......ccc.", ".......ccc."];
export const CRANK_PAL = { y: "#d89a3a", Y: "#ffe08a", c: "#f2dfbc" };
export const ITEMS = { key: [KEY, KEY_PAL], crank: [CRANK, CRANK_PAL] };

export function burstStars(p, C, age, n, seed, cx, cy, speed = 40) {
  if (age < 0.03) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + seed * 0.7 + (i % 2) * 0.2, sp = speed * (0.6 + 0.4 * ((i * 37 + seed * 13) % 7) / 7), L = 0.55 + 0.25 * ((i * 11) % 5) / 5;
    if (age > L) continue;
    const k = age / L, d = sp * L * (1 - Math.pow(1 - k, 3));
    const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * 0.8 + 6 * k * k;
    const c = i % 3 === 0 ? DUST : i % 3 === 1 ? C[4] : C[3];
    if (k < 0.6) sparkle(p, x, y, i % 2 ? 2 : 1, c, C[3], 0.5 * (1 - k));
    else p.dot(x, y, c, 1 - k);
    p.glow(x, y, 4, C[2], 0.3 * (1 - k) * Math.min(1, k * 6));
  }
}

export const FRONT = [
  ".....G.....",
  "....gGg....",
  "...gGGGg...",
  "..gGGGGGn..",
  ".dhhHHHhhd.",
  ".dhHHhHHhd.",
  ".dhssssshd.",
  ".dsesssesd.",
  ".dsbsksbsd.",
  "..ddsssdd..",
  "...sgGgs...",
  "....gGg....",
  "...ngggn...",
  "....k.k....",
  "....k.k....",
];
export const BACK = [
  ".....G.....",
  "....gGg....",
  "...gGGGg...",
  "..gGGGGGn..",
  ".dhhHHHhhd.",
  ".dhHHHHHhd.",
  ".dhhHHHhhd.",
  ".dhhhhhhhd.",
  ".ddhhhhhdd.",
  "..ddhhhdd..",
  "...sgggs...",
  "....ggg....",
  "...ngggn...",
  "....k.k....",
  "....k.k....",
];
const up = (rows) => swap(rows, { 7: [[0, "s"], [10, "s"]], 8: [[0, "s"], [10, "s"]], 9: [[1, "s"], [9, "s"]], 10: [[3, "g"], [7, "g"]] });
const stepA = (rows) => swap(rows, { 14: [[6, "."]] });
const stepB = (rows) => swap(rows, { 14: [[4, "."]] });
export const FB = {
  front: { BODY: FRONT, ARMS_UP: up(FRONT), STEP_A: stepA(FRONT), STEP_B: stepB(FRONT), BLINK: swap(FRONT, { 7: [[3, "k"], [7, "k"]] }) },
  back: { BODY: BACK, ARMS_UP: up(BACK), STEP_A: stepA(BACK), STEP_B: stepB(BACK), BLINK: BACK },
};

export const WINGS_FB = [
  { rx: 2, ry: -1, ang: -0.75, len: 15, wid: 4.4 },
  { rx: -2, ry: -1, ang: -2.39, len: 15, wid: 4.4, mir: true },
  { rx: 2, ry: 1, ang: 0.45, len: 10, wid: 3.2 },
  { rx: -2, ry: 1, ang: 2.69, len: 10, wid: 3.2, mir: true },
];

export function flapFB(beat) {
  const c = Math.cos(beat * TAU);
  return { swing: 0.22 * c, open: 0.6 + 0.4 * Math.abs(c), lenK: 0.78 + 0.22 * Math.abs(c) };
}

export function fairyFB(p, C, x, y, dir, o = {}) {
  const { key = "BODY", swing = 0, open = 1, lean = 0, lenK = 1, pal = PAL, wingSet = WINGS_FB, wingAlpha = 1, wingC = C, sx = 1, sy = 1, under, over, grid = GRID, glow = true } = o;
  const rows = FB[dir][key] ?? FB[dir].BODY;
  const drawWings = () => {
    WG.clear();
    for (const W of wingSet) wing(WG, wingC, { ...W, len: W.len * lenK }, swing, open, lean);
    WG.draw(p, wingAlpha, x, y);
  };
  if (dir === "front") drawWings();
  grid.clear();
  if (under) under(grid);
  grid.sprite(rows, pal, 0, 0, { ax: 5, ay: 9, sx, sy });
  if (over) over(grid);
  grid.outline(OUTLINE);
  grid.draw(p, 1, x, y);
  if (dir === "back") drawWings();
  if (glow) p.glow(x, y - 3, 20, C[2], 0.12);
}
