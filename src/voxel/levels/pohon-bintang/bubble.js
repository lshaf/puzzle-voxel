import * as THREE from "three";

export const bubbleTime = { value: 0 };
const geo = new THREE.IcosahedronGeometry(1, 3);
let mat = null;

function material() {
  if (mat) return mat;
  mat = new THREE.ShaderMaterial({
    uniforms: { uTime: bubbleTime },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 p = position;
        p *= 1.0 + sin(uTime * 3.1 + p.y * 3.0) * 0.025 + sin(uTime * 2.3 + p.x * 4.0) * 0.02;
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
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + f * 2.4 + vP.y * 0.8 + uTime * 0.25));
        vec3 col = mix(vec3(1.0, 0.95, 0.85), iri, 0.5) * (0.22 + rim * 1.25);
        float spot = smoothstep(0.86, 0.95, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.65))));
        col += vec3(1.0) * spot * 1.5;
        gl_FragColor = vec4(col, clamp(0.07 + rim * 0.7 + spot * 0.9, 0.0, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  return mat;
}

export function makeBubble(radius) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(geo, material());
  shell.scale.setScalar(radius);
  shell.renderOrder = 6;
  group.add(shell);
  group.visible = false;
  return { group, shell, radius, on: 0, x: 0, y: 0, z: 0 };
}
