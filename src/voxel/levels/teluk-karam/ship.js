import * as THREE from "three";
import { pick } from "../../kit.js";
import { Vox, solid, lambert } from "./vox.js";
import { C } from "./palette.js";
import { SHIP } from "./layout.js";

const halfBeam = (lx) => {
  const t = (lx + 30) / 60;
  return t < 0.45 ? 10 * Math.pow(Math.sin((t / 0.45) * Math.PI / 2), 0.75) : 10 * (1 - Math.pow((t - 0.45) / 0.55, 3) * 0.28);
};
const keel = (lx) => -4 + Math.pow(Math.abs(lx) / 30, 2) * 7;
const sheer = (lx) => 12 + Math.pow(Math.abs(lx) / 30, 2) * 3 + (lx < -24 ? (-24 - lx) * 0.5 : 0);
const HOLE = { x0: -16, x1: -8, y0: 2, y1: 5 };
const inHole = (lx, y) => lx >= HOLE.x0 && lx <= HOLE.x1 && y >= HOLE.y0 && y <= HOLE.y1 && !((lx === HOLE.x0 || lx === HOLE.x1) && (y === HOLE.y0 || y === HOLE.y1));

function hull(r) {
  const m = new Vox(1), win = new Vox(1);
  for (let lx = -30; lx <= 30; lx++) {
    const b = halfBeam(lx), ky = keel(lx), sy = Math.round(sheer(lx));
    const bi = Math.max(1, Math.round(b));
    for (let lz = -bi; lz <= bi; lz++) {
      const u = Math.abs(lz) / Math.max(1, b);
      if (u > 1.05) continue;
      const yb = Math.round(ky + 5.5 * Math.pow(Math.min(1, u), 3));
      const edge = Math.abs(lz) >= bi - 1;
      for (let y = yb; y <= 11; y++) {
        if (lz > 0 && lz >= bi - 1 && inHole(lx, y)) {
          if (lz === bi - 1) m.set(lx, y, lz - 1, 0x24161e);
          continue;
        }
        let c;
        if (y === 11 && !edge) c = (lx & 3) === 0 ? pick(C.woodDark, r()) : pick(C.plank, r());
        else if (y < 4) c = r() < 0.22 ? pick(C.barnacle, r()) : r() < 0.3 ? pick(C.seagrass, r()) : pick(C.woodDark, r());
        else if (y === 8 || y === 9) c = r() < 0.15 ? pick(C.wood, r()) : r() < 0.5 ? 0x4a7898 : 0x56849e;
        else c = y % 3 === 0 ? pick(C.woodDark, r()) : pick(C.wood, r());
        m.set(lx, y, lz, c);
      }
      if (edge && !(lz > 0 && lx > -12 && lx < -5))
        for (let y = 12; y <= sy; y++) m.set(lx, y, lz, y === sy ? pick(C.woodLight, r()) : pick(C.wood, r()));
    }
  }
  for (let lx = 16; lx <= 27; lx++)
    for (let lz = -7; lz <= 7; lz++)
      for (let y = 12; y <= 21; y++) {
        const wall = lx === 16 || lx === 27 || Math.abs(lz) === 7;
        if (!wall) continue;
        const w = lz === 7 && ((lx >= 18 && lx <= 19) || (lx >= 23 && lx <= 24)) && y >= 15 && y <= 17;
        if (w) { win.set(lx, y, lz, C.window); continue; }
        const door = lx === 16 && Math.abs(lz) <= 1 && y <= 17;
        m.set(lx, y, lz, door ? pick(C.woodDark, r()) : y === 21 ? pick(C.woodDark, r()) : pick(C.woodLight, r()));
      }
  for (let lx = 15; lx <= 28; lx++)
    for (let lz = -8; lz <= 8; lz++) {
      m.set(lx, 22, lz, (lx + lz) & 1 ? pick(C.woodDark, r()) : pick(C.wood, r()));
      if (lx === 15 || lx === 28 || Math.abs(lz) === 8) m.set(lx, 23, lz, pick(C.woodLight, r()));
    }
  for (let y = 23; y <= 27; y++) m.set(24, y, 0, pick(C.iron, r()));
  for (let lz = -2; lz <= 2; lz++) m.set(-30, 14, lz, pick(C.woodLight, r()));
  for (let k = 0; k < 6; k++) m.set(-31 - k, 13 + Math.round(k * 0.6), 0, pick(C.woodLight, r()));
  m.set(-29, 8, 4, C.iron[2]);
  m.set(-29, 9, 4, C.iron[0]);
  return { hullGeo: m.geometry(0.08), winGeo: win.geometry(0) };
}

function stump(r) {
  const m = new Vox(1);
  for (let y = 0; y < 7; y++)
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++) {
        if (y >= 5 && (x + z + y) % 2 === 0) continue;
        m.set(x, y, z, y === 6 ? pick(C.woodLight, r()) : pick(C.wood, r()));
      }
  m.set(0, 7, 0, 0x7ad86a);
  m.set(0, 8, 0, 0x9ae87a);
  m.set(1, 8, 0, 0x7ad86a);
  return m;
}

function trunk(r) {
  const m = new Vox(1);
  for (let y = 0; y < 34; y++)
    for (let x = -1; x <= 1; x++)
      for (let z = -1; z <= 1; z++) m.set(x, y, z, y % 6 === 0 ? pick(C.woodDark, r()) : pick(C.wood, r()));
  for (let x = -4; x <= 4; x++)
    for (let y = 33; y <= 38; y++)
      for (let z = -4; z <= 4; z++) {
        const d = x * x + (y - 35) * (y - 35) * 1.6 + z * z;
        if (d < 14 + r() * 4) m.set(x, y, z, y >= 36 && r() < 0.4 ? 0x9ae87a : pick(C.frond, r()));
      }
  for (const [x, z] of [[-2, 3], [3, -2], [1, 4]]) m.set(x, 34, z, 0xff9ac0);
  return m;
}

function rig(r) {
  const m = new Vox(1), roll = new Vox(1), knot = new Vox(1), gulls = new Vox(1);
  for (let x = -14; x <= 14; x++) m.set(x, 0, 0, pick(C.woodDark, r()));
  for (let x = -12; x <= 12; x++)
    for (let y = -2; y <= -1; y++)
      for (let z = 0; z <= 1; z++) roll.set(x, y, z, (x & 3) === 0 ? C.sail[1] : pick(C.sail, r()));
  for (const x of [-8, 8]) {
    roll.set(x, -1, 2, C.ropeDark);
    roll.set(x, -2, 2, C.ropeDark);
  }
  for (let y = -3; y <= 0; y++) knot.set(0, y, 2, C.red);
  knot.set(-1, -3, 2, C.red);
  knot.set(1, -3, 2, C.red);
  knot.set(0, -4, 2, 0xc84040);
  for (const gx of [-9, -1, 7]) {
    gulls.box(gx, 1, -1, 3, 2, 2, C.gull);
    gulls.set(gx + 3, 2, 0, C.gull);
    gulls.set(gx + 3, 3, 0, C.gull);
    gulls.set(gx + 4, 3, 0, C.beak);
    gulls.set(gx - 1, 2, 0, C.gullWing);
    gulls.set(gx, 3, -1, C.gullWing);
    gulls.set(gx + 1, 3, 1, C.gullWing);
    gulls.set(gx + 3, 3, 1, C.ink);
  }
  return { rigGeo: m.geometry(0.05), rollGeo: roll.geometry(0.05), knotGeo: knot.geometry(0), gullGeo: gulls.geometry(0.03) };
}

function sailMaterial(uni) {
  const mt = lambert();
  mt.side = THREE.DoubleSide;
  mt.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = "uniform float uOpen, uBillow, uTime;\n" + sh.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      float k = clamp(-position.y / 23.0, 0.0, 1.0);
      float u = position.x / 13.0;
      transformed.y = position.y * uOpen;
      transformed.z += (1.0 - u * u) * sin(k * 3.1416) * uBillow * 7.0 * uOpen;
      transformed.z += sin(uTime * 2.2 + position.x * 0.35 + k * 4.0) * (0.35 + 0.9 * (1.0 - uBillow)) * k * uOpen;`,
    );
  };
  mt.customProgramCacheKey = () => "telukSail";
  return mt;
}

function sail(r) {
  const m = new Vox(1);
  for (let x = -12; x <= 12; x++)
    for (let y = -23; y <= -1; y++) {
      const sx = x, sy = y + 11, ang = Math.atan2(sx, sy), rad = Math.hypot(sx, sy), star = rad < 2.6 + 4.4 * Math.pow(0.5 + 0.5 * Math.cos(5 * ang), 2.2);
      let c = pick(C.sail, r());
      if (y <= -20 && y >= -21) c = C.sailStripe;
      if (star) c = C.sailStar;
      if ((x === -8 && y > -8 && y < -4) || (x >= 6 && x <= 9 && y >= -19 && y <= -16)) c = 0xe8d4c0;
      m.set(x, y, 0, c);
    }
  return m.geometry(0.04);
}

function lantern(r) {
  const f = new Vox(1), g = new Vox(1), crust = new Vox(1);
  for (let x = -2; x <= 2; x++)
    for (let z = -2; z <= 2; z++) {
      f.set(x, 0, z, pick(C.brass, r()));
      f.set(x, 5, z, pick(C.brass, r()));
    }
  for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) f.set(x, 6, z, pick(C.brass, r()));
  f.set(0, 7, 0, C.brass[2]);
  for (let y = 1; y <= 4; y++) for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) f.set(x, y, z, C.brass[1]);
  for (let x = -1; x <= 1; x++) for (let y = 1; y <= 4; y++) for (let z = -1; z <= 1; z++) g.set(x, y, z, 0xffffff);
  for (let y = 1; y <= 4; y++)
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++) {
        if (Math.abs(x) < 2 && Math.abs(z) < 2) continue;
        if (Math.abs(x) === 2 && Math.abs(z) === 2) continue;
        if (r() < 0.82) crust.set(x * 1.0, y, z, r() < 0.3 ? pick(C.barnacle, r()) : r() < 0.5 ? pick(C.seagrass, r()) : pick(C.sandWet, r()));
      }
  return { frame: f.geometry(0.05), glass: g.geometry(0), crust: crust.geometry(0.1) };
}

function capstan(r) {
  const m = new Vox(1);
  for (let y = 0; y <= 4; y++)
    for (let x = -2; x <= 2; x++)
      for (let z = -2; z <= 2; z++) {
        if (x * x + z * z > (y === 4 ? 6 : 5)) continue;
        m.set(x, y, z, y === 4 ? pick(C.brass, r()) : y % 2 ? pick(C.woodDark, r()) : pick(C.wood, r()));
      }
  for (let k = 3; k <= 6; k++) {
    m.set(k, 3, 0, pick(C.woodLight, r()));
    m.set(-k, 3, 0, pick(C.woodLight, r()));
    m.set(0, 3, k, pick(C.woodLight, r()));
    m.set(0, 3, -k, pick(C.woodLight, r()));
  }
  return m.geometry(0.06);
}

function coral(r) {
  const m = new Vox(1);
  for (let x = -3; x <= 3; x++)
    for (let y = -2; y <= 2; y++)
      for (let z = -1; z <= 1; z++) {
        if (x * x * 0.5 + y * y + z * z * 2 > 5.5 + r()) continue;
        m.set(x, y, z, pick(C.coral, r()));
      }
  for (const [x, y] of [[-3, 2], [-1, 3], [2, 3], [3, 1], [0, 3]]) {
    m.set(x, y, 1, pick(C.coral, r()));
    m.set(x, y + 1, 1, 0xffd0e0);
  }
  return m.geometry(0.08);
}

function rim(r) {
  const m = new Vox(1);
  for (let x = HOLE.x0 - 1; x <= HOLE.x1 + 1; x++)
    for (let y = HOLE.y0 - 1; y <= HOLE.y1 + 1; y++) {
      const edge = x === HOLE.x0 - 1 || x === HOLE.x1 + 1 || y === HOLE.y0 - 1 || y === HOLE.y1 + 1;
      if (!edge || r() < 0.3) continue;
      m.set(x, y, 0, r() < 0.4 ? pick(C.woodLight, r()) : pick(C.woodDark, r()));
    }
  m.set(HOLE.x0, HOLE.y1 + 2, 1, C.woodLight[0]);
  m.set(HOLE.x1, HOLE.y0 - 2, 1, C.woodLight[1]);
  return m.geometry(0.05);
}

export function buildShip(r) {
  const group = new THREE.Group();
  group.position.set(SHIP.x, SHIP.base, SHIP.z);
  const { hullGeo, winGeo } = hull(r);
  const hullM = solid(hullGeo, null, true);
  const winMat = new THREE.MeshBasicMaterial({ vertexColors: true });
  const windows = solid(winGeo, winMat);
  const stumpM = solid(stump(r).geometry(0.05), null, true);
  stumpM.position.set(0, 12, 0);
  const trunkM = solid(trunk(r).geometry(0.05), null, true);
  trunkM.position.set(0, 12, 0);
  trunkM.visible = false;
  const R = rig(r);
  const rigG = new THREE.Group();
  const rigM = solid(R.rigGeo, null, true);
  const knotM = solid(R.knotGeo);
  const rollM = solid(R.rollGeo);
  const gullM = solid(R.gullGeo);
  const sailUni = { uOpen: { value: 0 }, uBillow: { value: 0 }, uTime: { value: 0 } };
  const sailM = solid(sail(r), sailMaterial(sailUni));
  sailM.position.z = 0.5;
  sailM.frustumCulled = false;
  rigG.add(rigM, rollM, knotM, gullM, sailM);
  rigG.visible = false;
  const L = lantern(r);
  const lamp = new THREE.Group();
  lamp.position.set(24, 27, 0);
  const frameM = solid(L.frame, null, true);
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x3a3048 });
  const glassM = solid(L.glass, glassMat);
  const crustM = solid(L.crust);
  for (const m of [frameM, glassM, crustM]) m.position.set(-0.5, 0, -0.5);
  lamp.add(frameM, glassM, crustM);
  const capM = solid(capstan(r), null, true);
  const capPivot = new THREE.Group();
  capPivot.position.set(-18, 12, 0);
  capM.position.set(-0.5, 0, -0.5);
  capPivot.add(capM);
  const coralM = solid(coral(r));
  coralM.position.set((HOLE.x0 + HOLE.x1) / 2 + 0.5, (HOLE.y0 + HOLE.y1) / 2 + 0.5, 9.4);
  coralM.scale.setScalar(0.001);
  const rimM = solid(rim(r));
  rimM.position.set(0, 0, 9.3);
  group.add(hullM, windows, stumpM, trunkM, rigG, lamp, capPivot, coralM, rimM);

  const v = new THREE.Vector3();
  const lampCol = new THREE.Color(), cold = new THREE.Color(0x3a3048), warm = new THREE.Color(0xffd890);
  let lastMast = -1;
  function update(s, t, level) {
    const g = s.mast;
    if (g !== lastMast) {
      lastMast = g;
      stumpM.visible = g < 0.05;
      trunkM.visible = g >= 0.05;
      trunkM.scale.set(0.6 + 0.4 * g, Math.max(0.2, g), 0.6 + 0.4 * g);
      const k = Math.max(0, (g - 0.55) / 0.45);
      rigG.visible = k > 0;
      rigG.scale.setScalar(Math.max(0.001, k));
      rigG.position.set(0, 12 + 30 * Math.max(0.2, g), 1.6);
    }
    knotM.visible = s.knot > 0;
    knotM.scale.setScalar(Math.max(0.001, s.knot));
    gullM.visible = s.gullFly < 1 && s.gulls > 0;
    gullM.position.set(s.gullFly * 30, s.gullFly * 34 + (s.gullFly > 0 ? Math.sin(t * 20) * 0.5 : 0), -s.gullFly * 10);
    gullM.scale.set(1, 1 - s.gullFly * 0.4, 1);
    if (s.gulls > 0 && s.gullFly <= 0) gullM.position.y = Math.abs(Math.sin(t * 1.3)) * 0.3;
    sailUni.uOpen.value = s.open;
    sailUni.uBillow.value = s.billow;
    sailUni.uTime.value = t;
    sailM.visible = s.open > 0.01;
    rollM.visible = s.open < 0.97;
    rollM.scale.set(1, Math.max(0.05, 1 - s.open), 1);
    const pk = Math.max(0.001, s.plug);
    coralM.scale.set(1.4 * pk, 1.2 * pk, pk);
    coralM.rotation.z = Math.sin(t * 1.5) * 0.03 * s.plug;
    crustM.visible = s.crust > 0.02;
    crustM.scale.setScalar(0.6 + 0.4 * s.crust);
    const fl = 0.85 + 0.15 * Math.sin(t * 9.3) * Math.sin(t * 3.7);
    lampCol.copy(cold).lerp(warm, s.lamp);
    glassMat.color.copy(lampCol).multiplyScalar(1 + s.lamp * 1.4 * fl + (s.pearlIn ? 0.6 : 0));
    winMat.color.setScalar(0.55 + 0.25 * Math.sin(t * 1.7) * 0.2 + s.lamp * 0.8);
    capPivot.rotation.y = s.cap;
    const p = s.ship;
    group.position.set(p.x, p.y + (s.float > 0 ? Math.sin(t * 1.4) * 0.5 * s.float : 0), p.z);
    group.rotation.set(-0.03 * (1 - s.float) + Math.sin(t * 1.1) * 0.015 * s.float, p.rot, 0.05 * (1 - s.float) + Math.sin(t * 0.9) * 0.02 * s.float);
  }

  function toWorld(lx, ly, lz, out) {
    group.updateMatrixWorld();
    v.set(lx, ly, lz).applyMatrix4(group.matrixWorld);
    out.x = v.x;
    out.y = v.y;
    out.z = v.z;
    return out;
  }

  return { group, hull: hullM, stump: stumpM, trunk: trunkM, rig: rigG, sail: sailM, knot: knotM, lamp, capstan: capPivot, coral: coralM, rim: rimM, update, toWorld };
}
