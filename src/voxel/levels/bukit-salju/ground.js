import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";

export const V = 2, W = 120, D = 80;
export const CREV = { x0: 156, x1: 170, mid: 163 };
export const POND = { x: 112, z: 70, rx: 28, rz: 16 };
export const BRIDGE = { z0: 99, z1: 110, z: 104 };
const CX0 = CREV.x0 / V, CX1 = CREV.x1 / V;

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (ex + ez < 6 || Math.hypot(Math.max(0, 6 - ex), Math.max(0, 6 - ez)) > 6.5) return false;
  if (Math.min(ex, ez) === 0 && patch(cx * 7.3, cz * 5.1) > 0.3) return false;
  return true;
}

export const inCrev = (cx) => cx >= CX0 && cx < CX1;

export function rise(cx, cz) {
  const x = cx * V, z = cz * V;
  const back = Math.max(0, (24 - z) / 24), side = Math.max(0, (16 - Math.min(x, 238 - x)) / 16) * Math.max(0, (70 - z) / 70);
  return Math.max(0, Math.round(back * back * (5.5 + 3 * patch(x * 0.8, z + 11)) + side * side * 3));
}

export function pondIn(x, z) {
  const dx = (x - POND.x) / POND.rx, dz = (z - POND.z) / POND.rz;
  return dx * dx + dz * dz + patch(x * 2.1, z * 2.3) * 0.12 < 1;
}

export function groundY(x, z) {
  const cx = Math.floor(x / V), cz = Math.floor(z / V);
  if (!inside(cx, cz)) return 0;
  if (inCrev(cx)) return -11 * V;
  return rise(cx, cz) * V;
}

function prints() {
  const s = new Set(), add = (x, z) => s.add(`${Math.floor(x / V)},${Math.floor(z / V)}`);
  for (let i = 0; i < 12; i++) {
    const k = i / 11, side = i % 2 ? 1.8 : -1.8;
    add(60 + Math.sin(k * 3.2) * 7 + side, 58 + k * 34);
  }
  for (let i = 0; i < 6; i++) {
    const bx = 218 - i * 8, bz = 126 - i * 4 + Math.sin(i) * 2;
    add(bx, bz);
    add(bx, bz + 2.5);
    add(bx - 3.5, bz + 1);
  }
  for (let i = 0; i < 9; i++) {
    const k = i / 8;
    add(136 - k * 18 + (i % 2 ? 1.2 : -1.2), 148 - k * 20);
  }
  return s;
}

export function icicle(ice, x, y, z, len, thick = 0.35) {
  for (let i = 0; i < len; i++) {
    const c = i === len - 1 ? C.frost : shadeOf(C.ice, 1 - (i / len) * 2);
    ice.set(x, y - i, z, c);
    if (i < len * thick) {
      ice.set(x + 1, y - i, z, c);
      if (i < len * thick * 0.6) {
        ice.set(x, y - i, z + 1, c);
        ice.set(x + 1, y - i, z + 1, c);
      }
    }
  }
}

function crackSet(r) {
  const s = new Set();
  for (let c = 0; c < 6; c++) {
    let x = POND.x + (r() - 0.5) * POND.rx * 1.2, z = POND.z + (r() - 0.5) * POND.rz * 1.1, a = r() * Math.PI * 2;
    const len = 9 + Math.floor(r() * 14);
    for (let i = 0; i < len; i++) {
      s.add(`${Math.round(x)},${Math.round(z)}`);
      if (r() < 0.18) {
        const b = a + (r() < 0.5 ? 1 : -1) * (0.8 + r() * 0.6);
        for (let j = 1; j < 4; j++) s.add(`${Math.round(x + Math.cos(b) * j)},${Math.round(z + Math.sin(b) * j)}`);
      }
      a += (r() - 0.5) * 0.9;
      x += Math.cos(a);
      z += Math.sin(a);
    }
  }
  return s;
}

function scratchSet() {
  const s = new Set();
  for (const [cx, cz, rx, rz, ph] of [[104, 72, 11, 5, 0], [122, 66, 8, 4, 1.4], [114, 76, 14, 6, 2.6]])
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + ph;
      s.add(`${Math.round(cx + Math.cos(a) * rx)},${Math.round(cz + Math.sin(a) * rz + Math.sin(a * 3) * 0.6)}`);
    }
  return s;
}

export function buildGround(r) {
  const t = new VoxelModel(V), ice = new VoxelModel(1), pond = new VoxelModel(1), dents = prints(), bottoms = [];
  const tops = new Float32Array(W * D).fill(-999), lows = new Float32Array(W * D).fill(-999);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      if (!inside(cx, cz)) continue;
      const x = cx * V, z = cz * V, n = patch(x, z), edge = Math.min(cx, W - 1 - cx, cz, D - 1 - cz);
      const crev = inCrev(cx), wall = cx === CX0 - 1 || cx === CX1, wet = !crev && pondIn(x + 1, z + 1);
      const top = -1 + rise(cx, cz), dent = !crev && !wet && top === -1 && dents.has(`${cx},${cz}`);
      const y0 = crev ? -12 : wet ? -2 : dent ? top - 1 : top;
      const snowDepth = n > 0.3 ? 2 : 1;
      let low = y0;
      for (let y = y0; y >= -26; y--) {
        if (y < -8) {
          const shrink = (-8 - y) * 1.55 + (patch(x * 1.7, z * 1.7) + 1) * 2.4;
          if (edge <= shrink) break;
        }
        const d = top - y;
        let c;
        if (crev && y === -12) c = patch(z * 2, x * 3) > 0.2 ? pick(C.snowShade, patch(z, x)) : shadeOf(C.ice, patch(z * 3, x));
        else if (wall && y <= -2 && y >= -12) c = (z + y * 3) % 11 === 0 ? C.crackHi : y < -8 ? shadeOf(C.iceDeep, patch(z * 1.3, y * 9 + x) * 0.6 + 0.4) : shadeOf(C.ice, patch(z * 1.3, y * 9 + x) * 0.6 + (y + 5) * 0.2);
        else if (dent && y === y0) c = C.dent;
        else if (wet && y === -2) c = C.iceDeep[1];
        else if (!wet && y === top) c = patch(x * 0.5, z * 0.5 + 30) < -0.55 ? C.snowShade[1] : r() < 0.05 ? C.snow[3] : shadeOf(C.snow, n * 0.8 + (r() - 0.5) * 0.5);
        else if (!wet && (d <= snowDepth || y >= 0)) c = y >= 0 && d > 2 ? shadeOf(C.snowShade, patch(x + y * 5, z)) : shadeOf(C.snow, patch(z + y * 7, x));
        else if (y > -5) c = shadeOf(C.soil, patch(x + y * 7, z * 1.3));
        else if (y > -15) c = r() < 0.025 ? C.ice[3] : shadeOf(C.stone, patch(x * 1.2 + y * 5, z));
        else c = r() < 0.5 ? C.deep : C.stone[0];
        t.set(cx, y, cz, c);
        low = y;
      }
      if (edge > 7 && low < -12) bottoms.push([cx, low, cz]);
      tops[cx * D + cz] = (y0 + 1) * V;
      lows[cx * D + cz] = low * V;
    }

  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      if (!inside(cx, cz) || inCrev(cx) || rise(cx, cz) > 0 || pondIn(cx * V + 1, cz * V + 1)) continue;
      for (const [dx, dz] of DIRS) {
        const nx = cx + dx, nz = cz + dz;
        const crack = inside(nx, nz) && inCrev(nx);
        if (inside(nx, nz) && !crack) continue;
        if (crack && nz * V > BRIDGE.z0 - 6 && nz * V < BRIDGE.z1 + 6) continue;
        if (r() > 0.72) continue;
        const droop = r() < 0.3;
        t.set(nx, -1, nz, shadeOf(C.snow, patch(nx * 3, nz * 3)));
        if (droop) t.set(nx, -2, nz, C.snow[1]);
        if (r() < (dz === 1 ? 0.75 : 0.5)) {
          const yb = (droop ? -2 : -1) * V - 1;
          icicle(ice, nx * V + Math.floor(r() * 2), yb, nz * V + Math.floor(r() * 2), 2 + Math.floor(r() * (crack ? 5 : 8)));
        }
      }
    }

  for (const [cx, low, cz] of bottoms) if (r() < 0.03) icicle(ice, cx * V, low * V - 1, cz * V, 6 + Math.floor(r() * 14), 0.4);

  const cracks = crackSet(r), scratches = scratchSet();
  for (let x = POND.x - POND.rx - 4; x < POND.x + POND.rx + 4; x++)
    for (let z = POND.z - POND.rz - 4; z < POND.z + POND.rz + 4; z++) {
      const pcx = Math.floor(x / V), pcz = Math.floor(z / V);
      if (!pondIn(pcx * V + 1, pcz * V + 1)) continue;
      const k = `${x},${z}`, dx = (x - POND.x) / POND.rx, dz = (z - POND.z) / POND.rz, rim = dx * dx + dz * dz;
      let c = shadeOf(C.ice, patch(x * 1.6, z * 1.6) * 0.9);
      if (rim > 0.78) c = r() < 0.5 ? 0xd6ecf8 : C.ice[3];
      if (scratches.has(k)) c = C.scratch;
      if (cracks.has(k)) c = C.crack;
      else if (cracks.has(`${x - 1},${z}`) || cracks.has(`${x},${z + 1}`)) c = r() < 0.6 ? C.crackHi : c;
      pond.set(x, -2, z, c);
    }

  return { t, ice, pond, hidden: occluder(tops, lows) };
}

function occluder(tops, lows) {
  const EYE = [120, 258, 412], q = [0, 0, 0];
  const solid = (x, y, z) => {
    const cx = Math.floor(x / V), cz = Math.floor(z / V);
    if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
    const i = cx * D + cz;
    return y < tops[i] && y >= lows[i];
  };
  const blocked = (x, y, z) => {
    let dx = EYE[0] - x, dy = EYE[1] - y, dz = EYE[2] - z;
    const len = Math.hypot(dx, dy, dz);
    dx /= len; dy /= len; dz /= len;
    for (let s = 0.5; s < len; s += 0.75) {
      const px = x + dx * s, py = y + dy * s, pz = z + dz * s;
      if (py > 20 || pz > D * V) return false;
      if (solid(px, py, pz)) return true;
    }
    return false;
  };
  return (n, a, b, c) => {
    const mx = (a.x + b.x + c.x) / 3, my = (a.y + b.y + c.y) / 3, mz = (a.z + b.z + c.z) / 3;
    for (const p of [a, b, c]) {
      q[0] = p.x + (mx - p.x) * 0.15 + n.x * 0.05;
      q[1] = p.y + (my - p.y) * 0.15 + n.y * 0.05;
      q[2] = p.z + (mz - p.z) * 0.15 + n.z * 0.05;
      if (!blocked(q[0], q[1], q[2])) return false;
    }
    return true;
  };
}
