import * as THREE from "three";
import { pick, glowMat } from "../../kit.js";
import { Vox, vmesh, disc } from "./vox.js";
import { C } from "./palette.js";
import { KEEP, DOME, TOWERS, STARS, ORDER, P } from "./layout.js";

const R = Math.round;

function wallCol(r, x, y, z) {
  const row = Math.floor(y / 2) % 2, brick = (Math.floor((x + z + row * 2) / 3) + row) % 2;
  return r() < 0.05 ? pick(C.stoneDark, r()) : brick ? C.stone[0] : pick(C.stone, r());
}

const MOON = [[1, 3], [0, 2], [-1, 2], [-1, 1], [-2, 1], [-2, 0], [-1, 0], [-2, -1], [-1, -1], [-1, -2], [0, -2], [1, -3]];

export function finialMoon(gl, cx, top, cz) {
  gl.set(cx, top, cz, C.gold[1]);
  gl.set(cx, top + 1, cz, C.gold[2]);
  for (const [a, b] of MOON) gl.set(cx + a, top + 4 + b, cz, a === -2 ? 0xfff0b0 : C.gold[(a + b) & 1]);
}

const STAR5 = ["...X...", "..XXX..", "XXXXXXX", ".XXXXX.", "..XXX..", ".XX.XX.", ".X...X."];

export function finialStar(gl, cx, top, cz) {
  STAR5.forEach((row, k) => {
    for (let i = 0; i < 7; i++) if (row[i] === "X") gl.set(cx + i - 3, top + 7 - k, cz, k > 1 && k < 4 && i > 1 && i < 5 ? 0xfff6d0 : C.gold[(i + k) & 1]);
  });
}

export function tower(v, gl, r, cx, cz, rad, y0, y1, roofH, { windows = 3, finial = true, cool = false } = {}) {
  for (let y = y0; y < y1; y++) {
    const band = y === y1 - 1 || y % 9 === 0;
    for (let i = -rad - 1; i <= rad + 1; i++)
      for (let k = -rad - 1; k <= rad + 1; k++) {
        const d = Math.hypot(i, k);
        if (d > rad + 0.5 || d < rad - 1.2) continue;
        v.set(cx + i, y, cz + k, band ? pick(C.trim, r()) : wallCol(r, i, y, k));
      }
  }
  for (let i = -rad - 1; i <= rad + 1; i++)
    for (let k = -rad - 1; k <= rad + 1; k++) {
      const d = Math.hypot(i, k);
      if (d > rad + 1.5) continue;
      v.set(cx + i, y1, cz + k, pick(C.trim, r()));
      if (d > rad + 0.4 && (Math.atan2(k, i) * 8 / Math.PI + 16) % 2 < 1) v.set(cx + i, y1 + 1, cz + k, C.stone[0]);
    }
  for (let j = 0; j < roofH; j++) {
    const rr = (rad + 1.5) * (1 - j / roofH) ** 0.9;
    for (let i = -rad - 2; i <= rad + 2; i++)
      for (let k = -rad - 2; k <= rad + 2; k++) {
        const d = Math.hypot(i, k);
        if (d > rr + 0.3 || d < rr - 1.6) continue;
        v.set(cx + i, y1 + 1 + j, cz + k, j % 4 === 0 ? pick(C.roofHi, r()) : pick(C.roof, r()));
      }
  }
  const top = y1 + 1 + roofH;
  if (finial) finialMoon(gl, cx, top, cz);
  for (let w = 0; w < windows; w++) {
    const a = (w - (windows - 1) / 2) * 0.7, wy = y0 + 6 + w * 7 + (w % 2) * 3;
    if (wy + 3 >= y1) continue;
    const wx = R(Math.sin(a) * rad), wz = R(Math.cos(a) * rad);
    for (let j = 0; j < 3; j++) {
      v.set(cx + wx, wy + j, cz + wz, null);
      gl.set(cx + wx, wy + j, cz + wz, cool ? C.windowCool : C.window);
    }
  }
}

function buildKeep(r) {
  const v = new Vox(2), gl = new Vox(2);
  const x0 = KEEP.x0 / 2, x1 = KEEP.x1 / 2, z0 = KEEP.z0 / 2, z1 = KEEP.z1 / 2, H = KEEP.h / 2;
  for (let x = x0; x < x1; x++)
    for (let z = z0; z < z1; z++)
      for (let y = 0; y < H; y++) {
        if (x > x0 && x < x1 - 1 && z > z0 && z < z1 - 1 && y < H - 1) continue;
        const band = y === 7 || y === 15 || y === H - 1;
        v.set(x, y, z, band ? pick(C.trim, r()) : wallCol(r, x, y, z));
      }
  for (let x = x0; x < x1; x++)
    for (let z = z0; z < z1; z++) {
      const edge = x === x0 || x === x1 - 1 || z === z0 || z === z1 - 1;
      if (edge && (x + z) % 2 === 0) v.set(x, H, z, pick(C.stone, r()));
    }
  const gx0 = 81, gx1 = 89;
  for (let x = gx0; x < gx1; x++)
    for (let y = 0; y < 7; y++) {
      const dx = x - (gx0 + gx1 - 1) / 2, arch = y < 5 || Math.abs(dx) < 3.6 - (y - 5) * 1.6;
      if (!arch) continue;
      v.set(x, y, z1 - 1, (x + y) % 3 === 0 ? C.door[1] : C.door[0]);
      if (Math.abs(dx) > 3 || y === 6) v.set(x, y, z1, pick(C.trim, r()));
    }
  for (const y of [2, 4]) for (const x of [82, 87]) gl.set(x, y, z1, C.gold[1]);
  for (let x = 75; x < 95; x++)
    for (let z = z1; z < z1 + 3; z++) {
      v.set(x, 15, z, pick(C.trim, r()));
      if (z === z1 + 2 && x % 2 === 0) v.set(x, 16, z, C.stone[0]);
    }
  for (let x = 75; x < 95; x += 3) v.set(x, 14, z1 + 2, C.stoneDark[0]);
  for (const wx of [73, 77, 93, 97]) for (let j = 9; j < 13; j++) gl.set(wx, j, z1, j === 12 ? C.gold[0] : C.window);
  for (const wx of [73, 97]) for (let j = 2; j < 5; j++) gl.set(wx, j, z1, C.windowCool);
  for (let x = 74; x < 79; x++) for (let z = 25; z < 30; z++) for (let y = 0; y < 4; y++) v.set(x, y, z, y === 3 ? pick(C.stone, r()) : wallCol(r, x, y, z));
  for (let x = 72; x < 76; x++) for (let z = 23; z < 26; z++) for (let y = 0; y < 9; y++) v.set(x, y, z, y === 8 ? pick(C.trim, r()) : wallCol(r, x, y, z));
  tower(v, gl, r, R(TOWERS[0].x / 2), R(TOWERS[0].z / 2), 4, 0, 31, 12, { windows: 3 });
  tower(v, gl, r, R(TOWERS[1].x / 2), R(TOWERS[1].z / 2), 4, 0, 31, 12, { windows: 3, cool: true });
  tower(v, gl, r, x0, z1 - 1, 2, 0, 24, 7, { windows: 1 });
  tower(v, gl, r, x1 - 1, z1 - 1, 2, 0, 24, 7, { windows: 1, cool: true });
  disc(v, R(DOME.x / 2), H, R(DOME.z / 2), 10.4, 2, (i, j, k) => (j === 1 && Math.hypot(i, k) > 9.4 ? C.gold[(i + k) & 1] : pick(C.trim, r())));
  for (const [px, pz] of [[R(TOWERS[0].x / 2) + 3, R(TOWERS[0].z / 2) + 4], [R(TOWERS[1].x / 2) - 3, R(TOWERS[1].z / 2) + 4]])
    for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) v.set(px + i, 22 - j, pz, j > 3 ? C.gold[0] : pick(C.cloth, r()));
  const body = vmesh(v, null, { cast: true, jitter: 0.05 });
  const glow = vmesh(gl, glowMat, { jitter: 0 });
  glow.castShadow = false;
  return { body, glow };
}

function domeMesh() {
  const pts = STARS.map((s) => new THREE.Vector3(s.at[0] / 46, 0.58 - s.at[1] / 52, 0.82).normalize());
  const seq = ORDER.map((i) => pts[i]);
  const cols = STARS.map((s) => new THREE.Color(s.col));
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uLines: { value: 0 }, uFill: { value: 0 }, uWake: { value: 0 },
      uPts: { value: seq }, uLit: { value: new Array(6).fill(0) }, uCol: { value: ORDER.map((i) => cols[i]) },
    },
    vertexShader: `
      varying vec3 vP;
      varying vec3 vN;
      void main() {
        vP = position;
        vN = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uLines, uFill, uWake;
      uniform vec3 uPts[6];
      uniform vec3 uCol[6];
      uniform float uLit[6];
      varying vec3 vP;
      varying vec3 vN;
      float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float seg(vec3 p, vec3 a, vec3 b) {
        vec3 pa = p - a, ba = b - a;
        float t = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * t);
      }
      void main() {
        vec3 p = normalize(vP);
        float el = p.y;
        vec3 col = mix(vec3(0.05, 0.06, 0.22), vec3(0.02, 0.025, 0.1), el);
        float az = atan(p.z, p.x);
        vec2 g = vec2(az * 9.0, el * 14.0);
        vec2 cell = floor(g), f = fract(g) - 0.5;
        float hs = h21(cell);
        vec2 off = vec2(h21(cell + 3.1), h21(cell + 7.7)) - 0.5;
        float dd = length(f - off * 0.6);
        float tw = 0.6 + 0.4 * sin(uTime * (1.5 + hs * 3.0) + hs * 20.0);
        col += vec3(0.75, 0.8, 1.0) * step(0.55, hs) * smoothstep(0.12, 0.0, dd) * tw * (0.5 + uFill * 0.25 + uWake * 0.6);
        float mer = smoothstep(0.035, 0.0, abs(fract(az * 1.2732) - 0.5) - 0.465) * 0.25 + smoothstep(0.02, 0.0, abs(el - 0.35)) * 0.3;
        col += vec3(0.55, 0.6, 0.9) * mer * (0.5 + uFill * 0.15);
        for (int i = 0; i < 5; i++) {
          float on = clamp(uLines - float(i), 0.0, 1.0);
          float d = seg(p, uPts[i], uPts[i + 1]);
          col += mix(vec3(0.8, 0.85, 1.0), vec3(1.0, 0.9, 0.6), uWake) * smoothstep(0.022, 0.004, d) * on * (1.4 + uWake);
        }
        for (int i = 0; i < 6; i++) {
          float d = length(p - uPts[i]);
          float base = 0.35 + uFill * 0.2 + uLit[i] * 1.6 + uWake * 0.8 + step(float(i) + 0.5, uLines + 1.0) * step(0.5, uLines) * 0.8;
          col += uCol[i] * (smoothstep(0.06, 0.0, d) * base + smoothstep(0.16, 0.0, d) * uLit[i] * 0.5);
        }
        float rim = pow(1.0 - abs(vN.z), 3.0);
        col += vec3(0.35, 0.4, 0.85) * rim * 0.35;
        col *= 1.0 + uWake * 0.4;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  m.scale.setScalar(DOME.r);
  m.position.set(DOME.x, DOME.y + 3.6, DOME.z);
  m.castShadow = true;
  m.receiveShadow = false;
  return { mesh: m, u: mat.uniforms };
}

function stitchLine(v, ax, ay, bx, by, col) {
  const n = Math.max(Math.abs(bx - ax), Math.abs(by - ay));
  for (let t = 0; t <= n; t++) if (t % 2 === 0 || n < 3) v.set(R(ax + (bx - ax) * t / n), R(ay + (by - ay) * t / n), 0, col);
}

export const TAP = { w: 22, h: 15, top: 26 };
export const tapUV = (i) => [R(((STARS[i].at[0] + 30) / 56) * (TAP.w - 4)) + 2 - TAP.w / 2, -R(((STARS[i].at[1] + 32) / 50) * (TAP.h - 5)) - 2];

function buildTapestry(r) {
  const group = new THREE.Group();
  group.position.set(P.TAPESTRY[0], TAP.top, P.TAPESTRY[1] + 0.4);
  const cloth = new Vox(1), st = new Vox(1), roll = new Vox(1);
  const hw = TAP.w / 2;
  for (let x = -hw; x < hw; x++)
    for (let y = -TAP.h; y < 0; y++) {
      const border = x === -hw || x === hw - 1 || y === -TAP.h || y === -1, inner = x === -hw + 1 || x === hw - 2 || y === -TAP.h + 1 || y === -2;
      cloth.set(x, y, 0, border ? pick(C.tassel, r()) : inner ? pick(C.cloth, r()) : pick(C.tapestry, r()));
    }
  for (let x = -hw; x < hw; x += 2) cloth.set(x, -TAP.h - 1, 0, C.tassel[1]);
  for (let k = 0; k < 5; k++) {
    const a = ORDER[k], b = ORDER[k + 1], [ax, ay] = tapUV(a), [bx, by] = tapUV(b);
    stitchLine(st, ax, ay, bx, by, 0xdde4ff);
  }
  for (let a = 0; a < 12; a++) {
    const t = a / 11 * Math.PI * 1.1 - 0.3;
    st.set(R(hw - 5 + Math.cos(t) * 2.5), R(-TAP.h + 4 + Math.sin(t) * 2.5), 0, 0xffe8a0);
  }
  const clothM = vmesh(cloth, null, { jitter: 0.08 });
  clothM.castShadow = false;
  const stMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  stMat.color.setScalar(0.12);
  const stM = new THREE.Mesh(st.geometry(0), stMat);
  stM.position.z = 0.6;
  const starGeo = new THREE.BoxGeometry(1.6, 1.6, 0.6);
  const stars = new THREE.InstancedMesh(starGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }), 6);
  const o = new THREE.Object3D(), col = new THREE.Color();
  for (let i = 0; i < 6; i++) {
    const [x, y] = tapUV(i);
    o.position.set(x + 0.5, y + 0.5, 0.9);
    o.rotation.z = Math.PI / 4;
    o.updateMatrix();
    stars.setMatrixAt(i, o.matrix);
    stars.setColorAt(i, col.setHex(STARS[i].col).multiplyScalar(0.1));
  }
  stars.frustumCulled = false;
  const sheet = new THREE.Group();
  sheet.add(clothM, stM, stars);
  for (let x = -hw - 1; x <= hw; x++)
    for (let a = 0; a < 8; a++) {
      const yy = R(Math.cos(a * Math.PI / 4) * 1.6), zz = R(Math.sin(a * Math.PI / 4) * 1.6);
      roll.set(x, yy, zz, x <= -hw || x >= hw - 1 ? pick(C.tassel, r()) : (a + x) % 3 ? pick(C.tapestry, r()) : pick(C.cloth, r()));
    }
  for (let x = -hw; x < hw; x++) roll.set(x, 0, 0, C.tapestry[0]);
  const rollM = vmesh(roll, null, { jitter: 0.06 });
  rollM.castShadow = false;
  const rib = new Vox(1);
  for (let a = 0; a < 10; a++) rib.set(0, R(Math.cos(a * 0.63) * 2.3), R(Math.sin(a * 0.63) * 2.3), 0xe8ecff);
  for (const [x, y] of [[-1, 1], [-2, 2], [1, 1], [2, 2], [-1, -2], [1, -3]]) rib.set(x, y + 1, 2, 0xf4f6ff);
  const ribM = new THREE.Mesh(rib.geometry(0), new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6a6a90 }));
  rollM.add(ribM);
  group.add(sheet, rollM);
  rollM.position.y = -1;
  sheet.scale.y = 0.02;
  function update(t, s) {
    const u = s.unroll, sag = s.ribbon * (1 - u);
    sheet.scale.y = Math.max(0.02, u);
    rollM.position.y = -1.6 - u * (TAP.h - 0.4) - sag * 1.2;
    rollM.rotation.x = -u * Math.PI * 6 + Math.sin(t * 2.4) * 0.05 * sag;
    rollM.rotation.z = Math.sin(t * 1.7) * 0.04 * sag;
    ribM.visible = s.ribbon < 0.5;
    stMat.color.setScalar(0.12 + s.read * 1.25 + Math.sin(t * 2) * 0.05 * s.read);
    for (let i = 0; i < 6; i++) {
      const k = s.read * 0.35 + s.tapLit[i] * 1.8 + 0.06;
      stars.setColorAt(i, col.setHex(STARS[i].col).multiplyScalar(k));
    }
    stars.instanceColor.needsUpdate = true;
  }
  return { group, update, ribbon: ribM };
}

export function buildCastle(root, r) {
  const keep = buildKeep(r);
  const dome = domeMesh();
  const tap = buildTapestry(r);
  root.add(keep.body, keep.glow, dome.mesh, tap.group);
  return { keep, dome, tap };
}
