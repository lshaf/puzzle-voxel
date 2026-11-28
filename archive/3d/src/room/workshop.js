import * as THREE from "three";
import { C } from "./palette.js";

export const ROOM = { w: 320, d: 180, h: 180 };

const gradient = (() => {
  const t = new THREE.DataTexture(new Uint8Array([70, 150, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = THREE.NearestFilter;
  t.magFilter = THREE.NearestFilter;
  t.needsUpdate = true;
  return t;
})();

const mats = new Map();
function mat(color, extra) {
  const key = color + (extra ? JSON.stringify(extra) : "");
  if (!mats.has(key)) mats.set(key, new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...extra }));
  return mats.get(key);
}

const unitBox = new THREE.BoxGeometry(1, 1, 1);

function box(parent, [w, h, d], [x, y, z], color, rot) {
  const m = new THREE.Mesh(unitBox, mat(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
  parent.add(m);
  return m;
}

function cyl(parent, r, h, [x, y, z], color, opts = {}) {
  const g = new THREE.CylinderGeometry(opts.rt ?? r, r, h, opts.seg ?? 16, 1, opts.open ?? false);
  const m = new THREE.Mesh(g, opts.material ?? mat(color));
  m.position.set(x, y, z);
  if (opts.rot) m.rotation.set(opts.rot[0] || 0, opts.rot[1] || 0, opts.rot[2] || 0);
  if (opts.scale) m.scale.set(...opts.scale);
  parent.add(m);
  return m;
}

const hitMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
function hitbox(parent, [w, h, d], [x, y, z] = [0, 0, 0]) {
  const m = new THREE.Mesh(unitBox, hitMat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  m.userData.hitbox = true;
  parent.add(m);
  return m;
}

function sphere(parent, r, [x, y, z], color, material) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), material ?? mat(color));
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function wall(width) {
  const g = new THREE.Group();
  box(g, [width, 70, 6], [0, 35, -3], C.woodDark);
  box(g, [width, 110, 6], [0, 125, -3], C.wallpaper);
  box(g, [width, 4, 3], [0, 71, 1.5], C.woodMid);
  box(g, [width, 8, 2], [0, 4, 1], C.woodDeep);
  box(g, [width, 4, 3], [0, 178, 1.5], C.woodDeep);
  for (let x = -width / 2 + 10; x < width / 2 - 4; x += 16) box(g, [3, 104, 0.6], [x, 126, 0.3], C.wallpaperStripe);
  for (let x = -width / 2 + 20; x < width / 2 - 10; x += 40) box(g, [2, 56, 0.6], [x, 36, 0.3], C.woodDeep);
  return g;
}

function floor(room) {
  box(room, [ROOM.w, 3, ROOM.d], [0, -3.5, 0], C.woodDeep);
  const n = 12, s = ROOM.d / n;
  for (let i = 0; i < n; i++) {
    const z = -ROOM.d / 2 + s * (i + 0.5);
    const tone = i % 3 === 0 ? C.wood : i % 3 === 1 ? C.woodMid : C.wood;
    box(room, [ROOM.w, 2, s - 0.8], [0, -1, z], tone);
    for (let x = -140 + ((i * 53) % 90); x < 150; x += 110) box(room, [0.8, 2.2, s - 0.8], [x, -1, z], C.woodDeep);
  }
}

function rug(room) {
  const g = new THREE.Group();
  g.position.set(0, 0, 28);
  cyl(g, 1, 0.8, [0, 0.4, 0], C.rugDeep, { seg: 28, scale: [66, 1, 42] });
  cyl(g, 1, 0.8, [0, 0.6, 0], C.rugEdge, { seg: 28, scale: [61, 1, 38] });
  cyl(g, 1, 0.8, [0, 0.8, 0], C.rug, { seg: 28, scale: [57, 1, 35] });
  cyl(g, 1, 0.8, [0, 1.0, 0], C.rugBright, { seg: 28, scale: [38, 1, 22] });
  cyl(g, 1, 0.8, [0, 1.2, 0], C.rugEdge, { seg: 20, scale: [14, 1, 8] });
  room.add(g);
}

function workbench(room, props) {
  const g = new THREE.Group();
  g.position.set(50, 0, -63);
  box(g, [120, 6, 50], [0, 75, 0], C.woodLight);
  box(g, [120, 1.5, 50], [0, 78.2, 0], C.woodPale);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [6, 72, 6], [sx * 55, 36, sz * 20], C.wood);
  box(g, [110, 3, 44], [0, 20, 0], C.wood);
  box(g, [38, 12, 30], [-20, 66, 10], C.woodMid);
  const drawer = new THREE.Group();
  drawer.position.set(-20, 66, 25.5);
  drawer.userData.tag = "drawer";
  box(drawer, [34, 10, 2], [0, 0, 0], C.woodLight);
  sphere(drawer, 1.4, [0, 0, 1.5], C.brass);
  box(drawer, [30, 1, 22], [0, -4, -12], C.woodDeep);
  for (const x of [-15, 15]) box(drawer, [1, 7, 22], [x, -1, -12], C.woodDark);
  box(drawer, [30, 7, 1], [0, -1, -23], C.woodDark);
  const star = new THREE.Mesh(new THREE.OctahedronGeometry(3.6), new THREE.MeshBasicMaterial({ color: "#ffd27a" }));
  star.position.set(0, 0.5, -8);
  star.userData.tag = "star";
  hitbox(star, [12, 12, 12]);
  drawer.add(star);
  g.add(drawer);
  props.drawer = drawer;
  props.star = star;
  box(g, [30, 6, 18], [10, 23.5, 0], C.rug);
  box(g, [14, 10, 14], [-30, 26.5, -4], C.blue);
  room.add(g);

  const top = 78.9;
  const glass = new THREE.MeshToonMaterial({ color: C.glass, gradientMap: gradient, transparent: true, opacity: 0.38, depthWrite: false });
  const jar = new THREE.Group();
  jar.position.set(15, top, -55);
  jar.userData.tag = "jar";
  cyl(jar, 7, 18, [7, 9, 0], C.glass, { material: glass, seg: 18 });
  const lid = cyl(jar, 7.6, 3, [7, 19.5, 0], C.brass, { seg: 18 });
  const key = new THREE.Group();
  key.position.set(7, 6, 0);
  key.rotation.z = 0.5;
  key.userData.tag = "key";
  box(key, [2, 9, 1.2], [0, 0, 0], C.brass);
  box(key, [5, 5, 1.2], [0, 6, 0], C.brass);
  box(key, [2.4, 2.4, 1.4], [0, 6, 0], C.woodDeep);
  box(key, [3, 1.6, 1.2], [1.6, -3, 0], C.brass);
  box(key, [2.4, 1.6, 1.2], [1.4, -1, 0], C.brass);
  hitbox(key, [12, 18, 10], [0, 2, 0]);
  jar.add(key);
  room.add(jar);
  props.jar = jar;
  props.lid = lid;
  props.key = key;

  const mb = new THREE.Group();
  mb.position.set(58, top, -62);
  box(mb, [22, 10, 15], [0, 5, 0], C.woodDark);
  box(mb, [20, 0.6, 13], [0, 10.1, 0], C.cream);
  const mbLid = new THREE.Group();
  mbLid.position.set(0, 10, -7.5);
  mbLid.rotation.x = -0.75;
  box(mbLid, [22, 2, 15], [0, 1, 7.5], C.woodMid);
  mb.add(mbLid);
  const mbCrank = new THREE.Group();
  mbCrank.position.set(12, 5, 0);
  cyl(mbCrank, 0.8, 6, [0, 0, 0], C.brass, { rot: [0, 0, Math.PI / 2] });
  box(mbCrank, [1.2, 5, 1.2], [3, 2, 0], C.brass);
  sphere(mbCrank, 1.2, [3, 4.5, 0], C.cream);
  mb.add(mbCrank);
  mb.userData.tag = "musicbox";
  room.add(mb);
  props.musicbox = mb;
  props.mbLid = mbLid;
  props.mbCrank = mbCrank;
  const loose = new THREE.Group();
  loose.userData.tag = "crank";
  cyl(loose, 0.9, 8, [0, 0, 0], C.brass, { rot: [0, 0, Math.PI / 2] });
  box(loose, [1.4, 6, 1.4], [4, 2.5, 0], C.brass);
  sphere(loose, 1.6, [4, 6, 0], C.cream);
  hitbox(loose, [18, 14, 18], [2, 2, 0]);
  loose.position.set(-154, 3, 30);
  loose.visible = false;
  room.add(loose);
  props.looseCrank = loose;

  props.notes = {};
  for (const [name, color, pos, ry] of [["red", C.red, [86, top + 4.5, -48], 0.2], ["blue", C.blue, [97, top + 4.5, -50], -0.15], ["green", C.leaf, [91, top + 13.5, -49], 0.5]]) {
    const m = new THREE.Mesh(unitBox, new THREE.MeshToonMaterial({ color, gradientMap: gradient, emissive: "#000000" }));
    m.scale.set(9, 9, 9);
    m.position.set(...pos);
    m.rotation.y = ry;
    m.userData.tag = `note-${name}`;
    room.add(m);
    props.notes[name] = m;
  }

  const lamp = new THREE.Group();
  lamp.position.set(103, top, -76);
  cyl(lamp, 6, 2, [0, 1, 0], C.brassDark);
  box(lamp, [1.6, 30, 1.6], [3, 15, 0], C.brassDark, [0, 0, -0.25]);
  const shade = cyl(lamp, 8, 10, [10, 31, 4], C.brass, { rt: 2.5, open: true, rot: [0.5, 0, 0.6] });
  shade.material = mat(C.brass, { side: THREE.DoubleSide });
  const bulbMat = new THREE.MeshBasicMaterial({ color: C.lamp });
  sphere(lamp, 2.6, [12, 27, 7], C.lamp, bulbMat);
  const light = new THREE.PointLight(C.lampWarm, 1800, 120, 1.8);
  light.position.set(12, 25, 9);
  lamp.add(light);
  room.add(lamp);
}

function wardrobe(room) {
  const g = new THREE.Group();
  g.position.set(-120, 0, -68);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, [5, 5, 5], [sx * 26, 2.5, sz * 16], C.woodDeep);
  box(g, [60, 148, 40], [0, 79, 0], C.woodDark);
  for (const sx of [-1, 1]) {
    box(g, [28, 134, 2], [sx * 14.6, 80, 20.8], C.wood);
    box(g, [20, 54, 0.8], [sx * 14.6, 112, 22.1], C.woodMid);
    box(g, [20, 54, 0.8], [sx * 14.6, 50, 22.1], C.woodMid);
    sphere(g, 1.6, [sx * 2.6, 80, 22.6], C.brass);
  }
  box(g, [66, 6, 44], [0, 156, 0], C.woodMid);
  box(g, [62, 2, 42], [0, 160, 0], C.woodLight);
  cyl(g, 2.6, 4, [-12, 163, -2], "#8e7a8e", { rt: 2.2 });
  cyl(g, 3.2, 1, [10, 161.5, 8], C.rugBright, { seg: 14 });
  room.add(g);
}

function toyChest(room, props) {
  const g = new THREE.Group();
  g.position.set(122, 0, 58);
  g.rotation.y = -0.25;
  box(g, [42, 24, 26], [0, 12, 0], C.wood);
  box(g, [44, 4, 28], [0, 26, 0], C.woodMid);
  for (const sx of [-1, 1]) box(g, [3, 25, 27], [sx * 17, 12.5, 0], C.brassDark);
  box(g, [6, 6, 1], [0, 18, 13.6], C.brass);
  room.add(g);
  sphere(room, 6.5, [88, 6.5, 70], C.red);
  sphere(room, 6.6, [88, 6.5, 70], C.cream).scale.set(0.2, 1, 1);
  const block = new THREE.Group();
  block.position.set(-74, 0, -16);
  block.userData.tag = "block";
  box(block, [14, 14, 14], [0, 7, 0], C.woodPale);
  for (const r of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const face = new THREE.Group();
    face.rotation.y = r;
    box(face, [2, 9, 0.6], [-2.5, 7, 7.1], C.red);
    box(face, [2, 9, 0.6], [2.5, 7, 7.1], C.red);
    box(face, [7, 2, 0.6], [0, 11, 7.1], C.red);
    box(face, [4, 1.6, 0.6], [0, 7.5, 7.1], C.red);
    block.add(face);
  }
  box(block, [14.4, 1, 14.4], [0, 14, 0], C.woodLight);
  room.add(block);
  props.block = block;
  box(room, [10, 10, 10], [-92, 5, 66], C.red, [0, -0.2, 0]);
  const stool = new THREE.Group();
  stool.position.set(62, 0, -12);
  cyl(stool, 13, 4, [0, 44, 0], C.woodLight);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    box(stool, [3, 44, 3], [Math.cos(a) * 8, 22, Math.sin(a) * 8], C.wood, [Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12]);
  }
  stool.userData.tag = "stool";
  props.stool = stool;
  room.add(stool);
}

function backWall(room, anim) {
  const g = wall(ROOM.w + 12);
  g.position.set(0, 0, -ROOM.d / 2);

  const win = new THREE.Group();
  win.position.set(118, 118, 0);
  box(win, [54, 66, 4], [0, 0, 2], C.woodLight);
  const pane = new THREE.MeshBasicMaterial({ color: C.moon });
  const p = new THREE.Mesh(unitBox, pane);
  p.scale.set(46, 58, 1);
  p.position.set(0, 0, 4.2);
  win.add(p);
  box(win, [2.4, 58, 2], [0, 0, 5], C.woodLight);
  box(win, [46, 2.4, 2], [0, 4, 5], C.woodLight);
  const moon = new THREE.Mesh(new THREE.CircleGeometry(5, 16), new THREE.MeshBasicMaterial({ color: "#e0f4ff" }));
  moon.position.set(12, 16, 4.8);
  win.add(moon);
  box(win, [62, 3, 9], [0, -34, 4.5], C.woodMid);
  g.add(win);

  const clock = new THREE.Group();
  clock.position.set(-50, 0, 0);
  box(clock, [26, 30, 12], [0, 140, 6], C.wood);
  box(clock, [20, 3, 14], [-6.5, 159, 6], C.woodDark, [0, 0, 0.62]);
  box(clock, [20, 3, 14], [6.5, 159, 6], C.woodDark, [0, 0, -0.62]);
  box(clock, [4, 4, 13], [0, 165, 6], C.woodDark);
  cyl(clock, 9, 1.5, [0, 141, 12.6], C.cream, { rot: [Math.PI / 2, 0, 0], seg: 20 });
  box(clock, [1.4, 7, 0.6], [0, 143.5, 13.6], C.ink);
  box(clock, [5, 1.4, 0.6], [2.2, 141, 13.6], C.ink);
  box(clock, [8, 6, 2], [0, 156, 12.4], C.night);
  const pend = new THREE.Group();
  pend.position.set(0, 125, 9);
  box(pend, [1, 20, 1], [0, -10, 0], C.brassDark);
  cyl(pend, 3.6, 1.4, [0, -21, 0], C.brass, { rot: [Math.PI / 2, 0, 0] });
  clock.add(pend);
  for (const [x, len] of [[-6, 22], [6, 30]]) {
    box(clock, [0.6, len, 0.6], [x, 125 - len / 2, 8], C.ink);
    cyl(clock, 2.2, 9, [x, 125 - len - 4.5, 8], C.brassDark, { rt: 2.2 });
  }
  g.add(clock);
  anim.push((t) => (pend.rotation.z = Math.sin(t * 2.4) * 0.28));

  const board = new THREE.Group();
  board.position.set(46, 118, 0);
  box(board, [56, 30, 1.5], [0, 0, 0.75], C.woodPale);
  box(board, [3, 14, 2], [-18, 0, 2.2], C.woodDark);
  box(board, [8, 4, 3], [-18, 7, 2.5], "#8e7a8e");
  box(board, [16, 6, 1], [2, 4, 2], "#8e7a8e");
  box(board, [4, 6, 2], [-6, 4, 2.2], C.woodDark);
  cyl(board, 4, 2, [18, -2, 2.4], C.rugBright, { rot: [Math.PI / 2, 0, 0], seg: 14 });
  cyl(board, 1.6, 2.2, [18, -2, 2.6], C.woodPale, { rot: [Math.PI / 2, 0, 0], seg: 10 });
  g.add(board);

  room.add(g);
  return g;
}

function frontWall(room, props) {
  const g = wall(ROOM.w + 12);
  g.position.set(0, 0, ROOM.d / 2);
  g.rotation.y = Math.PI;
  const light = new THREE.Mesh(unitBox, new THREE.MeshBasicMaterial({ color: C.lampWarm }));
  light.scale.set(62, 148, 0.4);
  light.position.set(10, 75, 0.9);
  g.add(light);
  const door = new THREE.Group();
  door.position.set(-22, 0, 0);
  door.userData.tag = "door";
  box(door, [64, 150, 3], [32, 75, 1.5], C.wood);
  box(door, [50, 56, 1], [32, 112, 3.4], C.woodMid);
  box(door, [50, 56, 1], [32, 46, 3.4], C.woodMid);
  sphere(door, 2, [56, 78, 4.5], C.brass);
  box(door, [4, 6, 0.6], [56, 70, 3.3], C.brassDark);
  box(door, [1.2, 3, 0.8], [56, 70, 3.5], C.ink);
  g.add(door);
  props.door = door;
  box(g, [70, 5, 4], [10, 152, 2], C.woodDeep);
  box(g, [24, 3, 3], [-70, 130, 2], C.woodDark);
  box(g, [3, 26, 2], [-74, 116, 3.5], C.blue);
  room.add(g);
  return g;
}

function leftWall(room, props) {
  const g = wall(ROOM.d + 12);
  g.position.set(-ROOM.w / 2, 0, 0);
  g.rotation.y = Math.PI / 2;
  const hole = cyl(g, 9, 1, [-30, 0, 2.3], C.hole, { rot: [Math.PI / 2, 0, 0], seg: 18 });
  hole.material = new THREE.MeshBasicMaterial({ color: C.hole });
  hole.userData.tag = "hole";
  props.hole = hole;
  const holeLight = new THREE.PointLight("#ffd27a", 0, 40, 1.5);
  holeLight.position.set(-30, 5, 6);
  g.add(holeLight);
  props.holeLight = holeLight;
  box(g, [20, 2, 1.6], [-30, 9.6, 2.6], C.woodDeep);
  const frame = new THREE.Group();
  frame.position.set(-2, 120, 0);
  box(frame, [36, 28, 1.5], [0, 0, 0.75], C.brassDark);
  box(frame, [30, 22, 0.6], [0, 0, 1.6], C.moonDeep);
  box(frame, [30, 8, 0.7], [0, -6, 1.8], C.leafDark);
  sphere(frame, 3, [7, 4, 1.4], C.lampWarm).scale.set(1, 1, 0.2);
  g.add(frame);
  room.add(g);
  return g;
}

function rightWall(room) {
  const g = wall(ROOM.d + 12);
  g.position.set(ROOM.w / 2, 0, 0);
  g.rotation.y = -Math.PI / 2;
  const s = new THREE.Group();
  s.position.set(-20, 108, 0);
  box(s, [96, 3, 18], [0, 0, 9], C.woodMid);
  for (const x of [-38, 38]) box(s, [3, 12, 14], [x, -7, 7], C.woodDark);
  const books = [[5, 22, C.rug], [4, 19, C.blue], [6, 24, C.leaf], [4, 18, C.brassDark], [5, 21, C.rugBright], [4, 17, C.blue]];
  let x = -44;
  for (const [w, h, c] of books) {
    box(s, [w, h, 13], [x + w / 2, 1.5 + h / 2, 8], c);
    x += w + 0.6;
  }
  box(s, [5, 19, 13], [x + 4, 1.5 + 9, 8], C.woodLight, [0, 0, -0.35]);
  cyl(s, 5, 9, [8, 6, 9], C.rugEdge, { rt: 6 });
  sphere(s, 6.5, [8, 15, 9], C.leaf);
  sphere(s, 4.5, [4, 19, 11], C.leafDark);
  cyl(s, 5, 8, [28, 5.5, 9], C.blue, { rt: 0.5 });
  cyl(s, 1, 4, [28, 11, 9], C.brass);
  g.add(s);
  room.add(g);
  return g;
}

export function buildWorkshop() {
  const room = new THREE.Group();
  const anim = [];
  floor(room);
  rug(room);
  const props = {};
  workbench(room, props);
  wardrobe(room);
  toyChest(room, props);
  const walls = [
    { group: backWall(room, anim), normal: new THREE.Vector3(0, 0, -1) },
    { group: frontWall(room, props), normal: new THREE.Vector3(0, 0, 1) },
    { group: leftWall(room, props), normal: new THREE.Vector3(-1, 0, 0) },
    { group: rightWall(room), normal: new THREE.Vector3(1, 0, 0) },
  ];
  const onWall = new Set();
  for (const w of walls) w.group.traverse((o) => onWall.add(o));
  room.traverse((o) => {
    if (o.isMesh) {
      const lit = !(o.material instanceof THREE.MeshBasicMaterial) && !o.material.transparent && !o.userData.hitbox;
      o.castShadow = lit && !onWall.has(o);
      o.receiveShadow = lit;
    }
  });
  return { room, walls, anim, props };
}
