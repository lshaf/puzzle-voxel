import * as THREE from "three";
import { pick, glowMat, windMaterial } from "../../kit.js";
import { Vox, vmesh, ball, disc } from "./vox.js";
import { C } from "./palette.js";
import { P, POND, STARS, ORDER, starAt } from "./layout.js";

const R = Math.round;
export const time = { value: 0 };

let bubbleMat = null;
export function bubbleMaterial() {
  if (bubbleMat) return bubbleMat;
  bubbleMat = new THREE.ShaderMaterial({
    uniforms: { uTime: time },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 p = position;
        p *= 1.0 + sin(uTime * 2.6 + p.y * 3.0) * 0.022 + sin(uTime * 1.9 + p.x * 4.0) * 0.018;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), vV));
        float rim = pow(f, 2.0);
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + f * 2.2 + vP.y * 0.7 + uTime * 0.2));
        vec3 col = mix(vec3(0.85, 0.9, 1.0), iri, 0.45) * (0.22 + rim * 0.6);
        float spot = smoothstep(0.95, 0.985, dot(normalize(vN), normalize(vec3(-0.4, 0.62, 0.66))));
        col = min(col + vec3(0.6) * spot, vec3(0.9));
        gl_FragColor = vec4(col, clamp(0.05 + rim * 0.45 + spot * 0.4, 0.0, 0.6));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  return bubbleMat;
}

const sphere = new THREE.IcosahedronGeometry(1, 3);
function makeBubble() {
  const m = new THREE.Mesh(sphere, bubbleMaterial());
  m.renderOrder = 6;
  m.castShadow = false;
  m.visible = false;
  return m;
}

const STAR_SHAPE = (() => {
  const out = [];
  for (let x = -4; x <= 4; x++)
    for (let y = -4; y <= 4; y++) {
      const a = Math.atan2(y, x), d = Math.hypot(x, y), lim = 2.1 + 2.5 * Math.max(0, Math.cos((a - Math.PI / 2) * 2.5)) ** 3;
      if (d <= lim) out.push([x, y]);
    }
  return out;
})();

export function littleStar(col, face = true) {
  const v = new Vox(1), c = new THREE.Color(col), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.5).getHex();
  for (const [x, y] of STAR_SHAPE) for (let z = -1; z <= 0; z++) v.set(x, y, z, Math.hypot(x, y) < 1.6 ? hi : col);
  if (face) {
    v.set(-1, 0, 1, C.black);
    v.set(1, 0, 1, C.black);
    v.set(-2, -1, 1, 0xff9ab8);
    v.set(2, -1, 1, 0xff9ab8);
    v.set(0, -1, 1, 0x8a4a5a);
  }
  const g = v.geometry(0);
  g.translate(-0.5, -0.5, 0);
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const m = new THREE.Mesh(g, mat);
  m.castShadow = false;
  return m;
}

function waterMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: time, uLit: { value: 0 }, uC: { value: new THREE.Vector2(POND.x, POND.z) } },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uLit;
      uniform vec2 uC;
      varying vec3 vW;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 q = vW.xz - uC;
        float d = length(q * vec2(1.0, 1.15));
        vec3 col = mix(vec3(0.05, 0.07, 0.24), vec3(0.1, 0.13, 0.4), smoothstep(22.0, 6.0, d));
        float ring = pow(max(0.0, sin(d * 0.9 - uTime * 1.4)), 14.0) * smoothstep(22.0, 4.0, d);
        col += vec3(0.5, 0.6, 1.0) * ring * 0.18;
        vec2 g = floor(vW.xz * 0.7);
        float s = h21(g), tw = 0.5 + 0.5 * sin(uTime * (1.0 + s * 3.0) + s * 30.0);
        col += vec3(0.8, 0.85, 1.0) * step(0.94, s) * tw * 0.7;
        col += vec3(0.4, 0.75, 1.0) * uLit * smoothstep(10.0, 0.0, length(vW.xz - uC)) * 0.6;
        float edge = smoothstep(19.0, 22.0, d);
        col = mix(col, vec3(0.55, 0.6, 0.95), edge * 0.5);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

function tree(v, lv, r, x, z, h, sp) {
  for (let y = 0; y < h; y++) {
    const bx = R(Math.sin(y * 0.25 + x) * 0.8);
    v.box(x + bx, y, z, 2, 1, 2, y < 2 ? C.bark[1] : pick(C.bark, r()));
  }
  for (const [ax, az, len] of [[1, 0, 5], [-1, 0, 4], [0, 1, 3]]) for (let t = 1; t <= len; t++) v.set(x + ax * t, h - 3 + R(t * 0.6), z + az * t, C.bark[2]);
  for (let n = 0; n < 6; n++) {
    const cx = x + R((r() - 0.5) * sp * 1.4), cz = z + R((r() - 0.5) * sp), cy = h + R(r() * 4) - 1, rr = 3 + r() * 2.5;
    ball(lv, cx, cy, cz, rr, () => (r() < 0.08 ? pick(C.leafGlow, r()) : pick(C.leaf, r())), 0.75);
  }
}

function buildGarden(r, deco, glow, leaves) {
  tree(deco, leaves, r, P.TREE_A[0], P.TREE_A[1], 22, 10);
  tree(deco, leaves, r, P.TREE_B[0], P.TREE_B[1], 20, 10);
  tree(deco, leaves, r, 20, 176, 16, 8);
  tree(deco, leaves, r, 318, 70, 18, 8);
  tree(deco, leaves, r, 100, 196, 12, 7);
  for (const [x, z] of [[96, 90], [28, 128], [104, 166], [10, 82], [118, 98], [80, 186]])
    for (let i = 0; i < 4; i++) {
      const fx = x + R((r() - 0.5) * 10), fz = z + R((r() - 0.5) * 8), h = 2 + R(r() * 3);
      for (let y = 0; y < h; y++) leaves.set(fx, y, fz, pick(C.stem, r()));
      const c = pick([0xe8d8ff, 0xc8e8ff, 0xffd8f0, 0xfff4d0], r());
      leaves.set(fx, h, fz, c);
      glow.set(fx, h + 1, fz, c);
    }
  const ham = new Vox(1);
  const [ax, az] = P.TREE_A, [bx] = P.TREE_B;
  for (let x = ax + 2; x < bx; x++) {
    const u = (x - ax - 2) / (bx - ax - 2), y = R(13 - Math.sin(u * Math.PI) * 6);
    for (let z = az + 2; z < az + 9; z++) ham.set(x, y, z, z === az + 2 || z === az + 8 ? C.clothHi[0] : (x + z) % 4 < 2 ? C.cloth[0] : C.cloth[1]);
  }
  const hammock = vmesh(ham, null, { jitter: 0.05 });
  hammock.castShadow = false;
  const fl = new THREE.Group(), stem = new Vox(1), bud = new Vox(1), open = new Vox(1);
  for (let y = 0; y < 8; y++) stem.set(0, y, 0, pick(C.stem, r()));
  for (const [x, y, z] of [[1, 2, 0], [2, 3, 0], [-1, 4, 0], [-2, 5, 1], [0, 3, 1], [0, 3, 2]]) stem.set(x, y, z, pick(C.stem, r()));
  ball(bud, 0, 0, 0, 2, () => pick(C.milk, r()), 1.5);
  bud.set(0, 3, 0, C.milk[1]);
  for (let a = 0; a < 6; a++) {
    const t = a * Math.PI / 3;
    for (let k = 1; k <= 4; k++) open.set(R(Math.cos(t) * k), R(k * 0.5) - (k > 3 ? 1 : 0), R(Math.sin(t) * k), k > 3 ? C.milk[1] : C.milk[0]);
  }
  ball(open, 0, 0, 0, 1.3, C.milkCore[0]);
  const stemM = vmesh(stem, null, { jitter: 0.05 });
  const budM = new THREE.Mesh(bud.geometry(0.03), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a3450 }));
  const openM = new THREE.Mesh(open.geometry(0.02), glowMat);
  budM.position.y = 9;
  openM.position.y = 9;
  openM.visible = false;
  fl.add(stemM, budM, openM);
  fl.position.set(P.FLOWER[0], 0, P.FLOWER[1]);
  return { hammock, flower: { group: fl, bud: budM, open: openM } };
}

function buildBottle(r) {
  const group = new THREE.Group(), glass = new Vox(1), cork = new Vox(1);
  for (let x = -5; x <= 3; x++)
    for (let y = -3; y <= 3; y++)
      for (let z = -3; z <= 3; z++) {
        const rr = x > 1 ? 1.4 : 3.1, d = Math.hypot(y, z);
        if (d > rr || d < rr - 1.1) continue;
        glass.set(x, y, z, d > rr - 0.6 ? 0xc8e8ff : 0xa8d0ff);
      }
  for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) if (Math.hypot(y, z) <= 3.1) glass.set(-6, y, z, 0xb8dcff);
  for (let x = 4; x <= 6; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) cork.set(x, y, z, x === 6 ? 0xc89a6a : 0xb0845a);
  const gm = new THREE.Mesh(glass.geometry(0.02), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, emissive: 0x203060, depthWrite: false }));
  gm.renderOrder = 3;
  gm.position.set(-0.5, -0.5, -0.5);
  const cm = new THREE.Mesh(cork.geometry(0.05), new THREE.MeshLambertMaterial({ vertexColors: true }));
  cm.position.set(-0.5, -0.5, -0.5);
  group.add(gm, cm);
  return { group, glass: gm, cork: cm };
}

function buildPlaza(r, deco) {
  for (let i = 0; i < 6; i++) {
    const [x, z] = starAt(i);
    disc(deco, R(x), 0, R(z), 2.6, 4, (a, j, b) => (j === 3 ? pick(C.trim, r()) : pick(C.stone, r())));
  }
  const gems = STARS.map((s, i) => {
    const m = littleStar(s.col, false);
    const [x, z] = starAt(i);
    m.scale.setScalar(0.55);
    m.position.set(x + 0.5, 7, z + 0.5);
    m.material.color.setScalar(0.25);
    return m;
  });
  const NL = 5, lines = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.3, 1.1), new THREE.MeshBasicMaterial({ color: 0xffffff }), NL);
  lines.material.color.setRGB(1.3, 1.35, 1.6);
  lines.frustumCulled = false;
  lines.castShadow = false;
  const segs = [];
  for (let k = 0; k < NL; k++) {
    const [ax, az] = starAt(ORDER[k]), [bx, bz] = starAt(ORDER[k + 1]);
    segs.push({ ax: ax + 0.5, az: az + 0.5, dx: bx - ax, dz: bz - az, L: Math.hypot(bx - ax, bz - az), yaw: Math.atan2(-(bz - az), bx - ax) });
  }
  const o = new THREE.Object3D();
  function setLines(prog) {
    for (let k = 0; k < NL; k++) {
      const s = segs[k], u = Math.max(0, Math.min(1, prog - k));
      o.position.set(s.ax + s.dx * u * 0.5, 0.4, s.az + s.dz * u * 0.5);
      o.rotation.set(0, s.yaw, 0);
      o.scale.set(Math.max(0.001, s.L * u), u > 0 ? 1 : 0.001, u > 0 ? 1 : 0.001);
      o.updateMatrix();
      lines.setMatrixAt(k, o.matrix);
    }
    lines.instanceMatrix.needsUpdate = true;
  }
  setLines(0);
  return { gems, lines, setLines };
}

function buildChest(r) {
  const group = new THREE.Group(), b = new Vox(1), l = new Vox(1);
  for (let x = -5; x < 5; x++) for (let z = -3; z < 4; z++) for (let y = 0; y < 5; y++) b.set(x, y, z, y === 4 || x === -5 || x === 4 ? C.gold[(x + y) & 1] : pick(C.stone, r()));
  for (let x = -5; x < 5; x++) for (let z = 0; z < 7; z++) for (let y = 0; y < 3; y++) if (y < 2 || (z > 0 && z < 6)) l.set(x, y, z, y === 2 || x === -5 || x === 4 ? C.gold[(x + z) & 1] : pick(C.stoneDark, r()));
  l.set(0, 0, 7, C.gold[2]);
  const bm = vmesh(b, null, { cast: true }), lm = vmesh(l, null, { jitter: 0.05 });
  lm.position.set(0, 5, -3);
  group.add(bm, lm);
  group.position.set(P.CHEST[0], 0, P.CHEST[1]);
  return { group, lid: lm };
}

function buildTelescope(r) {
  const group = new THREE.Group(), v = new Vox(1), tube = new Vox(1);
  for (const [a, b] of [[-3, 2], [3, 2], [0, -3]]) for (let y = 0; y < 9; y++) v.set(R(a * (1 - y / 10)), y, R(b * (1 - y / 10)), pick(C.wood, r()));
  ball(v, 0, 9, 0, 1.2, C.brass[0]);
  for (let x = -6; x <= 7; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(y) + Math.abs(z) < 2 + (x > 5 ? 1 : 0)) tube.set(x, y, z, x === 7 || x === -6 || x % 4 === 0 ? C.gold[0] : pick(C.brass, r()));
  const tm = vmesh(tube, null, { jitter: 0.05 });
  tm.position.set(0, 10, 0);
  tm.rotation.set(0, -0.9, 0.5);
  group.add(vmesh(v, null, { cast: true }), tm);
  group.position.set(P.TELESCOPE[0], 0, P.TELESCOPE[1]);
  return group;
}

function buildFake(r) {
  const group = new THREE.Group(), v = new Vox(1);
  disc(v, 0, 0, 0, 2.6, 4, (a, j) => (j === 3 ? pick(C.trim, r()) : pick(C.stoneDark, r())));
  const s = new Vox(1);
  for (const [x, y] of STAR_SHAPE) for (let z = -1; z <= 0; z++) s.set(x, y, z, (x + y) % 3 ? 0x9a9aac : 0x8a8a9c);
  const sm = new THREE.Mesh(s.geometry(0.1), new THREE.MeshLambertMaterial({ vertexColors: true }));
  sm.scale.setScalar(0.55);
  sm.position.set(0.5, 7, 0.5);
  sm.rotation.z = 0.35;
  group.add(vmesh(v, null, { jitter: 0.05 }), sm);
  group.position.set(P.FAKE[0], 0, P.FAKE[1]);
  return group;
}

function buildMirror(r) {
  const group = new THREE.Group(), v = new Vox(1), g = new Vox(1);
  for (let y = 0; y < 4; y++) v.set(0, y, 0, C.brass[1]);
  v.box(-2, 0, -1, 5, 1, 3, C.stoneDark[0]);
  for (let a = 0; a < 28; a++) {
    const t = a / 28 * Math.PI * 2;
    v.set(R(Math.cos(t) * 5), 11 + R(Math.sin(t) * 7), 0, a % 4 ? C.gold[0] : C.gold[2]);
  }
  for (let x = -4; x <= 4; x++) for (let y = -6; y <= 6; y++) if ((x / 4.6) ** 2 + (y / 6.6) ** 2 < 1) g.set(x, 11 + y, 0, (x + y) % 5 === 0 ? 0xc8d8ff : 0x7a8ad0);
  const gm = new THREE.Mesh(g.geometry(0), new THREE.MeshBasicMaterial({ vertexColors: true }));
  gm.material.color.setScalar(0.6);
  gm.position.z = 0.3;
  group.add(vmesh(v, null, { cast: true }), gm);
  group.position.set(P.MIRROR[0], 0, P.MIRROR[1]);
  return { group, glass: gm };
}

function buildRock(r) {
  const v = new Vox(1);
  ball(v, 0, 0, 0, 4.2, (i, j, k) => (Math.hypot(i - 2, j - 2, k - 3) < 1.8 || Math.hypot(i + 2, j, k - 3.5) < 1.3 ? pick(C.hornCrater, r()) : pick(C.horn, r())));
  const m = vmesh(v, null, { cast: true, jitter: 0.06 });
  m.position.set(-0.5, -0.5, -0.5);
  const g = new THREE.Group();
  g.add(m);
  return g;
}

function buildBud(r) {
  const group = new THREE.Group(), plant = new THREE.Group(), stem = new Vox(1), core = new Vox(1);
  for (let y = 0; y < 12; y++) stem.set(R(Math.sin(y * 0.4) * 0.8), y, 0, pick(C.stem, r()));
  for (const s of [-1, 1]) for (let k = 1; k <= 4; k++) for (let w = 0; w < 2; w++) stem.set(s * k, 3 + R(k * 0.5) + w, w, pick(C.stem, r()));
  ball(core, 0, 0, 0, 1.6, C.budTip[0]);
  const stemM = vmesh(stem, null, { jitter: 0.05 });
  const coreM = new THREE.Mesh(core.geometry(0), glowMat);
  coreM.position.y = 13;
  plant.add(stemM, coreM);
  const petals = [];
  const pmat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1840 });
  for (let i = 0; i < 5; i++) {
    const v = new Vox(1);
    for (let y = 0; y < 8; y++) for (let x = -2; x <= 2; x++) if (Math.abs(x) <= 2 - Math.floor(Math.abs(y - 3) / 2.2)) v.set(x, y, 0, y > 5 ? pick(C.budTip, r()) : pick(C.bud, r()));
    const g = v.geometry(0.04);
    g.translate(-0.5, 0, -2.2);
    const pm = new THREE.Mesh(g, pmat);
    const pv = new THREE.Group();
    pv.rotation.y = i * Math.PI * 2 / 5;
    pv.position.y = 11;
    pv.add(pm);
    plant.add(pv);
    petals.push(pm);
  }
  const mound = new Vox(1);
  for (let i = -7; i <= 7; i++) for (let k = -6; k <= 6; k++) for (let j = 0; j <= 4; j++) if ((i / 7) ** 2 + (k / 6) ** 2 + (j / 4.2) ** 2 <= 1) mound.set(i, j, k, j > 2 ? pick(C.dust, r()) : pick(C.cloudShade, r()));
  const moundM = vmesh(mound, null, { jitter: 0.06 });
  group.add(plant, moundM);
  group.position.set(P.BUD[0], 0, P.BUD[1]);
  return { group, plant, petals, mound: moundM, core: coreM };
}

function buildFace() {
  const closed = new Vox(1), open = new Vox(1), cx = 12, cy = 40;
  for (let i = -3; i <= 3; i++) closed.set(cx + i, cy + 4 - R(Math.sqrt(9 - i * i) * 0.6), 0, 0x6a5a3a);
  for (let i = -2; i <= 2; i++) for (let j = -3; j <= 3; j++) if ((i / 2.4) ** 2 + (j / 3.4) ** 2 < 1) open.set(cx + i, cy + 4 + j, 0, 0x2a2440);
  open.set(cx - 1, cy + 5, 1, 0xffffff);
  open.set(cx, cy + 6, 1, 0xffffff);
  for (let i = -2; i <= 1; i++) for (let j = 0; j < 2; j++) for (const m of [closed, open]) m.set(cx - 3 + i, cy - 2 + j, 0, C.blush);
  for (let i = -2; i <= 2; i++) {
    closed.set(cx + 2 + i, cy - 6 + R(Math.abs(i) * 0.4), 0, 0x8a6a4a);
    open.set(cx + 2 + i, cy - 7 + R(i * i * 0.3), 0, 0x8a4a5a);
  }
  const mk = (v) => {
    const m = new THREE.Mesh(v.geometry(0), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x302a20 }));
    m.position.z = 9.6;
    m.castShadow = false;
    return m;
  };
  const a = mk(closed), b = mk(open);
  b.visible = false;
  return { closed: a, open: b };
}

function lamp(v, gl, r, x, z, h = 14) {
  for (let y = 0; y < h; y++) v.set(x, y, z, y % 5 === 0 ? C.gold[2] : pick(C.trim, r()));
  v.box(x - 1, h, z - 1, 3, 1, 3, C.gold[0]);
  gl.box(x - 1, h + 1, z - 1, 3, 2, 3, C.window);
  v.set(x, h + 3, z, C.gold[0]);
}

export function buildProps(root, r) {
  const deco = new Vox(1), glow = new Vox(1), leaves = new Vox(1);
  const garden = buildGarden(r, deco, glow, leaves);
  const plaza = buildPlaza(r, deco);
  for (const [x, z] of P.LAMPS) lamp(deco, glow, r, x, z);
  const [tx, tz] = P.TOCK;
  for (let y = 0; y < 20; y++) deco.set(tx, y, tz, y % 6 === 0 ? C.gold[2] : pick(C.trim, r()));
  for (let a = 0; a < 14; a++) {
    const t = a / 13 * Math.PI * 1.3 - 0.4;
    deco.set(tx + R(Math.cos(t) * 4), 22 + R(Math.sin(t) * 4), tz, C.gold[a & 1]);
  }
  deco.box(tx - 3, 20, tz - 1, 7, 1, 3, C.wood[0]);
  glow.box(tx + 2, 15, tz, 2, 2, 1, C.window);
  disc(deco, P.CAT_HOME[0], 0, P.CAT_HOME[1], 5.4, 2, (i, j, k) => (j === 1 ? ((i + k) & 1 ? C.cloth[1] : C.cloth[0]) : C.cloth[2]));
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * Math.PI * 2;
    deco.set(R(POND.x + Math.cos(a) * (POND.r + 1.5)), 0, R(POND.z + Math.sin(a) * (POND.r + 1.5) / 1.15), i % 3 ? pick(C.stone, r()) : pick(C.stoneDark, r()));
  }
  for (const [x, z] of [[8, 60], [334, 160], [140, 214], [250, 214], [6, 196], [336, 20]]) {
    ball(glow, x, 1, z, 1.2, () => pick(C.crystal, r()), 2);
    deco.set(x + 1, 0, z + 1, C.stoneDark[0]);
  }
  for (const [x, z] of P.LAMPS.slice(0, 2)) glow.set(x, 0, z + 2, C.windowCool);
  const decoM = vmesh(deco, null, { cast: true, jitter: 0.06 });
  const glowM = vmesh(glow, glowMat, { jitter: 0 });
  glowM.castShadow = false;
  const leafM = vmesh(leaves, windMaterial(0.012, 6), { cast: true, jitter: 0.07 });
  root.add(decoM, glowM, leafM, garden.hammock, garden.flower.group, plaza.lines);
  for (const g of plaza.gems) root.add(g);

  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 40), waterMaterial());
  water.rotation.x = -Math.PI / 2;
  water.scale.set(POND.r + 0.5, (POND.r + 0.5) / 1.15, 1);
  water.position.set(POND.x, -1.2, POND.z);
  water.receiveShadow = false;
  root.add(water);

  const bottle = buildBottle(r);
  const chest = buildChest(r);
  const telescope = buildTelescope(r);
  const fake = buildFake(r);
  const mirror = buildMirror(r);
  const rock = buildRock(r);
  const bud = buildBud(r);
  const face = buildFace();
  root.add(bottle.group, chest.group, telescope, fake, mirror.group, rock, bud.group, face.closed, face.open);
  const rockBubble = makeBubble(), tinyBubble = makeBubble();
  root.add(rockBubble, tinyBubble);
  const kids = [0x5ab8ff, 0xffd84a, 0xff8ac8].map((c) => {
    const m = littleStar(c);
    m.scale.setScalar(0.6);
    root.add(m);
    return m;
  });
  return { garden, plaza, water, bottle, chest, telescope, fake, mirror, rock, bud, face, rockBubble, tinyBubble, kids };
}


