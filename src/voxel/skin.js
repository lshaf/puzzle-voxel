import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function skinMerge(root, skip = []) {
  const groups = new Map(), allBones = [], meshes = [];
  const found = [];
  root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !skip.includes(o) && !skip.includes(o.parent)) found.push(o);
  });
  for (const mesh of found) {
    if (!groups.has(mesh.material)) groups.set(mesh.material, []);
    groups.get(mesh.material).push(mesh);
  }
  for (const [material, list] of groups) {
    list.sort((a, b) => a.renderOrder - b.renderOrder);
    const bones = [], geos = [];
    list.forEach((mesh, i) => {
      const bone = new THREE.Bone(), geo = mesh.geometry.clone();
      bone.position.copy(mesh.position);
      bone.quaternion.copy(mesh.quaternion);
      bone.scale.copy(mesh.scale);
      const fx = mesh.scale.x < 0 ? -1 : 1, fy = mesh.scale.y < 0 ? -1 : 1, fz = mesh.scale.z < 0 ? -1 : 1;
      if (fx * fy * fz < 0 || fx < 0 || fy < 0 || fz < 0) {
        geo.scale(fx, fy, fz);
        bone.scale.set(bone.scale.x * fx, bone.scale.y * fy, bone.scale.z * fz);
        if (fx * fy * fz < 0) {
          const idx = geo.index.array;
          for (let k = 0; k < idx.length; k += 3) {
            const t = idx[k + 1];
            idx[k + 1] = idx[k + 2];
            idx[k + 2] = t;
          }
        }
      }
      bone.userData.base = bone.scale.clone();
      mesh.parent.add(bone);
      mesh.removeFromParent();
      const n = geo.attributes.position.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      for (let k = 0; k < n; k++) {
        si[k * 4] = i;
        sw[k * 4] = 1;
      }
      geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4));
      geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
      bones.push(bone);
      geos.push(geo);
    });
    const sm = new THREE.SkinnedMesh(mergeGeometries(geos), material);
    geos.forEach((g) => g.dispose());
    sm.castShadow = list.some((m) => m.castShadow);
    sm.receiveShadow = list.some((m) => m.receiveShadow);
    sm.renderOrder = list[list.length - 1].renderOrder;
    sm.frustumCulled = false;
    sm.bind(new THREE.Skeleton(bones, bones.map(() => new THREE.Matrix4())), new THREE.Matrix4());
    root.add(sm);
    meshes.push(sm);
    allBones.push(...bones);
  }
  const sync = () => {
    for (const b of allBones) {
      let on = true;
      for (let o = b.parent; o && o !== root; o = o.parent)
        if (!o.visible) {
          on = false;
          break;
        }
      if (on) b.scale.copy(b.userData.base);
      else b.scale.setScalar(0);
    }
  };
  sync();
  return { meshes, sync };
}
