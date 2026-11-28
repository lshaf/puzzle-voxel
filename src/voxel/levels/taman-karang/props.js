import * as THREE from "three";
import { pick, glowMat } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P } from "./layout.js";
import { seaMaterial, seaTime } from "./sea.js";
import { kelp } from "./reef.js";

const R = Math.round;

function mesh(v, mat, cast = true, jitter = 0.06) {
  const m = new THREE.Mesh(v.geometry(jitter), mat ?? seaMaterial());
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

function ball(v, cx, cy, cz, rad, col) {
  const n = Math.ceil(rad);
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++)
      for (let k = -n; k <= n; k++) if (i * i + j * j + k * k <= rad * rad + 0.3) v.set(cx + i, cy + j, cz + k, typeof col === "function" ? col(i, j, k) : col);
}

let bubbleMat = null;
export function bubbleMaterial() {
  if (bubbleMat) return bubbleMat;
  bubbleMat = new THREE.ShaderMaterial({
    uniforms: { uTime: seaTime },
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
        vec3 col = mix(vec3(0.8, 0.98, 1.0), iri, 0.45) * (0.22 + rim * 0.6);
        float spot = smoothstep(0.95, 0.985, dot(normalize(vN), normalize(vec3(-0.4, 0.62, 0.66))));
        col = min(col + vec3(0.6) * spot, vec3(0.88));
        gl_FragColor = vec4(col, clamp(0.04 + rim * 0.45 + spot * 0.4, 0.0, 0.6));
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
export function makeBubble() {
  const m = new THREE.Mesh(sphere, bubbleMaterial());
  m.renderOrder = 6;
  m.castShadow = false;
  m.visible = false;
  return m;
}

function buildTurtle(r) {
  const group = new THREE.Group(), shell = new Vox(1), head = new Vox(1);
  for (let i = -12; i <= 12; i++)
    for (let k = -9; k <= 9; k++)
      for (let j = 0; j <= 8; j++) {
        const e = (i / 12.4) ** 2 + (k / 9.4) ** 2 + (j / 8.4) ** 2;
        if (e > 1) continue;
        const seam = (i + 12) % 6 === 0 || (k + 9 + (Math.floor((i + 12) / 6) % 2) * 3) % 6 === 0;
        const rim = j <= 1 && e > 0.72;
        shell.set(i, j + 2, k, rim ? pick(C.turtleRim, r()) : seam ? C.turtleShell[2] : j > 6 ? C.turtleShell[3] : pick(C.turtleShell, r()));
      }
  for (let i = -10; i <= 10; i++) for (let k = -7; k <= 7; k++) if ((i / 10.4) ** 2 + (k / 7.4) ** 2 <= 1) { shell.set(i, 1, k, pick(C.turtleBelly, r())); shell.set(i, 0, k, C.turtleBelly[0]); }
  for (let i = -16; i <= -12; i++) shell.set(i, 2, 0, C.turtle[1]);
  const body = mesh(shell);
  group.add(body);
  for (let i = 0; i <= 6; i++)
    for (let j = -2; j <= 2; j++)
      for (let k = -2; k <= 2; k++) if ((i - 3) ** 2 / 12 + j * j / 5 + k * k / 6 <= 1) head.set(i, j, k, j > 0 && r() < 0.4 ? C.turtle[0] : pick(C.turtle, r()));
  for (const s of [-1, 1]) {
    head.set(5, 1, s * 2, C.black);
    head.set(5, 2, s * 2, C.black);
    head.set(6, 2, s * 2, 0xffffff);
  }
  head.set(7, 0, 0, C.turtle[2]);
  head.set(7, -1, -1, 0xd06a7a);
  head.set(7, -1, 1, 0xd06a7a);
  const headM = mesh(head, null, false);
  headM.position.set(11, 4, 0);
  group.add(headM);
  const flips = [];
  for (const [fx, fz, len, w] of [[6, 1, 11, 4], [6, -1, 11, 4], [-8, 1, 6, 3], [-8, -1, 6, 3]]) {
    const v = new Vox(1);
    for (let k = 0; k < len; k++)
      for (let i = -w + Math.floor(k / 4); i <= w - Math.floor(k / 3); i++) v.set(i - Math.floor(k * 0.35), 0, fz * k, k > len - 3 ? C.turtle[0] : pick(C.turtle, r()));
    const fm = mesh(v, null, false);
    fm.position.set(fx, 3, fz * 8);
    fm.userData.side = fz;
    fm.userData.front = fx > 0;
    group.add(fm);
    flips.push(fm);
  }
  group.position.set(P.TURTLE_HOME[0], 0, P.TURTLE_HOME[1]);
  function update(t, s) {
    const tu = s.turtle;
    group.position.set(tu.x, tu.alt, tu.z);
    group.rotation.y = tu.yaw;
    group.rotation.z = Math.sin(t * 1.3) * 0.03 * (0.4 + tu.swim);
    const out = 1 - tu.hide;
    headM.position.x = 5 + out * 7;
    headM.position.y = 4 + Math.sin(t * 1.7) * 0.4 * out;
    headM.rotation.y = Math.sin(t * 0.6) * 0.25 * out + tu.look;
    headM.scale.setScalar(0.4 + out * 0.6);
    for (const f of flips) {
      const ph = f.userData.front ? 0 : 1.6, amp = (0.15 + tu.swim * 0.65) * out;
      f.rotation.x = f.userData.side * (Math.sin(t * (2 + tu.swim * 2.5) + ph) * amp + 0.15);
      f.rotation.y = f.userData.front ? Math.sin(t * 2 + ph) * 0.2 * tu.swim : 0;
      f.scale.setScalar(0.35 + out * 0.65);
    }
  }
  return { group, update, body };
}

function buildClam(r) {
  const group = new THREE.Group(), bot = new Vox(1), lid = new Vox(1), sand = new Vox(1);
  const rib = (i, k) => ((i + 9) % 4 < 2 ? C.coralTeal[0] : C.coralPurple[0]);
  for (let i = -9; i <= 9; i++)
    for (let k = -7; k <= 7; k++)
      for (let j = -5; j <= 0; j++) {
        const e = (i / 9.4) ** 2 + (k / 7.4) ** 2 + (j / 5.2) ** 2;
        if (e > 1) continue;
        const inner = e < 0.55 && j > -3;
        if (inner) continue;
        bot.set(i, j + 5, k, j === 0 ? (Math.abs(i) % 2 ? 0x7af0ff : 0x3ad2c0) : rib(i, k));
      }
  for (let i = -6; i <= 6; i++) for (let k = -4; k <= 4; k++) if ((i / 6.4) ** 2 + (k / 4.4) ** 2 <= 1) bot.set(i, 2, k, (i + k) % 3 ? 0x2a9ab8 : 0x6ae8ff);
  for (let i = -9; i <= 9; i++)
    for (let k = -7; k <= 7; k++)
      for (let j = 0; j <= 4; j++) {
        const e = (i / 9.4) ** 2 + (k / 7.4) ** 2 + (j / 4.6) ** 2;
        if (e > 1 || e < 0.5) continue;
        lid.set(i, j, k + 7, j === 0 ? (Math.abs(i) % 2 ? 0x7af0ff : 0x3ad2c0) : rib(i, k));
      }
  const botM = mesh(bot), lidM = mesh(lid);
  group.position.set(P.CLAM[0], 0, P.CLAM[1]);
  lidM.position.set(0, 5, -7);
  group.add(botM, lidM);
  for (let i = -14; i <= 14; i++)
    for (let k = -11; k <= 11; k++)
      for (let j = 0; j <= 12; j++) {
        const e = (i / 13.5) ** 2 + (k / 10.5) ** 2 + (j / 12) ** 2;
        if (e > 1 + Math.sin(i * 0.9 + k * 1.3) * 0.06) continue;
        sand.set(i, j, k, j > 6 ? C.sand[3] : (i + j * 2) % 5 === 0 ? C.ripple[0] : pick(C.sand, r()));
      }
  for (const [x, y, z] of [[3, 11, 2], [-4, 10, 4], [6, 9, 3], [0, 12, 0]]) sand.set(x, y, z, 0xfff0c0);
  const sandM = mesh(sand, null, false);
  sandM.position.set(P.CLAM[0], 0, P.CLAM[1]);
  const seeBase = new Vox(1), plank = new Vox(1);
  for (let j = 0; j < 4; j++) for (let i = -3 + j; i <= 3 - j; i++) for (let k = -3; k <= 3; k++) seeBase.set(i, j, k, j === 3 ? C.rock[2] : pick(C.rock, r()));
  for (let i = -11; i <= 11; i++) for (let k = -2; k <= 2; k++) plank.set(i, 0, k, Math.abs(i) > 9 ? C.wood[2] : pick(C.wood, r()));
  const baseM = mesh(seeBase), plankM = mesh(plank);
  baseM.position.set(P.SEESAW[0], 0, P.SEESAW[1]);
  plankM.position.set(P.SEESAW[0], 4.2, P.SEESAW[1]);
  const seesaw = new THREE.Group();
  seesaw.add(baseM, plankM);
  function update(t, s) {
    lidM.rotation.x = -s.clamOpen * 0.95 + Math.sin(t * 2.2) * 0.02 * (1 - s.clamOpen);
    sandM.visible = s.sand < 1;
    sandM.position.y = -s.sand * 10;
    sandM.scale.set(1 + s.sand * 0.3, Math.max(0.02, 1 - s.sand), 1 + s.sand * 0.3);
    plankM.rotation.z = -0.16 + s.tilt * 0.34;
  }
  return { group, sand: sandM, seesaw, update };
}

function buildCrown(r) {
  const group = new THREE.Group(), v = new Vox(1);
  for (let i = -7; i <= 7; i++)
    for (let k = -7; k <= 7; k++)
      for (let j = 0; j <= 4; j++) if (Math.hypot(i, j * 1.5, k) <= 7.3) v.set(i, j, k, Math.sin(i * 1.2 + Math.sin(k) * 2) > 0.3 ? C.brain[0] : C.brain[2]);
  for (let j = 4; j <= 10; j++) for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (i * i + k * k <= 5) v.set(i, j, k, j % 3 ? pick(C.coralPink, r()) : C.coralYellow[0]);
  for (const [sx, sz] of P.SOCKETS) {
    const n = Math.max(Math.abs(sx), Math.abs(sz));
    for (let t = 1; t <= n; t++) v.set(R(sx * t / n), 9 + Math.floor(t / 3), R(sz * t / n), pick(C.coralPink, r()));
    for (let i = -2; i <= 2; i++) for (let k = -2; k <= 2; k++) if (i * i + k * k <= 5 && i * i + k * k >= 2) v.set(R(sx) + i, 11, R(sz) + k, pick(C.gold, r()));
    v.set(R(sx), 10, R(sz), C.gold[2]);
  }
  for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (i * i + k * k <= 9) v.set(i, 11, k, i * i + k * k > 4 ? C.gold[1] : C.coralPink[2]);
  const body = mesh(v);
  group.position.set(P.CROWN[0], 0, P.CROWN[1]);
  group.add(body);
  const pv = new Vox(1);
  for (let j = 0; j < 9; j++) {
    const w = j < 6 ? Math.min(2, 1 + Math.floor(j / 2)) : 8 - j;
    for (let i = -w; i <= w; i++) pv.set(i, j, 0, Math.abs(i) === w || j > 6 ? C.coralPink[3] : j % 3 === 0 ? 0xffd0e0 : C.coralPink[0]);
  }
  const pg = pv.geometry(0.04);
  const petals = new THREE.InstancedMesh(pg, seaMaterial(), 6);
  petals.castShadow = false;
  group.add(petals);
  const mv = new Vox(1);
  ball(mv, 0, 0, 0, 3.2, (i, j, k) => (j > 1 && i < 1 ? 0xffffff : 0xfff0f6));
  const motherMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const mother = new THREE.Mesh(mv.geometry(0.03), motherMat);
  mother.position.set(0, 16, 0);
  group.add(mother);
  const o = new THREE.Object3D();
  let lastOpen = -1;
  function update(t, s) {
    const k = s.petal + Math.sin(t * 1.4) * 0.02;
    if (Math.abs(k - lastOpen) > 0.002) {
      lastOpen = k;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        o.position.set(Math.cos(a) * 2.2, 11.5, Math.sin(a) * 2.2);
        o.rotation.set(0, -a, 0);
        o.rotateY(Math.PI / 2);
        o.rotateX(0.32 - k * 1.1);
        o.updateMatrix();
        petals.setMatrixAt(i, o.matrix);
      }
      petals.instanceMatrix.needsUpdate = true;
    }
    motherMat.color.setScalar(0.4 + s.motherGlow * (2.2 + Math.sin(t * 3) * 0.3) + s.awake * 0.4);
    mother.position.y = 16 + s.petal * 1.5 + Math.sin(t * 1.6) * 0.3 * s.petal;
    mother.rotation.y = t * 0.4;
  }
  return { group, update, mother };
}

function buildShells(r) {
  const list = [];
  P.SHELLS.forEach(([x, z], n) => {
    const v = new Vox(1), base = C.shellNotes[n], c = new THREE.Color(base), pale = c.clone().lerp(new THREE.Color(0xffffff), 0.55).getHex();
    for (let j = 0; j <= 7; j++)
      for (let i = -6; i <= 6; i++) {
        if (Math.hypot(i, j * 1.05) > 6.4) continue;
        const ribv = Math.abs(Math.atan2(j, i) * 4) % 1.2 < 0.38;
        v.set(i, j + 1, 0, ribv ? pale : base);
        if (Math.hypot(i, j) < 5) v.set(i, j + 1, -1, base);
      }
    for (let i = -2; i <= 2; i++) v.set(i, 0, 0, pale);
    v.set(-3, 1, 0, pale);
    v.set(3, 1, 0, pale);
    const mat = seaMaterial({ emissive: 0x000000 });
    const m = mesh(v, mat, false);
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    m.rotation.x = -0.35;
    g.rotation.y = Math.atan2(P.CROWN[0] - x, P.CROWN[1] - z) + Math.PI;
    g.add(m);
    list.push({ group: g, mesh: m, mat, color: new THREE.Color(base) });
  });
  const tmp = new THREE.Color();
  function update(t, s) {
    for (let i = 0; i < list.length; i++) {
      const L = list[i], k = s.shellLit[i];
      L.mat.emissive.copy(tmp.copy(L.color).multiplyScalar(k * 0.9));
      L.mesh.scale.setScalar(1 + s.shellPop[i] * 0.18);
      L.mesh.position.y = s.shellPop[i] * 1.2 + Math.sin(t * 1.8 + i) * 0.15;
    }
  }
  return { list, update };
}

function buildTree(r) {
  const group = new THREE.Group(), trunk = new Vox(1), shelves = new Vox(1), star = new Vox(1);
  for (let j = 0; j <= 24; j++) {
    const rad = j < 3 ? 3.4 : j > 21 ? 2.6 : 2.3 + Math.sin(j * 0.7) * 0.3;
    for (let i = -4; i <= 4; i++) for (let k = -4; k <= 4; k++) if (i * i + k * k <= rad * rad) trunk.set(i, j, k, (j + i) % 5 === 0 ? pick(C.coralYellow, r()) : j % 4 === 0 ? C.coralOrange[2] : pick(C.coralOrange, r()));
  }
  for (const [a, h] of [[2.3, 6], [0.9, 11], [2.1, 16], [1.1, 21]]) {
    const dx = Math.cos(a), dz = Math.sin(a);
    for (let t = 2; t <= 6; t++) shelves.set(R(dx * t), h - 1 - (t < 4 ? 1 : 0), R(dz * t), pick(C.coralPink, r()));
    for (let i = -3; i <= 3; i++) for (let k = -3; k <= 3; k++) if (i * i + k * k <= 9) shelves.set(R(dx * 6) + i, h, R(dz * 6) + k, i * i + k * k > 5 ? C.coralPink[3] : pick(C.coralPink, r()));
    shelves.set(R(dx * 6) + 3, h + 1, R(dz * 6), 0xfff0f8);
  }
  for (const [dx, dz] of [[0, 0], [1, 0], [2, 0], [3, 0], [-1, 0], [-2, 0], [-3, 0], [0, 1], [0, 2], [0, 3], [0, -1], [0, -2], [1, 1], [-1, 1], [2, -2], [-2, -2], [1, -1], [-1, -1]]) star.set(dx, 0, dz, (Math.abs(dx) + Math.abs(dz)) % 2 ? 0xff7a4a : 0xffa060);
  star.set(-1, 1, 0, C.black);
  star.set(1, 1, 0, C.black);
  const trunkM = mesh(trunk), shelfM = mesh(shelves), starM = mesh(star, null, false);
  group.position.set(P.TREE[0], 0, P.TREE[1]);
  starM.position.set(0, 25.2, 0);
  shelfM.scale.set(0.01, 1, 0.01);
  shelfM.visible = false;
  group.add(trunkM, shelfM, starM);
  function update(t, s) {
    const k = s.coral;
    shelfM.visible = k > 0.01;
    shelfM.scale.set(Math.max(0.01, k), 0.4 + k * 0.6, Math.max(0.01, k));
    starM.rotation.y = Math.sin(t * 0.8) * 0.15 + s.giggle * Math.sin(t * 22) * 0.4;
    starM.rotation.z = s.giggle * Math.sin(t * 17) * 0.25;
    starM.position.y = 25.2 + s.giggle * Math.abs(Math.sin(t * 12)) * 0.8;
  }
  return { group, update, shelfAt: (i) => [[2.3, 6], [0.9, 11], [2.1, 16], [1.1, 21]][i] };
}

function buildSponge(r) {
  const v = new Vox(1);
  for (let i = -4; i <= 4; i++)
    for (let k = -3; k <= 3; k++)
      for (let y = 0; y < 3; y++) {
        if ((Math.abs(i) === 4 && Math.abs(k) === 3) || (y === 2 && (i * 2 + k * 3) % 5 === 0)) continue;
        v.set(i, y, k, y === 2 ? pick(C.sponge, r()) : pick(C.spongeDark, r()));
      }
  const m = mesh(v, null, false);
  m.position.set(P.SPONGE0[0], 0, P.SPONGE0[1]);
  return m;
}

function buildCurtain(r) {
  const v = new Vox(1);
  for (const [dx, dz, h] of [[-6, 1, 15], [-3, 3, 18], [0, 2, 16], [3, 4, 19], [6, 2, 14], [-1, 5, 12], [4, 0, 13]]) kelp(v, dx, dz, 0, h, r);
  for (let i = -6; i <= 6; i++) for (let y = 3; y < 9; y += 3) v.set(i, y + (i % 2), 2, pick(C.kelp, r()));
  const m = new THREE.Mesh(v.geometry(0.08), seaMaterial({ sway: 0.09, base: 0 }));
  m.castShadow = false;
  m.position.set(P.MOUTH[0], 0, P.MOUTH[1]);
  return m;
}

function buildPearl(hex) {
  const v = new Vox(1);
  ball(v, 0, 0, 0, 2.1, (i, j) => (j > 0 && i < 1 ? 0xffffff : hex));
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const m = new THREE.Mesh(v.geometry(0.03), mat);
  m.castShadow = false;
  return { mesh: m, mat };
}

function buildPlug(r) {
  const v = new Vox(1);
  for (let i = -2; i <= 2; i++) for (let j = 0; j < 5; j++) for (let k = -3; k <= 3; k++) if (Math.hypot(i, (j - 2) * 0.8, k * 0.7) < 2.8) v.set(i, j, k, r() < 0.3 ? pick(C.coralPurple, r()) : pick(C.rockDark, r()));
  const m = mesh(v, null, false);
  m.position.set(P.PLUG[0], 0, P.PLUG[1]);
  return m;
}

function buildPuffer(r) {
  const v = new Vox(1);
  ball(v, 0, 0, 0, 3.3, (i, j, k) => (j < -1 ? 0xfff0c0 : (i * 3 + k * 5 + j * 7) % 9 === 0 ? 0xc87a2a : 0xffc84a));
  for (const [x, y, z] of [[0, 4, 0], [0, -4, 0], [4, 0, 0], [-4, 0, 0], [0, 0, 4], [0, 0, -4], [3, 3, 0], [-3, 3, 0], [0, 3, 3], [0, 3, -3], [3, 0, 3], [-3, 0, -3]]) v.set(x, y, z, 0xf0e0b0);
  for (const s of [-1, 1]) {
    v.set(3, 1, s * 2, C.black);
    v.set(4, 1, s * 2, C.black);
    v.set(-4, 0, s, 0xffa030);
  }
  v.set(4, -1, 0, 0xe86a5a);
  v.set(-5, 0, 0, 0xffb040);
  v.set(-5, 1, 0, 0xffb040);
  const m = mesh(v, null, false);
  m.position.set(P.PUFFER[0], 10, P.PUFFER[1]);
  return m;
}

function buildSmallClam(r) {
  const g = new THREE.Group(), b = new Vox(1), l = new Vox(1), crab = new Vox(1);
  for (let i = -4; i <= 4; i++) for (let k = -3; k <= 3; k++) for (let j = -2; j <= 0; j++) if ((i / 4.4) ** 2 + (k / 3.4) ** 2 + (j / 2.4) ** 2 <= 1) b.set(i, j + 2, k, j === 0 ? 0xffe0ec : (i + 4) % 2 ? 0xff9ab8 : 0xffc0d4);
  for (let i = -4; i <= 4; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j <= 2; j++) if ((i / 4.4) ** 2 + (k / 3.4) ** 2 + (j / 2.4) ** 2 <= 1) l.set(i, j, k + 3, j === 0 ? 0xffe0ec : (i + 4) % 2 ? 0xff9ab8 : 0xffc0d4);
  crab.box(-1, 0, -1, 3, 2, 2, 0xe84a3a);
  for (const s of [-1, 1]) { crab.set(s * 2, 1, 0, 0xff6a4a); crab.set(s * 3, 2, 0, 0xff6a4a); crab.set(s * 1, 2, 0, C.black); }
  const bM = mesh(b, null, false), lM = mesh(l, null, false), cM = mesh(crab, null, false);
  lM.position.set(0, 2, -3);
  cM.position.set(0, 1.5, 0);
  g.add(bM, lM, cM);
  g.position.set(P.SMALL_CLAM[0], 0, P.SMALL_CLAM[1]);
  function update(t, s) {
    lM.rotation.x = -s.smallOpen * 1.0;
    cM.visible = s.smallOpen > 0.2;
    cM.position.y = 1.5 + s.smallOpen * 2.2;
    cM.rotation.z = Math.sin(t * 9) * 0.25 * s.smallOpen;
  }
  return { group: g, update };
}

function buildChest(r) {
  const g = new THREE.Group(), b = new Vox(1), l = new Vox(1);
  for (let i = -5; i <= 5; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j < 5; j++) b.set(i, j, k, Math.abs(i) === 5 || j === 4 || Math.abs(i) === 1 ? pick(C.gold, r()) : pick(C.wood, r()));
  for (let i = -5; i <= 5; i++) for (let k = -3; k <= 3; k++) for (let j = 0; j < 3; j++) if (j < 2 || Math.abs(k) < 2) l.set(i, j, k + 3, Math.abs(i) === 5 || Math.abs(i) === 1 ? pick(C.gold, r()) : pick(C.wood, r()));
  l.set(0, 1, 7, C.gold[1]);
  const bM = mesh(b), lM = mesh(l, null, false);
  lM.position.set(0, 5, -3);
  g.add(bM, lM);
  g.position.set(P.CHEST[0], -1, P.CHEST[1]);
  g.rotation.set(0.05, 0.35, -0.08);
  function update(t, s) {
    lM.rotation.x = -s.chestOpen * 1.1;
  }
  return { group: g, update };
}

function buildLanterns(root) {
  const v = new Vox(0.8);
  v.box(0, 0, 0, 3, 2, 2, 0xffffff);
  v.set(3, 1, 0, 0xffffff);
  v.set(-1, 0, 0, 0xc8f8ff);
  v.set(-1, 1, 1, 0xc8f8ff);
  v.set(-2, 0, 1, 0xc8f8ff);
  v.set(1, 3, 1, 0xfff8b0);
  const g = v.geometry(0);
  g.center();
  const n = 7, mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), n);
  mesh.material.color.setScalar(1.6);
  mesh.castShadow = false;
  mesh.frustumCulled = false;
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) mesh.setColorAt(i, col.setHex([0x8af4ff, 0xfff08a, 0xb4ffd8, 0xffb0e8][i % 4]));
  root.add(mesh);
  const o = new THREE.Object3D(), ph = Array.from({ length: n }, (_, i) => i * 0.9 + 0.3), px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  const home = [178, 18, 84], win = [P.WINDOW[0] + 3, 12, P.WINDOW[1]];
  for (let i = 0; i < n; i++) { px[i] = home[0]; py[i] = home[1]; pz[i] = home[2]; }
  function update(dt, t, call) {
    const k = Math.min(1, dt * 1.6);
    for (let i = 0; i < n; i++) {
      const a = t * (0.6 + i * 0.05) + ph[i];
      const cx = home[0] + (win[0] - home[0]) * call, cy = home[1] + (win[1] - home[1]) * call, cz = home[2] + (win[2] - home[2]) * call;
      const rr = 10 - call * 5;
      const tx = cx + Math.cos(a) * rr, ty = cy + Math.sin(a * 1.7) * 3, tz = cz + Math.sin(a) * rr * 0.6;
      const ox = px[i], oz = pz[i];
      px[i] += (tx - px[i]) * k;
      py[i] += (ty - py[i]) * k;
      pz[i] += (tz - pz[i]) * k;
      o.position.set(px[i], py[i], pz[i]);
      o.rotation.set(0, Math.atan2(-(pz[i] - oz), px[i] - ox + 0.0001), Math.sin(t * 8 + i) * 0.15);
      o.scale.setScalar(1 + Math.sin(t * 5 + i) * 0.1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  return { mesh, update };
}

export function buildProps(root, r) {
  const turtle = buildTurtle(r), clam = buildClam(r), crown = buildCrown(r), shells = buildShells(r), tree = buildTree(r);
  const sponge = buildSponge(r), curtain = buildCurtain(r), plug = buildPlug(r), puffer = buildPuffer(r), small = buildSmallClam(r), chest = buildChest(r);
  const pearls = [buildPearl(0xffd8e8), buildPearl(0xd0f0ff), buildPearl(0xfff0b8)];
  const saddle = makeBubble(), pearlBubble = makeBubble();
  root.add(turtle.group, clam.group, clam.sand, clam.seesaw, crown.group, tree.group, sponge, curtain, plug, puffer, small.group, chest.group, saddle, pearlBubble);
  for (const sh of shells.list) root.add(sh.group);
  for (const p of pearls) root.add(p.mesh);
  const lanterns = buildLanterns(root);
  return { turtle, clam, crown, shells, tree, sponge, curtain, plug, puffer, small, chest, pearls, saddle, pearlBubble, lanterns };
}
