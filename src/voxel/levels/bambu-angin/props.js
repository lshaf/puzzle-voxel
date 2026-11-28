import { pick } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { GATE, FLUTES, FLUTE_Z, LEDGE, LEDGE_H, P, POND } from "./layout.js";
import { topOf } from "./terrain.js";

function disc(m, cx, y, cz, rad, col) {
  for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) if (x * x + z * z <= rad * rad + 0.5) m.set(cx + x, y, cz + z, typeof col === "function" ? col(x, z) : col);
}

export function lantern(m, glow, x, z, r, lit = true) {
  const g = topOf(x, z);
  m.box(x - 3, g, z - 3, 7, 1, 7, (i, j, k) => pick(C.stoneDark, r()));
  m.box(x - 2, g + 1, z - 2, 5, 1, 5, () => pick(C.stone, r()));
  m.box(x - 1, g + 2, z - 1, 3, 4, 3, (i, j) => (j === 1 && r() < 0.4 ? pick(C.moss, r()) : pick(C.stone, r())));
  m.box(x - 3, g + 6, z - 3, 7, 1, 7, () => pick(C.stone, r()));
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 4; j++) for (let k = -2; k <= 2; k++) {
    if (Math.abs(i) !== 2 && Math.abs(k) !== 2) continue;
    const mid = Math.abs(i) === 2 ? Math.abs(k) <= 1 : Math.abs(i) <= 1;
    if (j > 0 && j < 3 && mid) glow.set(x + i, g + 7 + j, z + k, lit ? (j === 1 ? C.lanternHot : C.lantern) : C.lanternOff);
    else m.set(x + i, g + 7 + j, z + k, pick(C.stone, r()));
  }
  glow.box(x - 1, g + 7, z - 1, 3, 3, 3, lit ? C.lanternHot : C.lanternOff);
  for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) {
    const corner = Math.abs(i) === 4 && Math.abs(k) === 4;
    m.set(x + i, g + 11 + (corner ? 1 : 0), z + k, corner ? C.stone[2] : Math.abs(i) === 4 || Math.abs(k) === 4 ? C.stoneDark[0] : pick(C.stone, r()));
  }
  m.box(x - 2, g + 12, z - 2, 5, 1, 5, () => pick(C.stone, r()));
  m.box(x - 1, g + 13, z - 1, 3, 1, 3, C.stone[1]);
  m.set(x, g + 14, z, C.stone[2]);
  m.set(x, g + 15, z, C.stoneDark[1]);
  if (r() < 0.7) for (let i = 0; i < 5; i++) m.set(x - 4 + Math.floor(r() * 9), g + 11, z + 4, pick(C.moss, r()));
}

export function buildStatic(r) {
  const m = new Vox(1), glow = new Vox(1), sway = new Vox(1);
  const { x: gx, z: gz, cy, r: ir } = GATE;

  for (let x = 96; x <= 144; x++)
    for (let y = 8; y <= 44; y++) {
      const dx = x - gx, dy = y - cy, d = Math.hypot(dx, dy);
      if (d < ir) continue;
      for (let z = gz - 2; z <= gz + 1; z++) {
        let c;
        if (d < ir + 1.3) c = z === gz + 1 || z === gz - 2 ? C.tile[0] : C.tile[1];
        else if (d < ir + 2.2) c = C.lacquer[0];
        else if (x === 96 || x === 144) c = C.lacquerDark;
        else if (y < 11) c = pick(C.stoneDark, r());
        else c = r() < 0.05 ? C.plaster[1] : pick(C.plaster, r());
        if (z === gz + 1 && d > ir + 4 && d < ir + 5 && (Math.floor(Math.atan2(dy, dx) * 6) & 1)) c = C.jade[1];
        m.set(x, y, z, c);
      }
    }
  for (let x = 92; x <= 148; x++) {
    const lift = Math.max(0, Math.abs(x - gx) - 22) * 0.5;
    for (let z = gz - 5; z <= gz + 4; z++) {
      const k = Math.abs(z - (gz - 0.5));
      const y = Math.round(48 - k * 0.6 + lift);
      m.set(x, y, z, x % 2 ? C.tile[0] : C.tile[2]);
      m.set(x, y - 1, z, C.tile[1]);
    }
    m.set(x, 49 + Math.round(lift), gz - 1, C.tileHi);
    m.set(x, 49 + Math.round(lift), gz, C.tileHi);
  }
  for (const sx of [94, 146]) m.box(sx - 1, 8, gz - 3, 3, 38, 6, (i, j) => (j < 3 ? pick(C.stoneDark, r()) : C.lacquer[(j >> 2) & 1]));
  for (let x = 100; x <= 140; x++) m.set(x, GATE.beam, gz + 4, x % 6 === 0 ? C.bambooNodeOld : C.bambooOld[x & 1]);
  for (const x of [100, 140]) m.box(x, GATE.beam - 1, gz + 2, 1, 2, 2, C.woodDark);
  for (const bx of GATE.bells) m.set(bx, GATE.beam - 1, gz + 4, C.rope);

  for (let z = gz + 2; z < gz + 26; z++) for (let x = 108; x < 133; x++) if ((x + z) % 7 === 0 && z > gz + 3) m.set(x, 8, z, pick(C.pave, r()));

  const L = LEDGE;
  for (let x = L.x0 + 1; x < L.x1 - 1; x++) for (const yy of [12, 20]) m.set(x, LEDGE_H + yy, FLUTE_Z - 2, x % 7 === 0 ? C.bambooNodeOld : C.bambooOld[x & 1]);
  for (const x of [L.x0 + 1, L.x1 - 2]) m.box(x, LEDGE_H, FLUTE_Z - 2, 1, 24, 1, (i, j) => (j % 5 === 4 ? C.bambooNodeOld : C.bambooOld[0]));
  for (const f of FLUTES) for (const yy of [12, 20]) if (yy < f.h) {
    m.set(f.x, LEDGE_H + yy + 1, FLUTE_Z - 2, C.rope);
  }
  for (let i = 0; i < FLUTES.length; i++) {
    const f = FLUTES[i];
    disc(m, f.x, LEDGE_H, FLUTE_Z, 3, () => pick(C.stoneDark, r()));
    for (let k = -1; k <= 1; k++) glow.set(f.x + k, LEDGE_H, FLUTE_Z + 5, C.band[i]);
  }

  const [sx, sz] = P.SPOUT;
  for (let y = 0; y < 5; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x, z);
    if (d > 5.3) continue;
    if (y > 0 && d < 3.8) continue;
    m.set(sx + x, 4 + y, sz + z, y === 4 ? pick(C.stone, r()) : r() < 0.15 ? pick(C.moss, r()) : pick(C.stoneDark, r()));
  }
  disc(glow, sx, 7, sz, 3, (x, z) => ((x + z) & 1 ? 0x6ad6ec : 0x8ae4f4));
  m.box(sx, 8, 57, 2, 9, 2, (i, j) => (j % 4 === 3 ? C.bambooNode : C.bamboo[(i + j) & 1]));
  m.box(sx - 1, 16, 56, 4, 1, 4, C.bambooNode);
  for (let z = 59; z <= sz - 1; z++) {
    m.set(sx, 15, z, z % 5 === 0 ? C.bambooNode : C.bamboo[z & 1]);
    m.set(sx + 1, 15, z, C.bamboo[(z + 1) & 1]);
  }
  for (const zz of [64, 68]) {
    m.box(sx - 2, 4, zz, 1, 11, 1, C.bambooOld[0]);
    m.box(sx + 3, 4, zz, 1, 11, 1, C.bambooOld[1]);
    m.box(sx - 2, 14, zz, 6, 1, 1, C.rope);
  }

  const [cx, cz] = P.CHIMES;
  for (const x of [cx - 7, cx + 7]) m.box(x, 0, cz, 2, 30, 2, (i, j) => (j % 6 === 5 ? C.bambooNode : C.bamboo[(i + j) & 1]));
  for (let x = cx - 8; x <= cx + 9; x++) m.set(x, 30, cz, x % 4 === 0 ? C.bambooNode : C.bamboo[x & 1]);

  lantern(m, glow, ...P.TOCK, r, true);
  {
    const [hx, hz, hy] = P.BIRD_HOME;
    m.box(hx + 7, 4, hz - 2, 2, 24, 2, (i, j) => (j % 5 === 4 ? C.bambooNode : C.bamboo[(i + j) & 1]));
    for (let x = hx - 5; x <= hx + 7; x++) m.set(x, hy - 2 + Math.round((x - hx) * 0.08), hz, x % 4 === 0 ? C.bambooNodeOld : C.bambooOld[x & 1]);
    for (const [x, y] of [[hx - 5, hy - 1], [hx - 4, hy], [hx - 6, hy - 2]]) m.set(x, y, hz + 1, pick(C.leaf, r()));
  }
  const [bx, bz] = P.CAT_STONE;
  for (let x = -8; x <= 8; x++) for (let z = -6; z <= 6; z++) {
    if ((x / 8.6) ** 2 + (z / 6.6) ** 2 > 1) continue;
    m.set(bx + x, 0, bz + z, pick(C.rockWarm, r()));
    if ((x / 7.5) ** 2 + (z / 5.5) ** 2 < 1) m.set(bx + x, 1, bz + z, (x + z) % 5 === 0 ? C.moss[0] : pick(C.rockWarm, r()));
  }

  for (let i = 0; i < 70; i++) {
    const a = (i / 70) * Math.PI * 2, k = 1.08 + r() * 0.08;
    const x = Math.round(POND.x + Math.cos(a) * POND.rx * k), z = Math.round(POND.z + Math.sin(a) * POND.rz * k);
    if (x > 64 && x < 76 && Math.abs(z - 137) < 4) continue;
    const big = r() < 0.25;
    m.box(x, 0, z, big ? 3 : 2, big ? 2 : 1, big ? 3 : 2, () => (r() < 0.25 ? pick(C.moss, r()) : pick(C.rock, r())));
  }
  for (const [x, z, s] of [[148, 128, 3], [76, 124, 2], [150, 146, 2]]) m.box(x, 0, z, s + 1, s, s, () => (r() < 0.3 ? pick(C.moss, r()) : pick(C.rock, r())));
  for (const [x, z] of [[136, 135], [143, 140], [139, 132]]) m.box(x, 2, z, 2, 1 + Math.floor(r() * 2), 2, () => pick(C.rockWarm, r()));

  for (const [x, z, a] of [[78, 132, 0.4], [146, 152, 2.1], [102, 152, 1.2], [150, 122, 4]]) {
    for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) {
      if (i * i + k * k > 10) continue;
      const ang = Math.atan2(k, i) - a;
      if (Math.abs(Math.atan2(Math.sin(ang), Math.cos(ang))) < 0.35) continue;
      m.set(x + i, -1, z + k, i * i + k * k > 6 ? C.padEdge : pick(C.pad, r()));
    }
  }
  for (const [x, z] of [[72, 128], [74, 148], [152, 132], [146, 120], [90, 120]]) {
    for (let k = 0; k < 4; k++) {
      const ox = Math.round((r() - 0.5) * 4), oz = Math.round((r() - 0.5) * 3), h = 6 + Math.floor(r() * 6);
      for (let y = 0; y < h; y++) sway.set(x + ox, -1 + y, z + oz, y === h - 1 ? C.grassHi[0] : pick(C.leaf, r()));
      if (r() < 0.6) {
        sway.set(x + ox, h - 1, z + oz, C.soil[0]);
        sway.set(x + ox, h - 2, z + oz, C.soil[1]);
      }
    }
  }

  const blossomAt = (x, z, h, rad) => {
    const g = topOf(x, z);
    for (let y = 0; y < h; y++) m.set(x + (y > h * 0.6 ? Math.round(Math.sin(y) * 1) : 0), g + y, z, C.woodDark);
    for (const [ox, oz] of [[-4, 0], [4, 1], [0, -3]]) for (let k = 0; k < 4; k++) m.set(x + Math.round((ox * k) / 4), g + h - 3 + Math.round(k * 0.6), z + Math.round((oz * k) / 4), C.wood[0]);
    for (let i = -rad; i <= rad; i++) for (let j = -3; j <= 3; j++) for (let k = -rad; k <= rad; k++) {
      const d = (i * i + k * k) / (rad * rad) + (j * j) / 9;
      if (d > 1 || r() < 0.3) continue;
      sway.set(x + i, g + h + j, z + k, r() < 0.12 ? C.white : pick(C.blossom, r()));
    }
  };
  blossomAt(64, 46, 20, 7);
  blossomAt(182, 46, 18, 6);
  blossomAt(214, 120, 14, 5);

  for (let i = 0; i < 46; i++) {
    const x = 8 + r() * 224, z = 40 + r() * 116;
    const g = topOf(x, z);
    if (g < 0 || (x > 96 && x < 146 && z < 62) || (x > 26 && x < 112 && z > 68 && z < 98)) continue;
    if (Math.hypot(x - P.SPOUT[0], z - P.SPOUT[1]) < 10 || Math.hypot(x - P.CAT_STONE[0], z - P.CAT_STONE[1]) < 12) continue;
    const kind = r();
    if (kind < 0.35) {
      const col = pick([0xffb4cc, 0xffffff, 0xd8b4ff, 0xffe07a], r());
      for (let k = 0; k < 3; k++) {
        const ox = Math.round((r() - 0.5) * 4), oz = Math.round((r() - 0.5) * 4);
        sway.set(Math.round(x) + ox, g, Math.round(z) + oz, pick(C.leaf, r()));
        sway.set(Math.round(x) + ox, g + 1, Math.round(z) + oz, col);
      }
    } else if (kind < 0.7) {
      for (let k = 0; k < 5; k++) {
        const ox = Math.round((r() - 0.5) * 3), oz = Math.round((r() - 0.5) * 3), h = 1 + Math.floor(r() * 3);
        for (let y = 0; y < h; y++) sway.set(Math.round(x) + ox, g + y, Math.round(z) + oz, y === h - 1 ? pick(C.grassHi, r()) : pick(C.grass, r()));
      }
    } else if (kind < 0.85) m.box(Math.round(x), g, Math.round(z), 2 + Math.floor(r() * 2), 1 + Math.floor(r() * 2), 2, () => (r() < 0.3 ? pick(C.moss, r()) : pick(C.rock, r())));
  }
  return { m, glow, sway };
}

export function buildLanternLight(x, z, r) {
  const m = new Vox(1), glow = new Vox(1);
  lantern(m, glow, x, z, r, true);
  return { m, glow };
}

export function buildFlute(i, r) {
  const f = FLUTES[i], m = new Vox(1);
  for (let y = 0; y < f.h; y++)
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++) {
        const node = y % 7 === 6;
        if (Math.abs(x) === 2 && Math.abs(z) === 2) continue;
        if (y >= f.h - 3 && z > 0 && z >= f.h - y - 1) continue;
        let c = node ? C.fluteNode : pick(C.flute, r());
        if (y >= f.h - 8 && y <= f.h - 6) c = C.band[i];
        if (z === 2 && x === 0 && (y === 5 || y === 10 || y === 15) && y < f.h - 9) c = C.fluteHole;
        if (z === 2 && Math.abs(x) === 1 && node) c = C.fluteNode;
        m.set(x, y, z, c);
      }
  for (let y = f.h - 3; y < f.h; y++) m.set(0, y, 0, C.fluteHole);
  m.set(0, f.h - 4, 2, C.fluteHole);
  return m;
}

export function splitFlute(model, cut) {
  const stub = new Vox(1), top = new Vox(1);
  model.each((x, y, z, c) => {
    const jag = y === cut && (x + z) % 2 === 0;
    if (y < cut || jag) stub.set(x, y, z, c);
    else top.set(x, y - cut, z, c);
  });
  return { stub, top };
}

export function buildSprout(r) {
  const m = new Vox(1);
  disc(m, 0, 0, 0, 2, () => pick(C.soil, r()));
  for (let y = 1; y < 6; y++) m.box(0, y, 0, 1, 1, 1, y === 5 ? C.leafHi[0] : C.bamboo[y & 1]);
  for (const [x, y, z] of [[1, 3, 0], [2, 4, 0], [-1, 4, 0], [-2, 5, 1], [0, 5, 1]]) m.set(x, y, z, pick(C.leaf, r()));
  return m;
}

export function buildDoor(side, r) {
  const m = new Vox(1), ir = GATE.r;
  for (let x = 0; x < ir; x++)
    for (let y = -ir; y <= ir; y++) {
      const dx = side > 0 ? x - ir + 0.5 : -(x - ir + 0.5);
      if (Math.hypot(dx, y) > ir - 0.3) continue;
      for (let z = 0; z < 2; z++) {
        const lx = side > 0 ? x : -x - 1;
        const rim = Math.hypot(dx, y) > ir - 1.6 || x === ir - 1;
        m.set(lx, y + GATE.cy - 8, z - 1, rim ? C.lacquer[1] : (x % 3 === 0 ? C.woodDark : pick(C.wood, r())));
      }
    }
  const kx = side > 0 ? ir - 3 : -ir + 2;
  m.set(kx, GATE.cy - 8, 1, C.bronze[2]);
  m.set(kx, GATE.cy - 9, 1, C.bronze[1]);
  return m;
}

export function buildBar(r) {
  const m = new Vox(1);
  for (let x = 0; x < 30; x++) for (let k = 0; k < 2; k++) m.set(x, k, 0, x % 6 === 5 ? C.woodDark : pick(C.wood, r()));
  m.box(-1, -1, -1, 2, 4, 2, C.bronzeDark);
  return m;
}

export function buildPeg() {
  const m = new Vox(1);
  m.box(0, 0, 0, 1, 1, 4, C.woodDark);
  m.box(-1, -1, 3, 3, 3, 1, C.bronze[0]);
  return m;
}

export function buildPedal(r) {
  const m = new Vox(1);
  m.box(-4, 0, -4, 9, 2, 9, (i, j, k) => (j === 1 && (i + k) % 4 === 0 ? C.jade[0] : pick(C.stone, r())));
  m.box(-1, 2, -1, 3, 1, 3, C.jade[2]);
  return m;
}

export function buildBell(r, jade = false) {
  const m = new Vox(1);
  const body = jade ? C.jade : C.bronze, dark = jade ? C.jadeDark : C.bronzeDark;
  m.set(0, 0, 0, C.rope);
  for (let y = 1; y <= 5; y++) {
    const rad = y < 2 ? 1 : 2;
    for (let x = -rad; x <= rad; x++) for (let z = -rad; z <= rad; z++) {
      if (Math.abs(x) === rad && Math.abs(z) === rad && rad > 1) continue;
      m.set(x, -y, z, y === 5 ? dark : y === 3 ? body[2] : pick(body, r()));
    }
  }
  m.set(0, -6, 0, dark);
  m.box(0, -9, 0, 1, 3, 1, C.rope);
  m.box(-1, -11, 0, 3, 2, 1, C.lacquer[0]);
  return m;
}

export function buildVine(r) {
  const m = new Vox(1);
  for (let x = -6; x <= 6; x++) {
    const y = Math.round(Math.sin(x * 0.9) * 1.2);
    m.set(x, y, 0, pick(C.vine, r()));
    if (r() < 0.5) m.set(x, y + 1, 1, pick(C.vine, r()));
  }
  for (let y = 0; y > -9; y--) {
    const x = Math.round(Math.sin(y * 0.8) * 2.4);
    m.set(x, y, 1, pick(C.vine, r()));
    if (y % 3 === 0) m.set(x + 1, y, 2, pick(C.vineFlower, r()));
  }
  for (const [x, y] of [[-5, 1], [-2, -1], [3, 1], [5, -1]]) {
    m.set(x, y, 1, C.vineFlower[0]);
    m.set(x, y + 1, 1, C.lotusCore);
  }
  return m;
}

export function buildBranch(r) {
  const m = new Vox(1);
  for (let i = 0; i < 9; i++) m.set(i, Math.round(i * 0.3), 0, C.bambooNodeOld);
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, x = 2 + r() * 8, y = 2 + r() * 3;
    for (let k = 0; k < 3; k++) m.set(Math.round(x + Math.cos(a) * k), Math.round(y - k * 0.5), Math.round(Math.sin(a) * k), k === 2 ? pick(C.leafHi, r()) : pick(C.leaf, r()));
  }
  for (const [x, y] of [[4, 4], [7, 5]]) m.set(x, y, 1, C.blossom[0]);
  return m;
}

export function buildPad(r, flower = false) {
  const m = new Vox(1);
  for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) {
    const d = i * i + k * k;
    if (d > 18) continue;
    if (i > 0 && Math.abs(k) <= Math.max(0, i - 2) * 0.5) continue;
    m.set(i, 0, k, d > 12 ? C.padEdge : d < 2 ? C.pad[2] : pick(C.pad, r()));
  }
  if (flower) {
    for (const [x, z] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1]]) m.set(x - 1, 1, z, pick(C.lotus, r()));
    m.set(-1, 2, 0, C.lotusCore);
    for (const [x, z] of [[-2, 0], [0, 0], [-1, -1], [-1, 1]]) m.set(x, 2, z, C.lotus[1]);
  }
  return m;
}

export function buildBud(r) {
  const m = new Vox(1);
  for (let y = 0; y < 4; y++) m.set(0, y, 0, C.leaf[1]);
  m.box(-1, 4, -1, 3, 2, 3, (i, j) => (j === 1 ? C.lotus[0] : C.lotus[2]));
  m.set(0, 6, 0, C.lotus[1]);
  for (const [x, z] of [[2, 1], [-2, 0], [1, -2]]) m.set(x, 0, z, C.pad[0]);
  return m;
}

export function buildChimeTubes(r) {
  const m = new Vox(1);
  for (let i = 0; i < 5; i++) {
    const x = -6 + i * 3, len = 8 + ((i * 3) % 5);
    m.set(x, 0, 0, C.rope);
    m.set(x, -1, 0, C.rope);
    for (let y = 2; y < 2 + len; y++) m.set(x, -y, 0, y === 2 + len - 1 ? C.bambooNode : C.bamboo[(y + i) & 1]);
  }
  m.box(-1, -16, 0, 3, 1, 1, C.wood[0]);
  m.box(0, -15, 0, 1, 1, 1, C.rope);
  return m;
}
