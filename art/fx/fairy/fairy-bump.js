import { fit, wrap, TAU, clamp, ease, hex, sparkle } from "../../core/index.js";
import { GRID, BODY, BLINK, body, wings, fairyFB, flapFB } from "./_fairy.js";

export const meta = {
  name: "Fairy bump",
  desc: "Lumi flies into a glass pane she can't see: she squashes flat on it with a ping, bounces back, wobbles with stars circling her head, then hovers again.",
  tags: ["fairy", "character", "hero", "bump", "glass", "blocked", "dizzy", "loop"],
  size: [80, 60],
  origin: [44, 32],
  duration: 1.8,
  loop: true,
  fps: 30,
  bg: "dark",
  options: { palette: ["#0f3b4a", "#1f7f8a", "#4fd6c8", "#a8fff0", "#ffffff"], seed: 1 },
};

const D = meta.duration, HIT = 0.22, GLASS = 9, HOME = -4;
const GLASS_C = hex("#bfe6ff");

function xAt(t) {
  if (t < HIT) return HOME + (GLASS - 4 - HOME) * ease.inQuad(t / HIT);
  if (t < HIT + 0.06) return GLASS - 4;
  if (t < 0.7) return GLASS - 4 - 14 * ease.outQuart((t - HIT - 0.06) / (0.7 - HIT - 0.06));
  return GLASS - 18 + (HOME - GLASS + 18) * ease.inOutQuad(clamp((t - 0.7) / (D - 0.9)));
}

function pane(p, front) {
  const a = front ? 0.16 : 0.3;
  for (let y = -20; y <= 12; y++) for (let x = -16; x <= 16; x++) p.blend(x, y, GLASS_C, a);
  for (let i = -20; i <= 12; i++) {
    const gx = -10 + Math.round((i + 20) * 0.35);
    if (gx < 16) p.blend(gx, i, hex("#ffffff"), front ? 0.35 : 0.2);
  }
}

function drawFB(p, t, o, C) {
  const front = o.dir === "front";
  const dizzy = t > HIT + 0.06 && t < 1.45, wob = dizzy ? Math.round(1.5 * Math.sin(t * 18)) : 0;
  const y = Math.round(Math.sin((t / D) * TAU) * 1.2) + wob, x = dizzy ? Math.round(Math.sin(t * 7)) : 0;
  const squash = t >= HIT && t < HIT + 0.1;
  if (!front) pane(p, false);
  fairyFB(p, C, x, y, o.dir, {
    ...flapFB((t / D) * 12),
    key: dizzy && Math.floor(t * 8) % 2 ? "BLINK" : "BODY",
    ...(squash ? { sx: 1.2, sy: 0.85, open: 0.3, swing: 0 } : {}),
  });
  if (front) pane(p, true);
  const ping = clamp(1 - Math.abs(t - HIT - 0.02) / 0.1);
  if (ping > 0) sparkle(p, x, y - 3, 6 * ping, hex("#ffffff"), GLASS_C, 0.6 * ping);
  if (dizzy) {
    for (let i = 0; i < 3; i++) {
      const a = t * 9 + (i * TAU) / 3, sx = x + Math.cos(a) * 6, sy = y - 13 + Math.sin(a) * 2;
      sparkle(p, sx, sy, 1.5, i === 1 ? hex("#fff3a0") : C[4], C[3], 0.3);
    }
  }
}

export function draw(p, time, o) {
  if (o.dir && o.dir !== "side") return drawFB(p, wrap(time, D), o, fit(o.palette, 5));
  const t = wrap(time, D), C = fit(o.palette, 5), x = Math.round(xAt(t));
  const dizzy = t > HIT + 0.06 && t < 1.45, wob = dizzy ? Math.round(1.5 * Math.sin(t * 18)) : 0;
  const y = Math.round(Math.sin((t / D) * TAU) * 1.2) + wob;
  for (let yy = -22; yy <= 14; yy++) for (let xx = 0; xx < 3; xx++) p.blend(GLASS + xx, yy, GLASS_C, xx === 0 ? 0.45 : 0.18);
  for (let yy = -22; yy <= 14; yy += 1) if ((yy + 22) % 11 < 3) p.blend(GLASS + 1, yy - 1, hex("#ffffff"), 0.45);
  const ping = clamp(1 - Math.abs(t - HIT - 0.02) / 0.1);
  if (ping > 0) {
    p.line(GLASS, -10, GLASS, 4, hex("#ffffff"), ping);
    sparkle(p, GLASS, -3, 4 * ping, hex("#ffffff"), GLASS_C, 0.6 * ping);
  }
  const squash = t >= HIT && t < HIT + 0.08, beat = (t / D) * 12;
  const swing = (squash ? 0 : 0.4) * Math.cos(beat * TAU), open = squash ? 0.3 : 0.55 + 0.45 * Math.abs(Math.cos(beat * TAU));
  wings(p, C, x, y, swing, open, squash ? -0.5 : 0);
  body(GRID, dizzy && Math.floor(t * 8) % 2 ? BLINK : BODY, 5, squash ? { sx: 0.8, sy: 1.1 } : {});
  GRID.draw(p, 1, x, y);
  if (dizzy) {
    for (let i = 0; i < 3; i++) {
      const a = t * 9 + (i * TAU) / 3, sx = x + Math.cos(a) * 6, sy = y - 13 + Math.sin(a) * 2;
      sparkle(p, sx, sy, 1.5, i === 1 ? hex("#fff3a0") : C[4], C[3], 0.3);
    }
  }
}
