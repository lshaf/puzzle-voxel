import * as THREE from "three";
import { C } from "./palette.js";

export const SWARM = 12;

export function createFlies(root, r, homes) {
  const NS = homes.length, NA = 34, N = NS * SWARM + NA;
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: 0xffffff }), N);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const col = new THREE.Color();
  const px = new Float32Array(N), py = new Float32Array(N), pz = new Float32Array(N);
  const ox = new Float32Array(N), oy = new Float32Array(N), oz = new Float32Array(N);
  const ph = new Float32Array(N), bl = new Float32Array(N), rate = new Float32Array(N), wob = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const a = r() * Math.PI * 2, b = (r() - 0.5) * 1.6, d = 0.4 + r() * 0.6;
    ox[i] = Math.cos(a) * Math.cos(b) * d;
    oy[i] = Math.sin(b) * d * 0.7;
    oz[i] = Math.sin(a) * Math.cos(b) * d;
    ph[i] = r() * 6.28;
    bl[i] = 0.9 + r() * 1.7;
    rate[i] = 1.6 + r() * 3.4;
    wob[i] = 0.5 + r() * 1.2;
    mesh.setColorAt(i, col.setHex(i % 5 === 0 ? C.fly[1] : i % 3 === 0 ? C.fly[2] : C.fly[0]).multiplyScalar(2.6));
  }
  const swarms = homes.map((h, k) => ({
    mode: h.hidden ? "hidden" : "home", home: new THREE.Vector3(h.x, h.y, h.z), c: new THREE.Vector3(h.x, h.y, h.z), tgt: new THREE.Vector3(), rad: 8, lantern: -1, k,
  }));
  for (const s of swarms)
    for (let j = 0; j < SWARM; j++) {
      const i = s.k * SWARM + j;
      px[i] = s.home.x + ox[i] * 8;
      py[i] = s.home.y + oy[i] * 8;
      pz[i] = s.home.z + oz[i] * 8;
    }
  const zones = [[60, 120, 40], [190, 70, 34], [90, 40, 34], [40, 70, 22], [140, 100, 30], [210, 140, 22], [160, 30, 26]];
  const az = [];
  for (let j = 0; j < NA; j++) {
    const [zx, zz, zr] = zones[j % zones.length], i = NS * SWARM + j;
    az.push({ cx: zx + (r() - 0.5) * zr, cz: zz + (r() - 0.5) * zr, y: 5 + r() * 16, a: r() * 6.28, w: 0.25 + r() * 0.45, rad: 5 + r() * 12 });
    px[i] = az[j].cx;
    py[i] = az[j].y;
    pz[i] = az[j].cz;
  }
  root.add(mesh);
  const m4 = new THREE.Matrix4(), great = new THREE.Vector3(), lantern = [];
  let scatter = 0, sx = 0, sz = 0, sfx = 0, sfz = 0, finale = 0;

  function update(dt, t, lumi, lanternAt, greatAt, fin) {
    finale = fin;
    scatter = Math.max(0, scatter - dt);
    for (const s of swarms) {
      let rad = 8, k = 2.2;
      switch (s.mode) {
        case "follow":
          s.tgt.set(lumi.x - (lumi.face?.x ?? 1) * 7, 19 + Math.sin(t * 1.7) * 1.5, lumi.y - (lumi.face?.y ?? 0) * 7);
          rad = 5.5;
          k = 3.2;
          break;
        case "lantern":
          s.tgt.copy(lanternAt[s.lantern]);
          rad = 1.3;
          k = 3;
          break;
        case "stream":
          s.tgt.copy(greatAt);
          rad = 2.6;
          k = 0.9;
          break;
        default:
          s.tgt.copy(s.home);
          s.tgt.x += Math.sin(t * 0.3 + s.k) * 3;
          s.tgt.z += Math.cos(t * 0.25 + s.k * 2) * 2;
          rad = s.mode === "hidden" ? 2 : 8;
          k = 1.2;
      }
      s.c.lerp(s.tgt, Math.min(1, dt * k));
      s.rad += (rad - s.rad) * Math.min(1, dt * 2.5);
      for (let j = 0; j < SWARM; j++) {
        const i = s.k * SWARM + j, w = wob[i];
        const dx = s.c.x + ox[i] * s.rad + Math.sin(t * w * 2.1 + ph[i]) * s.rad * 0.35;
        const dy = s.c.y + oy[i] * s.rad + Math.sin(t * w * 1.7 + ph[i] * 2) * s.rad * 0.25;
        const dz = s.c.z + oz[i] * s.rad + Math.cos(t * w * 1.9 + ph[i]) * s.rad * 0.35;
        const kk = Math.min(1, dt * rate[i] * (s.mode === "stream" ? 0.6 : 1));
        px[i] += (dx - px[i]) * kk;
        py[i] += (dy - py[i]) * kk;
        pz[i] += (dz - pz[i]) * kk;
        let sc = s.mode === "hidden" ? 0 : s.mode === "lantern" ? 0.7 : 0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(t * bl[i] + ph[i])), 2);
        if (s.mode === "follow") sc *= 1.2;
        m4.makeScale(sc, sc, sc).setPosition(px[i], py[i], pz[i]);
        mesh.setMatrixAt(i, m4);
      }
    }
    great.copy(greatAt);
    for (let j = 0; j < NA; j++) {
      const f = az[j], i = NS * SWARM + j;
      f.a += f.w * dt * (1 + finale);
      let tx, ty, tz;
      if (finale > 0.3) {
        const a = f.a * 0.7 + j * 0.53, rr = 14 + (j % 6) * 4;
        tx = great.x + 18 + Math.cos(a) * rr;
        ty = 12 + (j % 7) * 6 + Math.sin(t + j) * 2;
        tz = great.z - 6 + Math.sin(a) * rr * 0.7;
      } else {
        tx = f.cx + Math.cos(f.a) * f.rad;
        ty = f.y + Math.sin(t * 0.9 + ph[i]) * 3;
        tz = f.cz + Math.sin(f.a * 1.3) * f.rad * 0.6;
      }
      const ddx = px[i] - lumi.x, ddz = pz[i] - lumi.y, d = Math.hypot(ddx, ddz);
      if (d < 14 && finale < 0.3) {
        tx += (ddx / (d || 1)) * (14 - d);
        tz += (ddz / (d || 1)) * (14 - d);
      }
      if (scatter > 0) {
        const qx = px[i] - sx, qz = pz[i] - sz, qd = Math.hypot(qx, qz);
        if (qd < 50 && qx * sfx + qz * sfz > 0) {
          tx += sfx * 20 * scatter;
          tz += sfz * 20 * scatter;
        }
      }
      const kk = Math.min(1, dt * (finale > 0.3 ? 1.2 : 2));
      px[i] += (tx - px[i]) * kk;
      py[i] += (ty - py[i]) * kk;
      pz[i] += (tz - pz[i]) * kk;
      const sc = Math.pow(Math.max(0, Math.sin(t * bl[i] + ph[i])), 3) * (0.7 + finale * 0.5) + finale * 0.25;
      m4.makeScale(sc, sc, sc).setPosition(px[i], py[i], pz[i]);
      mesh.setMatrixAt(i, m4);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }

  function gust(x, z, fx, fz) {
    scatter = 1;
    sx = x;
    sz = z;
    sfx = fx;
    sfz = fz;
  }

  function center(k) {
    return swarms[k].c;
  }

  return { mesh, swarms, update, gust, center, lantern };
}
