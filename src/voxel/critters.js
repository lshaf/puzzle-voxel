import * as THREE from "three";
import { VoxelModel } from "./mesher.js";
import { glowMat } from "./world.js";

const veilMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1f6f8a, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });

/**
 * @param {number} seed
 * @returns {() => number}
 */
function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

const ease = (k) => k * k * (3 - 2 * k);
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const span = (c, a, b) => clamp01((c - a) / (b - a));

/**
 * @param {number} size
 * @param {(m: VoxelModel) => void} build
 * @param {number[]} [pivot]
 * @param {THREE.Material|null} [material]
 * @param {((m: VoxelModel) => void)|null} [glow]
 * @returns {THREE.Group}
 */
function part(size, build, pivot = [0, 0, 0], material = null, glow = null) {
  const g = new THREE.Group();
  const add = (fn, mat) => {
    const m = new VoxelModel(size);
    fn(m);
    const mesh = mat ? new THREE.Mesh(m.geometry(mat === glowMat ? 0 : 0.03), mat) : m.mesh();
    mesh.castShadow = false;
    mesh.position.set(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
    g.add(mesh);
  };
  add(build, material);
  if (glow) add(glow, glowMat);
  return g;
}

/**
 * @param {THREE.Object3D} obj
 * @param {number} dx
 * @param {number} dz
 * @param {number} dt
 * @param {number} speed
 */
function turn(obj, dx, dz, dt, speed) {
  if (Math.hypot(dx, dz) < 1e-4) return;
  let d = Math.atan2(dx, dz) - obj.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  obj.rotation.y += d * Math.min(1, dt * speed);
}

const WING = [".bbbb..", "aaacbb.", "aaccaab", "aaaaab.", "aaab...", "aab....", "aacb...", ".abb...", "..b...."];

const wingCells = (pal, keep, glowColor) => (m) =>
  WING.forEach((row, j) => [...row].forEach((ch, x) => {
    if (ch !== "." && keep(ch)) m.set(x, 0, 3 - j, glowColor ?? pal[ch]);
  }));

function butterfly(spec, r) {
  const s = spec.size, pal = spec.pal;
  const g = new THREE.Group(), tilt = new THREE.Group();
  g.add(tilt);
  const body = part(s, (m) => {
    m.box(0, 0, -3, 1, 1, 6, pal.body);
    m.set(0, 0, 3, pal.head);
    m.set(-1, 1, 4, pal.body);
    m.set(1, 1, 4, pal.body);
    m.set(-1, 2, 5, pal.b);
    m.set(1, 2, 5, pal.b);
  }, [0.5, 0.5, 0]);
  tilt.add(body);
  const wings = [-1, 1].map((side) => {
    const w = spec.glow
      ? part(s, wingCells(pal, (ch) => ch !== "b"), [0, 0.5, 0], null, wingCells(pal, (ch) => ch === "b", pal.g))
      : part(s, wingCells(pal, () => true), [0, 0.5, 0]);
    w.scale.x = side;
    w.position.x = side * 0.45 * s;
    tilt.add(w);
    return { w, side };
  });
  const o = { sp: spec.sp * (0.9 + r() * 0.2), ph: spec.ph + r() * 0.6, q: 0.5 + r() * 1.5, fr: spec.fr + r() * 2 };
  const update = (dt, t) => {
    const k = t * o.sp + o.ph;
    const vx = spec.a[0] * Math.cos(k), vz = 2 * spec.a[1] * Math.cos(2 * k + o.q);
    const glide = Math.max(0, Math.sin(t * 0.55 + o.ph * 2));
    const amp = 1 - 0.75 * ease(span(glide, 0.55, 0.9));
    const f = Math.sin(t * o.fr + o.ph);
    const a = 0.2 + amp * (0.55 * f + 0.45);
    for (const { w, side } of wings) w.rotation.z = side * a;
    g.position.set(
      spec.c[0] + spec.a[0] * Math.sin(k),
      spec.y[0] + spec.y[1] * Math.sin(k * 1.3 + o.q * 2) - f * 0.45 * amp,
      spec.c[1] + spec.a[1] * Math.sin(2 * k + o.q),
    );
    turn(g, vx, vz, dt, 6);
    tilt.rotation.x = -0.25 - f * 0.08 * amp;
    tilt.rotation.z = Math.sin(t * 1.1 + o.ph) * 0.15;
  };
  return { group: g, update };
}

function dragonfly(spec) {
  const s = 0.55, pal = spec.pal, r = rng(spec.seed);
  const g = new THREE.Group(), tilt = new THREE.Group();
  g.add(tilt);
  tilt.add(part(s, (m) => {
    m.box(0, 0, -9, 1, 1, 8, (i, j, k) => (k % 2 ? pal.body : pal.ring));
    m.set(0, 1, -9, pal.ring);
    m.box(-1, 0, -1, 3, 2, 3, pal.body);
    m.box(-1, 0, 2, 3, 2, 1, pal.body);
    m.box(-1, 0, 3, 1, 2, 1, pal.eye);
    m.box(1, 0, 3, 1, 2, 1, pal.eye);
    m.set(0, 0, 3, pal.ring);
  }, [0.5, 1, 0]));
  const wings = [-1, 1].map((side) => {
    const w = part(s, (m) => {
      for (let x = 0; x < 9; x++) {
        const c = x >= 6 ? 0x9ad0ff : 0xe0f6ff;
        if (x < 8) m.set(x, 0, 0, c);
        m.set(x, 0, 1, c);
        if (x < 7) m.set(x, 0, -2, c);
        if (x < 8) m.set(x, 0, -1, c);
      }
    }, [0, 0.5, 0], veilMat);
    w.scale.x = side;
    w.position.set(side * 1.5 * s, 1.05 * s, 0);
    tilt.add(w);
    return { w, side };
  });
  const spots = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let spot = 0;
  const pick = (from) => {
    const p = spots[spot];
    spot = (spot + 1) % spots.length;
    for (let i = 0; i < 6; i++) {
      p.set(123 + r() * 14, 6 + r() * 8, spec.z[0] + r() * (spec.z[1] - spec.z[0]));
      if (!from || p.distanceTo(from) > 12) break;
    }
    return p;
  };
  const st = { mode: "hover", at: pick(null), from: new THREE.Vector3(), timer: 0.5 + r() * 1.5, dur: 1 };
  st.next = pick(st.at);
  g.position.copy(st.at);
  const ph = r() * 6;
  const update = (dt, t) => {
    st.timer -= dt;
    if (st.mode === "hover") {
      g.position.set(st.at.x + Math.sin(t * 2.1 + ph) * 0.4, st.at.y + Math.sin(t * 3.3 + ph) * 0.6, st.at.z + Math.cos(t * 1.7 + ph) * 0.4);
      turn(g, st.next.x - st.at.x, st.next.z - st.at.z, dt, 3);
      tilt.rotation.x *= Math.max(0, 1 - dt * 6);
      if (st.timer <= 0) {
        st.mode = "dash";
        st.from.copy(g.position);
        st.dur = 0.3 + st.from.distanceTo(st.next) / 110;
        st.timer = st.dur;
      }
    } else {
      const k = clamp01(1 - st.timer / st.dur), e = ease(k);
      g.position.lerpVectors(st.from, st.next, e);
      g.position.y += Math.sin(k * Math.PI) * 1.5;
      turn(g, st.next.x - st.from.x, st.next.z - st.from.z, dt, 18);
      tilt.rotation.x = 0.3 * Math.sin(k * Math.PI);
      if (st.timer <= 0) {
        st.mode = "hover";
        st.at = st.next;
        st.next = pick(st.at);
        st.timer = 0.8 + r() * 2;
      }
    }
    for (const { w, side } of wings) w.rotation.z = side * (0.12 + 0.3 * Math.sin(t * 72 + side + ph));
  };
  return { group: g, update };
}

function frog() {
  const C = { green: 0x6ac46a, lit: 0x9be86a, dark: 0x3f8a4a, belly: 0xf4f0a8, eye: 0x2b1d3a, white: 0xffffff, blush: 0xff9aa8, mouth: 0x2f6a3a };
  const g = new THREE.Group(), tilt = new THREE.Group();
  g.add(tilt);
  const body = part(1, (m) => {
    m.box(-3, 1, -3, 7, 3, 8, C.green);
    m.box(-2, 1, -2, 5, 1, 7, C.belly);
    m.box(-1, 4, -2, 3, 1, 5, C.lit);
    m.set(0, 4, 0, C.dark);
    m.set(-2, 3, -2, C.dark);
    m.set(2, 3, 1, C.dark);
    m.box(-2, 2, 4, 5, 1, 1, C.mouth);
    m.set(-3, 3, 4, C.blush);
    m.set(3, 3, 4, C.blush);
    m.box(-3, 0, 3, 2, 1, 2, C.dark);
    m.box(2, 0, 3, 2, 1, 2, C.dark);
  }, [0.5, 0, 0]);
  const eyes = part(1, (m) => {
    for (const x of [-3, 2]) {
      m.box(x, 4, 1, 2, 2, 1, C.green);
      m.box(x, 4, 2, 2, 2, 1, C.eye);
      m.set(x, 5, 2, C.white);
    }
  }, [0.5, 4, 0]);
  eyes.position.y = 4;
  const throat = part(1, (m) => m.box(-1, 1, 5, 3, 1, 1, C.belly), [0.5, 1.5, 5]);
  throat.position.set(0, 1.5, 5);
  const legs = part(1, (m) => {
    for (const x of [-4, 4]) {
      m.box(x, 0, -3, 1, 3, 3, C.green);
      m.box(x + (x < 0 ? -1 : 1), 0, -2, 1, 1, 3, C.dark);
    }
  }, [0.5, 1.5, -2]);
  legs.position.set(0, 1.5, -2);
  tilt.add(body, eyes, throat, legs);
  const X = 114, Z = 40, HOP = 8, FACE = Math.PI / 2, L = 16;
  g.position.set(X, 0, Z);
  g.rotation.y = FACE;
  const update = (dt, t) => {
    const c = (t + 3) % L;
    let yaw = FACE, z = Z, hop = 0, p = 0;
    if (c < 7) yaw = FACE;
    else if (c < 7.4) yaw = FACE - FACE * ease(span(c, 7, 7.4));
    else if (c < 8) { yaw = 0; p = span(c, 7.4, 8); z = Z + p * HOP; hop = Math.sin(p * Math.PI); }
    else if (c < 8.4) { yaw = FACE * ease(span(c, 8, 8.4)); z = Z + HOP; }
    else if (c < 12) z = Z + HOP;
    else if (c < 12.4) { yaw = FACE + FACE * ease(span(c, 12, 12.4)); z = Z + HOP; }
    else if (c < 13) { yaw = Math.PI; p = span(c, 12.4, 13); z = Z + HOP - p * HOP; hop = Math.sin(p * Math.PI); }
    else if (c < 13.4) yaw = Math.PI - FACE * ease(span(c, 13, 13.4));
    g.position.set(X, hop * 4.5, z);
    g.rotation.y = yaw;
    tilt.rotation.x = hop > 0 ? -0.35 * Math.sin(p * Math.PI * 2) : 0;
    legs.rotation.x = 0.8 * hop;
    tilt.scale.set(1, 1 + hop * 0.08, 1);
    const b = (t * 0.31 + 0.2) % 1, cyc = Math.floor(t * 0.31 + 0.2);
    const blink = b < 0.04 || (cyc % 3 === 0 && b > 0.07 && b < 0.1);
    eyes.scale.y = blink ? 0.2 : 1;
    const tp = (t * 0.23) % 1;
    const puff = hop === 0 && tp < 0.2 ? Math.abs(Math.sin((tp / 0.2) * Math.PI * 2)) : 0;
    throat.scale.set(1 + puff * 0.6, 1 + puff * 1.1, 1 + puff * 1.3);
  };
  return { group: g, update };
}

function snail() {
  const s = 0.6, C = { skin: 0xf0d0a8, skinDark: 0xd8b088, eye: 0x2b1d3a, shell: 0xe0a060, shellDark: 0x9a5a3a, shellLit: 0xfff0c8, blush: 0xff9aa8 };
  const g = new THREE.Group();
  const body = part(s, (m) => {
    m.box(-1, 0, -5, 3, 1, 10, C.skinDark);
    m.box(-1, 1, 3, 3, 2, 2, C.skin);
    for (const x of [-1, 1]) {
      m.set(x, 3, 4, C.skin);
      m.set(x, 4, 4, C.skin);
      m.set(x, 5, 4, C.eye);
    }
    m.set(-1, 1, 5, C.blush);
    m.set(1, 1, 5, C.blush);
  }, [0.5, 0, 0]);
  const shell = part(s, (m) => {
    for (let x = -2; x <= 2; x++) {
      const R = Math.abs(x) === 2 ? 2.6 : 3.7;
      for (let y = 1; y <= 8; y++)
        for (let z = -5; z <= 3; z++) {
          const dy = y + 0.5 - 4.6, dz = z + 0.5 + 0.8, rr = Math.hypot(dy, dz);
          if (rr > R) continue;
          const a = Math.atan2(dy, dz), band = (((rr + (a / (Math.PI * 2)) * 1.5) % 1.5) + 1.5) % 1.5;
          m.set(x, y, z, rr < 0.8 ? C.shellLit : band < 0.6 ? C.shellDark : C.shell);
        }
    }
  }, [0.5, 1, -1]);
  shell.position.set(0, s, -s);
  g.add(body, shell);
  const cell = new VoxelModel(1);
  cell.set(0, 0, 0, 0xa8fff0);
  const geo = cell.geometry(0);
  geo.translate(-0.5, 0, -0.5);
  const N = 20, LIFE = 24;
  const trail = new THREE.InstancedMesh(geo, glowMat, N);
  trail.frustumCulled = false;
  trail.castShadow = false;
  const slots = Array.from({ length: N }, () => ({ x: 0, z: 0, age: LIFE }));
  const dummy = new THREE.Object3D(), col = new THREE.Color();
  const W = 0.07, CX = 7, CZ = 90, AX = 2.5, AZ = 9;
  let next = 0, dist = 0, started = false;
  const last = { x: 0, z: 0 };
  const place = (t) => {
    const k = t * W;
    g.position.set(CX + AX * Math.cos(k), 0, CZ + AZ * Math.sin(k));
    g.rotation.y = Math.atan2(-AX * Math.sin(k), AZ * Math.cos(k));
  };
  const write = (t) => {
    for (let i = 0; i < N; i++) {
      const sl = slots[i], f = 1 - clamp01(sl.age / LIFE);
      dummy.position.set(sl.x, 0.05, sl.z);
      dummy.scale.set(1.4 * f, f > 0 ? 0.18 : 0, 1.4 * f);
      dummy.updateMatrix();
      trail.setMatrixAt(i, dummy.matrix);
      trail.setColorAt(i, col.setScalar(f * (0.55 + 0.45 * Math.sin(t * 3 + i * 1.7))));
    }
    trail.instanceMatrix.needsUpdate = true;
    if (trail.instanceColor) trail.instanceColor.needsUpdate = true;
  };
  place(0);
  write(0);
  const update = (dt, t) => {
    place(t);
    const wave = Math.sin(t * 2.4);
    body.scale.z = 1 + 0.06 * wave;
    shell.position.z = -s + 0.15 * Math.sin(t * 2.4 - 0.6);
    shell.rotation.z = Math.sin(t * 1.3) * 0.05;
    for (let i = 0; i < N; i++) slots[i].age += dt;
    const tx = g.position.x - Math.sin(g.rotation.y) * 3 * s, tz = g.position.z - Math.cos(g.rotation.y) * 3 * s;
    if (started) dist += Math.hypot(tx - last.x, tz - last.z);
    started = true;
    last.x = tx;
    last.z = tz;
    if (dist >= 1) {
      dist = 0;
      const sl = slots[next];
      sl.x = tx;
      sl.z = tz;
      sl.age = 0;
      next = (next + 1) % N;
    }
    write(t);
  };
  return { group: g, extra: trail, update };
}

function bird() {
  const s = 0.65, C = { back: 0x6a9aff, backLit: 0x8ab4ff, backDark: 0x4a6ad0, belly: 0xffb07a, beak: 0xffc04a, leg: 0xffa040, eye: 0x2b1d3a, blush: 0xff9aa8 };
  const g = new THREE.Group(), hopper = new THREE.Group();
  const rock = new VoxelModel(2);
  rock.box(-2, 0, -2, 4, 1, 4, (i, j, k) => ((i + k) % 3 ? 0x6e5e72 : 0x5e4e62));
  rock.box(-1, 1, -1, 2, 1, 2, 0x7e6e84);
  rock.set(1, 1, -2, 0x5e4e62);
  const rockMesh = rock.mesh();
  rockMesh.castShadow = false;
  g.add(rockMesh, hopper);
  hopper.position.y = 4;
  const body = part(s, (m) => {
    for (let x = -3; x <= 3; x++)
      for (let y = 1; y <= 7; y++)
        for (let z = -3; z <= 3; z++)
          if (x * x + (y - 4) * (y - 4) + z * z <= 10.2) m.set(x, y, z, z >= 1 && y <= 4 ? C.belly : y >= 6 ? C.backLit : C.back);
    m.set(-1, 0, 0, C.leg);
    m.set(1, 0, 0, C.leg);
    m.box(-1, 4, -4, 3, 1, 1, C.backDark);
    m.box(-1, 5, -5, 3, 1, 1, C.backDark);
    m.set(0, 6, -6, C.backDark);
  }, [0.5, 0, 0.5]);
  const head = part(s, (m) => {
    for (let x = -2; x <= 2; x++)
      for (let y = 0; y <= 4; y++)
        for (let z = -2; z <= 2; z++)
          if (x * x + (y - 2) * (y - 2) + z * z <= 6.2) m.set(x, y, z, z >= 1 && y <= 1 ? C.belly : y >= 3 ? C.backLit : C.back);
    m.set(-1, 3, 2, C.eye);
    m.set(1, 3, 2, C.eye);
    m.set(0, 2, 3, C.beak);
    m.set(-2, 2, 1, C.blush);
    m.set(2, 2, 1, C.blush);
  }, [0.5, 0, 0.5]);
  head.position.set(0, 7 * s, 1 * s);
  const wings = [-1, 1].map((side) => {
    const w = part(s, (m) => m.box(0, -3, -2, 1, 3, 4, C.backDark), [0, 0, 0.5]);
    w.scale.x = side;
    w.position.set(side * 3.5 * s, 6 * s, -0.3 * s);
    hopper.add(w);
    return { w, side };
  });
  hopper.add(body, head);
  g.position.set(230, 0, 14);
  const r = rng(52711);
  const st = { next: 2 + r() * 3, start: -10, from: 0, to: 0, look: 0, lookAt: 0, lookNext: 1 };
  const HOP = 0.34;
  const update = (dt, t) => {
    if (t >= st.next) {
      st.start = t;
      st.from = hopper.rotation.y;
      st.to = (r() - 0.5) * 2.2;
      st.next = t + (r() < 0.3 ? HOP + 0.12 : 2.5 + r() * 4.5);
    }
    const p = (t - st.start) / HOP;
    const hop = p >= 0 && p < 1 ? Math.sin(p * Math.PI) : 0;
    if (p >= 0 && p < 1) hopper.rotation.y = st.from + (st.to - st.from) * ease(p);
    hopper.position.y = 4 + hop * 2.4;
    const breath = Math.sin(t * 2.6) * 0.03;
    const land = p >= 1 && p < 1.4 ? Math.sin(((p - 1) / 0.4) * Math.PI) * 0.1 : 0;
    body.scale.set(1 + breath + land * 0.5, 1 - breath - land, 1 + breath + land * 0.5);
    const flutter = hop > 0 ? 0.6 + 0.6 * Math.sin(t * 45) : 0.05;
    for (const { w, side } of wings) w.rotation.z = side * flutter;
    if (t >= st.lookNext) {
      st.lookAt = (r() - 0.5) * 1.4;
      st.lookNext = t + 0.8 + r() * 1.6;
    }
    st.look += (st.lookAt - st.look) * Math.min(1, dt * 12);
    head.rotation.y = st.look;
    const pk = (t + 1.3) % 7.3;
    head.rotation.x = pk < 0.6 ? 0.7 * Math.abs(Math.sin((pk / 0.6) * Math.PI * 2)) : 0;
    head.rotation.z = Math.sin(t * 0.8) * 0.12;
  };
  return { group: g, update };
}

/**
 * @param {THREE.Scene} scene
 * @param {object} world
 * @returns {(dt: number, t: number) => void}
 */
export function addCritters(scene, world) {
  const root = new THREE.Group();
  root.name = "critters";
  scene.add(root);
  const r = rng(424242);
  const pals = {
    orange: { a: 0xffa84a, b: 0x8a3a2a, c: 0xfff0c8, body: 0x3a2a3a, head: 0x4a3a4a },
    pink: { a: 0xff9ab8, b: 0xc06aa0, c: 0xfff6e8, body: 0x55307a, head: 0x7a4aa0 },
    moth: { a: 0xd8c8ff, b: 0xb8a8e8, c: 0xfff6e8, g: 0x7fe8dc, body: 0x8a7ab0, head: 0xe8e0ff },
  };
  const critters = [
    butterfly({ c: [64, 22], a: [22, 11], y: [9, 2.5], sp: 0.33, ph: 0, fr: 9, size: 0.6, pal: pals.orange }, r),
    butterfly({ c: [160, 150], a: [16, 7], y: [8, 2], sp: 0.29, ph: 1.7, fr: 10, size: 0.6, pal: pals.pink }, r),
    butterfly({ c: [84, 142], a: [26, 11], y: [36, 5], sp: 0.24, ph: 4.4, fr: 13, size: 0.7, pal: pals.moth, glow: true }, r),
    dragonfly({ seed: 918273, z: [8, 78], pal: { body: 0x4fd6c8, ring: 0x2f8a9a, eye: 0x6a9aff } }),
    frog(),
    snail(),
    bird(),
  ];
  for (const c of critters) {
    root.add(c.group);
    if (c.extra) root.add(c.extra);
  }
  return function update(dt, t) {
    const d = Math.min(Math.max(dt, 0), 0.1);
    for (let i = 0; i < critters.length; i++) critters[i].update(d, t);
  };
}
