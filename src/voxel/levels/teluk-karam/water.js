import * as THREE from "three";
import { POOL, LAGOON, P } from "./layout.js";

const lin = (h) => new THREE.Color(h);

export function buildWater(heightTex) {
  const uni = {
    uTime: { value: 0 }, uReveal: { value: 0 }, uH: { value: heightTex }, uCalm: { value: 0 },
    cDeep: { value: lin(0x1c2a62) }, cMid: { value: lin(0x2a6a92) }, cShallow: { value: lin(0x38bcc4) },
    cFoam: { value: lin(0xfff0f4) }, cSky: { value: lin(0xb86a9a) }, cGlow: { value: lin(0xffb27a) }, cHaze: { value: lin(0xe88a8a) },
    cLagoon: { value: lin(0x3ae8d8) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni,
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uReveal, uCalm;
      uniform sampler2D uH;
      uniform vec3 cDeep, cMid, cShallow, cFoam, cSky, cGlow, cHaze, cLagoon;
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 uv = vW.xz / vec2(240.0, 160.0);
        float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        float gh = mix(-22.0, texture2D(uH, clamp(uv, 0.002, 0.998)).r * 51.0 - 20.0, inside);
        float depth = vW.y - gh;
        if (depth < -0.1) discard;
        vec2 q = floor(vW.xz / 1.5) * 1.5;
        float w = sin(q.x * 0.21 + uTime * 1.1) * sin(q.y * 0.17 - uTime * 0.8) + 0.5 * sin((q.x + q.y) * 0.11 + uTime * 1.7);
        float sh = clamp(depth / 11.0, 0.0, 1.0);
        vec3 col = mix(cShallow, cMid, smoothstep(0.0, 0.45, sh));
        col = mix(col, cDeep, smoothstep(0.45, 1.0, sh));
        float dist = length(vW.xz - vec2(120.0, 70.0));
        float far = smoothstep(120.0, 640.0, dist);
        col = mix(col, cSky, far * 0.7 + 0.08 * w);
        float path = exp(-abs(vW.x - 80.0 - vW.z * 0.04) / 46.0) * smoothstep(10.0, -260.0, vW.z);
        float glit = step(0.84, hash(q + floor(uTime * 3.0))) * path;
        col += cGlow * (path * 0.28 + glit * 0.7);
        vec2 dl = (vW.xz - vec2(${LAGOON.x.toFixed(1)}, ${LAGOON.z.toFixed(1)})) * vec2(1.0, 1.1);
        float lag = clamp(max(1.0 - length(dl) / 30.0, 1.0 - length(vW.xz - vec2(${P.ANCHOR[0].toFixed(1)}, ${P.ANCHOR[1].toFixed(1)})) / 22.0), 0.0, 1.0);
        float lk = uReveal * smoothstep(0.0, 0.5, lag);
        col = mix(col, cLagoon * (0.55 + 0.25 * w), lk * 0.45);
        float ring = sin(depth * 4.0 - uTime * 2.2 + hash(floor(q / 4.5)) * 6.28);
        float f = smoothstep(1.4, 0.15, depth) * (0.55 + 0.45 * ring) * inside;
        float spark = step(0.988, hash(q * 1.3 + floor(uTime * 2.0))) * (1.0 - far);
        col = mix(col, cFoam, clamp(f * 0.85 + spark * 0.55, 0.0, 1.0));
        float a = mix(0.5, 0.88, smoothstep(0.0, 9.0, depth));
        a = mix(a, 0.42, lk);
        a = max(a, f * 0.9);
        a = mix(a, 1.0, max(1.0 - inside, smoothstep(16.0, 21.0, depth)));
        col = mix(col, cHaze, smoothstep(420.0, 1250.0, dist));
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(2600, 2200), mat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(120, 0, -380);
  sea.renderOrder = 2;
  sea.castShadow = false;
  sea.receiveShadow = false;

  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uTime: uni.uTime, cA: { value: lin(0x3ab8c8) }, cB: { value: lin(0x8af0e8) }, cF: { value: lin(0xffffff) } },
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
      uniform vec3 cA, cB, cF;
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 q = floor(vW.xz) ;
        float d = length(vW.xz - vec2(${POOL.x.toFixed(1)}, ${POOL.z.toFixed(1)}));
        float w = sin(d * 1.3 - uTime * 2.5) * 0.5 + 0.5;
        vec3 col = mix(cA, cB, w * 0.5 + 0.2);
        col = mix(col, cF, step(0.97, hash(q + floor(uTime * 2.0))) * 0.7);
        gl_FragColor = vec4(col, 0.62);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(POOL.r + 1.5, 18), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.scale.set(1, 1 / 1.2, 1);
  pool.position.set(POOL.x, 2.6, POOL.z);
  pool.receiveShadow = false;
  pool.renderOrder = 3;

  return {
    sea, pool, uni,
    update(t, level, reveal) {
      uni.uTime.value = t;
      uni.uReveal.value = reveal;
      sea.position.y = level;
    },
  };
}
