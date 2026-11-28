import * as THREE from "three";
import { DOME, P } from "./layout.js";
import { seaTime, seaLift } from "./sea.js";

export function buildDome() {
  const geo = new THREE.SphereGeometry(1, 56, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: seaTime, uLift: seaLift, uDome: { value: new THREE.Vector3(DOME.r, DOME.h, 0) }, uRipple: { value: new THREE.Vector4(P.GATE[0], P.GATE[1], 0, 0) } },
    vertexShader: `
      uniform vec3 uDome;
      varying vec3 vN, vV, vW;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vN = normalize(vec3(position.x / uDome.x, position.y / uDome.y, position.z / uDome.x));
        vV = normalize(cameraPosition - wp.xyz);
        vW = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime, uLift;
      uniform vec4 uRipple;
      varying vec3 vN, vV, vW;
      void main() {
        vec3 n = normalize(vN);
        float f = 1.0 - abs(dot(n, vV));
        float rim = pow(f, 3.0);
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + f * 1.6 + vW.y * 0.02 + uTime * 0.04));
        float band = pow(max(0.0, sin(vW.y * 0.35 - uTime * 0.9 + sin(vW.x * 0.08 + uTime * 0.3) * 2.0)), 18.0);
        float spot = smoothstep(0.988, 0.997, dot(n, normalize(vec3(-0.35, 0.75, 0.55))));
        float base = smoothstep(3.0, 0.0, vW.y);
        float rd = length(vW.xz - uRipple.xy);
        float ring = uRipple.z * exp(-abs(rd - uRipple.w) * 0.35) * smoothstep(60.0, 0.0, rd);
        vec3 col = mix(vec3(0.7, 0.95, 1.0), iri, 0.4) * (0.2 + rim * 0.5) + vec3(0.6, 0.85, 0.9) * band * 0.1;
        col += vec3(0.55, 0.62, 0.65) * spot + vec3(0.45, 0.7, 0.75) * (base * 0.3 + ring * 0.4);
        col = min(col * (1.0 + uLift * 0.15), vec3(0.8));
        float a = 0.02 + rim * 0.32 + band * 0.03 + spot * 0.3 + base * 0.15 + ring * 0.3;
        gl_FragColor = vec4(col, clamp(a, 0.0, 0.45));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.set(DOME.r, DOME.h, DOME.r);
  mesh.position.set(DOME.x, 0, DOME.z);
  mesh.renderOrder = 5;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  const ripple = mat.uniforms.uRipple.value;
  function update(dt) {
    if (ripple.z > 0) {
      ripple.w += dt * 40;
      ripple.z = Math.max(0, ripple.z - dt * 0.7);
    }
  }
  function poke(x, z, k = 1) {
    ripple.x = x;
    ripple.y = z;
    ripple.z = k;
    ripple.w = 0;
  }
  return { mesh, update, poke };
}
