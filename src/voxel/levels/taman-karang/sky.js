import * as THREE from "three";
import { Vox } from "./vox.js";
import { SUN, DOME } from "./layout.js";
import { seaTime, seaLift, facing } from "./sea.js";

const lin = (h) => new THREE.Color(h);

function backdrop() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: seaTime, uLift: seaLift, cTop: { value: lin(0x7ae0f0) }, cMid: { value: lin(0x1e8aa8) }, cLow: { value: lin(0x0c4a6a) }, cDeep: { value: lin(0x061a34) } },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uLift;
      uniform vec3 cTop, cMid, cLow, cDeep;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float v = d.y;
        vec3 col = mix(cDeep, cLow, smoothstep(-0.55, -0.12, v));
        col = mix(col, cMid, smoothstep(-0.14, 0.12, v));
        col = mix(col, cTop, smoothstep(0.1, 0.55, v));
        vec2 q = d.xz / max(abs(d.y), 0.08) * 3.0;
        float w = sin(q.x * 2.1 + uTime * 0.6 + sin(q.y * 1.7 + uTime * 0.4) * 1.4) * sin(q.y * 2.4 - uTime * 0.5);
        col += vec3(0.5, 0.9, 1.0) * pow(1.0 - abs(w), 8.0) * smoothstep(0.15, 0.6, v) * 0.35;
        float beam = pow(max(0.0, sin(d.x * 9.0 + uTime * 0.12) * sin(d.x * 4.0 - d.z * 3.0)), 6.0) * smoothstep(-0.25, 0.2, v) * (1.0 - smoothstep(0.2, 0.6, v));
        col += vec3(0.3, 0.6, 0.7) * beam * 0.35;
        col *= 1.0 + uLift * 0.18;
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
  const m = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 14), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

function rays() {
  const d = new THREE.Vector3(...SUN).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  const spots = [[34, 84, 12, 150], [118, 30, 16, 160], [176, 112, 12, 150], [214, 58, 14, 150], [74, 146, 10, 130], [150, 76, 9, 150], [10, 30, 10, 140]];
  const pos = [], col = [], idx = [];
  spots.forEach(([x, z, w, L], s) => {
    const g = new THREE.BoxGeometry(w, L, w * 0.35);
    g.translate(0, L / 2, 0);
    g.applyQuaternion(q);
    g.translate(x, -4, z);
    const p = g.attributes.position.array, base = pos.length / 3;
    for (let i = 0; i < p.length; i += 3) {
      pos.push(p[i], p[i + 1], p[i + 2]);
      col.push(Math.min(1, Math.max(0, (p[i + 1] + 4) / (L * d.y))), s / spots.length, 0);
    }
    for (const i of g.index.array) idx.push(base + i);
    g.dispose();
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: seaTime, uLift: seaLift },
    vertexShader: `
      attribute vec3 color;
      varying vec3 vC;
      void main() {
        vC = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uLift;
      varying vec3 vC;
      void main() {
        float u = vC.x;
        float a = smoothstep(0.0, 0.3, u) * (1.0 - smoothstep(0.75, 1.0, u));
        a *= 0.5 + 0.5 * sin(uTime * 0.5 + vC.y * 19.0) * sin(uTime * 0.23 + vC.y * 7.0);
        gl_FragColor = vec4(vec3(0.55, 0.92, 1.0) * a * (0.085 + uLift * 0.05), 1.0);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 4;
  m.frustumCulled = false;
  return { mesh: m, spots, dir: d };
}

function manta() {
  const v = new Vox(1.6);
  for (let i = -6; i <= 6; i++)
    for (let k = -12; k <= 12; k++) {
      const span = 12 - Math.abs(i) * 1.4 - Math.max(0, i) * 0.8;
      if (Math.abs(k) > span) continue;
      v.set(i, Math.abs(k) > 8 ? 1 : 0, k, Math.abs(k) > span - 1.5 ? 0x1a3a5a : 0x24506e);
    }
  for (let i = 7; i <= 15; i++) v.set(-i, 0, 0, 0x1a3a5a);
  v.set(7, 0, -2, 0x2e6080);
  v.set(7, 0, 2, 0x2e6080);
  const m = new THREE.Mesh(facing(v.geometry(0.02), 0, 0, 0, true), new THREE.MeshLambertMaterial({ vertexColors: true }));
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

export function addSky(scene) {
  scene.background = lin(0x0c4a6a);
  scene.fog = new THREE.Fog(0x0e5a7c, 400, 980);
  const back = backdrop(), ray = rays(), ray2 = manta();
  scene.add(back, ray.mesh, ray2);
  let a = 0;
  function update(dt, t) {
    a += dt * 0.035;
    const x = 120 + Math.cos(a) * 300, z = -110 + Math.sin(a) * 70;
    ray2.position.set(x, 36 + Math.sin(a * 3) * 8, z);
    ray2.rotation.set(Math.sin(t * 1.3) * 0.1, Math.atan2(-Math.cos(a) * 70, -Math.sin(a) * 300), Math.sin(t * 0.7) * 0.15);
  }
  return { update, rays: ray, dome: DOME };
}
