import * as THREE from "three";
import { pick, patch, windMaterial, glowMat } from "../../kit.js";
import { Vox } from "./vox.js";
import { C } from "./palette.js";
import { P, TRUNK, DOOR, trunkR, PLAT_L, PLAT_R, RAISE } from "./layout.js";

const V = 2, HW = 180, HD = 160;

const ROOTS = [
  [[160, 146, 8, 1], [146, 176, 7, 2], [134, 204, 6, 1.5], [126, 226, 5.5, 1.2], [118, 256, 4.5, 0.6], [110, 286, 3.5, -0.5], [106, 304, 2.5, -1]],
  [[200, 146, 8, 1], [216, 176, 7, 2], [232, 206, 6, 1.5], [246, 236, 5, 1.5], [258, 262, 4.2, 1.4]],
  [[148, 132, 8, 1], [122, 158, 6.5, 1.5], [96, 182, 5.5, 1], [72, 204, 5, 1.6], [50, 214, 4, 1], [30, 216, 3, -0.5]],
  [[212, 132, 8, 1], [240, 160, 6.5, 1.5], [266, 184, 5.5, 1.2], [290, 204, 5, 1.8], [304, 214, 4, 3]],
  [[152, 112, 7, 0], [138, 104, 5, -1], [128, 100, 4, -3]],
  [[208, 112, 7, 0], [222, 104, 5, -1], [232, 100, 4, -3]],
  [[180, 156, 7, -3.2], [180, 190, 6.5, -3.4], [180, 218, 6, -3.4], [180, 226, 5, -3]],
];

const BLOBS = [
  [180, 132, 104, 34], [130, 128, 92, 26], [230, 128, 92, 26], [92, 124, 60, 24], [268, 124, 60, 24],
  [180, 146, 62, 30], [140, 140, 136, 22], [220, 140, 136, 22], [56, 116, 30, 18], [304, 116, 30, 18],
  [180, 150, 140, 16], [118, 148, 40, 20], [242, 148, 40, 20],
];

function tube(v, pts, color, hf) {
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1], (b[3] ?? 0) - (a[3] ?? 0)), n = Math.ceil(L / 1.5);
    for (let s = 0; s <= n; s++) {
      const k = s / n, x = a[0] + (b[0] - a[0]) * k, z = a[1] + (b[1] - a[1]) * k, r = a[2] + (b[2] - a[2]) * k, yc = a[3] + (b[3] - a[3]) * k;
      const rv = r / V;
      for (let i2 = Math.floor((x - r) / V); i2 <= Math.ceil((x + r) / V); i2++)
        for (let k2 = Math.floor((z - r) / V); k2 <= Math.ceil((z + r) / V); k2++)
          for (let j = Math.floor((yc - r) / V); j <= Math.ceil((yc + r) / V); j++) {
            if (j < -1) continue;
            const dx = (i2 + 0.5) - x / V, dz = (k2 + 0.5) - z / V, dy = (j + 0.5) - yc / V;
            const d = Math.hypot(dx, dy, dz);
            if (d > rv) continue;
            v.set(i2, j, k2, color(i2, j, k2, dy / rv));
            if (hf && i2 >= 0 && k2 >= 0 && i2 < HW && k2 < HD) hf[i2 * HD + k2] = Math.max(hf[i2 * HD + k2], (j + 1) * V);
          }
    }
  }
}

export const surfZ = (x, y) => TRUNK.z + Math.sqrt(Math.max(0, (trunkR(y) + 2) ** 2 - (x - TRUNK.x - Math.sin(y * 0.03) * 2) ** 2));

function veinMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uProg: { value: 0 }, uTime: { value: 0 }, uK: { value: 1 } },
    vertexShader: `
      attribute vec3 color;
      varying vec3 vC;
      varying float vP;
      void main() {
        vC = color;
        vec3 p = position;
        vP = p.y < 7.0 ? clamp((236.0 - p.z) / 80.0, 0.0, 1.0) : 1.0 + clamp((p.y - 8.0) / 110.0, 0.0, 1.0) + max(0.0, abs(p.x - 180.0) - 20.0) / 120.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProg, uTime, uK;
      varying vec3 vC;
      varying float vP;
      void main() {
        if (vP > uProg) discard;
        float pulse = 0.7 + 0.5 * sin(vP * 18.0 - uTime * 4.0);
        float edge = smoothstep(0.0, 0.12, uProg - vP);
        vec3 col = vC * (1.2 + pulse * 0.8 + (1.0 - edge) * 2.0) * uK;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

export function buildTree(r) {
  const hf = new Float32Array(HW * HD);
  const t = new Vox(V);
  const glow = new Vox(1);
  const cx0 = TRUNK.x / V, cz0 = TRUNK.z / V;
  const chamber = { x: 180, z: 140, r: 13 };
  for (let j = 0; j < 60; j++) {
    const y = j * V + 1, R = trunkR(y), lean = Math.sin(y * 0.03) * 2;
    for (let i = Math.floor(cx0 - 25); i <= Math.ceil(cx0 + 25); i++)
      for (let k = Math.floor(cz0 - 25); k <= Math.ceil(cz0 + 25); k++) {
        const x = i * V + 1, z = k * V + 1, a = Math.atan2(z - TRUNK.z, x - TRUNK.x - lean);
        const bump = Math.sin(a * 7 + y * 0.05) * 1.2 + Math.sin(a * 3 - y * 0.08) * 1.4 + (y < 24 ? Math.max(0, Math.sin(a * 5 + 1)) * (24 - y) * 0.3 : 0);
        const d = Math.hypot(x - TRUNK.x - lean, z - TRUNK.z), Rr = R + bump - (y > 104 ? (y - 104) * 0.9 : 0);
        if (d > Rr) continue;
        const dc = Math.hypot(x - chamber.x, z - chamber.z);
        const inDoor = Math.abs(x - DOOR.x) < DOOR.half && z > TRUNK.z && y < DOOR.h - 6 + Math.sqrt(Math.max(0, DOOR.half * DOOR.half - (x - DOOR.x) ** 2)) * 0.55;
        if (y < 36 && dc < chamber.r) continue;
        if (inDoor) continue;
        const inside = y < 38 && dc < chamber.r + 3 && d < Rr - 3;
        const groove = Math.sin(a * 22 + Math.sin(y * 0.07) * 2) > 0.72;
        const c = inside ? pick(C.barkDark, r()) : y < 3 && r() < 0.5 ? pick(C.rootMoss, r()) : groove ? pick(C.barkDark, r()) : patch(a * 30, y * 0.6) > 0.5 ? pick(C.barkHi, r()) : pick(C.bark, r());
        t.set(i, j, k, c);
      }
  }
  for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) if (Math.hypot(i, k) < 6.5) t.set(Math.floor(chamber.x / V) + i, 0, Math.floor(chamber.z / V) + k, (i + k) % 2 ? pick(C.woodDark, r()) : pick(C.barkDark, r()));

  for (const [ex, ey] of P.EYES)
    for (let dx = -6; dx <= 6; dx += 2)
      for (let dy = -4; dy <= 4; dy += 2) {
        const e = (dx * dx) / 36 + (dy * dy) / 14;
        if (e > 1.1) continue;
        const x = ex + dx, z = surfZ(x, ey + dy) + 0.5;
        t.set(Math.floor(x / V), Math.floor((ey + dy) / V), Math.floor(z / V), e > 0.55 ? pick(C.barkDark, r()) : dy === 0 ? 0x2e2648 : 0x4a3e66);
      }

  const limbs = [[[180, 98, 7, 120], [140, 110, 5, 104], [110, 120, 4, 80]], [[180, 98, 7, 120], [222, 110, 5, 104], [252, 120, 4, 80]], [[180, 100, 6, 120], [180, 116, 5, 96], [180, 126, 4, 70]], [[180, 100, 6, 118], [150, 118, 4, 134]], [[180, 100, 6, 118], [212, 118, 4, 134]]];
  for (const L of limbs) tube(t, L.map(([x, y, rr, z]) => [x, z, rr, y]), () => pick(C.bark, r()), null);

  const rootCol = (i, j, k, up) => (up > 0.55 && r() < 0.45 ? pick(C.rootMoss, r()) : up > 0.2 && r() < 0.25 ? pick(C.barkHi, r()) : pick(C.root, r()));
  for (const R of ROOTS) tube(t, R, rootCol, hf);

  const win = [148, 46];
  const wa = Math.atan2(150 - TRUNK.z, win[0] - TRUNK.x), wr = trunkR(win[1]) + 1.2;
  const wx = TRUNK.x + Math.cos(wa) * wr, wz = TRUNK.z + Math.sin(wa) * wr;
  for (let dx = -4; dx <= 4; dx++)
    for (let dy = -4; dy <= 4; dy++) {
      const d = Math.hypot(dx, dy);
      if (d > 4.5) continue;
      if (d > 3.3) glow.set(Math.round(wx + dx), win[1] + dy, Math.round(wz), d > 3.9 ? 0x8a6a3a : 0xc8a050);
      else glow.set(Math.round(wx + dx), win[1] + dy, Math.round(wz), dy === -1 || dy === 1 ? pick(C.woodDark, r()) : dx % 2 ? 0xffc870 : [0xb0323a, 0x2a6a8a, 0xd8a03a, 0x3a7a4a][(dx + 4) % 4]);
    }

  const lv = new Vox(4), fruit = new Vox(2);
  for (const [bx, by, bz, br] of BLOBS) {
    const R = br / 4;
    for (let i = Math.floor((bx - br) / 4); i <= Math.ceil((bx + br) / 4); i++)
      for (let j = Math.floor((by - br * 0.7) / 4); j <= Math.ceil((by + br * 0.7) / 4); j++)
        for (let k = Math.floor((bz - br) / 4); k <= Math.ceil((bz + br) / 4); k++) {
          const dx = i + 0.5 - bx / 4, dy = (j + 0.5 - by / 4) / 0.7, dz = k + 0.5 - bz / 4;
          const d = Math.hypot(dx, dy, dz) + patch(i * 9, k * 9 + j * 5) * 0.8;
          if (d > R || d < R - 1.8) continue;
          if (lv.has(i, j, k)) continue;
          const up = dy / R;
          lv.set(i, j, k, up > 0.45 ? (r() < 0.08 ? pick(C.leafGold, r()) : pick(C.leafHi, r())) : up < -0.3 ? pick(C.leafDeep, r()) : pick(C.leaf, r()));
          if (d > R - 1 && r() < 0.05 && up > -0.6) {
            const fx = Math.floor(((i + 0.5) * 4 + (dx / (d || 1)) * 3) / 2), fy = Math.floor(((j + 0.5) * 4 - 2) / 2), fz = Math.floor(((k + 0.5) * 4 + (dz / (d || 1)) * 3) / 2);
            fruit.set(fx, fy, fz, pick(C.fruit, r()));
            fruit.set(fx, fy - 1, fz, C.fruit[1]);
          }
        }
  }

  const vein = new Vox(1);
  for (let s = 0; s < 3; s++) {
    let x = 180 + (s - 1) * 3;
    for (let z = 228; z >= 158; z--) {
      x += Math.sin(z * 0.21 + s * 2) * 0.5;
      vein.set(Math.round(x), 3, z, s === 1 ? 0xffe08a : 0xffc86a);
    }
  }
  for (let s = 0; s < 6; s++) {
    const a0 = Math.PI / 2 + (s - 2.5) * 0.17;
    for (let y = 30; y < 112; y++) {
      const a = a0 + Math.sin(y * 0.06 + s * 1.7) * 0.07 + (y > 90 ? (s - 2.5) * (y - 90) * 0.006 : 0);
      const rr = trunkR(y) + 2.6;
      vein.set(Math.round(TRUNK.x + Math.cos(a) * rr), y, Math.round(TRUNK.z + Math.sin(a) * rr), y % 9 === 0 ? 0xffffff : 0xffd27a);
    }
  }
  for (const pl of [PLAT_L, PLAT_R]) {
    const left = pl === PLAT_L, x0 = left ? 150 : 210, x1 = left ? pl.x1 - 30 : pl.x0 + 30;
    for (let k = 0; k <= 60; k++) {
      const u = k / 60, x = x0 + (x1 - x0) * u, y = 104 + Math.sin(u * Math.PI) * 10, z = 118 - u * 14;
      vein.set(Math.round(x), Math.round(y), Math.round(z), 0xffe8a0);
    }
  }

  const veinMat = veinMaterial();
  const leafMat = windMaterial(0.02, 92);
  const fruitMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const lidMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const meshes = {
    trunk: t.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), { cast: true, receive: true, jitter: 0.07 }),
    leaves: lv.mesh(leafMat, { cast: true, receive: true, jitter: 0.1 }),
    fruit: fruit.mesh(fruitMat, { cast: false, receive: false, jitter: 0.05 }),
    glow: glow.mesh(glowMat, { cast: false, receive: false, jitter: 0.03 }),
    veins: vein.mesh(veinMat, { cast: false, receive: false, jitter: 0 }),
  };

  const eyeV = new Vox(1), ez0 = surfZ(P.EYES[0][0], P.EYES[0][1]);
  for (const [ex, ey] of P.EYES) {
    const oz = Math.round(surfZ(ex, ey) - ez0);
    for (let dx = -4; dx <= 4; dx++)
      for (let dy = -2; dy <= 2; dy++) {
        if ((dx * dx) / 20 + (dy * dy) / 6 > 1) continue;
        eyeV.set(ex + dx - P.EYES[0][0], dy, oz, Math.hypot(dx + 1, dy - 0.5) < 1.6 ? 0xffffff : Math.abs(dx) < 2 && Math.abs(dy) < 2 ? 0x4a3a7a : 0xfff0b0);
      }
  }
  const eyes = eyeV.mesh(lidMat, { cast: false, receive: false, trim: false, jitter: 0 });
  eyes.position.set(P.EYES[0][0], P.EYES[0][1], ez0 + 1.5);
  eyes.scale.y = 0.05;
  eyes.visible = false;
  const smileV = new Vox(1);
  for (let dx = -9; dx <= 9; dx++) smileV.set(dx, Math.round((dx * dx) / 14), 0, 0xffe8a0);
  const smile = smileV.mesh(lidMat, { cast: false, receive: false, trim: false, jitter: 0 });
  smile.position.set(TRUNK.x, 54, surfZ(TRUNK.x, 54) + 1.5);
  smile.scale.setScalar(0.001);
  smile.visible = false;

  const groundH = (x, z) => {
    const i = Math.floor(x / V), k = Math.floor(z / V);
    if (i < 0 || k < 0 || i >= HW || k >= HD) return 0;
    return hf[i * HD + k];
  };
  return { meshes, eyes, smile, groundH, veinMat, fruitMat, lidMat };
}
