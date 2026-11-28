import * as THREE from "three";
import { pick, windMaterial } from "../../kit.js";
import { Vox, mergeGeo, solid, lambert } from "./vox.js";
import { C } from "./palette.js";

function okiMaterial(clock) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = clock;
    sh.vertexShader = "uniform float uTime;\nattribute float aT;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float ang = atan(position.z, position.x);
      float wv = sin(uTime * 2.6 + ang * 3.0 - aT * 5.0) * aT;
      transformed.x += cos(ang) * wv * 1.6;
      transformed.z += sin(ang) * wv * 1.6;
      transformed.y += sin(uTime * 2.0 + ang * 2.0 + aT * 4.0) * aT * 1.4;`,
    );
  };
  m.customProgramCacheKey = () => "telukOki";
  return m;
}

export function buildOki(r, clock) {
  const body = new Vox(1), legs = new Vox(1);
  for (let x = -6; x <= 6; x++)
    for (let y = -2; y <= 9; y++)
      for (let z = -5; z <= 6; z++) {
        const yy = (y - 3) / 6.4, d = (x * x) / 30 + yy * yy + (z * z) / 26;
        if (d > 1) continue;
        let c = y > 6 ? C.oki[1] : pick(C.oki, r());
        if ((x * 7 + y * 3 + z * 5) % 11 === 0 && y > 3) c = C.okiSpot;
        body.set(x, y, z, c);
      }
  const face = (x, y, c) => {
    const yy = (y - 3) / 6.4, k = 1 - (x * x) / 30 - yy * yy;
    body.set(x, y, Math.floor(Math.sqrt(Math.max(0, k) * 26)) + 1, c);
  };
  for (const ex of [-3, 2]) {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) face(ex + i, 2 + j, 0xffffff);
    face(ex + 1, 2, C.ink);
    face(ex + 1, 3, C.ink);
    face(ex, 4, 0xffffff);
  }
  face(-5, 1, 0xff6a8a);
  face(5, 1, 0xff6a8a);
  face(-1, 0, C.okiDark);
  face(0, 0, C.okiDark);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    for (let j = 0; j < 13; j++) {
      const d = 3 + j * 0.85, y = -2 - j * 0.3 + (j > 9 ? (j - 9) * 0.8 : 0);
      const x = Math.round(Math.cos(a) * d), z = Math.round(Math.sin(a) * d), yy = Math.round(y);
      const c = j % 3 === 1 ? C.okiSpot : pick(C.oki, r());
      legs.set(x, yy, z, c);
      if (j < 7) legs.set(x, yy - 1, z, C.okiDark);
    }
  }
  const geo = mergeGeo([{ g: body.geometry(0.04), k: () => 0 }, { g: legs.geometry(0.04), k: (x, y, z) => Math.min(1, Math.max(0, (Math.hypot(x, z) - 2.5) / 10)) }], "aT");
  const mat = okiMaterial(clock);
  const mesh = solid(geo, mat);
  mesh.scale.setScalar(0.8);
  return { mesh, mat };
}

export function buildJar(r) {
  const m = new Vox(1);
  for (let y = 0; y <= 11; y++) {
    const rad = y < 7 ? 4.6 - Math.abs(y - 3.5) * 0.35 : y < 10 ? 2.2 : 3;
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const d = Math.hypot(x, z);
        if (d > rad + 0.3) continue;
        if (y >= 8 && d < rad - 1.1) continue;
        m.set(x, y, z, y === 11 ? C.jarDark : r() < 0.12 ? pick(C.barnacle, r()) : y === 5 ? C.jarDark : pick(C.jar, r()));
      }
  }
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) m.set(x, 9, z, 0x1a1018);
  return solid(m.geometry(0.06));
}

export function buildClam(r) {
  const lo = new Vox(1), hi = new Vox(1);
  for (let x = -6; x <= 6; x++)
    for (let z = -5; z <= 4; z++) {
      const e = (x * x) / 40 + (z * z) / 26;
      if (e > 1) continue;
      const wav = Math.round(Math.sin(x * 1.1) * 0.8);
      for (let y = 0; y <= 2 + wav; y++) lo.set(x, y, z, y === 2 + wav && e > 0.6 ? 0xb8a8f0 : e < 0.5 && y > 0 ? C.clamIn : pick(C.clam, r()));
      for (let y = 0; y <= 2 - Math.round(e); y++) hi.set(x, y, z + 5, (x & 1) === 0 ? pick(C.clam, r()) : 0xa898e8);
    }
  const low = solid(lo.geometry(0.06));
  const top = solid(hi.geometry(0.06));
  top.position.set(0, 2.5, -5);
  const pearlMat = new THREE.MeshBasicMaterial({ color: 0xfff0f8 });
  const pm = new Vox(1);
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) < 3) pm.set(x, y, z, 0xffffff);
  const pg = pm.geometry(0);
  pg.translate(-0.5, -0.5, -0.5);
  const pearl = solid(pg, pearlMat);
  pearl.scale.setScalar(0.9);
  const g = new THREE.Group();
  const hinge = new THREE.Group();
  hinge.position.set(0, 0, -4);
  top.position.set(0, 2.5, -1);
  hinge.add(top);
  g.add(low, hinge);
  return { group: g, hinge, pearl, pearlMat };
}

export function buildConch(r, col) {
  const m = new Vox(1);
  for (let i = 0; i < 7; i++) {
    const rad = 2.3 - i * 0.3, cx = i * 0.7, cy = i * 0.45;
    for (let x = -3; x <= 3; x++)
      for (let y = -3; y <= 3; y++)
        for (let z = -3; z <= 3; z++) {
          if (x * x + y * y + z * z > rad * rad + 0.3) continue;
          m.set(Math.round(cx + x), Math.round(cy + y), z, (i + y) % 3 === 0 ? 0xffffff : col);
        }
  }
  for (let y = -1; y <= 1; y++) m.set(-3, y, 0, 0xffe8f0);
  const g = m.geometry(0.05);
  g.translate(-1.5, 2, 0);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: col, emissiveIntensity: 0 });
  const mesh = solid(g, mat);
  mesh.scale.setScalar(0.8);
  return { mesh, mat };
}

export function buildAnchor(r) {
  const m = new Vox(1);
  for (let y = 0; y <= 12; y++) m.set(0, y, 0, pick(C.iron, r()));
  for (let x = -4; x <= 4; x++) m.set(x, 10, 0, pick(C.iron, r()));
  for (const [x, y] of [[-1, 13], [1, 13], [-1, 14], [1, 14], [0, 15]]) m.set(x, y, 0, C.iron[1]);
  for (let i = 1; i <= 5; i++) {
    const y = Math.round(Math.pow(i / 5, 2) * 4);
    m.set(i, y, 0, pick(C.iron, r()));
    m.set(-i, y, 0, pick(C.iron, r()));
  }
  for (const s of [-1, 1]) {
    m.set(s * 5, 5, 0, C.iron[2]);
    m.set(s * 6, 5, 0, C.iron[2]);
    m.set(s * 5, 6, 0, C.iron[2]);
  }
  for (let y = 2; y <= 8; y += 3) m.set(0, y, 1, pick(C.barnacle, r()));
  const g = m.geometry(0.06);
  g.translate(-0.5, 0, -0.5);
  return solid(g, null, true);
}

export function buildKelp(r, cx, cz, floor) {
  const m = new Vox(1);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2, d = 3 + r() * 4, x0 = Math.round(cx + Math.cos(a) * d), z0 = Math.round(cz + Math.sin(a) * d);
    const h = 7 + Math.floor(r() * 5);
    for (let y = 0; y < h; y++) {
      const k = y / h, x = Math.round(x0 + (cx - x0) * Math.sin(k * Math.PI) * 0.8), z = Math.round(z0 + (cz - z0) * Math.sin(k * Math.PI) * 0.8);
      m.set(x, floor + y, z, y === h - 1 ? 0x9ad86a : pick(C.kelp, r()));
      if (y % 3 === 1) m.set(x + 1, floor + y, z, pick(C.kelp, r()));
    }
  }
  const g = m.geometry(0.06);
  const mesh = new THREE.Mesh(g, windMaterial(0.09, floor));
  mesh.receiveShadow = true;
  return mesh;
}

export function buildChain(n) {
  const g = new THREE.BoxGeometry(1.3, 0.7, 0.7);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ color: 0x5a5a72 }), n);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  return mesh;
}

export function buildPole(r) {
  const m = new Vox(1);
  for (let y = -2; y <= 15; y++) for (let x = 0; x <= 1; x++) for (let z = 0; z <= 1; z++) m.set(x, y, z, y >= 0 && y % 4 < 2 ? (y % 8 < 2 ? 0xf0e8e0 : 0xe85a5a) : pick(C.wood, r()));
  for (let y = 13; y <= 15; y++) for (let x = 2; x <= 5; x++) m.set(x, y, 0, y === 14 && x === 5 ? 0xffd25a : 0xff8a5a);
  for (const [x, y] of [[-1, 9], [2, 10], [-1, 5]]) m.set(x, y, 0, pick(C.star, r()));
  const g = m.geometry(0.05);
  g.translate(-1, 0, -1);
  return solid(g, null, true);
}

export function buildBottle(r) {
  const m = new Vox(1);
  for (let x = 0; x <= 5; x++) for (let y = 0; y <= 1; y++) for (let z = 0; z <= 1; z++) m.set(x, y, z, x === 5 ? 0xc8a070 : x > 3 ? 0x5ab48a : r() < 0.3 ? 0xfff4d8 : 0x6ac49a);
  const g = m.geometry(0.05);
  g.translate(-3, 0, -1);
  const mesh = solid(g);
  mesh.scale.setScalar(0.9);
  return mesh;
}

export function buildChest(r) {
  const base = new Vox(1), lid = new Vox(1);
  for (let x = 0; x < 9; x++)
    for (let y = 0; y < 4; y++)
      for (let z = 0; z < 6; z++) base.set(x, y, z, x === 0 || x === 8 || x === 4 ? pick(C.brass, r()) : pick(C.wood, r()));
  for (let x = 0; x < 9; x++)
    for (let y = 0; y < 2; y++)
      for (let z = 0; z < 6; z++) lid.set(x, y, z, x === 0 || x === 8 || x === 4 ? pick(C.brass, r()) : y === 1 ? pick(C.woodDark, r()) : pick(C.wood, r()));
  lid.set(4, 0, 6, C.brass[2]);
  const b = base.geometry(0.06), l = lid.geometry(0.06);
  b.translate(-4.5, 0, -3);
  l.translate(-4.5, 0, -6);
  const g = new THREE.Group();
  const bm = solid(b, null, true), hinge = new THREE.Group(), lm = solid(l, null, true);
  hinge.position.set(0, 4, 3);
  hinge.add(lm);
  g.add(bm, hinge);
  g.rotation.set(0.12, -0.35, 0.06);
  return { group: g, hinge };
}

export function buildFish(r) {
  const m = new Vox(1);
  for (let x = 0; x <= 3; x++) for (let y = 0; y <= 1; y++) m.set(x, y, 0, x === 1 ? 0xffffff : 0xff8a3a);
  m.set(-1, 0, 0, 0xff6a2a);
  m.set(-1, 1, 0, 0xff6a2a);
  m.set(-2, -1, 0, 0xff8a3a);
  m.set(-2, 2, 0, 0xff8a3a);
  m.set(3, 1, 0, C.ink);
  const g = m.geometry(0);
  g.translate(-1, -0.5, -0.5);
  const mesh = solid(g, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x401808 }));
  mesh.scale.setScalar(0.75);
  return mesh;
}

export function buildMarker() {
  return new THREE.Object3D();
}

export { lambert };
