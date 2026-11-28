import * as THREE from "three";
import { VoxelModel, pick } from "../../kit.js";
import { C } from "./palette.js";
import { P, BR, SHRINE, PIT, SUN } from "./layout.js";

const lambert = () => new THREE.MeshLambertMaterial({ vertexColors: true });
const basic = () => new THREE.MeshBasicMaterial({ vertexColors: true });
const mesh = (m, mat, jitter = 0.05, shadow = false) => {
  const o = new THREE.Mesh(m.geometry(jitter), mat);
  o.castShadow = shadow;
  o.receiveShadow = true;
  return o;
};
const o3 = new THREE.Object3D(), va = new THREE.Vector3(), vb = new THREE.Vector3(), col = new THREE.Color();

function segment(im, i, ax, ay, az, bx, by, bz, w = 1) {
  va.set(ax, ay, az);
  vb.set(bx, by, bz);
  o3.position.copy(va).add(vb).multiplyScalar(0.5);
  o3.scale.set(w, w, Math.max(0.01, va.distanceTo(vb) + 0.25));
  if (va.distanceToSquared(vb) > 1e-6) o3.lookAt(vb);
  o3.updateMatrix();
  im.setMatrixAt(i, o3.matrix);
}

export function stoneModel(r) {
  const m = new VoxelModel(1), g = new VoxelModel(1);
  for (let x = -4; x < 4; x++)
    for (let y = 0; y < 8; y++)
      for (let z = -4; z < 4; z++) {
        const ex = Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)), ey = Math.abs(y - 3.5);
        if (ex > 3.6 && ey > 2.6) continue;
        if (ex > 2.6 && ey > 3.2) continue;
        m.set(x, y, z, y === 7 ? pick(C.gold, r()) : (x + y + z) % 5 === 0 ? C.gold[2] : pick([0xd89a3a, 0xc88a30, 0xe2a848], r()));
      }
  for (let x = -2; x <= 1; x++) for (let y = 2; y <= 5; y++) if (Math.hypot(x + 0.5, y - 3.5) < 1.9) g.set(x, y, 4, C.sun);
  for (const [x, y] of [[-3, 3], [2, 3], [-1, 6], [-1, 0], [-3, 6], [2, 6], [-3, 0], [2, 0]]) g.set(x, y, 4, C.gold[1]);
  for (let x = -2; x <= 1; x++) for (let z = -2; z <= 1; z++) if (Math.hypot(x + 0.5, z + 0.5) < 1.9) g.set(x, 8, z, C.sun);
  return { rock: m.geometry(0.06), glow: g.geometry(0) };
}

export function buildStones(r) {
  const { rock, glow } = stoneModel(r), rockMat = lambert(), glowMat = basic();
  glowMat.color.setScalar(1.2);
  const make = () => {
    const g = new THREE.Group(), body = new THREE.Group();
    const a = new THREE.Mesh(rock, rockMat), b = new THREE.Mesh(glow, glowMat);
    a.castShadow = true;
    a.receiveShadow = true;
    body.position.y = 4;
    a.position.y = b.position.y = -4;
    body.add(a, b);
    g.add(body);
    g.userData.body = body;
    return g;
  };
  return { list: [make(), make(), make()], glowMat };
}

export function buildVine(r) {
  const g = new THREE.Group();
  const bulb = new VoxelModel(1);
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 6; y++) for (let z = -5; z <= 5; z++) {
    const d = Math.hypot(x, (y - 1) * 1.2, z) + Math.sin(x * 1.7 + z * 2.3) * 0.6;
    if (d < 4.6) bulb.set(x, y, z, y > 3 ? pick(C.moss, r()) : (x + z) % 3 === 0 ? C.root[1] : pick(C.root, r()));
  }
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2;
    for (let i = 4; i < 9; i++) bulb.set(Math.round(Math.cos(a) * i), Math.max(0, 2 - (i >> 2)), Math.round(Math.sin(a) * i), pick(C.root, r()));
  }
  const curl = [[0, 7], [1, 8], [2, 9], [3, 10], [3, 11], [2, 12], [1, 12], [0, 11]];
  for (const [x, y] of curl) bulb.set(x, y, 0, C.leafHi[0]);
  for (const [x, y, z] of [[4, 9, 0], [5, 9, 0], [4, 8, 1], [-1, 8, 0], [-2, 9, 0], [-2, 8, -1]]) bulb.set(x, y, z, C.leaf[3]);
  const root = mesh(bulb, lambert(), 0.05, true);
  root.position.set(P.VINE[0], 0, P.VINE[1]);
  const budMat = basic();
  budMat.color.setScalar(1.6);
  const bud = new VoxelModel(1);
  bud.box(0, 0, 0, 2, 2, 2, 0xb8ff7a);
  const budMesh = new THREE.Mesh(bud.geometry(0), budMat);
  budMesh.position.set(-1, 10, -1);
  root.add(budMesh);
  const N = 16, segs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.4, 1), new THREE.MeshLambertMaterial(), N * 2);
  const lf = new VoxelModel(1);
  for (let x = -1; x <= 1; x++) for (let z = -4; z <= 4; z++) if (Math.abs(z) < 4 || x === 0) lf.set(x, 0, z, x === 0 ? C.leafHi[0] : pick(C.leaf, r()));
  const lgeo = lf.geometry(0.04);
  lgeo.translate(-0.5, -0.5, -0.5);
  const leaves = new THREE.InstancedMesh(lgeo, lambert(), N + 8);
  for (let i = 0; i < N * 2; i++) segs.setColorAt(i, col.setHex(pick(C.liana, r())));
  for (let i = 0; i < N + 8; i++) leaves.setColorAt(i, col.setHex(i < N ? 0xffffff : 0xd0ffb0));
  for (const im of [segs, leaves]) {
    im.frustumCulled = false;
    im.castShadow = false;
    im.receiveShadow = true;
  }
  g.add(root, segs, leaves);
  const A = [BR.n1 - 1, -0.6], B = BR.f0 + 2;
  const pts = new Float32Array((N + 1) * 3);
  function shape(s, t, grow, swing, zs) {
    const L = Math.max(0.02, grow);
    for (let i = 0; i <= N; i++) {
      const u = (i / N) * L;
      const hx = A[0] + Math.sin(u * 2.2) * 9 + Math.sin(t * 1.2 + u * 3 + s) * u * 2.6, hy = 1.5 - u * 22 + Math.sin(u * 3) * 4, hz = zs + Math.sin(t * 0.9 + u * 4) * u * 1.8;
      const bx = A[0] + u * (B - A[0]), by = -0.6 - Math.sin(u * Math.PI) * 1.4, bz = zs;
      const k = swing, lift = Math.sin(k * Math.PI) * 14 * u;
      pts[i * 3] = hx + (bx - hx) * k + Math.sin(k * Math.PI) * 6 * u;
      pts[i * 3 + 1] = hy + (by - hy) * k + lift;
      pts[i * 3 + 2] = hz + (bz - hz) * k;
    }
  }
  const mid = new Float32Array((N + 1) * 3);
  function update(t, grow, swing, plank, bulbK) {
    root.scale.setScalar(1 + bulbK * 0.25);
    budMesh.visible = grow < 0.01;
    for (let s = 0; s < 2; s++) {
      shape(s * 2, t, grow, swing, BR.z + (s ? 3 : -3));
      for (let i = 0; i < N; i++) {
        const show = grow > 0.01;
        segment(segs, s * N + i, pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2], pts[i * 3 + 3], pts[i * 3 + 4], pts[i * 3 + 5], show ? 1 : 0);
      }
      if (s === 0) mid.set(pts);
    }
    for (let i = 0; i < N; i++) {
      const k = Math.min(1, Math.max(0, plank * 1.6 - (i / N) * 0.6));
      o3.position.set(mid[i * 3] + 0.5, mid[i * 3 + 1] + 0.4, BR.z);
      o3.rotation.set(0, Math.PI / 2, (i % 2 ? 0.08 : -0.08) * (1 - k));
      o3.scale.set(1.6 * k, 1, 1.05 * k);
      o3.updateMatrix();
      leaves.setMatrixAt(i, o3.matrix);
    }
    for (let j = 0; j < 8; j++) {
      const i = 2 + j * 2, k = Math.min(1, grow * 1.4) * (1 - plank);
      o3.position.set(mid[i * 3], mid[i * 3 + 1], mid[i * 3 + 2] + (j % 2 ? 1.5 : -1.5));
      o3.rotation.set(j % 2 ? 0.6 : -0.6, j * 1.3, 0.3);
      o3.scale.set(0.5 * k, 1, 0.5 * k);
      o3.updateMatrix();
      leaves.setMatrixAt(N + j, o3.matrix);
    }
    segs.instanceMatrix.needsUpdate = true;
    leaves.instanceMatrix.needsUpdate = true;
  }
  return { group: g, update };
}

export function buildCurtain(r) {
  const g = new THREE.Group(), NS = 10, NJ = 13, xs = [];
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 2.3, 1.5), new THREE.MeshLambertMaterial(), NS * NJ);
  im.frustumCulled = false;
  im.castShadow = false;
  for (let i = 0; i < NS; i++) {
    xs.push(SHRINE.g0 + 0.8 + (i / (NS - 1)) * (SHRINE.g1 - SHRINE.g0 - 1.6));
    for (let j = 0; j < NJ; j++) {
      const v = r();
      im.setColorAt(i * NJ + j, col.setHex(v < 0.12 ? (r() < 0.5 ? C.pink : C.yellow) : v < 0.45 ? pick(C.leaf, r()) : pick(C.liana, r())));
    }
  }
  g.add(im);
  const len = (i) => NJ - ((i * 7) % 3);
  function update(t, part, billow) {
    for (let i = 0; i < NS; i++) {
      const side = xs[i] < 60 ? -1 : 1, edge = Math.abs(xs[i] - 60) / 8;
      for (let j = 0; j < NJ; j++) {
        const k = j / NJ, on = j < len(i);
        const sway = Math.sin(t * 1.4 + i * 0.7 + j * 0.3) * k * 0.9;
        const px = xs[i] + sway + side * part * Math.pow(k, 0.7) * (9 - edge * 3) * (0.4 + 0.6 * Math.min(1, k * 2));
        const py = 27 - j * 2.1 * (1 - part * 0.35 * k) + part * k * 6;
        const pz = SHRINE.z1 - 1 - billow * Math.sin(k * Math.PI * 0.9) * 7 + Math.cos(t + i) * 0.3 * k - part * k * 2;
        o3.position.set(px, py, pz);
        o3.rotation.set(billow * k * 0.6, 0, sway * 0.2 + side * part * k * 0.9);
        o3.scale.setScalar(on ? 1 : 0);
        o3.updateMatrix();
        im.setMatrixAt(i * NJ + j, o3.matrix);
      }
    }
    im.instanceMatrix.needsUpdate = true;
  }
  return { group: g, update };
}

export function buildFan(r) {
  const hub = new THREE.Group();
  hub.position.set(P.FAN[0], P.HUB_Y, P.FAN[1] + 2.5);
  const spin = new THREE.Group();
  hub.add(spin);
  const arms = new VoxelModel(1), blades = new VoxelModel(1);
  for (let x = -2; x <= 1; x++) for (let y = -2; y <= 1; y++) for (let z = 0; z < 2; z++) arms.set(x, y, z, Math.abs(x + 0.5) + Math.abs(y + 0.5) < 2 ? C.gold[2] : C.wood[2]);
  for (let a = 0; a < 4; a++) {
    for (let i = 2; i < 13; i++) {
      const [x, y] = [[i, 0], [-1, i], [-i - 1, -1], [0, -i - 1]][a];
      arms.set(x, y, 1, i % 4 === 0 ? 0xa8b850 : 0xc8d070);
    }
    for (let i = 4; i < 14; i++)
      for (let w = 0; w < 5 - Math.abs(i - 9) * 0.4; w++) {
        const [x, y] = [[i, -1 - w], [w, i], [-i - 1, w], [-1 - w, -i - 1]][a];
        blades.set(x, y, 1 + (w > 3 ? 1 : 0), w === 0 ? C.leafHi[0] : pick(C.leaf, r()));
      }
  }
  spin.add(mesh(arms, lambert(), 0.05, true));
  const bl = mesh(blades, lambert(), 0.05, true), bladeG = new THREE.Group();
  bladeG.add(bl);
  spin.add(bladeG);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1), new THREE.MeshLambertMaterial({ color: C.rope }));
  segment({ setMatrixAt: (i, m) => rope.matrix.copy(m) }, 0, P.FAN[0], 7, P.FAN[1] + 2.5, P.LIFT[0] + 10, 45, P.LIFT[1] + 1);
  rope.matrixAutoUpdate = false;
  function update(angle, leaf) {
    spin.rotation.z = angle;
    bladeG.scale.setScalar(Math.max(0.001, leaf));
    bladeG.visible = leaf > 0.01;
  }
  return { group: hub, rope, update };
}

export function buildLift(r) {
  const g = new THREE.Group(), plat = new THREE.Group();
  const m = new VoxelModel(1);
  for (let x = -9; x < 9; x++) for (let z = -5; z < 5; z++) m.set(x, 0, z, (x + 9) % 3 === 0 ? C.wood[2] : pick(C.wood, r()));
  for (let x = -9; x < 9; x++) for (const z of [-5, 4]) m.set(x, 1, z, C.wood[2]);
  plat.add(mesh(m, lambert(), 0.05, true));
  plat.position.set(P.LIFT[0], 0, P.LIFT[1]);
  const ropes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 1), new THREE.MeshLambertMaterial({ color: C.rope }), 4);
  ropes.frustumCulled = false;
  g.add(plat, ropes);
  function update(y) {
    plat.position.y = y;
    let i = 0;
    for (const dx of [-8, 7]) for (const dz of [-4, 3]) segment(ropes, i++, P.LIFT[0] + dx + (dx < 0 ? -0.2 : 0.2), 44, P.LIFT[1] + dz * 0.3, P.LIFT[0] + dx, y + 1.5, P.LIFT[1] + dz, 1);
    ropes.instanceMatrix.needsUpdate = true;
  }
  return { group: g, plat, update };
}

export function buildFlower(r) {
  const g = new THREE.Group();
  g.position.set(PIT.x, -PIT.d, PIT.z);
  const bend = new THREE.Group();
  g.add(bend);
  const stem = new VoxelModel(1);
  for (let y = 0; y < 20; y++) for (let x = -1; x < 1; x++) for (let z = -1; z < 1; z++) stem.set(x, y, z, y % 5 === 0 ? C.leafDark[0] : C.fern[1]);
  for (const [y, s] of [[6, 1], [12, -1]]) for (let i = 1; i < 6; i++) for (let w = -1; w <= 1; w++) stem.set(s * i, y + Math.round(Math.sin(i * 0.6) * 2), w, w === 0 ? C.leafHi[0] : C.leaf[2]);
  const stemMesh = mesh(stem, lambert(), 0.04, true);
  const stemG = new THREE.Group();
  stemG.add(stemMesh);
  bend.add(stemG);
  const head = new THREE.Group(), pet = new VoxelModel(1), core = new VoxelModel(1);
  for (let a = 0; a < 6; a++) {
    const t = (a / 6) * Math.PI * 2, ca = Math.cos(t), sa = Math.sin(t);
    for (let i = 2; i < 9; i++)
      for (let w = -2; w <= 2; w++) {
        if (Math.abs(w) > Math.sin(((i - 2) / 7) * Math.PI) * 2.6) continue;
        pet.set(Math.round(ca * i - sa * w), Math.round((i - 2) * 0.35), Math.round(sa * i + ca * w), i > 6 ? C.white : Math.abs(w) > 1 ? C.pink : 0xff4a8a);
      }
  }
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (Math.hypot(x, z) < 2.5) core.set(x, 0, z, (x + z) % 2 ? C.yellow : C.sun);
  const petals = mesh(pet, lambert(), 0.04, true), coreMat = basic();
  coreMat.color.setScalar(1.3);
  const coreMesh = new THREE.Mesh(core.geometry(0), coreMat);
  head.add(petals, coreMesh);
  bend.add(head);
  const seed = new VoxelModel(1);
  seed.box(-1, 0, -1, 2, 2, 2, 0xc8ff7a);
  seed.set(0, 2, 0, 0x9cff5a);
  const seedMat = basic();
  const seedMesh = new THREE.Mesh(seed.geometry(0), seedMat);
  seedMesh.position.set(P.SEED[0], 0.2, P.SEED[1] + 7);
  function update(grow, open, tilt, reveal, t) {
    const h = grow * 18;
    stemG.scale.set(1, Math.max(0.01, grow), 1);
    stemG.visible = grow > 0.01;
    head.visible = grow > 0.05;
    head.position.y = h;
    head.scale.setScalar(0.3 + 0.7 * open);
    petals.scale.y = 0.4 + open;
    bend.rotation.x = tilt * 0.7;
    head.rotation.y = t * 0.2 * open;
    seedMesh.visible = reveal > 0.02 && grow < 0.05;
    seedMesh.scale.setScalar(0.4 + reveal * 0.6 + Math.sin(t * 4) * 0.08 * reveal);
    seedMat.color.setScalar(0.5 + reveal * 1.6 + Math.sin(t * 4) * 0.3 * reveal);
  }
  const headWorld = new THREE.Vector3();
  function headPos(grow, tilt) {
    const h = grow * 18 + 1, a = tilt * 0.7;
    return headWorld.set(PIT.x, g.position.y + Math.cos(a) * h, PIT.z + Math.sin(a) * h);
  }
  return { group: g, seed: seedMesh, update, headPos };
}

export function buildSneeze(r) {
  const g = new THREE.Group();
  g.position.set(P.SNEEZE[0], 0, P.SNEEZE[1]);
  const base = new VoxelModel(1);
  for (let y = 0; y < 10; y++) base.set(0, y, 0, C.fern[0]);
  for (const s of [-1, 1]) for (let i = 1; i < 6; i++) for (let w = -1; w <= 1; w++) base.set(s * i, 2 + Math.round(Math.sin(i * 0.5) * 2), w, w ? C.leaf[2] : C.leafHi[0]);
  const head = new THREE.Group(), hm = new VoxelModel(1);
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 6; y++) for (let z = -3; z <= 3; z++) {
    const d = Math.hypot(x, (y - 3) * 0.9, z);
    if (d > 3.4 || d < 2.2) continue;
    hm.set(x, y, z, y > 4 ? C.orange : y > 1 ? (x + z) % 2 ? C.yellow : C.orange : C.leaf[1]);
  }
  hm.set(0, 3, 3, 0x2a2a2a);
  hm.set(-1, 4, 3, 0x2a2a2a);
  hm.set(1, 4, 3, 0x2a2a2a);
  const hmesh = mesh(hm, lambert(), 0.04);
  hmesh.position.y = 0;
  head.add(hmesh);
  head.position.y = 9;
  g.add(mesh(base, lambert(), 0.04), head);
  function update(puff, recoil, t) {
    head.scale.setScalar(1 + puff * 0.45 + Math.sin(t * 2) * 0.03);
    head.rotation.x = -recoil * 0.7 + Math.sin(t * 1.3) * 0.05;
    head.position.z = -recoil * 2;
  }
  return { group: g, head, update };
}

export function buildBeam() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 }, uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vP;
      void main() {
        vP = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uK, uTime;
      varying vec3 vP;
      void main() {
        float fade = smoothstep(260.0, 20.0, vP.y) * smoothstep(-2.0, 10.0, vP.y);
        float band = 0.75 + 0.25 * sin(vP.y * 0.12 - uTime * 4.0);
        float edge = 1.0 - smoothstep(4.0, 10.0, length(vP.xz));
        gl_FragColor = vec4(vec3(1.0, 0.86, 0.5) * fade * band * (0.35 + edge * 0.65) * uK, 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const g = new THREE.BoxGeometry(20, 280, 20, 1, 1, 1);
  g.translate(0, 140, 0);
  const m = new THREE.Mesh(g, mat);
  m.position.set(120, 0, 44);
  m.visible = false;
  m.renderOrder = 3;
  return { mesh: m, mat };
}

export function shadowRoof() {
  const h = 12, sx = SUN[0] / SUN[1], sz = SUN[2] / SUN[1];
  const w = SHRINE.x1 - SHRINE.x0 - 8, d = SHRINE.z1 - SHRINE.z0 - 8;
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 1, d), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
  m.position.set((SHRINE.x0 + SHRINE.x1) / 2 + sx * h, h, (SHRINE.z0 + SHRINE.z1) / 2 + sz * h);
  m.castShadow = true;
  m.receiveShadow = false;
  m.renderOrder = -1;
  return m;
}

export function buildCatnip(r) {
  const g = new THREE.Group(), m = new VoxelModel(1);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, h = 4 + (i % 3);
    for (let y = 0; y < h; y++) m.set(Math.round(Math.cos(a) * y * 0.3), y, Math.round(Math.sin(a) * y * 0.3), C.fern[2]);
    for (let y = 1; y < h; y += 2) for (const s of [-1, 1]) m.set(Math.round(Math.cos(a) * y * 0.3) + s, y, Math.round(Math.sin(a) * y * 0.3), pick(C.leafHi, r()));
    m.set(Math.round(Math.cos(a) * h * 0.3), h, Math.round(Math.sin(a) * h * 0.3), C.purple);
    m.set(Math.round(Math.cos(a) * h * 0.3), h + 1, Math.round(Math.sin(a) * h * 0.3), 0xd8a8ff);
  }
  g.add(mesh(m, lambert(), 0.04));
  g.position.set(P.BISCUIT[0] - 9, 0, P.BISCUIT[1] + 3);
  g.scale.setScalar(0.001);
  return g;
}
