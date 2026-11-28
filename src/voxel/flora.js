import * as THREE from "three";
import { VoxelModel } from "./mesher.js";
import { glowMat, wind, cullHidden } from "./world.js";

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const patch = (x, z, k = 1) => (Math.sin(x * 0.11 * k + z * 0.03) + Math.sin(z * 0.13 * k - x * 0.05) + Math.sin((x + z) * 0.07 * k)) / 3;
const shadeOf = (arr, v) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor((v + 1) / 2 * arr.length)))];
const pick = (arr, v) => arr[Math.floor(v * arr.length) % arr.length];

const C = {
  stem: [0x356a3e, 0x3f7a42, 0x4f8a4a],
  leaf: [0x3f7a42, 0x4f8a4a, 0x5a9a52, 0x63a85a],
  lit: 0x8cc860, pale: 0xb8e09a, dark: 0x2f5a3a,
  cattail: [0x5a3420, 0x6b3f26, 0x7a4a2c],
  pad: [0x3f8a48, 0x4f9a52, 0x5aa85a], padRim: 0x2f6a3a, padVein: 0x6fb862,
  stone: [0x7a6c80, 0x8a7c8e, 0x968aa0], moss: [0x4f8a4a, 0x5a9a52, 0x63a85a, 0x8cc860],
  rock: [0x4e4256, 0x5e4e62, 0x6e5e72], cream: 0xf2dfbc, creamDark: 0xd8bf94,
  teal: [0x3fbfb4, 0x6fe8dc, 0xa8fff0, 0xe6fffb], lilac: [0x9a7ae0, 0xbca0ff, 0xdcc8ff, 0xf6eeff],
  pollen: 0xfff3a0, spark: 0xd8fff8,
};

const ROUND = [[28, 36, 22], [78, 56, 14], [196, 40, 40], [206, 128, 22]];
const BOXES = [[36, 105, 98, 141], [104, 86, 156, 110], [180, 60, 230, 95], [60, 95, 115, 140]];

const clearOf = (taken) => (x, z, r) =>
  ROUND.concat(taken).every(([cx, cz, cr]) => Math.hypot(x - cx, z - cz) >= cr + r) &&
  BOXES.every(([x0, z0, x1, z1]) => Math.hypot(x - Math.max(x0, Math.min(x1, x)), z - Math.max(z0, Math.min(z1, z))) >= r);

const land = (x, z) => {
  const cx = Math.floor(x / 2), cz = Math.floor(z / 2), ex = Math.min(cx, 119 - cx), ez = Math.min(cz, 79 - cz);
  if (ex < 0 || ez < 0 || (cx >= 60 && cx < 70)) return false;
  return !(ex + ez < 6 || Math.hypot(Math.max(0, 6 - ex), Math.max(0, 6 - ez)) > 6.5);
};

class Model extends VoxelModel {
  constructor(size = 1) {
    super(size);
    this.tone = 0;
    this.phases = new Map();
  }

  set(x, y, z, color) {
    super.set(x, y, z, color);
    const k = this.key(x, y, z);
    if (color === null || color === undefined) this.phases.delete(k);
    else this.phases.set(k, this.tone);
  }

  build(jitter = 0.06) {
    const g = this.geometry(jitter), p = g.attributes.position.array, n = g.attributes.normal.array, s = this.size;
    const ph = new Float32Array(p.length / 3);
    for (let q = 0; q < ph.length; q += 4) {
      const c = [0, 1, 2].map((a) => Math.floor(((p[q * 3 + a] + p[q * 3 + 3 + a] + p[q * 3 + 6 + a] + p[q * 3 + 9 + a]) / 4 - n[q * 3 + a] * s * 0.5) / s));
      ph.fill(this.phases.get(this.key(...c)) ?? 0, q, q + 4);
    }
    g.setAttribute("aPhase", new THREE.BufferAttribute(ph, 1));
    return g;
  }
}

function floraMat({ glow = false, k = 0, base = 0, bob = 0, lo = 1, hi = 1, speed = 1.4 }) {
  const m = glow ? glowMat.clone() : new THREE.MeshLambertMaterial({ vertexColors: true });
  const f = (v) => v.toFixed(3);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = "uniform float uTime;\nattribute float aPhase;\nvarying float vGlow;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float h = max(0.0, position.y - ${f(base)});
      transformed.x += sin(uTime * 1.7 + position.x * 0.09 + position.z * 0.05) * h * ${f(k)};
      transformed.z += cos(uTime * 1.3 + position.z * 0.08) * h * ${f(k * 0.6)};
      transformed.y += sin(uTime * 1.1 + aPhase) * ${f(bob)};
      vGlow = mix(${f(lo)}, ${f(hi)}, 0.5 + 0.5 * sin(uTime * ${f(speed)} + aPhase));`,
    );
    sh.fragmentShader = "varying float vGlow;\n" + sh.fragmentShader.replace(
      "#include <color_fragment>",
      "#include <color_fragment>\n      diffuseColor.rgb *= vGlow;",
    );
  };
  const key = `flora-${glow}-${k}-${base}-${bob}-${lo}-${hi}-${speed}`;
  m.customProgramCacheKey = () => key;
  return m;
}

function reedClump(m, r, x0, z0, ground) {
  const n = 3 + Math.floor(r() * 4), wet = ground < 0 ? 5 : 0;
  for (let i = 0; i < n; i++) {
    const x = Math.round(x0 + (r() - 0.5) * 4), z = Math.round(z0 + (r() - 0.5) * 4), tail = r() < 0.4;
    const h = (tail ? 5 + Math.floor(r() * 5) : 6 + Math.floor(r() * 6)) + wet, lx = (r() - 0.5) * 3, lz = (r() - 0.5) * 3;
    for (let y = 0; y < h; y++) {
      const k = (y / h) ** 2;
      m.set(x + Math.round(lx * k), ground + y, z + Math.round(lz * k), y > h - 3 && !tail ? C.lit : shadeOf(C.stem, patch(x * 3, z * 3 + y * 2)));
    }
    if (tail) {
      const tx = x + Math.round(lx), tz = z + Math.round(lz), ty = ground + h;
      m.box(tx, ty, tz, 2, 3, 2, (i2, j, k2) => shadeOf(C.cattail, patch(tx * 5 + i2 * 3, tz * 5 + j * 4 + k2)));
      m.set(tx, ty + 3, tz, C.stem[2]);
    }
  }
  const blades = 2 + Math.floor(r() * 2);
  for (let b = 0; b < blades; b++) {
    const a = r() * Math.PI * 2, len = 5 + Math.floor(r() * 3), x = Math.round(x0), z = Math.round(z0);
    for (let s = 0; s < len; s++) {
      const out = (s * s) / 10;
      m.set(x + Math.round(Math.cos(a) * out), ground + wet + s, z + Math.round(Math.sin(a) * out), s === len - 1 ? C.lit : pick(C.leaf, r()));
    }
  }
}

function reeds(m, r, clear, pads) {
  for (const [landX, wetX] of [[117, 122], [143, 138]]) {
    for (let z = 8 + r() * 4; z < 152; z += 9 + r() * 6) {
      if (z > 80 && z < 116) continue;
      const wet = r() < 0.3 && pads.every(([px, pz, pr]) => Math.hypot(wetX - px, z - pz) > pr + 4);
      const x = wet ? wetX + (r() - 0.5) * 2 : landX + (r() - 0.5) * 3;
      if (!wet && (!clear(x, z, 2) || !land(x, z))) continue;
      if (wet && !clear(x, z, 0)) continue;
      reedClump(m, r, x, z, wet ? -6 : 0);
    }
  }
}

function lilyPads(pads, glow, r, list) {
  list.forEach(([cx, cz, rad, bloom], i) => {
    pads.tone = glow.tone = i * 1.9;
    const notch = r() * Math.PI * 2;
    for (let x = -6; x <= 6; x++)
      for (let z = -6; z <= 6; z++) {
        const d = Math.hypot(x, z);
        if (d > rad + 0.3) continue;
        const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - notch), Math.cos(Math.atan2(z, x) - notch)));
        if (diff < 0.42 && d > 0.8) continue;
        const vein = Math.abs(Math.PI - diff) < 0.2 && d > 1;
        pads.set(cx + x, -4, cz + z, d > rad - 0.7 ? C.padRim : vein ? C.padVein : shadeOf(C.pad, patch((cx + x) * 4, (cz + z) * 4)));
      }
    if (!bloom) return;
    const fx = cx + Math.round(Math.cos(notch + Math.PI) * 1.4), fz = cz + Math.round(Math.sin(notch + Math.PI) * 1.4);
    const [petal, inner] = bloom;
    glow.box(fx - 1, -3, fz - 1, 3, 1, 3, petal);
    for (const [dx, dz] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) glow.set(fx + dx, -3, fz + dz, petal);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) glow.set(fx + dx, -2, fz + dz, inner);
    glow.set(fx, -2, fz, C.pollen);
    glow.set(fx, -1, fz, 0xffffff);
  });
}

function fairyRing(still, glow, r, cx, cz, rad, hues, t0) {
  const n = 10 + Math.floor(r() * 3);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + (r() - 0.5) * 0.25, rr = rad + (r() - 0.5) * 1.6;
    const x = Math.round(cx + Math.cos(a) * rr), z = Math.round(cz + Math.sin(a) * rr);
    const big = r() < 0.4, h = 2 + Math.floor(r() * 2) + (big ? 2 : 0), [base, light, spot] = hues[i % hues.length];
    glow.tone = t0 + i * 0.7;
    still.box(x, 0, z, 1, h, 1, (i2, j) => (j === 0 ? C.creamDark : C.cream));
    if (big) {
      for (let dx = -2; dx <= 2; dx++)
        for (let dz = -2; dz <= 2; dz++) if (Math.abs(dx) + Math.abs(dz) < 4) glow.set(x + dx, h, z + dz, Math.abs(dx) === 2 || Math.abs(dz) === 2 ? base : light);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (Math.abs(dx) + Math.abs(dz) < 2) glow.set(x + dx, h + 1, z + dz, light);
      glow.set(x + 1, h + 1, z, spot);
      glow.set(x - 2, h, z + 1, spot);
      glow.set(x + 1, h, z - 2, spot);
    } else {
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) glow.set(x + dx, h, z + dz, dx || dz ? base : light);
      glow.set(x, h + 1, z, spot);
    }
    if (r() < 0.5) {
      const bx = x + (r() < 0.5 ? 2 : -2), bz = z + (r() < 0.5 ? 1 : -1);
      still.set(bx, 0, bz, C.cream);
      glow.set(bx, 1, bz, light);
    }
    const sa = a + Math.PI / n, sx = Math.round(cx + Math.cos(sa) * rad), sz = Math.round(cz + Math.sin(sa) * rad);
    glow.set(sx, 0, sz, spot);
  }
}

function bellFlowers(sway, glow, r, cx, cz, palette, t0) {
  const stalks = 3 + Math.floor(r() * 2);
  for (let s = 0; s < stalks; s++) {
    const a = (s / stalks) * Math.PI * 2 + r(), d = 1 + r() * 1.5, h = 7 + Math.floor(r() * 4);
    const x0 = Math.round(cx + Math.cos(a) * d), z0 = Math.round(cz + Math.sin(a) * d), ca = Math.cos(a), sa = Math.sin(a);
    for (let y = 0; y < h; y++) {
      const k = (y / h) ** 2 * 1.5;
      sway.set(x0 + Math.round(ca * k), y, z0 + Math.round(sa * k), shadeOf(C.stem, patch(x0 * 3, y * 4)));
    }
    const tx = x0 + ca * 1.5, tz = z0 + sa * 1.5, rise = [1, 1, 1, 0, 0, -1];
    rise.forEach((dy, j) => {
      const px = Math.round(tx + ca * (j + 1)), pz = Math.round(tz + sa * (j + 1)), py = h - 1 + dy;
      sway.set(px, py, pz, C.stem[2]);
      if (j !== 1 && j !== 4) return;
      const [top, mid, rim] = palette[(s + j) % palette.length];
      glow.tone = t0 + s * 1.3 + j * 0.45;
      glow.set(px, py - 1, pz, top);
      for (const [dx, dz] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) glow.set(px + dx, py - 2, pz + dz, mid);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (dx || dz) glow.set(px + dx, py - 3, pz + dz, rim);
      glow.set(px, py - 4, pz, C.pollen);
    });
    for (let b = 0; b < 2; b++) {
      const la = a + (b ? 1.3 : -1.3);
      for (let i = 0; i < 5; i++) sway.set(x0 + Math.round(Math.cos(la) * i * 0.8), Math.round(i * 0.9 - (i * i) / 10), z0 + Math.round(Math.sin(la) * i * 0.8), i > 3 ? C.lit : pick(C.leaf, r()));
    }
  }
}

function crystals(still, glow, r, cx, cz) {
  for (let x = -6; x <= 6; x++)
    for (let z = -6; z <= 6; z++) {
      const d = Math.hypot(x, z), edge = 4.6 + patch((cx + x) * 3, (cz + z) * 3) * 1.2;
      if (d > edge) continue;
      still.set(cx + x, 0, cz + z, shadeOf(C.rock, patch((cx + x) * 5, cz + z)));
      if (d < edge - 1.8) still.set(cx + x, 1, cz + z, shadeOf(C.rock, patch(cx + x, (cz + z) * 5)));
      if (d > edge - 1 && r() < 0.35) still.set(cx + x, 1, cz + z, pick(C.moss, r()));
    }
  const prisms = [[0, 0, 12, 2, C.teal], [3, 1, 8, 2, C.lilac], [-3, 1, 7, 1, C.teal], [1, -3, 9, 1, C.lilac], [-2, -2, 5, 2, C.teal], [3, -2, 4, 1, C.teal], [-3, 3, 5, 1, C.lilac], [1, 3, 4, 1, C.lilac]];
  prisms.forEach(([dx, dz, h, w, cols], i) => {
    glow.tone = i * 1.1;
    const lx = dx * 0.08 + (r() - 0.5) * 0.12, lz = dz * 0.08 + (r() - 0.5) * 0.12;
    for (let y = 1; y <= h; y++) {
      const cw = y > h - 2 ? 1 : w, t = y / h;
      glow.box(cx + dx + Math.round(lx * y), y, cz + dz + Math.round(lz * y), cw, 1, cw, shadeOf(cols, t * 2 - 1));
    }
  });
}

function steppingStones(still, glow, r, a, b) {
  const ctrl = [b[0] - 8, a[1] + 2], n = 8;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, u = 1 - t;
    const px = Math.round(u * u * a[0] + 2 * u * t * ctrl[0] + t * t * b[0] + (r() - 0.5) * 2);
    const pz = Math.round(u * u * a[1] + 2 * u * t * ctrl[1] + t * t * b[1] + (r() - 0.5) * 2);
    const rx = 2.4 + r() * 1.2, rz = 1.8 + r() * 1, rot = r() * Math.PI, cr = Math.cos(rot), sr = Math.sin(rot);
    glow.tone = i * 0.9;
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const ex = (x * cr + z * sr) / rx, ez = (-x * sr + z * cr) / rz, e = ex * ex + ez * ez;
        if (e > 1) continue;
        const wx = px + x, wz = pz + z, mossy = e > 0.55 && patch(wx * 4, wz * 4) > -0.1;
        still.set(wx, 0, wz, mossy ? pick(C.moss, r()) : shadeOf(C.stone, patch(wx * 3, wz * 3)));
        if (mossy && e > 0.75 && r() < 0.3) still.set(wx, 1, wz, pick(C.moss, r()));
        else if (mossy && r() < 0.06) glow.set(wx, 1, wz, C.spark);
      }
  }
}

function clover(m, r, cx, cz, leaves) {
  const h = 5 + Math.floor(r() * 4), top = h;
  for (let y = 0; y < h; y++) m.set(cx + Math.round(Math.sin(y * 0.35) * 0.7), y, cz, shadeOf(C.stem, patch(cx * 3, y * 5)));
  const off = r() * Math.PI * 2;
  for (let l = 0; l < leaves; l++) {
    const a = off + (l / leaves) * Math.PI * 2, lobes = [-0.42, 0.42].map((o) => [Math.cos(a + o) * 3.4, Math.sin(a + o) * 3.4]);
    for (let x = -8; x <= 8; x++)
      for (let z = -8; z <= 8; z++) {
        const d = Math.hypot(x, z), ang = Math.abs(Math.atan2(Math.sin(Math.atan2(z, x) - a), Math.cos(Math.atan2(z, x) - a)));
        const inLobe = lobes.some(([lx, lz]) => Math.hypot(x - lx, z - lz) <= 2.6) || (ang < 0.55 && d < 3.4);
        if (!inLobe || d < 0.5) continue;
        const color = d > 2 && d < 2.9 ? C.pale : d > 4.6 ? C.leaf[0] : shadeOf(C.leaf, patch((cx + x) * 3, (cz + z) * 3));
        m.set(cx + x, top - (d > 4.8 ? 1 : 0), cz + z, color);
      }
  }
}

function cloverPatch(m, r, cx, cz, lucky) {
  clover(m, r, cx, cz, lucky ? 4 : 3);
  for (let i = 0; i < 2; i++) {
    let a = r() * Math.PI * 2, x = 0, z = 0;
    for (let tries = 0; tries < 8; tries++, a += Math.PI / 4) {
      x = Math.round(cx + Math.cos(a) * 4.5);
      z = Math.round(cz + Math.sin(a) * 4.5);
      if (land(x, z)) break;
    }
    if (land(x, z)) clover(m, r, x, z, 3);
  }
}

function fern(m, r, cx, cz) {
  const fronds = 7 + Math.floor(r() * 3), off = r() * Math.PI * 2;
  for (let f = 0; f < fronds; f++) {
    const a = off + (f / fronds) * Math.PI * 2 + (r() - 0.5) * 0.4, L = 9 + Math.floor(r() * 4), lift = 5 + r() * 3;
    const ca = Math.cos(a), sa = Math.sin(a), qx = -sa, qz = ca;
    for (let s = 0; s <= L; s += 0.7) {
      const t = s / L, px = cx + ca * s, pz = cz + sa * s, py = Math.max(0, Math.round(1 + lift * 4 * t * (1 - t) - t * 2));
      m.set(Math.round(px), py, Math.round(pz), C.stem[1]);
      const len = Math.round(3.4 * Math.pow(Math.sin(t * Math.PI), 0.7));
      for (let k = 1; k <= len; k++)
        for (const side of [-1, 1]) {
          const x = Math.round(px + qx * k * side + ca * k * 0.35), z = Math.round(pz + qz * k * side + sa * k * 0.35);
          m.set(x, Math.max(0, py - (k > 2 ? 1 : 0)), z, k === len ? C.lit : shadeOf(C.leaf, patch(x * 4, z * 4 + f)));
        }
    }
  }
  for (const [dx, dy, dz] of [[0, 0, 0], [0, 1, 0], [0, 2, 0], [1, 3, 0], [1, 3, 1], [0, 3, 1], [0, 2, 1]]) m.set(cx + dx, dy, cz + dz, C.lit);
}

/**
 * @param {THREE.Scene} scene
 * @param {{ points?: Record<string, number[]> }} world
 * @returns {(dt: number, t: number) => void}
 */
export function addFlora(scene, world) {
  const root = new THREE.Group();
  root.name = "flora";
  scene.add(root);
  const r = rng(4242), pts = world?.points ?? {};
  const HOUSE = pts.HOUSE ?? [196, 40], SPROUT = pts.SPROUT ?? [112, 96];

  const sway = new Model(1), still = new Model(1), pads = new Model(1);
  const glowSway = new Model(1), glowStill = new Model(1), glowBob = new Model(1);
  const taken = [], clear = clearOf(taken);
  const place = (x, z, rad, fn) => {
    if (!clear(x, z, rad)) return false;
    taken.push([x, z, rad]);
    fn();
    return true;
  };

  const rings = [[60, 20, 9], [172, 144, 8]];
  const ringHues = [
    [[0x5fe0d0, 0xa8fff0, 0xffffff], [0xb48cff, 0xe0ccff, 0xffffff], [0xff8ac8, 0xffc8e8, 0xffffff]],
    [[0xffc860, 0xffe8a0, 0xffffff], [0xff8ac8, 0xffc8e8, 0xfff6e8], [0x7ab0ff, 0xc0dcff, 0xffffff]],
  ];
  rings.forEach(([x, z, rad], i) => place(x, z, rad + 2, () => fairyRing(still, glowStill, r, x, z, rad, ringHues[i], 10 + i * 20)));

  const crystalAt = [12, 146];
  place(...crystalAt, 6, () => crystals(still, glowStill, r, ...crystalAt));

  const bellPalettes = [
    [[0x7aa8ff, 0xb8d4ff, 0xeef4ff], [0xa88cff, 0xd4c4ff, 0xf6eeff]],
    [[0xff8ac8, 0xffc0e0, 0xfff0f8], [0xa88cff, 0xd4c4ff, 0xf6eeff]],
    [[0x5fe0d0, 0xa8fff0, 0xeafffb], [0x7aa8ff, 0xb8d4ff, 0xeef4ff]],
  ];
  [[150, 18], [14, 72], [30, 152], [230, 150]].forEach(([x, z], i) =>
    place(x, z, 5, () => bellFlowers(sway, glowSway, r, x, z, bellPalettes[i % bellPalettes.length], 40 + i * 7)));

  [[100, 12], [12, 120], [148, 152]].forEach(([x, z]) => place(x, z, 12, () => fern(sway, r, x, z)));
  [[8, 9, false], [10, 96, false], [100, 152, true], [234, 108, false]].forEach(([x, z, lucky]) => place(x, z, 10, () => cloverPatch(sway, r, x, z, lucky)));

  const lilies = [
    [126, 16, 4, [0xff9ad0, 0xffd0ec]], [134, 29, 3], [125, 46, 3.5], [135, 61, 3.5], [125, 74, 3],
    [133, 122, 4.5, [0xc8a8ff, 0xf0e4ff]], [126, 136, 3.5], [135, 148, 3],
  ];
  lilyPads(pads, glowBob, r, lilies);
  reeds(sway, r, clear, lilies);

  steppingStones(still, glowStill, r, [SPROUT[0] + 42, SPROUT[1] + 1], [HOUSE[0], HOUSE[1] + 24]);

  const solid = (model, mat) => {
    const m = new THREE.Mesh(cullHidden(model.build()), mat);
    m.receiveShadow = true;
    return m;
  };
  const lit = (model, mat) => new THREE.Mesh(cullHidden(model.build(0)), mat);
  const swayK = 0.05, padY = -0.5;

  root.add(solid(sway, floraMat({ k: swayK })));
  root.add(solid(still, floraMat({})));
  const padMesh = solid(pads, floraMat({ bob: 0.22 }));
  padMesh.position.y = padY;
  root.add(padMesh);
  root.add(lit(glowSway, floraMat({ glow: true, k: swayK, lo: 0.74, hi: 1.08, speed: 1.3 })));
  root.add(lit(glowStill, floraMat({ glow: true, lo: 0.7, hi: 1.1, speed: 1.6 })));
  const bobGlow = lit(glowBob, floraMat({ glow: true, bob: 0.22, lo: 0.75, hi: 1.08, speed: 1.2 }));
  bobGlow.position.y = padY;
  root.add(bobGlow);

  const sources = [[...rings[0], 0], [...rings[1], 0], [crystalAt[0], crystalAt[1], 4]];
  const moteColors = [0xa8fff0, 0xe0ccff, 0xffc8e8, 0xfff3a0].map((c) => new THREE.Color(c));
  const MOTES = 30, motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), new THREE.MeshBasicMaterial({ color: 0xffffff }), MOTES);
  motes.frustumCulled = false;
  const moteData = Array.from({ length: MOTES }, (_, i) => {
    const [sx, sz, rad, inner] = sources[i % sources.length];
    motes.setColorAt(i, moteColors[i % moteColors.length]);
    return { sx, sz, rad: inner ? 1 + r() * inner : rad * (0.3 + r() * 0.8), p: r(), speed: 0.12 + r() * 0.1, spin: (r() - 0.5) * 3, h: 12 + r() * 10 };
  });
  motes.instanceColor.needsUpdate = true;
  root.add(motes);
  const dummy = new THREE.Object3D();

  return function update(dt, t) {
    wind.value = t;
    for (let i = 0; i < MOTES; i++) {
      const u = moteData[i], age = (t * u.speed + u.p) % 1, ang = u.p * Math.PI * 2 + age * u.spin;
      dummy.position.set(u.sx + Math.cos(ang) * u.rad, 1 + age * u.h, u.sz + Math.sin(ang) * u.rad);
      dummy.rotation.set(t * 1.3 + i, t * 0.9 + i, 0);
      dummy.scale.setScalar(Math.max(0.001, Math.sin(age * Math.PI)));
      dummy.updateMatrix();
      motes.setMatrixAt(i, dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
  };
}
