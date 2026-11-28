import { VoxelModel, pick, patch, shadeOf } from "../../kit.js";
import { C } from "./palette.js";
import { icicle } from "./ground.js";

const X0 = -20, X1 = 19, Z0 = -13, Z1 = 12, H = 20;
export const CHIMNEY = [11, 42, -7];

const roofY = (z) => H + Math.round((15.5 - Math.abs(z + 0.5)) * 0.78);

export function buildCottage(r) {
  const m = new VoxelModel(1), glow = new VoxelModel(1), ice = new VoxelModel(1);
  const logColor = (y, a) => {
    const sub = (y - 2) % 3;
    return sub === 0 ? C.log[1] : sub === 2 ? C.log[2] : patch(a * 3, y * 5) > 0.5 ? C.log[2] : C.log[0];
  };
  for (let x = X0; x <= X1; x++)
    for (let z = Z0; z <= Z1; z++) {
      const wall = x <= X0 + 1 || x >= X1 - 1 || z <= Z0 + 1 || z >= Z1 - 1;
      if (!wall) continue;
      for (let y = 0; y < 2; y++) m.set(x, y, z, pick(C.stone, r()));
      for (let y = 2; y < H; y++) m.set(x, y, z, logColor(y, x + z));
    }
  for (let y = 2; y < H; y++) {
    const row = Math.floor((y - 2) / 3), sub = (y - 2) % 3, endC = sub === 1 ? C.logRing : C.logEnd;
    if (row % 2 === 0)
      for (const z of [Z0, Z0 + 1, Z1 - 1, Z1]) {
        m.set(X0 - 1, y, z, logColor(y, z));
        m.set(X0 - 2, y, z, endC);
        m.set(X1 + 1, y, z, logColor(y, z));
        m.set(X1 + 2, y, z, endC);
      }
    else
      for (const x of [X0, X0 + 1, X1 - 1, X1]) {
        m.set(x, y, Z0 - 1, logColor(y, x));
        m.set(x, y, Z0 - 2, endC);
        m.set(x, y, Z1 + 1, logColor(y, x));
        m.set(x, y, Z1 + 2, endC);
      }
  }

  const frontWindow = (x0) => {
    for (let x = x0; x < x0 + 6; x++)
      for (let y = 8; y < 14; y++) {
        m.set(x, y, Z1, null);
        if (x === x0 + 2 || y === 10) m.set(x, y, Z1 - 1, C.woodDark);
        else {
          m.set(x, y, Z1 - 1, null);
          glow.set(x, y, Z1 - 1, y > 11 ? 0xffd890 : C.warm);
        }
      }
    for (let x = x0 - 1; x <= x0 + 6; x++) {
      m.set(x, 7, Z1 + 1, C.woodLight);
      m.set(x, 7, Z1 + 2, C.woodLight);
      m.set(x, 14, Z1 + 1, C.woodDark);
      if (x >= x0 && x < x0 + 6) {
        m.set(x, 8, Z1 + 1, pick(C.snow, r()));
        if (r() < 0.6) m.set(x, 8, Z1 + 2, C.snow[2]);
      }
    }
    for (let y = 7; y <= 14; y++) {
      m.set(x0 - 1, y, Z1 + 1, C.woodDark);
      m.set(x0 + 6, y, Z1 + 1, C.woodDark);
    }
    for (let y = 8; y < 14; y++)
      for (const sx of [x0 - 3, x0 - 2, x0 + 7, x0 + 8]) m.set(sx, y, Z1 + 1, (y === 10 || y === 11) && (sx === x0 - 2 || sx === x0 + 7) ? C.redDark : C.red);
    m.set(x0 - 3, 14, Z1 + 1, C.snow[2]);
    m.set(x0 + 8, 14, Z1 + 1, C.snow[2]);
  };
  frontWindow(-16);
  frontWindow(9);

  for (let z = -4; z < 2; z++)
    for (let y = 8; y < 14; y++) {
      m.set(X1, y, z, null);
      if (z === -2 || y === 10) m.set(X1 - 1, y, z, C.woodDark);
      else {
        m.set(X1 - 1, y, z, null);
        glow.set(X1 - 1, y, z, C.warm);
      }
    }
  for (let z = -5; z <= 2; z++) {
    m.set(X1 + 1, 7, z, C.woodLight);
    m.set(X1 + 1, 14, z, C.woodDark);
    if (z > -5 && z < 2) m.set(X1 + 1, 8, z, C.snow[1]);
  }
  for (let y = 7; y <= 14; y++) {
    m.set(X1 + 1, y, -5, C.woodDark);
    m.set(X1 + 1, y, 2, C.woodDark);
  }

  for (let x = -3; x <= 2; x++)
    for (let y = 2; y <= 14; y++) {
      m.set(x, y, Z1, null);
      if (y === 14 && (x === -3 || x === 2)) m.set(x, y, Z1 - 1, logColor(y, x));
      else m.set(x, y, Z1 - 1, (x + 3) % 2 ? C.wood : 0x7a4c2e);
    }
  for (let y = 2; y <= 15; y++) {
    m.set(-4, y, Z1 + 1, C.woodDark);
    m.set(3, y, Z1 + 1, C.woodDark);
  }
  for (let x = -4; x <= 3; x++) m.set(x, 15, Z1 + 1, C.woodDark);
  m.set(1, 8, Z1, 0xe8b04a);
  for (let a = 0; a < 20; a++) {
    const ang = (a / 20) * Math.PI * 2, x = Math.round(-0.5 + Math.cos(ang) * 2.2), y = Math.round(11 + Math.sin(ang) * 2.2);
    m.set(x, y, Z1, a % 5 === 0 ? C.berry : pick(C.holly, r()));
  }
  m.set(-1, 9, Z1 + 1, C.red);
  m.set(0, 9, Z1 + 1, C.red);
  m.set(-1, 8, Z1 + 1, C.redDark);
  m.set(0, 8, Z1 + 1, C.redDark);

  for (let x = -7; x <= 6; x++)
    for (let z = Z1 + 1; z <= Z1 + 4; z++) {
      m.set(x, 0, z, C.woodDark);
      m.set(x, 1, z, z === Z1 + 4 || (x + z) % 5 === 0 ? C.woodDark : x % 2 ? C.wood : C.woodLight);
      if ((x < -5 || x > 4) && r() < 0.7) m.set(x, 2, z, pick(C.snow, r()));
    }

  for (let y = 12; y <= 16; y++) m.set(5, y, Z1 + 1, y === 16 ? C.woodDark : null);
  m.set(5, 16, Z1 + 1, C.woodDark);
  m.set(5, 16, Z1 + 2, C.woodDark);
  for (let y = 12; y <= 15; y++)
    for (const [x, z] of [[4, Z1 + 2], [6, Z1 + 2], [4, Z1 + 4], [6, Z1 + 4]]) m.set(x, y, z, C.metal[2]);
  for (let y = 12; y <= 15; y += 3) for (let x = 4; x <= 6; x++) for (let z = Z1 + 2; z <= Z1 + 4; z++) m.set(x, y, z, C.metal[1]);
  glow.set(5, 13, Z1 + 3, 0xffd890);
  glow.set(5, 14, Z1 + 3, C.amber);
  m.set(5, 16, Z1 + 3, C.metal[0]);

  for (let x = X0 - 3; x <= X1 + 3; x++)
    for (let z = Z0 - 3; z <= Z1 + 3; z++) {
      const yb = roofY(z), eave = z === Z0 - 3 || z === Z1 + 3;
      m.set(x, yb, z, eave ? C.woodDark : pick(C.roof, r()));
      m.set(x, yb + 1, z, (z & 1) ? C.roof[0] : C.roof[1]);
      const deep = 1 + (patch(x * 2.2, z * 1.7) > -0.2 ? 1 : 0) + (patch(x * 0.9 + 9, z * 2) > 0.55 ? 1 : 0);
      for (let k = 0; k < deep; k++) m.set(x, yb + 2 + k, z, k === deep - 1 && r() < 0.2 ? C.snow[3] : pick(C.snow, r()));
      if (eave && r() < 0.55) m.set(x, yb + 1, z + (z > 0 ? 1 : -1), C.snow[1]);
      if (z === Z1 + 3 && r() < 0.45) icicle(ice, x, yb - 1, z, 2 + Math.floor(r() * 5), 0.3);
    }
  for (const x of [X0, X0 + 1, X1 - 1, X1])
    for (let z = Z0; z <= Z1; z++)
      for (let y = H; y < roofY(z); y++) m.set(x, y, z, (z & 1) ? C.wood : C.woodLight);
  for (let z = -4; z <= 3; z++)
    for (let y = 22; y <= 29; y++) {
      const d = Math.hypot(z + 0.5, y - 25.5);
      if (d <= 2.4) {
        m.set(X1, y, z, null);
        m.set(X1 - 1, y, z, null);
        glow.set(X1 - 1, y, z, C.warm);
      } else if (d <= 3.3) m.set(X1 + 1, y, z, C.woodDark);
    }

  const [chx, chy, chz] = CHIMNEY;
  for (let y = 14; y <= chy - 1; y++)
    for (let x = chx - 2; x <= chx + 2; x++)
      for (let z = chz - 2; z <= chz + 2; z++) {
        const rim = y >= chy - 3, inner = Math.abs(x - chx) <= 1 && Math.abs(z - chz) <= 1;
        if (rim && inner) {
          if (y === chy - 3) m.set(x, y, z, C.dark);
          continue;
        }
        m.set(x, y, z, rim ? C.stone[0] : (x + y * 2 + z) % 4 === 0 ? C.stone[2] : pick(C.stone, r()));
      }
  for (let x = chx - 2; x <= chx + 2; x++)
    for (let z = chz - 2; z <= chz + 2; z++) if ((Math.abs(x - chx) === 2 || Math.abs(z - chz) === 2) && r() < 0.6) m.set(x, chy, z, C.snow[2]);

  for (let x = X0 - 9; x <= X0 - 4; x++)
    for (let z = -2; z <= 10; z++)
      for (let y = 0; y <= 8; y++) {
        const front = z === 10, lx = (x - (X0 - 9)) % 2, ly = y % 2;
        m.set(x, y, z, front ? (lx === 0 && ly === 0 ? C.logRing : C.logEnd) : pick(C.log, r()));
      }
  for (let x = X0 - 9; x <= X0 - 4; x++) for (let z = -2; z <= 10; z++) m.set(x, 9, z, pick(C.snow, r()));

  for (let x = X0 - 2; x <= X1 + 2; x++) {
    if (x > -9 && x < 8) continue;
    const h = patch(x * 1.4, 3) > 0 ? 2 : 1;
    for (let y = 0; y < h; y++) m.set(x, y, Z1 + 3, pick(C.snow, r()));
    m.set(x, 0, Z1 + 4, C.snow[1]);
  }
  for (let z = Z0; z <= Z1; z++) if (r() < 0.8) m.set(X1 + 3, 0, z, pick(C.snow, r()));

  return { m, glow, ice };
}

export function buildSwitch(r) {
  const base = new VoxelModel(1), lever = new VoxelModel(1), lamp = new VoxelModel(1);
  for (let y = 0; y < 26; y++) {
    const w = y < 11 ? 2 : 1;
    for (let x = 0; x < w; x++) for (let z = 0; z < w; z++) base.set(x - 1, y, z - 1, (y + x) % 5 === 0 ? C.woodDark : C.wood);
  }
  for (let x = -3; x <= 2; x++) for (let y = 10; y <= 13; y++) for (let z = -2; z <= 1; z++) base.set(x, y, z, x === -3 || x === 2 || y === 13 ? C.redDark : C.red);
  base.box(-3, 14, -2, 6, 1, 4, () => pick(C.snow, r()));
  for (let x = -2; x <= 1; x++) base.set(x, 26, -1, C.woodDark);
  base.set(-2, 25, -1, C.metal[0]);
  base.set(1, 25, -1, C.metal[0]);
  base.set(-1, 9, 0, C.snow[2]);
  lever.box(0, 0, 0, 1, 3, 1, C.metal[1]);
  lever.set(0, 3, 0, 0xf2d27c);
  lamp.set(0, 0, 0, 0xffd890);
  return { base, lever, lamp };
}
