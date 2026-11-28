import * as THREE from "three";
import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { V, W, D, WATER_Y, kind, P } from "./layout.js";

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.hypot(Math.max(0, 7 - ex), Math.max(0, 7 - ez)) > 7.4) return false;
  if (Math.min(ex, ez) <= 1 && patch(cx * 6.1, cz * 5.3) > 0.4 - Math.min(ex, ez) * 0.4) return false;
  return true;
}

const PATH = [[86, 132], [104, 128], [130, 132], [150, 134]];

function pathDist(x, z) {
  let d = Infinity;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
    const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l));
    d = Math.min(d, Math.hypot(x - a[0] - dx * k, z - a[1] - dz * k));
  }
  return d + patch(x * 1.9, z * 1.7) * 1.4;
}

export function buildGround(r) {
  const K = new Int8Array(W * D).fill(-1);
  for (let cz = 0; cz < D; cz++) for (let cx = 0; cx < W; cx++) if (inside(cx, cz)) K[cz * W + cx] = kind(cx * V + 1, cz * V + 1);
  const at = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -1 : K[cz * W + cx]);

  const dist = new Int16Array(W * D).fill(99), q = [];
  for (let i = 0; i < W * D; i++) if (K[i] > 0) {
    dist[i] = 0;
    q.push(i);
  }
  for (let h = 0; h < q.length; h++) {
    const i = q[h], cx = i % W, cz = (i - cx) / W;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const j = nz * W + nx;
      if (K[j] !== 0 || dist[j] <= dist[i] + 1) continue;
      dist[j] = dist[i] + 1;
      q.push(j);
    }
  }
  const wetDist = new Int16Array(W * D).fill(99), q2 = [];
  for (let i = 0; i < W * D; i++) if (K[i] === 0 || K[i] === 2) {
    wetDist[i] = 0;
    q2.push(i);
  }
  for (let h = 0; h < q2.length; h++) {
    const i = q2[h], cx = i % W, cz = (i - cx) / W;
    if (wetDist[i] > 3) continue;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const j = nz * W + nx;
      if (K[j] <= 0 && K[j] !== -1) continue;
      if (K[j] === -1 || wetDist[j] <= wetDist[i] + 1) continue;
      wetDist[j] = wetDist[i] + 1;
      q2.push(j);
    }
  }

  const top = new Int8Array(W * D);
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      const i = cz * W + cx, k = K[i];
      if (k < 0) continue;
      if (k === 0) top[i] = dist[i] <= 1 ? -3 : dist[i] <= 3 ? -4 : -5;
      else if (k === 2) top[i] = -2;
      else top[i] = wetDist[i] <= 1 ? -2 : -1;
    }

  const t = new VoxelModel(V);
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      const i = cz * W + cx, k = K[i];
      if (k < 0) continue;
      const x = cx * V + 1, z = cz * V + 1, h = top[i], n = patch(x, z), n2 = patch(x * 2.3 + 40, z * 2.1);
      let low = h, edge = false;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = at(cx + dx, cz + dz);
        if (nk < 0) edge = true;
        else low = Math.min(low, top[(cz + dz) * W + cx + dx]);
      }
      const base = edge ? -8 - Math.round(1.5 + patch(x * 3.1, z * 2.7) * 1.5) : Math.min(h - 1, low - 1);
      let topC;
      if (k === 0) topC = n2 > 0.4 ? pick(C.weed, r()) : shadeOf(C.floor, n + (r() - 0.5) * 0.5);
      else if (k === 2) topC = patch(x * 1.6 + 7, z * 1.4) > 0.42 ? pick(C.puddle, r()) : n2 > 0.3 && r() < 0.5 ? pick(C.mossDark, r()) : shadeOf(C.bog, n + (r() - 0.5) * 0.7);
      else if (wetDist[i] <= 1) topC = r() < 0.6 ? pick(C.bank, r()) : pick(C.mud, r());
      else if (pathDist(x, z) < 4.5 && k === 1) topC = r() < 0.7 ? pick(C.bank, r()) : pick(C.moss, r());
      else if (n2 > 0.45) topC = pick(C.moss, r());
      else if (n < -0.45) topC = pick(C.mossDark, r());
      else topC = shadeOf(C.grass, n + (r() - 0.5) * 0.6);
      for (let y = h; y >= base; y--) {
        const d = h - y;
        let c;
        if (d === 0) c = topC;
        else if (d === 1) c = k === 1 || k === 3 ? (edge ? pick(C.mossDark, r()) : pick(C.mud, r())) : pick(C.mud, r());
        else if (y > -5) c = pick(C.mud, r());
        else {
          const band = y > -7 ? 0 : y > -9 ? 1 : 2;
          c = r() < 0.1 ? pick(C.stone, r()) : C.peat[band][r() < 0.5 ? 0 : 1];
          if (y < base + 2) c = pick(C.under, r());
        }
        t.set(cx, y, cz, c);
      }
      if (edge && r() < 0.18) {
        const len = 1 + Math.floor(r() * 4);
        for (let j = 1; j <= len; j++) t.set(cx, base - j, cz, j === len && r() < 0.5 ? pick(C.moss, r()) : pick(C.root, r()));
      }
    }

  const shallow = (cx, cz) => {
    const k = at(cx, cz);
    if (k !== 0) return 1;
    const d = dist[cz * W + cx];
    return d <= 1 ? 1 : d === 2 ? 0.72 : d === 3 ? 0.48 : d === 4 ? 0.26 : 0.05;
  };
  const corner = (gx, gz) => {
    let s = 0, n = 0;
    for (const [dx, dz] of [[0, 0], [-1, 0], [0, -1], [-1, -1]]) {
      const cx = gx + dx, cz = gz + dz;
      if (at(cx, cz) < 0) continue;
      s += shallow(cx, cz);
      n++;
    }
    return n ? s / n : 1;
  };
  const pos = [], col = [], idx = [];
  const quad = (a, b, c, d, ca, cb, cc, cd, side) => {
    const base = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    col.push(ca, side, 0, cb, side, 0, cc, side, 0, cd, side, 0);
    idx.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
  };
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      if (at(cx, cz) !== 0) continue;
      const x0 = cx * V, x1 = x0 + V, z0 = cz * V, z1 = z0 + V, y = WATER_Y;
      quad([x0, y, z0], [x1, y, z0], [x0, y, z1], [x1, y, z1], corner(cx, cz), corner(cx + 1, cz), corner(cx, cz + 1), corner(cx + 1, cz + 1), 0);
      const fy = (top[cz * W + cx] + 1) * V;
      if (at(cx, cz + 1) < 0) quad([x0, fy, z1], [x1, fy, z1], [x0, y, z1], [x1, y, z1], 0.3, 0.3, 0.3, 0.3, 1);
      if (at(cx - 1, cz) < 0) quad([x0, fy, z0], [x0, fy, z1], [x0, y, z0], [x0, y, z1], 0.3, 0.3, 0.3, 0.3, 1);
      if (at(cx + 1, cz) < 0) quad([x1, fy, z1], [x1, fy, z0], [x1, y, z1], [x1, y, z0], 0.3, 0.3, 0.3, 0.3, 1);
    }
  const wg = new THREE.BufferGeometry();
  wg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  wg.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  wg.setIndex(idx);
  wg.computeBoundingSphere();

  const topY = (x, z) => {
    const cx = Math.floor(x / V), cz = Math.floor(z / V);
    if (at(cx, cz) < 0) return -99;
    return (top[cz * W + cx] + 1) * V;
  };
  const kindAt = (x, z) => at(Math.floor(x / V), Math.floor(z / V));
  return { model: t, water: wg, topY, kindAt };
}

export { P };
