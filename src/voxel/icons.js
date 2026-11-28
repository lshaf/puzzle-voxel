import * as THREE from "three";
import { VoxelModel } from "./mesher.js";
import { ART } from "../game/glyphs.js";

const DEPTH = { glow: 2, lock: 2, menu: 2, hand: 2, star: 2, gust: 2, bubble: 2, grow: 3, song: 2, shrink: 2 };

export function renderIcons(names, size = 128) {
  const out = {};
  let r;
  try {
    r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  } catch {
    return out;
  }
  r.setPixelRatio(1);
  r.setSize(size, size);
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a2a5a, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-3, 5, 6);
  scene.add(sun);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  for (const name of names) {
    const a = ART[name];
    if (!a) continue;
    const h = a.rows.length, w = Math.max(...a.rows.map((row) => row.length)), d = DEPTH[name] ?? 3;
    const m = new VoxelModel(1);
    a.rows.forEach((row, y) => [...row].forEach((ch, x) => {
      const c = a.pal[ch];
      if (c) for (let z = 0; z < d; z++) m.set(x, h - 1 - y, z, c);
    }));
    const mesh = new THREE.Mesh(m.geometry(0.1), mat);
    mesh.position.set(-w / 2, -h / 2, -d / 2);
    const g = new THREE.Group();
    g.add(mesh);
    g.rotation.set(0.32, -0.55, 0);
    scene.add(g);
    const box = new THREE.Box3().setFromObject(g), s = new THREE.Vector3(), c = new THREE.Vector3();
    box.getSize(s);
    box.getCenter(c);
    const half = Math.max(s.x, s.y) / 2 + 0.3;
    Object.assign(cam, { left: -half, right: half, top: half, bottom: -half });
    cam.position.set(c.x, c.y, 40);
    cam.lookAt(c.x, c.y, 0);
    cam.updateProjectionMatrix();
    r.render(scene, cam);
    out[name] = r.domElement.toDataURL("image/png");
    scene.remove(g);
    mesh.geometry.dispose();
  }
  mat.dispose();
  r.dispose();
  r.forceContextLoss();
  return out;
}
