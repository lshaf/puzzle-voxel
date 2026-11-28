import * as THREE from "three";
import { VoxelModel, rng, solidMaterial } from "../../kit.js";
import { audio } from "../../../audio/context.js";
import { SEA } from "./terrain.js";

function part(size, build, pivot = [0, 0, 0]) {
  const m = new VoxelModel(size);
  build(m);
  const mesh = m.mesh();
  mesh.castShadow = false;
  mesh.position.set(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
  const g = new THREE.Group();
  g.add(mesh);
  return g;
}

function shape(size, build, pivot = [0, 0, 0]) {
  const m = new VoxelModel(size);
  build(m);
  return m.geometry().translate(-pivot[0] * size, -pivot[1] * size, -pivot[2] * size);
}

const GS = 0.85;

function gullShapes() {
  const s = GS;
  const body = shape(s, (m) => {
    m.box(-3, 0, -1, 7, 2, 2, 0xfffaf2);
    m.box(-2, -1, -1, 5, 1, 2, 0xf0ece6);
    m.box(3, 1, -1, 2, 2, 2, 0xfffaf2);
    m.set(5, 1, 0, 0xffa030);
    m.set(5, 1, -1, 0xffa030);
    m.set(6, 1, 0, 0xff8a20);
    m.set(4, 2, -1, 0x2b1d3a);
    m.set(4, 2, 0, 0x2b1d3a);
    m.box(-5, 1, -1, 2, 1, 2, 0xb8bccc);
    m.set(-6, 1, 0, 0x3a3a48);
    m.set(-6, 1, -1, 0x3a3a48);
    m.set(0, -2, -1, 0xffa030);
    m.set(0, -2, 0, 0xffa030);
  }, [0.5, 0.5, 0]);
  const wing = (side) => shape(s, (m) => {
    for (let z = 0; z < 7; z++) {
      const len = z < 3 ? 4 : z < 5 ? 3 : 2;
      for (let x = 0; x < len; x++) m.set(x - 1, 0, side * z, z > 4 ? 0x3a3a48 : z > 3 && x === 0 ? 0x8a8e9e : 0xc8ccda);
    }
  }, [0, 0, side > 0 ? -1 : 0]);
  return [body, wing(1), wing(-1)];
}

function gull() {
  const s = GS, root = new THREE.Group(), body = new THREE.Group(), wl = new THREE.Group(), wr = new THREE.Group();
  root.add(body);
  wl.position.set(0, 1.4 * s, 0.9 * s);
  wr.position.set(0, 1.4 * s, -0.9 * s);
  body.add(wl, wr);
  return { root, body, wl, wr, parts: [body, wl, wr] };
}

function crab() {
  const s = 0.75, root = new THREE.Group(), body = new THREE.Group();
  root.add(body);
  const O = 0xe8583a, L = 0xf47850, D = 0xb83a2a;
  body.add(part(s, (m) => {
    m.box(-3, 1, -2, 7, 2, 4, O);
    m.box(-2, 3, -1, 5, 1, 3, L);
    m.box(-3, 1, -2, 7, 1, 1, D);
    for (const x of [-1, 2]) {
      m.set(x, 3, 2, O);
      m.set(x, 4, 2, O);
      m.set(x, 5, 2, 0xffffff);
      m.set(x, 5, 3, 0x2b1d3a);
    }
    m.set(0, 2, 2, 0x2b1d3a);
    m.set(1, 2, 2, 0x2b1d3a);
    for (const x of [-4, 4]) for (const z of [-1, 1]) {
      m.set(x, 1, z, D);
      m.set(x + Math.sign(x), 0, z, D);
    }
    m.set(-4, 1, 0, D);
    m.set(4, 1, 0, D);
  }, [0.5, 0, 0]));
  const claw = (side) => part(s, (m) => {
    m.box(0, 0, 0, 1, 1, 2, O);
    m.box(-1, 0, 2, 3, 2, 2, L);
    m.set(-1, 2, 3, O);
    m.set(1, 2, 3, O);
  }, [0.5, 0, 0]);
  const cl = claw(-1), cr = claw(1);
  cl.position.set(-3.5 * s, 1.5 * s, 1.5 * s);
  cr.position.set(3.5 * s, 1.5 * s, 1.5 * s);
  body.add(cl, cr);
  return { root, body, cl, cr };
}

function fishShape() {
  const body = 0xd4d4d4, fin = 0xffffff;
  return shape(0.8, (m) => {
    m.box(-2, 0, 0, 5, 2, 1, body);
    m.box(-1, 2, 0, 3, 1, 1, fin);
    m.box(-4, -1, 0, 1, 4, 1, fin);
    m.set(-3, 0, 0, fin);
    m.set(-3, 1, 0, fin);
    m.set(2, 1, 0, 0x2b1d3a);
  }, [0, 1, 0.5]);
}

function sounds() {
  let noise = null;
  const buffer = (ctx) => {
    if (noise) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    let b = 0;
    for (let i = 0; i < d.length; i++) {
      b = b * 0.97 + (Math.random() * 2 - 1) * 0.03;
      d[i] = b * 6;
    }
    return noise;
  };
  return {
    wave() {
      const { ctx, sfxBus } = audio();
      const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buffer(ctx);
      f.type = "lowpass";
      f.frequency.setValueAtTime(300, t);
      f.frequency.linearRampToValueAtTime(1100, t + 0.9);
      f.frequency.linearRampToValueAtTime(260, t + 2.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.09, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 2.3);
      src.connect(f).connect(g).connect(sfxBus);
      src.start(t);
      src.stop(t + 2.4);
    },
    gull() {
      const { ctx, sfxBus } = audio();
      const t0 = ctx.currentTime, n = 2 + Math.floor(Math.random() * 2);
      for (let i = 0; i < n; i++) {
        const t = t0 + i * 0.26, o = ctx.createOscillator(), g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(1500, t);
        o.frequency.exponentialRampToValueAtTime(900, t + 0.18);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.03, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g).connect(sfxBus);
        o.start(t);
        o.stop(t + 0.22);
      }
    },
  };
}

export function addAmbient(scene, world) {
  const root = new THREE.Group(), r = rng(1234), s = world.state, P = world.points;
  scene.add(root);

  const MAX = 220, geo = new THREE.BoxGeometry(1, 1, 1);
  const bits = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff }), MAX);
  bits.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  bits.frustumCulled = false;
  const pool = Array.from({ length: MAX }, () => ({ life: 0, age: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, size: 1 }));
  const tmpC = new THREE.Color(), mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v3 = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < MAX; i++) bits.setColorAt(i, tmpC.set(0xffffff));
  root.add(bits);
  let cursor = 0;
  function emit(x, y, z, vx, vy, vz, color, life, size, g = 60) {
    const i = cursor, p = pool[i];
    cursor = (cursor + 1) % MAX;
    p.x = x;
    p.y = y;
    p.z = z;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.life = life;
    p.age = 0;
    p.g = g;
    p.size = size;
    bits.setColorAt(i, tmpC.set(color).multiplyScalar(color === 0xffe8a0 ? 2.2 : 1));
    bits.instanceColor.needsUpdate = true;
  }
  const splash = (x, z, n = 12) => {
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, sp = 6 + r() * 14;
      emit(x, SEA + 0.5, z, Math.cos(a) * sp, 18 + r() * 22, Math.sin(a) * sp, r() < 0.5 ? 0xffffff : 0xbff4ee, 0.7 + r() * 0.3, 0.7 + r() * 0.8);
    }
  };

  const moteMat = new THREE.MeshBasicMaterial({ color: 0xffd890, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const motes = new THREE.InstancedMesh(new THREE.BoxGeometry(0.7, 0.7, 0.7), moteMat, 40);
  motes.frustumCulled = false;
  const moteD = Array.from({ length: 40 }, () => ({ x: r() * 240, y: 10 + r() * 50, z: r() * 160, p: r() * 10, s: 0.6 + r() * 0.8 }));
  root.add(motes);

  const gulls = [0, 1, 2].map((i) => {
    const gl = gull();
    gl.root.scale.setScalar(1 + (i % 2) * 0.15);
    gl.d = { mode: "fly", th: i * 2.1, R: 70 + i * 26, cx: 120 + i * 10, cz: 70 - i * 8, h: 70 + i * 12, w: (i % 2 ? -1 : 1) * (0.22 - i * 0.03), p: i * 1.7 };
    return gl;
  });
  const nest = gull();
  nest.d = { mode: "sit", k: 0, th: 3.6, R: 84, cx: 110, cz: 60, h: 84, w: 0.2, p: 4 };
  gulls.push(nest);
  const flock = gullShapes().map((g) => {
    const im = new THREE.InstancedMesh(g, solidMaterial(), gulls.length);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.frustumCulled = false;
    im.receiveShadow = true;
    root.add(im);
    return im;
  });

  const cr = crab();
  root.add(cr.root);
  world.objects.crab = cr.root;
  const crabD = { x: 152, z: 130, tx: 160, wait: 1, step: 0 };

  const school = new THREE.InstancedMesh(fishShape(), solidMaterial(), 2);
  school.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  school.frustumCulled = false;
  school.visible = false;
  [0xff8a4a, 0x9ac8e8].forEach((c, i) => school.setColorAt(i, tmpC.set(c).multiplyScalar(1.18)));
  root.add(school);
  const fishes = [0, 1].map(() => {
    const f = new THREE.Object3D();
    f.visible = false;
    f.userData = { t: -1 - r() * 4, x: 0, z: 0, a: 0 };
    return f;
  });
  const JUMPS = [[22, 70], [228, 128], [212, 52], [140, 158], [12, 120], [238, 92], [110, 6], [30, 112]];

  const sfx = sounds();
  let waveT = 1.5, gullT = 4;

  function moveGull(gl, dt, t) {
    const d = gl.d;
    if (d.mode === "sit") {
      gl.root.position.set(P.PERCH.x, P.PERCH.y, P.PERCH.z);
      gl.root.rotation.set(0, -0.9 + Math.sin(t * 0.7) * 0.4, 0);
      gl.body.rotation.z = Math.sin(t * 3) > 0.95 ? 0.15 : 0;
      gl.wl.rotation.x = gl.wr.rotation.x = 0;
      gl.wl.rotation.y = 0.6;
      gl.wr.rotation.y = -0.6;
      if (s.gullGone) {
        d.mode = "lift";
        d.k = 0;
        if (d.awake) sfx.gull();
      }
      return;
    }
    gl.wl.rotation.y = gl.wr.rotation.y = 0;
    const tx = d.cx + Math.cos(d.th) * d.R, tz = d.cz + Math.sin(d.th) * d.R, ty = d.h + Math.sin(t * 0.6 + d.p) * 4;
    let flap;
    if (d.mode === "lift") {
      d.k = Math.min(1, d.k + dt / 2.6);
      const k = d.k * d.k * (3 - 2 * d.k);
      gl.root.position.set(P.PERCH.x + (tx - P.PERCH.x) * k, P.PERCH.y + (ty - P.PERCH.y) * k + Math.sin(k * Math.PI) * 14, P.PERCH.z + (tz - P.PERCH.z) * k);
      gl.root.rotation.set(0, -Math.atan2(tz - P.PERCH.z, tx - P.PERCH.x), 0);
      flap = Math.sin(t * 16) * 0.9;
      if (d.k >= 1) d.mode = "fly";
    } else {
      d.th += d.w * dt;
      const dir = Math.sign(d.w);
      gl.root.position.set(tx, ty, tz);
      gl.root.rotation.set(0, -Math.atan2(Math.cos(d.th) * dir, -Math.sin(d.th) * dir), 0);
      gl.body.rotation.x = 0.28 * dir;
      const c = (t + d.p * 3) % 5;
      flap = c < 1.4 ? Math.sin(c * 11) * 0.7 : 0.12 + Math.sin(t * 2 + d.p) * 0.05;
    }
    gl.wl.rotation.x = -flap;
    gl.wr.rotation.x = flap;
  }

  return function update(dt, t, lumi, awake) {
    for (let i = 0; i < gulls.length; i++) {
      const gl = gulls[i];
      gl.d.awake = awake;
      moveGull(gl, dt, t);
      gl.root.updateMatrixWorld(true);
      for (let j = 0; j < 3; j++) flock[j].setMatrixAt(i, gl.parts[j].matrixWorld);
    }
    for (let j = 0; j < 3; j++) flock[j].instanceMatrix.needsUpdate = true;

    const c = s.crab;
    if (c.tickle > 0) {
      c.tickle -= dt;
      cr.body.position.y = Math.abs(Math.sin(t * 12)) * 2;
      cr.root.rotation.y = Math.sin(t * 8) * 0.5;
      cr.cl.rotation.x = cr.cr.rotation.x = -1.2 + Math.sin(t * 16) * 0.4;
    } else {
      cr.body.position.y = 0;
      cr.root.rotation.y += (0 - cr.root.rotation.y) * Math.min(1, dt * 4);
      if (crabD.wait > 0) {
        crabD.wait -= dt;
        const snap = Math.sin(t * 7) > 0.6 ? -0.5 : 0;
        cr.cl.rotation.x = cr.cr.rotation.x = snap;
        if (crabD.wait <= 0) crabD.tx = 140 + r() * 28;
      } else {
        const d = crabD.tx - c.x;
        if (Math.abs(d) < 0.5) crabD.wait = 1.2 + r() * 2.5;
        else {
          c.x += Math.sign(d) * Math.min(Math.abs(d), 16 * dt);
          crabD.step += dt * 18;
          cr.body.rotation.z = Math.sin(crabD.step) * 0.08;
          cr.cl.rotation.x = cr.cr.rotation.x = Math.sin(crabD.step * 0.5) * 0.2;
        }
      }
    }
    cr.root.position.set(c.x, 0, c.z);

    let swim = false;
    for (let i = 0; i < fishes.length; i++) {
      const f = fishes[i], u = f.userData;
      if (u.t < 0) {
        u.t += dt;
        if (u.t >= 0) {
          const j = JUMPS[Math.floor(r() * JUMPS.length)];
          u.x = j[0];
          u.z = j[1];
          u.a = r() * Math.PI * 2;
          f.visible = true;
          splash(u.x, u.z, 8);
        }
        if (!f.visible) {
          school.setMatrixAt(i, mtx.makeScale(0, 0, 0));
          continue;
        }
      }
      u.t += dt / 1.15;
      const k = Math.min(1, u.t), dx = Math.cos(u.a), dz = Math.sin(u.a);
      f.position.set(u.x + dx * (k - 0.5) * 16, SEA + Math.sin(k * Math.PI) * 13 - 1, u.z + dz * (k - 0.5) * 16);
      f.rotation.set(0, -u.a, Math.cos(k * Math.PI) * 1.1);
      if (k >= 1) {
        splash(f.position.x, f.position.z, 10);
        f.visible = false;
        u.t = -(3 + r() * 6 + i * 2);
        school.setMatrixAt(i, mtx.makeScale(0, 0, 0));
        continue;
      }
      f.updateMatrix();
      school.setMatrixAt(i, f.matrix);
      swim = true;
    }
    school.visible = swim;
    school.instanceMatrix.needsUpdate = true;

    for (const p of s.pearls) {
      if (p.mode === "placed" || p.mode === "free" || p.mode === "carried" || (p.mode === "nest" && r() < 0.5)) {
        if (r() < dt * (p.mode === "placed" ? 3 : 5)) emit(p.pos.x + (r() - 0.5) * 5, p.pos.y + (r() - 0.5) * 4, p.pos.z + (r() - 0.5) * 5, 0, 4 + r() * 4, 0, r() < 0.5 ? 0xffe8a0 : p.tint, 0.9, 0.5 + r() * 0.5, -2);
      }
    }
    if (s.dig === 0 && r() < dt * 1.2) emit(P.MOUND.x + 1.5, 2.5, P.MOUND.y + 8.5, (r() - 0.5) * 3, 6, 2, 0xffe8a0, 0.7, 0.8, -1);
    if (s.digging) {
      for (let i = 0; i < 3; i++) {
        const a = Math.PI * (0.3 + r() * 0.5);
        emit(P.MOUND.x + 4, 2 + r() * 3, P.MOUND.y + (r() - 0.5) * 6, Math.cos(a) * (20 + r() * 20), 20 + r() * 25, (r() - 0.5) * 16, r() < 0.5 ? 0xe6c08a : 0xf2d4a2, 0.8 + r() * 0.3, 0.8 + r() * 0.8, 80);
      }
    }
    if (s.lamp > 0.5 && r() < dt * 6) {
      const a = r() * Math.PI * 2;
      emit(P.LAMP.x + Math.cos(a) * 7, P.LAMP.y + (r() - 0.5) * 6, P.LAMP.z + Math.sin(a) * 7, Math.cos(a) * 3, 3, Math.sin(a) * 3, 0xffe8a0, 1.2, 0.6, -1);
    }

    for (let i = 0; i < MAX; i++) {
      const p = pool[i];
      if (p.age >= p.life) {
        mtx.makeScale(0, 0, 0);
        bits.setMatrixAt(i, mtx);
        continue;
      }
      p.age += dt;
      p.vy -= p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const k = 1 - p.age / p.life;
      e.set(p.age * 5, p.age * 4, 0);
      q.setFromEuler(e);
      mtx.compose(v3.set(p.x, p.y, p.z), q, sc.setScalar(Math.max(0.001, p.size * Math.min(1, k * 2.5))));
      bits.setMatrixAt(i, mtx);
    }
    bits.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < moteD.length; i++) {
      const m = moteD[i], k = t * 0.25 + m.p;
      const tw = 0.5 + 0.5 * Math.sin(t * 2.3 + m.p * 5);
      e.set(t + m.p, t * 0.7, 0);
      q.setFromEuler(e);
      mtx.compose(v3.set(m.x + Math.sin(k * 1.3) * 18, m.y + Math.sin(k * 2.1) * 6, m.z + Math.cos(k) * 14), q, sc.setScalar(m.s * tw));
      motes.setMatrixAt(i, mtx);
    }
    motes.instanceMatrix.needsUpdate = true;

    if (awake) {
      waveT -= dt;
      if (waveT < 0) {
        waveT = 3.5 + Math.random() * 3.5;
        sfx.wave();
      }
      gullT -= dt;
      if (gullT < 0) {
        gullT = 7 + Math.random() * 9;
        sfx.gull();
      }
    }
  };
}
