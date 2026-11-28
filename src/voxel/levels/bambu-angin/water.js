import * as THREE from "three";
import { POND, SLOTS, P } from "./layout.js";

const col = (h) => new THREE.Color(h);

export function buildPond() {
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 }, uRough: { value: 1 }, uSlot: { value: 0 }, uGlint: { value: 1 }, uSun: { value: 0 },
      cDeep: { value: col(0x2f8a9a) }, cLit: { value: col(0x72cfd4) }, cFoam: { value: col(0xf0fcfa) }, cSky: { value: col(0xffe8d0) },
      uSlots: { value: SLOTS.map(([x, z]) => new THREE.Vector2(x, z)) },
      uGlintP: { value: new THREE.Vector2(P.BELL_GLINT[0], P.BELL_GLINT[1]) },
      uC: { value: new THREE.Vector2(POND.x, POND.z) }, uR: { value: new THREE.Vector2(POND.rx, POND.rz) },
    },
    vertexShader: `
      varying vec3 vW;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uRough, uSlot, uGlint, uSun;
      uniform vec3 cDeep, cLit, cFoam, cSky;
      uniform vec2 uSlots[3];
      uniform vec2 uGlintP, uC, uR;
      varying vec3 vW;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        vec2 q = floor(vW.xz / 1.0);
        vec2 e = (q - uC) / uR;
        float edge = length(e);
        float sp = 1.0 + uRough * 1.6;
        float w = sin(q.x * 0.32 + uTime * 1.1 * sp) * sin(q.y * 0.45 - uTime * 0.8 * sp);
        w += uRough * 0.6 * sin(q.x * 0.9 - uTime * 3.0) * sin(q.y * 0.8 + uTime * 2.6);
        vec3 c = mix(cDeep, cLit, 0.42 + 0.22 * w + 0.35 * smoothstep(0.55, 1.0, edge));
        c = mix(c, cSky, 0.18 * smoothstep(0.2, 0.9, 0.5 + 0.5 * sin(q.x * 0.05 + q.y * 0.11 + uTime * 0.2)));
        float foam = step(0.94 + 0.03 * (1.0 - uRough), hash(q + floor(uTime * (2.0 + uRough * 3.0))));
        foam += smoothstep(0.92, 1.0, edge) * step(0.5, hash(q + floor(uTime * 1.5)));
        float ring = 0.0;
        for (int i = 0; i < 3; i++) {
          float d = length(q - uSlots[i]);
          ring += uSlot * step(abs(d - 5.0 - 0.8 * sin(uTime * 2.0 + float(i))), 0.5);
        }
        float gd = length(q - uGlintP);
        float glint = uGlint * (step(gd, 2.2) * (0.5 + 0.5 * sin(uTime * 5.0 + gd)) + step(abs(gd - 3.5 - mod(uTime * 3.0, 4.0)), 0.5) * 0.4);
        c = mix(c, cFoam, min(1.0, foam * 0.7 + ring * 0.45));
        c += vec3(1.0, 0.82, 0.35) * glint;
        c += vec3(1.0, 0.9, 0.7) * uSun * 0.12;
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(POND.rx * 2 + 6, POND.rz * 2 + 6), mat);
  surf.rotation.x = -Math.PI / 2;
  surf.position.set(POND.x, -0.7, POND.z);
  surf.castShadow = false;
  surf.receiveShadow = false;

  return { surf, mat, update(t) { mat.uniforms.uTime.value = t; } };
}
