import * as THREE from "three";
import { pick, patch, shadeOf } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { V, W, D, PIT, TOWER, inside, inPit } from "./layout.js";

const MOSAIC = { x: 122, z: 98, r0: 22, r1: 27 };

function surface(cx, cz) {
  if (!inside(cx, cz)) return null;
  const x = cx * V + 1, z = cz * V + 1;
  if (inPit(x, z)) return -PIT.d / V - 1;
  return -1;
}

function topColor(x, z, cx, cz, r) {
  const dm = Math.hypot(x - MOSAIC.x, (z - MOSAIC.z) * 1.0);
  if (dm < MOSAIC.r1 && dm > MOSAIC.r0) {
    const a = Math.atan2(z - MOSAIC.z, x - MOSAIC.x), seg = Math.round((a / (Math.PI * 2)) * 12);
    const mark = Math.abs(a / (Math.PI * 2) * 12 - seg) < 0.12;
    return mark ? C.brass[0] : ((cx + cz) & 1 ? C.tile[0] : pick(C.tile, r()));
  }
  if (dm <= MOSAIC.r0 && dm > MOSAIC.r0 - 2.2) return C.rim[0];
  if (dm < 4) return C.brass[2];
  if (dm < MOSAIC.r0 - 2) {
    const a = Math.atan2(z - MOSAIC.z, x - MOSAIC.x), k = Math.abs(Math.sin(a * 4));
    if (k < 0.12 && dm < MOSAIC.r0 - 4) return C.copper[0];
    return (cx + cz) & 1 ? C.rim[1] : C.rim[2];
  }
  const ph = Math.hypot(x - PIT.x, z - PIT.z);
  if (ph < PIT.r + 3) return pick(C.brassDark, r());
  const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz);
  if (Math.min(ex, ez) < 2) return r() < 0.5 ? pick(C.grass, r()) : pick(C.moss, r());
  if (Math.abs(x - 120) < 9 && z > TOWER.z1 && z < MOSAIC.z - MOSAIC.r1) return ((cz >> 1) & 1) ^ ((cx >> 1) & 1) ? C.rim[0] : C.rim[2];
  if (r() < 0.025) return pick(C.moss, r());
  const bx = Math.floor((cx + ((cz >> 1) & 1)) / 2), mortar = cz % 2 === 0 && (cx + ((cz >> 1) & 1)) % 2 === 0 && r() < 0.5;
  if (mortar) return C.cobbleDark[0];
  return shadeOf(C.cobble, patch(x * 0.8, z * 0.8) * 0.6 + Math.sin(bx * 12.9 + (cz >> 1) * 7.1) * 0.35);
}

export function buildGround(r) {
  const m = new Vox(V);
  const top = new Int16Array(W * D).fill(-999), bot = new Int16Array(W * D);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const s = surface(cx, cz);
      if (s === null) continue;
      top[cx * D + cz] = s;
      const ex = Math.min(cx, W - 1 - cx, cz * 1.3, D - 1 - cz);
      bot[cx * D + cz] = -Math.round(6 + Math.min(ex, 14) * 1.6 + (patch(cx * 3.1, cz * 2.7) + 1) * 3 + (r() < 0.1 ? 3 + r() * 5 : r() * 2));
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -999 : top[cx * D + cz]);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      const yb = bot[cx * D + cz], x = cx * V + 1, z = cz * V + 1, pit = inPit(x, z);
      for (let y = yb; y <= yt; y++) {
        let exposed = y >= yt - 1;
        if (!exposed) for (const [dx, dz] of N) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        const dd = yt - y;
        let c;
        if (dd === 0) c = pit ? pick(C.cliffDark, r()) : topColor(x, z, cx, cz, r);
        else if (pit) c = y > -4 ? pick(C.brassDark, r()) : (y & 1 ? pick(C.cliffDeep, r()) : pick(C.cliffDark, r()));
        else if (dd === 1) c = r() < 0.6 ? pick(C.grass, r()) : pick(C.cliff, r());
        else if (dd < 3) c = pick(C.cliff, r());
        else if (r() < 0.05) c = pick(C.moss, r());
        else c = (y % 4 === 0 || (y + 1) % 7 === 0) ? pick(C.cliffDeep, r()) : y < -14 ? pick(C.cliffDeep, r()) : pick(C.cliff, r());
        m.set(cx, y, cz, c);
      }
    }
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      if (T(cx, cz) !== -1) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) {
        if (T(cx + dx, cz + dz) !== -999 || r() > 0.4) continue;
        const len = 1 + Math.floor(r() * 4);
        for (let k = 0; k < len; k++) m.set(cx + dx, -1 - k, cz + dz, k === len - 1 ? pick(C.ivyHi, r()) : pick(C.ivy, r()));
      }
    }
  for (let a = 0; a < 64; a++) {
    const t = (a / 64) * Math.PI * 2, rr = PIT.r + 1.2, x = PIT.x + Math.cos(t) * rr, z = PIT.z + Math.sin(t) * rr;
    m.set(Math.floor(x / V), 0, Math.floor(z / V), a % 8 === 0 ? C.brassLit : pick(C.brass, r()));
  }
  const mesh = new THREE.Mesh(m.geometry(0.07, { cull: true, cast: false }), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  return { mesh, top: T };
}
