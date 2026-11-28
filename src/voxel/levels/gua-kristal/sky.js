import * as THREE from "three";
import { TAIL } from "./palette.js";

export function addBackdrop(scene, pos, look) {
  const eye = new THREE.Vector3(...pos), center = new THREE.Vector3(...look).sub(eye).normalize();
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSun: { value: 0 }, uCenter: { value: center } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uSun;
      uniform vec3 uCenter;
      varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main() {
        vec3 d = normalize(vDir);
        float c = max(dot(d, uCenter), 0.0);
        vec3 col = mix(vec3(0.001, 0.002, 0.004), vec3(0.002, 0.008, 0.012), smoothstep(-0.6, 0.2, -d.y));
        col += vec3(0.004, 0.02, 0.028) * pow(c, 6.0);
        col += vec3(0.03, 0.02, 0.05) * pow(c, 18.0);
        col += vec3(0.02, 0.012, 0.004) * pow(c, 10.0) * uSun;
        vec3 q = floor(d * 520.0);
        float h = hash(q);
        float tw = 0.5 + 0.5 * sin(uTime * (0.6 + h * 2.0) + h * 40.0);
        col += step(0.9975, h) * vec3(0.25, 0.7, 0.8) * tw * (0.4 + 0.6 * hash(q + 3.0));
        gl_FragColor = vec4(col, 1.0);
        ${TAIL}
      }
    `,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1500, 32, 16), mat);
  dome.position.copy(eye);
  dome.renderOrder = -10;
  dome.frustumCulled = false;
  scene.add(dome);
  return function update(dt, t, sun) {
    mat.uniforms.uTime.value = t;
    mat.uniforms.uSun.value = sun;
  };
}
