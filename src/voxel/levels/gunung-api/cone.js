import * as THREE from "three";
import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { V, CONE, FALLS, coneH } from "./layout.js";

export const EYE_H = 35, EYE_DX = 7.5, MOUTH_H = 26.5;

export function surfaceZ(x, h) {
  const k = Math.pow(Math.max(0.001, h / CONE.H), 0.8), r = CONE.R * (1 - k), dx = x - CONE.x;
  return CONE.z + Math.sqrt(Math.max(0, r * r - dx * dx));
}

export const slopeTilt = (h) => {
  const k = Math.pow(Math.max(0.001, h / CONE.H), 0.8);
  return -Math.atan(1 / ((CONE.H * 1.25) / CONE.R * Math.pow(k, 0.25)));
};

function fallAt(x, z, r) {
  if (r < CONE.Rc - 1) return false;
  const a = Math.atan2(z - CONE.z, x - CONE.x);
  for (const f of FALLS) {
    let d = a - f.a;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    if (Math.cos(d) < 0) continue;
    const lat = Math.abs(Math.sin(d)) * r, w = 2 + (r / CONE.R) * 2.6 + Math.sin(r * 0.4 + f.a * 3) * 0.6;
    if (lat < w) return true;
  }
  return false;
}

function faceMark(x, h) {
  const ex = Math.abs(Math.abs(x - CONE.x) - EYE_DX);
  if (ex < 2.6 && h > EYE_H - 1.6 && h < EYE_H + 1.4) return C.ink;
  const cx = Math.abs(Math.abs(x - CONE.x) - EYE_DX - 4.5);
  if (cx < 2.2 && h > EYE_H - 7.5 && h < EYE_H - 3.5) return C.blush;
  return null;
}

export function buildCone(r) {
  const m = new VoxelModel(V), lava = new VoxelModel(V);
  const n = Math.ceil(CONE.R / V) + 1, c0x = Math.round(CONE.x / V), c0z = Math.round(CONE.z / V);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const cx = c0x + i, cz = c0z + j, x = cx * V + 1, z = cz * V + 1, rr = Math.hypot(x - CONE.x, z - CONE.z);
      if (rr >= CONE.R) continue;
      const h = coneH(rr) + patch(x * 1.7, z * 1.7) * 1.2 * Math.min(1, (CONE.R - rr) / 8);
      const kt = Math.max(-1, Math.round(h / V) - 1);
      if (rr > CONE.R - 2 && kt < 0) continue;
      const a = Math.atan2(z - CONE.z, x - CONE.x), gully = patch(a * 46, rr * 0.35), fall = fallAt(x, z, rr), front = z > CONE.z;
      const crater = rr < CONE.Rc, pool = rr < CONE.Rc - 2.6;
      for (let k = -1; k <= kt; k++) {
        const y = (k + 1) * V, top = k === kt;
        if (top && (fall || pool)) {
          lava.set(cx, k, cz, pool ? shadeOf(C.lava, patch(x * 3, z * 3) * 0.8 + 0.2) : rr > CONE.R - 6 ? pick(C.lavaEdge, r()) : pick(C.lava, r()));
          continue;
        }
        let col;
        const mark = top && front && !fall ? faceMark(x, y) : null;
        if (mark) col = mark;
        else if (crater) col = k > kt - 2 ? pick(C.basaltHot, r()) : pick(C.rim, r());
        else if (rr < CONE.Rc + 2.5 && k > kt - 2) col = pick(C.rim, r());
        else if (y > 46) col = gully > 0.35 ? shadeOf(C.coneHi, gully) : shadeOf(C.coneAsh, patch(x * 0.9, y * 2 + z * 0.5));
        else if (y < 7 && patch(x * 0.6, z * 0.6) > -0.3) col = shadeOf(C.coneMoss, patch(x * 2, z * 2));
        else if (y < 14 && patch(a * 30, y) > 0.2) col = pick(C.coneMoss, r());
        else if (fallAt(x + 2.5, z, rr) || fallAt(x - 2.5, z, rr) || fallAt(x, z + 2.5, rr)) col = pick(C.basaltHot, r());
        else col = gully > 0.3 ? shadeOf(C.coneHi, gully - 0.3) : shadeOf(C.cone, patch(a * 20, y * 0.8) + (r() - 0.5) * 0.3);
        m.set(cx, k, cz, col);
      }
    }
  return { m, lava };
}

function plate(rows, pal) {
  const m = new VoxelModel(0.5), H = rows.length;
  rows.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) {
      const c = pal[row[i]];
      if (c) m.set(i, H - 1 - j, 0, c);
    }
  });
  const g = m.geometry(0);
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.max.x + b.min.x) / 2, -(b.max.y + b.min.y) / 2, -(b.max.z + b.min.z) / 2);
  return g;
}

export function buildFace(root) {
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const pal = { x: C.ink, w: 0xffffff, o: 0x3a1e2a, p: 0xff7a8a };
  const eyeRows = ["..xxxx..", ".xxxxxx.", "xwwxxxxx", "xwwxxxxx", "xxxxxxxx", "xxxxxxxx", ".xxxxxx.", "..xxxx.."];
  const eyeG = plate(eyeRows, pal);
  const mk = (geo, x, h, s = 1) => {
    const o = new THREE.Mesh(geo, mat);
    o.position.set(x, h, surfaceZ(x, h) + 0.9);
    o.rotation.x = slopeTilt(h);
    o.scale.setScalar(s);
    o.castShadow = false;
    o.receiveShadow = false;
    root.add(o);
    return o;
  };
  const eyes = [mk(eyeG, CONE.x - EYE_DX, EYE_H + 0.4), mk(eyeG, CONE.x + EYE_DX, EYE_H + 0.4)];
  const oh = plate(["..ooo..", ".opppo.", "oppppo.", "opppppo", "oppppo.", ".opppo.", "..ooo.."].map((s) => s.padEnd(7, ".")), pal);
  const smile = plate(["x.......x", "xx.....xx", ".xx...xx.", "..xxxxx..", "...ppp..."], pal);
  const mouth = mk(oh, CONE.x, MOUTH_H);
  const grin = mk(smile, CONE.x, MOUTH_H + 0.6);
  for (const e of eyes) e.visible = false;
  mouth.visible = false;
  grin.visible = false;
  return { eyes, mouth, grin, mat };
}
