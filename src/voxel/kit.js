import * as THREE from "three";

export { VoxelModel, solidMaterial } from "./mesher.js";

export function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}

export const pick = (arr, r) => arr[Math.floor(r * arr.length) % arr.length];
export const patch = (x, z, k = 1) => (Math.sin(x * 0.11 * k + z * 0.03) + Math.sin(z * 0.13 * k - x * 0.05) + Math.sin((x + z) * 0.07 * k)) / 3;
export const shadeOf = (arr, v) => arr[Math.min(arr.length - 1, Math.max(0, Math.floor((v + 1) / 2 * arr.length)))];

export const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true });
export const wind = { value: 0 };

export function windMaterial(k, base) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind;
    sh.vertexShader = "uniform float uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float h = max(0.0, position.y - ${base.toFixed(1)});
      transformed.x += sin(uTime * 1.7 + position.x * 0.09 + position.z * 0.05) * h * ${k.toFixed(3)};
      transformed.z += cos(uTime * 1.3 + position.z * 0.08) * h * ${(k * 0.6).toFixed(3)};`,
    );
  };
  m.customProgramCacheKey = () => `wind${k}${base}`;
  return m;
}

export function makeCollider(obstacles) {
  return function collide(p, radius = 5) {
    for (const o of obstacles) {
      if (o.off) continue;
      if (o.box) {
        const [x0, z0, x1, z1] = o.box;
        const cx = Math.max(x0, Math.min(x1, p.x)), cz = Math.max(z0, Math.min(z1, p.y));
        const dx = p.x - cx, dz = p.y - cz, d = Math.hypot(dx, dz);
        if (d < radius) {
          if (d < 0.001) {
            const out = [p.x - x0, x1 - p.x, p.y - z0, z1 - p.y], m = Math.min(...out), i = out.indexOf(m);
            if (i === 0) p.x = x0 - radius; else if (i === 1) p.x = x1 + radius; else if (i === 2) p.y = z0 - radius; else p.y = z1 + radius;
          } else {
            p.x = cx + (dx / d) * radius;
            p.y = cz + (dz / d) * radius;
          }
        }
      } else {
        const dx = p.x - o.x, dz = p.y - o.z, d = Math.hypot(dx, dz), min = o.r + radius;
        if (d < min) {
          const k = d < 0.001 ? 1 : d;
          p.x = o.x + ((d < 0.001 ? 1 : dx) / k) * min;
          p.y = o.z + ((d < 0.001 ? 0 : dz) / k) * min;
        }
      }
    }
  };
}
