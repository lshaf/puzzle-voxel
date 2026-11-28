import { hex, sparkle } from "../../core/index.js";

export const INK = hex("#2b1d3a");

export const mirror = (half) => half.map((r) => r + [...r].reverse().join(""));

export const edit = (rows, edits) => rows.map((row, r) => {
  const e = edits[r];
  if (!e) return row;
  const a = [...row];
  for (const [c, ch] of e) a[c] = ch;
  return a.join("");
});

export function zees(p, t, x, y, period, color, glow) {
  for (let i = 0; i < 2; i++) {
    const age = ((t + i * period / 2) % period) / period;
    const zx = x + age * 9 + Math.sin(age * 6 + i) * 1.5, zy = y + 4 - age * 22, s = age < 0.45 ? 1 : 2;
    if (age < 0.06 || age > 0.88) continue;
    p.text("z", Math.round(zx), Math.round(zy), color, { font: s === 1 ? "mini" : "big", outline: INK });
    p.glow(zx + 2, zy + 3, 6, glow, 0.25 * (1 - age));
  }
}

export function puff(p, x, y, age, life, c) {
  if (age < 0 || age > life) return;
  const k = age / life;
  p.disc(x - k * 3, y - k * 2, 1 + k * 2, c, 0.5 * (1 - k));
  p.disc(x + k * 3, y - k * 1.5, 1 + k * 1.5, c, 0.4 * (1 - k));
}

export { sparkle };

export function shadow(p, cx, rx) {
  for (let x = -rx; x <= rx; x++) {
    const k = 1 - (x / rx) * (x / rx);
    p.blend(cx + x, 0, INK, 0.35 * k);
    if (k > 0.5) p.blend(cx + x, -1, INK, 0.2 * k);
  }
}
