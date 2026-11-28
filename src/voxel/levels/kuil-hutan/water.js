import * as THREE from "three";
import { POOL, STREAM, P } from "./layout.js";

const lin = (h) => new THREE.Color(h);

export function buildWater() {
  const fallMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, cDeep: { value: lin(0x3aa6c4) }, cMid: { value: lin(0x6ad2e2) }, cFoam: { value: lin(0xf2fdff) } },
    vertexShader: `
      varying vec3 vW;
      varying vec3 vN;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        vN = normal;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 cDeep, cMid, cFoam;
      varying vec3 vW;
      varying vec3 vN;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 cell = floor(vec2(vW.x + vW.z, vW.y) / vec2(1.6, 2.0));
        float speed = 0.9 + hash(vec2(cell.x, 3.0)) * 0.6;
        float s = fract(cell.y * 0.07 + uTime * speed * 0.9 + hash(vec2(cell.x, 9.0)));
        float streak = step(0.72, s);
        float wob = hash(cell + floor(uTime * 8.0));
        vec3 col = mix(cDeep, cMid, 0.45 + 0.4 * hash(vec2(cell.x, 1.0)));
        col = mix(col, cFoam, streak * 0.85 + step(0.93, wob) * 0.3);
        col *= 0.85 + 0.15 * vN.z;
        gl_FragColor = vec4(col * 1.05, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const upper = new THREE.Mesh(new THREE.BoxGeometry(11, 54, 3), fallMat);
  upper.position.set(P.FALL[0], 25.5, P.FALL[1] + 1);
  const lowerX = (STREAM.x0 + STREAM.x1) / 2 + Math.sin(160 * 0.08) * 2;
  const lower = new THREE.Mesh(new THREE.BoxGeometry(STREAM.x1 - STREAM.x0 - 1, 98, 4), fallMat);
  lower.position.set(lowerX, -48.5, 160.2);
  lower.rotation.x = 0.06;

  const poolMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, cDeep: { value: lin(0x2a8aa8) }, cLit: { value: lin(0x6adce6) }, cFoam: { value: lin(0xeefcff) }, uFall: { value: new THREE.Vector2(P.FALL[0], P.FALL[1] + 4) } },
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
      uniform vec3 cDeep, cLit, cFoam;
      uniform vec2 uFall;
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 q = floor(vW.xz / 1.5) * 1.5;
        float inStream = step(${(STREAM.z0 - 2).toFixed(1)}, q.y);
        vec2 flow = mix(vec2(0.0), vec2(0.0, uTime * 9.0), inStream);
        float w = sin((q.x + flow.x) * 0.35 + uTime * 1.3) * sin((q.y - flow.y) * 0.3 - uTime * 0.9);
        float d = length(q - uFall);
        float ring = sin(d * 0.9 - uTime * 4.0) * exp(-d * 0.12);
        vec3 col = mix(cDeep, cLit, 0.5 + 0.35 * w + 0.25 * ring);
        float foam = step(0.6, hash(q + floor(uTime * 3.0))) * exp(-d * 0.25) + step(0.97, hash(q + floor(uTime * 2.0) * 1.7)) * 0.6;
        float edge = step(0.82, fract((q.y - flow.y) * 0.05 + hash(vec2(q.x, 2.0)))) * inStream * 0.35;
        col = mix(col, cFoam, min(1.0, foam + edge));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(32, 120), poolMat);
  surf.rotation.x = -Math.PI / 2;
  surf.position.set(24, -1.5, 98);
  surf.receiveShadow = false;

  for (const m of [upper, lower, surf]) m.castShadow = false;
  function update(t) {
    fallMat.uniforms.uTime.value = t;
    poolMat.uniforms.uTime.value = t;
  }
  return { upper, lower, surf, update, poolCenter: [POOL.x, POOL.z] };
}
