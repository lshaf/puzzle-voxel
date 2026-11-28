import * as THREE from "three";
import { VoxelModel, solidMaterial, rng, pick, patch, shadeOf, glowMat, wind, windMaterial, makeCollider } from "./kit.js";

export { glowMat, wind };

const P = {
  grass: [0x4f8a4a, 0x5a9a52, 0x46804a, 0x63a85a],
  grassLit: 0x8cc860, dirt: [0x6b3f26, 0x7a4a2c], dirtDeep: 0x4a2c1c, stone: [0x5e4e62, 0x6e5e72, 0x4e4256],
  water: [0x2f6aa8, 0x3a78b8, 0x2a5e98], foam: 0xcfe6ff,
  bark: [0x6b3f26, 0x5a3420, 0x7a4a2c], leaf: [0x2f5a3a, 0x3f7a42, 0x4f8a4a, 0x356a3e],
  cream: 0xf2dfbc, creamDark: 0xd8bf94, red: 0xc04848, redDark: 0x8a2e3a, white: 0xfff6e8,
  wood: 0x8a5232, woodDark: 0x5a3420, woodLight: 0xc07c48, warm: 0xffd27a,
  purple: 0x7a4aa0, purpleDark: 0x55307a, petal: 0xe8f0ff, petalTip: 0xa8c8ff, pollen: 0xffe08a,
  pine: [0x6b3f26, 0x8a5232, 0x5a3420],
};

const waterMat = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.82 });

export const ISLAND = { w: 240, d: 160 };
export const EYE = [120, 250, 400];

export function cullHidden(geo, eye = EYE, at = [0, 0, 0]) {
  const idx = geo.index.array, pos = geo.attributes.position.array, nor = geo.attributes.normal.array;
  const ex = eye[0] - at[0], ey = eye[1] - at[1], ez = eye[2] - at[2], keep = [];
  for (let q = 0; q < idx.length; q += 6) {
    const v = idx[q];
    for (let k = 0; k < 4; k++) {
      const i = (v + k) * 3;
      if (nor[i] * (ex - pos[i]) + nor[i + 1] * (ey - pos[i + 1]) + nor[i + 2] * (ez - pos[i + 2]) > 0) {
        keep.push(v);
        break;
      }
    }
  }
  return quads(geo, keep);
}

function quads(geo, keep) {
  const out = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) {
    const n = attr.itemSize, src = attr.array, dst = new Float32Array(keep.length * 4 * n);
    keep.forEach((v, j) => dst.set(src.subarray(v * n, (v + 4) * n), j * 4 * n));
    out.setAttribute(name, new THREE.BufferAttribute(dst, n));
  }
  const ix = new Uint32Array(keep.length * 6);
  for (let j = 0; j < keep.length; j++) {
    const b = j * 4, o = j * 6;
    ix[o] = b; ix[o + 1] = b + 1; ix[o + 2] = b + 2; ix[o + 3] = b + 2; ix[o + 4] = b + 1; ix[o + 5] = b + 3;
  }
  out.setIndex(new THREE.BufferAttribute(ix, 1));
  out.computeBoundingSphere();
  geo.dispose();
  return out;
}

function mergeQuads(parts) {
  const all = new THREE.BufferGeometry(), names = ["position", "normal", "color"], arrays = { position: [], normal: [], color: [], aIdx: [] };
  for (const { geo, dx, id } of parts) {
    const pos = geo.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) arrays.position.push(pos[i] + dx, pos[i + 1], pos[i + 2]);
    for (const n of names.slice(1)) for (const v of geo.attributes[n].array) arrays[n].push(v);
    for (let i = 0; i < pos.length / 3; i++) arrays.aIdx.push(id);
    geo.dispose();
  }
  for (const n of names) all.setAttribute(n, new THREE.Float32BufferAttribute(arrays[n], 3));
  all.setAttribute("aIdx", new THREE.Float32BufferAttribute(arrays.aIdx, 1));
  const ix = [];
  for (let b = 0; b < arrays.aIdx.length; b += 4) ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  all.setIndex(ix);
  all.computeBoundingSphere();
  return all;
}

function growMaterial(n) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  const grow = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uGrow = grow;
    sh.vertexShader = "uniform float uGrow;\nattribute float aIdx;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float gk = clamp(uGrow * ${n.toFixed(1)} - aIdx, 0.0, 1.0);
      transformed.y *= max(gk, 0.001);
      transformed *= step(0.0001, gk);`,
    );
  };
  m.customProgramCacheKey = () => `grow${n}`;
  return { material: m, grow };
}
export const STREAM = { x0: 120, x1: 140 };

function island() {
  const V = 2, t = new VoxelModel(V), water = new VoxelModel(V), r = rng(11);
  const W = 120, D = 80, grass = [0x46804a, 0x4f8a4a, 0x55924e, 0x5a9a52];
  for (let cx = 0; cx < W; cx++)
    for (let cz = 0; cz < D; cz++) {
      const ex = Math.min(cx, W - 1 - cx), ez = Math.min(cz, D - 1 - cz), edge = Math.min(ex, ez);
      if (ex + ez < 6 || Math.hypot(Math.max(0, 6 - ex), Math.max(0, 6 - ez)) > 6.5) continue;
      const x = cx * V, z = cz * V, n = patch(x, z);
      const inStream = cx >= 60 && cx < 70;
      if (inStream) {
        const w = patch(x * 2, z * 3 + 40);
        water.set(cx, -3, cz, w > 0.55 ? P.foam : shadeOf(P.water, w));
        t.set(cx, -4, cz, P.dirtDeep);
        if (cx === 60 || cx === 69) t.set(cx, -3, cz, P.dirt[0]);
      } else {
        t.set(cx, -1, cz, n > 0.62 && r() < 0.4 ? P.grassLit : shadeOf(grass, n));
        const bank = cx === 59 || cx === 70;
        t.set(cx, -2, cz, bank || edge < 1 ? shadeOf(P.dirt, patch(z, x)) : shadeOf(grass, n - 0.3));
        for (let y = -3; y >= -5; y--) t.set(cx, y, cz, shadeOf(P.dirt, patch(x + y * 7, z)));
      }
      for (let y = -6; y >= -7; y--) t.set(cx, y, cz, shadeOf(P.stone, patch(x, z + y * 9)));
      for (let y = -8; y >= -22; y--) {
        const shrink = (-8 - y) * 1.7 + (patch(x * 1.7, z * 1.7) + 1) * 2.2;
        if (edge > shrink) t.set(cx, y, cz, y > -14 ? shadeOf(P.stone, patch(x + y * 5, z)) : P.stone[2]);
      }
    }
  for (let y = -3; y >= -22; y--)
    for (let cx = 60; cx < 70; cx++) {
      const w = patch(cx * 5, y * 4 + 9);
      water.set(cx, y, D, w > 0.35 ? P.foam : shadeOf(P.water, w));
    }
  return { t, water };
}

function decor(avoid) {
  const m = new VoxelModel(2), glow = new VoxelModel(2), r = rng(5);
  const blocked = (x, z) => avoid.some(([ax, az, rad]) => Math.hypot(x - ax, z - az) < rad) || (x > STREAM.x0 - 4 && x < STREAM.x1 + 4);
  for (let i = 0; i < 150; i++) {
    const x = 6 + r() * 228, z = 6 + r() * 148;
    if (blocked(x, z)) continue;
    const gx = Math.round(x / 2), gz = Math.round(z / 2), kind = r();
    if (kind < 0.66) {
      const h = 1 + Math.floor(r() * 3);
      for (let y = 0; y < h; y++) m.set(gx, y, gz, y === h - 1 ? P.grassLit : pick(P.grass, r()));
      if (r() < 0.5) m.set(gx + 1, 0, gz, pick(P.grass, r()));
    } else if (kind < 0.82) {
      const c = pick([0xe07a5a, 0xffd27a, 0xfff6e8, 0xc06aa0, 0x6a7ad0], r());
      m.set(gx, 0, gz, P.grass[1]);
      m.set(gx, 1, gz, P.grass[2]);
      m.set(gx, 2, gz, c);
      m.set(gx + 1, 2, gz, c);
      m.set(gx - 1, 2, gz, c);
      m.set(gx, 2, gz + 1, c);
      m.set(gx, 2, gz - 1, c);
      m.set(gx, 3, gz, 0xffe08a);
    } else if (kind < 0.95) {
      const s = 1 + Math.floor(r() * 2);
      m.box(gx, 0, gz, s + 1, s, s, pick(P.stone, r()));
      m.set(gx, s, gz, P.stone[1]);
    } else {
      m.box(gx, 0, gz, 1, 3, 1, P.cream);
      glow.box(gx - 1, 3, gz - 1, 3, 1, 3, r() < 0.5 ? 0x4fd6c8 : 0x6a9aff);
      glow.set(gx, 4, gz, 0xa8fff0);
    }
  }
  return { m, glow };
}

function tree() {
  const V = 1, m = new VoxelModel(V), leaves = new VoxelModel(V), r = rng(21);
  const bark = (y, a) => shadeOf(P.bark, Math.sin(a * 3 + y * 0.4) * 0.8);
  for (let y = 0; y < 64; y++) {
    const rad = 6.5 - y * 0.04 + (y < 6 ? (6 - y) * 0.5 : 0);
    for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (x * x + z * z <= rad * rad) m.set(16 + x, y, 16 + z, bark(y, Math.atan2(z, x)));
  }
  for (let i = 0; i < 26; i++) {
    const x = 20 + i, y = 54 + Math.round(i * 0.32), th = i < 18 ? 2 : 1;
    m.box(x, y, 16 - th, 1, th + 1, th * 2, bark(y, i));
  }
  for (const [cx, cy, cz, rad] of [[16, 82, 16, 16], [6, 72, 20, 10], [30, 76, 14, 12], [18, 96, 16, 10], [26, 88, 22, 9]])
    for (let x = -rad; x <= rad; x++)
      for (let y = -rad; y <= rad; y++)
        for (let z = -rad; z <= rad; z++) {
          const d = (x * x + y * y * 1.25 + z * z) / (rad * rad), n = patch((cx + x) * 2.3, (cz + z) * 2.1 + y * 3);
          if (d <= 1 - Math.max(0, n) * 0.18) leaves.set(cx + x, cy + y, cz + z, y > rad * 0.45 && n > 0 ? 0x4f8a4a : shadeOf(P.leaf, n));
        }
  return { trunk: m, leaves };
}

function log() {
  const m = new VoxelModel(2), r = rng(31);
  for (let x = 0; x < 22; x++)
    for (let a = 0; a < 360; a += 12) {
      const y = Math.round(6 + Math.sin((a * Math.PI) / 180) * 6), z = Math.round(Math.cos((a * Math.PI) / 180) * 6);
      m.set(x, y, z, x === 0 || x === 21 ? P.woodLight : pick(P.bark, r()));
      const y2 = Math.round(6 + Math.sin((a * Math.PI) / 180) * 5), z2 = Math.round(Math.cos((a * Math.PI) / 180) * 5);
      m.set(x, y2, z2, x === 0 || x === 21 ? P.wood : P.dirtDeep);
    }
  for (let y = 2; y < 11; y++) for (let z = -4; z <= 4; z++) if ((y - 6) ** 2 + z * z < 16) m.set(0, y, z, null);
  for (let i = 0; i < 5; i++) m.set(4 + i * 3, 12, Math.round(r() * 4 - 2), 0x4f8a4a);
  return m;
}

function house() {
  const V = 1, stem = new VoxelModel(V), cap = new VoxelModel(V), glow = new VoxelModel(V);
  for (let y = 0; y < 40; y++) {
    const rad = 17.2 - y * 0.06;
    for (let x = -18; x <= 18; x++)
      for (let z = -18; z <= 18; z++) {
        const d = Math.hypot(x, z);
        if (d <= rad) stem.set(x, y, z, patch(x * 4 + y * 2, z * 4) > 0.5 ? P.creamDark : P.cream);
      }
  }
  for (let y = 0; y < 20; y++) for (let x = -5; x <= 5; x++) for (let z = 10; z <= 18; z++) if (y < 18 || Math.abs(x) < 4) stem.set(x, y, z, null);
  for (let y = 0; y <= 20; y++) for (let x = -6; x <= 6; x++) if (Math.abs(x) === 6 || y === 20) stem.set(x, y, 17, P.woodDark);
  for (const [wx, wy] of [[-10, 26], [10, 24]]) {
    for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (x * x + y * y <= 9) {
      for (let z = 10; z <= 18; z++) stem.set(wx + x, wy + y, z, null);
      glow.set(wx + x, wy + y, 12, P.warm);
    }
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2;
      stem.set(wx + Math.round(Math.cos(ang) * 4), wy + Math.round(Math.sin(ang) * 4), 15, P.woodDark);
    }
  }
  for (let y = 0; y < 24; y++)
    for (let x = -36; x <= 36; x++)
      for (let z = -36; z <= 36; z++) {
        const rad = 35 * Math.sqrt(Math.max(0, 1 - (y / 24) ** 2)), d = Math.hypot(x, z);
        if (d <= rad && d > rad - 3.5) {
          const sx = Math.round(x / 9), sz = Math.round(z / 9), sy = Math.round(y / 7);
          const spot = (sx * 7 + sz * 3 + sy * 5) % 4 === 0 && Math.hypot(x - sx * 9, z - sz * 9) < 3.2 && y > 2;
          cap.set(x, 38 + y, z, spot ? P.white : y < 3 ? P.redDark : patch(x * 3, z * 3 + y * 5) > 0.55 ? 0xd85a5a : P.red);
        } else if (d <= rad && y === 0) cap.set(x, 38, z, (Math.round(Math.atan2(z, x) * 12) & 1) ? P.creamDark : P.cream);
      }
  for (let y = 0; y < 22; y++) for (let x = 0; x < 5; x++) for (let z = 0; z < 5; z++) {
    const rim = y > 18, edge = x === 0 || x === 4 || z === 0 || z === 4;
    if (rim && !edge && y > 19) continue;
    stem.set(14 + x, 48 + y, -10 + z, rim ? 0x6e5a72 : (x + y + z) % 3 === 0 ? 0x5e4e62 : 0x8e7a8e);
  }
  return { stem, cap, glow };
}

function doorModel() {
  const m = new VoxelModel(2);
  for (let y = 0; y < 10; y++) for (let x = 0; x < 5; x++) if (!(y === 9 && (x === 0 || x === 4))) m.set(x, y, 0, (x + y) % 4 === 0 ? P.woodDark : P.wood);
  m.set(4, 5, 1, 0xe8b04a);
  return m;
}

function pinecone() {
  const m = new VoxelModel(2);
  for (let y = 0; y < 9; y++) {
    const rad = Math.sin(((y + 1) / 10) * Math.PI) * 4.2;
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const d = Math.hypot(x, z);
        if (d <= rad) m.set(x, y, z, d > rad - 1.2 ? P.pine[(y + Math.round(Math.atan2(z, x) * 2)) & 1] : P.pine[2]);
      }
  }
  m.set(0, 9, 0, 0x4f8a4a);
  return m;
}

function flower() {
  const stem = new VoxelModel(2), bud = new VoxelModel(2), bloom = new VoxelModel(2), glow = new VoxelModel(2);
  for (let y = 0; y < 13; y++) stem.set(Math.round(Math.sin(y * 0.4) * 0.6), y, 0, 0x3f7a42);
  for (const [lx, ly, s] of [[-1, 3, -1], [1, 6, 1]]) for (let i = 1; i <= 3; i++) stem.set(lx * i, ly + (i > 1 ? 1 : 0), 0, 0x4f8a4a);
  for (let y = 0; y < 5; y++) {
    const rad = y < 3 ? 1.6 : 1;
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (x * x + z * z <= rad * rad + 0.2) bud.set(x, 13 + y, z, y > 2 ? P.purpleDark : P.purple);
  }
  for (let a = 0; a < 5; a++) {
    const ang = (a / 5) * Math.PI * 2;
    for (let i = 1; i <= 4; i++) {
      const x = Math.round(Math.cos(ang) * i), z = Math.round(Math.sin(ang) * i);
      bloom.set(x, 13 + (i > 3 ? 1 : 0), z, i > 3 ? P.petalTip : P.petal);
      if (i < 4) bloom.set(Math.round(Math.cos(ang + 0.3) * i), 13, Math.round(Math.sin(ang + 0.3) * i), P.petal);
    }
  }
  glow.box(-1, 14, -1, 3, 1, 3, P.pollen);
  glow.set(0, 15, 0, 0xfff6d6);
  return { stem, bud, bloom, glow };
}

function bridgePieces() {
  const pieces = [];
  for (let i = 0; i < 9; i++) {
    const m = new VoxelModel(2), r = rng(60 + i);
    for (let x = 0; x < 2; x++)
      for (let z = 0; z < 7; z++) {
        const lift = Math.round(Math.sin(((i * 2 + x) / 18) * Math.PI) * 2);
        m.set(x, lift, z, z === 0 || z === 6 ? 0x2f5a3a : r() < 0.2 ? 0x6fb058 : 0x4f8a4a);
        if ((z === 0 || z === 6) && (x + i) % 2 === 0) m.set(x, lift + 1, z, 0x3f7a42);
      }
    pieces.push(m);
  }
  return pieces;
}

function sprout() {
  const m = new VoxelModel(2);
  m.set(0, 0, 0, 0x3f7a42);
  m.set(0, 1, 0, 0x4f8a4a);
  m.set(-1, 2, 0, 0x6fb058);
  m.set(1, 2, 0, 0x6fb058);
  m.set(0, 2, 0, 0x4f8a4a);
  return m;
}

const flat = (model, mat, jitter) => {
  const m = new THREE.Mesh(cullHidden(model.geometry(jitter)), mat ?? solidMaterial());
  m.receiveShadow = true;
  return m;
};

export function buildGarden(scene) {
  const root = new THREE.Group();
  scene.add(root);

  const { t, water } = island();
  root.add(flat(t));
  root.add(flat(water, waterMat));

  const TREE = [28, 34], LOG = [44, 122], FLOWER = [78, 56], SPROUT = [112, 96], HOUSE = [196, 40], PINE = [196, 72];
  const d = decor([[...TREE, 26], [...LOG, 30], [...FLOWER, 22], [...SPROUT, 20], [...HOUSE, 44], [...PINE, 24], [206, 128, 30], [104, 128, 18], [176, 84, 16]]);
  root.add(flat(d.m, windMaterial(0.16, 0)));
  root.add(new THREE.Mesh(cullHidden(d.glow.geometry(0)), glowMat));

  const tm = tree(), tr = new THREE.Group();
  tr.add(tm.trunk.mesh());
  const leafMesh = tm.leaves.mesh(windMaterial(0.03, 60));
  tr.add(leafMesh);
  tr.position.set(TREE[0] - 16, 0, TREE[1] - 16);
  root.add(tr);

  const lg = log().mesh();
  lg.position.set(LOG[0], 0, LOG[1]);
  lg.rotation.y = -0.15;
  root.add(lg);

  const h = house(), hg = new THREE.Group();
  hg.position.set(HOUSE[0], 0, HOUSE[1]);
  hg.add(h.stem.mesh(), h.cap.mesh(), new THREE.Mesh(h.glow.geometry(0), glowMat));
  const door = new THREE.Group();
  door.position.set(-5, 0, 16);
  door.add(doorModel().mesh());
  door.userData.tag = "door";
  hg.add(door);
  const doorway = new THREE.Mesh(new THREE.BoxGeometry(10, 19, 0.5), new THREE.MeshBasicMaterial({ color: 0x1a1426 }));
  doorway.position.set(0, 9.5, 11);
  hg.add(doorway);
  const homeLight = new THREE.PointLight(0xffd27a, 700, 70, 1.8);
  homeLight.position.set(0, 26, 22);
  hg.add(homeLight);
  root.add(hg);

  const pine = pinecone().mesh();
  pine.position.set(PINE[0], 0, PINE[1]);
  root.add(pine);

  const f = flower(), fg = new THREE.Group();
  fg.position.set(FLOWER[0], 0, FLOWER[1]);
  const bud = f.bud.mesh(), bloom = f.bloom.mesh(), fglow = new THREE.Mesh(f.glow.geometry(0), glowMat);
  bloom.visible = fglow.visible = false;
  fg.add(f.stem.mesh(), bud, bloom, fglow);
  root.add(fg);

  const sp = sprout().mesh();
  sp.position.set(SPROUT[0], 0, SPROUT[1]);
  root.add(sp);

  const pieces = bridgePieces(), growth = growMaterial(pieces.length);
  const bridge = new THREE.Mesh(mergeQuads(pieces.map((m, i) => ({ geo: m.geometry(), dx: i * 4, id: i }))), growth.material);
  bridge.position.set(STREAM.x0 - 6, -1, SPROUT[1] - 7);
  bridge.receiveShadow = true;
  bridge.visible = false;
  root.add(bridge);

  const pollen = new THREE.Mesh(new THREE.BoxGeometry(3, 3, 3), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
  pollen.visible = false;
  root.add(pollen);

  const state = { bloom: 0, bridge: 0, pollen: false, pine: { x: PINE[0], z: PINE[1] }, door: 0 };
  const obstacles = [
    { x: TREE[0], z: TREE[1] + 2, r: 9 },
    { box: [42, 113, 90, 133] },
    { x: HOUSE[0], z: HOUSE[1], r: 19 },
    { get x() { return state.pine.x; }, get z() { return state.pine.z; }, r: 9 },
    { x: FLOWER[0], z: FLOWER[1], r: 4 },
  ];
  const collide = makeCollider(obstacles);
  const objects = { flower: fg, sprout: sp, pinecone: pine, door, tock: null };
  const interact = [
    { tag: "flower", x: FLOWER[0], y: FLOWER[1], r: 20 },
    { tag: "sprout", x: SPROUT[0], y: SPROUT[1], r: 18 },
    { tag: "pinecone", get x() { return state.pine.x; }, get y() { return state.pine.z; }, r: 20 },
    { tag: "door", x: HOUSE[0], y: HOUSE[1] + 20, r: 18 },
    { tag: "log", x: LOG[0] + 24, y: LOG[1] + 4, r: 16 },
  ];

  function update(dt, time, lumi) {
    bud.visible = state.bloom < 0.5;
    bloom.visible = fglow.visible = state.bloom >= 0.5;
    bloom.scale.setScalar(0.4 + 0.6 * Math.min(1, state.bloom));
    growth.grow.value = state.bridge;
    bridge.visible = state.bridge > 0;
    pine.position.set(state.pine.x, 0, state.pine.z);
    door.rotation.y = -state.door * 1.6;
    pollen.visible = state.pollen;
    if (state.pollen) {
      pollen.position.set(lumi.x + Math.sin(time * 4) * 3, 22 + Math.cos(time * 5) * 2, lumi.y + 4);
      pollen.rotation.set(time * 2, time * 3, 0);
    }
  }

  return { root, state, objects, interact, update, collide, points: { TREE, LOG, FLOWER, SPROUT, HOUSE, PINE } };
}
