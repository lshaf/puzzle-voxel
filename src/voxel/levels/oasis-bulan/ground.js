import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { POND, POOL, ISLET, FOUNT, CHANNEL, RIDGE, ridgeX, inEllipse } from "./layout.js";

export const V = 2, W = 120, D = 80;
const ISLE = { x: ISLET.x, z: ISLET.z, rx: ISLET.r, rz: ISLET.r * 0.8 };

function segDist(px, pz, a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz;
  const k = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / l));
  return Math.hypot(px - a[0] - dx * k, pz - a[1] - dz * k);
}

export function channelDist(x, z) {
  let d = Infinity;
  for (let i = 0; i < CHANNEL.length - 1; i++) d = Math.min(d, segDist(x, z, CHANNEL[i], CHANNEL[i + 1]));
  return d;
}

export function edgeDist(cx, cz) {
  return Math.min(cx, W - 1 - cx, cz, D - 1 - cz);
}

export function inside(cx, cz) {
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return false;
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.hypot(Math.max(0, 9 - ex), Math.max(0, 9 - ez)) > 9.4) return false;
  if (Math.min(ex, ez) <= 1 && patch(cx * 6.1, cz * 5.3) > 0.35 - Math.min(ex, ez) * 0.4) return false;
  return true;
}

const smooth = (a, b, v) => {
  const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function ridgeH(x, z) {
  if (z > RIDGE.z1 + 2) return 0;
  const dx = Math.abs(x - ridgeX(z)) / RIDGE.half;
  if (dx >= 1) return 0;
  const taper = 1 - smooth(RIDGE.z1 - 30, RIDGE.z1, z);
  return RIDGE.h * (1 - dx * dx) * (0.9 + 0.1 * Math.sin(z * 0.21)) * taper;
}

export function surface(x, z) {
  if (inEllipse(ISLE, x, z)) return 0;
  if (inEllipse(POND, x, z)) {
    const e = ((x - POND.x) / POND.rx) ** 2 + ((z - POND.z) / POND.rz) ** 2;
    return e < 0.5 ? -6 : e < 0.82 ? -4 : -2;
  }
  if (inEllipse(POOL, x, z)) {
    const e = ((x - POOL.x) / POOL.rx) ** 2 + ((z - POOL.z) / POOL.rz) ** 2;
    return e < 0.6 ? -4 : -2;
  }
  const cd = channelDist(x, z);
  if (cd < 3.2) return -2;
  const fd = Math.hypot(x - FOUNT.x, z - FOUNT.z);
  let h = 0;
  const back = Math.max(0, (30 - z) / 30);
  if (fd > 34 && cd > 6) h = Math.max(h, back * back * (7 + 4 * patch(x * 0.7, z + 9)));
  if (x < 34 && z < 90 && cd > 6) h = Math.max(h, Math.max(0, (34 - x) / 34) ** 2 * (6 + 3 * patch(x + 5, z * 0.6)) * (z < 70 ? 1 : (90 - z) / 20));
  if (x > 200) h = Math.max(h, Math.max(0, (x - 222) / 18) * 5 * (0.7 + 0.3 * patch(x, z)));
  h = Math.max(h, ridgeH(x, z));
  if (x > 150 && x < 178 && z > 132) h = Math.max(h, (1 - Math.abs(x - 164) / 14) * 3 * Math.min(1, (z - 132) / 8));
  return Math.round(h / V) * V;
}

export function groundY(x, z) {
  const cx = Math.floor(x / V), cz = Math.floor(z / V);
  if (!inside(cx, cz)) return 0;
  return surface(cx * V + 1, cz * V + 1);
}

export function plazaTile(x, z) {
  const fd = Math.hypot(x - FOUNT.x, z - FOUNT.z);
  return fd < 31 + patch(x * 2, z * 2) * 3 && channelDist(x, z) > 3.2;
}

export function buildGround(r) {
  const t = new VoxelModel(V);
  for (let cz = 0; cz < D; cz++)
    for (let cx = 0; cx < W; cx++) {
      if (!inside(cx, cz)) continue;
      const x = cx * V + 1, z = cz * V + 1, h = surface(x, z) / V, e = edgeDist(cx, cz);
      const n = patch(x, z), cd = channelDist(x, z);
      const isle = inEllipse(ISLE, x, z), inPond = !isle && (inEllipse(POND, x, z) || inEllipse(POOL, x, z));
      const shore = !inPond && (inEllipse(POND, x, z, 6) || inEllipse(POOL, x, z, 5));
      const rid = ridgeH(x, z);
      let top;
      if (isle) top = r() < 0.5 ? pick(C.grass, r()) : pick(C.wet, r());
      else if (inPond) top = h < -2 ? pick(C.mud, r()) : pick(C.wet, r());
      else if (cd < 3.2) top = (cx + cz) % 3 === 0 ? C.tileDark : pick(C.stoneDark, r());
      else if (cd < 5.4) top = pick(C.tile, r());
      else if (plazaTile(x, z)) {
        const drift = patch(x * 1.9 + 11, z * 1.7) > 0.25;
        top = drift ? pick(C.sand, r()) : ((cx >> 1) + (cz >> 1)) % 2 ? pick(C.tile, r()) : (cx + cz) % 5 === 0 ? C.tileDark : C.tile[0];
      } else if (shore) top = r() < 0.6 ? pick(C.wet, r()) : pick(C.sandDeep, r());
      else {
        const rip = Math.sin((x * 0.9 + z * 0.35) * 0.5 + n * 3.2);
        if (rid > 2 && x < ridgeX(z) - 2) top = pick(C.sandLit, r());
        else if (rip > 0.82) top = pick(C.ripple, r());
        else top = shadeOf(C.sand, n + (r() - 0.5) * 0.5);
      }
      const depth = e < 11 ? 4 + Math.round(e * 1.2 + patch(x * 3.1, z * 2.7) * 2) : 5;
      for (let y = h - 1; y >= -depth; y--) {
        const k = h - 1 - y;
        let c;
        if (k === 0) c = top;
        else if (inPond || cd < 3.2) c = y > -4 ? pick(C.wet, r()) : pick(C.strata[1], r());
        else if (y >= 0) c = k === 1 && rid > 2 && x < ridgeX(z) - 2 ? pick(C.sandLit, r()) : pick(C.sandDeep, r());
        else {
          const band = y > -3 ? 0 : y > -6 ? 1 : y > -9 ? 2 : 3;
          c = C.strata[band][(cx + y * 3 + (cz >> 1)) % 7 === 0 ? 1 : r() < 0.5 ? 0 : 1];
          if (r() < 0.06) c = pick(C.stoneDark, r());
          if (y < -depth + 2) c = pick(C.under, r());
        }
        t.set(cx, y, cz, c);
      }
      if (e < 3 && r() < 0.12) {
        const len = 1 + Math.floor(r() * 3);
        for (let i = 1; i <= len; i++) t.set(cx, -depth - i, cz, pick(C.under, r()));
      }
    }
  return t;
}
