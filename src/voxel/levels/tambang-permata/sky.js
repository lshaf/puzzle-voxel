import * as THREE from "three";
import { mineTime } from "./shaft.js";
import { buildCavern } from "./cavern.js";

export const skyLift = { value: 0 };

export function addSky(scene, camera) {
  scene.background = new THREE.Color(0x07050c);
  scene.fog = new THREE.Fog(0x0b0814, 430, 980);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: mineTime, uLift: skyLift },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        gl_Position = vec4(p.xy, p.w * 0.999, p.w);
      }
    `,
    fragmentShader: `
      uniform float uTime, uLift;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float v = d.y;
        float az = atan(d.x, d.z);
        vec3 low = vec3(0.045, 0.03, 0.075), top = vec3(0.012, 0.008, 0.022);
        vec3 col = mix(low, top, smoothstep(-0.2, 0.5, v));
        float rock = noise(vec2(az * 8.0, v * 12.0)) * 0.6 + noise(vec2(az * 21.0, v * 34.0)) * 0.4;
        col *= 0.6 + rock * 0.8;
        float hang = noise(vec2(az * 26.0, 0.5));
        float tip = 0.62 - hang * 0.35;
        col *= mix(1.0, 0.45, smoothstep(tip, tip + 0.05, v));
        vec2 g = vec2(az * 46.0, v * 70.0);
        vec2 cell = floor(g), fr = fract(g) - 0.5;
        float h = hash(cell);
        float tw = pow(max(0.0, sin(uTime * (0.8 + h * 2.4) + h * 40.0)), 4.0);
        float star = step(0.965, h) * smoothstep(0.2, 0.0, length(fr)) * tw;
        vec3 hue = 0.55 + 0.45 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + h * 7.0));
        col += hue * star * (0.7 + uLift);
        float blob = smoothstep(0.55, 0.95, noise(vec2(az * 3.0 + 7.0, v * 4.0))) * smoothstep(0.35, -0.05, v);
        col += mix(vec3(0.35, 0.12, 0.45), vec3(0.08, 0.3, 0.4), noise(vec2(az * 2.0, 3.0))) * blob * (0.18 + uLift * 0.25);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    fog: false,
  });
  const back = new THREE.Mesh(new THREE.SphereGeometry(800, 24, 14), mat);
  back.renderOrder = -10;
  back.frustumCulled = false;
  back.position.copy(camera.position);
  const cave = buildCavern();
  scene.add(back, cave.rock, cave.glow, cave.dots);
  function update(t) {
    back.position.copy(camera.position);
    cave.update(t, skyLift.value);
  }
  return { update };
}
