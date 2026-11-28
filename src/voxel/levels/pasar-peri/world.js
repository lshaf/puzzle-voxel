import * as THREE from "three";
import { rng, windMaterial, makeCollider, solidMaterial } from "../../kit.js";
import { C } from "./palette.js";
import { P, SPOT, STRINGS } from "./layout.js";
import { buildGround, buildTufts } from "./ground.js";
import * as M from "./props.js";
import { makeMoth, makeHedgehog, makeSnail } from "./vendors.js";
import { pool } from "./particles.js";
import { trimMesh, shadowProxy, seen, facing, mergeInto } from "./trim.js";

const TAU = Math.PI * 2;
const FAR = -9999;
const basic = () => new THREE.MeshBasicMaterial({ vertexColors: true });
const elastic = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : 1 + Math.pow(2, -9 * k) * Math.sin((k * 7 - 0.75) * (TAU / 3)) * 0.6);

function mk(model, mat, cast = false, jitter = 0.06) {
  const m = new THREE.Mesh(model.geometry(jitter), mat ?? solidMaterial());
  m.castShadow = cast;
  m.receiveShadow = true;
  return m;
}

function flat(model, mat) {
  const m = new THREE.Mesh(model.geometry(0), mat);
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function centerX(mesh) {
  const g = mesh.geometry;
  g.computeBoundingBox();
  const b = g.boundingBox;
  g.translate(-(b.min.x + b.max.x) / 2, 0, -(b.min.z + b.max.z) / 2);
  return mesh;
}

function waterMesh() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uGlow: { value: 0 } },
    vertexShader: `
      varying vec2 vP;
      void main() {
        vP = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime, uGlow;
      varying vec2 vP;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main() {
        float d = length(vP);
        float ring = 0.5 + 0.5 * sin(d * 2.2 - uTime * 2.6);
        vec2 cell = floor(vP * 1.2);
        float tw = step(0.9, hash(cell)) * pow(0.5 + 0.5 * sin(uTime * 3.0 + hash(cell + 3.0) * 30.0), 6.0);
        vec3 col = mix(vec3(0.08, 0.36, 0.42), vec3(0.2, 0.7, 0.72), ring * 0.45 + smoothstep(8.5, 6.0, d) * 0.2);
        col += vec3(1.0, 0.75, 0.55) * smoothstep(3.5, 0.0, d) * (0.18 + uGlow * 0.3);
        col += vec3(0.9, 1.0, 1.0) * tw * 0.9;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const m = new THREE.Mesh(new THREE.CircleGeometry(8.6, 28), mat);
  m.rotation.x = -Math.PI / 2;
  m.position.set(P.FOUNTAIN[0] + 0.5, 2.6, P.FOUNTAIN[1] + 0.5);
  return m;
}

function bubbleMesh() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: `
      uniform float uTime;
      varying vec3 vN, vV;
      varying float vY;
      void main() {
        vec3 p = position * (1.0 + sin(uTime * 3.1 + position.y * 3.0) * 0.03);
        vec4 w = modelMatrix * vec4(p, 1.0);
        vN = normalize(mat3(modelMatrix) * normal);
        vV = normalize(cameraPosition - w.xyz);
        vY = position.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec3 vN, vV;
      varying float vY;
      void main() {
        float f = 1.0 - abs(dot(normalize(vN), vV));
        float rim = pow(f, 2.0);
        vec3 iri = 0.5 + 0.5 * cos(6.2832 * (vec3(0.0, 0.33, 0.67) + f * 2.0 + vY * 0.6 + uTime * 0.2));
        vec3 col = mix(vec3(1.0), iri, 0.6) * (0.3 + rim * 1.4);
        float spot = smoothstep(0.86, 0.96, dot(normalize(vN), normalize(vec3(-0.4, 0.65, 0.6))));
        col += spot * 1.5;
        gl_FragColor = vec4(col, clamp(0.06 + rim * 0.7 + spot * 0.8, 0.0, 0.9));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
  });
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), mat);
  m.renderOrder = 6;
  m.castShadow = false;
  m.receiveShadow = false;
  return m;
}

function lanternGeo() {
  const part = (w, h, d, y, hex) => {
    const g = new THREE.BoxGeometry(w, h, d), c = new THREE.Color(hex), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const shade = g.attributes.normal.getY(i) > 0.5 ? 1 : g.attributes.normal.getX(i) > 0.5 ? 0.78 : 0.9;
      col[i * 3] = c.r * shade;
      col[i * 3 + 1] = c.g * shade;
      col[i * 3 + 2] = c.b * shade;
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    return [g, new THREE.Matrix4().makeTranslation(0, y, 0)];
  };
  return mergeInto([part(2, 2.2, 2, -1.6, 0xffffff), part(1.4, 0.5, 1.4, -0.3, 0x6a4a3a), part(1.4, 0.5, 1.4, -2.9, 0x6a4a3a), part(0.3, 0.6, 0.3, 0.2, 0x3a2a20)]);
}

function noteGeo() {
  const g = new THREE.BufferGeometry(), P2 = [], I = [];
  const quad = (x0, y0, x1, y1) => {
    const b = P2.length / 3;
    P2.push(x0, y0, 0, x1, y0, 0, x0, y1, 0, x1, y1, 0);
    I.push(b, b + 1, b + 2, b + 2, b + 1, b + 3);
  };
  quad(-1, -1, 0.6, 0.4);
  quad(0.2, 0.2, 0.7, 3);
  quad(0.7, 2.2, 1.8, 3);
  quad(1.3, 1.4, 1.8, 2.4);
  g.setAttribute("position", new THREE.Float32BufferAttribute(P2, 3));
  g.setIndex(I);
  return g;
}

export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const r = rng(1010);
  const VIEW = [];

  const groundMesh = buildGround(r).mesh();
  groundMesh.castShadow = false;
  VIEW.push(groundMesh);
  root.add(groundMesh);

  const st = M.buildStatic(r);
  const staticMesh = st.m.mesh();
  staticMesh.castShadow = false;
  VIEW.push(staticMesh);
  root.add(staticMesh);
  const glowMat = basic();
  const glowMesh = flat(st.g, glowMat);
  VIEW.push(glowMesh);
  root.add(glowMesh);

  const canopyModel = M.buildCanopies(r);
  const canopy = new THREE.Mesh(canopyModel.geometry(), windMaterial(0.004, 14));
  canopy.receiveShadow = true;
  root.add(canopy);
  const blockAt = [[P.FLOWER[0], P.FLOWER[1], 20], [P.MOTH[0], P.MOTH[1], 20], [P.BAKER[0], P.BAKER[1], 16], [P.GATE[0], P.GATE[1], 36], [P.WHEEL[0], P.WHEEL[1], 14], [P.STAGE[0], P.STAGE[1], 26]];
  const tufts = new THREE.Mesh(buildTufts(r, (x, z) => blockAt.some(([bx, bz, br]) => Math.hypot(x - bx, z - bz) < br)).geometry(), windMaterial(0.07, 0));
  tufts.receiveShadow = true;
  root.add(tufts);

  const rotor = new THREE.Group();
  rotor.position.set(P.CAROUSEL[0] + 0.5, 0, P.CAROUSEL[1] + 0.5);
  const car = M.carouselModels(r);
  const rotorMesh = mk(car.s, undefined, true);
  rotorMesh.geometry = facing(rotorMesh.geometry, null, (n) => n.y > -0.5);
  rotor.add(rotorMesh);
  const rotorGlow = basic();
  rotor.add(flat(car.g, rotorGlow));
  const animalCol = C.animal.map((h) => new THREE.Color(h));
  const animals = [0, 1, 2, 3].map((i) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const g = new THREE.Group(), mesh = mk(M.animalModel(i), mat);
    g.add(mesh);
    const a = (i / 4) * TAU + Math.PI / 4;
    g.position.set(Math.round(Math.cos(a) * 13) + 0.5, 10, Math.round(Math.sin(a) * 13) + 0.5);
    g.rotation.y = Math.PI / 2 - a;
    rotor.add(g);
    return { g, mat };
  });
  root.add(rotor);
  const carLight = new THREE.PointLight(0xffb070, 0, 90, 1.6);
  carLight.position.set(P.CAROUSEL[0], 24, P.CAROUSEL[1] + 6);
  root.add(carLight);

  const curtains = [-1, 1].map((side) => {
    const g = new THREE.Group();
    g.position.set(side < 0 ? 179 : 213, 12, 68);
    g.add(mk(M.curtainModel(side), undefined, true));
    root.add(g);
    return g;
  });
  const screenMat = basic();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(30, 24), screenMat);
  screenMat.vertexColors = false;
  screen.position.set(196, 25, 61.05);
  root.add(screen);
  const puppetMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const puppets = [0, 1].map((k) => {
    const m = flat(M.puppetModel(k), puppetMat);
    root.add(m);
    return m;
  });
  const stageGroup = new THREE.Group();
  stageGroup.add(curtains[0], curtains[1], screen);
  root.add(stageGroup);

  const flap = new THREE.Group();
  flap.position.set(184, 8, 70);
  flap.add(mk(M.flapModel()));
  root.add(flap);
  const basket = new THREE.Group();
  const basketMesh = centerX(mk(M.basketModel()));
  basket.add(basketMesh);
  basket.position.set(170.5, 6, 77.5);
  root.add(basket);
  const rope = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshLambertMaterial({ color: 0xb08a5a }));
  root.add(rope);
  const hatchGroup = new THREE.Group();
  hatchGroup.add(flap, basket);
  root.add(hatchGroup);

  const cylGroup = new THREE.Group(), cylInner = new THREE.Group();
  const cylMat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x2a1a00 });
  const cylMesh = mk(M.cylinderModel(r), cylMat, false, 0.05);
  cylMesh.position.set(-0.25, -0.25, -0.25);
  cylInner.add(cylMesh);
  cylGroup.add(cylInner);
  const shell = bubbleMesh();
  shell.scale.setScalar(0.01);
  shell.visible = false;
  cylGroup.add(shell);
  root.add(cylGroup);

  const doors = [-1, 1].map((side) => {
    const g = new THREE.Group();
    g.position.set(side < 0 ? 101 : 139, 2, 19.5);
    g.add(mk(M.doorModel(side, r), undefined, true));
    root.add(g);
    return g;
  });
  const dancer = new THREE.Group();
  dancer.add(centerX(mk(M.dancerModel())));
  dancer.position.set(P.BOX[0], 62, P.BOX[2] - 1);
  root.add(dancer);
  const gateGroup = new THREE.Group();
  gateGroup.add(doors[0], doors[1], dancer);
  root.add(gateGroup);
  const gateLight = new THREE.PointLight(0xffc890, 0, 120, 1.5);
  gateLight.position.set(P.GATE[0], 22, P.GATE[1] + 10);
  root.add(gateLight);

  const wheel = new THREE.Group();
  const wheelMesh = mk(M.wheelModel(r), undefined, true);
  wheelMesh.position.set(-0.5, -0.5, 0);
  wheel.add(wheelMesh);
  wheel.position.set(P.WHEEL[0] + 0.5, 12.6, P.WHEEL[1] + 0.5);
  const peg = mk(M.pegModel());
  peg.position.set(P.WHEEL[0] - 7, 8, 21);
  const pad = new THREE.Group();
  const padMesh = mk(M.padModel());
  pad.add(padMesh);
  pad.position.set(P.PLATE[0] + 0.5, 1, P.PLATE[1] + 0.5);
  const wheelGroup = new THREE.Group();
  wheelGroup.add(wheel, peg, pad);
  root.add(wheelGroup);

  const bellCol = C.bell.map((h) => new THREE.Color(h));
  const bells = P.BELLS.map(([bx, bz], i) => {
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const g = new THREE.Group(), piv = new THREE.Group(), mesh = mk(M.bellModel(i), mat);
    mesh.position.set(-0.4, 0, -0.4);
    piv.add(mesh);
    g.add(piv);
    g.position.set(bx + 0.5, 15, bz + 4.5);
    g.scale.setScalar(0.001);
    root.add(g);
    return { g, piv, mat };
  });
  const vineMesh = mk(M.vineModel(r), undefined, false, 0.08);
  vineMesh.geometry = trimMesh(vineMesh).geometry;
  const vineCount = vineMesh.geometry.index.count;
  vineMesh.geometry.setDrawRange(0, 0);
  root.add(vineMesh);

  const snail = makeSnail(), moth = makeMoth(), hog = makeHedgehog();
  snail.group.position.set(38.5, 10, 128);
  moth.group.position.set(212.5, 10, 125);
  hog.group.position.set(80.5, 10, 135);
  const itemMat = basic();
  const bud = mk(M.budModel());
  const bloomG = new THREE.Group(), bloomMesh = flat(M.bloomModel(), itemMat);
  bloomG.add(bloomMesh);
  const potAt = [P.FLOWER[0] + 0.5, 14, P.FLOWER[1] - 8 + 11.5];
  bud.position.set(...potAt);
  bloomG.position.set(...potAt);
  bloomG.scale.setScalar(0.001);
  const flowerGroup = new THREE.Group();
  flowerGroup.add(snail.group, bud, bloomG);
  const mothGroup = new THREE.Group();
  mothGroup.add(moth.group);
  const ovenMat = new THREE.MeshBasicMaterial({ color: 0xff8a3a });
  const oven = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.6), ovenMat);
  oven.position.set(P.BAKER[0] - 7, 12.5, P.BAKER[1] + 3.4);
  const hung = flat(M.lampionItem(), itemMat);
  hung.position.set(P.BAKER[0] + 9.5, 18, P.BAKER[1] + 2.5);
  hung.visible = false;
  const bakerGroup = new THREE.Group();
  bakerGroup.add(hog.group, oven, hung);
  root.add(flowerGroup, mothGroup, bakerGroup);

  const itemMeshes = {
    flower: flat(M.flowerItem(), itemMat),
    lampion: flat(M.lampionItem(), itemMat),
    cake: mk(M.cakeItem()),
  };
  for (const k in itemMeshes) {
    itemMeshes[k].visible = false;
    root.add(itemMeshes[k]);
  }

  const unit = lanternGeo();
  const lanternMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const LS = [];
  for (let j = 0; j < STRINGS.length; j++) {
    const [a, b, n] = STRINGS[j];
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      LS.push({ j, x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k - Math.sin(k * Math.PI) * 6 - 0.4, z: a[2] + (b[2] - a[2]) * k, col: new THREE.Color(C.paper[(i + j * 2) % C.paper.length]), ph: r() * TAU });
    }
  }
  const strings = new THREE.InstancedMesh(unit, lanternMat, LS.length);
  strings.castShadow = false;
  strings.frustumCulled = false;
  root.add(strings);
  const SEG = 12, cables = new THREE.InstancedMesh(new THREE.BoxGeometry(0.35, 0.35, 1), new THREE.MeshLambertMaterial({ color: 0x2a2030 }), STRINGS.length * SEG);
  {
    const o = new THREE.Object3D(), A = new THREE.Vector3(), B = new THREE.Vector3();
    const at = (s, k, v) => v.set(s[0][0] + (s[1][0] - s[0][0]) * k, s[0][1] + (s[1][1] - s[0][1]) * k - Math.sin(k * Math.PI) * 6, s[0][2] + (s[1][2] - s[0][2]) * k);
    let n = 0;
    for (const s of STRINGS)
      for (let i = 0; i < SEG; i++) {
        at(s, i / SEG, A);
        at(s, (i + 1) / SEG, B);
        o.position.copy(A).add(B).multiplyScalar(0.5);
        o.scale.set(1, 1, A.distanceTo(B) + 0.1);
        o.lookAt(B);
        o.updateMatrix();
        cables.setMatrixAt(n++, o.matrix);
      }
  }
  cables.castShadow = false;
  root.add(cables);

  const SKY_N = 24, sky = new THREE.InstancedMesh(unit, lanternMat, SKY_N);
  sky.frustumCulled = false;
  sky.castShadow = false;
  const SL = [];
  for (let i = 0; i < SKY_N; i++) {
    const row = i < 10 ? 0 : i < 17 ? 1 : i < 22 ? 2 : 3, inRow = [10, 7, 5, 2][row], idx = i - [0, 10, 17, 22][row];
    SL.push({
      x: 106 + ((idx + 0.5) / inRow) * 28, y: 2 + row * 4.6 + 4, z: 15 + (idx % 2) * 2,
      tx: 20 + ((i * 37) % 200), ty: 70 + ((i * 7) % 5) * 7, tz: -6 + ((i * 13) % 40),
      d: i * 0.16, ph: r() * TAU, col: new THREE.Color(C.paper[i % C.paper.length]),
    });
  }
  root.add(sky);

  const water = waterMesh();
  root.add(water);

  const noteN = 48, notes = new THREE.InstancedMesh(noteGeo(), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), noteN);
  notes.frustumCulled = false;
  notes.castShadow = false;
  const NT = { x: new Float32Array(noteN), y: new Float32Array(noteN), z: new Float32Array(noteN), vx: new Float32Array(noteN), vy: new Float32Array(noteN), age: new Float32Array(noteN), life: new Float32Array(noteN), s: new Float32Array(noteN), next: 0, live: 0 };
  const zero = new THREE.Matrix4().makeScale(0, 0, 0), tmpC = new THREE.Color();
  for (let i = 0; i < noteN; i++) {
    notes.setMatrixAt(i, zero);
    notes.setColorAt(i, tmpC.setHex(0xffffff));
  }
  root.add(notes);
  function note(x, y, z, hex, s = 1) {
    const i = NT.next;
    NT.next = (NT.next + 1) % noteN;
    NT.x[i] = x; NT.y[i] = y; NT.z[i] = z;
    NT.vx[i] = (Math.random() - 0.5) * 6;
    NT.vy[i] = 7 + Math.random() * 5;
    NT.age[i] = 0;
    NT.life[i] = 1.6 + Math.random() * 0.8;
    NT.s[i] = s * (0.8 + Math.random() * 0.4);
    notes.setColorAt(i, tmpC.setHex(hex).multiplyScalar(2.2));
    notes.instanceColor.needsUpdate = true;
    NT.live = 3;
  }

  const fx = {
    glint: pool(root, 70, new THREE.MeshBasicMaterial({ color: 0xffffff }), { gravity: -3, drag: 0.97, spin: 4 }),
    dust: pool(root, 50, new THREE.MeshLambertMaterial({ color: 0xffffff }), { gravity: 20, drag: 0.95, spin: 4 }),
    drop: pool(root, 60, new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x1a4a5a }), { gravity: 60, drag: 0.99, spin: 3 }),
    note,
  };
  fx.glint.mesh.material.color.setScalar(2.6);

  root.updateMatrixWorld(true);
  for (const m of VIEW) trimMesh(m, seen);
  root.add(shadowProxy([{ model: st.m, k: 3, matrix: staticMesh.matrixWorld }, { model: canopyModel, k: 2, matrix: canopy.matrixWorld }]));

  const item = (k) => ({ mode: "off", x: 0, y: 0, z: 0, k });
  const state = {
    car: 0, carA: 0, flash: [0, 0, 0, 0],
    moth: { shy: 1, happy: 0 }, baker: { shy: 1, happy: 0, bake: 0 }, snail: { sleep: 1, happy: 0 },
    bloom: 0, hung: 0, oven: 0,
    items: { flower: item("flower"), lampion: item("lampion"), cake: item("cake") },
    curtain: 0, billow: 0, screen: 0, show: 0,
    hatch: 0, basket: 0,
    cyl: { where: "hidden", x: 188, y: 3.6, z: 64, roll: 0 }, bub: 0,
    doors: 0, music: 0, drum: 0,
    wheelA: 0, wheelV: 0, peg: 0, pad: 0,
    vine: 0, bells: [0, 0, 0, 0], ring: [0, 0, 0, 0], chorus: 0,
    lit: [0, 0, 0, 0, 0, 0], festival: 0, release: 0, relT: 0, swing: 0, glowK: 0,
  };

  const DOOR = { box: [101, 17, 139, 24] };
  const obstacles = [
    { x: P.CAROUSEL[0] + 0.5, z: P.CAROUSEL[1] + 0.5, r: 21 },
    { x: P.FOUNTAIN[0] + 0.5, z: P.FOUNTAIN[1] + 0.5, r: 11 },
    { box: [176, 50, 216, 71] },
    { box: [90, 14, 102, 26] }, { box: [138, 14, 150, 26] }, DOOR,
    { box: [154, 20, 178, 31] },
    { box: [13, 114, 43, 131] }, { box: [197, 112, 227, 129] }, { box: [66, 130, 90, 142] },
    ...P.BELLS.map(([x, z]) => ({ x: x + 0.5, z: z + 0.5, r: 2.5 })),
    { x: P.TOCK[0] + 0.5, z: P.TOCK[1] + 0.5, r: 2.5 },
    { x: 171, z: 78, r: 3.5 },
    { x: 15, z: 23, r: 3 }, { x: 225, z: 27, r: 3 }, { x: 11, z: 63, r: 3 }, { x: 81, z: 19, r: 3 },
    { x: 49, z: 115, r: 4 }, { x: 189, z: 113, r: 3.5 }, { x: 232, z: 142, r: 3 }, { x: 102, z: 142, r: 3 },
    { x: 56, z: 140, r: 3 }, { x: 184, z: 140, r: 3 }, { x: 8, z: 104, r: 3 },
  ];
  const collide = makeCollider(obstacles);

  const objects = {
    carousel: rotor, flowers: flowerGroup, moth: mothGroup, baker: bakerGroup, fountain: water, stage: stageGroup,
    hatch: hatchGroup, cylinder: cylGroup, gate: gateGroup, wheel: wheelGroup,
    bell0: bells[0].g, bell1: bells[1].g, bell2: bells[2].g, bell3: bells[3].g,
  };
  const cylOnGround = () => state.cyl.where === "ground";
  const interact = [
    { tag: "carousel", x: SPOT.carousel[0], y: SPOT.carousel[1], r: 20 },
    { tag: "flowers", x: SPOT.flowers[0], y: SPOT.flowers[1], r: 16 },
    { tag: "moth", x: SPOT.moth[0], y: SPOT.moth[1], r: 16 },
    { tag: "baker", x: SPOT.baker[0], y: SPOT.baker[1], r: 15 },
    { tag: "fountain", x: SPOT.fountain[0], y: SPOT.fountain[1], r: 12 },
    { tag: "stage", x: SPOT.stage[0], y: SPOT.stage[1], r: 18 },
    { tag: "hatch", get x() { return state.cyl.where === "hidden" ? SPOT.hatch[0] : FAR; }, y: SPOT.hatch[1], r: 14 },
    { tag: "cylinder", get x() { return cylOnGround() ? state.cyl.x : FAR; }, get y() { return state.cyl.z + 4; }, r: 16 },
    { tag: "gate", x: SPOT.gate[0], y: SPOT.gate[1], r: 20 },
    { tag: "wheel", x: SPOT.wheel[0], y: SPOT.wheel[1], r: 16 },
    ...P.BELLS.map(([x, z], i) => ({ tag: `bell${i}`, x, y: z + 9, r: 10 })),
  ];

  const hold = new THREE.Vector3(), o = new THREE.Object3D(), m4 = new THREE.Matrix4();
  let lastLit = -1;

  function placeItem(it, mesh, t, lumi, dt) {
    if (it.mode === "off") {
      mesh.visible = false;
      return;
    }
    mesh.visible = true;
    if (it.mode === "lumi") {
      hold.set(lumi.x + 4.5, 19 + Math.sin(t * 3.2) * 0.8, lumi.y + 5);
      if (!it.held) {
        it.held = true;
        mesh.position.copy(hold);
      }
      mesh.position.lerp(hold, Math.min(1, dt * 12));
      it.x = mesh.position.x;
      it.y = mesh.position.y;
      it.z = mesh.position.z;
      mesh.rotation.set(0, Math.sin(t * 1.7) * 0.4, Math.sin(t * 2.3) * 0.12);
    } else {
      it.held = false;
      mesh.position.set(it.x, it.y, it.z);
      mesh.rotation.set(0, it.ry ?? 0, 0);
    }
  }

  function update(dt, t, lumi) {
    const s = state;
    s.glowK += ((lumi.glowing ? 1 : 0) - s.glowK) * Math.min(1, dt * 4);

    s.carA += s.car * dt * 0.8;
    rotor.rotation.y = s.carA;
    for (let i = 0; i < 4; i++) {
      const a = animals[i];
      a.g.position.y = 9.5 + Math.sin(s.carA * 4 + i * 1.6) * 1.8 * Math.min(1, s.car * 2);
      s.flash[i] = Math.max(0, s.flash[i] - dt * 1.6);
      a.mat.emissive.copy(animalCol[i]).multiplyScalar(s.flash[i] * 0.9);
      a.g.scale.setScalar(1 + s.flash[i] * 0.25);
    }
    const tw = 0.9 + 0.1 * Math.sin(t * 6.1) * Math.sin(t * 2.3);
    rotorGlow.color.setScalar((0.3 + 1.9 * s.car) * tw);
    carLight.intensity = 260 * s.car * tw;

    snail.update(dt, t, s.snail);
    moth.update(dt, t, s.moth);
    hog.update(dt, t, s.baker);
    bud.visible = s.bloom < 0.6;
    bud.scale.setScalar(Math.max(0.001, 1 - s.bloom * 1.4));
    bloomG.scale.setScalar(Math.max(0.001, elastic(s.bloom)));
    bloomG.rotation.y = Math.sin(t * 0.8) * 0.2;
    ovenMat.color.setRGB(1, 0.54, 0.23).multiplyScalar(0.18 + 1.9 * s.oven * (0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 3.7)));
    hung.visible = s.hung > 0;
    hung.position.y = 18 + Math.sin(t * 1.9) * 0.3;
    hung.rotation.z = Math.sin(t * 1.3) * 0.08;
    placeItem(s.items.flower, itemMeshes.flower, t, lumi, dt);
    placeItem(s.items.lampion, itemMeshes.lampion, t, lumi, dt);
    placeItem(s.items.cake, itemMeshes.cake, t, lumi, dt);
    itemMat.color.setScalar(1.15 + 0.1 * Math.sin(t * 2.7));

    const open = 1 - 0.76 * s.curtain;
    for (let i = 0; i < 2; i++) {
      const c = curtains[i];
      c.scale.x = open;
      c.position.z = 68 + Math.sin(t * 9 + i) * 0.6 * s.billow;
      c.rotation.x = -0.12 * s.billow * (0.6 + 0.4 * Math.sin(t * 7 + i * 2));
    }
    s.billow = Math.max(0, s.billow - dt * 0.7);
    screenMat.color.setRGB(1, 0.9, 0.74).multiplyScalar(0.16 + 1.25 * s.screen * (0.93 + 0.07 * Math.sin(t * 7.3)));
    const pv = s.screen > 0.05;
    puppets[0].visible = puppets[1].visible = pv;
    if (pv) {
      const k = s.show;
      puppets[0].position.set(186 + 6 * Math.min(1, k * 2.2), 21 - (k > 0.45 ? 2 : 0) + Math.abs(Math.sin(t * 5)) * (k > 0.45 ? 0 : 0.8), 61.2);
      const mk2 = k < 0.5 ? 0 : k < 0.75 ? (k - 0.5) / 0.25 : 1 - (k - 0.75) / 0.25;
      puppets[1].position.set(205 - 7 * Math.min(1, k * 2), 17 - mk2 * 5 + Math.abs(Math.sin(t * 8)) * 0.6, 61.2);
      puppets[1].scale.x = k > 0.75 ? -1 : 1;
    }

    flap.rotation.x = -1.25 * s.hatch;
    const by = 6 - 5.5 * s.basket + Math.sin(t * 1.4) * 0.3 * (1 - s.basket);
    basket.position.y = by;
    basket.rotation.z = Math.sin(t * 1.1) * 0.04 * (1 - s.basket);
    rope.position.set(170.5, (43 + by + 6.5) / 2, 77.5);
    rope.scale.y = Math.max(0.1, 43 - by - 6.5);

    const cy = s.cyl;
    cylGroup.visible = cy.where !== "hidden";
    if (cy.where === "bubble") {
      hold.set(lumi.x + 5, 24 + Math.sin(t * 2.1) * 1.2, lumi.y + 3);
      cylGroup.position.lerp(hold, Math.min(1, dt * 3));
      cy.x = cylGroup.position.x;
      cy.y = cylGroup.position.y;
      cy.z = cylGroup.position.z;
      cylInner.rotation.set(Math.sin(t * 0.9) * 0.3, Math.sin(t * 0.6) * 0.4, Math.sin(t * 1.1) * 0.15);
    } else {
      cylGroup.position.set(cy.x, cy.y, cy.z);
      if (cy.where === "box") cy.roll += s.drum * dt * 1.8;
      cylInner.rotation.set(cy.roll, cy.yaw ?? 0, 0);
    }
    shell.visible = s.bub > 0.01;
    shell.scale.setScalar(Math.max(0.01, 7.5 * elastic(s.bub)));
    shell.material.uniforms.uTime.value = t;
    cylMat.emissive.setRGB(0.16, 0.1, 0).multiplyScalar(1 + Math.sin(t * 3) * 0.5 + s.music * 2);

    doors[0].rotation.y = 1.5 * s.doors;
    doors[1].rotation.y = -1.5 * s.doors;
    DOOR.off = s.doors > 0.5;
    dancer.rotation.y += s.music * dt * 3.2;
    dancer.position.y = 62 + Math.abs(Math.sin(t * 3.2)) * 0.8 * s.music;
    gateLight.intensity = (140 * s.music + 260 * s.doors) * tw;

    s.wheelA += s.wheelV * dt;
    wheel.rotation.z = -s.wheelA;
    peg.position.z = 21 + 9 * s.peg;
    pad.position.y = 1 - 0.6 * s.pad;

    vineMesh.geometry.setDrawRange(0, Math.floor((vineCount * Math.min(1, s.vine)) / 3) * 3);
    for (let i = 0; i < 4; i++) {
      const b = bells[i];
      b.g.scale.setScalar(Math.max(0.001, elastic(s.bells[i])));
      s.ring[i] = Math.max(0, s.ring[i] - dt * 1.2);
      b.piv.rotation.z = Math.sin(t * 9 + i) * 0.35 * s.ring[i] + Math.sin(t * 1.3 + i * 2) * 0.04;
      b.piv.rotation.x = Math.cos(t * 7 + i) * 0.2 * s.ring[i];
      b.mat.emissive.copy(bellCol[i]).multiplyScalar(0.06 + s.ring[i] * 1.1 + s.chorus * 0.5);
    }

    s.swing = Math.max(0, s.swing - dt * 0.6);
    const fest = s.festival;
    for (let i = 0; i < LS.length; i++) {
      const L = LS[i], lit = Math.max(s.lit[L.j], fest), flick = 0.88 + 0.12 * Math.sin(t * 3.1 + L.ph);
      const sw = Math.sin(t * 1.6 + L.ph) * (0.05 + s.swing * 0.5);
      o.position.set(L.x, L.y, L.z);
      o.rotation.set(sw * 0.6, 0, sw);
      o.scale.setScalar(1.15);
      o.updateMatrix();
      strings.setMatrixAt(i, o.matrix);
      strings.setColorAt(i, tmpC.copy(L.col).multiplyScalar((0.16 + 1.9 * lit + fest * 0.4) * flick));
    }
    strings.instanceMatrix.needsUpdate = true;
    strings.instanceColor.needsUpdate = true;
    glowMat.color.setScalar((1.05 + 0.4 * fest) * (0.94 + 0.06 * Math.sin(t * 4.3) * Math.sin(t * 1.7)));

    if (s.release > 0) s.relT += dt;
    for (let i = 0; i < SKY_N; i++) {
      const L = SL[i], k = Math.min(1, Math.max(0, (s.relT - L.d) / 7)), e = 1 - Math.pow(1 - k, 2.2);
      const x = L.x + (L.tx - L.x) * e + Math.sin(t * 0.9 + L.ph) * 2 * k;
      const y = L.y + (L.ty - L.y) * e + Math.sin(t * 1.3 + L.ph) * 1.2 * k;
      const z = L.z + (L.tz - L.z) * e;
      o.position.set(x, y, z);
      o.rotation.set(0, t * 0.3 + L.ph, Math.sin(t * 1.1 + L.ph) * 0.1 * k);
      o.scale.setScalar(1.9 + k * 0.6);
      o.updateMatrix();
      sky.setMatrixAt(i, o.matrix);
      sky.setColorAt(i, tmpC.copy(L.col).multiplyScalar((0.5 + 1.6 * s.doors) * (0.9 + 0.1 * Math.sin(t * 5 + L.ph))));
    }
    sky.instanceMatrix.needsUpdate = true;
    sky.instanceColor.needsUpdate = true;
    sky.visible = s.doors > 0.02;

    water.material.uniforms.uTime.value = t;
    water.material.uniforms.uGlow.value = fest;

    if (NT.live > 0) {
      let any = 0;
      for (let i = 0; i < noteN; i++) {
        if (NT.life[i] <= 0) continue;
        NT.age[i] += dt;
        if (NT.age[i] >= NT.life[i]) {
          NT.life[i] = 0;
          notes.setMatrixAt(i, zero);
          continue;
        }
        any = 1;
        const u = NT.age[i] / NT.life[i], f = u < 0.15 ? u / 0.15 : u > 0.7 ? (1 - u) / 0.3 : 1;
        NT.x[i] += (NT.vx[i] + Math.sin(t * 3 + i) * 3) * dt;
        NT.y[i] += NT.vy[i] * dt;
        o.position.set(NT.x[i], NT.y[i], NT.z[i]);
        o.rotation.set(0, 0, Math.sin(t * 4 + i) * 0.3);
        o.scale.setScalar(NT.s[i] * f);
        o.updateMatrix();
        notes.setMatrixAt(i, o.matrix);
      }
      notes.instanceMatrix.needsUpdate = true;
      if (!any) NT.live--;
    }
    fx.glint.update(dt);
    fx.dust.update(dt);
    fx.drop.update(dt);
  }

  return {
    root, state, objects, interact, update, collide, fx, rotor, animals, bells, water,
    points: { ...P, SPOT, CYL_BOX: [P.BOX[0], 53.5, 23.5], LANTERNS: LS },
  };
}
