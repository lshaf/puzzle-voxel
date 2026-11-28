import * as THREE from "three";
import { VoxelModel } from "../mesher.js";
import { skinMerge } from "../skin.js";

const S = 0.6, E = 0.3, F = 0.4, T = 0.5, EAR = 0.5;
const C = {
  grey: 0x9a8c84, lit: 0xc4b8ae, dark: 0x6e625c, belly: 0xefe4d8, cream: 0xf7efe6,
  pink: 0xf2a0a8, pinkLit: 0xffc8ce, pinkDeep: 0xe58593, blush: 0xf78d9e,
  blue: 0x4a7ad8, blueLit: 0x6c96ea, blueDark: 0x2f55a8,
  ink: 0x1c1424, white: 0xffffff, whisker: 0xfdf8f2, mouth: 0x6a4450,
};
const BODY = { cy: 3.4, ry: 3.4, rx: 3.3, rz: 4.4, cz: -1.8 };
const HEAD = { cy: 7.0, cz: 1.8, rx: 3.7, ry: 3.3, rz: 3.1 };
const SNOUT = { cy: 5.5, cz: 4.5, rx: 1.5, ry: 1.2, rz: 2.1 };
const BODY_PIVOT = [0, 0, 1.2], NECK = [0, 4.6, 0.8], NOSE = [0, 5.8, 6.0];
const EYE_ROW = 28, EYE_COL = { "-1": -9, "1": 3 };
const TAIL_Z = -5.5, TAIL_Y = 2.0, TAIL_LEN = 4, TAIL_REST = [-0.5, 0.3, 0.12, 0.12, 0.1];

const sq = (v) => v * v;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (p, edge) => clamp(Math.min(p / edge, (1 - p) / edge), 0, 1);

const EYES = {
  open: [
    ".kkkk.",
    "kwwkkk",
    "kwwkkk",
    "kkkkkk",
    "kkkkkk",
    "kkkkwk",
    "kkkkkk",
    ".kkkk.",
  ],
  blink: [
    "......",
    "......",
    "......",
    "......",
    "k....k",
    ".kkkk.",
    "......",
    "......",
  ],
  happy: [
    "......",
    "......",
    "..kk..",
    ".k..k.",
    "k....k",
    "......",
    "......",
    "......",
  ],
  determined: [
    "......",
    "......",
    ".....k",
    "...kkk",
    ".kkkkk",
    "kkwwkk",
    "kkkkkk",
    ".kkkk.",
  ],
};

function bodyNorm(x, y, z) {
  const yn = (y - BODY.cy) / BODY.ry, w = 1 - 0.18 * yn, cz = BODY.cz + 0.5 * yn;
  return [x / (BODY.rx * w), yn, (z - cz) / (BODY.rz * w)];
}

function inBody(x, y, z) {
  const [a, b, c] = bodyNorm(x, y, z);
  return y > 0.05 && a * a + b * b + c * c <= 1;
}

function headVal(x, y, z) {
  return sq(x / HEAD.rx) + sq((y - HEAD.cy) / HEAD.ry) + sq((z - HEAD.cz) / HEAD.rz);
}

function snoutVal(x, y, z) {
  return sq(x / SNOUT.rx) + sq((y - SNOUT.cy) / SNOUT.ry) + sq((z - SNOUT.cz) / SNOUT.rz);
}

function inHead(x, y, z) {
  return headVal(x, y, z) <= 1 || snoutVal(x, y, z) <= 1;
}

function fill(m, [x0, x1, y0, y1, z0, z1], color) {
  const s = m.size;
  for (let i = Math.floor(x0 / s); i <= Math.ceil(x1 / s); i++)
    for (let j = Math.floor(y0 / s); j <= Math.ceil(y1 / s); j++)
      for (let k = Math.floor(z0 / s); k <= Math.ceil(z1 / s); k++) {
        const c = color((i + 0.5) * s, (j + 0.5) * s, (k + 0.5) * s);
        if (c !== null && c !== undefined) m.set(i, j, k, c);
      }
}

function line(m, a, b, color) {
  const s = m.size, n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (s * 0.25));
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    m.set(Math.floor((a[0] + (b[0] - a[0]) * u) / s), Math.floor((a[1] + (b[1] - a[1]) * u) / s), Math.floor((a[2] + (b[2] - a[2]) * u) / s), color);
  }
}

function surface(model, x, y) {
  const i = Math.floor(x / model.size), j = Math.floor(y / model.size);
  for (let k = 30; k > -30; k--) if (model.has(i, j, k)) return (k + 1) * model.size;
  return null;
}

function stick(m, base, i, j, color, depth = 2) {
  const top = surface(base, (i + 0.5) * m.size, (j + 0.5) * m.size);
  if (top === null) return;
  const kf = Math.ceil((top + 0.04) / m.size);
  for (let d = 1; d <= depth; d++) m.set(i, j, kf - d, color);
}

function piece(model, pivot, parent, shift = [0, 0, 0], shadow = true) {
  const mesh = model.mesh();
  mesh.castShadow = shadow;
  mesh.position.set(shift[0] - pivot[0], shift[1] - pivot[1], shift[2] - pivot[2]);
  const g = new THREE.Group();
  g.add(mesh);
  g.userData.pivot = pivot;
  const base = parent?.userData.pivot ?? [0, 0, 0];
  g.position.set(pivot[0] - base[0], pivot[1] - base[1], pivot[2] - base[2]);
  parent?.add(g);
  return g;
}

function turnToward(group, dx, dz, dt, speed = 10) {
  if (Math.hypot(dx, dz) < 0.01) return;
  const target = Math.atan2(dx, dz);
  let d = target - group.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  group.rotation.y += d * Math.min(1, dt * speed);
}

function buildBody() {
  const m = new VoxelModel(S);
  fill(m, [-4.5, 4.5, 0, 7.2, -7, 3], (x, y, z) => {
    if (!inBody(x, y, z)) return null;
    const [a, b, c] = bodyNorm(x, y, z);
    if (c > 0.5 && Math.abs(a) < 0.62 && b < 0.45 && b > -0.85) return C.belly;
    if (b > 0.72) return C.lit;
    if (b > 0.35 && c < -0.55) return C.lit;
    if (b < -0.8) return C.dark;
    return C.grey;
  });
  return m;
}

function buildHead() {
  const m = new VoxelModel(S);
  const cheek = (x, y, z) => [-1, 1].some((sx) => sq(x - sx * 2.55) + sq(y - 5.9) + sq(z - 3.8) < 0.8);
  fill(m, [-4.2, 4.2, 3.2, 10.8, -1.8, 6.8], (x, y, z) => {
    const h = headVal(x, y, z), sn = snoutVal(x, y, z);
    if (h > 1 && sn > 1) return null;
    if (sn <= 1) return y > 5.8 ? C.lit : C.belly;
    if (cheek(x, y, z)) return C.blush;
    if (y > 9.3) return C.lit;
    if ((y - HEAD.cy) / HEAD.ry < -0.58 && z > 1.2) return C.belly;
    return C.grey;
  });
  return m;
}

function buildEyes(head, rows, mirror) {
  const m = new VoxelModel(E);
  for (const sx of [-1, 1]) {
    rows.forEach((row, r) => {
      [...row].forEach((ch, c) => {
        const col = mirror && sx < 0 ? row.length - 1 - c : c;
        if (ch === ".") return;
        stick(m, head, EYE_COL[sx] + col, EYE_ROW - r, ch === "w" ? C.white : C.ink);
      });
    });
  }
  return m;
}

function buildNose(head) {
  const m = new VoxelModel(E);
  const nose = [[20, "lxxx"], [19, ".xx."]], smile = [[17, "k..k"], [16, ".kk."]];
  for (const [j, row] of [...nose, ...smile])
    [...row].forEach((ch, c) => {
      if (ch === ".") return;
      stick(m, head, c - 2, j, ch === "l" ? C.pinkLit : ch === "x" ? C.pink : C.mouth);
    });
  for (const sx of [-1, 1]) {
    line(m, [sx * 1.0, 5.85, 5.5], [sx * 3.8, 6.4, 4.9], C.whisker);
    line(m, [sx * 1.0, 5.5, 5.5], [sx * 3.8, 5.1, 5.1], C.whisker);
  }
  return m;
}

function buildEar(sx) {
  const m = new VoxelModel(EAR), cx = sx * 3.0, cy = 8.9;
  fill(m, [cx - 2.6, cx + 2.6, cy - 2.6, cy + 2.6, 0.0, 0.9], (x, y, z) => {
    const r = Math.hypot(x - cx, y - cy);
    if (r > 2.35) return null;
    if (z < 0.5) return C.grey;
    if (r < 0.75) return C.pinkDeep;
    if (r < 1.55) return C.pink;
    return y - cy > 1.1 ? C.lit : C.grey;
  });
  return m;
}

function buildArm(sx) {
  const m = new VoxelModel(F), sh = [sx * 1.9, 4.5, 1.4], wr = [sx * 1.35, 3.7, 2.9], hand = [sx * 1.25, 3.6, 3.3];
  const seg = (p) => {
    const ab = wr.map((v, i) => v - sh[i]), ap = p.map((v, i) => v - sh[i]);
    const u = clamp((ap[0] * ab[0] + ap[1] * ab[1] + ap[2] * ab[2]) / (ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2), 0, 1);
    return Math.hypot(ap[0] - ab[0] * u, ap[1] - ab[1] * u, ap[2] - ab[2] * u);
  };
  fill(m, [-3.2, 3.2, 2.6, 5.4, 0.6, 4.2], (x, y, z) => {
    if (x * sx < 0) return null;
    if (Math.hypot(x - hand[0], y - hand[1], z - hand[2]) <= 0.52) return C.pink;
    if (seg([x, y, z]) <= 0.55) return C.grey;
    return null;
  });
  return m;
}

function buildFoot(sx) {
  const m = new VoxelModel(F), cx = sx * 1.45;
  fill(m, [cx - 1, cx + 1, 0, 1, 0.4, 2.8], (x, y, z) => {
    const v = sq((x - cx) / 0.78) + sq((y - 0.4) / 0.42) + sq((z - 1.6) / 1.1);
    if (v > 1) return null;
    return y < 0.2 ? C.pinkDeep : z > 2.3 ? C.pinkLit : C.pink;
  });
  return m;
}

function slabY(z) {
  return 5.0 - 0.45 * (z - 0.3);
}

function knotPoint(angle) {
  let last = null;
  for (let r = 0; r < 7; r += 0.05) {
    const x = r * Math.sin(angle), z = -0.5 + r * Math.cos(angle), y = slabY(z);
    if (inBody(x, y, z) || inHead(x, y, z)) last = [x, y, z];
    else if (last) break;
  }
  return [last[0] + Math.sin(angle) * 0.3, last[1], last[2] + Math.cos(angle) * 0.3];
}

function buildScarf(body, head, knot) {
  const m = new VoxelModel(S);
  const near = (model, i, j, k, r) => {
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++)
        for (let c = -r; c <= r; c++) if (model.has(i + a, j + b, k + c)) return true;
    return false;
  };
  const cells = [];
  for (let i = -8; i <= 8; i++)
    for (let j = 5; j <= 13; j++)
      for (let k = -9; k <= 6; k++)
        if (!body.has(i, j, k) && !head.has(i, j, k) && near(body, i, j, k, 1) && near(head, i, j, k, 1)) cells.push([i, j, k]);
  const set = new Set(cells.map((c) => c.join(",")));
  for (const [i, j, k] of cells) m.set(i, j, k, set.has([i, j - 1, k].join(",")) || body.has(i, j - 1, k) ? C.blue : C.blueDark);
  fill(m, [knot[0] - 1, knot[0] + 1, knot[1] - 1, knot[1] + 1, knot[2] - 1, knot[2] + 1], (x, y, z) =>
    sq(x - knot[0]) + sq(y - knot[1]) + sq(z - knot[2]) <= 0.7 ? (y > knot[1] ? C.blue : C.blueDark) : null);
  return m;
}

function buildFlap(pivot) {
  const m = new VoxelModel(F), i0 = Math.round(pivot[0] / F), j0 = Math.floor(pivot[1] / F), k0 = Math.floor(pivot[2] / F);
  [3, 3, 3, 2, 2, 1].forEach((w, r) => {
    for (let c = 0; c < w; c++) m.set(i0 - 1 + c, j0 - r, k0, r === 5 || c === w - 1 ? C.blueDark : (r + c) % 3 === 0 ? C.blueLit : C.blue);
  });
  return m;
}

function buildTail(i) {
  const m = new VoxelModel(T), k0 = Math.round((TAIL_Z - i * TAIL_LEN * T) / T) - 1, j0 = Math.round(TAIL_Y / T);
  if (i === 0) {
    for (let k = 0; k < TAIL_LEN; k++) m.box(-1, j0 - 1, k0 - k, 2, 2, 1, C.pink);
    return m;
  }
  const curl = [[0, 0], [0, -1], [0, -2], [0, -3], [1, -3], [2, -3], [3, -3], [3, -2], [3, -1], [2, -1]];
  const cells = i === TAIL_REST.length - 1 ? curl : [[0, 0], [0, -1], [0, -2], [0, -3]];
  for (const [dy, dz] of cells) m.set(0, j0 + dy, k0 + dz, C.pink);
  return m;
}

export class PebbleModel {
  /** @param {import("../../actors/cast.js").Pebble} pebble */
  constructor(pebble) {
    this.a = pebble;
    this.root = new THREE.Group();
    this.body = new THREE.Group();
    this.body.userData.pivot = BODY_PIVOT;
    this.body.position.set(...BODY_PIVOT);
    this.root.add(this.body);

    const bodyM = buildBody(), headM = buildHead();
    this.torso = piece(bodyM, BODY_PIVOT, this.body);
    this.head = piece(headM, NECK, this.body);

    this.eyes = {};
    for (const [name, rows] of Object.entries(EYES)) {
      this.eyes[name] = piece(buildEyes(headM, rows, name === "determined"), NECK, this.head, [0, 0, 0], false);
      this.eyes[name].visible = name === "open";
    }

    this.nose = piece(buildNose(headM), NOSE, this.head, [0, 0, 0], false);
    this.noseBase = this.nose.position.clone();

    this.ears = [-1, 1].map((sx) => {
      const g = piece(buildEar(sx), [sx * 2.1, 7.9, 0.45], this.head);
      return { g, sx };
    });

    this.arms = [-1, 1].map((sx) => ({ g: piece(buildArm(sx), [sx * 1.9, 4.5, 1.4], this.body), sx }));

    this.feet = [-1, 1].map((sx) => {
      const g = piece(buildFoot(sx), [sx * 1.45, 0, 1.2], this.root);
      return { g, sx, base: g.position.clone() };
    });

    const angle = 0.62, knot = knotPoint(angle);
    this.scarf = piece(buildScarf(bodyM, headM, knot), BODY_PIVOT, this.body);
    const flapPivot = [knot[0] + 0.1, knot[1] - 0.3, knot[2] + 0.25];
    this.flap = piece(buildFlap(flapPivot), flapPivot, this.scarf);
    this.flapYaw = angle;

    this.tail = [];
    let parent = this.body;
    TAIL_REST.forEach((rest, i) => {
      const z = TAIL_Z - i * TAIL_LEN * T, thin = i > 0;
      const g = piece(buildTail(i), [0, TAIL_Y, z], parent, thin ? [-T / 2, -T / 2, 0] : [0, 0, 0]);
      g.rotation.x = rest;
      this.tail.push(g);
      parent = g;
    });

    this.last = { x: pebble.x, y: pebble.y };
    this.clock = 0;
    this.next = { blink: 2.2, twitch: 1.2, flick: 3.1, rub: 7 };
    this.since = { blink: -9, twitch: -9, flick: -9, rub: -9 };
    this.flickSide = 1;
    this.eyeState = "open";
    this.skin = skinMerge(this.root);
  }

  schedule(key, c, lo, hi) {
    if (c < this.next[key]) return c - this.since[key];
    this.since[key] = c;
    this.next[key] = c + lo + Math.random() * (hi - lo);
    if (key === "flick") this.flickSide = Math.random() < 0.5 ? -1 : 1;
    return 0;
  }

  setEyes(name) {
    if (name === this.eyeState) return;
    this.eyes[this.eyeState].visible = false;
    this.eyes[name].visible = true;
    this.eyeState = name;
  }

  /**
   * @param {number} dt
   * @param {number} t
   * @param {number} height
   */
  update(dt, t, height) {
    const a = this.a, v = a.view, name = v.name, mv = a.move;
    this.clock += dt;
    const c = this.clock;
    const dx = a.x - this.last.x, dz = a.y - this.last.y;
    this.last.x = a.x;
    this.last.y = a.y;
    const hop = !!mv && name === "idle";

    if (mv) {
      const fx = mv.face ?? mv.to.x - mv.from.x, fz = mv.face ? 0 : mv.to.y - mv.from.y;
      turnToward(this.root, fx, fz, dt, 8);
    } else if (Math.hypot(dx, dz) > 0.02) turnToward(this.root, dx, dz, dt, 8);
    else if (name === "idle" && !a.scripted) turnToward(this.root, 0.35, 1, dt, 1.5);

    let bodyY = 0, leanX = 0, rollZ = 0, squash = Math.sin(c * 2.6) * 0.025, jump = 0;
    let headX = 0, headZ = Math.sin(c * 0.9) * 0.04;
    let tailAmp = 0.16, tailFreq = 1.4, tailLift = 0, flapX = 0.1, flapZ = 0.25;
    let eyes = "open", noseY = 0, noseX = 0, earX = [0, 0], earZ = [0, 0];
    const arm = [{ x: 0, y: 0, z: 0, s: 1 }, { x: 0, y: 0, z: 0, s: 1 }];
    const foot = [{ y: 0, z: 0 }, { y: 0, z: 0 }];

    const blinkAge = this.schedule("blink", c, 2, 4);
    const blinking = blinkAge < 0.13 || (blinkAge > 0.26 && blinkAge < 0.36 && this.next.blink - this.since.blink > 3.4);

    if (hop) {
      const p = clamp(mv.t, 0, 1);
      const air = p > 0.12 && p < 0.88 ? Math.sin(((p - 0.12) / 0.76) * Math.PI) : 0;
      squash = p < 0.12 ? -0.2 * Math.sin((p / 0.12) * Math.PI) : p > 0.88 ? -0.2 * Math.sin(((1 - p) / 0.12) * Math.PI) : 0.12 * air;
      jump = air * 3.5;
      eyes = "happy";
      for (const k of [0, 1]) Object.assign(arm[k], { x: -0.8 * (0.4 + air * 0.6), y: (k ? 1 : -1) * 1.0, z: 0 });
      earX = [0.15, 0.15];
      earZ = [0.2 * air, -0.2 * air];
      tailLift = 0.35 * air;
      tailAmp = 0.25;
      tailFreq = 6;
      flapX = 0.1 + air * 0.6;
      foot[0].y = foot[1].y = air * 0.3;
      headX = -0.1 * air;
    } else if (name === "walk") {
      const ph = c * 13, s1 = Math.sin(ph);
      bodyY = Math.abs(s1) * 0.55;
      rollZ = s1 * 0.09;
      leanX = 0.06;
      squash = -Math.abs(Math.cos(ph)) * 0.03;
      foot[0].y = Math.max(0, s1) * 0.7;
      foot[0].z = Math.cos(ph) * 0.6;
      foot[1].y = Math.max(0, -s1) * 0.7;
      foot[1].z = -Math.cos(ph) * 0.6;
      arm[0].x = s1 * 0.3;
      arm[1].x = -s1 * 0.3;
      headX = Math.sin(ph * 2) * 0.04;
      headZ = -rollZ * 0.5;
      earX = [Math.sin(ph * 2 + 0.6) * 0.1, Math.sin(ph * 2 + 0.9) * 0.1];
      tailAmp = 0.32;
      tailFreq = 9;
      tailLift = 0.08;
      flapX = 0.35 + Math.abs(Math.sin(ph)) * 0.45;
      flapZ = 0.25 + Math.sin(ph * 2) * 0.15;
    } else if (name === "push") {
      const ph = c * 20, s1 = Math.sin(ph);
      leanX = 0.3;
      bodyY = Math.abs(s1) * 0.2;
      rollZ = s1 * 0.04;
      foot[0].y = Math.max(0, s1) * 0.45;
      foot[0].z = -0.6 + Math.cos(ph) * 0.45;
      foot[1].y = Math.max(0, -s1) * 0.45;
      foot[1].z = -0.6 - Math.cos(ph) * 0.45;
      for (const k of [0, 1]) Object.assign(arm[k], { x: -0.25 + Math.sin(ph + k * Math.PI) * 0.05, y: (k ? 1 : -1) * 0.12, s: 1.35 });
      headX = -0.24;
      headZ = Math.sin(c * 3) * 0.03;
      earX = [-0.4, -0.4];
      eyes = "determined";
      tailAmp = 0.12;
      tailFreq = 6;
      tailLift = 0.3;
      flapX = 0.4 + Math.abs(s1) * 0.2;
    } else {
      const tw = this.schedule("twitch", c, 2.2, 4.5);
      if (tw < 0.28) {
        const f = Math.floor(tw / 0.07) % 2;
        noseY = f ? 0.14 : -0.04;
        noseX = f ? -0.1 : 0.04;
      }
      const fl = this.schedule("flick", c, 2.5, 5.5);
      if (fl < 0.36) {
        const p = fl / 0.36, k = this.flickSide > 0 ? 1 : 0;
        earX[k] = -0.55 * Math.sin(p * Math.PI);
        earZ[k] = Math.sin(p * Math.PI * 3) * 0.18;
      }
      const rb = this.schedule("rub", c, 7, 12);
      if (rb < 1.8 && !a.scripted) {
        const e = ease(rb / 1.8, 0.18), rub = Math.sin(c * 20) * 0.14 * e;
        for (const k of [0, 1]) {
          const sx = k ? 1 : -1;
          Object.assign(arm[k], { x: -0.4 * e + (k ? rub : -rub), y: -sx * 0.24 * e, z: sx * rub * 0.5 });
        }
        headX = 0.12 * e;
        if (e > 0.6) eyes = "happy";
      }
    }

    if (blinking && eyes === "open") eyes = "blink";
    if (blinking && eyes === "determined") eyes = "blink";
    this.setEyes(eyes);

    this.body.position.y = BODY_PIVOT[1] + bodyY;
    this.body.rotation.set(leanX, 0, rollZ);
    this.body.scale.set(1 - squash * 0.5, 1 + squash, 1 - squash * 0.5);
    this.head.rotation.set(headX, 0, headZ);
    this.nose.position.set(this.noseBase.x, this.noseBase.y + noseY, this.noseBase.z);
    this.nose.rotation.x = noseX;
    this.ears.forEach(({ g, sx }, k) => g.rotation.set(-0.15 + earX[k], sx * 0.25, -sx * 0.24 + earZ[k]));
    this.arms.forEach(({ g, sx }, k) => {
      g.rotation.set(arm[k].x, arm[k].y, arm[k].z);
      g.scale.set(1, 1, arm[k].s);
    });
    this.feet.forEach(({ g, base }, k) => g.position.set(base.x, base.y + foot[k].y, base.z + foot[k].z));
    this.flap.rotation.set(flapX, this.flapYaw, flapZ);
    this.tail.forEach((g, i) => {
      g.rotation.x = TAIL_REST[i] + (i === 0 ? tailLift : tailLift * 0.3);
      g.rotation.y = Math.sin(c * tailFreq - i * 0.7) * tailAmp * (0.6 + i * 0.15);
    });

    this.root.visible = v.visible !== false;
    this.root.position.set(a.x, height + jump, a.y);
    this.skin.sync();
  }
}
