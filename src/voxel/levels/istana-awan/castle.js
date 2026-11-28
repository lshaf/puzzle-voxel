import * as THREE from "three";
import { rng, pick, patch } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, WALL, H } from "./layout.js";

const stone = (x, y, z, r) => {
  const n = patch(x * 1.7, z * 1.7 + y * 2.3, 1.3);
  if (y < 5) return pick(C.stoneShade, r());
  return n > 0.55 ? C.stone[3] : n < -0.55 ? C.stone[2] : pick(C.stone, r() * 0.6);
};

function shell(m, x0, y0, z0, w, h, d, col) {
  for (let x = x0; x < x0 + w; x++)
    for (let y = y0; y < y0 + h; y++)
      for (let z = z0; z < z0 + d; z++) {
        m.set(x, y, z, col(x, y, z));
      }
}

function round(m, cx, cz, rad, y0, y1, col) {
  for (let x = -rad; x <= rad; x++)
    for (let z = -rad; z <= rad; z++) {
      const d = Math.hypot(x, z);
      if (d > rad + 0.35) continue;
      for (let y = y0; y < y1; y++) m.set(cx + x, y, cz + z, col(cx + x, y, cz + z));
    }
}

function cone(m, cx, cz, rad, y0, h, r) {
  for (let j = 0; j < h; j++) {
    const rr = rad * (1 - j / h) + 0.4;
    for (let x = -Math.ceil(rr); x <= Math.ceil(rr); x++)
      for (let z = -Math.ceil(rr); z <= Math.ceil(rr); z++) {
        const d = Math.hypot(x, z);
        if (d > rr) continue;
        const stripe = Math.floor((Math.atan2(z, x) + Math.PI) / (Math.PI / 4)) & 1;
        m.set(cx + x, y0 + j, cz + z, j === 0 ? C.gold[1] : stripe ? C.roof[0] : pick([C.roof[1], C.roof[2]], r()));
      }
  }
  m.set(cx, y0 + h, cz, C.gold[2]);
  m.set(cx, y0 + h + 1, cz, C.gold[0]);
}

function crenel(m, x0, z0, w, d, y, r) {
  for (let x = x0; x < x0 + w; x++)
    for (let z = z0; z < z0 + d; z++) {
      const edge = x === x0 || x === x0 + w - 1 || z === z0 || z === z0 + d - 1;
      if (!edge) continue;
      m.set(x, y, z, C.gold[1]);
      if (((x + z) & 3) < 2) {
        m.set(x, y + 1, z, stone(x, y + 1, z, r));
        m.set(x, y + 2, z, C.stone[3]);
      }
    }
}

function arch(m, glow, cx, y0, z, w, h, col, glowCol) {
  for (let x = -w; x <= w; x++)
    for (let y = 0; y < h + w; y++) {
      const inside = y < h || Math.hypot(x, y - h) < w + 0.3;
      if (!inside) continue;
      m.set(cx + x, y0 + y, z, null);
      if (glow) glow.set(cx + x, y0 + y, z - 0.0, glowCol(x, y));
      else m.set(cx + x, y0 + y, z - 1, col(x, y));
    }
}

export function buildCastle() {
  const r = rng(707);
  const m = new Vox(1), glow = new Vox(1), flags = new Vox(1);
  const st = (x, y, z) => stone(x, y, z, r);

  const [kx, kz] = P.KEEP;
  shell(m, kx - 18, 2, kz - 13, 36, H.keep - 2, 26, st);
  for (let x = kx - 18; x < kx + 18; x++) for (const z of [kz + 12]) {
    m.set(x, H.keep - 3, z, C.gold[0]);
    m.set(x, 6, z, C.gold[1]);
  }
  crenel(m, kx - 18, kz - 13, 36, 26, H.keep, r);
  for (const wx of [kx - 11, kx - 4, kx + 4, kx + 11]) {
    for (let x = -2; x <= 2; x++) for (let y = 0; y < 8; y++) {
      if (y >= 6 && Math.abs(x) + (y - 6) * 1.2 > 2.6) continue;
      m.set(wx + x, 14 + y, kz + 12, null);
      glow.set(wx + x, 14 + y, kz + 12, y < 2 ? C.windowDeep : C.window);
    }
    for (let x = -3; x <= 3; x++) m.set(wx + x, 13, kz + 13, C.gold[2]);
  }
  for (let x = -5; x <= 5; x++)
    for (let y = 0; y < 14; y++) {
      if (y >= 9 && Math.hypot(x, y - 9) > 5.3) continue;
      m.set(kx + x, 2 + y, kz + 12, null);
      m.set(kx + x, 2 + y, kz + 11, Math.abs(x) === 5 || y === 13 ? C.doorDark : (x & 1 ? C.door[0] : C.door[1]));
      if (Math.hypot(x, y - 9) > 4.6 && y >= 8) m.set(kx + x, 2 + y, kz + 13, C.gold[0]);
    }
  m.set(kx + 2, 8, kz + 12, C.gold[2]);
  for (const [dx, dz] of [[-18, -13], [17, -13], [-18, 12], [17, 12]]) {
    round(m, kx + dx, kz + dz, 4, 2, 40, st);
    for (let a = 0; a < 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      m.set(kx + dx + Math.round(Math.cos(ang) * 4.6), 38, kz + dz + Math.round(Math.sin(ang) * 4.6), C.gold[1]);
    }
    glow.set(kx + dx, 30, kz + dz + 4, C.window);
    glow.set(kx + dx, 31, kz + dz + 4, C.window);
    m.set(kx + dx, 30, kz + dz + 4, null);
    m.set(kx + dx, 31, kz + dz + 4, null);
    cone(m, kx + dx, kz + dz, 5.6, 40, 12, r);
    flags.box(kx + dx, 54, kz + dz, 1, 7, 1, C.goldDark);
    const fc = pick([C.pink, C.lilac[0], C.mint, C.peach], r());
    for (let x = 1; x <= 6; x++) for (let y = 0; y < 4 - Math.floor(x / 2); y++) flags.set(kx + dx + x, 60 - y, kz + dz, x === 6 ? C.white : fc);
  }
  round(m, kx, kz, 6, H.keep, 50, st);
  for (let a = 0; a < 6; a++) {
    const ang = (a / 6) * Math.PI * 2 + 0.3;
    const x = kx + Math.round(Math.cos(ang) * 6), z = kz + Math.round(Math.sin(ang) * 6);
    if (z < kz) continue;
    m.set(x, 42, z, null); m.set(x, 43, z, null);
    glow.set(x, 42, z, C.window); glow.set(x, 43, z, C.window);
  }
  cone(m, kx, kz, 8, 50, 16, r);
  flags.box(kx, 67, kz, 1, 9, 1, C.goldDark);
  for (let x = 1; x <= 9; x++) for (let y = 0; y < 5 - Math.floor(x / 2.5); y++) flags.set(kx + x, 75 - y, kz, (y + x) & 1 ? C.pink : C.white);

  const [tx, tz] = P.TOWER, top = H.tower;
  shell(m, tx - 6, 2, tz - 6, 12, top - 2, 12, st);
  for (let x = tx - 7; x <= tx + 6; x++) for (let z = tz - 7; z <= tz + 6; z++) {
    const edge = x === tx - 7 || x === tx + 6 || z === tz - 7 || z === tz + 6;
    if (edge) { m.set(x, top, z, C.gold[0]); m.set(x, top - 1, z, C.gold[1]); }
    else m.set(x, top, z, pick(C.wood, r()));
  }
  for (const [dx, dz] of [[-6, -6], [5, -6], [-6, 5], [5, 5]]) m.box(tx + dx, top + 1, tz + dz, 1, H.belfry, 1, (i, j) => (j === 0 || j === H.belfry - 1 ? C.gold[0] : C.stone[3]));
  for (let x = tx - 6; x <= tx + 5; x++) for (const z of [tz - 6, tz + 5]) { m.set(x, top + H.belfry, z, C.gold[1]); }
  for (let z = tz - 6; z <= tz + 5; z++) for (const x of [tx - 6, tx + 5]) { m.set(x, top + H.belfry, z, C.gold[1]); }
  for (let x = tx - 5; x <= tx + 4; x++) for (const z of [tz - 6, tz + 5]) if (Math.abs(x - tx + 0.5) > 3) m.set(x, top + H.belfry - 1, z, C.gold[2]);
  for (let j = 0; j < 14; j++) {
    const rr = 8 - j * 0.58;
    for (let x = -Math.ceil(rr); x <= Math.ceil(rr); x++)
      for (let z = -Math.ceil(rr); z <= Math.ceil(rr); z++) {
        if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) > rr) continue;
        m.set(tx + x, top + H.belfry + 1 + j, tz + z, j === 0 ? C.gold[0] : (Math.abs(x) + Math.abs(z) + j) % 4 === 0 ? C.roofDeep : pick(C.lilac, r()));
      }
  }
  const sy = top + H.belfry + 16;
  m.box(tx, sy - 1, tz, 1, 2, 1, C.goldDark);
  for (const [x, y] of [[0, 2], [0, 3], [0, 4], [-1, 3], [1, 3], [-2, 3], [2, 3], [0, 5], [0, 1], [-1, 2], [1, 2], [-1, 4], [1, 4]]) glow.set(tx + x, sy + y, tz, C.star[1]);
  for (let i = 0; i < 3; i++) {
    const y = 14 + i * 12;
    for (let x = -1; x <= 1; x++) for (let yy = 0; yy < 4; yy++) {
      m.set(tx + x, y + yy, tz + 5, null);
      glow.set(tx + x, y + yy, tz + 5, yy === 3 && x !== 0 ? null : C.window);
    }
    for (let x = -2; x <= 2; x++) m.set(tx + x, y - 1, tz + 6, C.gold[1]);
  }

  const [ox, oz] = P.TOCK_TURRET;
  round(m, ox, oz, 5, 2, 34, st);
  for (let a = 0; a < 20; a++) {
    const ang = (a / 20) * Math.PI * 2;
    const x = ox + Math.round(Math.cos(ang) * 5), z = oz + Math.round(Math.sin(ang) * 5);
    m.set(x, 34, z, C.gold[0]);
    if (a % 2 === 0) m.set(x, 35, z, C.stone[3]);
  }
  for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x, z) < 4.3) m.set(ox + x, 33, oz + z, C.roof[1]);
  for (const y of [12, 22]) {
    m.set(ox, y, oz + 5, null); m.set(ox, y + 1, oz + 5, null);
    glow.set(ox, y, oz + 5, C.window); glow.set(ox, y + 1, oz + 5, C.window);
  }

  const wz = WALL.z;
  for (let x = WALL.x0; x <= WALL.x1; x++) {
    if (x >= WALL.gate0 - 2 && x <= WALL.gate1 + 2) continue;
    const post = (x - WALL.x0) % 7 === 0;
    for (let y = 2; y < (post ? 10 : 8); y++) for (let z = wz; z < wz + 2; z++) {
      const gap = !post && y > 3 && y < 7 && (x & 1);
      if (gap) continue;
      m.set(x, y, z, y === 2 ? C.stoneShade[0] : y >= 7 ? (post ? (y === 9 ? C.gold[2] : C.stone[3]) : C.gold[1]) : st(x, y, z));
    }
  }
  for (const gx of [WALL.gate0 - 2, WALL.gate1 + 1]) {
    m.box(gx, 2, wz - 1, 2, 16, 4, (i, j) => (j > 13 ? C.gold[0] : st(gx + i, 2 + j, wz)));
    cone(m, gx + 1, wz + 1, 2.6, 18, 5, r);
  }
  for (let x = WALL.gate0 - 1; x <= WALL.gate1 + 1; x++) {
    const k = (x - (WALL.gate0 + WALL.gate1) / 2) / ((WALL.gate1 - WALL.gate0) / 2 + 1);
    const y = 15 + Math.round((1 - k * k) * 3);
    m.set(x, y, wz, C.gold[0]);
    m.set(x, y, wz + 1, C.gold[1]);
    m.set(x, y + 1, wz, C.stone[3]);
  }

  return { m, glow, flags };
}

export function buildGateLeaf(dir) {
  const m = new Vox(1);
  const w = (WALL.gate1 - WALL.gate0) / 2;
  for (let x = 0; x < w; x++)
    for (let y = 0; y < 12; y++) {
      const bar = x % 2 === 0 || y === 0 || y === 11 || y === 5;
      if (!bar) continue;
      m.set(dir * x - (dir < 0 ? 1 : 0), y, 0, y === 0 || y === 11 ? C.gold[1] : x === 0 ? C.goldDark : C.gold[0]);
    }
  m.set(dir * (w - 2), 6, 1, C.goldLit);
  m.set(dir * (w - 2) - (dir < 0 ? 1 : 0), 13, 0, C.gold[2]);
  return m;
}

export function buildPlate() {
  const m = new Vox(1);
  for (let x = -5; x <= 5; x++)
    for (let z = -5; z <= 5; z++) {
      const a = Math.atan2(z, x), d = Math.hypot(x, z), lim = 2.6 + 2.6 * Math.pow(Math.abs(Math.cos(a * 2.5)), 4);
      if (d > lim) continue;
      m.set(x, 0, z, d < 1.6 ? C.goldLit : d > lim - 1.1 ? C.goldDark : C.gold[(x + z) & 1]);
    }
  for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) if (Math.hypot(x, z) < 6.6) m.set(x, -1, z, C.stoneShade[(x + z) & 1]);
  return m;
}

export function buildBell() {
  const m = new Vox(0.8);
  for (let y = 0; y <= 8; y++) {
    const rr = 2.2 + Math.pow(y / 8, 1.6) * 2.7;
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const d = Math.hypot(x, z);
        if (d > rr || (d < rr - 1.4 && y > 0)) continue;
        m.set(x, -y, z, y === 8 || y === 0 ? C.bell[2] : y === 7 ? C.bellDark : C.bell[(x + z + y) & 1]);
      }
  }
  m.box(-1, 1, -1, 2, 2, 2, C.goldDark);
  return m;
}
