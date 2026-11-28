import * as THREE from "three";
import { VoxelModel, rng, wind } from "../../kit.js";
import { P, PADS, WATER_Y, EYE, LOOK, inBog } from "./layout.js";
import { centeredMesh, voxGeo } from "./vox.js";
import { turtleModel } from "./props.js";
import { ribbit, cricket, hoot, blup, splash } from "./sfx.js";

function ripples(root) {
  const N = 16, g = new THREE.RingGeometry(0.8, 1, 28);
  g.rotateX(-Math.PI / 2);
  const mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  const R = [], col = new THREE.Color(0, 0, 0);
  for (let i = 0; i < N; i++) {
    R.push({ x: 0, z: 0, age: 9, life: 1, size: 1, k: 1 });
    mesh.setColorAt(i, col);
  }
  root.add(mesh);
  const m4 = new THREE.Matrix4();
  let next = 0;
  return {
    emit(x, z, size = 6, life = 1.6, k = 0.5) {
      const o = R[next];
      next = (next + 1) % N;
      o.x = x;
      o.z = z;
      o.age = 0;
      o.life = life;
      o.size = size;
      o.k = k;
    },
    update(dt) {
      for (let i = 0; i < N; i++) {
        const o = R[i];
        o.age += dt;
        const u = o.age / o.life;
        if (u >= 1) {
          m4.makeScale(0, 0, 0);
          mesh.setMatrixAt(i, m4);
          continue;
        }
        const s = 0.6 + u * o.size;
        m4.makeScale(s, 1, s).setPosition(o.x, WATER_Y + 0.15, o.z);
        mesh.setMatrixAt(i, m4);
        mesh.setColorAt(i, col.setRGB(0.55, 0.7, 0.75).multiplyScalar((1 - u) * o.k));
      }
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
    },
  };
}

function mist(root, r) {
  const N = 12, mat = new THREE.ShaderMaterial({
    uniforms: { uOp: { value: 0.22 }, cMist: { value: new THREE.Color(0xc8b8e0) } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOp;
      uniform vec3 cMist;
      varying vec2 vUv;
      void main() {
        vec2 d = (vUv - 0.5) * vec2(2.0, 2.0);
        float a = pow(max(0.0, 1.0 - dot(d, d)), 1.8) * uOp;
        gl_FragColor = vec4(cMist, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const g = new THREE.PlaneGeometry(1, 1);
  const mesh = new THREE.InstancedMesh(g, mat, N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 7;
  const o = new THREE.Object3D(), eye = new THREE.Vector3(...EYE), look = new THREE.Vector3(...LOOK);
  o.lookAt(eye.sub(look));
  const quat = o.quaternion.clone(), sc = new THREE.Vector3(), pos = new THREE.Vector3(), m4 = new THREE.Matrix4();
  const B = [];
  for (let i = 0; i < N; i++) B.push({ x: r() * 240, z: 20 + r() * 110, y: 2 + r() * 5, w: 50 + r() * 40, h: 10 + r() * 8, v: 2 + r() * 3 });
  root.add(mesh);
  return {
    mat,
    update(dt, t, thin) {
      mat.uniforms.uOp.value = 0.2 * (1 - thin * 0.6);
      for (let i = 0; i < N; i++) {
        const b = B[i];
        b.x += b.v * dt;
        if (b.x > 290) b.x = -50;
        m4.compose(pos.set(b.x, b.y + Math.sin(t * 0.3 + i) * 1.2, b.z), quat, sc.set(b.w, b.h, 1));
        mesh.setMatrixAt(i, m4);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

function bogBubbles(root, r) {
  const N = 10, mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x5a6a3a, emissive: 0x1a2a10 }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  const B = [];
  for (let i = 0; i < N; i++) {
    let x = 0, z = 0;
    for (let k = 0; k < 30; k++) {
      x = P.BOG[0] + (r() - 0.5) * P.BOG[2] * 1.7;
      z = P.BOG[1] + (r() - 0.5) * P.BOG[3] * 1.7;
      if (inBog(x, z) && Math.abs(z - P.BOG_W[1]) > 6) break;
    }
    B.push({ x, z, t: r() * 4, period: 2.5 + r() * 3, s: 0.8 + r() * 1.2 });
  }
  root.add(mesh);
  const m4 = new THREE.Matrix4();
  return function update(dt, onPop) {
    for (let i = 0; i < N; i++) {
      const b = B[i];
      b.t += dt;
      const u = b.t / b.period;
      if (u >= 1) {
        b.t = 0;
        onPop(b.x, b.z, i);
      }
      const grow = u < 0.8 ? u / 0.8 : 0, s = b.s * grow;
      m4.makeScale(s, s * 0.8, s).setPosition(b.x, -2 + s * 0.3, b.z);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function dragonflies(root, r) {
  const m = new VoxelModel(1);
  for (let x = -3; x <= 2; x++) m.set(x, 0, 0, x === 2 ? 0x2a6ab8 : x < -1 ? 0x4ad8e0 : 0x3aa0d0);
  for (const s of [-1, 1]) for (let k = 1; k <= 3; k++) {
    m.set(0, 0, s * k, 0xd8f0ff);
    m.set(1, 0, s * k, 0xd8f0ff);
    m.set(-1, 0, s * k, k < 3 ? 0xd8f0ff : null);
  }
  const g = voxGeo(m, { cull: false, ao: false });
  g.center();
  const N = 4, mesh = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ vertexColors: true }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  root.add(mesh);
  const D = [];
  const homes = [[100, 70], [170, 60], [60, 40], [190, 110]];
  for (let i = 0; i < N; i++) D.push({ hx: homes[i][0], hz: homes[i][1], x: homes[i][0], z: homes[i][1], y: 6, tx: homes[i][0], tz: homes[i][1], ty: 6, wait: r() * 2, a: 0 });
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return function update(dt, t, lumi) {
    for (let i = 0; i < N; i++) {
      const d = D[i];
      d.wait -= dt;
      if (d.wait < 0) {
        d.wait = 0.8 + Math.random() * 2.2;
        d.tx = d.hx + (Math.random() - 0.5) * 50;
        d.tz = d.hz + (Math.random() - 0.5) * 34;
        d.ty = 3 + Math.random() * 9;
      }
      const dx = d.tx - d.x, dz = d.tz - d.z, dd = Math.hypot(dx, dz);
      if (dd > 0.5) d.a = Math.atan2(-dz, dx);
      const k = Math.min(1, dt * 3.5);
      d.x += dx * k;
      d.z += dz * k;
      d.y += (d.ty - d.y) * k;
      const lx = d.x - lumi.x, lz = d.z - lumi.y, ld = Math.hypot(lx, lz);
      if (ld < 12) {
        d.tx = d.x + (lx / (ld || 1)) * 30;
        d.tz = d.z + (lz / (ld || 1)) * 30;
      }
      const flap = 0.5 + Math.abs(Math.sin(t * 38 + i)) * 0.6;
      q.setFromEuler(e.set(0, d.a, Math.sin(t * 3 + i) * 0.1));
      m4.compose(p.set(d.x, d.y + Math.sin(t * 6 + i) * 0.3, d.z), q, s.set(0.9, 1, flap));
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  };
}

function fish(root) {
  const m = new VoxelModel(1);
  for (let x = -2; x <= 2; x++) for (let y = -1; y <= 1; y++) if (Math.abs(y) + Math.abs(x) * 0.5 < 2) m.set(x, y, 0, y > 0 ? 0xe8a060 : 0xf0c080);
  m.set(-3, 1, 0, 0xd88a4a);
  m.set(-3, -1, 0, 0xd88a4a);
  m.set(2, 0, 1, 0x1a1420);
  const mesh = new THREE.Mesh(voxGeo(m, { cull: false }), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.castShadow = false;
  mesh.visible = false;
  root.add(mesh);
  return mesh;
}

export function addAmbient(scene, world) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(4242), s = world.state, fx = world.fx;
  const rip = ripples(root), mists = mist(root, r), bog = bogBubbles(root, r), flies = dragonflies(root, r), fishM = fish(root);
  const tm = turtleModel(r), turtle = new THREE.Group(), head = new THREE.Group();
  turtle.add(centeredMesh(tm.body, undefined, {}));
  head.add(centeredMesh(tm.head, undefined, {}));
  head.position.set(3.6, 1, 0);
  turtle.add(head);
  turtle.position.set(P.TURTLE[0], 0, P.TURTLE[1]);
  turtle.rotation.y = -0.7;
  root.add(turtle);
  world.turtle = { hide: 0 };

  const F = { on: false, t: 0, x: 0, z: 0, dx: 1, cd: 4 };
  let padCd = 0.5, ribbitCd = 2, cricketCd = 1, hootCd = 18, blupCd = 0;
  const popFx = (x, z) => {
    fx.puff.emit(x, -1.5, z, 0, 5, 0, 0.8, 0.5, 0x6a7a44);
    if (Math.random() < 0.4) fx.glint.emit(x, 0, z, 0, 3, 0, 1, 1.2, 0x9aff8a);
    if (blupCd < 0 && audible) {
      blupCd = 0.4;
      blup(0.03 * near(x, z));
    }
  };
  let audible = false, lx = 0, lz = 0;
  const near = (x, z) => Math.max(0.15, 1 - Math.hypot(x - lx, z - lz) / 160);

  return function tick(dt, t, lumi, awake) {
    wind.value = t;
    audible = awake;
    lx = lumi.x;
    lz = lumi.y;
    blupCd -= dt;
    rip.update(dt);
    mists.update(dt, t, s.finale);
    bog(dt, popFx);
    flies(dt, t, lumi);

    padCd -= dt;
    if (padCd < 0) {
      padCd = 0.5 + Math.random() * 0.9;
      const p = PADS[Math.floor(Math.random() * PADS.length)];
      rip.emit(p[0] + (Math.random() - 0.5) * p[2] * 2.4, p[1] + (Math.random() - 0.5) * p[2] * 2.4, 4 + Math.random() * 4, 1.8, 0.35);
    }
    F.cd -= dt;
    if (!F.on && F.cd < 0) {
      for (let k = 0; k < 8; k++) {
        const x = 60 + Math.random() * 150, z = 50 + Math.random() * 50;
        if (world.isWater(x, z) && world.isWater(x + 12, z) && Math.hypot(x - lumi.x, z - lumi.y) > 24) {
          F.on = true;
          F.t = 0;
          F.x = x;
          F.z = z;
          F.dx = Math.random() < 0.5 ? 1 : -1;
          rip.emit(x, z, 7, 1.4, 0.7);
          if (awake) splash(0.035 * near(x, z));
          break;
        }
      }
      F.cd = 6 + Math.random() * 7;
    }
    if (F.on) {
      F.t += dt / 0.9;
      const u = F.t;
      fishM.visible = u < 1;
      fishM.position.set(F.x + F.dx * u * 12, WATER_Y + Math.sin(u * Math.PI) * 8, F.z);
      fishM.rotation.set(0, F.dx > 0 ? 0 : Math.PI, (0.5 - u) * 2.2 * F.dx * (F.dx > 0 ? 1 : -1));
      if (u >= 1) {
        F.on = false;
        rip.emit(F.x + F.dx * 12, F.z, 7, 1.4, 0.7);
        for (let i = 0; i < 5; i++) fx.puff.emit(F.x + F.dx * 12, WATER_Y + 0.5, F.z, (Math.random() - 0.5) * 10, 10 + Math.random() * 8, (Math.random() - 0.5) * 10, 0.6, 0.6, 0xbfe8f0);
        if (awake) splash(0.04 * near(F.x, F.z));
      }
    }
    const th = world.turtle;
    th.hide = Math.max(0, th.hide - dt * 0.25);
    const peek = th.hide > 0 ? 0 : 0.5 + 0.5 * Math.sin(t * 0.4);
    head.position.x = 1.6 + peek * 2.2;
    head.rotation.z = Math.sin(t * 1.3) * 0.15 * peek;
    turtle.position.y = Math.sin(t * 0.7) * 0.05;

    if (!awake) return;
    ribbitCd -= dt;
    if (ribbitCd < 0) {
      ribbitCd = 1.5 + Math.random() * 3.5;
      const f = P.FROGS[Math.floor(Math.random() * 4)];
      ribbit(near(f[0], f[1]) * (1 + s.choir));
    }
    cricketCd -= dt;
    if (cricketCd < 0) {
      cricketCd = 0.5 + Math.random() * 2;
      cricket();
    }
    hootCd -= dt;
    if (hootCd < 0) {
      hootCd = 18 + Math.random() * 16;
      hoot();
    }
  };
}

