import * as THREE from "three";
import { pick, glowMat } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, SHAFT_R } from "./layout.js";
import { lit, vmesh, mesh, ball, Boxes } from "./geo.js";

export const mineTime = { value: 0 };

let bubbleMat = null;
function bubbleMaterial() {
  if (bubbleMat) return bubbleMat;
  bubbleMat = new THREE.ShaderMaterial({
    uniforms: { uTime: mineTime },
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
        vec3 col = mix(vec3(0.85, 0.95, 1.0), iri, 0.5) * (0.22 + rim * 0.65);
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

function buildHeadframe(r) {
  const [sx, sz] = P.SHAFT;
  const w = new Boxes();
  const legs = [[-16, -12], [16, -12], [-16, 12], [16, 12]];
  for (const [a, b] of legs) w.add(sx + a, 23, sz + b, 2.2, 46, 2.2, 0, pick(C.woodDark, r()));
  for (const y of [15, 31, 45]) {
    for (const b of [-12, 12]) w.add(sx, y, sz + b, 34, 1.6, 1.6, 0, pick(C.wood, r()));
    for (const a of [-16, 16]) w.add(sx + a, y, sz, 1.6, 1.6, 26, 0, pick(C.wood, r()));
  }
  for (let a = -15; a <= 15; a += 3) w.add(sx + a, 46.4, sz, 2.6, 0.8, 26, 0, pick(C.plank, r()));
  for (const s of [-1, 1]) w.add(sx + s * 2.4, 51, sz, 1.4, 9, 1.4, 0, C.woodDark[0]);
  for (let y = 2; y < 46; y += 3.2) w.add(sx + 17.6, y, sz + 12, 0.6, 0.6, 3.4, 0, pick(C.wood, r()));
  for (const s of [-1.4, 1.4]) w.add(sx + 17.6, 23, sz + 12 + s * 1.2, 0.6, 46, 0.6, 0, C.woodDark[1]);
  for (let x = -13; x <= 13; x += 2.2) w.add(sx + x, 0.35, sz + 17, 2, 0.7, 12, 0, pick(C.plank, r()), 0.9 + r() * 0.2);
  for (const s of [-1, 1]) w.add(sx + s * 14, 0.9, sz + 17, 0.8, 1.2, 12.4, 0, C.woodDark[0]);
  const [wx, wz] = P.WINCH;
  for (const s of [-5, 5]) w.add(wx + s, 4, wz, 1.6, 8, 3, 0, pick(C.woodDark, r()));
  w.add(wx, 6, wz, 9, 4, 4, 0, pick(C.wood, r()));
  for (let i = -3; i <= 3; i++) w.add(wx + i, 6, wz, 0.9, 4.4, 4.4, 0, i % 2 ? 0xc8a070 : 0xb08a58);
  w.add(wx + 6.6, 6, wz + 2, 0.8, 0.8, 4, 0, C.iron[0]);
  w.add(wx + 6.6, 3.6, wz + 3.6, 0.8, 4, 0.8, 0, C.iron[0]);
  const frame = mesh(w.geometry(), lit, true);
  const stones = new Vox(1);
  for (let a = 0; a < 6.28; a += 0.07) {
    const rr = SHAFT_R + 0.6 + r() * 1.2, x = Math.round(sx + Math.cos(a) * rr), z = Math.round(sz + Math.sin(a) * rr);
    if (Math.sin(a) > 0.55) continue;
    stones.set(x, 0, z, pick(C.stone, r()));
    if (r() < 0.4) stones.set(x, 1, z, pick(C.stone, r()));
  }
  const stoneM = vmesh(stones, { jitter: 0.1 });
  const wv = new Vox(0.5);
  for (let i = -12; i <= 12; i++)
    for (let j = -12; j <= 12; j++) {
      const d = Math.hypot(i, j);
      if (d > 12.4) continue;
      const rim = d > 10.2, hub = d < 2.2, spoke = !rim && !hub && (Math.abs(i) < 0.8 || Math.abs(j) < 0.8 || Math.abs(i - j) < 0.8 || Math.abs(i + j) < 0.8);
      if (rim || hub || spoke) wv.set(i, j, 0, rim ? (d > 11.4 ? C.ironDark[0] : pick(C.iron, r())) : hub ? C.ironDark[1] : pick(C.wood, r()));
    }
  const wg = wv.geometry(0.04);
  wg.translate(-0.25, -0.25, -0.25);
  const wheel = mesh(wg, lit, false);
  wheel.position.set(sx, 53, sz);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshLambertMaterial({ color: 0xc8a878 }));
  rope.castShadow = false;
  const veil = new THREE.Mesh(new THREE.CircleGeometry(SHAFT_R + 0.5, 24), new THREE.MeshBasicMaterial({ color: 0x07040c, transparent: true, opacity: 0.88, depthWrite: false }));
  veil.rotation.x = -Math.PI / 2;
  veil.position.set(sx, -3, sz);
  veil.renderOrder = 2;
  return { frame, stones: stoneM, wheel, rope, veil };
}

function buildBucket(r) {
  const v = new Vox(0.6);
  for (let y = 0; y < 8; y++)
    for (let i = -5; i <= 5; i++)
      for (let k = -5; k <= 5; k++) {
        const d = Math.hypot(i, k), rr = 4 + y * 0.12;
        if (d > rr + 0.5) continue;
        if (y > 0 && d < rr - 0.6) continue;
        v.set(i, y, k, y === 1 || y === 6 ? C.ironDark[0] : pick(C.wood, r()));
      }
  for (let a = -5; a <= 5; a++) {
    const y = 8 + Math.round(Math.sqrt(Math.max(0, 25 - a * a)) * 0.8);
    v.set(a, y, 0, C.ironDark[1]);
  }
  const g = v.geometry(0.05);
  g.translate(-0.3, 0, -0.3);
  const group = new THREE.Group();
  group.add(mesh(g, lit, false));
  group.position.set(P.SHAFT[0], -48, P.SHAFT[1]);
  return group;
}

function buildOutcrop(r) {
  const [x0, z0, x1, z1] = P.OUT;
  const bars = new Boxes();
  for (let x = x0 + 4; x <= x1 - 4; x += 3.2) bars.add(x, 7.5, z1 - 2.4, 0.9, 13, 0.9, 0, pick(C.iron, r()));
  bars.add((x0 + x1) / 2, 14.2, z1 - 2.4, x1 - x0 - 6, 1.2, 1.4, 0, C.ironDark[0]);
  bars.add((x0 + x1) / 2, 2.2, z1 - 2.4, x1 - x0 - 6, 0.8, 1.2, 0, C.ironDark[1]);
  const barsM = mesh(bars.geometry(), lit, false);
  const g = new Vox(1);
  for (let x = Math.ceil(x0 + 4); x <= x1 - 4; x += 3) g.set(Math.round(x + 0.1), 14, z1 - 3, pick([0xff5ad8, 0x4af0ff, 0xa86aff, 0x9aff5a], r()));
  const shroom = (x, z, c) => {
    g.set(x, 0, z, 0xe8e0d0);
    g.set(x, 1, z, 0xe8e0d0);
    for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) g.set(x + a, 2, z + b, c);
    g.set(x, 3, z, c);
  };
  for (const [x, z] of [[x0 + 6, z0 + 5], [x0 + 12, z0 + 4], [x1 - 6, z0 + 5], [x1 - 10, z0 + 6], [x0 + 20, z0 + 4], [x0 + 7, z1 - 8], [x1 - 7, z1 - 7]]) shroom(Math.round(x), Math.round(z), pick([0x6ae8ff, 0xff8ad8, 0xb8ff6a], r()));
  for (const [x, z] of [[x0 - 5, 80], [x0 - 4, 93], [x1 + 4, 82], [x1 + 3, 92], [x1 + 8, 88]]) shroom(Math.round(x), z, pick([0x6ae8ff, 0xff8ad8], r()));
  const glowM = vmesh(g, { mat: glowMat, jitter: 0.1 });
  glowM.receiveShadow = false;
  return { bars: barsM, glow: glowM };
}

function batGeo() {
  const v = new Vox(0.5);
  ball(v, 0, 0, 0, 1.6, 2.2, 1.4, () => C.bat[0]);
  ball(v, 0, 3, 0, 1.5, 1.4, 1.4, () => C.bat[1]);
  for (const s of [-1, 1]) {
    v.set(s, 5, 0, C.bat[2]);
    v.set(s, 6, 0, C.bat[2]);
    v.set(s, 3, 1, 0xffffff);
    v.set(s, 3, 2, 0x1a1422);
  }
  v.set(0, 2, 2, 0xff9ab8);
  v.set(0, -3, 0, C.bat[2]);
  return v.geometry(0.03);
}

function wingGeo() {
  const v = new Vox(0.5);
  for (let i = 1; i <= 8; i++)
    for (let j = -3; j <= 3; j++) {
      const top = 2 - Math.floor(i / 4), bot = -3 + Math.floor(i / 2.5) - (i % 3 === 0 ? 1 : 0);
      if (j <= top && j >= bot) v.set(i, j, 0, j === top || i === 8 ? C.batWing[1] : C.batWing[0]);
    }
  const g = v.geometry(0.04);
  g.translate(0.25, 0.5, -0.25);
  return g;
}

function buildBats(r) {
  const N = 6, group = new THREE.Group();
  const body = new THREE.InstancedMesh(batGeo(), lit, N);
  const wm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const wings = new THREE.InstancedMesh(wingGeo(), wm, N * 2);
  body.castShadow = wings.castShadow = false;
  body.frustumCulled = wings.frustumCulled = false;
  group.add(body, wings);
  const [bx, bz] = P.BATS, [rx, rz] = P.ROOST;
  const B = [];
  for (let i = 0; i < N; i++) {
    B.push({
      a: [bx - 4 + (i % 3) * 3.4 + r(), 13.6 - (i % 2) * 1.2, bz - 3 + Math.floor(i / 3) * 5 + r()],
      b: [rx - 6 + i * 2.4, 24 + (i % 2) * 1.5, rz + 4 + (i % 3)],
      ph: r() * 6.28, sp: 0.8 + r() * 0.4,
    });
  }
  return { group, body, wings, B };
}

export function buildShaft(root, r) {
  const hf = buildHeadframe(r);
  const bucket = buildBucket(r);
  const bubble = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), bubbleMaterial());
  bubble.renderOrder = 6;
  bubble.visible = false;
  const out = buildOutcrop(r);
  const bats = buildBats(r);
  root.add(hf.frame, hf.stones, hf.wheel, hf.rope, hf.veil, bucket, bubble, out.bars, out.glow, bats.group);
  return { ...hf, bucket, bubble, out, bats };
}
