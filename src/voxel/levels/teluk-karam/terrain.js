import * as THREE from "three";
import { pick, patch, shadeOf } from "../../kit.js";
import { Vox, cullTo, solid } from "./vox.js";
import { C } from "./palette.js";
import { V, W, D, surface } from "./layout.js";

const BOT = -9;

export function buildTerrain(r) {
  const m = new Vox(V);
  const top = new Int16Array(W * D).fill(-999), kind = new Array(W * D);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const s = surface(cx * V + 1, cz * V + 1);
      if (!s) continue;
      top[cx * D + cz] = s.y / V - 1;
      kind[cx * D + cz] = s.k;
    }
  const T = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? -999 : top[cx * D + cz]);
  const N = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz);
      if (yt === -999) continue;
      const k = kind[cx * D + cz], x = cx * V + 1, z = cz * V + 1;
      for (let y = BOT; y <= yt; y++) {
        let exposed = y >= yt - 1;
        if (!exposed) for (const [dx, dz] of N) if (T(cx + dx, cz + dz) < y) { exposed = true; break; }
        if (!exposed) continue;
        const dd = yt - y, wy = y * V;
        let c;
        if (k === "cliff") {
          if (dd === 0) c = patch(x * 3.1, z * 2.7) > 0.45 ? pick(C.rock, r()) : r() < 0.1 ? pick(C.cliffGrass, r()) : shadeOf(C.cliffTop, patch(x * 2, z * 2) + (r() - 0.5) * 0.4);
          else if (dd === 1) c = r() < 0.35 ? pick(C.moss, r()) : pick(C.rock, r());
          else if (wy < 0) c = r() < 0.3 ? pick(C.barnacle, r()) : pick(C.rockWet, r());
          else if (wy < 4) c = r() < 0.25 ? pick(C.barnacle, r()) : pick(C.rockDark, r());
          else c = (y + (cx % 4 === 0 ? 1 : 0)) % 4 === 0 ? pick(C.rockDark, r()) : r() < 0.06 ? pick(C.moss, r()) : pick(C.rock, r());
        } else if (k === "rock") {
          if (dd === 0) c = r() < 0.2 ? pick(C.barnacle, r()) : r() < 0.15 ? pick(C.moss, r()) : pick(C.rock, r());
          else c = wy < 2 ? (r() < 0.2 ? pick(C.barnacle, r()) : pick(C.rockWet, r())) : pick(C.rockDark, r());
        } else if (k === "beach") {
          if (dd === 0) c = r() < 0.08 ? pick(C.sandHi, r()) : shadeOf(C.sand, patch(x * 1.5, z * 1.5) + (r() - 0.5) * 0.5);
          else c = dd < 3 ? pick(C.sand, r()) : pick(C.sandDeep, r());
        } else if (k === "wet" || k === "scour") {
          c = dd === 0 ? (k === "scour" && r() < 0.2 ? pick(C.seagrass, r()) : pick(C.sandWet, r())) : pick(C.sandDeep, r());
        } else if (k === "flat") {
          if (dd === 0) {
            if (r() < 0.012) c = pick(C.star, r());
            else if (yt < -1) c = r() < 0.5 ? pick(C.seagrass, r()) : pick(C.sandWet, r());
            else c = Math.sin(x * 0.55 + z * 0.18 + Math.sin(z * 0.2) * 2) > 0.55 ? pick(C.ripple, r()) : pick(C.sandWet, r());
          } else c = pick(C.sandDeep, r());
        } else if (k === "pool") {
          c = dd === 0 ? (r() < 0.15 ? pick(C.coral, r()) : pick(C.sand, r())) : pick(C.rockWet, r());
        } else if (k === "slope") {
          c = dd === 0 ? (r() < 0.25 ? pick(C.seagrass, r()) : pick(C.floor, r())) : pick(C.floor, r());
        } else {
          c = dd === 0 ? (r() < 0.12 ? pick(C.seagrass, r()) : r() < 0.06 ? pick(C.rockDark, r()) : pick(C.floorDeep, r())) : pick(C.floorDeep, r());
        }
        m.set(cx, y, cz, c);
      }
    }
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz), k = kind[cx * D + cz];
      if (yt === -999) continue;
      if ((k === "deep" || k === "slope") && r() < 0.07) {
        const h = 1 + Math.floor(r() * 2);
        for (let j = 1; j <= h; j++) m.set(cx, yt + j, cz, pick(C.seagrass, r()));
      }
      if (k === "beach" && yt >= 0 && r() < 0.018) m.set(cx, yt + 1, cz, pick(C.shell, r()));
      if (k !== "cliff") continue;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1]]) {
        const nt = T(cx + dx, cz + dz);
        if (nt >= yt - 3 || r() > 0.16) continue;
        const len = 2 + Math.floor(r() * Math.min(4, yt - nt));
        for (let j = 0; j < len; j++) m.set(cx + dx, yt - j, cz + dz, j === len - 1 && r() < 0.5 ? pick(C.cliffGrass, r()) : pick(C.moss, r()));
      }
    }
  const mesh = solid(cullTo(m.geometry(0.07)), null, true);
  mesh.material.shadowSide = THREE.FrontSide;

  const data = new Uint8Array(W * D * 4);
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const yt = T(cx, cz), y = yt === -999 ? -20 : (yt + 1) * V;
      const i = (cz * W + cx) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round((y + 20) * 5)));
      data[i + 1] = data[i + 2] = 0;
      data[i + 3] = 255;
    }
  const heightTex = new THREE.DataTexture(data, W, D, THREE.RGBAFormat);
  heightTex.magFilter = THREE.LinearFilter;
  heightTex.minFilter = THREE.LinearFilter;
  heightTex.needsUpdate = true;
  return { mesh, heightTex, top: T };
}
