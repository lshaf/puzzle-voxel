import * as THREE from "three";
import { VoxelModel, rng, patch, shadeOf } from "../../kit.js";
import * as L from "./layout.js";
import { C, CRYSTAL, glowMaterial, glowMesh, TAIL } from "./palette.js";
import { shard, inArch } from "./terrain.js";
import { voxMesh, floorContact } from "./mesh.js";

const at = (x, y, z, ry = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(1, 1, 1));

export function singer(color, seed, x, z, ry) {
  const rock = new VoxelModel(1), gem = new VoxelModel(1), pal = CRYSTAL[color], r = rng(seed), tint = new THREE.Color();
  for (let i = -11; i <= 11; i++)
    for (let j = -11; j <= 11; j++) {
      const d = Math.hypot(i + 0.5, j + 0.5), lim = 8.5 + patch(i * 3 + seed, j * 3) * 1.6;
      if (d > lim) continue;
      const h = d < 4.5 ? 3 : d < 7 ? 2 : 1;
      for (let y = 0; y < h; y++) rock.set(i, y, j, y === h - 1 ? (patch(i * 2, j * 2 + seed) > 0.15 ? shadeOf(C.moss, patch(i, j)) : C.carved[r() < 0.5 ? 0 : 2]) : C.rock[2]);
      if (d > 3.6 && d < lim - 0.6 && patch(i * 5 + seed, j * 5 - seed) > 0.2) gem.set(i, h, j, tint.setHex(pal[0]).multiplyScalar(0.75 * (1 - d / 10)).getHex());
    }
  shard(gem, 0, 2, 0, 3.4, 30, [0.08, 1, 0.03], pal);
  shard(gem, -4, 2, 2, 2, 15, [-0.45, 1, 0.25], pal);
  shard(gem, 4, 2, -1, 1.8, 12, [0.5, 1, -0.2], pal);
  shard(gem, 1, 2, 4, 1.4, 9, [0.1, 1, 0.6], pal);
  shard(gem, -2, 2, -4, 1.3, 8, [-0.2, 1, -0.6], pal);
  const place = at(x, 0, z, ry), g = new THREE.Group(), body = new THREE.Group(), mat = glowMaterial(0.5), gm = glowMesh(gem, mat, { matrix: place, cast: true, open: floorContact });
  body.add(gm);
  g.add(voxMesh({ model: rock, matrix: place, open: floorContact }), body);
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  return { group: g, body, mat };
}

const NOTE = ["..##.", "..#.#", "..#..", "..#..", "###..", "###.."];

export function noteGlyph() {
  const m = new VoxelModel(0.8);
  NOTE.forEach((row, j) => [...row].forEach((ch, i) => ch === "#" && m.set(i - 2, 5 - j, 0, 0xffffff)));
  return m.geometry(0);
}

export function mural() {
  const W = 34, H = 28, slab = new VoxelModel(1), paint = new VoxelModel(1), r = rng(404);
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      const frame = x < 2 || x >= W - 2 || y < 2 || y >= H - 2, depth = frame ? 4 : 3;
      for (let z = 0; z < depth; z++) slab.set(x, y, z, frame ? ((x + y) % 5 === 0 ? C.carved[2] : C.carved[1]) : patch(x * 4, y * 4) > 0.4 ? C.rock[3] : C.carved[2]);
      if (frame && y === H - 1 && r() < 0.5) slab.set(x, y + 1, 1 + Math.floor(r() * 2), shadeOf(C.moss, r() * 2 - 1));
    }
  const gold = C.gold, soft = 0xd8f4ff;
  for (const [x, y] of [[6, 21], [7, 21], [6, 22], [7, 22], [6, 17], [7, 17], [6, 18], [7, 18], [6, 19], [7, 19], [6, 20], [7, 20]]) paint.set(x, y, 3, gold[1]);
  for (const [x, y] of [[4, 19], [4, 20], [5, 18], [5, 19], [5, 20], [5, 21], [8, 18], [8, 19], [8, 20], [8, 21], [9, 19], [9, 20]]) paint.set(x, y, 3, gold[2]);
  paint.set(10, 23, 3, gold[2]);
  [["red", 15], ["blue", 21], ["green", 27]].forEach(([c, cx]) => {
    for (let y = 15; y <= 21; y++) {
      const w = y >= 20 ? 0 : 1;
      for (let x = cx - w; x <= cx + w; x++) paint.set(x, y, 3, y > 18 ? CRYSTAL[c][2] : CRYSTAL[c][1]);
    }
  });
  for (let x = 12; x <= 30; x += 2) paint.set(x, 24 + ((x / 2) % 2), 3, soft);
  for (const cx of [10, 17, 24]) for (const [dx, dy] of [[-1, 11], [0, 10], [0, 9], [-1, 8]]) paint.set(cx + dx, dy, 3, soft);
  for (let x = 4; x < 30; x += 3) paint.set(x, 4, 3, soft);
  const g = new THREE.Group(), place = at(L.MURAL[0] - W / 2, 8, L.MURAL[1]);
  g.add(voxMesh({ model: slab, matrix: place }));
  const paintMat = glowMaterial(0.05);
  g.add(glowMesh(paint, paintMat, { matrix: place }));
  const circles = L.SEQ.map((c, i) => {
    const m = new VoxelModel(1), cx = 6.5 + i * 7;
    for (let x = 0; x < W; x++) for (let y = 5; y < 15; y++) {
      const d = Math.hypot(x + 0.5 - cx, y + 0.5 - 9.5);
      if (d < 2.8) m.set(x, y, 3, d < 1.3 ? CRYSTAL[c][2] : CRYSTAL[c][1]);
    }
    const mat = glowMaterial(0.05), mesh = glowMesh(m, mat, { matrix: place });
    g.add(mesh);
    return mat;
  });
  g.position.set(L.MURAL[0] - W / 2, 8, L.MURAL[1]);
  const root = new THREE.Group();
  root.add(g);
  return { group: root, paintMat, circles };
}

export function gate() {
  const slab = new VoxelModel(1), runes = new VoxelModel(1), r = rng(77);
  for (let x = -19; x < 19; x++)
    for (let y = 0; y < 50; y++) {
      if (!inArch(x + 0.5, y + 0.5, 0, 38, 50)) continue;
      const edge = !inArch(x + 0.5, y + 0.5, 0, 33, 46);
      for (let z = 0; z < (edge ? 5 : 4); z++) slab.set(x, y, z, edge ? C.carved[(x + y) % 3 === 0 ? 2 : 1] : patch(x * 3, y * 3) > 0.45 ? C.carved[2] : C.carved[0]);
      const ring = inArch(x + 0.5, y + 0.5, 0, 27, 40) && !inArch(x + 0.5, y + 0.5, 0, 25, 38);
      if (ring && (x + y) % 3 !== 0) runes.set(x, y, 4, C.teal[1]);
      if (!edge && y < 3 && r() < 0.4) slab.set(x, y, 4, shadeOf(C.moss, r() * 2 - 1));
    }
  for (let x = -9; x <= 8; x++)
    for (let y = 13; y <= 31; y++) {
      const d = Math.hypot(x + 0.5, y + 0.5 - 22);
      if (d < 8.6) for (let z = 4; z < 6; z++) slab.set(x, y, z, d > 7.4 ? C.carved[1] : C.rock[3]);
    }
  const gems = L.SEQ.map((c, i) => {
    const m = new VoxelModel(1), x0 = -5 + i * 3;
    for (let x = x0; x < x0 + 2; x++) for (let y = 17; y < 19; y++) m.set(x, y, 6, CRYSTAL[c][1]);
    return m;
  });
  const key = new VoxelModel(1);
  for (const [x, y] of [[0, 27], [-1, 26], [0, 26], [1, 26], [-1, 25], [0, 25], [1, 25], [-1, 24], [0, 24], [1, 24], [0, 23], [0, 22], [0, 21], [-1, 22], [1, 22]]) key.set(x, y, 6, y > 25 ? C.gold[2] : C.gold[1]);
  const place = at(L.GATE[0], 0, 2), g = new THREE.Group(), slabMesh = voxMesh({ model: slab, matrix: place }), runeMat = glowMaterial(0.25), keyMat = glowMaterial(0.15);
  g.add(slabMesh, glowMesh(runes, runeMat, { matrix: place }), glowMesh(key, keyMat, { matrix: place }));
  const gemMats = gems.map((m) => {
    const mat = glowMaterial(0.1);
    g.add(glowMesh(m, mat, { matrix: place }));
    return mat;
  });
  g.position.set(L.GATE[0], 0, 2);
  return { group: g, runeMat, keyMat, gemMats };
}

export function gateFrame() {
  const m = new VoxelModel(1), glow = new VoxelModel(1), sun = new VoxelModel(1), cx = L.GATE[0];
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++)
      for (let y = 0; y < 50; y++)
        for (let z = 6; z < 13; z++) {
          const x = cx + side * (18 + i) - (side < 0 ? 1 : 0), cap = y < 4 || (y > 30 && y < 34);
          if (!cap && (i === 0 || i === 5) && z > 11) continue;
          m.set(x, y, z, cap ? C.carved[1] : y < 3 && patch(x * 3, z * 3) > 0.2 ? C.moss[1] : (y + z) % 7 === 0 ? C.carved[2] : C.carved[0]);
          if (i === 2 && z === 12 && y > 6 && y < 28 && y % 5 === 0) glow.set(x, y, 13, C.teal[1]);
        }
  for (let x = cx - 25; x <= cx + 25; x++)
    for (let y = 30; y < 62; y++) {
      const inner = inArch(x + 0.5, y + 0.5, cx, 36, 48), outer = inArch(x + 0.5, y + 0.5, cx, 50, 56);
      if (!outer || inner) continue;
      const seg = Math.floor(Math.atan2(y + 0.5 - 31, x + 0.5 - cx) * 4) % 2 === 0;
      for (let z = 6; z < 13; z++) m.set(x, y, z, seg ? C.carved[1] : C.carved[0]);
      if (y > 52 && patch(x * 2, y * 2) > 0.3) m.set(x, y + 1, 9, shadeOf(C.moss, patch(x, y)));
    }
  for (let x = -3; x <= 3; x++) for (let y = -3; y <= 3; y++) if (Math.hypot(x, y) < 3.2 || (Math.abs(x) === Math.abs(y) && Math.abs(x) <= 4) || (x === 0 && Math.abs(y) <= 4) || (y === 0 && Math.abs(x) <= 4)) sun.set(cx + x, 52 + y, 13, Math.hypot(x, y) < 2 ? C.gold[2] : C.gold[1]);
  const g = new THREE.Group(), glowMat = glowMaterial(0.6), sunMat = glowMaterial(0.3);
  g.add(voxMesh({ model: m, open: floorContact }), glowMesh(glow, glowMat), glowMesh(sun, sunMat));
  return { group: g, glowMat, sunMat };
}

export function plate() {
  const m = new VoxelModel(1), ring = new VoxelModel(1);
  for (let x = -6; x < 6; x++)
    for (let z = -6; z < 6; z++) {
      const edge = x === -6 || x === 5 || z === -6 || z === 5;
      for (let y = 0; y < 2; y++) m.set(x, y, z, edge ? C.carved[1] : C.carved[0]);
      const d = Math.hypot(x + 0.5, z + 0.5);
      if (d > 2.6 && d < 4.2) ring.set(x, 2, z, C.teal[1]);
      if (d < 1.2) ring.set(x, 2, z, C.teal[2]);
    }
  const g = new THREE.Group(), mat = glowMaterial(0.3), place = at(L.PLATE[0], -1.2, L.PLATE[1]);
  g.add(voxMesh({ model: m, matrix: place }, { cast: false }), glowMesh(ring, mat, { matrix: place }));
  g.position.set(L.PLATE[0], -1.2, L.PLATE[1]);
  return { group: g, mat };
}

export function boulder() {
  const m = new VoxelModel(1), spots = new VoxelModel(1), R = 7;
  for (let i = -R; i < R; i++)
    for (let j = -R; j < R; j++)
      for (let k = -R; k < R; k++) {
        const d = Math.hypot(i + 0.5, j + 0.5, k + 0.5);
        if (d > R - 0.2) continue;
        if (d > R - 1.4 && patch(i * 9 + j * 3, k * 9 - j * 2) > 0.72) spots.set(i, j, k, C.teal[1]);
        else m.set(i, j, k, j > 2 && patch(i * 4, k * 4 + j) > -0.1 ? shadeOf(C.moss, patch(i * 2, k * 2)) : shadeOf(C.rockLit.concat(C.carved), patch(i * 3 + k, j * 3)));
      }
  const g = new THREE.Group(), roll = new THREE.Group(), mat = glowMaterial(1.2);
  roll.add(m.mesh(), glowMesh(spots, mat, { trim: false }));
  roll.position.y = R;
  g.add(roll);
  g.position.set(L.BOULDER[0], 0, L.BOULDER[1]);
  return { group: g, roll, mat, R };
}

export function pulley() {
  const m = new VoxelModel(1);
  for (let x = -5; x < 5; x++)
    for (let y = -5; y < 5; y++) {
      const d = Math.hypot(x + 0.5, y + 0.5);
      if (d < 4.8 && (d > 3.4 || Math.abs(x + 0.5) < 1 || Math.abs(y + 0.5) < 1)) for (let z = 0; z < 2; z++) m.set(x, y, z, d > 3.4 ? 0x5a6274 : 0x3e4454);
    }
  const g = new THREE.Group(), wheel = voxMesh({ model: m, trim: false }, { cast: false });
  g.add(wheel);
  g.position.set(143, 52, 13);
  return { group: g, wheel };
}

export function chain() {
  const pts = [new THREE.Vector3(L.PLATE[0] - 6, 0.6, L.PLATE[1] - 2), new THREE.Vector3(143, 0.6, 14), new THREE.Vector3(143, 47, 14)];
  const lens = [pts[0].distanceTo(pts[1]), pts[1].distanceTo(pts[2])], total = lens[0] + lens[1], step = 1.5, n = Math.floor(total / step);
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.5, 0.8, 0.8), new THREE.MeshLambertMaterial({ color: 0x5a6070 }), n);
  const o = new THREE.Object3D(), dirs = [pts[1].clone().sub(pts[0]).normalize(), pts[2].clone().sub(pts[1]).normalize()], up = new THREE.Vector3(1, 0, 0);
  const qa = new THREE.Quaternion().setFromUnitVectors(up, dirs[0]), qb = new THREE.Quaternion().setFromUnitVectors(up, dirs[1]), twist = new THREE.Quaternion();
  function place(shift) {
    for (let i = 0; i < n; i++) {
      let d = (i * step + shift) % total;
      const seg = d < lens[0] ? 0 : 1;
      if (seg) d -= lens[0];
      o.position.copy(pts[seg]).addScaledVector(dirs[seg], d);
      o.quaternion.copy(seg ? qb : qa).multiply(twist.setFromAxisAngle(up, i % 2 ? Math.PI / 2 : 0));
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
  place(0);
  return { mesh, place };
}

export function nest() {
  const m = new VoxelModel(1), r = rng(88);
  for (let i = -10; i <= 10; i++)
    for (let j = -10; j <= 10; j++) {
      const d = Math.hypot(i, j * 1.15);
      if (d < 9.5 && d > 5) {
        const h = 2 + Math.round((patch(i * 5, j * 5) + 1) * 1.2);
        for (let y = 0; y < h; y++) m.set(i, y, j, y === h - 1 ? (r() < 0.25 ? 0x6b4a32 : shadeOf(C.moss.concat([C.mossLit]), patch(i * 3, j * 3))) : C.moss[1]);
      } else if (d <= 5) {
        m.set(i, 0, j, shadeOf(C.fluff, patch(i * 4, j * 4)));
        if (d < 3.5 && r() < 0.5) m.set(i, 1, j, C.fluff[1]);
      }
    }
  for (let i = -4; i <= 0; i++) for (let j = -2; j <= 2; j++) if (Math.abs(j) + Math.abs(i + 2) < 4) m.set(i, 2, j + 1, C.leaf[(i + j) & 1]);
  m.set(-2, 3, 1, 0x2f6a3e);
  for (const [x, z] of [[11, 3], [12, 5], [10, 6]]) m.set(x, 0, z, 0x8a9ab8);
  const g = voxMesh({ model: m, matrix: at(L.NEST[0], 0, L.NEST[1]), open: floorContact });
  g.position.set(L.NEST[0], 0, L.NEST[1]);
  return g;
}

export function daylight() {
  const g = new THREE.Group();
  const back = new THREE.Mesh(new THREE.PlaneGeometry(44, 56), new THREE.MeshBasicMaterial({ color: 0xffe6b0 }));
  back.position.set(L.GATE[0], 26, -23);
  g.add(back);
  const shaftMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uAmt: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      varying float vSeed;
      attribute float seed;
      void main() {
        vUv = uv;
        vSeed = seed;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uAmt;
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
        float fall = pow(1.0 - vUv.y, 1.4) * smoothstep(0.0, 0.06, vUv.y);
        float shimmer = 0.75 + 0.25 * sin(uTime * (0.7 + vSeed * 0.5) + vSeed * 9.0 + vUv.y * 3.0);
        float a = edge * fall * shimmer * uAmt * (0.1 + 0.07 * vSeed);
        gl_FragColor = vec4(vec3(1.0, 0.78, 0.48) * a, 1.0);
        ${TAIL}
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const pos = [], uv = [], seed = [], idx = [];
  const quad = (a, b, c, d, s) => {
    const base = pos.length / 3;
    pos.push(...a, ...b, ...c, ...d);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    seed.push(s, s, s, s);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  const cx = L.GATE[0];
  [[-12, 7, -22, 12, 84, 0.2], [-2, 6, -6, 9, 96, 0.8], [8, 7, 14, 12, 88, 0.5], [-7, 4, -15, 6, 70, 0.95], [13, 4, 26, 7, 74, 0.35]].forEach(([x0, w0, x1, w1, z1, s]) => {
    quad([cx + x0 - w0, 44, 4], [cx + x0 + w0, 44, 4], [cx + x1 + w1, 0.6, z1], [cx + x1 - w1, 0.6, z1], s);
  });
  quad([cx - 17, 0.5, 8], [cx + 17, 0.5, 8], [cx + 34, 0.5, 92], [cx - 34, 0.5, 92], 0.6);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("seed", new THREE.Float32BufferAttribute(seed, 1));
  geo.setIndex(idx);
  const shafts = new THREE.Mesh(geo, shaftMat);
  shafts.frustumCulled = false;
  shafts.renderOrder = 5;
  g.add(shafts);
  const light = new THREE.PointLight(0xffd49a, 0, 320, 1.1);
  light.position.set(cx, 34, 4);
  g.add(light);
  return { group: g, back, shaftMat, light };
}
