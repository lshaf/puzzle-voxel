import * as THREE from "three";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const LAYERS = [5, 6];

const shader = {
  uniforms: {
    tDiffuse: { value: null },
    tMask: { value: null },
    texel: { value: new THREE.Vector2() },
    colA: { value: new THREE.Color() },
    colB: { value: new THREE.Color() },
    strA: { value: 1 },
    strB: { value: 1 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse, tMask;
    uniform vec2 texel;
    uniform vec3 colA, colB;
    uniform float strA, strB;
    varying vec2 vUv;
    vec2 S(vec2 uv) { return min(texture2D(tMask, uv).rg, vec2(1.0)); }
    void main() {
      vec4 base = texture2D(tDiffuse, vUv);
      vec2 c = S(vUv);
      vec2 near = vec2(0.0), far = vec2(0.0);
      for (int i = 0; i < 12; i++) {
        float a = float(i) * 0.5236;
        vec2 d = vec2(cos(a), sin(a)) * texel;
        near = max(near, S(vUv + d * 1.6));
        far += S(vUv + d * 4.0);
      }
      vec2 edge = clamp(near - c, 0.0, 1.0) + clamp(far / 12.0 - c, 0.0, 1.0) * 0.7;
      gl_FragColor = vec4(base.rgb + colA * edge.r * strA + colB * edge.g * strB, base.a);
    }
  `,
};

export class GlowOutlinePass extends Pass {
  constructor(scene, camera, { colorA = 0xbffcff, colorB = 0xffd27a } = {}) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.groups = [[], []];
    this.tagged = [new Set(), new Set()];
    this.dirty = [false, false];
    this.mask = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
    this.maskMats = [0xff0000, 0x00ff00].map((c) => new THREE.MeshBasicMaterial({ color: c, depthTest: false, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, transparent: true }));
    this.material = new THREE.ShaderMaterial({ ...shader, uniforms: THREE.UniformsUtils.clone(shader.uniforms) });
    this.material.uniforms.colA.value.set(colorA);
    this.material.uniforms.colB.value.set(colorB);
    this.quad = new FullScreenQuad(this.material);
    this.pulse = 1.6;
  }

  set(i, objects) {
    const g = this.groups[i];
    if (g.length === objects.length && g.every((o, k) => o === objects[k])) return;
    this.groups[i] = objects;
    this.dirty[i] = true;
  }

  retag(i) {
    const layer = LAYERS[i], next = new Set();
    for (const root of this.groups[i]) root.traverse((o) => o.isMesh && next.add(o));
    for (const o of this.tagged[i]) if (!next.has(o)) o.layers.disable(layer);
    for (const o of next) o.layers.enable(layer);
    this.tagged[i] = next;
  }

  setSize(w, h) {
    const mw = Math.max(1, Math.round(w / 2)), mh = Math.max(1, Math.round(h / 2));
    this.mask.setSize(mw, mh);
    this.material.uniforms.texel.value.set(1 / mw, 1 / mh);
  }

  render(renderer, writeBuffer, readBuffer) {
    const { scene, camera } = this;
    const bg = scene.background, ov = scene.overrideMaterial, fog = scene.fog, mask = camera.layers.mask;
    const auto = renderer.autoClear, shadow = renderer.shadowMap.autoUpdate, clear = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
    scene.background = null;
    scene.fog = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(this.mask);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.autoClear = false;
    for (let i = 0; i < 2; i++) {
      if (this.dirty[i]) {
        this.retag(i);
        this.dirty[i] = false;
      }
      if (!this.tagged[i].size) continue;
      camera.layers.set(LAYERS[i]);
      scene.overrideMaterial = this.maskMats[i];
      renderer.render(scene, camera);
    }
    camera.layers.mask = mask;
    scene.overrideMaterial = ov;
    scene.background = bg;
    scene.fog = fog;
    renderer.shadowMap.autoUpdate = shadow;
    renderer.autoClear = auto;
    renderer.setClearColor(clear, alpha);
    const u = this.material.uniforms, t = performance.now() / 1000;
    u.tDiffuse.value = readBuffer.texture;
    u.tMask.value = this.mask.texture;
    u.strA.value = 1.6;
    u.strB.value = 1.3 + 0.7 * Math.sin((t * Math.PI * 2) / this.pulse);
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.quad.render(renderer);
  }

  dispose() {
    this.mask.dispose();
    this.material.dispose();
    this.maskMats.forEach((m) => m.dispose());
    this.quad.dispose();
  }
}
