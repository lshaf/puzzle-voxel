import * as THREE from "three";
import { skinMerge } from "../skin.js";
import { VoxelModel, solidMaterial } from "../mesher.js";

const S = 0.7, F = S / 2, TAU = Math.PI * 2, K = 0.62, SINK = 2, HS = 0.7;
const HEAD_Y = 5.3, FACE_Z = 6 * S + 0.012;
const C = {
  skin: 0xffe0c4, shade: 0xf0b096, blush: 0xff9aa8,
  hair: 0xf2708e, hairLit: 0xffc2cf, hairDark: 0xb8456a,
  leaf: 0x4fb04a, leafLit: 0x9be86a, leafDark: 0x2f7a3c,
  eye: 0x2b1d3a, lid: 0x1a1026, iris: 0x6a4aa0, white: 0xffffff, mouth: 0x7a2444, tongue: 0xff8098,
  wingDeep: 0x1f7f8a, wing: 0x4fd6c8, wingMid: 0x7fe8dc, wingRim: 0xa8fff0, wingTip: 0xffffff,
  brass: 0xd89a3a, brassLit: 0xffe08a, brassDark: 0xa8701e, cream: 0xf2dfbc, star: 0xfff3a0,
};
const REST = { lean: 0, roll: 0, legX: 0, legKick: 0.15, armX: 0, armZ: -0.22, wingBase: 0.42, wingAmp: 0.5, wingElev: 0, headX: 0, drop: 0 };
const FRINGE = [6, 7, 8, 8, 7, 8, 8, 7, 8, 8, 7, 6];

const WV = 0.5, WING_TIME = { value: 0 };

/**
 * @param {THREE.Material} mat
 * @param {number} amp
 * @param {string} key
 * @returns {THREE.Material}
 */
function shimmer(mat, amp, key) {
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = WING_TIME;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace("#include <color_vertex>", [
      "#include <color_vertex>",
      `vColor.rgb *= 1.0 + ${amp.toFixed(2)} * sin(abs(position.x) * 1.4 - uTime * 3.2 + position.y * 0.8);`,
      "vColor.rgb *= mix(vec3(1.0), vec3(0.82, 1.0, 1.18), 0.5 + 0.5 * sin(uTime * 0.7 + abs(position.x) * 0.35));",
    ].join("\n"));
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}

const membraneMat = shimmer(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }), 0.22, "lumi-wing-membrane");
const veinMat = shimmer(new THREE.MeshBasicMaterial({ vertexColors: true }), 0.15, "lumi-wing-vein");
veinMat.color.setScalar(1.2);
const glowTex = (() => {
  const n = 64, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const r = Math.hypot(x + 0.5 - n / 2, y + 0.5 - n / 2) / (n / 2);
      data.set([255, 255, 255, Math.round(Math.max(0, 1 - r) ** 2 * 255)], (y * n + x) * 4);
    }
  const tex = new THREE.DataTexture(data, n, n);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
})();
const faceMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a2030 });
const fxMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

/**
 * @param {number} size
 * @param {(m: VoxelModel) => void} build
 * @param {{pivot?: number[], material?: THREE.Material, jitter?: number, shadow?: boolean}} [opts]
 * @returns {THREE.Group}
 */
function part(size, build, { pivot = [0, 0, 0], material, jitter = 0.03, shadow = true } = {}) {
  const m = new VoxelModel(size);
  build(m);
  const mesh = new THREE.Mesh(m.geometry(jitter), material ?? solidMaterial());
  mesh.castShadow = shadow;
  mesh.receiveShadow = !material;
  mesh.position.set(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
  const g = new THREE.Group();
  g.add(mesh);
  g.userData.voxels = m.cells.size;
  return g;
}

/**
 * @param {THREE.Object3D} group
 * @param {number} dx
 * @param {number} dz
 * @param {number} dt
 * @param {number} [speed]
 */
function turnToward(group, dx, dz, dt, speed = 10) {
  if (Math.hypot(dx, dz) < 0.01) return;
  const target = Math.atan2(dx, dz);
  let d = target - group.rotation.y;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  group.rotation.y += d * Math.min(1, dt * speed);
}

/**
 * @param {number} px
 * @param {number} py
 * @param {number} pz
 * @param {number} hx
 * @param {number} hy
 * @param {number} hz
 * @param {number} r
 * @returns {number}
 */
function roundBox(px, py, pz, hx, hy, hz, r) {
  const qx = Math.max(Math.abs(px) - hx + r, 0), qy = Math.max(Math.abs(py) - hy + r, 0), qz = Math.max(Math.abs(pz) - hz + r, 0);
  return Math.hypot(qx, qy, qz) - r;
}

/**
 * @param {VoxelModel} m
 * @param {string[]} rows
 * @param {Object<string, number>} pal
 * @param {number} ox
 * @param {number} oy
 * @param {boolean} [both]
 */
function paint(m, rows, pal, ox, oy, both = false) {
  rows.forEach((row, j) => [...row].forEach((ch, i) => {
    if (pal[ch] === undefined) return;
    const x = ox + i, y = oy + rows.length - 1 - j;
    m.set(x, y, 0, pal[ch]);
    if (both) m.set(-1 - x, y, 0, pal[ch]);
  }));
}

/**
 * @param {(m: VoxelModel) => void} build
 * @param {THREE.Material} [material]
 * @param {number[]} [pivot]
 * @returns {THREE.Group}
 */
function decal(build, material = faceMat, pivot = [0, 0, 0]) {
  const g = part(F, build, { material, jitter: 0, shadow: false, pivot });
  g.children[0].scale.z = 0.3;
  g.position.z = FACE_Z;
  return g;
}

/**
 * @param {number} k
 * @param {number} wid
 * @returns {number}
 */
function wingHalf(k, wid) {
  return Math.max(0.6, wid * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 0.7) * (0.7 + 0.4 * k));
}

/**
 * @param {THREE.BufferGeometry} geo
 * @param {number} len
 * @returns {THREE.BufferGeometry}
 */
function withAlpha(geo, len) {
  const pos = geo.attributes.position, col = geo.attributes.color, out = new Float32Array(pos.count * 4);
  for (let i = 0; i < pos.count; i++) {
    const k = Math.min(1, Math.max(0, pos.getX(i) / len));
    out.set([col.getX(i), col.getY(i), col.getZ(i), 0.26 + 0.32 * k], i * 4);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(out, 4));
  return geo;
}

/**
 * @param {number} L
 * @param {number} wid
 * @param {number} side
 * @param {boolean} upper
 * @returns {{g: THREE.Group, tip: THREE.Sprite | null}}
 */
function wingBuild(L, wid, side, upper) {
  const skin = new VoxelModel(WV), vein = new VoxelModel(WV), span = Math.ceil(wid * 1.3) + 1;
  const deep = new THREE.Color(C.wingDeep), mid = new THREE.Color(C.wing), pale = new THREE.Color(C.wingRim), tmp = new THREE.Color();
  for (let x = 0; x < L; x++)
    for (let y = -span; y < span; y++) {
      const k = (x + 0.5) / L, v = y + 0.5, hw = wingHalf(k, wid), e = hw - Math.abs(v);
      if (e < 0) continue;
      if (e < 1) vein.set(x, y, 0, k > 0.6 ? C.wingTip : C.wingRim);
      else if (y === 0 && k < 0.78) vein.set(x, y, 0, C.wingRim);
      else if (Math.abs(k - 0.62) < 0.045 && v < -hw * 0.3 && v > -hw * 0.6) vein.set(x, y, 0, C.wingTip);
      else {
        if (k < 0.4) tmp.lerpColors(deep, mid, k / 0.4);
        else tmp.lerpColors(mid, pale, ((k - 0.4) / 0.6) * 0.4);
        skin.set(x, y, 0, tmp.getHex());
      }
    }
  for (const [k, f] of [[0.4, 0.45], [0.8, 0.3]]) {
    const x = Math.floor(k * L), y = Math.floor(wingHalf(k, wid) * f);
    skin.set(x, y, 0, null);
    vein.set(x, y, 0, C.wingTip);
  }
  const g = new THREE.Group();
  const meshes = [new THREE.Mesh(withAlpha(skin.geometry(0), L * WV), membraneMat), new THREE.Mesh(vein.geometry(0), veinMat)];
  for (const m of meshes) {
    m.scale.set(side, 1, 0.3);
    m.position.z = -WV * 0.15;
    m.castShadow = false;
    m.receiveShadow = false;
    g.add(m);
  }
  meshes[0].renderOrder = upper ? 3 : 2;
  let tip = null;
  if (upper) {
    tip = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: C.wing, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0.35 }));
    tip.position.set(side * 0.72 * L * WV, 0, 0.1);
    tip.scale.setScalar(7);
    tip.renderOrder = 5;
    g.add(tip);
  }
  return { g, tip };
}

/**
 * @param {THREE.Object3D} root
 * @param {THREE.Object3D[]} [skip]
 * @returns {{meshes: THREE.SkinnedMesh[], sync: () => void}}
 */

export class LumiModel {
  /**
   * @param {object} lumi
   */
  constructor(lumi) {
    this.a = lumi;
    this.root = new THREE.Group();
    this.root.scale.setScalar(K);
    this.body = new THREE.Group();
    this.root.add(this.body);

    this.torso = part(S, (m) => {
      const rings = [[3.5, 3.1], [3.8, 3.3], [3.5, 3.0], [3.0, 2.6], [2.4, 2.1]];
      rings.forEach(([rx, rz], y) => {
        for (let x = -5; x <= 4; x++)
          for (let z = -5; z <= 4; z++) {
            const cx = x + 0.5, cz = z + 0.5;
            if ((cx / rx) ** 2 + (cz / rz) ** 2 > 1) continue;
            let col = C.leaf;
            const front = cz > rz - 1.3;
            if (y === 0 && Math.abs(cx) > rx - 1.1) col = C.leafDark;
            if ((y === 2 || y === 3) && front && Math.abs(cx) < 1.6) col = C.leafLit;
            if (y === 4) col = front && Math.abs(cx) < 1 ? C.skin : C.leafLit;
            m.set(x, y, z, col);
          }
      });
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * TAU + 0.45;
        m.set(Math.floor(Math.sin(ang) * 3.1), -1, Math.floor(Math.cos(ang) * 2.7), C.leafDark);
      }
    });
    this.torso.position.y = 1.8;

    this.legs = [-1, 1].map((side) => {
      const g = part(S, (m) => {
        m.box(-1, -2, -1, 2, 2, 2, C.skin);
        m.box(-1, -3, -1, 2, 1, 3, C.leafDark);
        m.box(-1, -2, 1, 2, 1, 1, C.leaf);
      });
      g.position.set(side * 1.05, 2.1, 0);
      return g;
    });

    this.arms = [-1, 1].map((side) => {
      const g = part(S, (m) => {
        m.box(-1, -1, -1, 2, 1, 2, C.leaf);
        m.box(-1, -3, -1, 2, 2, 2, C.skin);
      });
      g.position.set(side * 2.5, 4.25, 0.35);
      return g;
    });

    this.headPivot = new THREE.Group();
    this.headPivot.position.y = HEAD_Y;
    this.headPivot.scale.setScalar(HS);
    this.head = part(S, (m) => {
      for (let x = -9; x <= 8; x++)
        for (let y = -1; y <= 14; y++)
          for (let z = -8; z <= 7; z++) {
            const d = roundBox(x + 0.5, y - 6, z + 0.5, 7, 6.5, 6, 3);
            if (d > 1) continue;
            const face = x >= -6 && x <= 5 && z >= 1 && y < FRINGE[x + 6];
            if (face) {
              if (d <= 0) m.set(x, y, z, C.skin);
              continue;
            }
            let col = C.hair;
            if (y <= 0 || (z < -5 && y < 5)) col = C.hairDark;
            else if (z > 1 && ((y === 10 || y === 11) && x >= -5 && x <= -2)) col = C.hairLit;
            else if (z > 1 && y === 11 && (x === 1 || x === 2)) col = C.hairLit;
            else if (y >= 12 && x < -1 && z > -3) col = C.hairLit;
            m.set(x, y, z, col);
          }
      for (const side of [-1, 1]) {
        const xs = side < 0 ? -9 : 8, xl = side < 0 ? -8 : 7;
        m.box(xl, -1, 1, 1, 1, 3, C.hairDark);
        m.set(xs, 0, 2, C.hair);
        m.set(xs, 0, 3, C.hairDark);
        m.set(xs + side, 1, 3, C.hairDark);
        m.box(xs, 3, 0, 1, 2, 2, C.skin);
        m.set(xs, 4, 1, C.shade);
        m.set(xs + side, 4, 0, C.skin);
        m.set(xs + side, 5, 0, C.skin);
        m.set(xs + side * 2, 6, 0, C.skin);
      }
      for (const x of [-5, -4]) {
        m.set(x, 14, -5, C.hair);
        m.set(x, 15, -5, C.hair);
        m.set(x, 16, -4, C.hairLit);
        m.set(x, 16, -3, C.hair);
        m.set(x, 15, -3, C.hairDark);
      }
    });
    this.headPivot.add(this.head);

    this.blush = decal((m) => paint(m, [".BBB.", "BBBBB", ".BBB."], { B: C.blush }, -12, 4, true), solidMaterial());
    this.blush.children[0].receiveShadow = true;

    const eyePal = { L: C.lid, e: C.eye, i: C.iris, W: C.white, w: C.white };
    const smile = ["X..X", ".XX."], smilePal = { X: C.mouth };
    this.faces = {
      neutral: decal((m) => {
        paint(m, ["L.L...", ".LLLLL", "..WWee", "..WWee", "..eeee", "..eiiw", "...ii."], eyePal, -10, 6, true);
        paint(m, smile, smilePal, -2, 4);
      }),
      blink: decal((m) => {
        paint(m, ["L.....", ".LLLLL", "...LL."], eyePal, -10, 7, true);
        paint(m, smile, smilePal, -2, 4);
      }),
      happy: decal((m) => {
        paint(m, ["..XX..", ".XXXX.", "XX..XX", "X....X"], { X: C.lid }, -9, 7, true);
        paint(m, ["XXXXXX", ".XttX.", "..tt.."], { X: C.mouth, t: C.tongue }, -3, 3);
      }),
      dizzy: new THREE.Group(),
    };
    const spiral = (m) => {
      for (let ang = 0; ang < 1.5 * TAU; ang += 0.02) {
        const r = 0.8 + ang * 0.34;
        m.set(Math.round(Math.cos(ang) * r), Math.round(Math.sin(ang) * r), 0, C.lid);
      }
    };
    this.spirals = [-6, 6].map((x) => {
      const g = decal(spiral, faceMat, [0, 1, 0]);
      g.position.set(x * F, 9 * F, FACE_Z + 0.02);
      this.faces.dizzy.add(g);
      return g;
    });
    this.faces.dizzy.add(decal((m) => paint(m, [".XX.", "XmmX", ".XX."], { X: C.mouth, m: 0xa83a5e }, -2, 3)));
    this.headPivot.add(this.blush, ...Object.values(this.faces));

    this.cap = part(S, (m) => {
      const layers = [5.6, 4.4, 2.8];
      layers.forEach((r, y) => {
        for (let x = -6; x <= 5; x++)
          for (let z = -6; z <= 5; z++) {
            const dist = Math.hypot(x + 0.5, z + 0.5);
            if (dist > r) continue;
            let col = y === 2 ? C.leafLit : C.leaf;
            if (y === 0 && dist > r - 1.1) col = C.leafDark;
            if (x === -1 && y === 2) col = C.leaf;
            if (x === -1 && y === 1 && dist > 2.6) col = C.leafDark;
            m.set(x, y, z, col);
          }
      });
      m.box(-1, 1, -6, 2, 2, 1, C.leaf);
      m.set(0, 3, -5, C.leafLit);
      m.set(-1, 3, -6, C.leafLit);
      for (let i = 0; i < 6; i++) {
        const ang = 0.6 + i * 1.02;
        m.set(Math.floor(Math.sin(ang) * 5.1), -1, Math.floor(Math.cos(ang) * 5.1), C.leafDark);
      }
      m.set(0, 3, 0, C.leafDark);
      m.set(1, 4, 0, C.leafDark);
    });
    this.cap.position.set(0.35, 14 * S - 0.05, -0.15);
    this.cap.rotation.set(-0.06, 0, -0.22);
    this.headPivot.add(this.cap);

    this.star = part(0.45, (m) => {
      m.set(0, 0, 0, C.white);
      for (const [x, y, z] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) m.set(x, y, z, C.star);
    }, { material: faceMat, jitter: 0, shadow: false, pivot: [0.5, 0.5, 0.5] });
    this.starBase = new THREE.Vector3(1.5 * S, 5.6 * S, 0.5 * S);
    this.star.position.copy(this.starBase);
    this.cap.add(this.star);

    this.wings = new THREE.Group();
    this.wings.position.set(0, 4.3, -1.75);
    this.wingParts = [];
    this.tips = [];
    for (const side of [-1, 1])
      for (const upper of [true, false]) {
        const { g, tip } = upper ? wingBuild(30, 7, side, true) : wingBuild(20, 5.2, side, false);
        g.position.set(side * 0.3, upper ? 0.25 : -0.25, upper ? 0 : 0.08);
        this.wings.add(g);
        this.wingParts.push({ g, side, upper, tip, elev: upper ? 0.7 : -0.42 });
        if (tip) this.tips.push(tip);
      }

    const KEY = [".yYy.......", "yY.yy......", "y...yyYYyyy", "yy.yy..y.y.", ".yyy......."];
    const CRANK = ["YY.........", "yy.........", "yyYYyyyyyy.", "........yy.", "........yy.", ".......ccc.", ".......ccc."];
    const itemBuild = (rows, knob) => (m) => rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (ch === ".") return;
      const y = rows.length - 1 - j, col = ch === "Y" ? C.brassLit : ch === "c" ? C.cream : C.brass;
      m.set(i, y, 0, col);
      m.set(i, y, 1, ch === "c" ? C.cream : C.brassDark);
      if (knob && ch === "c") m.set(i, y, 2, C.cream);
    }));
    this.item = new THREE.Group();
    this.item.position.set(0, 3.6, 2.55);
    this.key = part(0.4, itemBuild(KEY, false), { pivot: [5.5, 2.5, 1] });
    this.crank = part(0.4, itemBuild(CRANK, true), { pivot: [5.5, 3.5, 1] });
    this.item.add(this.key, this.crank);

    this.body.add(this.torso, ...this.legs, ...this.arms, this.headPivot, this.wings, this.item);

    this.fx = new THREE.InstancedMesh(new THREE.BoxGeometry(0.55, 0.55, 0.55), fxMat, 8);
    this.fx.frustumCulled = false;
    this.fx.castShadow = false;
    this.fxCols = [C.star, C.wingRim, C.hairLit].map((c) => new THREE.Color(c));
    this.dustCols = [C.wingRim, C.wingTip].map((c) => new THREE.Color(c));
    for (let i = 0; i < 8; i++) this.fx.setColorAt(i, this.fxCols[i % 3]);
    this.dust = Array.from({ length: 8 }, () => ({ p: new THREE.Vector3(), age: 1, life: 1 }));
    this.dustAt = 0;
    this.dustSide = 0;
    this.tipPos = new THREE.Vector3();
    this.fx.visible = false;
    this.root.add(this.fx);
    this.dummy = new THREE.Object3D();
    this.faceList = Object.entries(this.faces);
    this.T = {};
    this.skin = skinMerge(this.root);

    this.last = { x: lumi.x, y: lumi.y };
    this.speed = 0;
    this.phase = 0;
    this.pose = { ...REST };
    this.tilt = 0;
    this.tiltTo = 0;
    this.tiltAt = 2;
    this.blinkAt = 1.5;
    this.blinkEnd = -1;
    this.glowK = 0;
  }

  /**
   * @param {number} dt
   * @param {number} t
   * @param {number} height
   */
  update(dt, t, height) {
    const a = this.a, view = a.view ?? {}, name = view.name ?? "hover", k = view.time ?? 0;
    dt = Math.max(0, Math.min(dt || 0, 0.1));
    const dx = a.x - this.last.x, dz = a.y - this.last.y, step = Math.hypot(dx, dz);
    this.last.x = a.x;
    this.last.y = a.y;
    if (dt > 0) this.speed += (step / dt - this.speed) * Math.min(1, dt * 10);
    const vel = Math.hypot(a.vx || 0, a.vy || 0);
    const moving = name === "fly" || this.speed > 14 || vel > 20;
    if (step > 0.02 && step < 40) turnToward(this.root, dx, dz, dt, 9);
    else if (vel > 8) turnToward(this.root, a.vx, a.vy, dt, 9);
    else turnToward(this.root, 0, 1, dt, 2.5);

    const item = a.carrying ? (a.carrying === "crank" ? "crank" : "key") : name === "carryCrank" ? "crank" : name === "carry" ? "key" : null;
    this.key.visible = item === "key";
    this.crank.visible = item === "crank";
    const mode = name === "cheer" || name === "bump" || name === "glow" ? name : item ? "carry" : moving ? "fly" : "hover";

    const T = Object.assign(this.T, REST);
    const breath = Math.sin(t * 2.2);
    let freq = 26, bob = Math.sin(t * 2.4) * 0.9, jump = 0, spin = 0, sq = 0, shakeY = 0, roll = 0, rate = 9;
    let headZ = this.tilt, headX = 0, face = "neutral", sway = Math.sin(t * 2.4) * 0.08;

    if (t >= this.tiltAt || this.tiltAt - t > 10) {
      this.tiltTo = [0, 0, 0.17, -0.14, 0.09][Math.floor(Math.random() * 5)];
      this.tiltAt = t + 2.5 + Math.random() * 3;
    }
    this.tilt += (this.tiltTo - this.tilt) * Math.min(1, dt * 3);
    if (t >= this.blinkAt || this.blinkAt - t > 10) {
      this.blinkEnd = t + 0.12;
      this.blinkAt = t + 2 + Math.random() * 2;
    }
    let blinking = t < this.blinkEnd;

    if (mode === "fly") {
      Object.assign(T, { lean: 0.38, legX: 0.95, legKick: 0.08, armX: 0.75, armZ: -0.42, wingBase: 0.8, wingAmp: 0.38, headX: -0.22 });
      freq = 40;
      bob = Math.sin(t * 5.5) * 0.35;
      headZ *= 0.3;
      sway *= 0.5;
    } else if (mode === "carry") {
      Object.assign(T, { lean: moving ? 0.2 : 0.05, legX: moving ? 0.5 : 0, legKick: 0.25, armX: -1.45, armZ: 0.35, wingBase: 0.5, wingAmp: 0.45, drop: -1.6, headX: moving ? -0.1 : 0 });
      freq = 34;
      bob = Math.sin(t * 3.3) * 1.0 + Math.sin(t * 7.1) * 0.35;
      roll = Math.sin(t * 2.9) * 0.09;
      headZ = headZ * 0.5 - roll * 0.6;
      sway = Math.sin(t * 7) * 0.04;
    } else if (mode === "glow") {
      Object.assign(T, { armX: -1.35, armZ: 0.62, wingBase: 0.3, wingAmp: 0.55, legKick: 0.1, headX: -0.08 });
      freq = 15;
      bob = Math.sin(t * 1.8) * 1.1;
      roll = Math.sin(t * 1.5) * 0.05;
      headZ = Math.sin(t * 1.5 + 0.6) * 0.14;
      sway = 0;
      face = "happy";
    } else if (mode === "cheer") {
      const A = 0.22, J = 1.05, L = 1.32;
      freq = 42;
      rate = 16;
      face = "happy";
      headZ = 0;
      sway = 0;
      if (k < A) {
        const e = Math.sin((k / A) * Math.PI / 2);
        sq = -0.2 * e;
        jump = -0.7 * e;
        Object.assign(T, { armZ: 0.25, armX: 0.35, legX: -0.25, wingBase: 0.9, wingAmp: 0.2 });
      } else if (k < J) {
        const p = (k - A) / (J - A), e = p < 0.5 ? 2 * p * p : 1 - (2 - 2 * p) ** 2 / 2;
        jump = Math.sin(p * Math.PI) * 7.5;
        spin = e * TAU;
        sq = p < 0.3 ? 0.14 * (1 - p / 0.3) : 0;
        Object.assign(T, { armZ: -2.7, legX: 0.55, legKick: 0, wingAmp: 0.6 });
      } else if (k < L) {
        sq = -0.18 * Math.sin(((k - J) / (L - J)) * Math.PI);
        Object.assign(T, { armZ: -2.2, legX: -0.1 });
      } else {
        Object.assign(T, { armZ: -2.4 + Math.sin(k * 18) * 0.25 });
        headZ = Math.sin(k * 9) * 0.08;
      }
    } else if (mode === "bump") {
      const D = 0.8;
      if (k < 0.25) {
        Object.assign(T, { lean: -0.45, armZ: -1.1, armX: -0.3, legX: -0.5 });
        rate = 18;
        sq = -0.1 * Math.sin((k / 0.25) * Math.PI);
      }
      if (k < D) {
        const w = 0.24 * (1 - (0.5 * k) / D);
        headZ = Math.sin(k * 11) * w;
        headX = Math.cos(k * 11) * w * 0.5;
        roll = Math.sin(k * 11 + 1) * 0.12;
        Object.assign(T, { wingElev: -0.35, wingAmp: 0.25, drop: -0.6 });
        freq = 9;
        face = "dizzy";
        sway = 0;
        this.spirals[0].rotation.z = -k * 12;
        this.spirals[1].rotation.z = k * 12;
      } else {
        const r = (k - D) / 1.0;
        shakeY = r < 0.5 ? Math.sin(r * Math.PI * 8) * 0.28 * (1 - r * 2) : 0;
        headZ *= Math.min(1, r * 2);
        blinking = blinking || (k > 0.86 && k < 0.98);
      }
    }
    if (face === "neutral" && blinking) face = "blink";
    for (const [key, g] of this.faceList) g.visible = key === face;

    const p = this.pose, mix = 1 - Math.exp(-dt * rate);
    for (const key in T) p[key] += (T[key] - p[key]) * mix;

    this.body.position.y = jump;
    this.body.rotation.set(p.lean, spin, p.roll + roll);
    this.body.scale.set(1 - sq * 0.6, 1 + sq, 1 - sq * 0.6);
    this.torso.scale.set(1 - breath * 0.02, 1 + breath * 0.035, 1 - breath * 0.02);
    this.headPivot.position.y = HEAD_Y + Math.sin(t * 2.4 - 0.9) * 0.12 + breath * 0.06;
    this.headPivot.rotation.set(p.headX + headX, shakeY, headZ);
    this.arms[0].rotation.set(p.armX + sway, 0, p.armZ - sway * 0.5);
    this.arms[1].rotation.set(p.armX - sway, 0, -(p.armZ - sway * 0.5));
    this.legs.forEach((leg, i) => {
      leg.rotation.x = p.legX + Math.sin(t * 3 + i * Math.PI) * p.legKick;
      leg.rotation.z = (i ? 1 : -1) * 0.06;
    });

    this.phase += dt * freq;
    const f1 = Math.sin(this.phase), f2 = Math.sin(this.phase - 0.7);
    for (const w of this.wingParts) {
      const f = w.upper ? f1 : f2;
      w.g.rotation.set(0, w.side * ((w.upper ? 1 : 0.85) * p.wingBase + p.wingAmp * f), w.side * (w.elev + p.wingElev + 0.05 * f));
      if (w.tip) {
        const pulse = 0.5 + 0.5 * f;
        w.tip.material.opacity = (0.26 + 0.16 * pulse) * (1 + this.glowK * 0.8);
        w.tip.scale.setScalar(6.2 + 1.4 * pulse + this.glowK * 1.5);
      }
    }
    WING_TIME.value = t;

    this.item.rotation.set(0, 0, Math.sin(t * 3.1) * 0.08);
    this.item.position.y = 3.6 + Math.sin(t * 3.3 + 1) * 0.08;

    this.glowK += ((mode === "glow" ? 1 : 0) - this.glowK) * Math.min(1, dt * 4);
    this.star.rotation.set(0, t * 2.2, Math.sin(t * 1.3) * 0.3);
    this.star.scale.setScalar((1 + 0.18 * Math.sin(t * 6)) * (1 + this.glowK * 0.45));
    this.star.position.set(this.starBase.x + Math.sin(t * 3.7) * 0.08, this.starBase.y + Math.sin(t * 4.1) * 0.12, this.starBase.z);
    this.updateDust(dt, mode === "fly");
    this.updateFx(t, mode, k, jump);

    this.root.position.set(a.x, height - SINK + (bob + p.drop) * K, a.y);
    this.skin.sync();
  }

  /**
   * @param {number} dt
   * @param {boolean} flying
   */
  updateDust(dt, flying) {
    const drift = (Math.min(this.speed, 200) * 0.35) / K;
    for (const d of this.dust) {
      if (d.age >= d.life) continue;
      d.age += dt;
      d.p.z -= drift * dt;
      d.p.y -= 1.4 * dt;
    }
    if (!flying) {
      this.dustAt = 0;
      return;
    }
    this.dustAt -= dt;
    this.body.updateMatrix();
    this.wings.updateMatrix();
    while (this.dustAt <= 0) {
      this.dustAt += 0.05;
      let free = this.dust[0];
      for (const d of this.dust) if (d.life - d.age <= free.life - free.age) free = d;
      const tip = this.tips[(this.dustSide ^= 1)];
      tip.parent.updateMatrix();
      const v = this.tipPos.copy(tip.position).applyMatrix4(tip.parent.matrix).applyMatrix4(this.wings.matrix).applyMatrix4(this.body.matrix);
      free.p.set(v.x + (Math.random() - 0.5) * 1.2, v.y + (Math.random() - 0.5) * 1.2, v.z);
      free.age = 0;
      free.life = 0.35 + Math.random() * 0.2;
    }
  }

  /**
   * @param {number} t
   * @param {string} mode
   * @param {number} k
   * @param {number} jump
   */
  updateFx(t, mode, k, jump) {
    const d = this.dummy, fx = this.fx;
    let any = false;
    for (let i = 0; i < 8; i++) {
      let s = 0;
      if (mode === "bump" && k < 0.9) {
        if (i < 4) {
          const ang = k * 7 + (i / 4) * TAU;
          d.position.set(Math.cos(ang) * 4.2 * HS, HEAD_Y + 10.5 * HS + Math.sin(ang * 2) * 0.4, Math.sin(ang) * 4.2 * HS);
          s = 0.9 * Math.min(1, k * 8) * (1 - Math.max(0, (k - 0.6) / 0.3));
        }
      } else if (mode === "cheer" && k > 0.55 && k < 1.45) {
        const e = (k - 0.55) / 0.9, ang = (i / 8) * TAU + 0.3, r = 2 + (1 - (1 - e) ** 3) * 10;
        d.position.set(Math.cos(ang) * r, 7.4 + jump + Math.sin(ang * 3) * 2 + e * 2, Math.sin(ang) * r);
        s = 1.1 * (1 - e);
      } else if (this.glowK > 0.02 && i < 6) {
        const ang = t * 1.1 + (i / 6) * TAU, r = 7.5 + Math.sin(t * 1.7 + i) * 0.6;
        d.position.set(Math.cos(ang) * r, 6.6 + Math.sin(t * 2 + i * 1.3) * 2.2, Math.sin(ang) * r);
        s = this.glowK * (0.8 + 0.35 * Math.sin(t * 6 + i * 2));
      }
      let col = this.fxCols[i % 3];
      const dust = this.dust[i];
      if (s <= 0.01 && dust.age < dust.life) {
        d.position.copy(dust.p);
        s = 0.5 * (1 - dust.age / dust.life);
        col = this.dustCols[i % 2];
      }
      fx.setColorAt(i, col);
      d.rotation.set(t * 2 + i, t * 3 + i * 0.7, 0);
      d.scale.setScalar(Math.max(0, s));
      d.updateMatrix();
      fx.setMatrixAt(i, d.matrix);
      any = any || s > 0.01;
    }
    fx.instanceMatrix.needsUpdate = true;
    fx.instanceColor.needsUpdate = true;
    fx.visible = any;
  }
}
