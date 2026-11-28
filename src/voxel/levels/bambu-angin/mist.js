import * as THREE from "three";

export const mistTime = { value: 0 };

export function mistMaterial({ opacity = 0.5, soft = 1, breathe = 0.08 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: mistTime, uOpacity: { value: opacity }, uSoft: { value: soft }, uBreathe: { value: breathe }, uFade: { value: 1 } },
    vertexShader: `
      uniform float uTime, uBreathe;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vSeed;
      void main() {
        vec4 c = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float s = length((modelMatrix * instanceMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
        vSeed = fract(sin(dot(c.xz, vec2(12.9898, 78.233))) * 43758.5453);
        s *= 1.0 + sin(uTime * (0.35 + vSeed * 0.4) + vSeed * 40.0) * uBreathe;
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 w = c.xyz + (right * position.x + up * position.y) * s;
        w.y += sin(uTime * 0.5 + vSeed * 20.0) * s * 0.03;
        vUv = uv;
        vCol = instanceColor;
        gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity, uSoft, uTime, uFade;
      varying vec2 vUv;
      varying vec3 vCol;
      varying float vSeed;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        float a = atan(p.y, p.x);
        float lump = 0.82 + 0.1 * sin(a * 3.0 + vSeed * 9.0 + uTime * 0.2) + 0.08 * sin(a * 5.0 - vSeed * 4.0);
        float r = length(p) / lump;
        float m = smoothstep(1.0, 1.0 - 0.85 * uSoft, r);
        m *= m;
        if (m < 0.003) discard;
        vec3 col = vCol * (0.92 + 0.12 * (1.0 - r)) + vec3(0.06) * smoothstep(0.2, -0.6, p.y);
        gl_FragColor = vec4(col, m * uOpacity * uFade);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
}

const plane = new THREE.PlaneGeometry(1, 1);

export function mistPuffs(list, mat) {
  const mesh = new THREE.InstancedMesh(plane, mat, Math.max(1, list.length));
  const o = new THREE.Object3D(), c = new THREE.Color();
  list.forEach(([x, y, z, s, hex], i) => {
    o.position.set(x, y, z);
    o.scale.setScalar(s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
    mesh.setColorAt(i, c.setHex(hex));
  });
  mesh.count = list.length;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 3;
  return mesh;
}
