import * as THREE from "three";
import { pick, patch, shadeOf } from "../../kit.js";
import { Vox, lambert, basic, mk, ball, cyl, line } from "./kit2.js";
import { C } from "./palette.js";
import { P, PLAT_L, PLAT_R, DECK, CASTLE } from "./layout.js";

function deck(r, pl, left) {
  const v = new Vox(2), w = pl.x1 - pl.x0, d = pl.z1 - pl.z0;
  const inside = (x, z) => {
    const ex = left ? Math.min(x - 4, w + 6 - x) : Math.min(x + 6, w - 4 - x), ez = Math.min(z - 2, d + 3 - z);
    return Math.min(ex, ez) + patch(x * 3 + (left ? 0 : 50), z * 3) * 3 > 0;
  };
  for (let i = -3; i < (w + 6) / 2; i++)
    for (let k = -1; k < (d + 4) / 2; k++) {
      const x = i * 2 + 1, z = k * 2 + 1;
      if (!inside(x, z)) continue;
      const edge = !inside(x - 3, z) || !inside(x + 3, z) || !inside(x, z - 3) || !inside(x, z + 3);
      const grain = Math.sin(z * 0.5 + Math.sin(x * 0.08) * 2) > 0.6;
      v.set(i, 1, k, edge ? (r() < 0.7 ? pick(C.leaf, r()) : pick(C.leafHi, r())) : r() < 0.03 ? pick(C.pink, r()) : patch(x * 1.3, z * 1.1) > 0.5 ? pick(C.moss, r()) : grain ? C.barkDark[0] : shadeOf(C.bark, patch(x * 0.4, z * 2.2)));
      if (edge) {
        v.set(i, 2, k, pick(C.leaf, r()));
        if (r() < 0.3) v.set(i, 3, k, pick(C.leafHi, r()));
        v.set(i, 0, k, pick(C.barkDark, r()));
        v.set(i, -1, k, pick(C.leafDeep, r()));
        if (r() < 0.3) v.set(i, -2, k, pick(C.leafDeep, r()));
      }
    }
  return v;
}

function vines(r, pl, left) {
  const v = new Vox(1), w = pl.x1 - pl.x0, d = pl.z1 - pl.z0;
  const spots = left ? [[w - 14, 14], [w - 20, d - 10], [24, 10]] : [[14, 14], [20, d - 10], [w - 24, 10]];
  for (const [x, z] of spots)
    for (let y = 0; y < 110; y++) {
      const ox = Math.round(Math.sin(y * 0.2) * 1.2);
      v.set(x + ox, y, z, y % 7 === 0 ? pick(C.leafHi, r()) : pick(C.rootMoss, r()));
      if (y % 7 === 0) v.set(x + ox + 1, y, z, pick(C.leaf, r()));
    }
  return v;
}

function lighthouse(r) {
  const g = new THREE.Group(), v = new Vox(1), lamp = new Vox(1);
  for (let y = 0; y < 26; y++) {
    const rr = 4.6 - y * 0.06;
    cyl(v, 0, 0, rr, y, y + 1, () => (Math.floor(y / 5) % 2 ? pick(C.cream, r()) : pick(C.red, r())));
  }
  for (let y = 7; y < 10; y++) v.set(0, y, 4, 0x2a3a5a);
  for (let y = 0; y < 3; y++) for (let x = -1; x <= 0; x++) v.set(x, y, 4, pick(C.woodDark, r()));
  cyl(v, 0, 0, 6, 26, 27, () => pick(C.woodDark, r()));
  for (let a = 0; a < 16; a++) v.set(Math.round(Math.cos(a / 2.55) * 5.6), 27, Math.round(Math.sin(a / 2.55) * 5.6), pick(C.woodDark, r()));
  cyl(lamp, 0, 0, 3.2, 27, 32, (x, y, z, d) => (d < 1.6 ? 0xffffff : 0xfff0a0));
  for (let y = 32; y < 37; y++) cyl(v, 0, 0, 4.4 - (y - 32) * 0.9, y, y + 1, () => pick(C.red, r()));
  v.set(0, 37, 0, pick(C.gold, 0.5));
  g.add(mk(v, lambert, true));
  const lampMat = basic(0.25);
  g.add(mk(lamp, lampMat, false, { jitter: 0.02 }));
  const bg = new THREE.BufferGeometry();
  bg.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 70, -4, -9, 70, -4, 9, 0, 1.5, 0, 70, 6, -9, 70, 6, 9], 3));
  bg.setAttribute("uv", new THREE.Float32BufferAttribute([0, 0.5, 1, 0, 1, 1, 0, 0.5, 1, 0, 1, 1], 2));
  bg.setIndex([0, 1, 2, 3, 5, 4]);
  const beamMat = new THREE.ShaderMaterial({
    uniforms: { uK: { value: 0 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uK; varying vec2 vUv; void main() { float a = (1.0 - vUv.x) * (1.0 - abs(vUv.y - 0.5) * 2.0) * 0.5 * uK; gl_FragColor = vec4(vec3(1.0, 0.92, 0.62) * a, 1.0); }",
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const beam = new THREE.Mesh(bg, beamMat);
  beam.position.y = 29.5;
  beam.visible = false;
  beam.renderOrder = 5;
  g.add(beam);
  return { group: g, lampMat, beam, beamMat };
}

function bellArch(r) {
  const g = new THREE.Group(), v = new Vox(1);
  for (const x of [-9, 8]) for (let y = 0; y < 30; y++) for (let dx = 0; dx < 2; dx++) v.set(x + dx, y, 0, pick(C.wood, r()));
  for (let x = -11; x <= 11; x++) v.set(x, 30 + (Math.abs(x) < 4 ? 1 : 0), 0, pick(C.woodDark, r()));
  for (let x = -10; x <= 10; x++) v.set(x, 29, 0, pick(C.wood, r()));
  for (const x of [-9, 8]) for (let dz = -2; dz <= 2; dz++) v.set(x, 0, dz, pick(C.woodDark, r()));
  g.add(mk(v, lambert, true));
  const pivot = new THREE.Group();
  pivot.position.set(0, 29, 0);
  const bv = new Vox(1);
  for (let y = 0; y < 9; y++) {
    const rr = y < 2 ? 1.5 : y < 7 ? 2.6 + (y - 2) * 0.55 : 5.2;
    cyl(bv, 0, 0, rr, -y - 1, -y, () => (y === 7 ? pick(C.brassDark, r()) : pick(C.gold, r())), y < 8 ? 1.2 : 0);
  }
  ball(bv, 0.5, -10, 0.5, 1.2, 1.2, 1.2, () => pick(C.brassDark, r()));
  for (let y = 11; y < 22; y++) bv.set(0, -y, 1, y % 3 ? pick(C.red, r()) : pick(C.cream, r()));
  ball(bv, 0.5, -22.5, 1.5, 1.4, 1.4, 1.4, () => pick(C.red, r()));
  pivot.add(mk(bv, lambert, false, { trim: false }));
  g.add(pivot);
  const cv = new Vox(1);
  for (const [x, y, z, rr] of [[0, 30, 1, 7], [-6, 27, 2, 5], [6, 27, 2, 5], [-3, 33, 0, 5], [4, 33, 0, 5], [0, 25, 4, 5]]) ball(cv, x, y, z, rr, rr * 0.75, rr * 0.8, () => pick(C.cloud, r()));
  const cloud = mk(cv, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a3048 }), false);
  g.add(cloud);
  return { group: g, pivot, cloud };
}

function ship(r) {
  const g = new THREE.Group(), v = new Vox(1);
  for (let x = -8; x <= 8; x++) {
    const h = 4 - Math.round(Math.abs(x) * 0.15), w = Math.max(1, Math.round(3.6 - Math.abs(x) * 0.28));
    for (let z = -w; z <= w; z++) for (let y = 4 - h; y <= 4; y++) if (Math.abs(z) === w || y === 4 - h || Math.abs(x) > 6) v.set(x, y, z, y === 4 ? pick(C.cream, r()) : pick(C.wood, r()));
  }
  for (const x of [-5, 5]) for (let y = -1; y < 1; y++) v.set(x, y, 0, pick(C.woodDark, r()));
  for (let y = 4; y < 20; y++) v.set(0, y, 0, pick(C.woodDark, r()));
  v.set(1, 19, 0, pick(C.red, 0.3));
  v.set(2, 19, 0, pick(C.red, 0.3));
  g.add(mk(v, lambert, false));
  const sail = new THREE.Group(), sv = new Vox(1);
  for (let y = 0; y < 11; y++) for (let x = 1; x <= 1 + Math.round(y * 0.6); x++) sv.set(x, 17 - y - 1, 0, (x + y) % 4 ? pick(C.cream, r()) : pick(C.sky, r()));
  sail.add(mk(sv, lambert, false, { trim: false }));
  g.add(sail);
  g.position.y = 1;
  return { group: g, sail };
}

function castle(r) {
  const g = new THREE.Group(), v = new Vox(1), win = new Vox(1);
  const { x0, x1, z0, z1, h } = CASTLE, mx = (x0 + x1) / 2;
  for (let x = x0; x < x1; x++)
    for (let z = z0; z < z1; z++) {
      const wall = x < x0 + 2 || x >= x1 - 2 || z < z0 + 2 || z >= z1 - 2;
      if (!wall) {
        v.set(x, DECK, z, (x + z) % 2 ? pick(C.silver, r()) : pick(C.silverDark, r()));
        continue;
      }
      const door = z >= z1 - 2 && Math.abs(x + 0.5 - mx) < CASTLE.door;
      for (let y = DECK; y < DECK + h; y++) {
        if (door && y < DECK + 6) continue;
        if (y === DECK + h - 1 && (x + z) % 3 === 0) continue;
        v.set(x, y, z, y === DECK + h - 2 ? pick(C.silverDark, r()) : pick(C.silver, r()));
      }
    }
  for (const tx of [x0 + 2, x1 - 3]) {
    cyl(v, tx, z1 - 3, 3.6, DECK, DECK + 22, (x, y) => (y % 6 === 0 ? pick(C.silverDark, r()) : pick(C.silver, r())));
    for (let y = DECK + 22; y < DECK + 30; y++) cyl(v, tx, z1 - 3, 4.2 - (y - DECK - 22) * 0.55, y, y + 1, () => pick(C.roofBlue, r()));
    for (let y = DECK + 14; y < DECK + 17; y++) win.set(Math.floor(tx), y, Math.floor(z1 - 3 + 3.4), 0xfff0b0);
  }
  for (let y = DECK + 30; y < DECK + 36; y++) v.set(x1 - 3, y, z1 - 3, pick(C.silverDark, r()));
  for (const [dx, dy] of [[1, 0], [2, 0], [2, 1], [1, 2], [2, 2], [2, 3], [1, 4]]) win.set(x1 - 3 + dx, DECK + 31 + dy, z1 - 3, 0xfff4c0);
  for (let x = mx - 4; x < mx + 4; x++) v.set(Math.floor(x), DECK + 6, z1 - 1, pick(C.roofBlue, r()));
  cyl(v, P.STAR_CASTLE[0], P.STAR_CASTLE[1], 3.4, DECK + 1, DECK + 2, () => pick(C.lilac, r()));
  g.add(mk(v, lambert, true));
  const winMat = basic(0.9);
  g.add(mk(win, winMat, false, { jitter: 0.02 }));
  return { group: g, winMat };
}

function pot(r) {
  const g = new THREE.Group(), v = new Vox(1);
  for (let y = 0; y < 7; y++) cyl(v, 0, 0, 3.6 + y * 0.3, y, y + 1, (x, yy, z, d) => (yy === 6 ? pick(C.clay, 0.9) : d > 2.8 + y * 0.3 || yy === 0 ? pick(C.clay, r()) : pick(C.woodDark, r())));
  v.set(0, 7, 0, C.grass[0]);
  g.add(mk(v, lambert, false));
  const stem = new THREE.Group(), sv = new Vox(1);
  for (let y = 0; y < 24; y++) sv.set(Math.round(Math.sin(y * 0.18) * 1.3), y, 0, pick(C.grass, r()));
  for (const [s, y0] of [[1, 3], [-1, 6], [1, 10]]) for (let k = 0; k < 6; k++) sv.set(s * (1 + k), y0 + Math.round(k * 0.5), 0, pick(C.clover, r()));
  stem.add(mk(sv, lambert, false, { trim: false }));
  stem.position.y = 7;
  stem.scale.set(1, 0.001, 1);
  stem.visible = false;
  g.add(stem);
  const fluff = new THREE.Group(), fv = new Vox(1);
  ball(fv, 0, 0, 0, 7.5, 7, 7.5, (dx, dy, dz) => (Math.abs(dx * dy * dz) > 0.06 && r() < 0.5 ? null : pick(C.cloud, r())), 0.35);
  fluff.add(mk(fv, new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x3a3a48 }), false, { trim: false }));
  fluff.position.y = 7 + 24;
  fluff.scale.setScalar(0.001);
  fluff.visible = false;
  g.add(fluff);
  return { group: g, stem, fluff };
}

function pinecone(r) {
  const g = new THREE.Group(), v = new Vox(1);
  for (let x = -4; x <= 4; x++) v.set(x, 20 - Math.round(x * x * 0.12), 0, pick(C.twig, r()));
  for (const x of [-4, 4]) for (let y = 0; y < 19; y++) v.set(x, y, 0, pick(C.twig, r()));
  g.add(mk(v, lambert, false));
  const cone = new THREE.Group(), cv = new Vox(1);
  for (let y = -4; y <= 4; y++) {
    const w = Math.round(2.6 - Math.abs(y + 1) * 0.4);
    for (let x = -w; x <= w; x++) for (let z = -w; z <= w; z++) cv.set(x, y, z, (x + y + z) % 2 ? 0xffd06a : 0xf0b040);
  }
  for (let y = 5; y < 8; y++) cv.set(0, y, 0, pick(C.twig, r()));
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x4a3010 });
  cone.add(mk(cv, mat, false, { trim: false }));
  cone.position.y = 11;
  g.add(cone);
  return { group: g, cone, mat };
}

export function buildPlatforms(r) {
  const out = {};
  for (const left of [true, false]) {
    const pl = left ? PLAT_L : PLAT_R, g = new THREE.Group();
    g.position.set(pl.x0, 0, pl.z0);
    const d = mk(deck(r, pl, left), lambert, true);
    const vn = mk(vines(r, pl, left), lambert, false);
    g.add(d, vn);
    out[left ? "L" : "R"] = { group: g, vines: vn, pl };
  }
  const L = out.L, R = out.R;
  const at = (obj, side, x, z) => {
    obj.position.set(x - side.pl.x0, obj.position.y + DECK, z - side.pl.z0);
    side.group.add(obj);
  };
  L.lighthouse = lighthouse(r);
  at(L.lighthouse.group, L, ...P.LIGHTHOUSE);
  L.bell = bellArch(r);
  at(L.bell.group, L, ...P.BELL);
  L.ship = ship(r);
  at(L.ship.group, L, ...P.SHIP);
  R.castle = castle(r);
  R.castle.group.position.set(-R.pl.x0, 0, -R.pl.z0);
  R.group.add(R.castle.group);
  R.pot = pot(r);
  at(R.pot.group, R, ...P.POT);
  R.pine = pinecone(r);
  at(R.pine.group, R, ...P.PINECONE);
  return out;
}
