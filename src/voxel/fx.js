import * as THREE from "three";

const geo = new THREE.BoxGeometry(1, 1, 1);
const COLORS = {
  poof: [0xf2dfbc, 0xd8bf94, 0xffffff],
  "collect-burst": [0xffd27a, 0xffe08a, 0xa8fff0, 0x4fd6c8],
  confetti: [0xe07a5a, 0xffd27a, 0x4fd6c8, 0x9a5a82, 0x6a7ad0, 0x9be86a],
};

export function createCubeFx(root) {
  const live = [];
  const mats = new Map();
  const mat = (c) => {
    if (!mats.has(c)) mats.set(c, new THREE.MeshBasicMaterial({ color: c, transparent: true }));
    return mats.get(c);
  };

  function spawn(name, x, z, { height = 10 } = {}) {
    const colors = COLORS[name] ?? COLORS.poof, confetti = name === "confetti";
    const n = confetti ? 70 : name === "poof" ? 16 : 22;
    for (let i = 0; i < n; i++) {
      const m = new THREE.Mesh(geo, mat(colors[i % colors.length]).clone());
      const a = Math.random() * Math.PI * 2, sp = confetti ? 30 + Math.random() * 50 : 20 + Math.random() * 30;
      const size = confetti ? 1.6 + Math.random() * 1.2 : 1.5 + Math.random() * 2;
      m.scale.setScalar(size);
      m.position.set(x, confetti ? 2 : height, z);
      root.add(m);
      live.push({
        m,
        v: new THREE.Vector3(Math.cos(a) * sp * (confetti ? 0.6 : 1), confetti ? 70 + Math.random() * 70 : (Math.random() - 0.2) * 40, Math.sin(a) * sp * (confetti ? 0.6 : 1)),
        spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
        age: 0,
        life: confetti ? 3.2 + Math.random() : 0.6 + Math.random() * 0.4,
        gravity: confetti ? 140 : name === "poof" ? -20 : 30,
        drag: confetti ? 0.985 : 0.92,
      });
    }
  }

  function update(dt) {
    for (let i = live.length - 1; i >= 0; i--) {
      const p = live[i];
      p.age += dt;
      p.v.y -= p.gravity * dt;
      p.v.multiplyScalar(Math.pow(p.drag, dt * 60));
      p.m.position.addScaledVector(p.v, dt);
      if (p.m.position.y < 0.8) {
        p.m.position.y = 0.8;
        p.v.set(0, 0, 0);
        p.spin.multiplyScalar(0.5);
      }
      p.m.rotation.x += p.spin.x * dt;
      p.m.rotation.y += p.spin.y * dt;
      const k = p.age / p.life;
      p.m.material.opacity = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3;
      if (p.age >= p.life) {
        root.remove(p.m);
        p.m.material.dispose();
        live.splice(i, 1);
      }
    }
  }

  return { spawn: (name, x, z, opts) => spawn(name, x, z, opts ?? {}), update, draw() {} };
}
