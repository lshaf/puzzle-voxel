import * as THREE from "three";
import { pick, patch, shadeOf, windMaterial } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { ROOM, WIN, RAK, CLOCK, TALL } from "./layout.js";

const S = 2;
const CX = 120 / S, RX = 120 / S, FZ = 160 / S, CORNER = 30 / S;

function floorInside(cx, cz) {
  if (cx < 0 || cx >= RX * 2 || cz < 0 || cz >= FZ) return false;
  const ex = Math.min(cx, RX * 2 - 1 - cx), ez = FZ - 1 - cz;
  if (ex < CORNER && ez < CORNER) return Math.hypot(CORNER - ex, CORNER - ez) <= CORNER + 0.2;
  return true;
}

function wallTop(z) {
  const k = Math.min(1, z / 136);
  return Math.round((96 * Math.sqrt(Math.max(0, 1 - k * k)) + 8) / S);
}

export function buildRoom(r) {
  const floor = new Vox(S), back = new Vox(S), sides = new Vox(S), glow = new Vox(S), ivy = new Vox(S);

  const plankOf = (cx) => Math.floor(cx / 3);
  const plankSeed = [];
  for (let i = 0; i < 60; i++) plankSeed.push([pick(C.plank, r()), Math.floor(r() * 30)]);
  for (let cx = 0; cx < RX * 2; cx++)
    for (let cz = 0; cz < FZ; cz++) {
      if (!floorInside(cx, cz)) continue;
      const x = cx * S + 1, z = cz * S + 1;
      const [pc, off] = plankSeed[plankOf(cx) % plankSeed.length];
      const seam = (cz + off) % 22 === 0 || cx % 3 === 0 && r() < 0.18;
      let col = seam ? pick(C.plankDark, r()) : (patch(x, z, 2) > 0.55 ? pick(C.plank, r()) : pc);
      const rx = (x - 120) / 44, rz = (z - 84) / 32, rd = Math.hypot(rx, rz);
      if (rd < 1) {
        const band = rd * 10;
        col = band > 9.3 ? pick(C.rugGold, r()) : band > 8.2 ? pick(C.rug, r()) : band > 7.4 ? pick(C.rugGold, r()) : band > 6 ? pick(C.rugTeal, r()) : band > 4.8 ? pick(C.rugCream, r()) : band > 2.2 ? pick(C.rug, r()) : pick(C.rugGold, r());
        const a = Math.atan2(rz, rx);
        if (band > 4.8 && band < 6 && Math.sin(a * 12) > 0.6) col = pick(C.rug, r());
        if (band < 2.2 && Math.abs(Math.sin(a * 2.5)) > 0.85) col = pick(C.rugCream, r());
      }
      const r2 = Math.hypot((x - 200) / 22, (z - 146) / 9);
      if (r2 < 1) col = r2 > 0.82 ? pick(C.rugGold, r()) : r2 > 0.6 ? pick(C.rugTeal, r()) : pick(C.rugCream, r());
      floor.set(cx, -1, cz, col);
      const edge = !floorInside(cx, cz + 1) || !floorInside(cx - 1, cz) || !floorInside(cx + 1, cz);
      if (edge) {
        const d = Math.hypot(x - 120, (z - 40) * 1.1);
        for (let y = -6; y < -1; y++) {
          const ring = Math.floor(d / 7 + y * 0.15) % 2 === 0;
          floor.set(cx, y, cz, y === -6 ? pick(C.bark, r()) : ring ? pick(C.ring, r()) : pick(C.ringDark, r()));
        }
        floor.set(cx, -7, cz, pick(C.bark, r()));
      }
    }

  const B = ROOM.back / S, H = ROOM.wallH / S;
  const inWin = (x, y) => Math.hypot(x - WIN.x, y - WIN.y) < WIN.r;
  const nearWin = (x, y) => Math.hypot(x - WIN.x, y - WIN.y) < WIN.r + 4;
  const covered = (x) => (x > RAK.x0 + 1 && x < RAK.x1 - 1) || (x > CLOCK.x0 && x < TALL.x1);
  for (let cx = 0; cx < RX * 2; cx++) {
    const x = cx * S + 1;
    const top = H + Math.round(Math.sin(cx * 0.35) * 1.2 + Math.sin(cx * 0.11) * 1.6);
    for (let cy = 0; cy < top; cy++) {
      const y = cy * S + 1;
      if (inWin(x, y)) continue;
      const deep = y > 96 ? pick(C.bark, r()) : shadeOf(C.wall, patch(x * 1.7, y * 1.3, 2));
      back.set(cx, cy, 0, deep);
      back.set(cx, cy, 1, y > 96 ? pick(C.barkHi, r()) : pick(C.wallDeep, r()));
    }
    for (let cy = top; cy < top + 2; cy++) if (r() < 0.6) back.set(cx, cy, 0, pick(C.bark, r()));
  }
  const ROWS = [0, 18, 36, 54, 72, 90];
  for (let cx = 0; cx < RX * 2; cx++) {
    const x = cx * S + 1;
    if (x < 8 || x > 232) continue;
    for (const ry of ROWS) {
      const cy = ry / S;
      if (nearWin(x, ry + 1) || (covered(x) && ry < 72 && ry > 0)) continue;
      for (let cz = 2; cz < B; cz++) back.set(cx, cy, cz, cz === B - 1 ? pick(C.shelfDark, r()) : pick(C.shelf, r()));
      if (ry === 0) for (let cz = 2; cz < B; cz++) back.set(cx, 1, cz, pick(C.shelfDark, r()));
    }
    if (cx % 20 === 4) for (let cy = 0; cy < 48; cy++) if (!nearWin(x, cy * S + 1)) for (let cz = 2; cz < B; cz++) back.set(cx, cy, cz, pick(C.shelf, r()));
  }
  for (const ry of ROWS.slice(0, 5)) {
    let cx = 4 + Math.floor(r() * 2);
    while (cx < RX * 2 - 4) {
      const x = cx * S + 1;
      const w = r() < 0.7 ? 1 : 2, hh = 4 + Math.floor(r() * 3) + (ry === 0 ? 1 : 0), col = pick(C.books, r()), lean = r() < 0.08;
      if (covered(x) && ry < 72 || r() < 0.07 || cx % 20 === 4) {
        cx += w + (r() < 0.3 ? 1 : 0);
        continue;
      }
      let blocked = false;
      for (let j = 0; j < hh + 1; j++) if (nearWin(x, ry + S + j * S) || nearWin(x + S, ry + S + j * S)) blocked = true;
      if (blocked) {
        cx += 1;
        continue;
      }
      const base = ry / S + (ry === 0 ? 2 : 1), dep = 3 + (r() < 0.4 ? 1 : 0);
      for (let i = 0; i < w; i++)
        for (let j = 0; j < hh; j++)
          for (let k = 0; k < dep; k++) {
            const band = j === hh - 2 && r() < 0.5;
            back.set(cx + i + (lean && j > 2 ? 1 : 0), base + j, B - 1 - k, band && k === 0 ? pick(C.gold, r()) : col);
          }
      if (r() < 0.06 && ry > 0) {
        back.set(cx + w, base, B - 2, pick(C.brass, r()));
        glow.set(cx + w, base + 1, B - 2, C.flame);
      }
      cx += w;
    }
  }

  for (let cx = 0; cx < RX * 2; cx++)
    for (let cy = 0; cy < H; cy++) {
      const x = cx * S + 1, y = cy * S + 1, d = Math.hypot(x - WIN.x, y - WIN.y);
      if (d >= WIN.r && d < WIN.r + 4) for (let cz = 0; cz < 4; cz++) back.set(cx, cy, cz, d < WIN.r + 1.6 ? pick(C.brass, r()) : pick(C.woodDark, r()));
      if (d < WIN.r) {
        const mull = Math.abs(x - WIN.x) < 1.2 || Math.abs(y - WIN.y) < 1.2;
        if (mull) back.set(cx, cy, 1, pick(C.brassDark, r()));
        else {
          const mx = x - (WIN.x + 9), my = y - (WIN.y + 8), md = Math.hypot(mx, my);
          let col = pick(C.glass, r());
          if (md < 7) col = md < 5.5 && Math.hypot(mx + 2, my - 1) > 3.5 ? pick(C.moon, r()) : 0x4a5a98;
          else if (r() < 0.022) col = pick(C.star, r());
          glow.set(cx, cy, 0, col);
        }
      }
    }
  for (let cx = Math.floor((WIN.x - WIN.r - 2) / S); cx < (WIN.x + WIN.r + 2) / S; cx++) for (let cz = 0; cz < 8; cz++) back.set(cx, Math.floor((WIN.y - WIN.r - 2) / S), cz, cz > 5 ? pick(C.shelfDark, r()) : pick(C.shelf, r()));

  const SIDE = ROOM.side / S;
  for (const left of [true, false]) {
    for (let cz = 0; cz < 68; cz++) {
      const z = cz * S + 1, top = wallTop(z);
      for (let i = 0; i < SIDE; i++) {
        const cx = left ? i : RX * 2 - 1 - i, outer = i === 0;
        for (let cy = 0; cy < top; cy++) {
          const y = cy * S + 1, cap = cy >= top - 1;
          let col = outer ? pick(C.bark, r()) : shadeOf(C.wall, patch(z * 1.3, y * 1.7, 2));
          if (cap) col = outer ? pick(C.barkHi, r()) : Math.floor((i + cy * 0.2) % 2) ? pick(C.ring, r()) : pick(C.ringDark, r());
          if (cz >= 66) col = i === 0 ? pick(C.bark, r()) : (i + cy) % 3 === 0 ? pick(C.ringDark, r()) : pick(C.ring, r());
          sides.set(cx, cy, cz, col);
        }
      }
      if (cz >= 64) continue;
      const fx = left ? SIDE : RX * 2 - 1 - SIDE, fx2 = left ? SIDE + 1 : RX * 2 - 2 - SIDE;
      for (const ry of [0, 18, 36, 54, 72]) {
        const cy = ry / S;
        if (cy + 6 > top) break;
        sides.set(fx, cy, cz, pick(C.shelf, r()));
        sides.set(fx2, cy, cz, pick(C.shelfDark, r()));
      }
      if (cz % 18 === 6) for (let cy = 0; cy < top - 2; cy++) sides.set(fx, cy, cz, pick(C.shelf, r()));
    }
    for (const ry of [0, 18, 36, 54]) {
      let cz = 2;
      while (cz < 62) {
        const z = cz * S + 1, top = wallTop(z), base = ry / S + 1;
        const w = r() < 0.75 ? 1 : 2, hh = 4 + Math.floor(r() * 3), col = pick(C.books, r());
        if (base + hh + 1 > top || r() < 0.1 || cz % 18 === 6) {
          cz += w;
          continue;
        }
        const fx = left ? SIDE : RX * 2 - 1 - SIDE;
        for (let i = 0; i < w; i++) for (let j = 0; j < hh; j++) sides.set(fx, base + j, cz + i, j === hh - 2 && i === 0 && r() < 0.4 ? pick(C.gold, r()) : col);
        cz += w;
      }
    }
  }

  for (let cx = 2; cx < RX * 2 - 2; cx++) {
    if (r() < 0.45) continue;
    const len = 2 + Math.floor(r() * 8), top = H - 1 + Math.round(Math.sin(cx * 0.35) * 1.2 + Math.sin(cx * 0.11) * 1.6);
    if (Math.abs(cx * S - WIN.x) < WIN.r + 6 && top - len < (WIN.y + WIN.r) / S) continue;
    for (let j = 0; j < len; j++) {
      ivy.set(cx, top - j, 2, pick(C.ivy, r()));
      if (r() < 0.3) ivy.set(cx + (r() < 0.5 ? 1 : -1), top - j, 2, pick(C.leaf, r()));
    }
  }
  for (let i = 0; i < 9; i++) {
    const cx = 8 + i * 13 + Math.floor(r() * 3);
    if (Math.abs(cx * S - WIN.x) < WIN.r + 8) continue;
    const cy = H - 4 - Math.floor(r() * 3);
    back.set(cx, cy + 2, 2, pick(C.brassDark, r()));
    back.set(cx, cy + 1, 2, pick(C.brass, r()));
    glow.set(cx, cy, 2, [0xffc860, 0xffa060, 0xffe090][i % 3]);
  }

  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  const warm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1a0c06 });
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  glowMat.color.setScalar(1.15);
  const floorMesh = floor.mesh(lambert, { cast: false, trim: {} });
  const backMesh = back.mesh(warm, { cast: false, trim: {} });
  const sideMesh = sides.mesh(warm, { cast: true, trim: {} });
  const glowMesh = glow.mesh(glowMat, { cast: false, receive: false, trim: {} });
  const ivyMesh = ivy.mesh(windMaterial(0.05, 70), { cast: false, trim: {} });
  ivyMesh.receiveShadow = false;
  return { meshes: [floorMesh, backMesh, sideMesh, glowMesh, ivyMesh], glowMat, cells: floor.count + back.count + sides.count };
}

