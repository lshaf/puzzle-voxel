import * as THREE from "three";

export function waterMaterial() {
  const lights = [], colors = [];
  for (let i = 0; i < 5; i++) {
    lights.push(new THREE.Vector4(0, 0, 0, 20));
    colors.push(new THREE.Color(0xffe08a));
  }
  const uniforms = {
    uTime: { value: 0 },
    uL: { value: lights },
    uLC: { value: colors },
    uMoon: { value: 0.5 },
    uMoonX: { value: 168 },
    uNight: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 color;
      varying vec3 vC;
      varying vec3 vW;
      void main() {
        vC = color;
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime, uMoon, uMoonX, uNight;
      uniform vec4 uL[5];
      uniform vec3 uLC[5];
      varying vec3 vC;
      varying vec3 vW;
      void main() {
        float sh = vC.r, side = vC.g;
        vec2 p = vW.xz;
        float n = sin(p.x * 0.21 + uTime * 0.9) * sin(p.y * 0.17 - uTime * 0.7) + sin((p.x + p.y) * 0.11 + uTime * 0.5) * 0.6;
        float n2 = sin(p.x * 0.53 - uTime * 1.3 + p.y * 0.12) * sin(p.y * 0.47 + uTime * 1.1);
        vec3 deep = mix(vec3(0.035, 0.11, 0.16), vec3(0.02, 0.06, 0.12), uNight);
        vec3 shal = mix(vec3(0.15, 0.33, 0.31), vec3(0.09, 0.2, 0.22), uNight);
        vec3 col = mix(deep, shal, sh);
        vec3 V = normalize(cameraPosition - vW);
        float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 2.5);
        col = mix(col, mix(vec3(0.5, 0.32, 0.5), vec3(0.2, 0.18, 0.4), uNight), fres * 0.55 + 0.1);
        float sp = smoothstep(0.55, 1.0, n * 0.35 + n2 * 0.35 + 0.3);
        col += vec3(0.95, 0.72, 0.62) * sp * 0.07 * (1.0 - sh * 0.5);
        float streak = exp(-pow((p.x - uMoonX) / 9.0, 2.0)) * smoothstep(0.1, 0.9, n2 * 0.5 + 0.5) * (1.0 - sh) * smoothstep(110.0, 20.0, p.y);
        col += vec3(0.85, 0.9, 1.0) * streak * 0.22 * uMoon;
        for (int i = 0; i < 5; i++) {
          vec2 d = p - uL[i].xy;
          float k = exp(-dot(d, d) / (uL[i].w * uL[i].w));
          col += uLC[i] * uL[i].z * k * (0.82 + 0.18 * n2);
        }
        col += vec3(0.22, 0.28, 0.22) * smoothstep(0.9, 1.0, sh) * (0.5 + 0.5 * sin(uTime * 1.6 + p.x * 0.31 + p.y * 0.23)) * 0.35;
        float a = mix(0.88, 0.5, sh);
        if (side > 0.5) {
          col = mix(deep, shal, 0.4) * 0.9 + vec3(0.02, 0.05, 0.06) * (0.5 + 0.5 * n);
          a = 0.8;
        }
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  return { mat, uniforms };
}

let bubbleMat = null;
export const bubbleTime = { value: 0 };

export function bubbleMaterial() {
  if (bubbleMat) return bubbleMat;
  bubbleMat = new THREE.ShaderMaterial({
    uniforms: { uTime: bubbleTime },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 p = position;
        p *= 1.0 + sin(uTime * 3.1 + p.y * 3.0) * 0.025 + sin(uTime * 2.3 + p.x * 4.0) * 0.02;
        mat4 mm = modelMatrix;
        #ifdef USE_INSTANCING
          mm = modelMatrix * instanceMatrix;
        #endif
        vec4 wp = mm * vec4(p, 1.0);
        vN = normalize(mat3(mm) * normal);
        vV = normalize(cameraPosition - wp.xyz);
        vP = p;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vN, vV, vP;
      void main() {
        vec3 n = normalize(vN);
        float f = 1.0 - abs(dot(n, vV));
        float rim = pow(f, 2.2);
        float h = f * 2.4 + vP.y * 0.8 + uTime * 0.25;
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + h));
        vec3 col = mix(vec3(1.0), iri, 0.55) * (0.25 + rim * 1.3);
        float spot = smoothstep(0.86, 0.95, dot(n, normalize(vec3(-0.45, 0.6, 0.65))));
        col += vec3(1.0) * spot * 1.6;
        float a = clamp(0.06 + rim * 0.7 + spot * 0.9, 0.0, 0.95);
        gl_FragColor = vec4(col, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  return bubbleMat;
}
