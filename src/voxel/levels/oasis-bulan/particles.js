import * as THREE from "three";

const cube = new THREE.BoxGeometry(1, 1, 1);

export function pool(parent, n, material, { gravity = 0, grow = 0, drag = 1, spin = 2, floor = -Infinity } = {}) {
  const mesh = new THREE.InstancedMesh(cube, material, n);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color(1, 1, 1);
  for (let i = 0; i < n; i++) {
    mesh.setMatrixAt(i, zero);
    mesh.setColorAt(i, col);
  }
  parent.add(mesh);
  const px = new Float32Array(n), py = new Float32Array(n), pz = new Float32Array(n);
  const vx = new Float32Array(n), vy = new Float32Array(n), vz = new Float32Array(n);
  const size = new Float32Array(n), age = new Float32Array(n), life = new Float32Array(n), rot = new Float32Array(n);
  const dead = new Uint8Array(n).fill(1);
  const pos = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler(), sc = new THREE.Vector3(), m = new THREE.Matrix4();
  let next = 0, live = 0, dirty = false;

  function emit(x, y, z, ux, uy, uz, s, l, color) {
    const i = next;
    next = (next + 1) % n;
    if (dead[i]) live++;
    px[i] = x; py[i] = y; pz[i] = z;
    vx[i] = ux; vy[i] = uy; vz[i] = uz;
    size[i] = s; life[i] = l; age[i] = 0; rot[i] = Math.random() * 6.28; dead[i] = 0;
    if (color !== undefined) {
      mesh.setColorAt(i, col.setHex(color));
      mesh.instanceColor.needsUpdate = true;
    }
  }

  function update(dt) {
    if (!live) {
      if (dirty) {
        dirty = false;
        mesh.instanceMatrix.needsUpdate = true;
      }
      return;
    }
    const k = Math.pow(drag, dt * 60);
    for (let i = 0; i < n; i++) {
      if (dead[i]) continue;
      age[i] += dt;
      if (age[i] >= life[i]) {
        dead[i] = 1;
        live--;
        mesh.setMatrixAt(i, zero);
        continue;
      }
      vy[i] -= gravity * dt;
      vx[i] *= k; vy[i] *= k; vz[i] *= k;
      px[i] += vx[i] * dt; py[i] += vy[i] * dt; pz[i] += vz[i] * dt;
      if (py[i] < floor) {
        py[i] = floor;
        vy[i] *= -0.3;
        vx[i] *= 0.6;
        vz[i] *= 0.6;
      }
      const u = age[i] / life[i], f = u < 0.15 ? u / 0.15 : u > 0.6 ? (1 - u) / 0.4 : 1, s = size[i] * (1 + grow * u) * f;
      const a = rot[i] + age[i] * spin;
      q.setFromEuler(e.set(a, a * 0.6, a * 0.3));
      mesh.setMatrixAt(i, m.compose(pos.set(px[i], py[i], pz[i]), q, sc.set(s, s, s)));
    }
    dirty = true;
    mesh.instanceMatrix.needsUpdate = true;
  }

  return { emit, update, mesh };
}
