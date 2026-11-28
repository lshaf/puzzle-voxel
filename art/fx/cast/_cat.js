import { hex, clamp } from "../../core/index.js";
import { Grid } from "../critters/_lib.js";
import { INK } from "./_cast.js";

const H = (s) => hex(s);
export const CAT = {
  O: H("#f7b267"), o: H("#e8863a"), d: H("#b85a24"), c: H("#fbe3c0"), n: H("#f29aa0"), eye: H("#b8e04a"),
};

export function catGrid() {
  return new Grid(-28, -24, 56, 28);
}

export function cat(g, { breathe = 0, ear = 0, eye = 0, tail = 0 }) {
  const K = CAT;
  g.clear();
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const u = i / 14, a = Math.PI * 0.15 + u * Math.PI * 0.95;
    pts.push([2 + Math.cos(a) * 19, -2 + Math.sin(a) * 2.5 - (u > 0.85 ? (u - 0.85) * 30 * tail : 0)]);
  }
  g.ellipse(2, -8 - breathe * 0.5, 19, 8 + breathe * 0.6, (nx, ny) => {
    if (ny > 0.55) return K.o;
    const band = Math.sin((nx * 19 + 2) * 0.62 + ny * 1.5);
    if (ny < 0.2 && band > 0.55 && nx > -0.6) return K.d;
    return nx + ny < -0.5 ? K.O : K.o;
  });
  for (let y = -1; y <= 0; y++) for (let x = -17; x <= 21; x++) if (g.get(x, y)) g.set(x, y, K.o);
  g.tube(pts, (u) => 2.2 - u * 0.6, (u) => (u > 0.82 ? K.d : Math.sin(u * 22) > 0.5 ? K.d : K.o));
  const hx = -14, hy = -10;
  for (const [ex, tip] of [[-19, -20 - ear], [-11, -20]]) {
    g.poly([[ex - 3, hy - 3], [ex + 3, hy - 4], [ex + (ex < -15 ? -1 : 1), tip]], K.o);
    g.set(ex, hy - 5, K.n); g.set(ex, hy - 6, K.n);
  }
  g.ellipse(hx, hy, 7, 6, (nx, ny) => {
    if (ny > 0.2 && nx < 0.1) return K.c;
    if (ny < -0.4 && Math.abs(nx - 0.1) < 0.12) return K.d;
    return nx + ny < -0.6 ? K.O : K.o;
  });
  g.ellipse(-8, -2, 4, 2, (nx, ny) => (ny < 0 ? K.c : K.o));
  g.set(hx - 6, hy + 1, K.n);
  if (eye < 0.5) {
    g.set(hx - 3, hy - 1, INK); g.set(hx - 2, hy, INK); g.set(hx - 1, hy, INK); g.set(hx, hy - 1, INK);
  } else {
    g.set(hx - 3, hy - 1, K.eye); g.set(hx - 2, hy - 1, INK); g.set(hx - 1, hy - 1, K.eye); g.set(hx, hy - 1, INK);
    g.set(hx - 3, hy - 2, INK); g.set(hx - 2, hy - 2, INK); g.set(hx - 1, hy - 2, INK);
  }
  for (const [wx, wy] of [[-21, -9], [-21, -8]]) g.set(wx, wy, CAT.c);
  g.outline(INK);
}

export function catFB(g, dir, { breathe = 0, ear = 0, eye = 0, tail = 0 }) {
  const K = CAT, front = dir === "front";
  g.clear();
  const tp = [];
  for (let i = 0; i <= 12; i++) {
    const u = i / 12, a = -0.2 + u * Math.PI * 1.05;
    tp.push([Math.cos(a) * 15, -2 + Math.sin(a) * 2 - (u < 0.15 ? (0.15 - u) * 30 * tail : 0)]);
  }
  if (!front) g.tube(tp, (u) => 2.2 - u * 0.5, (u) => (u < 0.18 ? K.d : Math.sin(u * 20) > 0.4 ? K.d : K.o));
  g.ellipse(0, -7 - breathe * 0.5, 15, 7 + breathe * 0.6, (nx, ny) => {
    if (ny > 0.55) return K.o;
    const band = Math.sin(nx * 9 + ny * 2);
    if (!front && ny < 0.3 && band > 0.5) return K.d;
    if (front && ny < -0.5 && band > 0.6) return K.d;
    return nx + ny < -0.5 ? K.O : K.o;
  });
  for (let y = -1; y <= 0; y++) for (let x = -14; x <= 14; x++) if (g.get(x, y)) g.set(x, y, K.o);
  const hy = front ? -9 : -12;
  for (const s of [-1, 1]) {
    const ex = s * 5, tip = s < 0 ? -19 - ear : -19;
    g.poly([[ex - 3, hy - 3], [ex + 3, hy - 3], [ex + s, front ? tip : tip + 1]], front ? K.o : K.d);
    if (front) { g.set(ex, hy - 4, K.n); g.set(ex, hy - 5, K.n); }
  }
  if (front) {
    g.ellipse(0, hy, 7, 6, (nx, ny) => {
      if (ny > 0.25 && Math.abs(nx) < 0.55) return K.c;
      if (ny < -0.45 && Math.abs(nx) < 0.12) return K.d;
      return nx + ny < -0.6 ? K.O : K.o;
    });
    g.ellipse(-4, -2, 3, 1.8, (nx, ny) => (ny < 0 ? K.c : K.o));
    g.ellipse(4, -2, 3, 1.8, (nx, ny) => (ny < 0 ? K.c : K.o));
    g.tube(tp, (u) => 2.2 - u * 0.5, (u) => (u < 0.18 ? K.d : Math.sin(u * 20) > 0.4 ? K.d : K.o));
    g.set(0, hy + 2, K.n);
  } else {
    g.ellipse(0, hy + 1, 6.5, 4.5, (nx, ny) => (ny < -0.3 && Math.abs(nx) < 0.2 ? K.d : nx + ny < -0.5 ? K.O : K.o));
  }
  g.outline(INK);
  if (front) {
    for (const s of [-1, 1]) {
      const x = s * 3;
      if (eye > 0.5 && s < 0) {
        g.set(x - 1, hy - 1, K.eye); g.set(x, hy - 1, INK); g.set(x + 1, hy - 1, K.eye);
        g.set(x - 1, hy - 2, INK); g.set(x, hy - 2, INK); g.set(x + 1, hy - 2, INK);
      } else {
        g.set(x - 1, hy - 1, INK); g.set(x, hy, INK); g.set(x + 1, hy - 1, INK);
      }
    }
    g.set(-8, hy + 1, K.c); g.set(-9, hy + 2, K.c); g.set(8, hy + 1, K.c); g.set(9, hy + 2, K.c);
  }
}
