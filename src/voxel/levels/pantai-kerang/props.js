import * as THREE from "three";
import { VoxelModel, rng, pick, patch, shadeOf, glowMat } from "../../kit.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { trim, BACK, HIDDEN } from "./terrain.js";

function solid(model, drop, cast = true) {
  const m = model.mesh();
  m.geometry = trim(m.geometry, drop);
  m.castShadow = cast;
  return m;
}

export const PAL = {
  red: [0xd44a40, 0xc23e3a, 0xdc5648], white: [0xfff4e6, 0xf6e6d2, 0xfffaf0], trim: 0x42344c, trim2: 0x5a4a62,
  stone: [0xa0908c, 0x8e8080, 0xb0a29c], wood: [0x8a5a3a, 0x7a4a32, 0x9a6a44], woodDark: 0x5a3a2a, gold: 0xd8a84a,
  sand: [0xe6c08a, 0xeccb96, 0xf2d4a2], rock: [0x8c7270, 0x9a807a, 0x7a625f, 0xa88e86], barnacle: [0xf2e6d6, 0xe0d4c4],
  algae: [0x5a8a5e, 0x4a7a5a], drift: [0xc8b8a4, 0xb8a894, 0xd8ccb8, 0xa89880],
  frond: [0x3f8a44, 0x4a9a48, 0x5aa850, 0x6ab858], frondLit: [0x9ac858, 0xb0d060], trunk: [0x9a6a44, 0x86583a, 0xae7c50],
  coral: 0xf2645a, cream: 0xfff2de, teal: 0x4fc8c0, pink: 0xf47aa0, sun: 0xffc24a,
};

export function ellipsoid(m, cx, cy, cz, rx, ry, rz, color) {
  for (let x = Math.floor(-rx); x <= rx; x++)
    for (let y = Math.floor(-ry); y <= ry; y++)
      for (let z = Math.floor(-rz); z <= rz; z++)
        if ((x / rx) ** 2 + (y / ry) ** 2 + (z / rz) ** 2 <= 1) m.set(cx + x, cy + y, cz + z, typeof color === "function" ? color(x, y, z) : color);
}

export function lighthouse() {
  const body = new VoxelModel(1), glass = new VoxelModel(1), off = new VoxelModel(1), on = new VoxelModel(1), r = rng(91);
  for (let y = 0; y < 4; y++)
    for (let x = -11; x <= 11; x++)
      for (let z = -11; z <= 11; z++) {
        const d = Math.hypot(x, z);
        if (d <= 11 - (y === 3 ? 0.8 : 0)) body.set(x, y, z, y === 3 ? PAL.stone[2] : (x + z * 3 + y * 5) % 7 === 0 ? 0x7a6c6e : pick(PAL.stone, r()));
      }
  const windows = (x, y, z) => z > 0 && Math.abs(x) <= 1 && ((y >= 22 && y <= 25) || (y >= 37 && y <= 40));
  for (let y = 4; y < 52; y++) {
    const rad = 8 - (y - 4) * 0.05;
    for (let x = -9; x <= 9; x++)
      for (let z = -9; z <= 9; z++) {
        const d = Math.hypot(x, z);
        if (d > rad || d <= rad - 1.8) continue;
        const band = Math.floor((y - 4) / 8) % 2 === 0, outer = d > rad - 0.9;
        if (windows(x, y, z)) {
          if (outer) {
            off.set(x, y, z, 0x2a2a40);
            on.set(x, y, z, y === 25 || y === 40 ? 0xffe8a0 : 0xffc860);
          } else body.set(x, y, z, PAL.trim);
          continue;
        }
        const door = z > 0 && Math.abs(x) <= 2 && y <= 11 && !(y === 11 && Math.abs(x) === 2);
        const frame = z > 0 && ((Math.abs(x) === 3 && y <= 12) || (y === 12 && Math.abs(x) <= 3) || (y === 11 && Math.abs(x) === 2));
        const sill = z > 0 && Math.abs(x) <= 2 && (y === 21 || y === 26 || y === 36 || y === 41) && outer;
        let c = band ? pick(PAL.red, r()) : pick(PAL.white, r());
        if (door) c = x === 1 && y === 7 ? PAL.gold : (x + 2) % 2 === 0 ? PAL.wood[1] : PAL.wood[0];
        else if (frame || sill) c = PAL.trim2;
        else if ((y - 4) % 8 === 7 && r() < 0.5) c = band ? 0xb03634 : 0xe8d8c4;
        body.set(x, y, z, c);
      }
  }
  for (let x = -10; x <= 10; x++)
    for (let z = -10; z <= 10; z++) {
      const d = Math.hypot(x, z);
      if (d <= 9.2) body.set(x, 52, z, d > 8.2 ? PAL.trim : PAL.trim2);
      if (d <= 8.8) body.set(x, 53, z, d > 7.8 ? PAL.trim2 : 0x6a5a70);
    }
  for (let a = 0; a < 360; a += 3) {
    const x = Math.round(Math.cos((a * Math.PI) / 180) * 8.4), z = Math.round(Math.sin((a * Math.PI) / 180) * 8.4);
    body.set(x, 57, z, PAL.trim);
    if (a % 24 === 0) for (let y = 54; y < 57; y++) body.set(x, y, z, PAL.trim);
  }
  for (let x = -6; x <= 6; x++)
    for (let z = -6; z <= 6; z++) {
      const d = Math.hypot(x, z);
      if (d <= 5.2) {
        body.set(x, 54, z, PAL.trim2);
        body.set(x, 63, z, PAL.trim);
      }
      if (d > 3.6 && d <= 4.8)
        for (let y = 55; y < 63; y++) {
          const ang = Math.atan2(z, x), bar = Math.abs(((ang / (Math.PI / 4)) % 1 + 1) % 1 - 0.5) > 0.38;
          if (bar) body.set(x, y, z, PAL.trim);
          else glass.set(x, y, z, 0x9ac0d8);
        }
    }
  body.box(-1, 55, -1, 3, 1, 3, PAL.trim2);
  ellipsoid(off, 0, 58, 0, 2.4, 2.4, 2.4, (x, y) => (y > 0 ? 0x9a8a6a : 0x6a6052));
  ellipsoid(on, 0, 58, 0, 2.4, 2.4, 2.4, (x, y, z) => (Math.abs(x) + Math.abs(y) + Math.abs(z) < 2 ? 0xffffff : 0xffe49a));
  for (let y = 64; y < 72; y++) {
    const rad = 6.2 - (y - 64) * 0.8;
    for (let x = -7; x <= 7; x++)
      for (let z = -7; z <= 7; z++)
        if (Math.hypot(x, z) <= rad) body.set(x, y, z, Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 8) % 2 ? 0xc8443e : 0xb8363a);
  }
  body.set(0, 72, 0, PAL.gold);
  body.set(0, 73, 0, PAL.gold);
  body.set(0, 74, 0, 0xffd870);
  const sockets = [];
  [-0.55, 0, 0.55].forEach((a) => {
    const cx = Math.round(Math.sin(a) * 9.9), cz = Math.round(Math.cos(a) * 9.9);
    for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) if (x || z) body.set(cx + x, 53, cz + z, PAL.gold);
    body.set(cx, 52, cz, 0xb8883a);
    sockets.push(new THREE.Vector3(cx + 0.5, 55.1, cz + 0.5));
  });
  const g = new THREE.Group();
  const bodyMesh = solid(body, BACK), offMesh = solid(off, HIDDEN, false), onMesh = new THREE.Mesh(on.geometry(0), glowMat);
  const glassMesh = new THREE.Mesh(glass.geometry(0), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.42, depthWrite: false }));
  onMesh.visible = false;
  g.add(bodyMesh, offMesh, onMesh, glassMesh);
  for (const m of g.children) m.position.set(-0.5, 0, -0.5);

  const beam = new THREE.Group(), cone = new THREE.CylinderGeometry(0.8, 9, 150, 20, 6, true);
  cone.rotateZ(-Math.PI / 2);
  cone.translate(75, 0, 0);
  const cc = [], p = cone.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = Math.pow(Math.max(0, 1 - p.getX(i) / 150), 1.6);
    cc.push(k, k * 0.92, k * 0.7);
  }
  cone.setAttribute("color", new THREE.Float32BufferAttribute(cc, 3));
  const beamMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
  cone.rotateZ(-0.13);
  beam.add(new THREE.Mesh(mergeGeometries([cone, cone.clone().rotateY(Math.PI)]), beamMat));
  beam.position.set(0, 58.5, 0);
  beam.visible = false;
  g.add(beam);
  return { group: g, on: onMesh, off: offMesh, beam, beamMat, sockets, lamp: new THREE.Vector3(0, 58.5, 0) };
}

export function seaStack() {
  const m = new VoxelModel(1), r = rng(17), H = 48;
  const SS = [0xc8906a, 0xb47c60, 0xd8a07a, 0xa86e58, 0xe0b088, 0xbc8466];
  for (let y = -4; y < H; y++) {
    const base = 9.2 - y * 0.06 + Math.sin(y * 0.45) * 0.45 + (y < 5 ? (5 - y) * 0.45 : 0) - (y > H - 5 ? (y - (H - 5)) * 0.3 : 0);
    for (let x = -14; x <= 14; x++)
      for (let z = -14; z <= 14; z++) {
        const ang = Math.atan2(z, x), rad = base + patch(ang * 9, y * 1.1) * 1.1 + (y % 11 === 6 ? 0.9 : 0), d = Math.hypot(x, z);
        if (d > rad || (d <= rad - 2.2 && y !== H - 1)) continue;
        const band = Math.floor((y + patch(ang * 5, y) * 2.2) / 3);
        let c = SS[((band * 7 + 3) % SS.length + SS.length) % SS.length];
        if (y < 1 && r() < 0.35) c = pick(PAL.algae, r());
        else if (y < 6 && r() < 0.16) c = pick(PAL.barnacle, r());
        else if (y === H - 1) c = d > rad - 1.2 ? 0x8ab860 : r() < 0.5 ? 0x7aa85a : 0x6a9a50;
        else if (r() < 0.06) c = 0x9a6650;
        m.set(x, y, z, c);
        if (y % 11 === 6 && d > rad - 1 && r() < 0.35) m.set(x, y + 1, z, r() < 0.5 ? 0x7aa85a : 0x8ab860);
      }
  }
  for (let a = 0; a < 360; a += 8) {
    const rr = 3.4 + (a % 16 ? 0.6 : 0), x = Math.round(Math.cos((a * Math.PI) / 180) * rr), z = Math.round(Math.sin((a * Math.PI) / 180) * rr);
    m.set(x, H, z, pick([0x8a6a42, 0x6a4a32, 0xa88050], r()));
    if (a % 24 === 0) m.set(x, H + 1, z, pick([0x8a6a42, 0xa88050], r()));
  }
  for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (x * x + z * z <= 5) m.set(x, H, z, 0xd8bc8a);
  const g = new THREE.Group();
  const mesh = solid(m, BACK);
  mesh.position.set(-0.5, 0, -0.5);
  g.add(mesh);
  return { group: g, nest: new THREE.Vector3(0, H + 1.6, 0), perch: new THREE.Vector3(-3, H + 1, -2.5), height: H };
}

export function mound() {
  const m = new VoxelModel(1), dug = new VoxelModel(1), glint = new VoxelModel(1), r = rng(23);
  for (let y = 0; y < 7; y++)
    for (let x = -10; x <= 10; x++)
      for (let z = -10; z <= 10; z++) {
        const k = (x / 9.5) ** 2 + (z / 9.5) ** 2 + (y / 6.4) ** 2;
        if (k <= 1 + patch(x * 7, z * 7) * 0.08) m.set(x, y, z, y > 4 ? (r() < 0.5 ? 0xf6dcae : 0xf2d4a2) : shadeOf(PAL.sand, patch(x * 5 + y, z * 5)));
      }
  const topY = (x, z) => {
    for (let y = 8; y >= 0; y--) if (m.has(x, y, z)) return y + 1;
    return 0;
  };
  for (let i = -4; i <= 4; i++)
    for (const z of [i, -i]) m.set(i, topY(i, z), z, Math.abs(i) % 2 ? 0xf8b8c0 : 0xfff0e0);
  for (const [x, z] of [[-7, 3], [6, -5], [3, 7]]) m.set(x, topY(x, z), z, 0xffd0a8);
  glint.box(1, 1, 8, 2, 2, 1, 0xffe8a0);
  glint.set(1, 2, 9, 0xfff6d0);
  for (let x = -11; x <= 11; x++)
    for (let z = -11; z <= 11; z++) {
      const d = Math.hypot(x, z), n = patch(x * 9, z * 9);
      if (d < 4.5) dug.set(x, 0, z, d < 3 ? 0xa87e52 : 0xc09060);
      else if (d < 10 && n > -0.3) {
        const h = 1 + (d < 7.5 && n > 0.2 ? 1 : 0) + (n > 0.55 ? 1 : 0);
        for (let y = 0; y < h; y++) dug.set(x, y, z, y === h - 1 ? 0xf2d4a2 : 0xe6c08a);
      }
    }
  const g = new THREE.Group(), body = solid(m, BACK), pile = solid(dug, HIDDEN, false), shine = new THREE.Mesh(glint.geometry(0), glowMat);
  for (const o of [body, pile, shine]) o.position.set(-0.5, 0, -0.5);
  pile.scale.set(0.2, 0.001, 0.2);
  pile.visible = false;
  g.add(body, pile, shine);
  return { group: g, body, pile, shine };
}

export function clam() {
  const bottom = new VoxelModel(1), lid = new VoxelModel(1), r = rng(29), RX = 11, RZ = 8.6;
  const ridge = (x, z) => {
    const f = ((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 11;
    return 1 - Math.abs((f % 1) - 0.5) * 2;
  };
  const SH = [0xa888b8, 0xc8a8d0, 0xe2cce0, 0xf6eaf0];
  const MANTLE = [0x2ac0c8, 0x58e0d8, 0x1a6ab0, 0xa8f8f0];
  const FLESH = [0xffc8d4, 0xffb4c6];
  for (let x = -12; x <= 12; x++)
    for (let z = -10; z <= 10; z++) {
      const rg = ridge(x, z), rr = 1 + rg * 0.1, k = ((x / RX) ** 2 + (z / RZ) ** 2) / (rr * rr);
      if (k > 1) continue;
      const q = Math.sqrt(1 - k), rim = k > 0.58, seam = Math.round(rg * 2), sh = shadeOf(SH, rg * 1.6 - 0.6);
      const yb = -Math.round(4 * q);
      if (rim) {
        for (let y = yb; y <= seam; y++) bottom.set(x, y, z, y === seam ? MANTLE[(Math.abs(x * 7 + z * 3) % 5 === 0 ? 2 : r() < 0.25 ? 3 : r() < 0.5 ? 0 : 1)] : y === seam - 1 && k > 0.8 ? MANTLE[0] : y < yb + 2 ? 0x8a6a98 : sh);
      } else {
        bottom.set(x, yb, z, 0x8a6a98);
        bottom.set(x, yb + 1, z, pick(FLESH, r()));
      }
      const hi = 2 + Math.round(4.6 * q), lo = rim ? seam + 1 : hi - 1;
      for (let y = Math.min(lo, hi); y <= hi; y++) lid.set(x, y, z, y === lo && !rim ? pick(FLESH, r()) : y === hi && rg > 0.75 ? SH[3] : sh);
    }
  const g = new THREE.Group(), base = solid(bottom, BACK), pivot = new THREE.Group(), top = lid.mesh();
  base.position.set(-0.5, 0, -0.5);
  pivot.position.set(0, 1, -8.5);
  top.position.set(-0.5, -1, 8);
  pivot.add(top);
  g.add(base, pivot);
  return { group: g, lid: pivot, pearl: new THREE.Vector3(0, -1.4, 0.5) };
}

export function palms(list) {
  const trunk = new VoxelModel(1), fronds = new VoxelModel(1), nuts = new VoxelModel(1), crowns = [];
  list.forEach(([x0, z0, dx, dz, H], n) => {
    const r = rng(400 + n * 13);
    let cx = x0, cz = z0;
    for (let y = 0; y <= H; y++) {
      const k = y / H, rad = 2.5 - k * 0.5 + (y < 3 ? (3 - y) * 0.35 : 0);
      cx = x0 + dx * k * k;
      cz = z0 + dz * k * k;
      for (let x = -4; x <= 4; x++)
        for (let z = -4; z <= 4; z++) {
          const d = Math.hypot(x + (cx % 1) - 0.5, z + (cz % 1) - 0.5);
          if (d <= rad) trunk.set(Math.floor(cx) + x, y, Math.floor(cz) + z, y % 3 === 0 ? PAL.trunk[1] : d > rad - 0.8 ? PAL.trunk[0] : PAL.trunk[2]);
        }
    }
    const C = { x: cx, y: H + 1, z: cz };
    crowns.push(C);
    ellipsoid(trunk, Math.round(C.x), C.y, Math.round(C.z), 1.8, 1.4, 1.8, PAL.trunk[1]);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ellipsoid(nuts, Math.round(C.x + Math.cos(a) * 2), C.y - 2, Math.round(C.z + Math.sin(a) * 2), 1.2, 1.2, 1.2, i % 2 ? 0x6a4a2a : 0x7a5a30);
    }
    const count = 8;
    for (let f = 0; f < count; f++) {
      const a = (f / count) * Math.PI * 2 + r() * 0.5, L = 14 + r() * 5, px = -Math.sin(a), pz = Math.cos(a), lift = 2.5 + r() * 2;
      for (let s = 0; s <= L; s += 0.5) {
        const t = s / L, fx = C.x + Math.cos(a) * s, fz = C.z + Math.sin(a) * s, fy = C.y + lift * Math.sin(t * Math.PI * 0.75) - 9 * t * t;
        fronds.set(Math.round(fx), Math.round(fy), Math.round(fz), 0x6a8a3a);
        const len = (1 - t) * 4.2 + 1.2;
        for (let l = 1; l <= len; l += 0.7)
          for (const side of [-1, 1]) {
            const lx = fx + px * l * side + Math.cos(a) * l * 0.35, lz = fz + pz * l * side + Math.sin(a) * l * 0.35, ly = fy - l * 0.55;
            fronds.set(Math.round(lx), Math.round(ly), Math.round(lz), l > len - 1 || t > 0.85 ? pick(PAL.frondLit, r()) : shadeOf(PAL.frond, Math.sin(f * 2 + s * 0.4)));
          }
      }
    }
  });
  return { trunk, fronds, nuts, crowns };
}

export function umbrella() {
  const pole = new VoxelModel(1), top = new VoxelModel(1);
  for (let y = 0; y < 30; y++) pole.set(0, y, 0, Math.floor(y / 3) % 2 ? PAL.cream : PAL.coral);
  const R = 15, ht = (d) => Math.round(5 * (1 - (d / R) ** 2));
  for (let x = -R; x <= R; x++)
    for (let z = -R; z <= R; z++) {
      const d = Math.hypot(x, z);
      if (d > R) continue;
      const seg = Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 10), c = seg % 2 ? PAL.cream : PAL.coral;
      const h = ht(d);
      let low = h;
      for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nd = Math.hypot(x + nx, z + nz);
        if (nd <= R) low = Math.min(low, ht(nd) + 1);
      }
      for (let y = low; y <= h; y++) top.set(x, y, z, c);
      if (d > R - 1.2 && (seg + Math.floor(d)) % 2 === 0) top.set(x, h - 1, z, c);
    }
  top.set(0, 6, 0, 0xffd27a);
  top.set(0, 7, 0, 0xffd27a);
  const g = new THREE.Group(), pm = solid(pole, BACK), tm = solid(top, BACK);
  pm.position.set(-0.5, 0, -0.5);
  tm.position.set(-0.5, 28, -0.5);
  g.add(pm, tm);
  g.rotation.set(0.08, 0, 0.24);
  return g;
}

export function towel(m, ox, oz) {
  const STR = [PAL.pink, PAL.cream, PAL.teal, PAL.cream];
  for (let x = -16; x < 16; x++)
    for (let z = -9; z < 9; z++) m.set(ox + x, 0, oz + z, STR[Math.floor((x + 16) / 4) % 4]);
  for (let z = -9; z < 9; z += 2) {
    m.set(ox - 17, 0, oz + z, PAL.cream);
    m.set(ox + 16, 0, oz + z, PAL.cream);
  }
}

export function castle() {
  const m = new VoxelModel(1), r = rng(61);
  const S = (y) => (y < 2 ? 0xd8b07a : r() < 0.3 ? 0xf2d4a2 : r() < 0.5 ? 0xe6c08a : 0xeccb96);
  m.box(-8, 0, -6, 17, 3, 13, (i, j) => S(j));
  m.box(-4, 3, -3, 9, 7, 7, (i, j) => S(j + 3));
  for (let x = -4; x <= 4; x++) for (const z of [-3, 3]) if ((x + 4) % 2 === 0) m.set(x, 10, z, S(10));
  for (let z = -3; z <= 3; z++) for (const x of [-4, 4]) if ((z + 3) % 2 === 0) m.set(x, 10, z, S(10));
  for (const [tx, tz] of [[-7, -5], [7, -5], [-7, 5], [7, 5]]) {
    for (let y = 0; y < 13; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (x * x + z * z <= 5) m.set(tx + x, y, tz + z, S(y));
    for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) if (x * x + z * z <= 5 && x * x + z * z >= 3 && (x + z) % 2 === 0) m.set(tx + x, 13, tz + z, S(13));
    m.set(tx, 9, tz + 3, 0x9a7a52);
    m.set(tx, 10, tz + 3, 0x9a7a52);
  }
  for (let y = 3; y < 7; y++) for (let x = -1; x <= 1; x++) if (!(y === 6 && x !== 0)) m.set(x, y, 3, 0x8a6a46);
  for (let y = 10; y < 17; y++) m.set(0, y, 0, PAL.cream);
  m.box(1, 14, 0, 4, 3, 1, (i, j) => ((i + j) % 2 ? PAL.coral : 0xff8a7a));
  for (let x = -7; x <= 7; x += 2) m.set(x, 1, 7, x % 4 === 1 ? 0xf8b8c0 : 0xfff0e0);
  const g = new THREE.Group(), mesh = solid(m, BACK);
  mesh.position.set(-0.5, 0, -0.5);
  g.add(mesh);
  return g;
}

export function bucket(m, ox, oz) {
  for (let y = 0; y < 5; y++)
    for (let x = -3; x <= 3; x++)
      for (let z = -3; z <= 3; z++) {
        const d = Math.hypot(x, z), rad = 2.2 + y * 0.2;
        if (d <= rad && (d > rad - 1 || y === 0)) m.set(ox + x, y, oz + z, y === 4 ? 0x2a9aa0 : PAL.teal);
      }
  for (let x = -3; x <= 3; x++) m.set(ox + x, 6 - Math.round(Math.abs(x) * 0.6), oz, 0xfff2de);
  for (let i = 0; i < 6; i++) m.set(ox + 6 + i, 0, oz + 3, PAL.sun);
  m.box(ox + 12, 0, oz + 2, 3, 1, 3, PAL.coral);
}

export function beachBall(m, ox, oy, oz) {
  const C = [PAL.coral, PAL.cream, PAL.sun, PAL.cream, PAL.teal, PAL.cream];
  ellipsoid(m, ox, oy, oz, 3.4, 3.4, 3.4, (x, y, z) => (Math.abs(y) > 2.6 ? PAL.cream : C[Math.floor(((Math.atan2(z, x) + Math.PI) / (Math.PI * 2)) * 6) % 6]));
}

export function driftwood(m, ox, oz) {
  const r = rng(71);
  for (let i = 0; i <= 28; i++) {
    const x = ox - 14 + i, cy = 2.4 + Math.sin(i * 0.2) * 0.3, cz = oz + Math.sin(i * 0.15) * 1.2, rad = 2.7 - i * 0.03;
    for (let y = -1; y <= 6; y++)
      for (let z = -4; z <= 4; z++) {
        const d = Math.hypot(y - cy + 0.5, z + (cz % 1) - 0.5);
        if (d <= rad) m.set(x, y, Math.floor(cz) + z, i === 0 || i === 28 ? (d < rad * 0.5 ? 0xa89070 : 0xd8ccb8) : (y + z * 2 + i) % 5 === 0 ? 0xa89880 : pick(PAL.drift, r()));
      }
  }
  for (let j = 0; j < 9; j++) {
    m.set(ox + 6 + j, 4 + Math.round(j * 0.7), oz - 1, pick(PAL.drift, r()));
    m.set(ox + 6 + j, 5 + Math.round(j * 0.7), oz - 1, pick(PAL.drift, r()));
  }
  for (let j = 0; j < 5; j++) m.set(ox - 8 - j, 4 + j, oz + 1, pick(PAL.drift, r()));
}

export function rock(m, ox, oz, rx, ry, rz, r, base = -2) {
  for (let x = Math.floor(-rx); x <= rx; x++)
    for (let y = base; y <= ry; y++)
      for (let z = Math.floor(-rz); z <= rz; z++) {
        const k = (x / rx) ** 2 + (Math.max(0, y) / ry) ** 2 + (z / rz) ** 2;
        if (k > 1 + patch(x * 9 + ox, z * 9 + oz) * 0.15) continue;
        const up = !((x / rx) ** 2 + ((y + 1) / ry) ** 2 + (z / rz) ** 2 <= 1);
        let c = shadeOf(PAL.rock, patch(x * 5 + ox * 3, y * 4 + z * 5));
        if (y < 1 && r() < 0.45) c = pick(PAL.algae, r());
        else if (up && r() < 0.22) c = pick(PAL.barnacle, r());
        m.set(ox + x, y, oz + z, c);
      }
}

export function starfish(m, ox, oy, oz, a, c) {
  m.set(ox, oy, oz, c);
  for (let k = 0; k < 5; k++) {
    const ang = a + (k / 5) * Math.PI * 2;
    for (let s = 1; s <= 3; s++) m.set(ox + Math.round(Math.cos(ang) * s), oy, oz + Math.round(Math.sin(ang) * s), s === 3 ? 0xffb080 : c);
  }
}

export function shell(m, ox, oy, oz, r) {
  const c = pick([0xf8b8b8, 0xffd0a8, 0xd8b8e8, 0xfff0e0, 0xf6a0a0], r());
  if (r() < 0.5) {
    m.box(ox - 1, oy, oz, 3, 1, 1, c);
    m.set(ox, oy, oz - 1, c);
    m.set(ox, oy + 1, oz, 0xfff6ec);
  } else {
    m.set(ox, oy, oz, c);
    m.set(ox + 1, oy, oz, c);
    m.set(ox, oy + 1, oz, 0xfff6ec);
  }
}

export function dock(m, lamp) {
  const r = rng(83);
  for (let z = 116; z < 165; z++)
    for (let x = 60; x < 72; x++) {
      if (z % 3 === 2 && x % 5 !== 0 && z > 126) continue;
      m.set(x, 0, z, (Math.floor(z / 3) + Math.floor(x / 4)) % 3 === 0 ? PAL.wood[2] : (Math.floor(z / 3) % 2 ? PAL.wood[0] : PAL.wood[1]));
    }
  for (const z of [118, 130, 142, 154, 164])
    for (const x of [59, 72]) {
      for (let y = -9; y < 3; y++) m.set(x, y, z, y < -2 && r() < 0.4 ? pick(PAL.algae, r()) : y < 0 && r() < 0.3 ? pick(PAL.barnacle, r()) : PAL.woodDark);
      m.set(x, 3, z, PAL.wood[2]);
    }
  for (let a = 0; a < 360; a += 20) {
    const y = 4 + Math.round(Math.sin((a * Math.PI) / 180) * 2.4), z = 142 + Math.round(Math.cos((a * Math.PI) / 180) * 2.4);
    m.set(58, y, z, Math.floor(a / 45) % 2 ? PAL.cream : PAL.coral);
  }
  for (let a = 0; a < 360; a += 30) m.set(63 + Math.round(Math.cos((a * Math.PI) / 180) * 1.6), 1, 160 + Math.round(Math.sin((a * Math.PI) / 180) * 1.6), 0xc8a070);
  for (let y = 1; y < 12; y++) m.set(70, y, 163, PAL.woodDark);
  m.box(69, 12, 162, 3, 1, 3, PAL.trim);
  m.box(69, 15, 162, 3, 1, 3, PAL.trim);
  m.set(70, 16, 163, PAL.gold);
  lamp.off.box(69, 13, 162, 3, 2, 3, 0x4a4a5a);
  lamp.on.box(69, 13, 162, 3, 2, 3, 0xffd27a);
}

export function sailboat() {
  const hull = new VoxelModel(1), sail = new VoxelModel(1), off = new VoxelModel(1), on = new VoxelModel(1);
  for (let x = -9; x <= 9; x++) {
    const hw = x > 2 ? 3.6 * (1 - (x - 2) / 8) : x < -7 ? 3 : 3.6;
    for (let y = 0; y < 5; y++) {
      const w = Math.max(0.6, hw - (y === 0 ? 1.2 : y === 1 ? 0.4 : 0));
      for (let z = -4; z <= 4; z++) {
        if (Math.abs(z) > w) continue;
        const rim = Math.abs(z) > w - 1 || x === -9 || (x > 2 && Math.abs(z) > w - 1.4);
        if (y >= 2 && !rim) {
          if (y === 2) hull.set(x, y, z, (x + 9) % 3 === 0 ? 0xa87040 : 0xc08a58);
          continue;
        }
        hull.set(x, y, z, y === 4 ? PAL.wood[2] : y === 0 ? 0xb8443c : y === 2 ? 0x3a6aa8 : PAL.cream);
      }
    }
  }
  for (let y = 3; y < 24; y++) hull.set(-1, y, 0, PAL.woodDark);
  for (let y = 5; y < 22; y++) {
    const w = Math.floor((22 - y) * 0.5);
    for (let x = 0; x <= w; x++) sail.set(x, y, 0, y >= 11 && y <= 12 ? PAL.coral : x === w ? 0xf2e4cc : PAL.cream);
    const wb = Math.floor((22 - y) * 0.28);
    for (let x = 1; x <= wb; x++) sail.set(-1 - x, y, 0, y >= 11 && y <= 12 ? PAL.coral : PAL.cream);
  }
  sail.box(-1, 24, 0, 3, 1, 1, PAL.pink);
  sail.set(-1, 23, 0, PAL.pink);
  hull.box(-8, 5, -1, 1, 1, 3, PAL.trim);
  off.set(-8, 6, 0, 0x4a4a5a);
  on.set(-8, 6, 0, 0xffd27a);
  const g = new THREE.Group(), roll = new THREE.Group();
  const hm = hull.mesh(), sm = sail.mesh(), om = solid(off, [], false), gm = new THREE.Mesh(on.geometry(0), glowMat);
  gm.visible = false;
  for (const o of [hm, sm, om, gm]) o.position.set(-0.5, 0, -0.5);
  roll.add(hm, sm, om, gm);
  g.add(roll);
  return { group: g, roll, sail: sm, on: gm, off: om };
}

export function pearlGeometry(tint) {
  const m = new VoxelModel(0.75), c = new THREE.Color(tint), hi = c.clone().lerp(new THREE.Color(0xffffff), 0.75).getHex(), lo = c.clone().multiplyScalar(0.85).getHex();
  for (let x = -2; x <= 1; x++)
    for (let y = -2; y <= 1; y++)
      for (let z = -2; z <= 1; z++) {
        const d = Math.hypot(x + 0.5, y + 0.5, z + 0.5);
        if (d <= 2.05) m.set(x, y, z, y === 1 && x === -1 ? 0xffffff : y >= 0 ? hi : d > 1.6 ? lo : tint);
      }
  return m.geometry(0);
}

