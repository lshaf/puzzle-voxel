import * as THREE from "three";
import { pick, glowMat } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, DOME, CASTLE_BOX, inDome, inGrotto, inCorridor } from "./layout.js";
import { seaMaterial, facing } from "./sea.js";

const R = Math.round;

export function branchCoral(m, x, z, y0, h, cols, r) {
  const arms = 3 + Math.floor(r() * 3);
  for (let a = 0; a < arms; a++) {
    let px = x, pz = z, py = y0;
    const ang = r() * 6.28, lean = 0.25 + r() * 0.35, len = h * (0.6 + r() * 0.5);
    for (let i = 0; i < len; i++) {
      m.set(R(px), R(py), R(pz), pick(cols, r()));
      if (i < 2) m.set(R(px) + 1, R(py), R(pz), pick(cols, r()));
      py += 1;
      px += Math.cos(ang) * lean;
      pz += Math.sin(ang) * lean * 0.6;
      if (i > 2 && r() < 0.18) {
        let qx = px, qy = py, qz = pz;
        const b = ang + (r() - 0.5) * 2.4;
        for (let k = 0; k < 3 + r() * 4; k++) {
          qy += 1;
          qx += Math.cos(b) * 0.6;
          qz += Math.sin(b) * 0.4;
          m.set(R(qx), R(qy), R(qz), pick(cols, r()));
        }
      }
    }
    m.set(R(px), R(py), R(pz), cols[cols.length - 1]);
  }
}

export function fan(m, x, z, y0, w, h, cols, r) {
  for (let y = 0; y < 3; y++) m.set(x, y0 + y, z, cols[0]);
  for (let i = -w; i <= w; i++)
    for (let j = 0; j <= h; j++) {
      const e = (i * i) / (w * w) + ((j - h * 0.1) * (j - h * 0.1)) / (h * h);
      if (e > 1) continue;
      const rim = e > 0.78, vein = (i + j) % 3 === 0 || Math.abs(i) === Math.round(j * 0.4) || i === 0;
      if (!rim && !vein && r() > 0.25) continue;
      m.set(x + i, y0 + 3 + j, z + (Math.abs(i) > w * 0.6 ? 1 : 0), pick(cols, r()));
    }
}

export function brain(m, x, z, y0, rad, cols) {
  for (let i = -rad; i <= rad; i++)
    for (let k = -rad; k <= rad; k++)
      for (let j = 0; j <= rad; j++) {
        const d = Math.hypot(i, j * 1.25, k);
        if (d > rad + 0.3) continue;
        const g = Math.sin(i * 1.3 + Math.sin(k * 0.9) * 2) > 0.35;
        m.set(x + i, y0 + j, z + k, g ? cols[0] : cols[cols.length - 1]);
      }
}

export function tubes(m, x, z, y0, n, cols, r) {
  for (let t = 0; t < n; t++) {
    const tx = x + R((r() - 0.5) * 6), tz = z + R((r() - 0.5) * 4), th = 4 + Math.floor(r() * 8), c = pick(cols, r());
    for (let y = 0; y < th; y++)
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) if (y < th - 1 || (dx + dz) % 2 === 1) m.set(tx + dx, y0 + y, tz + dz, y === th - 1 ? 0xffe0c0 : c);
  }
}

export function table(m, x, z, y0, rad, h, cols, r) {
  for (let y = 0; y < h; y++) m.set(x, y0 + y, z, cols[0]);
  for (let i = -rad; i <= rad; i++)
    for (let k = -rad; k <= rad; k++) {
      const d = Math.hypot(i, k * 1.2);
      if (d > rad + r() * 0.6) continue;
      m.set(x + i, y0 + h, z + k, pick(cols, r()));
      if (d > rad - 1.2) m.set(x + i, y0 + h + 1, z + k, cols[cols.length - 1]);
    }
}

export function anemone(m, g, x, z, y0, col, tip, r) {
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) for (let y = 0; y < 2; y++) m.set(x + i, y0 + y, z + k, col);
  for (let i = -2; i <= 2; i++)
    for (let k = -2; k <= 2; k++) {
      if (Math.abs(i) + Math.abs(k) > 3 || r() < 0.3) continue;
      const th = 2 + Math.floor(r() * 3);
      for (let y = 0; y < th; y++) m.set(x + i, y0 + 2 + y, z + k, col);
      g.set(x + i, y0 + 2 + th, z + k, tip);
    }
}

export function rock(m, x, z, y0, rad, h, r) {
  for (let i = -rad; i <= rad; i++)
    for (let k = -rad; k <= rad; k++)
      for (let j = 0; j < h; j++) {
        const d = Math.hypot(i / rad, k / rad, j / h + 0.1 * Math.sin(i + k));
        if (d > 1 + r() * 0.15) continue;
        const topv = j >= h - 2 || d > 0.85 && j > h * 0.5;
        m.set(x + i, y0 + j, z + k, topv && r() < 0.6 ? pick(C.rockMoss, r()) : r() < 0.06 ? pick(C.coralPink, r()) : pick(C.rock, r()));
      }
}

export function kelp(s, x, z, y0, h, r) {
  let px = x;
  for (let y = 0; y < h; y++) {
    px += Math.sin(y * 0.35 + x) * 0.25;
    const c = y > h - 3 ? pick(C.kelpHi, r()) : pick(C.kelp, r());
    s.set(R(px), y0 + y, z, c);
    if (y > 2 && y % 3 === 0) {
      const side = (y / 3) % 2 ? 1 : -1;
      for (let k = 1; k <= 3; k++) s.set(R(px) + side * k, y0 + y + (k > 1 ? 1 : 0), z, k === 3 ? pick(C.kelpHi, r()) : c);
    }
    if (y % 5 === 2) s.set(R(px), y0 + y, z + 1, 0xd8c040);
  }
}

export function grass(s, x, z, y0, r, cols = C.grass) {
  const n = 4 + Math.floor(r() * 5);
  for (let b = 0; b < n; b++) {
    const bx = x + R((r() - 0.5) * 5), bz = z + R((r() - 0.5) * 3), bh = 3 + Math.floor(r() * 5);
    for (let y = 0; y < bh; y++) s.set(bx + (y > bh * 0.6 ? 1 : 0), y0 + y, bz, y === bh - 1 ? 0xa8e070 : pick(cols, r()));
  }
}

function star(m, x, z, y0, col) {
  m.set(x, y0, z, col);
  for (const [dx, dz] of [[1, 0], [2, 0], [-1, 0], [-2, 0], [0, 1], [0, -1], [0, -2], [1, 1], [-1, 1]]) m.set(x + dx, y0, z + dz, col);
}

function shell(m, x, z, y0, col) {
  for (let i = -1; i <= 1; i++) m.set(x + i, y0, z, col);
  m.set(x, y0 + 1, z, col);
  m.set(x, y0, z - 1, col);
}

function castle(m, g, gg, r) {
  const [x0, z0, x1, z1] = CASTLE_BOX;
  const wallH = (x, z) => 11 + R(Math.sin(x * 0.7) * 1.5 + Math.cos(z * 0.5) * 1.5);
  for (let x = x0; x <= x1; x++)
    for (let z = z0; z <= z1; z++) {
      const ex = Math.min(x - x0, x1 - x), ez = Math.min(z - z0, z1 - z), edge = Math.min(ex, ez);
      const grot = inGrotto(x + 0.5, z + 0.5), cor = inCorridor(x + 0.5, z + 0.5);
      const mouth = z > z1 - 4 && x >= 32 && x <= 40;
      const exit = x > x1 - 4 && z >= 27 && z <= 33;
      if (grot || cor) {
        m.set(x, 0, z, (x + z) % 3 ? pick(C.rockDark, r()) : 0x3a3456);
        continue;
      }
      const h = edge < 3 ? wallH(x, z) : 7 + R(r() * 2);
      for (let y = 0; y < h; y++) {
        if ((mouth || exit) && y < 6) continue;
        const band = (y + (x % 4 === 0 ? 1 : 0)) % 4 === 0;
        const c = y >= h - 1 ? (r() < 0.5 ? pick(C.coralPink, r()) : pick(C.coralPurple, r())) : band ? pick(C.coralPurple, r()) : r() < 0.1 ? pick(C.coralTeal, r()) : pick(C.coralPink, r());
        m.set(x, y, z, edge < 3 || y < 2 ? c : y === h - 1 ? pick(C.coralPurple, r()) : pick(C.rockDark, r()));
      }
    }
  for (const [tx, tz, th] of [[x0 + 3, z0 + 3, 24], [x1 - 3, z0 + 3, 21], [x0 + 3, z1 - 3, 18], [x1 - 4, z1 - 3, 26]]) {
    for (let y = 0; y < th; y++)
      for (let i = -3; i <= 3; i++)
        for (let k = -3; k <= 3; k++) {
          const rad = 3.2 - (y > th - 5 ? (y - th + 5) * 0.5 : 0);
          if (i * i + k * k > rad * rad) continue;
          const c = y % 5 === 0 ? pick(C.coralYellow, r()) : (i + y) % 3 === 0 ? pick(C.coralOrange, r()) : pick(C.coralPink, r());
          m.set(tx + i, y, tz + k, c);
        }
    g.set(tx, th, tz, 0xffe8f8);
    g.set(tx, th + 1, tz, 0xffd0f0);
    for (let w = 0; w < 4; w++) g.set(tx + (w % 2 ? 3 : -3), 6 + w * 4, tz + (w < 2 ? 3 : -3) + 1, 0xff9ad8);
  }
  for (let a = 0; a < 7; a++) {
    const ang = a / 7 * 6.28;
    gg.set(R(P.GROTTO[0] + Math.cos(ang) * 10), 1 + (a % 3), R(P.GROTTO[1] + Math.sin(ang) * 10), [0xff8ad8, 0x8ae8ff, 0xffe08a][a % 3]);
    gg.set(R(P.GROTTO[0] + Math.cos(ang) * 10), 2 + (a % 3), R(P.GROTTO[1] + Math.sin(ang) * 10), [0xffb0e8, 0xb0f4ff, 0xfff0b0][a % 3]);
  }
  for (let x = 31; x <= 41; x++) {
    m.set(x, 6, 50, pick(C.coralYellow, r()));
    m.set(x, 7, 50, pick(C.coralOrange, r()));
  }
  for (let z = 26; z <= 34; z++) m.set(46, 6, z, pick(C.coralYellow, r()));
}

function gate(m, g, r) {
  const [gx, gz] = P.GATE;
  for (const dz of [-7, 7])
    for (let y = 0; y < 15; y++)
      for (let i = -1; i <= 1; i++)
        for (let k = -1; k <= 1; k++) if (i * i + k * k <= 2) m.set(gx + i, y, gz + dz + k, y % 4 === 0 ? pick(C.coralYellow, r()) : pick(C.coralPink, r()));
  for (let k = -7; k <= 7; k++) {
    const y = 15 + R(Math.cos((k / 7) * 1.4) * 3);
    m.set(gx, y, gz + k, pick(C.coralPink, r()));
    m.set(gx, y + 1, gz + k, pick(C.coralOrange, r()));
    if (k % 3 === 0) g.set(gx + 1, y + 2, gz + k, 0xfff0e0);
  }
}

function port(m, g, r) {
  const [px, pz] = P.PORT;
  for (let a = 0; a < 28; a++) {
    const ang = (a / 28) * 6.28, x = R(px + Math.cos(ang) * 6), y = R(6 + Math.sin(ang) * 6);
    if (y < 0) continue;
    m.set(x, y, pz, a % 2 ? pick(C.shell, r()) : pick(C.shellPink, r()));
    if (a % 4 === 0) g.set(x, y, pz + 1, 0xbff4ff);
  }
}

function bed(m, r) {
  const [bx, bz] = P.BED;
  for (let i = -6; i <= 6; i++)
    for (let k = -4; k <= 4; k++)
      for (let y = 0; y < 3; y++) {
        if (Math.abs(i) === 6 && Math.abs(k) === 4) continue;
        const hole = y === 2 && (i * 3 + k * 5) % 7 === 0;
        if (hole) continue;
        m.set(bx + i, y, bz + k, y === 2 ? pick(C.sponge, r()) : pick(C.spongeDark, r()));
      }
}

function perch(m, r) {
  const [tx, tz] = P.TOCK;
  for (let y = 0; y < 11; y++)
    for (let i = -2; i <= 2; i++)
      for (let k = -2; k <= 2; k++) {
        const rad = y > 8 ? 2.6 : 1.6;
        if (i * i + k * k > rad * rad) continue;
        m.set(tx + i, y, tz + k, y > 8 ? (Math.sin(i * 1.3 + k) > 0.2 ? C.brain[0] : C.brain[2]) : pick(C.shell, r()));
      }
}

function rimShells(m, g, r) {
  const n = 46;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28, x = R(DOME.x + Math.cos(a) * DOME.r), z = R(DOME.z + Math.sin(a) * DOME.r);
    if (Math.abs(x - P.GATE[0]) < 3 && Math.abs(z - P.GATE[1]) < 9) continue;
    if (Math.abs(x - P.PORT[0]) < 7 && Math.abs(z - P.PORT[1]) < 3) continue;
    const c = i % 2 ? pick(C.shell, r()) : pick(C.shellPink, r());
    for (let k = -1; k <= 1; k++) m.set(x + k, 0, z, c);
    m.set(x, 1, z, c);
    if (i % 3 === 0) g.set(x, 2, z, i % 2 ? 0xfff4e8 : 0xffe0f0);
  }
}

const clear = (x, z, pad) => {
  const spots = [P.CLAM, P.SEESAW, P.PARK, P.DOCK, P.TURTLE_HOME, P.TANGLE, P.MOUTH, P.PUFFER, P.CHEST, P.SMALL_CLAM, P.GATE, P.WINDOW, P.PORT, [74, 30], [100, 30], [180, 90], [186, 80]];
  for (const [px, pz] of spots) if (Math.hypot(x - px, z - pz) < pad) return false;
  if (x > CASTLE_BOX[0] - 4 && x < CASTLE_BOX[2] + 4 && z > CASTLE_BOX[1] - 4 && z < CASTLE_BOX[3] + 6) return false;
  if (inDome(x, z, 8)) return false;
  return true;
};

export function buildReef(r, groundY) {
  const m = new Vox(1), s = new Vox(1), g = new Vox(1), gg = new Vox(1);
  const gy = (x, z) => R(groundY(x, z));
  castle(m, g, gg, r);
  gate(m, g, r);
  port(m, g, r);
  bed(m, r);
  perch(m, r);
  rimShells(m, g, r);

  const inner = [
    ["tubes", 46, 104], ["brain", 60, 138, 3], ["table", 120, 64, 5, 5], ["fan", 132, 80, 5, 9], ["anemone", 70, 120], ["anemone", 112, 140],
    ["tubes", 132, 136], ["brain", 104, 52, 3], ["fan", 66, 60, 4, 8], ["shell", 100, 120], ["star", 84, 132], ["shell", 76, 144], ["star", 138, 116],
  ];
  const outer = [
    ["branch", 176, 128, 14, C.coralPink], ["fan", 228, 140, 6, 12], ["brain", 166, 150, 4], ["table", 230, 116, 6, 7], ["tubes", 236, 86],
    ["branch", 222, 70, 16, C.coralOrange], ["fan", 176, 36, 7, 13], ["branch", 228, 28, 18, C.coralPurple], ["brain", 150, 18, 4], ["anemone", 214, 44],
    ["anemone", 190, 44], ["tubes", 120, 14], ["branch", 100, 12, 13, C.coralTeal], ["fan", 6, 92, 5, 10], ["branch", 10, 70, 15, C.coralPink],
    ["brain", 22, 116, 4], ["table", 8, 156, 5, 5], ["branch", 40, 152, 12, C.coralOrange], ["anemone", 30, 132], ["tubes", 160, 152], ["fan", 58, 12, 6, 11],
    ["anemone", 160, 66], ["brain", 236, 56, 3], ["branch", 4, 124, 11, C.coralYellow], ["rock", 156, 40, 5, 6], ["rock", 230, 150, 6, 5], ["rock", 4, 44, 5, 8],
    ["rock", 126, 152, 4, 4], ["rock", 238, 10, 7, 10], ["rock", 70, 6, 6, 7], ["anemone", 176, 104], ["anemone", 54, 152],
  ];
  for (const a of [0.55, 1.2, 2.05, 2.75, 3.6, 4.2, 5.0, 5.75]) {
    const x = R(DOME.x + Math.cos(a) * 47), z = R(DOME.z + Math.sin(a) * 47);
    if (Math.hypot(x - P.BED[0], z - P.BED[1]) < 12 || Math.hypot(x - P.TOCK[0], z - P.TOCK[1]) < 10 || Math.hypot(x - P.GATE_IN[0], z - P.GATE_IN[1]) < 10) continue;
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) m.set(x + i, 0, z + k, pick(C.shell, r()));
    for (let y = 1; y < 6; y++) m.set(x, y, z, y % 2 ? C.shellPink[0] : C.shell[1]);
    for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) if (i || k) m.set(x + i, 6, z + k, pick(C.gold, r()));
    for (const [i, j, k] of [[0, 7, 0], [1, 7, 0], [0, 7, 1], [1, 7, 1], [0, 8, 0], [1, 8, 1], [0, 8, 1], [1, 8, 0]]) g.set(x + i - (i ? 0 : 0), j, z + k - 1 + (k ? 0 : 1) - 0, [0xfff4ec, 0xffe8f4, 0xe8fbff][(i + k) % 3]);
  }
  for (const [bx, bz, n] of [[126, 70, 4], [74, 140, 4], [104, 138, 5], [134, 86, 3]]) {
    for (let a = 0; a < 18; a++) {
      const ang = (a / 18) * 6.28;
      m.set(R(bx + Math.cos(ang) * 6), 0, R(bz + Math.sin(ang) * 4.5), a % 2 ? C.shell[0] : pick(C.shellPink, r()));
    }
    for (let q = 0; q < n; q++) {
      const x = R(bx + (r() - 0.5) * 7), z = R(bz + (r() - 0.5) * 5), k = r();
      if (k < 0.4) branchCoral(m, x, z, 0, 4 + Math.floor(r() * 3), pick([C.coralPink, C.coralOrange, C.coralPurple, C.coralYellow], r()), r);
      else if (k < 0.7) brain(m, x, z, 0, 2, r() < 0.5 ? C.brain : C.coralYellow);
      else anemone(m, g, x, z, 0, pick([0xff7aa8, 0xffae5c], r()), pick([0xfff08a, 0xff9ad8], r()), r);
    }
  }
  const tips = [0xff9ad8, 0x9af0ff, 0xfff08a, 0xc4a0ff];
  let ti = 0;
  for (const [kind, x, z, a, b] of [...inner, ...outer]) {
    const y0 = gy(x, z);
    if (kind === "branch") branchCoral(m, x, z, y0, a, b, r);
    else if (kind === "fan") fan(m, x, z, y0, a, b, r() < 0.5 ? C.coralPurple : C.coralOrange, r);
    else if (kind === "brain") brain(m, x, z, y0, a, r() < 0.5 ? C.brain : C.coralYellow);
    else if (kind === "tubes") tubes(m, x, z, y0, 3 + Math.floor(r() * 3), r() < 0.5 ? C.tube : C.coralPurple, r);
    else if (kind === "table") table(m, x, z, y0, a, b, C.coralTeal, r);
    else if (kind === "anemone") anemone(m, g, x, z, y0, pick([0xff7aa8, 0x8a5ae0, 0xff9a4a], r()), tips[ti++ % tips.length], r);
    else if (kind === "rock") rock(m, x, z, y0, a, b, r);
    else if (kind === "shell") shell(m, x, z, y0, pick(C.shellPink, r()));
    else if (kind === "star") star(m, x, z, y0, pick([0xff8a4a, 0xff6a8a, 0xffc04a], r()));
  }

  for (const [x, z, h] of [[172, 14, 44], [180, 20, 38], [190, 12, 48], [200, 24, 34], [212, 16, 42], [224, 22, 36], [160, 28, 30], [140, 10, 36], [6, 82, 34], [14, 96, 40], [8, 108, 30], [52, 20, 26], [70, 18, 22], [62, 30, 18], [234, 100, 30], [236, 128, 26]])
    kelp(s, x, z, gy(x, z), h, r);
  for (let i = 0; i < 70; i++) {
    const x = R(4 + r() * 232), z = R(6 + r() * 150);
    if (!clear(x, z, 10)) continue;
    const y0 = gy(x, z), k = r();
    if (k < 0.5) grass(s, x, z, y0, r);
    else if (k < 0.62) shell(m, x, z, y0, pick(C.shell, r()));
    else if (k < 0.72) star(m, x, z, y0, pick([0xff8a4a, 0xff6a8a, 0xffc04a, 0xb87aff], r()));
    else if (k < 0.8) rock(m, x, z, y0, 2 + Math.floor(r() * 2), 3, r);
  }
  for (let i = 0; i < 16; i++) {
    const a = r() * 6.28, d = Math.sqrt(r()) * 14;
    grass(s, R(P.TURTLE_HOME[0] + Math.cos(a) * d * 1.3), R(P.TURTLE_HOME[1] + Math.sin(a) * d * 0.7), 0, r, i % 3 ? C.grass : C.kelp);
  }

  const solid = new THREE.Mesh(facing(m.geometry(0.07)), seaMaterial());
  solid.castShadow = true;
  solid.receiveShadow = true;
  const sway = new THREE.Mesh(facing(s.geometry(0.08)), seaMaterial({ sway: 0.055, base: 0 }));
  sway.castShadow = false;
  sway.receiveShadow = true;
  const glow = new THREE.Mesh(facing(g.geometry(0)), glowMat);
  glow.castShadow = false;
  const grottoMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  grottoMat.color.setScalar(0.12);
  const grotto = new THREE.Mesh(gg.geometry(0), grottoMat);
  grotto.castShadow = false;
  return { solid, sway, glow, grotto, grottoMat };
}
