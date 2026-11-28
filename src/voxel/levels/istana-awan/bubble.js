import * as THREE from "three";
import { mistTime } from "./mist.js";

const geo = new THREE.IcosahedronGeometry(1, 3);
let mat = null;

export function bubbleMaterial() {
  if (mat) return mat;
  mat = new THREE.ShaderMaterial({
    uniforms: { uTime: mistTime },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 p = position;
        float w = sin(uTime * 3.1 + p.y * 3.0) * 0.025 + sin(uTime * 2.3 + p.x * 4.0) * 0.02;
        p *= 1.0 + w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), vV));
        float rim = pow(f, 2.2);
        float h = f * 2.4 + vP.y * 0.8 + uTime * 0.25;
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + h));
        vec3 col = mix(vec3(1.0), iri, 0.55) * (0.25 + rim * 1.3);
        vec3 l = normalize(vec3(-0.5, 0.7, 0.5));
        float spec = pow(max(dot(reflect(-l, normalize(vN)), vV), 0.0), 40.0);
        float spot = smoothstep(0.86, 0.95, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.65))));
        col += vec3(1.0) * (spec * 1.4 + spot * 1.6);
        float a = clamp(0.08 + rim * 0.7 + spec + spot * 0.9, 0.0, 0.95);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  return mat;
}

export function makeBubble(radius) {
  const g = new THREE.Group();
  const shell = new THREE.Mesh(geo, bubbleMaterial());
  shell.scale.setScalar(radius);
  shell.renderOrder = 6;
  shell.castShadow = false;
  shell.receiveShadow = false;
  g.add(shell);
  g.visible = false;
  return { group: g, shell, radius, pos: new THREE.Vector3(), on: 0 };
}
