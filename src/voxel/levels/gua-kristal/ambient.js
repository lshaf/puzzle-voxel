import * as THREE from "three";
import { rng, wind } from "../../kit.js";
import * as L from "./layout.js";
import { underside, inPool } from "./terrain.js";
import { plink, shimmer } from "./sound.js";

const additive = (opts = {}) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...opts });

function threads(r) {
  const list = [];
  for (let i = 0; i < 24; i++) {
    const x = 8 + r() * 226, z = 13 + r() * 8;
    list.push({ x, z, top: underside(z) + 1, len: 8 + r() * 26, p: r() * 10 });
  }
  for (let i = 0; i < 6; i++) list.push({ x: 214 + r() * 16, z: 96 + r() * 30, top: 45, len: 5 + r() * 14, p: r() * 10 });
  return list;
}

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);

function put(mesh, i, x, y, z, s) {
  const a = mesh.instanceMatrix.array, k = i * 16;
  a[k] = a[k + 5] = a[k + 10] = s;
  a[k + 12] = x;
  a[k + 13] = y;
  a[k + 14] = z;
  a[k + 15] = 1;
}

function instanced(geo, mat, n, parent) {
  const m = new THREE.InstancedMesh(geo, mat, n);
  for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO);
  m.frustumCulled = false;
  m.castShadow = false;
  parent.add(m);
  return m;
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(4242), o = new THREE.Object3D(), ow = new THREE.Object3D(), mb = new THREE.Matrix4(), m4 = new THREE.Matrix4(), col = new THREE.Color(), state = world.state;
  ow.rotation.order = "ZYX";
  const box = new THREE.BoxGeometry(1, 1, 1);

  const strands = threads(r), beads = [];
  for (const s of strands) {
    const n = Math.max(3, Math.round(s.len / 2));
    for (let i = 0; i < n; i++) {
      const k = i / (n - 1), last = i === n - 1, glint = i % 4 === 2;
      beads.push({ s, k, w: Math.pow(k, 1.6), last, size: last ? 1.25 : glint ? 0.55 : 0.32 });
    }
  }
  const worms = instanced(box, new THREE.MeshBasicMaterial({ color: 0xffffff }), beads.length, root);
  for (let i = 0; i < beads.length; i++) {
    const b = beads[i];
    worms.setColorAt(i, b.last ? col.setRGB(0.5, 1.7, 2.1) : b.size > 0.5 ? col.setRGB(0.25, 0.75, 0.95) : col.setRGB(0.07, 0.2, 0.26));
  }

  const DUST = 100, FOAM = 40, MIST = 10, SPORE = 40, TRAIL = 40;
  const F0 = DUST, M0 = F0 + FOAM, S0 = M0 + MIST, T0 = S0 + SPORE, SPARKS = T0 + TRAIL;
  const sparks = instanced(box, additive(), SPARKS, root);
  sparks.setColorAt(0, col.setRGB(0, 0, 0));

  const motes = [];
  for (let i = 0; i < DUST; i++) motes.push({ x: r() * 240, y: 3 + r() * 70, z: 10 + r() * 150, p: r() * 20, s: 0.35 + r() * 0.5 });
  const foamU = [];
  for (let i = 0; i < FOAM; i++) foamU.push({ p: r(), z: L.FALL.z0 + 0.5 + r() * (L.FALL.z1 - L.FALL.z0 - 1), sp: 0.35 + r() * 0.2, s: 0.8 + r() * 0.9, dx: r() * 2 });
  const sporeU = [], spots = world.terrain.spores;
  for (let i = 0; i < SPORE; i++) {
    const s = spots[i % spots.length];
    sporeU.push({ s, p: r(), sp: 0.05 + r() * 0.06, dx: (r() - 0.5) * 8, dz: (r() - 0.5) * 8, c: new THREE.Color(s.color) });
  }
  const trailU = [];
  const TRAIL_C = [new THREE.Color(0.6, 1.6, 1.5), new THREE.Color(1.6, 1.3, 0.6), new THREE.Color(1.4, 1.4, 1.6)];
  for (let i = 0; i < TRAIL; i++) trailU.push({ age: 9, x: 0, y: 0, z: 0, c: 0 });
  let trailI = 0, trailCd = 0;

  const tips = world.terrain.tips, DRIPS = tips.length;
  const dripMesh = instanced(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.1, 1.4) }), DRIPS, root);
  const splashMesh = instanced(new THREE.RingGeometry(0.7, 1, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), additive({ side: THREE.DoubleSide }), DRIPS, root);
  splashMesh.setColorAt(0, col.setRGB(0, 0, 0));
  const drips = tips.map(([x, y, z]) => {
    const pool = inPool(x, z);
    return { x, y, z, pool, floor: pool ? -1 : 0, wait: 1 + r() * 5, fall: -1, vy: 0, splash: 9 };
  });

  const homes = [[...L.SINGERS.red, 26], [...L.SINGERS.green, 26], [164, 93, 12], [72, 150, 10], [204, 91, 12]];
  const mothBodies = instanced(new THREE.BoxGeometry(0.9, 0.9, 2.4), new THREE.MeshLambertMaterial({ color: 0xd8cbb4 }), homes.length, root);
  const mothWings = instanced(new THREE.BoxGeometry(2.6, 0.2, 2.2).translate(1.3, 0, 0), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.7, 0.62, 0.95) }), homes.length * 2, root);
  const moths = homes.map(([hx, hz, hy], i) => ({ pos: new THREE.Vector3(hx, hy, hz), ry: 0, home: new THREE.Vector3(hx, hy, hz), p: i * 1.9, v: new THREE.Vector3(), target: new THREE.Vector3() }));

  const fishMesh = instanced(box, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.3, 1.25) }), 2, root);
  const fish = [0, 1].map((i) => ({ p: i * Math.PI, rx: 18 - i * 6, rz: 9 - i * 3, sp: 0.35 + i * 0.12 }));

  const poolLight = new THREE.PointLight(0x58d8e8, 420, 110, 1.4);
  poolLight.position.set(196, 22, 112);
  root.add(poolLight);

  const mats = world.terrain.mats;
  let shimmerT = 6, fallT = 0;

  return function tick(dt, t, lumi, awake) {
    wind.value = t;
    mats.teal.color.setScalar(0.62 + 0.12 * Math.sin(t * 1.1));
    mats.pink.color.setScalar(0.6 + 0.12 * Math.sin(t * 0.9 + 2));
    mats.gold.color.setScalar(0.6 + 0.1 * Math.sin(t * 1.3 + 4));
    mats.soft.color.setScalar(0.55 + 0.15 * Math.sin(t * 0.7));
    poolLight.intensity = 380 + 60 * Math.sin(t * 2.3) + 30 * Math.sin(t * 7.1);

    for (let i = 0; i < beads.length; i++) {
      const b = beads[i], s = b.s;
      put(worms, i, s.x + Math.sin(t * 0.8 + s.p) * b.w * 1.6, s.top - b.k * s.len, s.z + Math.cos(t * 0.6 + s.p * 1.3) * b.w * 0.9, b.last ? b.size + 0.15 * Math.sin(t * 3 + s.p) : b.size);
    }
    worms.instanceMatrix.needsUpdate = true;

    const sun = state.sun;
    for (let i = 0; i < DUST; i++) {
      const m = motes[i], k = t * 0.12 + m.p, x = m.x + Math.sin(k * 1.3) * 10, y = m.y + Math.sin(k * 0.9 + m.p) * 6 + Math.sin(t * 0.05 + m.p) * 4, z = m.z + Math.cos(k) * 8;
      put(sparks, i, x, y, z, m.s);
      const tw = 0.5 + 0.5 * Math.sin(t * 1.7 + m.p * 3);
      const beam = z < 100 && Math.abs(x - L.GATE[0]) < 18 + z * 0.25 && y < 46 * (1 - z / 110) + 4 ? sun : 0;
      col.setRGB(0.08 + beam * 1.2, 0.22 + beam * 0.95, 0.26 + beam * 0.55).multiplyScalar(0.4 + tw * 0.8);
      sparks.setColorAt(i, col);
    }

    for (let i = 0; i < FOAM; i++) {
      const f = foamU[i], p = (t * f.sp + f.p) % 1;
      let x, y;
      if (p < 0.3) {
        x = 236 - (p / 0.3) * 24;
        y = L.FALL.top + 0.8;
      } else {
        const k = (p - 0.3) / 0.7;
        x = L.FALL.x - 0.5 - f.dx - k * 1.5;
        y = L.FALL.top - k * k * (L.FALL.top + 1);
      }
      put(sparks, F0 + i, x, y, f.z, f.s);
      sparks.setColorAt(F0 + i, col.setRGB(0.35, 0.62, 0.7).multiplyScalar(0.7 + 0.3 * Math.sin(p * 40)));
    }
    for (let i = 0; i < MIST; i++) {
      const p = (t * 0.28 + i / MIST) % 1;
      put(sparks, M0 + i, L.FALL.x - 2 - p * 6 + Math.sin(i * 2.3) * 2, p * 9, L.FALL.z0 + ((i * 3.7) % 8) + Math.sin(t + i) * 1.5, 2 + p * 5);
      sparks.setColorAt(M0 + i, col.setRGB(0.1, 0.2, 0.24).multiplyScalar(1 - p));
    }
    fallT -= dt;
    if (fallT < 0) {
      fallT = 0.4;
      world.splash(L.FALL.x - 1 - Math.random() * 2, L.FALL.z0 + Math.random() * (L.FALL.z1 - L.FALL.z0), 0.45);
    }

    for (let i = 0; i < SPORE; i++) {
      const s = sporeU[i], p = (t * s.sp + s.p) % 1;
      put(sparks, S0 + i, s.s.x + s.dx * p + Math.sin(t + i) * 1.2, 7 + p * 34, s.s.z + s.dz * p, 0.45);
      sparks.setColorAt(S0 + i, col.copy(s.c).multiplyScalar(Math.sin(Math.PI * p) * 1.3));
    }

    trailCd -= dt;
    if (lumi && Math.hypot(lumi.vx, lumi.vy) + (lumi.auto ? 50 : 0) > 30 && trailCd <= 0) {
      trailCd = 0.035;
      const u = trailU[trailI];
      u.age = 0;
      u.x = lumi.x + (Math.random() - 0.5) * 4;
      u.y = 23 + (Math.random() - 0.5) * 4;
      u.z = lumi.y + (Math.random() - 0.5) * 3;
      u.c = trailI % 3;
      trailI = (trailI + 1) % TRAIL;
    }
    for (let i = 0; i < TRAIL; i++) {
      const u = trailU[i];
      u.age += dt;
      const k = Math.max(0, 1 - u.age / 0.8);
      o.position.set(u.x, u.y - u.age * 6, u.z);
      o.scale.setScalar(k > 0 ? 0.6 + k * 0.6 : 0);
      o.rotation.set(0, u.age * 4, 0);
      o.updateMatrix();
      sparks.setMatrixAt(T0 + i, o.matrix);
      sparks.setColorAt(T0 + i, col.copy(TRAIL_C[u.c]).multiplyScalar(k));
    }
    o.rotation.set(0, 0, 0);
    sparks.instanceMatrix.needsUpdate = true;
    sparks.instanceColor.needsUpdate = true;

    for (let i = 0; i < DRIPS; i++) {
      const d = drips[i];
      if (d.fall < 0) {
        d.wait -= dt;
        const grow = Math.max(0, 1 - d.wait / 1.2);
        o.position.set(d.x, d.y - grow * 0.6, d.z);
        if (grow > 0) o.scale.set(0.5 + grow * 0.3, 0.5 + grow * 0.7, 0.5 + grow * 0.3);
        else o.scale.setScalar(0);
        if (d.wait <= 0) {
          d.fall = 0;
          d.vy = 0;
        }
      } else {
        d.vy += 160 * dt;
        d.fall += d.vy * dt;
        const y = d.y - 0.6 - d.fall;
        o.position.set(d.x, y, d.z);
        o.scale.set(0.6, 1.6, 0.6);
        if (y <= d.floor) {
          o.scale.setScalar(0);
          d.fall = -1;
          d.wait = 2.5 + Math.random() * 5;
          if (d.pool) world.splash(d.x, d.z, 0.9);
          else d.splash = 0;
          if (awake && Math.random() < 0.7) plink(d.pool ? 0.05 : 0.03);
        }
      }
      o.updateMatrix();
      dripMesh.setMatrixAt(i, o.matrix);
      if (d.splash < 0.6) {
        d.splash += dt;
        const k = Math.min(1, d.splash / 0.6);
        o.position.set(d.x, 0.3, d.z);
        o.scale.setScalar(0.8 + k * 3.5);
        splashMesh.setColorAt(i, col.setRGB(0.3, 0.8, 0.9).multiplyScalar(1 - k));
      } else {
        o.scale.setScalar(0);
        splashMesh.setColorAt(i, col.setRGB(0, 0, 0));
      }
      o.updateMatrix();
      splashMesh.setMatrixAt(i, o.matrix);
    }
    dripMesh.instanceMatrix.needsUpdate = true;
    splashMesh.instanceMatrix.needsUpdate = true;
    splashMesh.instanceColor.needsUpdate = true;

    const glow = lumi && lumi.glowing;
    for (let i = 0; i < moths.length; i++) {
      const m = moths[i], k = t * 1.1 + m.p;
      if (glow && Math.hypot(lumi.x - m.home.x, lumi.y - m.home.z) < 90) m.target.set(lumi.x + Math.cos(k * 1.7) * 8, 26 + Math.sin(k * 2.3) * 4, lumi.y + Math.sin(k * 1.3) * 6);
      else m.target.set(m.home.x + Math.cos(k) * 9, m.home.y + Math.sin(k * 1.9) * 4, m.home.z + Math.sin(k * 1.4) * 7);
      m.v.lerp(m.target.sub(m.pos).multiplyScalar(2.2), Math.min(1, dt * 3));
      m.pos.addScaledVector(m.v, dt);
      if (m.v.lengthSq() > 0.5) m.ry = Math.atan2(m.v.x, m.v.z);
      o.position.copy(m.pos);
      o.rotation.set(0, m.ry, 0);
      o.scale.setScalar(0.9);
      o.updateMatrix();
      mothBodies.setMatrixAt(i, o.matrix);
      mb.copy(o.matrix);
      const flap = Math.sin(t * 26 + i * 3) * 0.9;
      ow.rotation.set(0, 0, flap);
      ow.updateMatrix();
      mothWings.setMatrixAt(i * 2, m4.multiplyMatrices(mb, ow.matrix));
      ow.rotation.set(0, Math.PI, -flap);
      ow.updateMatrix();
      mothWings.setMatrixAt(i * 2 + 1, m4.multiplyMatrices(mb, ow.matrix));
    }
    mothBodies.instanceMatrix.needsUpdate = true;
    mothWings.instanceMatrix.needsUpdate = true;

    for (let i = 0; i < fish.length; i++) {
      const f = fish[i], k = t * f.sp + f.p;
      o.position.set(L.POOL.x - 4 + Math.cos(k) * f.rx, -2.4, L.POOL.z + 2 + Math.sin(k) * f.rz);
      o.rotation.set(0, -k - Math.PI / 2 + Math.sin(t * 8) * 0.2, 0);
      o.scale.set(3.2, 0.8, 1.2);
      o.updateMatrix();
      fishMesh.setMatrixAt(i, o.matrix);
    }
    o.rotation.set(0, 0, 0);
    fishMesh.instanceMatrix.needsUpdate = true;

    shimmerT -= dt;
    if (shimmerT < 0) {
      shimmerT = 7 + Math.random() * 8;
      if (awake) shimmer();
    }
  };
}
