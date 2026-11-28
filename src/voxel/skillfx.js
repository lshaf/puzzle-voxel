import * as THREE from "three";
import { audio } from "../audio/context.js";
import { tine } from "../audio/sfx.js";

const TAU = Math.PI * 2, rnd = Math.random;
const BOX = new THREE.BoxGeometry(1, 1, 1), RING = new THREE.RingGeometry(0.86, 1, 40), BALL = new THREE.SphereGeometry(1, 20, 12), QUAD = new THREE.PlaneGeometry(1, 1);
const CAP = { cubes: 170, glints: 90, bubbles: 16, rings: 10, flashes: 8 };
const WIND = [0xffffff, 0xa8fff0, 0xe8fff8, 0x7fe8dc];
const LEAF = [0x9be86a, 0x4fb04a, 0xffd27a, 0xf2e05a];
const GROW = [0x9be86a, 0xffd27a, 0xe8ff9a];
const SPARK = [0xffe08a, 0xd8ff8a, 0xffffff];
const GOLD = [0xffd27a, 0xffe08a, 0xfff3a0, 0xffffff];
const DROP = [0xbff4ff, 0xffffff, 0xa8e8ff, 0xffc8f0];
const DIM = [0xfff3a0, 0xd8c8ff, 0xffffff];
const NOTE = [0xff9ab8, 0xffd27a, 0x7fe8dc, 0xd8a8ff];
const NOTE_PARTS = [[0, 0, 3.8, 3.2, 0], [1.75, 3.6, 1.2, 6.6, 0], [3, 6.4, 2.9, 1.3, -0.55]];
const MELODY = [
  [659.25, 783.99, 880, 783.99, 1046.5],
  [783.99, 659.25, 783.99, 987.77, 1174.66, 1046.5],
  [523.25, 659.25, 783.99, 659.25, 880, 783.99],
  [880, 1046.5, 987.77, 783.99, 880],
];
const FIELDS = ["px", "py", "pz", "vx", "vy", "vz", "rx", "ry", "rz", "sx", "sy", "sz", "wx", "wy", "wz", "age", "life", "pop", "tail", "r", "g", "b", "grav", "drag", "mode", "aim", "ox", "oy", "oz", "dx", "dz", "ang", "av", "rad", "reach"];
const D = Object.fromEntries(FIELDS.map((k) => [k, 0]));
Object.assign(D, { life: 1, pop: 0.08, tail: 0.35, drag: 1, dx: 1, r: 1, g: 1, b: 1 });
const S = { ...D }, col = new THREE.Color();
const M = new THREE.Matrix4(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), E = new THREE.Euler(), SC = new THREE.Vector3(), DV = new THREE.Vector3(), Z = new THREE.Vector3(0, 0, 1);
const back = (x) => { const u = x - 1; return 1 + 2.70158 * u * u * u + 1.70158 * u * u; };
const pick = (a, i) => a[i % a.length];

function P(x, y, z, w, life, hex, boost = 1) {
  Object.assign(S, D);
  S.px = S.ox = x;
  S.py = S.oy = y;
  S.pz = S.oz = z;
  S.wx = S.wy = S.wz = w;
  S.life = life;
  col.setHex(hex);
  S.r = col.r * boost;
  S.g = col.g * boost;
  S.b = col.b * boost;
  S.rx = rnd() * TAU;
  S.ry = rnd() * TAU;
  S.rz = rnd() * TAU;
  return S;
}
const vel = (p, x, y, z) => ((p.vx = x), (p.vy = y), (p.vz = z), p);
const spin = (p, s) => ((p.sx = (rnd() - 0.5) * s), (p.sy = (rnd() - 0.5) * s), (p.sz = (rnd() - 0.5) * s), p);
function spiral(p, fx, fz, del, ang, av, rad, reach) {
  p.mode = 1;
  p.dx = fx;
  p.dz = fz;
  p.age = -del;
  p.ang = ang;
  p.av = av;
  p.rad = rad;
  p.reach = reach;
  return p;
}

function inst(scene, geo, mat, cap, order, colors) {
  const mesh = new THREE.InstancedMesh(geo, mat, cap);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  if (colors) mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3), 3).setUsage(THREE.DynamicDrawUsage);
  Object.assign(mesh, { frustumCulled: false, count: 0, visible: false, renderOrder: order, castShadow: false, receiveShadow: false });
  scene.add(mesh);
  return mesh;
}

function flush(mesh, n) {
  mesh.count = n;
  mesh.visible = n > 0;
  if (!n) return;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

function particles(scene, cap, mat, glow) {
  const mesh = inst(scene, BOX, mat, cap, glow ? 3 : 1, true), A = FIELDS.map(() => new Float32Array(cap));
  const mA = mesh.instanceMatrix.array, cA = mesh.instanceColor.array;
  const { px, py, pz, vx, vy, vz, rx, ry, rz, sx, sy, sz, wx, wy, wz, age: AG, life: LF, pop, tail, r, g, b, grav, drag, mode, aim, ox, oy, oz, dx, dz, ang, av, rad, reach } = Object.fromEntries(FIELDS.map((k, i) => [k, A[i]]));
  let n = 0;

  function add(p) {
    if (n >= cap) return;
    for (let j = 0; j < FIELDS.length; j++) A[j][n] = p[FIELDS[j]];
    n++;
  }

  function kill(i) {
    n--;
    if (i === n) return;
    for (let j = 0; j < A.length; j++) A[j][i] = A[j][n];
    mA.copyWithin(i * 16, n * 16, n * 16 + 16);
    cA.copyWithin(i * 3, n * 3, n * 3 + 3);
  }

  function update(dt, lumi) {
    if (!n) return;
    for (let i = n - 1; i >= 0; i--) {
      const age = (AG[i] += dt), life = LF[i];
      if (age >= life) {
        kill(i);
        continue;
      }
      let e = 0, x = px[i], y = py[i], z = pz[i], f = 1;
      if (age >= 0) {
        const k = age / life, m = mode[i];
        e = age < pop[i] ? back(age / pop[i]) : 1;
        if (k > 1 - tail[i]) e *= f = (1 - k) / tail[i];
        if (m === 0) {
          vy[i] -= grav[i] * dt;
          const d = drag[i] === 1 ? 1 : Math.pow(drag[i], dt * 60);
          vx[i] *= d;
          vy[i] *= d;
          vz[i] *= d;
          x += vx[i] * dt;
          y += vy[i] * dt;
          z += vz[i] * dt;
          if (y < 0.6) {
            y = 0.6;
            vy[i] = Math.abs(vy[i]) * 0.25;
            vx[i] *= 0.6;
            vz[i] *= 0.6;
          }
        } else if (m === 1) {
          const u = 1 - (1 - k) ** 3, d = reach[i] * u, R = rad[i] * (0.15 + 0.85 * u), c = Math.cos((ang[i] += av[i] * dt)) * R;
          x = ox[i] + dx[i] * d - dz[i] * c;
          y = oy[i] + Math.sin(ang[i]) * R * 0.7 - grav[i] * k * k;
          z = oz[i] + dz[i] * d + dx[i] * c;
        } else if (m === 2) {
          const R = rad[i] * (1 - (1 - k) ** 3);
          x = ox[i] + Math.cos(ang[i]) * R;
          z = oz[i] + Math.sin(ang[i]) * R;
          y = oy[i] + Math.sin(k * Math.PI) * 1.5;
        } else if (m === 3) y = oy[i] * Math.max(0, e);
        else if (m === 5) {
          const R = rad[i] * (0.25 + 0.75 * k), th = Math.sin(age * 3 + vz[i]) * 0.35, c = Math.cos(th), s = Math.sin(th), a = (ang[i] += av[i] * dt), o = Math.max(0, e);
          x = ox[i] + Math.cos(a) * R + (vx[i] * c - vy[i] * s) * o;
          y = oy[i] + reach[i] * k + (vx[i] * s + vy[i] * c) * o + Math.sin(age * 5 + vz[i]) * 0.8;
          z = oz[i] + Math.sin(a) * R;
          rz[i] = dz[i] + th;
        } else {
          const R = rad[i] * (1 - 0.5 * k);
          ang[i] += av[i] * dt;
          x = (lumi ? lumi.x : ox[i]) + Math.cos(ang[i]) * R;
          z = (lumi ? lumi.y : oz[i]) + Math.sin(ang[i]) * R;
          y = oy[i] + reach[i] * k;
        }
        rx[i] += sx[i] * dt;
        ry[i] += sy[i] * dt;
        rz[i] += sz[i] * dt;
      }
      DV.set(x - px[i], y - py[i], z - pz[i]);
      if (aim[i] && DV.lengthSq() > 1e-6) Q.setFromUnitVectors(Z, DV.normalize());
      else Q.setFromEuler(E.set(rx[i], ry[i], rz[i]));
      px[i] = x;
      py[i] = y;
      pz[i] = z;
      M.compose(V.set(x, y, z), Q, SC.set(wx[i] * e, wy[i] * e, wz[i] * e)).toArray(mA, i * 16);
      const c = glow ? Math.max(0, f) : 1;
      cA[i * 3] = r[i] * c;
      cA[i * 3 + 1] = g[i] * c;
      cA[i * 3 + 2] = b[i] * c;
    }
    flush(mesh, n);
  }

  return { mesh, add, update, live: () => n };
}

function shapes(scene, geo, mat, cap, order, billboard) {
  const mesh = inst(scene, geo, mat, cap, order, true), mA = mesh.instanceMatrix.array, cA = mesh.instanceColor.array;
  const L = Array.from({ length: cap }, () => ({ age: 0, life: 1, r0: 0, r1: 1, op: 1, x: 0, y: 0, z: 0, rx: 0, ry: 0, r: 1, g: 1, b: 1 }));
  let n = 0;

  function add(x, y, z, r0, r1, life, hex, op = 1, del = 0, yaw = null, boost = 1.3) {
    if (n >= cap) return;
    const s = L[n++];
    col.setHex(hex).multiplyScalar(boost * op);
    Object.assign(s, { age: -del, life, r0, r1, x, y, z, rx: billboard || yaw !== null ? 0 : -Math.PI / 2, ry: yaw ?? 0, r: col.r, g: col.g, b: col.b });
  }

  function update(dt) {
    if (!n) return;
    for (let i = n - 1; i >= 0; i--) {
      const s = L[i];
      s.age += dt;
      if (s.age < s.life) continue;
      L[i] = L[--n];
      L[n] = s;
    }
    for (let i = 0; i < n; i++) {
      const s = L[i], k = Math.max(0, s.age / s.life), on = s.age >= 0 ? 1 : 0, f = on * (1 - k) ** 1.5;
      M.compose(V.set(s.x, s.y, s.z), Q.setFromEuler(E.set(s.rx, s.ry, 0)), SC.setScalar(on * (s.r0 + (s.r1 - s.r0) * (1 - (1 - k) ** 3)))).toArray(mA, i * 16);
      cA[i * 3] = s.r * f;
      cA[i * 3 + 1] = s.g * f;
      cA[i * 3 + 2] = s.b * f;
    }
    flush(mesh, n);
  }

  return { mesh, add, update, live: () => n };
}

const ADD = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false };
const FLASH_VS = `
varying vec2 vUv;
varying vec3 vC;
void main() {
  vUv = uv;
  vC = instanceColor;
  vec4 mv = modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0);
  mv.xy += position.xy * length(instanceMatrix[0].xyz);
  gl_Position = projectionMatrix * mv;
}`;
const FLASH_FS = `
varying vec2 vUv;
varying vec3 vC;
void main() {
  float a = pow(max(0.0, 1.0 - length(vUv - 0.5) * 2.0), 2.2);
  gl_FragColor = vec4(vC * a, 1.0);
}`;
const BUBBLE_VS = `
varying vec3 vN;
varying vec3 vV;
varying float vH;
void main() {
  vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
  vN = normalize(normalMatrix * mat3(instanceMatrix) * normal);
  vV = normalize(-mv.xyz);
  vH = position.y * 0.45 + position.x * 0.25 + instanceMatrix[3].x * 0.03;
  gl_Position = projectionMatrix * mv;
}`;
const BUBBLE_FS = `
uniform float uTime;
varying vec3 vN;
varying vec3 vV;
varying float vH;
void main() {
  vec3 n = normalize(vN);
  float f = pow(1.0 - abs(dot(n, normalize(vV))), 1.7);
  vec3 film = 0.55 + 0.45 * cos(6.2831 * (f * 1.3 + vH + uTime * 0.35 + vec3(0.0, 0.33, 0.67)));
  float s = pow(max(dot(n, normalize(vec3(-0.45, 0.6, 0.65))), 0.0), 36.0);
  float s2 = pow(max(dot(n, normalize(vec3(0.5, -0.35, 0.8))), 0.0), 60.0);
  vec3 rgb = mix(vec3(0.75, 0.92, 1.0), film, 0.75) * (0.3 + f * 1.15) + vec3(s * 1.8 + s2 * 0.8);
  gl_FragColor = vec4(rgb, clamp(0.05 + f * 0.8 + s + s2 * 0.5, 0.0, 1.0));
}`;

const safe = (fn) => { try { fn(); } catch {} };
let noise = null;

function whoosh() {
  const { ctx, sfxBus } = audio(), t = ctx.currentTime;
  if (!noise) {
    noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.9), ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
  }
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise;
  bp.type = "bandpass";
  bp.Q.value = 1.3;
  bp.frequency.setValueAtTime(380, t);
  bp.frequency.exponentialRampToValueAtTime(2300, t + 0.22);
  bp.frequency.exponentialRampToValueAtTime(650, t + 0.78);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.55, t + 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
  src.connect(bp).connect(g).connect(sfxBus);
  src.start(t);
  src.stop(t + 0.85);
  const o = ctx.createOscillator(), og = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(190, t);
  o.frequency.exponentialRampToValueAtTime(85, t + 0.18);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(og).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.25);
}

function pluck(freq, when, gain) {
  const { ctx, sfxBus } = audio(), t = ctx.currentTime + when, out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  out.connect(sfxBus);
  for (const [type, mult, level] of [["triangle", 1, 0.8], ["sine", 4, 0.18]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq * mult;
    g.gain.value = level;
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.45);
  }
}

function sweep(type, f0, f1, dur, gain) {
  const { ctx, sfxBus } = audio(), t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.06);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.08);
}

function blub(when, f0, gain) {
  const { ctx, sfxBus } = audio(), t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(f0 * 2.6, t + 0.07);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.14);
}

const SOUND = {
  gust: () => whoosh(),
  grow() {
    [392, 523.25, 587.33, 659.25, 783.99, 1046.5].forEach((f, i) => pluck(f, i * 0.065, 0.2));
    tine(1567.98, 0.42, 0.12);
  },
  bubble() {
    blub(0, 240, 0.2);
    blub(0.1, 320, 0.16);
    blub(0.22, 280, 0.1);
  },
  pop() {
    blub(0, 560, 0.28);
    blub(0.025, 1150, 0.1);
  },
  glowOn: () => [783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => tine(f, i * 0.045, 0.22)),
  glowOff: () => [1046.5, 783.99, 587.33].forEach((f, i) => tine(f, i * 0.08, 0.13 - i * 0.02)),
  song() {
    const tune = MELODY[Math.floor(rnd() * MELODY.length)];
    tune.forEach((f, i) => {
      const w = i * 0.19 + (i === tune.length - 1 ? 0.08 : 0);
      pluck(f, w, i === tune.length - 1 ? 0.2 : 0.15);
      tine(f * 2, w, 0.05);
    });
  },
  small: () => sweep("sine", 620, 1900, 0.13, 0.22),
  big: () => sweep("triangle", 720, 210, 0.28, 0.26),
};
const play = (name) => safe(SOUND[name]);

export function createSkillFx(scene) {
  const uTime = { value: 0 };
  const cubes = particles(scene, CAP.cubes, new THREE.MeshBasicMaterial({ color: 0xffffff }), false);
  const glints = particles(scene, CAP.glints, new THREE.MeshBasicMaterial({ color: 0xffffff, ...ADD }), true);
  const rings = shapes(scene, RING, new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, ...ADD }), CAP.rings, 2, false);
  const flashes = shapes(scene, QUAD, new THREE.ShaderMaterial({ vertexShader: FLASH_VS, fragmentShader: FLASH_FS, ...ADD }), CAP.flashes, 5, true);
  const bubbleMesh = inst(scene, BALL, new THREE.ShaderMaterial({ uniforms: { uTime }, vertexShader: BUBBLE_VS, fragmentShader: BUBBLE_FS, transparent: true, depthWrite: false }), CAP.bubbles, 4, false);
  const bA = bubbleMesh.instanceMatrix.array;
  const B = Array.from({ length: CAP.bubbles }, () => ({ big: false, age: 0, life: 1, x: 0, y: 0, z: 0, ox: 0, oy: 0, oz: 0, vx: 0, vy: 0, vz: 0, fx: 1, fz: 0, size: 1, ph: 0 }));
  let nb = 0;
  const live = () => cubes.live() + glints.live() + rings.live() + flashes.live() + nb;

  function bubble(big, x, y, z, fx, fz, size, life, del, vx = 0, vy = 0, vz = 0) {
    if (nb >= CAP.bubbles) return;
    Object.assign(B[nb++], { big, age: -del, life, x, y, z, ox: x, oy: y, oz: z, fx, fz, size, ph: rnd() * TAU, vx, vy, vz });
  }

  function popBurst(x, y, z, s) {
    for (let i = 0; i < 14; i++) {
      const u = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - u * u), sp = 24 + rnd() * 24;
      const p = vel(P(x + q * Math.cos(a) * s, y + u * s, z + q * Math.sin(a) * s, 1.4 + rnd() * 0.9, 0.55 + rnd() * 0.3, pick(DROP, i)), q * Math.cos(a) * sp, u * sp + 16, q * Math.sin(a) * sp);
      p.grav = 110;
      p.drag = 0.96;
      cubes.add(spin(p, 10));
    }
    for (let i = 0; i < 6; i++) {
      const a = rnd() * TAU, sp = 30 + rnd() * 20, p = vel(P(x, y, z, 1, 0.3 + rnd() * 0.2, pick(DROP, i), 1.6), Math.cos(a) * sp, (rnd() - 0.3) * sp, Math.sin(a) * sp);
      p.drag = 0.9;
      p.aim = 1;
      p.wz = 3.5;
      glints.add(p);
    }
    flashes.add(x, y, z, s * 0.8, s * 2.6, 0.25, 0xe8f6ff, 0.8);
    play("pop");
  }

  function tickBubbles(dt) {
    if (!nb) return;
    for (let i = nb - 1; i >= 0; i--) {
      const b = B[i];
      b.age += dt;
      if (b.age < b.life) continue;
      B[i] = B[--nb];
      B[nb] = b;
      if (b.big) popBurst(b.x, b.y, b.z, b.size);
      else
        for (let j = 0; j < 2; j++) {
          const a = rnd() * TAU, p = vel(P(b.x, b.y, b.z, 0.7, 0.25, 0xe8f6ff, 1.5), Math.cos(a) * 14, (rnd() - 0.3) * 14, Math.sin(a) * 14);
          p.drag = 0.88;
          glints.add(p);
        }
    }
    for (let i = 0; i < nb; i++) {
      const b = B[i], a = Math.max(0, b.age);
      let s;
      if (b.big) {
        const t = Math.min(1, a / 0.7), d = 20 * (1 - (1 - t) ** 2), late = Math.max(0, a - 0.7), sw = Math.sin(a * 3.2 + b.ph) * 2.2 * Math.min(1, late * 2);
        b.x = b.ox + b.fx * (d + late * 3) - b.fz * sw;
        b.z = b.oz + b.fz * (d + late * 3) + b.fx * sw;
        b.y = b.oy + t * 2 + late * 9 + Math.sin(a * 2.1) * 0.6;
        s = b.size * (a < 0.4 ? back(a / 0.4) : 1);
      } else {
        const sw = Math.sin(a * 5 + b.ph) * 1.5;
        b.x = b.ox + b.vx * a - b.fz * sw;
        b.y = b.oy + b.vy * a;
        b.z = b.oz + b.vz * a + b.fx * sw;
        s = b.size * Math.min(1, a / 0.15);
      }
      if (b.age < 0) s = 0;
      else if (b.life - a < 0.07) s *= 1.15;
      const w = b.big ? 0.07 : 0.1;
      SC.set(s * (1 + w * Math.sin(a * 11 + b.ph)), s * (1 + w * Math.sin(a * 11 + b.ph + 2.1)), s * (1 + w * Math.sin(a * 9 + b.ph + 4)));
      M.compose(V.set(b.x, b.y, b.z), Q.identity(), SC).toArray(bA, i * 16);
    }
    flush(bubbleMesh, nb);
  }

  function face(lumi) {
    const f = lumi.face, l = f ? Math.hypot(f.x, f.y) : 0;
    return l > 1e-6 && Number.isFinite(l) ? [f.x / l, f.y / l] : [0, 1];
  }

  const CAST = {
    gust(L, h) {
      const [fx, fz] = face(L), mx = L.x + fx * 4, my = h + 4, mz = L.y + fz * 4;
      for (let i = 0; i < 27; i++) cubes.add(spin(spiral(P(mx, my, mz, 1.8 + rnd() * 1.4, 0.65 + rnd() * 0.25, pick(WIND, i)), fx, fz, i * 0.02, (i % 3) * TAU / 3 + rnd() * 0.5, 9 + rnd() * 3, 9 + rnd() * 6, 48 + rnd() * 16), 8));
      for (let i = 0; i < 10; i++) {
        const p = spiral(P(mx, my, mz, 0.9, 0.55 + rnd() * 0.25, pick(WIND, i), 1.6), fx, fz, i * 0.03, rnd() * TAU, 8 + rnd() * 4, 6 + rnd() * 7, 52 + rnd() * 12);
        p.aim = 1;
        p.wz = 7 + rnd() * 4;
        p.pop = 0.05;
        glints.add(p);
      }
      for (let i = 0; i < 6; i++) {
        const p = spiral(P(mx, my, mz, 1, 1 + rnd() * 0.3, pick(LEAF, i)), fx, fz, 0.05 + i * 0.04, rnd() * TAU, 4 + rnd() * 2, 12 + rnd() * 6, 58 + rnd() * 14);
        p.wx = 2.8;
        p.wy = 0.6;
        p.wz = 1.9;
        p.grav = 6;
        cubes.add(spin(p, 22));
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, c = Math.cos(a) * 28, s = Math.sin(a) * 28, p = vel(P(mx, my, mz, 1.8, 0.35, i % 2 ? 0xffffff : 0xa8fff0, 1.3), -fz * c + fx * 14, s, fx * c + fz * 14);
        p.drag = 0.86;
        glints.add(p);
      }
      rings.add(mx + fx * 2, my, mz + fz * 2, 1.5, 9, 0.35, 0xe8fff8, 0.9, 0, Math.atan2(fx, fz));
      flashes.add(mx, my, mz, 2, 12, 0.25, 0xffffff, 0.7);
      play("gust");
    },
    grow(L, h) {
      const cx = L.x, cz = L.y;
      rings.add(cx, 0.7, cz, 2, 30, 0.9, 0xc8f060, 1);
      rings.add(cx, 0.9, cz, 2, 22, 0.8, 0xffd27a, 0.9, 0.15);
      flashes.add(cx, 2, cz, 6, 36, 0.5, 0xd8ff8a, 0.45);
      for (let i = 0; i < 20; i++) {
        const p = P(cx, 1.4, cz, 2.2 + rnd() * 0.8, 0.9, pick(GROW, i), i % 2 ? 1 : 1.4);
        p.mode = 2;
        p.ang = (i / 20) * TAU + rnd() * 0.1;
        p.rad = 28 + rnd() * 3;
        cubes.add(spin(p, 6));
      }
      for (let i = 0; i < 8; i++) {
        const rr = 9 + rnd() * 19, a = (i / 8) * TAU + rnd() * 0.6, x = cx + Math.cos(a) * rr, z = cz + Math.sin(a) * rr, hgt = 4 + rnd() * 4, del = (rr / 30) * 0.45, life = 1.2 + rnd() * 0.3, th = rnd() * TAU;
        const sprout = (dx, dz, w, hex, boost, oy, wx, wy, wz, rz, lag) => {
          const p = P(x + dx, 0, z + dz, w, life, hex, boost);
          Object.assign(p, { mode: 3, wx, wy, wz, oy, rx: 0, ry: th, rz, pop: 0.22, tail: 0.3, age: -del - lag });
          cubes.add(p);
        };
        sprout(0, 0, 1, 0x4fb04a, 1, hgt / 2, 1.5, hgt, 1.5, 0, 0);
        for (const side of [1, -1]) sprout(Math.cos(th) * 1.6 * side, -Math.sin(th) * 1.6 * side, 1, 0x9be86a, 1, hgt + 0.3, 2.8, 1, 1.8, 0.4 * side, 0.06);
        if (i % 2) sprout(0, 0, 1.8, i % 4 === 1 ? 0xff9ab8 : 0xffe08a, 1.3, hgt + 1.2, 1.8, 1.8, 1.8, 0, 0.12);
      }
      for (let i = 0; i < 16; i++) {
        const p = P(cx, 2, cz, 1.3 + rnd() * 0.6, 1 + rnd() * 0.4, pick(SPARK, i), 1.7);
        Object.assign(p, { mode: 4, ang: (i * TAU) / 8, av: 6, rad: 11 + rnd() * 3, oy: 2 + rnd() * 3, reach: h + 14 + rnd() * 6, age: -(i % 8) * 0.05, pop: 0.1, tail: 0.4 });
        glints.add(spin(p, 8));
      }
      play("grow");
    },
    bubble(L, h) {
      const [fx, fz] = face(L), mx = L.x + fx * 5, my = h + 4, mz = L.y + fz * 5;
      bubble(true, mx, my, mz, fx, fz, 7.5, 1.6, 0);
      for (let i = 0; i < 5; i++) {
        const sd = (rnd() - 0.5) * 6, sp = 8 + rnd() * 8;
        bubble(false, mx, my, mz, fx, fz, 0.8 + rnd() * 0.9, 0.9 + rnd() * 0.8, 0.05 + i * 0.1, fx * sp - fz * sd, 6 + rnd() * 8, fz * sp + fx * sd);
      }
      flashes.add(mx, my, mz, 2, 8, 0.3, 0xe8f6ff, 0.5);
      play("bubble");
    },
    glow(L, h) {
      const cx = L.x, cy = h + 4, cz = L.y;
      if (L.glowing) {
        flashes.add(cx, cy, cz, 4, 46, 0.5, 0xffd27a, 1, 0, 1.5);
        flashes.add(cx, cy, cz, 2, 20, 0.3, 0xffffff, 0.8);
        rings.add(cx, 0.8, cz, 3, 24, 0.55, 0xffd27a, 0.9);
        for (let i = 0; i < 24; i++) {
          const glow = i % 3 === 0, u = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - u * u), sp = 45 + rnd() * 30;
          const p = vel(P(cx, cy, cz, glow ? 1.4 : 1.8 + rnd(), 0.5 + rnd() * 0.3, pick(GOLD, i), glow ? 1.6 : 1), q * Math.cos(a) * sp, u * sp, q * Math.sin(a) * sp);
          p.drag = 0.88;
          p.grav = -6;
          (glow ? glints : cubes).add(spin(p, 10));
        }
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * TAU + rnd() * 0.3, p = vel(P(cx, cy, cz, 0.8, 0.35, 0xfff3a0, 1.8), Math.cos(a) * 70, (rnd() - 0.4) * 30, Math.sin(a) * 70);
          Object.assign(p, { drag: 0.85, aim: 1, wz: 6, pop: 0.04 });
          glints.add(p);
        }
        play("glowOn");
      } else {
        flashes.add(cx, cy, cz, 3, 12, 0.35, 0xfff3a0, 0.4);
        for (let i = 0; i < 10; i++) {
          const a = rnd() * TAU, rr = 3 + rnd() * 5;
          const p = vel(P(cx + Math.cos(a) * rr, cy + (rnd() - 0.5) * 8, cz + Math.sin(a) * rr, 1 + rnd() * 0.5, 0.5 + rnd() * 0.4, pick(DIM, i), 1.3), Math.cos(a) * 6, 2 + rnd() * 4, Math.sin(a) * 6);
          Object.assign(p, { grav: 4, drag: 0.95, tail: 0.6 });
          glints.add(spin(p, 6));
        }
        play("glowOff");
      }
    },
    song(L, h) {
      const cx = L.x, cz = L.y;
      for (let i = 0; i < 3; i++) rings.add(cx, 0.8 + i * 0.1, cz, 4, 40, 0.9, pick(NOTE, i), 0.9, i * 0.35);
      for (let i = 0; i < 9; i++) {
        const hex = pick(NOTE, i), ang = (i / 9) * TAU + rnd() * 0.3, ph = rnd() * TAU, rad = 6 + rnd() * 3, reach = 26 + rnd() * 10, del = i * 0.09;
        for (const [lx, ly, wx, wy, rz] of NOTE_PARTS) {
          const p = P(cx, h + 6, cz, 1, 1.6, hex, 1.15);
          Object.assign(p, { mode: 5, vx: lx, vy: ly, vz: ph, wx, wy, wz: 1.8, rx: 0, ry: 0, rz, dz: rz, ang, av: 1.3, rad: rad * 3.5, reach, age: -del, pop: 0.18, tail: 0.3 });
          cubes.add(p);
        }
      }
      for (let i = 0; i < 10; i++) {
        const p = P(cx, h, cz, 0.9 + rnd() * 0.5, 1.2 + rnd() * 0.4, pick(NOTE, i), 1.7);
        Object.assign(p, { mode: 4, ang: (i / 10) * TAU, av: 3, rad: 10 + rnd() * 6, oy: h + rnd() * 4, reach: 20 + rnd() * 8, age: -i * 0.06, tail: 0.5 });
        glints.add(spin(p, 6));
      }
      play("song");
    },
    shrink(L, h) {
      const cx = L.x, cy = h + 3, cz = L.y;
      if (L.small) {
        for (let i = 0; i < 24; i++) {
          const glow = i % 2 === 0, u = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - u * u), r = 14 + rnd() * 6, life = 0.24 + rnd() * 0.08, sp = r / life;
          const p = vel(P(cx + q * Math.cos(a) * r, cy + u * r, cz + q * Math.sin(a) * r, glow ? 1.1 : 1.5, life, pick(i % 3 ? NOTE : GOLD, i), glow ? 1.7 : 1.2), -q * Math.cos(a) * sp, -u * sp, -q * Math.sin(a) * sp);
          Object.assign(p, { aim: glow ? 1 : 0, wz: glow ? 3.5 : 1.5, pop: 0.06, tail: 0.25 });
          (glow ? glints : cubes).add(glow ? p : spin(p, 12));
        }
        rings.add(cx, 0.8, cz, 20, 3, 0.3, 0xd8a8ff, 0.8);
        flashes.add(cx, cy, cz, 3, 16, 0.25, 0xffffff, 0.9, 0.22);
        play("small");
      } else {
        for (let i = 0; i < 24; i++) {
          const glow = i % 2 === 0, u = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - u * u), sp = 40 + rnd() * 30;
          const p = vel(P(cx, cy, cz, glow ? 1.1 : 1.5 + rnd() * 0.6, 0.45 + rnd() * 0.25, pick(i % 3 ? NOTE : GOLD, i), glow ? 1.7 : 1.2), q * Math.cos(a) * sp, u * sp, q * Math.sin(a) * sp);
          Object.assign(p, { drag: 0.88, aim: glow ? 1 : 0, wz: glow ? 3.5 : p.wz });
          (glow ? glints : cubes).add(glow ? p : spin(p, 12));
        }
        rings.add(cx, 0.8, cz, 3, 20, 0.45, 0xd8a8ff, 0.8);
        flashes.add(cx, cy, cz, 4, 26, 0.3, 0xffffff, 0.8);
        play("big");
      }
    },
  };

  return {
    cast(id, lumi, height = 18) {
      if (CAST[id] && lumi) CAST[id](lumi, height);
    },
    update(dt, t, lumi) {
      if (!(dt > 0) || !live()) return;
      uTime.value = t;
      tickBubbles(dt);
      rings.update(dt);
      flashes.update(dt);
      cubes.update(dt, lumi);
      glints.update(dt, lumi);
    },
    live,
    dispose() {
      for (const o of [cubes.mesh, glints.mesh, rings.mesh, flashes.mesh, bubbleMesh]) {
        scene.remove(o);
        o.material.dispose();
        o.dispose();
      }
    },
  };
}
