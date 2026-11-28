import * as THREE from "three";
import { rng, wind } from "../../kit.js";
import { groundY } from "./ground.js";
import { foxModel } from "./props.js";
import { P } from "./layout.js";
import { squeak, cricket, hoot, breeze } from "./sfx.js";

function fireflies(root, r) {
  const N = 36, mat = new THREE.MeshBasicMaterial({ color: 0xffffff }), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const c = new THREE.Color();
  const zones = [[40, 120, 30], [196, 120, 30], [120, 60, 40], [70, 70, 24], [190, 40, 26]];
  const F = [];
  for (let i = 0; i < N; i++) {
    const [zx, zz, zr] = zones[i % zones.length];
    F.push({ cx: zx + (r() - 0.5) * zr, cz: zz + (r() - 0.5) * zr, y: 4 + r() * 18, a: r() * 6.28, w: 0.3 + r() * 0.5, rad: 4 + r() * 10, ph: r() * 6.28, bl: 0.8 + r() * 1.6 });
    mesh.setColorAt(i, c.setHex(i % 4 === 0 ? 0xffe08a : 0xd8ff7a).multiplyScalar(2.6));
  }
  root.add(mesh);
  const m4 = new THREE.Matrix4();
  return (dt, t, lumi, boost) => {
    for (let i = 0; i < N; i++) {
      const f = F[i];
      f.a += f.w * dt;
      let x = f.cx + Math.cos(f.a) * f.rad, z = f.cz + Math.sin(f.a * 1.3) * f.rad * 0.6;
      const y = f.y + Math.sin(t * 0.9 + f.ph) * 3 + boost * 10;
      const dx = x - lumi.x, dz = z - lumi.y, d = Math.hypot(dx, dz);
      if (d < 16) {
        x += (dx / (d || 1)) * (16 - d) * 0.6;
        z += (dz / (d || 1)) * (16 - d) * 0.6;
      }
      const k = Math.pow(Math.max(0, Math.sin(t * f.bl + f.ph)), 3) * (0.6 + boost * 0.6);
      m4.makeScale(k, k, k).setPosition(x, y, z);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(3131), s = world.state, fx = world.fx;
  const flies = fireflies(root, r);

  const fm = foxModel(r), fox = new THREE.Group(), body = fm.body.mesh(), tail = new THREE.Group(), tm = fm.tail.mesh();
  body.castShadow = tm.castShadow = false;
  tail.add(tm);
  tail.position.set(-4.4, 5.6, 0);
  fox.add(body, tail);
  fox.scale.setScalar(0.95);
  root.add(fox);
  const F = { spot: 0, x: P.FOX[0][0], z: P.FOX[0][1], phase: "peek", t: 3, run: null };
  const home = (i) => ({ x: P.FOX[i][0], z: P.FOX[i][1] });

  function foxTick(dt, t, lumi) {
    const h = home(F.spot), near = Math.hypot(lumi.x - F.x, lumi.y - F.z) < 46;
    F.t -= dt;
    let fy = groundY(F.x, F.z), bob = 0;
    if (F.phase === "run") {
      const to = F.run, dx = to.x - F.x, dz = to.z - F.z, d = Math.hypot(dx, dz), sp = 90 * dt;
      if (d < sp) {
        F.x = to.x;
        F.z = to.z;
        F.phase = "hide";
        F.t = 6 + Math.random() * 5;
      } else {
        F.x += (dx / d) * sp;
        F.z += (dz / d) * sp;
        fox.rotation.y = Math.atan2(-dz, dx);
        bob = Math.abs(Math.sin(t * 18)) * 1.6;
      }
    } else if (F.phase === "peek") {
      fox.rotation.y = Math.atan2(-(lumi.y - F.z), lumi.x - F.x);
      if (near && s.finale < 0.5) {
        const next = (F.spot + 1) % P.FOX.length;
        F.run = { x: P.FOX[next][0], z: P.FOX[next][1] };
        F.spot = next;
        F.phase = "run";
      }
    } else if (F.phase === "hide") {
      fy -= 14;
      if (F.t < 0 && !near) F.phase = "peek";
    }
    if (s.finale > 0.5 && F.phase !== "run") {
      F.phase = "peek";
      F.x += (h.x - 6 - F.x) * Math.min(1, dt);
    }
    fox.position.set(F.x, fy + bob, F.z);
    tail.rotation.y = Math.sin(t * 2.4) * 0.5;
    tail.rotation.z = 0.2 + Math.sin(t * 1.7) * 0.15;
    fox.visible = F.phase !== "hide";
  }

  let cricketCd = 1.5, hootCd = 14, breezeCd = 6, glintCd = 0.6, sporeCd = 0, callFx = 0;

  return function tick(dt, t, lumi, awake) {
    wind.value = t;
    flies(dt, t, lumi, s.finale);
    foxTick(dt, t, lumi);

    glintCd -= dt;
    if (glintCd < 0) {
      glintCd = 0.9 + Math.random() * 0.8;
      if (!s.keyHeld && (s.mound[1] > 0.5 || s.keyShown)) {
        const k = s.keyAt, y = s.mound[1] > 0.5 ? groundY(k.x, k.z) + 4.6 : k.y + 0.8;
        fx.glint.emit(k.x + 2 + (Math.random() - 0.5) * 2, y, k.z + 1 + Math.random(), 0, 3, 0, 1.1, 0.5, 0xfff0a0);
      }
    }
    sporeCd -= dt;
    if (sporeCd < 0) {
      sporeCd = 0.25;
      for (let j = 0; j < 2; j++) {
        if (s.lamp[j] < 0.5) continue;
        const p = world.lampAt[j];
        fx.glint.emit(p.x + (Math.random() - 0.5) * 10, p.y - 4 + Math.random() * 4, p.z + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 2, 3 + Math.random() * 3, (Math.random() - 0.5) * 2, 0.5 + Math.random() * 0.4, 2.2, 0x9affe0);
      }
    }
    const peb = s.actors?.pebble;
    if (s.lost && peb) {
      callFx -= dt;
      if (callFx < 0) {
        callFx = 3.5 + Math.random() * 2.5;
        for (let i = 0; i < 4; i++) fx.glint.emit(peb.x + (Math.random() - 0.5) * 4, 14 + i * 2.5, peb.y, (Math.random() - 0.5) * 3, 6 + i, 0, 0.9, 1.1, 0xfff4e0);
        if (awake) squeak(Math.max(0.25, 1 - Math.hypot(lumi.x - peb.x, lumi.y - peb.y) / 220));
      }
    }

    if (!awake) return;
    cricketCd -= dt;
    if (cricketCd < 0) {
      cricketCd = 0.6 + Math.random() * 2.2;
      cricket();
    }
    hootCd -= dt;
    if (hootCd < 0) {
      hootCd = 16 + Math.random() * 14;
      hoot();
    }
    breezeCd -= dt;
    if (breezeCd < 0) {
      breezeCd = 10 + Math.random() * 9;
      breeze();
      for (const tb of world.tubes) tb.amp = Math.max(tb.amp, 0.16);
    }
  };
}
