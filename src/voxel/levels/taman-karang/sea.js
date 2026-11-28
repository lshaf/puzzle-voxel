import * as THREE from "three";
import { CAM, DOME } from "./layout.js";

export const seaTime = { value: 0 };
export const seaLift = { value: 0 };
const domeU = { value: new THREE.Vector4(DOME.x, DOME.z, DOME.r, DOME.h) };

export function seaMaterial({ sway = 0, base = 0, emissive = null } = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.shadowSide = THREE.FrontSide;
  if (emissive !== null) m.emissive.setHex(emissive);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = seaTime;
    sh.uniforms.uLift = seaLift;
    sh.uniforms.uDome = domeU;
    const swayCode = sway ? `
      float hh = max(0.0, position.y - ${base.toFixed(1)});
      transformed.x += sin(uTime * 1.15 + position.x * 0.08 + position.z * 0.05) * hh * ${sway.toFixed(3)};
      transformed.z += cos(uTime * 0.85 + position.z * 0.07 + position.x * 0.03) * hh * ${(sway * 0.6).toFixed(3)};` : "";
    sh.vertexShader = "uniform float uTime;\nvarying vec3 vWp;\nvarying float vUp;\n" + sh.vertexShader
      .replace("#include <begin_vertex>", `#include <begin_vertex>${swayCode}`)
      .replace("#include <project_vertex>", `#include <project_vertex>
      vec4 wq = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
      wq = instanceMatrix * wq;
      #endif
      wq = modelMatrix * wq;
      vWp = wq.xyz;
      vUp = normalize(mat3(modelMatrix) * objectNormal).y;`);
    sh.fragmentShader = "uniform float uTime;\nuniform float uLift;\nuniform vec4 uDome;\nvarying vec3 vWp;\nvarying float vUp;\n" + sh.fragmentShader.replace(
      "#include <opaque_fragment>",
      `vec3 dq = vec3((vWp.x - uDome.x) / uDome.z, vWp.y / uDome.w, (vWp.z - uDome.y) / uDome.z);
      float inD = 1.0 - smoothstep(0.97, 1.03, length(dq));
      vec2 cg = floor(vWp.xz * 0.5) * 0.14;
      float ca = sin(cg.x * 2.0 + sin(cg.y * 1.6 + uTime * 0.7) * 1.5 + uTime * 0.5);
      float cb = sin(cg.y * 2.2 + sin(cg.x * 1.4 - uTime * 0.6) * 1.7 - uTime * 0.45);
      float cau = pow(1.0 - abs(ca * cb), 7.0);
      float up = clamp(vUp * 0.8 + 0.2, 0.0, 1.0);
      float deep = smoothstep(-1.0, -38.0, vWp.y);
      outgoingLight += diffuseColor.rgb * vec3(0.55, 0.95, 1.0) * cau * up * (0.6 - inD * 0.32 + uLift * 0.35) * (1.0 - deep);
      vec3 seaC = outgoingLight * vec3(0.7, 0.9, 1.04) + vec3(0.0, 0.016, 0.036);
      outgoingLight = mix(seaC, outgoingLight * (1.0 + uLift * 0.14), inD);
      outgoingLight = mix(outgoingLight, vec3(0.02, 0.1, 0.17), deep * 0.78);
      #include <opaque_fragment>`,
    );
  };
  m.customProgramCacheKey = () => `karang${sway}_${base}`;
  return m;
}

export function facing(geo, ox = 0, oy = 0, oz = 0, keepDown = false) {
  const idx = geo.index.array, nor = geo.attributes.normal.array, pos = geo.attributes.position.array, keep = [];
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i] * 3, nx = nor[a], ny = nor[a + 1], nz = nor[a + 2];
    if (!keepDown && ny < -0.5) continue;
    const dx = CAM[0] - pos[a] - ox, dy = CAM[1] - pos[a + 1] - oy, dz = CAM[2] - pos[a + 2] - oz;
    if (nx * dx + ny * dy + nz * dz < 0) continue;
    keep.push(idx[i], idx[i + 1], idx[i + 2]);
  }
  geo.setIndex(keep);
  return geo;
}

export function mergeGeo(list) {
  let nv = 0, ni = 0;
  for (const { g } of list) {
    nv += g.attributes.position.count;
    ni += g.index.count;
  }
  const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint32Array(ni);
  let ov = 0, oi = 0;
  for (const { g, x = 0, y = 0, z = 0, a = 0 } of list) {
    const p = g.attributes.position.array, n = g.attributes.normal.array, c = g.attributes.color.array, ix = g.index.array, cnt = g.attributes.position.count;
    const ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < cnt; i++) {
      const px = p[i * 3], py = p[i * 3 + 1], pz = p[i * 3 + 2], nx = n[i * 3], nz = n[i * 3 + 2];
      pos[(ov + i) * 3] = x + px * ca + pz * sa;
      pos[(ov + i) * 3 + 1] = y + py;
      pos[(ov + i) * 3 + 2] = z - px * sa + pz * ca;
      nor[(ov + i) * 3] = nx * ca + nz * sa;
      nor[(ov + i) * 3 + 1] = n[i * 3 + 1];
      nor[(ov + i) * 3 + 2] = -nx * sa + nz * ca;
      col[(ov + i) * 3] = c[i * 3];
      col[(ov + i) * 3 + 1] = c[i * 3 + 1];
      col[(ov + i) * 3 + 2] = c[i * 3 + 2];
    }
    for (let i = 0; i < ix.length; i++) idx[oi + i] = ix[i] + ov;
    ov += cnt;
    oi += ix.length;
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeBoundingSphere();
  return g;
}

export function centered(model, jitter = 0.06, ox = 0, oy = 0, oz = 0) {
  const g = model.geometry(jitter);
  g.translate(ox, oy, oz);
  return g;
}
