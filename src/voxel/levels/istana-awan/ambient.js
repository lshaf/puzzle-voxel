import * as THREE from "three";
import { rng, pick } from "../../kit.js";
import { C } from "./palette.js";
import { pool } from "./particles.js";
import { twinkle, baa, whoosh } from "./sfx.js";

const STARS = 46;

export function addAmbient(scene, world) {
  const r = rng(777);
  const root = new THREE.Group();
  scene.add(root);

  const starGeo = new THREE.OctahedronGeometry(1, 0);
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const stars = new THREE.InstancedMesh(starGeo, starMat, STARS);
  stars.frustumCulled = false;
  stars.castShadow = false;
  const sp = [];
  const col = new THREE.Color();
  for (let i = 0; i < STARS; i++) {
    sp.push({ x: -30 + r() * 300, y: 24 + r() * 60, z: -40 + r() * 190, p: r() * 20, f: 0.6 + r() * 1.6, s: 0.6 + r() * 0.9 });
    stars.setColorAt(i, col.setHex(pick([0xfff6d0, 0xffe0f0, 0xe8e0ff, 0xfff0b8], r())).multiplyScalar(2));
  }
  root.add(stars);

  const petals = pool(root, 40, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x402030 }), { gravity: 1.5, drag: 0.995, spin: 1.8, fadeIn: 0.1 });
  const o = new THREE.Object3D();
  const s = world.state;
  let petalCd = 0, starCd = 0, chimeCd = 6, baaCd = 12, windCd = 9, burstCd = 0;

  return function tick(dt, t, lumi, awake) {
    starCd -= dt;
    if (starCd <= 0) {
      starCd = 1 / 30;
      const boost = 1 + s.celebrate * 0.8;
      for (let i = 0; i < STARS; i++) {
        const p = sp[i], k = Math.pow(0.5 + 0.5 * Math.sin(t * p.f + p.p), 4);
        o.position.set(p.x + Math.sin(t * 0.1 + p.p) * 3, p.y + Math.sin(t * 0.3 + p.p) * 2, p.z);
        o.rotation.set(0, t * 0.8 + p.p, 0);
        o.scale.set(p.s * (0.15 + k) * boost * 0.6, p.s * (0.15 + k) * boost * 1.4, p.s * (0.15 + k) * boost * 0.6);
        o.updateMatrix();
        stars.setMatrixAt(i, o.matrix);
      }
      stars.instanceMatrix.needsUpdate = true;
    }

    petalCd -= dt;
    if (petalCd <= 0) {
      petalCd = 0.35 - s.celebrate * 0.2;
      petals.emit(-10 + r() * 60, 60 + r() * 20, -20 + r() * 180, 7 + r() * 6, -2 - r() * 2, (r() - 0.5) * 3, 0.9 + r() * 0.6, 14, pick([C.pink, C.peach, C.roof[2], 0xffffff, C.lilac[2], C.star[2]], r()));
    }
    petals.update(dt);

    if (s.celebrate > 0) {
      burstCd -= dt;
      if (burstCd < 0) {
        burstCd = 0.08;
        world.fx.spark.emit(20 + r() * 200, 30 + r() * 40, 10 + r() * 140, (r() - 0.5) * 6, -2 + r() * 6, (r() - 0.5) * 6, 0.8 + r() * 0.6, 1.4, pick(C.rainbow, r()));
      }
    }

    if (!awake) return;
    chimeCd -= dt;
    if (chimeCd < 0) {
      chimeCd = 5 + r() * 6;
      twinkle(2 + Math.floor(r() * 3));
    }
    baaCd -= dt;
    if (baaCd < 0) {
      baaCd = 11 + r() * 9;
      const near = s.sheep.some((sh) => Math.hypot(sh.x - lumi.x, sh.z - lumi.y) < 90);
      if (near) baa();
    }
    windCd -= dt;
    if (windCd < 0) {
      windCd = 10 + r() * 10;
      whoosh();
    }
  };
}
