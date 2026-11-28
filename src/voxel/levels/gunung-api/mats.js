import * as THREE from "three";

export const U = {
  uTime: { value: 0 },
  uHot: { value: 1 },
  uCool: { value: new THREE.Vector4(90, 133, 0, 0) },
  uCool2: { value: new THREE.Vector4(322, 132, 0, 0) },
};

const NOISE = `
float lh21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float lvn(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(lh21(i), lh21(i + vec2(1.0, 0.0)), f.x), mix(lh21(i + vec2(0.0, 1.0)), lh21(i + vec2(1.0, 1.0)), f.x), f.y);
}
float lfbm(vec2 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) { s += a * lvn(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return s / 0.875;
}
`;

export function lavaMaterial() {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = NOISE + "uniform float uTime;\nuniform float uHot;\nuniform vec4 uCool;\nuniform vec4 uCool2;\nvarying vec3 vWp;\n" + sh.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      vec3 q3 = floor(vWp + 0.5);
      float slope = smoothstep(0.5, 4.0, vWp.y);
      vec2 p = mix(vec2(q3.x * 0.055, q3.z * 0.075), vec2(q3.x * 0.08 + q3.z * 0.03, q3.y * 0.07), slope);
      vec2 dir = mix(vec2(clamp((190.0 - q3.x) / 30.0, -1.0, 1.0), 0.0), vec2(0.0, 1.0), slope);
      vec2 wq = vec2(lfbm(p * 1.3 + vec2(3.1, uTime * 0.015)), lfbm(p * 1.3 + vec2(8.7, 1.9 - uTime * 0.012)));
      vec2 pw = p + wq * 1.6;
      float ph = fract(uTime * 0.11), ph2 = fract(uTime * 0.11 + 0.5), bw = abs(1.0 - 2.0 * ph);
      vec2 pa = pw + dir * ph * 0.45, pb = pw + dir * ph2 * 0.45 + vec2(4.7, 2.3);
      float f = mix(lfbm(pb), lfbm(pa), bw);
      float g = mix(lfbm(pb * 2.4 + 5.3), lfbm(pa * 2.4 + 5.3), bw);
      float dens = smoothstep(0.3, 0.72, lfbm(p * 0.45 + 11.0));
      float plate = smoothstep(0.5, 0.64, f);
      float crack = 1.0 - smoothstep(0.0, 0.025 + 0.05 * g * dens, abs(f - 0.52));
      float pool = 1.0 - smoothstep(0.2, 0.34, f + (1.0 - dens) * 0.08);
      float heat = clamp(crack * (0.45 + 0.55 * dens) + pool * (0.55 + 0.45 * g), 0.0, 1.0);
      float flick = 0.88 + 0.12 * lvn(p * 3.0 + uTime * 0.5);
      float c1 = uCool.w * (1.0 - smoothstep(uCool.z * 0.6, uCool.z, length(vWp.xz - uCool.xy)));
      float c2 = uCool2.w * (1.0 - smoothstep(uCool2.z * 0.5, uCool2.z, length(vWp.xz - uCool2.xy)));
      float tint = clamp(diffuseColor.g * 1.6, 0.0, 1.0);
      vec3 base = mix(vec3(0.32, 0.065, 0.03), vec3(0.54, 0.16, 0.05), g) * (0.8 + 0.2 * tint);
      base = mix(base, vec3(0.12, 0.055, 0.065), plate * 0.75);
      vec3 hotC = mix(vec3(1.1, 0.36, 0.06), vec3(1.38, 0.8, 0.2), heat * heat) * flick * min(uHot, 1.2);
      vec3 col = mix(base, hotC, heat * (1.0 - c1 * 0.9));
      diffuseColor.rgb = mix(col, vec3(0.1, 0.05, 0.06), clamp(c1 * 0.6 + c2 * 0.25, 0.0, 1.0));`,
    );
  };
  m.customProgramCacheKey = () => "gunung-lava2";
  return m;
}

export function poolMaterial() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x1a5a66 });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <project_vertex>", "#include <project_vertex>\nvWp = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = "uniform float uTime;\nvarying vec3 vWp;\n" + sh.fragmentShader.replace(
      "#include <color_fragment>",
      `#include <color_fragment>
      float rp = sin(length(vWp.xz - vec2(62.0, 202.0)) * 0.9 - uTime * 2.2) * 0.5 + 0.5;
      diffuseColor.rgb *= 0.92 + rp * 0.22;`,
    );
  };
  m.customProgramCacheKey = () => "gunung-pool";
  return m;
}

export function bubbleMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: U.uTime },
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
        vec3 col = mix(vec3(1.0), iri, 0.55) * (0.25 + rim * 1.3);
        float spot = smoothstep(0.86, 0.95, dot(normalize(vN), normalize(vec3(-0.45, 0.6, 0.65))));
        col += vec3(1.0) * spot * 1.6;
        gl_FragColor = vec4(col, clamp(0.08 + rim * 0.7 + spot * 0.9, 0.0, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
}
