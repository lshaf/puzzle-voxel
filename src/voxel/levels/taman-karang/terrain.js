import * as THREE from "three";
import { pick, patch, shadeOf } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { V, W, D, P, DOME, inside, inDome } from "./layout.js";
import { seaMaterial, facing } from "./sea.js";

const KEEP = [P.CLAM, P.SEESAW, P.PARK, P.DOCK, P.TURTLE_HOME, P.TANGLE, P.MOUTH, P.CASTLE, P.PUFFER, P.CHEST, P.SMALL_CLAM, [80, 32], [100, 24]];

function mound(x, z) {
  if (inDome(x, z, 6)) return 0;
  for (const [px, pz] of KEEP) if (Math.hypot(x - px, z - pz) < 22) return 0;
  const v = patch(x * 1.4, z * 1.6);
  return v > 0.62 ? 2 : v > 0.42 ? 1 : 0;
}

const onPath = (x, z) => {
  if (!inDome(x, z, -4)) return false;
  const k = (x - 92) / 50;
  if (x > 92 && x < 146 && Math.abs(z - (104 - Math.sin(k * Math.PI) * 6)) < 3.2) return true;
  if (Math.abs(x - 92 - Math.sin(z * 0.12) * 2) < 3.2 && z > 70 && z < 104) return true;
  return false;
};

export function surfaceIdx(cx, cz) {
  if (!inside(cx, cz)) return null;
  const x = cx * V + 1, z = cz * V + 1;
  return -1 + mound(x, z);
}

export function buildTerrain(r) {
  const m = new Vox(V);
  const top = new Int16Array(W * D).fill(-999), bot = new Int16Array(W * D).fill(999);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const s = surfaceIdx(cx, cz);
      if (s === null) continue;
      const e = Math.min(cx, W - 1 - cx, cz * 1.5, D - 1 - cz);
      top[cx * D + cz] = s;
      bot[cx * D + cz] = -Math.round(8 + Math.min(e, 14) * 1.6 + (patch(cx * 3.3, cz * 2.9) + 1) * 4 + (r() < 0.1 ? 3 + r() * 5 : r() * 2));
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -999 : top[cx * D + cz]);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      const yb = bot[cx * D + cz], x = cx * V + 1, z = cz * V + 1;
      const dome = inDome(x, z), rim = Math.abs(Math.hypot(x - DOME.x, z - DOME.z) - DOME.r) < 2.2;
      for (let y = yb; y <= yt; y++) {
        let exposed = y >= yt - 1;
        if (!exposed) for (const [dx, dz] of N) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        const dd = yt - y;
        let c;
        if (dd === 0) {
          if (rim) c = pick(C.shell, r());
          else if (dome && Math.abs(Math.hypot(x - P.CROWN[0], z - P.CROWN[1]) - 24) < 3.2 && z > P.CROWN[1] - 4) c = ((cx + cz) % 2 ? pick(C.tile, r()) : C.shell[0]);
          else if (dome && Math.hypot(x - P.CROWN[0], z - P.CROWN[1]) < 10) c = (cx + cz) % 2 ? C.shell[1] : pick(C.tile, r());
          else if (dome) c = onPath(x, z) ? (((cx >> 1) + (cz >> 1)) % 2 ? C.shell[0] : pick(C.shellPink, r())) : r() < 0.04 ? pick(C.shellPink, r()) : shadeOf(C.sandDry, patch(x * 2, z * 2) + (r() - 0.5) * 0.4);
          else {
            const rip = Math.sin(x * 0.55 + Math.sin(z * 0.09) * 2.4 + z * 0.12) > 0.72;
            const v = patch(x, z) + (r() - 0.5) * 0.45;
            const mead = patch(x * 0.8 + 40, z * 0.9 - 20) > 0.38;
            c = mead && !rip ? pick(C.meadow, r()) : rip ? pick(C.ripple, r()) : r() < 0.03 ? pick(C.shell, r()) : r() < 0.05 ? pick(C.sandDeep, r()) : shadeOf(C.sand, v);
          }
        } else if (dd === 1) c = dome ? pick(C.sandDry, r()) : pick(C.sand, r());
        else if (dd < 3 + (r() < 0.4 ? 1 : 0)) c = pick(C.sandDeep, r());
        else {
          const band = Math.abs(patch(y * 12, x * 3 + z * 3)) > 0.5;
          const enc = r();
          c = enc < 0.07 ? pick(C.coralPink, r()) : enc < 0.11 ? pick(C.coralPurple, r()) : enc < 0.14 ? pick(C.coralOrange, r()) : enc < 0.2 ? pick(C.rockMoss, r()) : band ? pick(C.rockDark, r()) : pick(C.rock, r());
        }
        m.set(cx, y, cz, c);
      }
    }
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) {
        if (T(cx + dx, cz + dz) !== -999 || r() > 0.4) continue;
        const len = 1 + Math.floor(r() * 4), col = r() < 0.5 ? C.kelp : r() < 0.5 ? C.coralPink : C.coralTeal;
        for (let k = 0; k < len; k++) m.set(cx + dx, yt - 1 - k * 2 - Math.floor(r() * 3), cz + dz, pick(col, r()));
      }
    }
  const geo = facing(m.geometry(0.07));
  const mesh = new THREE.Mesh(geo, seaMaterial());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const groundY = (x, z) => {
    const t = T(Math.floor(x / V), Math.floor(z / V));
    return t === -999 ? -60 : (t + 1) * V;
  };
  return { mesh, top: T, groundY };
}
