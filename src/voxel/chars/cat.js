import * as THREE from "three";
import { VoxelModel } from "../mesher.js";
import { skinMerge } from "../skin.js";

const S = 0.82;
const C = {
  o: 0xe8863a, ol: 0xf7b267, d: 0xb85a24, tip: 0x9a4520, c: 0xfbe3c0, pink: 0xf29aa0, blush: 0xf7a0a6,
  eye: 0xb8e04a, ink: 0x2b1d3a, white: 0xffffff, whisker: 0xfff4e4, zz: 0xbfe6ff, bang: 0xffe066,
};
const BODY = { cx: 3, cy: 3, rx: 14, ry: 7.5, rz: 8.5, bend: 3.5 };
const HAUNCH = { x: 9, y: 4, rx: 5.5, ry: 4.5, rz: 3.5 };
const HC = [-10, 7, 4], HR = [6.5, 5.5, 5.5], HP = 2.4;
const NECK = [HC[0] + 0.5, HC[1] - 2, HC[2] - 2];
const TAIL_R = [2.0, 2.3, 2.4, 2.3, 2.1], TAIL_Y = 2.2;
const glow = new THREE.MeshBasicMaterial({ vertexColors: true });
const SB = { cy: 13, rx: 7, ry: 6.5, rz: 13 }, HIP = [0, 12, -7], NECKP = [0.5, 17.5, 10.5], TAILB = [0, 16, -11.5], TL = 4.2, TAIL_RS = [2.0, 2.2, 2.3, 2.2, 2.0];
const LEGS = [[-3.4, 7.5], [3.4, 7.5], [-3.6, -7.8], [3.6, -7.8]], LEG_TOP = 9, LEG_LEN = 9, WAKE_SWAP = 0.6, CURL_SWAP = 0.55;
const BACK = [0, SB.cy + SB.ry - HIP[1], -1.5 - HIP[2]];
const REST = { drop: 0, pitch: 0, sit: 0, puff: 0, headX: 0, headZ: 0, look: 0.6, tailUp: 0, earBack: 0, mouth: 0, fore: 0, foreS: 1 };
const HEART = [".x.x.", "xxxxx", "xxxxx", ".xxx.", "..x.."];
const ZROWS = ["xxxx", "...x", "..x.", ".x..", "xxxx"];
const zMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
zMat.onBeforeCompile = (sh) => {
  sh.vertexShader = "attribute float aFade;\nvarying float vFade;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvFade = aFade;");
  sh.fragmentShader = "varying float vFade;\n" + sh.fragmentShader.replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= vFade;");
};
zMat.customProgramCacheKey = () => "cat-z-fade";

/**
 * @param {number} size
 * @param {(m: VoxelModel) => void} fill
 * @param {number[]} pivot
 * @param {THREE.Material} [material]
 * @return {THREE.Group}
 */
function part(size, fill, pivot = [0, 0, 0], material) {
  const m = new VoxelModel(size);
  fill(m);
  const mesh = material ? new THREE.Mesh(m.geometry(0.03), material) : m.mesh();
  mesh.castShadow = !material;
  mesh.receiveShadow = !material;
  mesh.position.set(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
  const g = new THREE.Group();
  g.add(mesh);
  g.userData.cells = m.cells.size;
  g.userData.mesh = mesh;
  return g;
}

/**
 * @param {THREE.Object3D} g
 * @param {number[]} p
 * @param {number[]} [origin]
 * @return {THREE.Object3D}
 */
function place(g, p, origin = [0, 0, 0]) {
  g.position.set((p[0] - origin[0]) * S, (p[1] - origin[1]) * S, (p[2] - origin[2]) * S);
  return g;
}

/**
 * @param {number} size
 * @param {string[]} rows
 * @param {number} color
 * @param {THREE.Material} material
 * @return {THREE.Group}
 */
function glyph(size, rows, color, material) {
  return part(size, (m) => rows.forEach((row, j) => [...row].forEach((ch, i) => ch !== "." && m.set(i, rows.length - 1 - j, 0, color))), [rows[0].length / 2, 0, 0.5], material);
}

/**
 * @param {number} t
 * @param {number} period
 * @param {number} dur
 * @param {number} n
 * @return {number}
 */
function wiggle(t, period, dur, n) {
  const f = ((t % period) + period) % period;
  if (f >= dur) return 0;
  const u = f / dur;
  return Math.sin(u * Math.PI) * Math.sin(u * Math.PI * 2 * n);
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const zc = (x) => BODY.bend * ((x - BODY.cx) / BODY.rx) ** 2;

/**
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @return {number[]|null}
 */
function bodyNorm(x, y, z) {
  const nx = (x - BODY.cx) / BODY.rx, ny = (y - BODY.cy) / BODY.ry, nz = (z - zc(x)) / BODY.rz;
  return nx * nx + ny * ny + nz * nz <= 1 ? [nx, ny, nz] : null;
}

/**
 * @param {number} x
 * @param {number} y
 * @param {number} z
 * @return {boolean}
 */
function inHaunch(x, y, z) {
  const hz = zc(HAUNCH.x) + BODY.rz - 3;
  const a = (x - HAUNCH.x) / HAUNCH.rx, b = (y - HAUNCH.y) / HAUNCH.ry, c = (z - hz) / HAUNCH.rz;
  return a * a + b * b + c * c <= 1;
}

const solidAt = (x, y, z) => y >= 0 && (!!bodyNorm(x, y, z) || inHaunch(x, y, z));

/**
 * @param {number} i
 * @param {number} j
 * @param {number} k
 * @return {boolean}
 */
function headCell(i, j, k) {
  return Math.abs(i / HR[0]) ** HP + Math.abs(j / HR[1]) ** HP + Math.abs(k / HR[2]) ** HP <= 1;
}

/**
 * @param {number} i
 * @param {number} j
 * @return {number}
 */
function frontZ(i, j) {
  for (let k = 8; k >= -8; k--) if (headCell(i, j, k)) return k;
  return 0;
}

/**
 * @param {number} i
 * @param {number} k
 * @return {number}
 */
function topY(i, k) {
  for (let j = 8; j >= -8; j--) if (headCell(i, j, k)) return j;
  return 0;
}

function tailPath() {
  const pts = [], n = TAIL_R.length;
  for (let s = 0; s <= n; s++) {
    const th = -0.4 + (s / n) * 2.2;
    const r = TAIL_R[Math.min(s, n - 1)] + 0.4;
    let off = 0;
    for (; off < 12; off += 0.25) {
      const px = BODY.cx + (BODY.rx + off) * Math.cos(th), pz = zc(BODY.cx + BODY.rx * Math.cos(th)) + (BODY.rz + off) * Math.sin(th);
      let clear = true;
      for (let a = 0; a < 16 && clear; a++)
        for (const h of [0.5, TAIL_Y, TAIL_Y + 1.6])
          if (solidAt(px + Math.cos((a / 16) * Math.PI * 2) * r, h, pz + Math.sin((a / 16) * Math.PI * 2) * r)) clear = false;
      if (clear) {
        pts.push([px, pz]);
        break;
      }
    }
  }
  return pts;
}

/**
 * @param {VoxelModel} m
 */
function standBody(m) {
  for (let x = -8; x <= 7; x++)
    for (let y = 5; y <= 20; y++)
      for (let z = -14; z <= 13; z++) {
        const cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
        const nx = cx / SB.rx, ny = (cy - SB.cy) / SB.ry, nz = cz / SB.rz;
        const inB = nx * nx + ny * ny + nz * nz <= 1;
        let hb = false;
        for (const sx of [-1, 1]) if (((cx - sx * 4) / 3) ** 2 + ((cy - 11.5) / 4.5) ** 2 + ((cz + 7.5) / 4.5) ** 2 <= 1) hb = true;
        if (!inB && !hb) continue;
        let col = C.o;
        if (!inB) col = Math.sin(cy * 1.2 + cz * 0.35) > 0.6 && cy > 9 ? C.d : C.o;
        else if ((nz > 0.55 && ny < 0.45) || ny < -0.62) col = C.c;
        else if (ny > 0.15 && nz < 0.6 && Math.sin(cz * 0.8) > 0.55) col = C.d;
        else if (ny > 0.7) col = C.ol;
        m.set(x, y, z, col);
      }
}

/**
 * @param {boolean} front
 * @return {(m: VoxelModel) => void}
 */
function standLeg(front) {
  const n = Math.round(LEG_LEN);
  return (m) => {
    for (let x = -2; x <= 1; x++) {
      for (let y = -n; y <= -1; y++)
        for (let z = -2; z <= 1; z++) m.set(x, y, z, y <= -n + 1 || (front && y === -n + 2) ? C.c : !front && (y === -4 || y === -5) ? C.d : C.o);
      m.set(x, -n, 2, C.c);
    }
  };
}

/**
 * @param {number} i
 * @return {(m: VoxelModel) => void}
 */
function tailSeg(i) {
  const r = TAIL_RS[i], last = i === TAIL_RS.length - 1;
  return (m) => {
    for (let x = -3; x <= 2; x++)
      for (let y = 0; y < Math.ceil(TL); y++)
        for (let z = -3; z <= 2; z++) {
          const cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
          if (Math.hypot(cx, cz) > r) continue;
          m.set(x, y, z, last && cy > TL - 1.6 ? C.tip : Math.sin((i * TL + cy) * 0.9) > 0.55 ? C.d : cz > 0.6 ? C.ol : C.o);
        }
    if (last) m.set(0, Math.ceil(TL), 0, C.tip);
  };
}

/**
 * @param {number} a
 * @return {number}
 */
function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export class CatModel {
  /**
   * @param {{x: number, y: number, view: {name: string}}} cat
   */
  constructor(cat) {
    this.a = cat;
    this.blend = 0;
    this.root = new THREE.Group();
    this.pose = new THREE.Group();
    this.root.add(this.pose);

    this.body = part(S, (m) => {
      for (let x = -14; x <= 21; x++)
        for (let y = 0; y <= 12; y++)
          for (let z = -12; z <= 14; z++) {
            const n = bodyNorm(x, y, z), h = inHaunch(x, y, z);
            if (!n && !h) continue;
            if (n) {
              const [nx, ny, nz] = n;
              const chest = x < HC[0] + 8 && nz > 0.25 && ny < 0.55;
              const stripe = x > HC[0] + 5 && Math.sin(x * 0.8 + nz * 1.4) > 0.5 && ny > 0.1 - 0.45 * Math.max(0, -nz);
              m.set(x, y, z, chest ? C.c : stripe ? C.d : ny > 0.74 ? C.ol : y === 0 ? C.d : C.o);
            } else {
              m.set(x, y, z, Math.sin(y * 1.2 + x * 0.35) > 0.6 && y > 2 ? C.d : C.o);
            }
          }
    }, [BODY.cx, 0, zc(BODY.cx)]);
    place(this.body, [BODY.cx, 0, zc(BODY.cx)]);

    this.paws = part(S, (m) => {
      for (const px of [HC[0] - 3, HC[0] + 4]) {
        for (let x = px - 2; x <= px + 1; x++)
          for (let y = 0; y <= 2; y++)
            for (let z = HC[2] - 2; z <= HC[2] + 8; z++) {
              const edge = x === px - 2 || x === px + 1;
              if (y === 2 && (edge || z === HC[2] + 8)) continue;
              if (z === HC[2] + 8 && edge && y === 1) continue;
              m.set(x, y, z, z >= HC[2] + 6 ? C.c : C.o);
            }
        m.set(px - 1, 1, HC[2] + 9, C.c);
        m.set(px, 1, HC[2] + 9, C.c);
      }
    });

    const face = new Map();
    const paint = (i, j, c) => face.set(`${i},${j}`, c);
    for (const s of [-1, 1]) {
      paint(4 * s, 0, C.blush);
      paint(5 * s, 0, C.blush);
    }
    paint(-4, 1, C.ink);
    paint(-3, 2, C.ink);
    paint(-2, 1, C.ink);
    const muzzle = [];
    for (let i = -2; i <= 2; i++)
      for (let j = -3; j <= -1; j++) {
        if (j === -1 && Math.abs(i) === 2) continue;
        const col = i === 0 && j === -1 ? C.pink : (i === 0 && j === -2) || (Math.abs(i) === 1 && j === -3) ? C.ink : C.c;
        muzzle.push([i, j, frontZ(i, j) + 1, col]);
      }
    this.head = part(S, (m) => {
      for (let i = -7; i <= 7; i++)
        for (let j = -6; j <= 6; j++)
          for (let k = -7; k <= 7; k++) {
            if (!headCell(i, j, k)) continue;
            const front = k === frontZ(i, j);
            let col = j >= 4 ? C.ol : C.o;
            if (front && face.has(`${i},${j}`)) col = face.get(`${i},${j}`);
            else if ((i === 0 && j >= 3 && k >= -2) || (Math.abs(i) === 2 && j >= 3 && k >= 1)) col = C.d;
            else if ((j <= -2 && Math.abs(i) <= 3 && k >= 2) || (j <= -4 && k >= 0)) col = C.c;
            m.set(HC[0] + i, HC[1] + j, HC[2] + k, col);
          }
      for (const [i, j, k, col] of muzzle) m.set(HC[0] + i, HC[1] + j, HC[2] + k, col);
    }, NECK);
    place(this.head, NECK);
    this.head.rotation.order = "YXZ";
    this.headBase = this.head.position.clone();

    const decal = (cells, center) => {
      const pv = [HC[0] + center[0] + 0.5, HC[1] + center[1] + 0.5, HC[2] + frontZ(center[0], center[1]) + 0.5];
      const g = part(S, (m) => cells.forEach(([i, j, col]) => m.set(HC[0] + i, HC[1] + j, HC[2] + frontZ(i, j) + (col === C.pink ? 1 : 0), col)), pv);
      place(g, pv, NECK);
      g.position.z += 0.12;
      g.userData.mesh.castShadow = false;
      this.head.add(g);
      return g;
    };
    this.eyeShut = decal([[2, 1, C.ink], [3, 2, C.ink], [4, 1, C.ink]], [3, 1]);
    this.eyeOpen = decal([
      [2, 2, C.white], [3, 2, C.ink], [4, 2, C.eye],
      [2, 1, C.eye], [3, 1, C.ink], [4, 1, C.eye],
      [2, 0, C.eye], [3, 0, C.ink], [4, 0, C.eye],
    ], [3, 1]);
    this.eyeOpen.visible = false;
    this.tongue = decal([[0, -3, C.pink], [0, -4, C.pink]], [0, -3]);
    this.tongue.visible = false;
    this.eyeOpenL = decal([
      [-2, 2, C.white], [-3, 2, C.ink], [-4, 2, C.eye],
      [-2, 1, C.eye], [-3, 1, C.ink], [-4, 1, C.eye],
      [-2, 0, C.eye], [-3, 0, C.ink], [-4, 0, C.eye],
    ], [-3, 1]);
    this.eyeOpenL.visible = false;
    this.yawn = decal([[-1, -2, C.ink], [0, -2, C.ink], [1, -2, C.ink], [-1, -3, C.ink], [0, -3, C.pink], [1, -3, C.ink], [0, -4, C.ink]], [0, -3]);
    this.yawn.visible = false;

    this.whiskers = part(0.22, (m) => {
      for (const s of [-1, 1])
        for (const w of [1, -1])
          for (let n = 0; n < 9; n++) m.set(s > 0 ? 12 + n : -13 - n, w * (1 + Math.floor(n / 3)), 0, C.whisker);
    }, [0, 0, 0]);
    place(this.whiskers, [HC[0] + 0.5, HC[1] - 1.5, HC[2] + frontZ(3, -2) + 1.4], NECK);
    this.whiskers.userData.mesh.castShadow = false;
    this.head.add(this.whiskers);

    const ear = (side) => {
      const g = part(S, (m) => {
        for (let j = 0; j <= 4; j++) {
          const lo = -2 + Math.floor(j / 2), hi = 2 - Math.ceil(j / 2);
          for (let i = lo; i <= hi; i++)
            for (let k = 0; k <= (j === 4 ? 0 : 1); k++) {
              const inner = k === 1 && i > lo && i < hi && j <= 2;
              m.set(i * side, j, k, inner ? C.pink : j >= 3 ? C.d : C.o);
            }
        }
      }, [0.5, 0, 1]);
      const ex = 3 * side;
      place(g, [HC[0] + ex + 0.5, HC[1] + topY(ex, 0) - 0.3, HC[2] + 0.5], NECK);
      this.head.add(g);
      return g;
    };
    this.earL = ear(-1);
    this.earR = ear(1);

    const path = tailPath();
    this.tail = [];
    this.tailYaw = [];
    this.tailLift = [0, 0.02, 0.03, 0.07, 0.18];
    let parent = this.pose, prevHead = 0, prevL = 0, dist = 0;
    for (let i = 0; i < TAIL_R.length; i++) {
      const [x0, z0] = path[i], [x1, z1] = path[i + 1];
      const L = Math.hypot(x1 - x0, z1 - z0), h = Math.atan2(z1 - z0, x1 - x0), r = TAIL_R[i], last = i === TAIL_R.length - 1, start = dist;
      const seg = part(S, (m) => {
        const R = Math.ceil(r) + 1;
        for (let x = -R; x <= Math.ceil(L) + R; x++)
          for (let y = -R; y <= R; y++)
            for (let z = -R; z <= R; z++) {
              const cx = x + 0.5, cy = y + 0.5, cz = z + 0.5;
              const along = Math.max(0, Math.min(L, cx));
              if (Math.hypot(cx - along, cy, cz) > r) continue;
              const g = start + cx;
              const col = last && cx > L - 3.5 ? C.tip : Math.sin(g * 0.7) > 0.55 ? C.d : cy > r * 0.55 ? C.ol : C.o;
              m.set(x, y, z, col);
            }
      });
      if (i === 0) {
        seg.position.set(x0 * S, TAIL_Y * S, z0 * S);
        seg.rotation.y = -h;
      } else {
        seg.position.set(prevL * S, 0, 0);
        let d = h - prevHead;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        seg.rotation.y = -d;
      }
      this.tailYaw.push(seg.rotation.y);
      seg.rotation.z = this.tailLift[i];
      parent.add(seg);
      this.tail.push(seg);
      parent = seg;
      prevHead = h;
      prevL = L;
      dist += L;
    }

    this.pose.add(this.body, this.paws, this.head);
    this.pose.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.pose), mid = box.getCenter(new THREE.Vector3());
    this.pose.position.set(-mid.x, 0, -mid.z);
    this.size = box.getSize(new THREE.Vector3());

    const headTop = [HC[0] + 0.5, HC[1] + HR[1] + 1, HC[2] + 0.5];
    this.zBase = new THREE.Vector3(headTop[0] * S, headTop[1] * S, headTop[2] * S);
    const zm = new VoxelModel(0.55);
    ZROWS.forEach((row, j) => [...row].forEach((ch, i) => ch !== "." && zm.set(i, ZROWS.length - 1 - j, 0, C.zz)));
    const zGeo = zm.geometry(0.03).translate((-ZROWS[0].length / 2) * 0.55, 0, -0.5 * 0.55);
    this.zFade = new THREE.InstancedBufferAttribute(new Float32Array(3), 1);
    zGeo.setAttribute("aFade", this.zFade);
    this.zees = new THREE.InstancedMesh(zGeo, zMat, 3);
    this.zees.frustumCulled = false;
    this.zees.castShadow = false;
    this.pose.add(this.zees);
    this.zd = new THREE.Object3D();
    this.bang = glyph(0.55, ["xx", "xx", "xx", "xx", "..", "xx"], C.bang, glow);
    this.bang.rotation.y = 0.6;
    this.bang.visible = false;
    this.pose.add(this.bang);
    this.hearts = [0, 1, 2, 3].map(() => {
      const h = glyph(0.5, HEART, 0xff86ad, glow);
      h.visible = false;
      this.pose.add(h);
      return h;
    });

    this.stand = new THREE.Group();
    this.stand.position.set(-this.pose.position.x, 0, -this.pose.position.z);
    this.sBody = part(S, standBody, HIP);
    this.sBody.position.set(HIP[0] * S, HIP[1] * S, HIP[2] * S);
    this.stand.add(this.sBody);
    this.legs = LEGS.map(([x, z], i) => {
      const g = part(S, standLeg(i < 2));
      g.position.set((x - HIP[0]) * S, (LEG_TOP - HIP[1]) * S, (z - HIP[2]) * S);
      this.sBody.add(g);
      return g;
    });
    this.sTail = [];
    let tp = this.sBody;
    TAIL_RS.forEach((r, i) => {
      const g = part(S, tailSeg(i));
      if (i === 0) g.position.set((TAILB[0] - HIP[0]) * S, (TAILB[1] - HIP[1]) * S, (TAILB[2] - HIP[2]) * S);
      else g.position.y = TL * S;
      tp.add(g);
      this.sTail.push(g);
      tp = g;
    });
    this.neck = new THREE.Group();
    this.neck.position.set((NECKP[0] - HIP[0]) * S, (NECKP[1] - HIP[1]) * S, (NECKP[2] - HIP[2]) * S);
    this.sBody.add(this.neck);
    this.stand.visible = false;
    this.pose.add(this.stand);

    this.standing = false;
    this.poof = 0;
    this.hm = 0;
    this.yaw = -0.6;
    this.lookYaw = 0;
    this.phase = 0;
    this.T = { ...REST };
    this.sp = { ...REST };
    this.curlPos = new THREE.Vector3();
    this.curlRot = new THREE.Vector3();
    this.standPos = new THREE.Vector3();
    this.standRot = new THREE.Vector3();
    this.tmp = new THREE.Vector3();
    this.back = 0;

    this.root.rotation.y = -0.6;
    this.skin = skinMerge(this.root);
    this.tailBones = this.sTail.map((g) => g.children.find((o) => o.isBone));
  }

  /**
   * @param {number} dt
   * @param {number} t
   * @param {number} height
   */
  update(dt, t, height) {
    const a = this.a, mode = a.mode ?? "sleep", state = a.state ?? a.view?.name ?? "sleep", st = a.stateT ?? 0, dur = a.stateDur || 1;
    const standing = !!a.move || (state === "wake" ? st >= WAKE_SWAP : state === "curl" ? st < dur * CURL_SWAP : mode === "awake");
    if (standing !== this.standing) {
      this.standing = standing;
      this.poof = 0.3;
    }
    this.poof = Math.max(0, this.poof - dt);
    const stir = !standing && (state === "stir" || state === "wake" || (!a.scripted && a.view?.name === "stir"));

    this.updateCurl(dt, t, stir, standing);
    if (standing || this.hm > 0) this.updateStand(dt, t, a, state, st, dur);
    this.hm += ((standing ? 1 : 0) - this.hm) * Math.min(1, dt * 12);
    if (this.hm < 0.002 && !standing) this.hm = 0;
    if (this.hm > 0.998 && standing) this.hm = 1;
    const hm = this.hm, cp = this.curlPos, cr = this.curlRot;
    if (hm === 0) {
      this.head.position.copy(cp);
      this.head.rotation.set(cr.x, cr.y, cr.z);
    } else {
      const sp = this.standPos, sr = this.standRot;
      this.head.position.lerpVectors(cp, sp, hm);
      this.head.rotation.set(cr.x + (sr.x - cr.x) * hm, cr.y + (sr.y - cr.y) * hm, cr.z + (sr.z - cr.z) * hm);
    }

    this.body.visible = this.paws.visible = this.tail[0].visible = !standing;
    this.stand.visible = standing;

    const purr = state === "purr", hp = this.head.position;
    for (let i = 0; i < 4; i++) {
      const h = this.hearts[i], ph = (st * 0.55 + i / 4) % 1;
      h.visible = purr && st > 0.15;
      if (!h.visible) continue;
      h.position.set(hp.x + Math.sin(ph * 6 + i * 1.7) * 1.4, hp.y + 4.5 + ph * 7, hp.z + 1.5);
      h.scale.setScalar(Math.max(0.01, Math.sin(ph * Math.PI)) * 0.9);
      h.rotation.set(0, -this.yaw, Math.sin(t * 3 + i) * 0.25);
    }

    const yt = this.yawTarget(a, standing);
    if (this.yaw !== yt) {
      const d = wrapAngle(yt - this.yaw);
      this.yaw += Math.abs(d) < 0.0005 ? d : d * Math.min(1, dt * 7);
    }
    this.root.rotation.y = this.yaw;
    const pk = this.poof > 0 ? Math.sin((this.poof / 0.3) * Math.PI) : 0;
    this.root.scale.set(1 + pk * 0.08, 1 - pk * 0.12, 1 + pk * 0.08);

    const curlBack = 10.5 * S * this.body.scale.y;
    a.backHeight = curlBack + (this.back - curlBack) * hm + (a.jumpY || 0);
    this.root.position.set(a.x, (a.height ?? height) + (a.jumpY || 0), a.y);
    this.skin.sync();
  }

  /**
   * @param {object} a
   * @param {boolean} standing
   * @return {number}
   */
  yawTarget(a, standing) {
    if (!standing) return -0.6;
    const m = a.move;
    if (m && m.face == null && !m.hop) {
      const dx = m.to.x - m.from.x, dz = m.to.y - m.from.y;
      if (Math.hypot(dx, dz) > 0.5) return Math.atan2(dx, dz);
    }
    return (a.face ?? 1) * 1.15;
  }

  /**
   * @param {number} dt
   * @param {number} t
   * @param {boolean} stir
   * @param {boolean} standing
   */
  updateCurl(dt, t, stir, standing) {
    this.blend += ((stir ? 1 : 0) - this.blend) * Math.min(1, dt * (stir ? 6 : 1.8));
    const b = this.blend, e = b * b * (3 - 2 * b), calm = 1 - e;

    const br = Math.sin(t * (1.6 + e * 1.4));
    this.body.scale.set(1 + br * 0.012, 1 + br * 0.04, 1 + br * 0.018);

    const look = Math.sin(t * 1.4) * 0.45 + Math.sin(t * 3.1) * 0.1;
    this.curlPos.set(this.headBase.x, this.headBase.y + br * 0.2 * calm + e * 1.3, this.headBase.z + e * 0.4);
    this.curlRot.set(0.04 * br * calm - 0.3 * e, e * look, 0.1 * calm);

    if (!standing) {
      this.eyeShut.visible = e < 0.45;
      const blink = (t % 2.7) < 0.12 ? 0.15 : 1;
      this.eyeOpen.visible = e > 0.05;
      this.eyeOpen.scale.set(1, Math.max(0.05, Math.min(1, e * 1.25) * blink), 1);
      this.eyeOpenL.visible = false;
      this.yawn.visible = false;
      this.tongue.visible = calm > 0.7 && ((t + 4) % 10.5) < 0.3;

      const flickL = wiggle(t + 2.1, 6.3, 0.35, 2) * calm, flickR = wiggle(t, 8.9, 0.3, 2) * calm;
      const swivel = Math.sin(t * 2.6) * 0.25 * e;
      this.earL.rotation.set(-0.3 * calm + 0.08 * e, swivel, 0.42 * calm + 0.1 * e + flickL * 0.35);
      this.earR.rotation.set(-0.3 * calm + 0.08 * e - flickR * 0.25, -swivel, -0.42 * calm - 0.1 * e - flickR * 0.2);
    } else this.tongue.visible = false;

    const last = this.tail.length - 1, twitch = wiggle(t + 0.7, 5.3, 0.7, 2) * calm;
    const f = (t * 1.7) % 1, thump = f < 0.7 ? Math.sin((f / 0.7) * Math.PI * 0.5) : Math.cos(((f - 0.7) / 0.3) * Math.PI * 0.5);
    for (let i = 0; i <= last; i++) {
      this.tail[i].rotation.y = this.tailYaw[i];
      this.tail[i].rotation.z = this.tailLift[i];
    }
    this.tail[1].rotation.z += e * thump * 0.3;
    this.tail[2].rotation.z += e * thump * 0.12;
    this.tail[last].rotation.z += twitch * 0.5 + e * 0.15;
    this.tail[last].rotation.y += twitch * 0.35 + Math.sin(t * 0.9) * 0.05 * calm;
    this.tail[last - 1].rotation.y += Math.sin(t * 0.9 - 0.6) * 0.03 * calm;

    const zb = this.zBase, zd = this.zd, sleepy = standing ? 0 : calm;
    let anyZ = false;
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.22 + i / 3) % 1;
      const fade = Math.min(1, p / 0.15) * Math.min(1, (1 - p) / 0.35) * sleepy;
      this.zFade.array[i] = fade > 0.01 ? fade : 0;
      anyZ = anyZ || fade > 0.01;
      zd.position.set(zb.x + p * 4.5 + Math.sin(p * 7 + i) * 0.8, zb.y + p * 9, zb.z - p * 3);
      zd.scale.setScalar(0.45 + p * 0.75);
      zd.rotation.set(0, 0.6, Math.sin(t * 2 + i * 2) * 0.25);
      zd.updateMatrix();
      this.zees.setMatrixAt(i, zd.matrix);
    }
    this.zFade.needsUpdate = true;
    this.zees.instanceMatrix.needsUpdate = true;
    this.zees.visible = anyZ;

    this.bang.visible = e > 0.03 && !standing;
    this.bang.scale.setScalar(Math.max(0.01, Math.min(1, e * 1.3)) * (1 + Math.sin(t * 9) * 0.06));
    this.bang.position.set(zb.x, zb.y + 2.2 + e * 1.3 + Math.sin(t * 6) * 0.5, zb.z + 1);
    this.bang.rotation.z = Math.sin(t * 5) * 0.12;
  }

  /**
   * @param {number} dt
   * @param {number} t
   * @param {object} a
   * @param {string} state
   * @param {number} st
   * @param {number} dur
   */
  updateStand(dt, t, a, state, st, dur) {
    const T = Object.assign(this.T, REST), k = Math.min(1, st / dur);
    let amp = 0, bob = 0, roll = 0, wiggleZ = 0, tailSw = 0.16, tailFreq = 1.5, happy = false, wide = 1;
    let raise = 0, swipe = 0, fold = 0, lungeZ = 0, lungeY = 0, rate = 8;
    if (state === "walk") {
      this.phase += dt * 13;
      amp = 0.55;
      bob = Math.abs(Math.sin(this.phase)) * 0.35;
      roll = Math.sin(this.phase) * 0.03;
      tailSw = 0.25;
      tailFreq = 4;
      T.tailUp = 0.15;
    } else if (state === "sneak") {
      this.phase += dt * 7;
      amp = 0.32;
      T.drop = -3;
      T.pitch = 0.06;
      T.headX = 0.18;
      T.tailUp = -0.6;
      T.earBack = 0.35;
      tailSw = 0.1;
      tailFreq = 2.5;
    } else if (state === "jump") {
      const p = a.move ? a.move.t : 1;
      fold = Math.sin(p * Math.PI);
      T.pitch = -0.3 * Math.cos(p * Math.PI);
      T.tailUp = 0.35;
      rate = 18;
    } else if (state === "swat") {
      T.sit = 0.5;
      T.headZ = 0.15;
      wide = 1.15;
      rate = 14;
      if (k < 0.35) raise = k / 0.35;
      else if (k < 0.6) {
        raise = 1;
        swipe = (k - 0.35) / 0.25;
      } else {
        raise = Math.max(0, 1 - (k - 0.6) / 0.3);
        swipe = 1;
      }
    } else if (state === "pounce") {
      rate = 14;
      wide = 1.2;
      if (k < 0.5) {
        T.drop = -3.4;
        T.pitch = 0.12;
        T.earBack = 0.2;
        wiggleZ = Math.sin(st * 28) * 0.1 * Math.min(1, k * 4);
        tailSw = 0.35;
        tailFreq = 10;
      } else if (k < 0.8) {
        const u = (k - 0.5) / 0.3;
        lungeZ = 9 * Math.sin((u * Math.PI) / 2);
        lungeY = Math.sin(u * Math.PI) * 6;
        fold = -1;
        T.pitch = -0.25 + 0.5 * u;
        T.tailUp = 0.4;
      } else {
        const u = (k - 0.8) / 0.2;
        lungeZ = 9 * (1 - u * u * (3 - 2 * u));
        T.drop = -1.6 * (1 - u);
      }
    } else if (state === "sit" || state === "purr") {
      T.sit = 1;
      if (state === "purr") {
        happy = true;
        roll = Math.sin(t * 2.2) * 0.035;
        T.headZ = Math.sin(t * 1.7) * 0.18;
        T.look = 0.3;
      }
    } else if (state === "stretch" || state === "wake") {
      const ks = state === "wake" ? (st - WAKE_SWAP) / Math.max(0.1, dur - WAKE_SWAP) : k;
      if (ks < 0.72) {
        T.pitch = 0.36;
        T.fore = -0.8;
        T.foreS = 1.12;
        T.tailUp = 0.7;
        T.headX = -0.3;
        T.mouth = ks > 0.15 && ks < 0.62 ? 1 : 0;
        T.look = 0;
        happy = ks > 0.12 && ks < 0.68;
      }
    } else if (state === "hiss") {
      T.puff = 1;
      T.earBack = 1;
      T.tailUp = 0.9;
      T.mouth = 0.55;
      wide = 1.25;
      rate = 12;
      bob = k < 0.6 ? Math.abs(Math.sin(st * 12)) * 0.8 : 0;
      tailSw = 0.05;
    } else if (state === "look") {
      T.look = 1.4;
      T.headZ = 0.28;
      wide = 1.15;
    } else if (state === "curl") {
      T.drop = -4.6;
      T.headX = 0.3;
      T.look = 0;
      happy = true;
      rate = 10;
    } else if (state === "idle") {
      T.sit = st > 6 ? 1 : 0;
      T.headX = Math.sin(t * 0.8) * 0.05;
    }

    const p = this.sp, mix = 1 - Math.exp(-dt * rate);
    for (const key in T) p[key] += (T[key] - p[key]) * mix;

    const breath = Math.sin(t * 2.1);
    const pitch = p.pitch - p.sit * 0.5, pf = 1 + p.puff * 0.18;
    const hipY = HIP[1] + p.drop - p.sit * 3.4 + p.puff * 1.5 + bob + lungeY;
    this.sBody.position.set(HIP[0] * S, hipY * S, (HIP[2] + lungeZ) * S);
    this.sBody.rotation.set(pitch, 0, roll + wiggleZ);
    this.sBody.scale.set(1 + p.puff * 0.12 + breath * 0.01, pf + breath * 0.025, 1 + p.puff * 0.05);

    const cosP = Math.cos(pitch), sinP = Math.sin(pitch), relY = LEG_TOP - HIP[1];
    for (let i = 0; i < 4; i++) {
      const leg = this.legs[i], front = i < 2, relZ = LEGS[i][1] - HIP[2];
      const pivotY = hipY - lungeY + (relY * cosP - relZ * sinP) * pf;
      const reach = clamp(pivotY / (LEG_LEN * pf), 0.3, 1.6);
      const ph = this.phase + (i === 0 || i === 3 ? 0 : Math.PI);
      let rx = -pitch + Math.sin(ph) * amp, rz = 0, sy = reach * (1 - 0.3 * Math.abs(fold));
      if (front) {
        rx += fold * 0.9 + p.fore;
        sy *= p.foreS;
      } else {
        rx -= fold * 0.9 + p.sit * 1.0;
        sy += (0.72 - sy) * p.sit;
      }
      if (i === 1 && raise > 0) {
        rx -= raise * 1.8;
        rz = (-0.45 + swipe * swipe * (3 - 2 * swipe) * 1.0) * raise;
      }
      leg.rotation.set(rx, 0, rz);
      leg.scale.set(1, Math.max(0.2, sy), 1);
    }

    for (let i = 0; i < this.sTail.length; i++) {
      const seg = this.sTail[i];
      const rest = i === 0 ? -1.3 + p.tailUp * 0.5 : 0.22 - p.tailUp * 0.06;
      const wrap = i === 0 ? 2.0 : 0.42;
      seg.rotation.x = rest + (wrap - rest) * p.sit;
      seg.rotation.z = Math.sin(t * tailFreq - i * 0.7) * tailSw * (0.5 + i * 0.3) * (1 - p.sit * 0.7) + p.sit * (i === 0 ? 0.2 : 0.55);
      this.tailBones[i].userData.base.set(1 + p.puff * 0.45, 1, 1 + p.puff * 0.45);
    }

    this.sBody.updateMatrix();
    this.stand.updateMatrix();
    const v = this.tmp.copy(this.neck.position).applyMatrix4(this.sBody.matrix).applyMatrix4(this.stand.matrix);
    this.standPos.set(v.x, v.y + breath * 0.05, v.z);

    let lk = Math.sin(t * 0.7) * 0.15;
    if (a.lookX != null && a.lookY != null) lk += clamp(wrapAngle(Math.atan2(a.lookX - a.x, a.lookY - a.y) - this.yaw), -0.75, 0.75);
    this.lookYaw += (lk * p.look - this.lookYaw) * Math.min(1, dt * 4);
    this.standRot.set(p.headX + pitch * 0.5, this.lookYaw, p.headZ);
    this.back = (hipY + (BACK[1] * cosP - BACK[2] * sinP) * pf) * S;

    if (!this.standing) return;
    const blink = (t % 3.3) < 0.12 && !happy ? 0.12 : 1;
    this.eyeShut.visible = happy;
    this.eyeOpen.visible = this.eyeOpenL.visible = !happy;
    this.eyeOpen.scale.set(wide, blink * wide, 1);
    this.eyeOpenL.scale.set(wide, blink * wide, 1);
    this.yawn.visible = p.mouth > 0.05;
    this.yawn.scale.set(1, Math.max(0.05, p.mouth), 1);
    const twL = wiggle(t + 1.3, 5.1, 0.3, 2) * (1 - p.earBack), twR = wiggle(t, 6.7, 0.3, 2) * (1 - p.earBack);
    this.earL.rotation.set(-0.12 - p.earBack * 0.45, twL * 0.15, 0.14 + p.earBack * 0.85 + twL * 0.3);
    this.earR.rotation.set(-0.12 - p.earBack * 0.45, -twR * 0.15, -0.14 - p.earBack * 0.85 - twR * 0.3);
  }
}
