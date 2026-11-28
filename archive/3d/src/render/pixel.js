import * as THREE from "three";
import { PALETTE } from "../room/palette.js";

export const WIDTH = 480;
export const HEIGHT = 270;

const vert = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0.0, 1.0);
}`;

const frag = `
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec3 palette[${PALETTE.length}];
uniform vec2 texel;
uniform vec3 ink;
uniform float depthRange;
uniform float edgeCm;
varying vec2 vUv;

vec3 toSRGB(vec3 c) {
  c = clamp(c, 0.0, 1.0);
  return mix(c * 12.92, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
}

vec3 nearest(vec3 c) {
  float best = 1e9;
  vec3 pick = c;
  for (int i = 0; i < ${PALETTE.length}; i++) {
    vec3 d = c - palette[i];
    float e = dot(d * d, vec3(0.30, 0.59, 0.11));
    if (e < best) { best = e; pick = palette[i]; }
  }
  return pick;
}

void main() {
  float d = texture2D(tDepth, vUv).r;
  vec3 c = toSRGB(texture2D(tColor, vUv).rgb);
  float far = 0.0;
  far = max(far, texture2D(tDepth, vUv + vec2(texel.x, 0.0)).r - d);
  far = max(far, texture2D(tDepth, vUv - vec2(texel.x, 0.0)).r - d);
  far = max(far, texture2D(tDepth, vUv + vec2(0.0, texel.y)).r - d);
  far = max(far, texture2D(tDepth, vUv - vec2(0.0, texel.y)).r - d);
  vec3 q = nearest(c);
  if (d < 1.0 && far * depthRange > edgeCm) q = nearest(mix(q, ink, 0.65));
  gl_FragColor = vec4(q, 1.0);
  gl_FragDepth = d;
}`;

export function createPixelRenderer(mount) {
  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(1);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.BasicShadowMap;
  mount.appendChild(renderer.domElement);

  const target = new THREE.WebGLRenderTarget(WIDTH, HEIGHT, {
    type: THREE.HalfFloatType,
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(WIDTH, HEIGHT, THREE.UnsignedIntType),
  });
  target.depthTexture.minFilter = THREE.NearestFilter;
  target.depthTexture.magFilter = THREE.NearestFilter;

  const post = new THREE.ShaderMaterial({
    vertexShader: vert,
    fragmentShader: frag,
    uniforms: {
      tColor: { value: target.texture },
      tDepth: { value: target.depthTexture },
      palette: { value: PALETTE.map((h) => new THREE.Color().setStyle(h, THREE.NoColorSpace)) },
      texel: { value: new THREE.Vector2(1 / WIDTH, 1 / HEIGHT) },
      ink: { value: new THREE.Color().setStyle("#2b1d3a", THREE.NoColorSpace) },
      depthRange: { value: 1 },
      edgeCm: { value: 5 },
    },
    depthTest: true,
    depthWrite: true,
    depthFunc: THREE.AlwaysDepth,
  });
  const quadScene = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), post);
  quad.frustumCulled = false;
  quadScene.add(quad);
  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  function fit() {
    const sx = window.innerWidth / WIDTH, sy = window.innerHeight / HEIGHT;
    const s = Math.min(sx, sy), k = s >= 1 ? Math.floor(s) : s;
    renderer.domElement.style.width = `${WIDTH * k}px`;
    renderer.domElement.style.height = `${HEIGHT * k}px`;
  }
  fit();
  window.addEventListener("resize", fit);

  function render(roomScene, spriteScene, camera) {
    post.uniforms.depthRange.value = camera.far - camera.near;
    renderer.setRenderTarget(target);
    renderer.setClearColor(new THREE.Color().setStyle("#0c0910"), 1);
    renderer.clear();
    renderer.render(roomScene, camera);
    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    renderer.render(quadScene, quadCam);
    renderer.autoClear = false;
    renderer.render(spriteScene, camera);
    renderer.autoClear = true;
  }

  return { renderer, render, canvas: renderer.domElement };
}
