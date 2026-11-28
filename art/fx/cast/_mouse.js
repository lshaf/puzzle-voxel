import { hex } from "../../core/index.js";
import { Grid } from "../critters/_lib.js";
import { INK } from "./_cast.js";

const H = (s) => hex(s);
export const MOUSE = {
  m: H("#9a8c84"), M: H("#c4b8ae"), dk: H("#6e625c"), belly: H("#efe4d8"), pink: H("#f2a0a8"),
  scarf: H("#4a7ad8"), scarfD: H("#2f55a8"), white: H("#ffffff"),
};

export const mouseGrid = () => new Grid(-22, -18, 44, 22);

export function mouse(g, { lean = 0, step = 0, sniff = 0, blink = false, tail = 0, ear = 0, scarf = 0 }) {
  const K = MOUSE;
  g.clear();
  const tp = [];
  for (let i = 0; i <= 10; i++) {
    const u = i / 10;
    tp.push([-6 - u * 11, -3 - Math.sin(u * 2.6) * 4 + Math.sin(u * 5 + tail) * 1.4 * u]);
  }
  g.tube(tp, 0.5, K.pink);
  const fy = 0;
  const feet = step === 0 ? [[-4, fy], [3, fy]] : step === 1 ? [[-5, fy], [4, fy]] : step === 2 ? [[-3, fy], [2, fy]] : [[-6, fy], [5, fy]];
  for (const [x, y] of feet) { g.set(x, y - 1, K.pink); g.set(x + 1, y - 1, K.pink); }
  g.ellipse(-1, -5 + lean * 0.3, 6.5, 5.2, (nx, ny) => (ny > 0.45 ? K.belly : nx + ny < -0.5 ? K.M : K.m));
  const hx = 5 + lean, hy = -7 + lean * 0.6;
  g.ellipse(hx - 3.5, hy - 4.5 - ear, 3.4, 3.4, (nx, ny) => (nx * nx + (ny - 0.15) * (ny - 0.15) < 0.22 ? K.pink : nx + ny < -0.4 ? K.M : K.m));
  g.ellipse(hx, hy, 4.8, 4.4, (nx, ny) => (ny > 0.55 ? K.belly : nx + ny < -0.4 ? K.M : K.m));
  g.ellipse(hx + 4, hy + 1.2 - sniff, 1.9, 1.5, (nx, ny) => (ny > 0.3 ? K.belly : K.M));
  g.set(Math.round(hx + 6), Math.round(hy + 0.5 - sniff), K.pink);
  const sx = Math.round(hx - 4), sy = Math.round(hy);
  for (let y = sy + 1; y <= sy + 4; y++) { g.set(sx, y, K.scarf); g.set(sx + 1, y, y === sy + 4 ? K.scarfD : K.scarf); }
  g.set(sx + 2, sy + 4, K.scarf); g.set(sx + 2, sy + 3, K.scarf);
  g.set(sx - 1, sy + 2 + Math.round(scarf * 0.5), K.scarfD); g.set(sx - 2, sy + 2 + Math.round(scarf), K.scarf); g.set(sx - 3, sy + 3 + Math.round(scarf), K.scarfD);
  g.outline(INK);
  const ex = Math.round(hx + 1), ey = Math.round(hy - 1);
  if (blink) { g.set(ex, ey, K.dk); g.set(ex + 1, ey, K.dk); }
  else { g.set(ex, ey, INK); g.set(ex + 1, ey, INK); g.set(ex, ey - 1, K.white); g.set(ex + 1, ey - 1, INK); g.set(ex, ey + 1, INK); g.set(ex + 1, ey + 1, INK); }
}

export function whiskers(p, g, hx, hy, sniff, c) {
  const nx = hx + 5, ny = hy + 1.5 - sniff;
  p.line(nx, ny, nx + 4, ny - 1 - sniff, c, 0.6);
  p.line(nx, ny + 1, nx + 4, ny + 2, c, 0.6);
}

export function mouseFB(g, dir, { step = 0, sniff = 0, blink = false, tail = 0, ear = 0, scarf = 0, paws = false }) {
  const K = MOUSE, front = dir === "front";
  g.clear();
  const tp = [];
  for (let i = 0; i <= 9; i++) {
    const u = i / 9;
    tp.push(front ? [3 + u * 7, -2 - u * 5 + Math.sin(u * 4 + tail) * 1.2 * u] : [u * 3 + Math.sin(u * 5 + tail) * 1.5 * u, -1 + u * 3]);
  }
  if (front) g.tube(tp, 0.5, K.pink);
  const lift = step === 1 ? 1 : step === 3 ? -1 : 0;
  g.set(-2, -1 - Math.max(0, lift), K.pink); g.set(-3, -1 - Math.max(0, lift), K.pink);
  g.set(2, -1 - Math.max(0, -lift), K.pink); g.set(3, -1 - Math.max(0, -lift), K.pink);
  g.ellipse(0, -5, 5.5, 5, (nx, ny) => (front && ny > -0.1 && Math.abs(nx) < 0.6 ? K.belly : nx + ny < -0.5 ? K.M : K.m));
  for (const s of [-1, 1]) {
    const ex = s * 4.6, ey = -14 - (s < 0 ? ear : 0);
    g.ellipse(ex, ey, 3.2, 3.2, (nx, ny) => (nx * nx + ny * ny < 0.35 ? (front ? K.pink : K.dk) : nx + ny < -0.4 ? K.M : K.m));
  }
  g.ellipse(0, -10, 5, 4.3, (nx, ny) => (front && ny > 0.45 && Math.abs(nx) < 0.5 ? K.belly : nx + ny < -0.4 ? K.M : K.m));
  if (!front) for (let y = -9; y <= -2; y++) if (y !== -6) g.set(0, y, K.dk);
  for (let x = -4; x <= 4; x++) g.set(x, -6, Math.abs(x) === 4 ? K.scarfD : K.scarf);
  const kx = front ? 2 : 0;
  g.set(kx, -5, K.scarfD); g.set(kx + (front ? 1 : 0), -4 + Math.round(scarf * 0.5), K.scarf); g.set(kx + (front ? 1 : -1), -3 + Math.round(scarf * 0.5), K.scarfD);
  if (!front) g.tube(tp, 0.5, K.pink);
  if (paws) for (const s of [-1, 1]) { g.set(s * 3, -9, K.pink); g.set(s * 4, -9, K.pink); }
  g.outline(INK);
  if (front) {
    for (const s of [-1, 1]) {
      const x = s * 2;
      if (blink) { g.set(x, -11, K.dk); }
      else { g.set(x, -11, INK); g.set(x, -12, s < 0 ? K.white : INK); }
    }
    g.set(0, -9 - sniff, K.pink);
  }
}

export function whiskersFB(p, sniff, c, y = -9) {
  for (const s of [-1, 1]) {
    p.line(s * 2, y - sniff, s * 7, y - 1 - sniff, c, 0.6);
    p.line(s * 2, y + 1 - sniff, s * 7, y + 2 - sniff, c, 0.6);
  }
}
