import * as THREE from "three";
import { Vox } from "./vox.js";
import { C } from "./palette.js";

const ARC = { x: 118, y: -150, z: -215, R: 192, segs: 7, broken: [2, 3, 4] };

export function buildRainbow(root) {
  const group = new THREE.Group();
  root.add(group);
  const s = 2, bands = C.rainbow.length, segs = [];
  for (let k = 0; k < ARC.segs; k++) {
    const m = new Vox(s);
    const a0 = Math.PI * (k / ARC.segs), a1 = Math.PI * ((k + 1) / ARC.segs), am = (a0 + a1) / 2;
    const cx = Math.cos(am) * ARC.R, cy = Math.sin(am) * ARC.R;
    const steps = Math.ceil(((a1 - a0) * ARC.R) / s) * 2;
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      for (let b = 0; b < bands * 2; b++) {
        const rr = ARC.R + 6 - b * s;
        const x = Math.round((Math.cos(a) * rr - cx) / s), y = Math.round((Math.sin(a) * rr - cy) / s);
        for (let z = 0; z < 2; z++) m.set(x, y, z, C.rainbow[Math.floor(b / 2)]);
      }
    }
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    const mesh = new THREE.Mesh(m.geometry(0.05), mat);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const g = new THREE.Group();
    g.add(mesh);
    const home = new THREE.Vector3(ARC.x + cx, ARC.y + cy, ARC.z);
    const broken = ARC.broken.includes(k);
    const away = broken ? new THREE.Vector3(home.x + (k - 3) * 28, home.y - 70 - (k % 2) * 30, home.z + 40) : home.clone();
    const tilt = broken ? (k - 3 || 1) * 0.35 : 0;
    g.position.copy(away);
    g.rotation.z = tilt;
    group.add(g);
    segs.push({ g, mat, home, away, tilt, broken, p: k * 1.3 });
  }
  const state = { fix: 0, glow: 0 };

  function update(dt, t) {
    const f = state.fix;
    for (const S of segs) {
      if (!S.broken) {
        S.mat.color.setScalar(0.92 + 0.22 * state.glow + 0.05 * Math.sin(t * 1.3 + S.p));
        continue;
      }
      const k = f * f * (3 - 2 * f), bob = (1 - k) * Math.sin(t * 0.8 + S.p) * 3;
      S.g.position.lerpVectors(S.away, S.home, k);
      S.g.position.y += bob;
      S.g.rotation.z = S.tilt * (1 - k) + Math.sin(t * 0.5 + S.p) * 0.03 * (1 - k);
      S.mat.color.setScalar(0.5 + 0.42 * k + 0.22 * state.glow + 0.05 * Math.sin(t * 1.7 + S.p));
    }
  }

  return { group, update, state };
}
