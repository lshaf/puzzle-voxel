import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import * as L from "./layout.js";
import { inPool } from "./terrain.js";
import { TAIL } from "./palette.js";

const DROPS = 8;

export function buildWater(root) {
  const drops = Array.from({ length: DROPS }, () => new THREE.Vector4(0, 0, -99, 0));
  const src = [
    new THREE.Vector4(L.SINGERS.green[0], 98, 3.5, 22), new THREE.Vector4(164, 96, 3, 10), new THREE.Vector4(204, 94, 2.6, 9),
    new THREE.Vector4(L.FALL.x, 104, 4, 30), new THREE.Vector4(222, 100, 2.5, 14), new THREE.Vector4(186, 99, 2.2, 8),
  ];
  const srcC = [new THREE.Color(0.1, 0.9, 0.42), new THREE.Color(0.1, 0.75, 0.7), new THREE.Color(0.95, 0.22, 0.55), new THREE.Color(0.45, 0.8, 0.95), new THREE.Color(0.2, 0.6, 0.8), new THREE.Color(0.25, 0.5, 0.9)];
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSun: { value: 0 }, uGreen: { value: 0.4 }, uDrop: { value: drops }, uSrc: { value: src }, uSrcC: { value: srcC } },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uSun, uGreen;
      uniform vec4 uDrop[${DROPS}];
      uniform vec4 uSrc[6];
      uniform vec3 uSrcC[6];
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 p = floor(vW.xz) + 0.5;
        float n = sin(p.x * 0.31 + uTime * 0.7) * sin(p.y * 0.43 - uTime * 0.55) + 0.6 * sin((p.x + p.y) * 0.19 + uTime * 0.45);
        vec3 col = mix(vec3(0.006, 0.03, 0.045), vec3(0.02, 0.1, 0.12), 0.5 + 0.3 * n);
        float ring = 0.0;
        for (int i = 0; i < ${DROPS}; i++) {
          vec4 d = uDrop[i];
          float age = uTime - d.z;
          if (age < 0.0 || age > 3.0) continue;
          float w = length(p - d.xy) - age * 11.0;
          ring += (exp(-w * w * 0.4) + 0.5 * exp(-(w + 3.5) * (w + 3.5) * 0.4)) * exp(-age * 1.5) * d.w;
        }
        col += vec3(0.3, 0.75, 0.85) * ring;
        for (int i = 0; i < 6; i++) {
          vec4 s = uSrc[i];
          float dz = p.y - s.y;
          float dx = p.x - s.x + sin(uTime * 1.6 + p.y * 0.8) * 0.6 * smoothstep(0.0, 8.0, dz);
          float k = exp(-dx * dx / (s.z * s.z)) * smoothstep(-1.0, 2.0, dz) * exp(-max(dz, 0.0) / s.w);
          k *= 0.7 + 0.3 * sin(p.y * 1.3 - uTime * 1.8);
          col += uSrcC[i] * k * (i == 0 ? uGreen : 0.55);
        }
        float sp = hash(p + floor(uTime * 2.5));
        col += step(0.994, sp) * vec3(0.5, 0.9, 1.0) * 0.9;
        col += vec3(0.08, 0.05, 0.025) * uSun;
        gl_FragColor = vec4(col, 0.88);
        ${TAIL}
      }
    `,
    transparent: true, depthWrite: false,
  });

  const pos = [], idx = [];
  for (let cx = 70; cx < 120; cx++)
    for (let cz = 40; cz < 80; cz++) {
      const x = cx * 2, z = cz * 2;
      if (!inPool(x + 1, z + 1)) continue;
      const b = pos.length / 3;
      pos.push(x, -1, z, x + 2, -1, z, x + 2, -1, z + 2, x, -1, z + 2);
      idx.push(b, b + 2, b + 1, b, b + 3, b + 2);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const pool = new THREE.Mesh(geo, mat);
  pool.renderOrder = 2;
  root.add(pool);

  const fallMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vW;
      void main() {
        vec2 p = floor(vec2(vW.z + vW.x, vW.y));
        float s = fract(sin(p.x * 91.7) * 437.5);
        float band = fract((p.y + uTime * (26.0 + s * 12.0)) / (5.0 + s * 6.0));
        float v = smoothstep(0.0, 0.2, band) * (1.0 - smoothstep(0.45, 0.9, band));
        vec3 col = mix(vec3(0.04, 0.2, 0.28), vec3(0.6, 0.95, 1.0), v * 0.75 + 0.12);
        gl_FragColor = vec4(col * 0.6, 0.62);
        ${TAIL}
      }
    `,
    transparent: true, depthWrite: false,
  });
  const H = L.FALL.top + 1, D = L.FALL.z1 - L.FALL.z0, zc = (L.FALL.z0 + L.FALL.z1) / 2;
  const curtain = new THREE.Mesh(mergeGeometries([
    new THREE.BoxGeometry(3, H, D).translate(L.FALL.x, H / 2 - 1, zc),
    new THREE.BoxGeometry(30, 1, D).translate(L.FALL.x + 16, L.FALL.top + 0.5, zc),
  ]), fallMat);
  curtain.renderOrder = 3;
  root.add(curtain);

  let next = 0;
  function addDrop(x, z, strength = 1, t) {
    drops[next].set(x, z, t, strength);
    next = (next + 1) % DROPS;
  }

  function update(t, sun, green) {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uSun.value = sun;
    mat.uniforms.uGreen.value = green;
    fallMat.uniforms.uTime.value = t;
  }

  return { pool, update, addDrop };
}
