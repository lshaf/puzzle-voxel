import { tween, wait, ease } from "../../../game/tween.js";
import { chime, chirp } from "../../../audio/sfx.js";
import * as sfx from "./sfx.js";
import { P, HOUSE, CASTLE, DOOR, FUNGI, GEAR, TRUNK, SEQ, SEQ_NAME, BEHIND, VOID_L, VOID_R, inHouse, inCastle } from "./layout.js";
import { STEPS, ACTS } from "./steps.js";

const NODES = [
  [180, 276], [126, 280], [236, 296], [90, 236], [150, 250], [216, 250], [282, 252], [330, 262],
  [140, 196], [220, 196], [180, 212], [128, 132], [70, 150], [232, 132], [292, 150], [100, 200], [262, 204],
  [112, 80], [70, 60], [34, 74], [248, 80], [290, 68], [330, 76],
];
const TOCK_LINE = ["", "Huu-huu! Aku terbang ke dekat batang. Babak dua!", "Huu-huu! Aku menunggu di dekat Sarang Bintang. Babak terakhir!"];

export default function pohonBintang({ world, lumi, pebble, biscuit, tock, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx, ST = s.stars;
  const flags = { cat: false, seedGot: false, gearIn: false, castleIn: false, listened: false, nested: [false, false, false], sun: false };
  let focus = { 1: "A", 2: "D", 3: "G" };
  let acting = false, pending = false, clock = 0, lastFlavour = -99, seq = 0, playing = false, pTok = 0, cTok = 0;
  const hold = { p: false, c: false };
  const comp = { p: { a: pebble, cd: 0.5, off: [-18, 14], busy: false }, c: { a: biscuit, cd: 0.8, off: [18, 16], busy: false } };

  Object.assign(biscuit, { x: P.BISCUIT[0], y: P.BISCUIT[1], scripted: true, sitting: false, height: world.groundAt(...P.BISCUIT), face: 1 });
  biscuit.mode = "sleep";
  Object.assign(pebble, { scripted: true, lift: 0, riding: null });

  const dist = (x, y) => Math.hypot(lumi.x - x, lumi.y - y);
  const lerp = (a, b, k) => a + (b - a) * k;
  const R = Math.random;

  function facing(x, y, range = 80) {
    const d = dist(x, y);
    if (d > range) return false;
    if (d < 28) return true;
    const f = lumi.face ?? { x: 0, y: -1 }, fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (y - lumi.y) * f.y) / (d * fl) > 0.2;
  }

  function flavour(line) {
    if (clock - lastFlavour < 1) return;
    lastFlavour = clock;
    say(line, 5);
  }

  function sparkle(x, y, z, n = 14, colors = [0xfff2a0, 0xffd06a, 0xffffff]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (R() - 0.5) * 6, y + (R() - 0.5) * 4, z + (R() - 0.5) * 6, (R() - 0.5) * 20, 6 + R() * 14, (R() - 0.5) * 20, 0.6 + R() * 0.5, 0.9 + R() * 0.5, colors[i % colors.length]);
  }

  const done = {
    a_fog: () => s.fog <= 0.01, a_lamp: () => s.lamp >= 1, a_enter: () => flags.seedGot, a_seed: () => s.orbs[0] >= 1,
    b_stone: () => s.boulder.rot > 0, b_light: () => s.crystal >= 1, b_song: () => s.orbs[1] >= 1,
    c_cat: () => flags.cat, c_cork: () => s.water >= 1, c_water: () => s.orbs[2] >= 1,
    d_thaw: () => s.ice <= 0, d_spin: () => s.stoneL >= 1,
    e_fungi: () => s.fungi[2] >= 1, e_cat: () => s.gear.at !== "trunk", e_gear: () => flags.gearIn, e_song: () => s.stoneR >= 1,
    f_door: () => s.door >= 1, f_sap: () => s.act >= 3,
    g_light: () => s.lamp3 >= 1, g_cloud: () => s.cloud <= 0.01, g_bell: () => flags.nested[0],
    h_enter: () => flags.castleIn || flags.nested[1], h_bubble: () => flags.nested[1],
    i_grow: () => s.dandelion >= 1, i_gust: () => flags.nested[2],
    j_listen: () => flags.listened, j_repeat: () => false,
  };

  function next() {
    const A = ACTS[s.act], keys = Object.keys(A.branches), f = focus[s.act];
    for (const b of [f, ...keys.filter((k) => k !== f)]) for (const k of A.branches[b]) if (!done[k]()) return k;
    for (const k of A.final) if (!done[k]()) return k;
    return A.final[A.final.length - 1] ?? null;
  }

  function step() {
    if (api.step === "done") return;
    if (acting) {
      pending = true;
      return;
    }
    const n = next();
    if (n && n !== api.step) goTo(n);
  }

  function complete(branch, delay = 1.6) {
    if (branch) focus[s.act] = branch;
    wait(delay).then(step);
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    run(fn).finally(() => {
      acting = false;
      if (pending) {
        pending = false;
        wait(0.6).then(step);
      }
    });
  }

  function circles() {
    const c = [[TRUNK.x, TRUNK.z, 40], [P.HEART[0], P.HEART[1], 11], [HOUSE.x, HOUSE.z, 15], [P.FOUNTAIN[0], P.FOUNTAIN[1], 12], [P.WINDMILL[0], P.WINDMILL[1], 9], [P.VOLCANO[0], P.VOLCANO[1], 13], [P.LANTERN[0], P.LANTERN[1], 4]];
    if (s.boulder.rot <= 0) c.push([s.boulder.x, s.boulder.z, 8]);
    if (s.act >= 3) c.push([P.NEST[0], P.NEST[1], 12], [P.LIGHTHOUSE[0], P.LIGHTHOUSE[1], 7], [P.SHIP[0], P.SHIP[1], 9], [P.POT[0], P.POT[1], 6]);
    return c;
  }
  function boxes() {
    const b = [BEHIND, [284, 202, 328, 236], [250, 143, 266, 157], [CASTLE.x0 - 2, CASTLE.z0 - 2, CASTLE.x1 + 2, CASTLE.z1 + 2]];
    if (s.act < 3) b.push(VOID_L, VOID_R);
    return b;
  }
  function clear(a, b, C, B) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    for (const [cx, cz, r] of C) {
      if (Math.hypot(a[0] - cx, a[1] - cz) < r || Math.hypot(b[0] - cx, b[1] - cz) < r) continue;
      const t = Math.max(0, Math.min(1, ((cx - a[0]) * (b[0] - a[0]) + (cz - a[1]) * (b[1] - a[1])) / (L * L)));
      if (Math.hypot(a[0] + (b[0] - a[0]) * t - cx, a[1] + (b[1] - a[1]) * t - cz) < r) return false;
    }
    for (const [x0, z0, x1, z1] of B) {
      const ins = (p) => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1;
      if (ins(a) || ins(b)) continue;
      const n = Math.ceil(L / 2);
      for (let i = 1; i < n; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n;
        if (x > x0 && x < x1 && z > z0 && z < z1) return false;
      }
    }
    return true;
  }
  function plan(from, to) {
    const C = circles(), B = boxes();
    if (clear(from, to, C, B)) return [to];
    const pts = [from, ...NODES, to], n = pts.length, dd = new Array(n).fill(Infinity), prev = new Array(n).fill(-1), seen = new Array(n).fill(false);
    dd[0] = 0;
    for (let it = 0; it < n; it++) {
      let u = -1;
      for (let i = 0; i < n; i++) if (!seen[i] && (u < 0 || dd[i] < dd[u])) u = i;
      if (u < 0 || dd[u] === Infinity) break;
      seen[u] = true;
      if (u === n - 1) break;
      for (let v = 0; v < n; v++) {
        if (seen[v]) continue;
        const w = Math.hypot(pts[u][0] - pts[v][0], pts[u][1] - pts[v][1]);
        if (dd[u] + w < dd[v] && clear(pts[u], pts[v], C, B)) {
          dd[v] = dd[u] + w;
          prev[v] = u;
        }
      }
    }
    if (prev[n - 1] < 0) return [to];
    const out = [];
    for (let v = n - 1; v > 0; v = prev[v]) out.unshift(pts[v]);
    return out;
  }
  async function route(actor, to, opts = {}) {
    const isP = actor === pebble, tok = isP ? ++pTok : ++cTok, cur = () => (isP ? pTok : cTok);
    const pts = plan([actor.x, actor.y], [to.x, to.y]);
    for (const [x, y] of pts) {
      if (cur() !== tok) return false;
      if (Math.hypot(actor.x - x, actor.y - y) > 0.8) await actor.go({ x, y }, { speed: 58, ...opts });
    }
    return cur() === tok;
  }
  async function bring(actor, to, opts) {
    const key = actor === pebble ? "p" : "c";
    comp[key].busy = true;
    const ok = await route(actor, to, opts);
    return ok;
  }
  function release(key) {
    comp[key].busy = false;
    comp[key].cd = 1.2;
    hold[key] = false;
  }

  async function tockTo(i) {
    const [tx, ty] = P.TOCK[i], x0 = tock.x ?? tx, y0 = tock.y ?? ty;
    sfx.hoot();
    await tween(2.2, (k) => {
      tock.x = lerp(x0, tx, k);
      tock.y = lerp(y0, ty, k);
    }, ease.inOut);
    tock.x = tx;
    tock.y = ty;
  }

  async function clearFog() {
    sfx.whoosh();
    const f = lumi.face ?? { x: -1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    for (const p of world.fogP) {
      p.vx = (f.x / fl) * (40 + R() * 30) + (p.x - P.FOG[0]) * 0.4;
      p.vz = (f.y / fl) * (40 + R() * 30) + (p.z - P.FOG[1]) * 0.4;
    }
    for (let i = 0; i < 12; i++) fx.puff.emit(P.FOG[0] + (R() - 0.5) * 50, 6 + R() * 10, P.FOG[1] + (R() - 0.5) * 40, f.x * 30, 4, f.y * 30, 4 + R() * 3, 1.8, 0xe8dcff);
    await tween(1.8, (k) => (s.fog = 1 - k), ease.out);
    s.fog = 0;
    chime();
    say("Wuuush! Kabutnya pergi... ada rumah jamur! Mirip rumah Lumi di Kebun, tempat petualangan pertama!", 6);
    complete("A", 2.5);
  }

  async function lightLamp() {
    sfx.twinkle(4);
    await tween(1.2, (k) => (s.lamp = k), ease.out);
    s.lamp = 1;
    sparkle(P.LANTERN[0] + 4, 14, P.LANTERN[1], 14, [0xa8ffe8, 0xffffff, 0xfff2a0]);
    await wait(0.4);
    sfx.creak();
    await tween(1, (k) => (s.houseDoor = k), ease.out);
    s.houseDoor = 1;
    chime();
    say("Lentera jamur menyala! Rumah jamur bangun dan membuka pintunya. Pintunya mungil sekali...", 6);
    complete("A", 2.5);
  }

  function grabSeed() {
    flags.seedGot = true;
    s.seed.follow = true;
    chime();
    sparkle(lumi.x, 14, lumi.y, 14, [0xffe08a, 0xffffff]);
    say("Lumi menemukan Benih Cahaya di meja kecil! Bawa ke Jantung Akar di tengah.", 6);
    complete("A", 2.5);
  }

  async function giveOrb(i) {
    const sk = world.heartSockets[i];
    const x = P.HEART[0] + sk[0], z = P.HEART[1] + sk[2];
    await tween(0.6, (k) => (s.orbs[i] = k), ease.out);
    s.orbs[i] = 1;
    chime();
    sparkle(x, 8, z, 16, i === 0 ? [0xffe08a, 0xffffff] : i === 1 ? [0x8afff0, 0xffa8e8, 0xffffff] : [0x8ad0ff, 0xffffff]);
    const n = s.orbs.filter((v) => v >= 1).length;
    say(n === 1 ? "Satu hadiah sampai di Jantung Akar! Masih dua lagi." : n === 2 ? "Dua hadiah! Jantung Akar mulai berdetak pelan... satu lagi!" : "Tiga hadiah lengkap! Jantung Akar bersinar...", 5);
  }

  async function deliverSeed() {
    const sd = s.seed, sk = world.heartSockets[0];
    sd.follow = false;
    const x0 = sd.x, y0 = sd.y, z0 = sd.z, tx = P.HEART[0] + sk[0], tz = P.HEART[1] + sk[2];
    sfx.twinkle(3);
    await tween(1, (k) => {
      sd.x = lerp(x0, tx, k);
      sd.z = lerp(z0, tz, k);
      sd.y = lerp(y0, 5, k) + Math.sin(k * Math.PI) * 8;
    }, ease.inOut);
    sd.vis = false;
    await giveOrb(0);
    await checkAct1("A");
  }

  async function pushBoulder() {
    hold.p = true;
    say("Pebble, dorong batu bulatnya! Seperti di Gua Kristal dulu!", 4);
    const bx = s.boulder.x, bz = s.boulder.z;
    await bring(pebble, { x: bx - 11, y: bz + 2 });
    await pebble.go({ x: bx - 9, y: bz + 1 }, { speed: 5, anim: "push", face: 1 });
    sfx.roll();
    const [tx, tz] = P.BOULDER_TO;
    pebble.go({ x: tx - 9, y: tz }, { speed: Math.hypot(tx - bx, tz - bz) / 2.2, anim: "push", face: 1 });
    await tween(2.2, (k) => {
      s.boulder.x = lerp(bx, tx, k);
      s.boulder.z = lerp(bz, tz, k);
      s.boulder.rot = k * 5;
    }, ease.inOut);
    s.boulder.rot = 5;
    sfx.creak();
    chirp();
    say("Gelinding! Mulut gua terbuka. Di dalamnya gelap sekali...", 5);
    release("p");
    complete("B", 2);
  }

  async function wakeCrystal() {
    sfx.twinkle(5);
    await tween(1.4, (k) => (s.crystal = k), ease.out);
    s.crystal = 1;
    sparkle(P.CRYSTAL[0], 12, P.CRYSTAL[1] + 6, 18, [0x8afff0, 0xffa8e8, 0xffffff]);
    say("Kristal di dalam gua bangun dan berkilau! Seperti kristal yang bernyanyi di Gua Kristal...", 6);
    complete("B", 2.5);
  }

  async function crystalSong() {
    sfx.crystalSing();
    say("Kristal ikut bernyanyi! Cahaya pelangi melompat dari gua...", 4);
    await tween(1.6, (k) => (s.beam = k * 0.5), ease.inOut);
    for (let i = 0; i < 10; i++) {
      const k = i / 9;
      fx.spark.emit(lerp(P.CRYSTAL[0], P.HEART[0] + 11, k), 10, lerp(P.CRYSTAL[1], P.HEART[1] + 2, k), 0, 4, 0, 1.2, 1.2, [0x8afff0, 0xffa8e8, 0xfff2a0][i % 3]);
    }
    await giveOrb(1);
    await tween(1, (k) => (s.beam = 0.5 + k * 0.5), ease.in);
    s.beam = 0;
    await checkAct1("B");
  }

  async function wakeCat() {
    sfx.sprout();
    await tween(1.4, (k) => (s.catmint = k), ease.out);
    s.catmint = 1;
    s.catmintKick = 1;
    say("Tanaman mint kucing tumbuh di dekat Biscuit. Wanginya segar sekali... hidungnya bergerak!", 4);
    await wait(1.2);
    sfx.purr();
    await biscuit.wake?.();
    biscuit.mode = "awake";
    sfx.meow();
    flags.cat = true;
    await biscuit.act?.("stretch", 1.2);
    say("Biscuit bangun! 'Meong! Pagi, Lumi!' Dia siap membantu.", 5);
    comp.c.cd = 0.5;
    complete("C", 2);
  }

  async function pebbleTriesCork() {
    hold.p = true;
    await bring(pebble, { x: P.CORK[0] - 7, y: P.CORK[1] + 4 });
    pebble.go({ x: P.CORK[0] - 9, y: P.CORK[1] + 4 }, { speed: 4, anim: "push", face: 1 });
    sfx.squeak();
    await wait(1.2);
    say("Pebble menarik buah pinus sekuat tenaga... tidak bisa! Pipa akarnya perlu ditekan oleh teman yang berat.", 6);
    release("p");
  }

  async function uncork() {
    hold.p = true;
    hold.c = true;
    say("Biscuit, duduk di papan! Pebble, tarik buah pinusnya!", 4);
    await Promise.all([bring(biscuit, { x: P.LEVER[0], y: P.LEVER[1] }), bring(pebble, { x: P.CORK[0] - 7, y: P.CORK[1] + 4 })]);
    biscuit.height = 2;
    biscuit.face = -1;
    biscuit.sitting = true;
    biscuit.act?.("sit");
    sfx.creak();
    await tween(0.6, (k) => (s.lever = k), ease.out);
    pebble.go({ x: P.CORK[0] - 9, y: P.CORK[1] + 4 }, { speed: 4, anim: "push", face: -1 });
    sfx.gnaw();
    await wait(1);
    sfx.pop();
    await tween(0.9, (k) => (s.cork = k), ease.out);
    s.cork = 1;
    sfx.gush();
    for (let i = 0; i < 30; i++) fx.drop.emit(P.FOUNTAIN[0] + (R() - 0.5) * 4, 14, P.FOUNTAIN[1] + (R() - 0.5) * 4, (R() - 0.5) * 30, 12 + R() * 16, (R() - 0.5) * 30, 0.6 + R() * 0.5, 1.1, 0x9ad8ff);
    await tween(1.6, (k) => (s.water = k), ease.out);
    s.water = 1;
    chime();
    say("Pop! Buah pinus lepas dan air mengalir! Air Mancur Bulan penuh lagi, seperti di Oasis Bulan!", 6);
    biscuit.sitting = false;
    s.lever = 0;
    release("p");
    release("c");
    complete("C", 2.5);
  }

  async function waterBubble() {
    const B = s.bub.water;
    Object.assign(B, { x: P.FOUNTAIN[0], y: 8, z: P.FOUNTAIN[1] });
    sfx.blub();
    await tween(0.6, (k) => (B.on = k), ease.out);
    sfx.splash();
    const sk = world.heartSockets[2], tx = P.HEART[0] + sk[0], tz = P.HEART[1] + sk[2];
    await tween(2.4, (k) => {
      B.x = lerp(P.FOUNTAIN[0], tx, k);
      B.z = lerp(P.FOUNTAIN[1], tz, k);
      B.y = 8 + Math.sin(k * Math.PI) * 18;
    }, ease.inOut);
    sfx.pop();
    B.on = 0;
    for (let i = 0; i < 16; i++) fx.drop.emit(tx, 8, tz, (R() - 0.5) * 14, R() * 10, (R() - 0.5) * 14, 0.6, 0.8, 0x9ad8ff);
    await giveOrb(2);
    await checkAct1("C");
  }

  async function checkAct1(branch) {
    if (s.orbs.some((v) => v < 1)) {
      complete(branch, 2);
      return;
    }
    await wait(1);
    sfx.starSong();
    await tween(1.6, (k) => (s.heart = k), ease.inOut);
    s.heart = 1;
    sparkle(P.HEART[0], 14, P.HEART[1], 26, [0xffb8e8, 0xffe08a, 0xffffff]);
    say("Jantung Akar bangun! Cahayanya mengalir lewat akar menuju batang pohon...", 6);
    sfx.rumble(2);
    await tween(3, (k) => {
      s.veins = k;
      s.dawn = lerp(0, 0.35, k);
      s.fruit = lerp(0.25, 0.5, k);
    }, ease.inOut);
    s.act = 2;
    tockTo(1);
    say(`Babak dua: Batang! Pintu di batang pohon tertutup rapat. ${TOCK_LINE[1]}`, 6);
    await wait(2);
    complete(null, 4);
  }

  async function thaw() {
    sfx.twinkle(3);
    for (let i = 0; i < 18; i++) fx.drop.emit(P.WINDMILL[0] + (R() - 0.5) * 20, 20 + R() * 12, P.WINDMILL[1] + 8, 0, -2, 0, 0.5, 0.8, 0xbfe8ff);
    await tween(2, (k) => (s.ice = 1 - k), ease.inOut);
    s.ice = 0;
    chime();
    say("Esnya mencair! Kincir kecil ini mirip Kincir Beku di Bukit Salju. Brrr, sekarang dia hangat.", 6);
    complete("D", 2.5);
  }

  async function spinMill() {
    sfx.whoosh();
    s.sailSpeed = 6;
    say("Wuuush! Kincir berputar cepat... talinya menarik batu matahari ke atas!", 4);
    sfx.creak();
    await tween(2.6, (k) => (s.stoneL = k), ease.inOut);
    s.stoneL = 1;
    s.sailSpeed = 1.4;
    sfx.click();
    sparkle(P.SOCKET_L[0], P.SOCKET_Y, P.SOCKET_L[1] + 2, 14);
    chime();
    await afterStone("D");
  }

  async function afterStone(branch) {
    if (s.stoneL >= 1 && s.stoneR >= 1 && !flags.sun) {
      flags.sun = true;
      await wait(0.6);
      await tween(1.2, (k) => (s.sun = k), ease.out);
      s.sun = 1;
      sfx.starSong();
      say("Klik! Dua batu matahari masuk. Matahari di atas pintu menyala, seperti Pintu Batu Matahari di Kuil Hutan!", 6);
    } else say("Klik! Satu batu matahari masuk ke pintu. Masih ada satu lubang yang gelap.", 5);
    complete(branch, 2.5);
  }

  async function growFungi() {
    sfx.sprout();
    for (let i = 0; i < 3; i++) {
      await tween(0.7, (k) => (s.fungi[i] = k), ease.out);
      s.fungi[i] = 1;
      sparkle(FUNGI[i][0], FUNGI[i][2] + 2, FUNGI[i][1] + 3, 6, [0xffd06a, 0x9be86a]);
    }
    say("Jamur rak tumbuh seperti tangga di batang! Di atas sana ada roda gigi yang tersangkut.", 6);
    complete("E", 2.5);
  }

  async function hopTo(p, h1, hop) {
    const h0 = biscuit.height ?? 0, d = Math.hypot(p.x - biscuit.x, p.y - biscuit.y), dur = Math.max(0.6, d / 120);
    tween(dur, (k) => (biscuit.height = lerp(h0, h1, k)), ease.inOut);
    await biscuit.go(p, { hop });
    biscuit.height = h1;
  }

  async function catClimb() {
    hold.c = true;
    say("Biscuit, lompat ke atas!", 3);
    const f0 = FUNGI[0];
    await bring(biscuit, { x: f0[0] + 6, y: f0[1] + 12 });
    await biscuit.act?.("look", 0.6);
    for (let i = 0; i < 3; i++) {
      const f = FUNGI[i];
      sfx.squeak();
      await hopTo({ x: f[0], y: f[1] + 2 }, f[2] + 1, 7);
    }
    biscuit.face = -1;
    await biscuit.act?.("swat", 0.8);
    sfx.click();
    const g = s.gear, x0 = g.x, y0 = g.y, z0 = g.z, [tx, tz] = P.GEAR_DROP;
    await tween(1.2, (k) => {
      g.x = lerp(x0, tx, k);
      g.z = lerp(z0, tz, k);
      g.y = lerp(y0, 5, ease.in(k)) + Math.sin(k * Math.PI) * 6;
      g.rz = k * 8;
    }, ease.linear);
    g.y = 5;
    g.at = "ground";
    sfx.roll();
    say("Hap! Biscuit melompat dari jamur ke jamur dan menjatuhkan roda gigi!", 5);
    for (let i = 1; i >= 0; i--) await hopTo({ x: FUNGI[i][0], y: FUNGI[i][1] + 2 }, FUNGI[i][2] + 1, 5);
    await hopTo({ x: f0[0] + 6, y: f0[1] + 14 }, world.groundAt(f0[0] + 6, f0[1] + 14), 6);
    release("c");
    complete("E", 2);
  }

  async function rollGear() {
    hold.p = true;
    const g = s.gear;
    say("Pebble, gelindingkan roda giginya ke jam!", 3);
    await bring(pebble, { x: g.x - 7, y: g.z + 1 });
    sfx.roll();
    const sx = g.x, sz = g.z, tx = P.CLOCK[0] - 12, tz = P.CLOCK[1] + 10;
    pebble.go({ x: tx - 7, y: tz + 1 }, { speed: Math.hypot(tx - sx, tz - sz) / 2.2, anim: "push", face: 1 });
    await tween(2.2, (k) => {
      g.x = lerp(sx, tx, k);
      g.z = lerp(sz, tz, k);
      g.rz = -k * 10;
    }, ease.inOut);
    const [gx, gy, gz] = P.GEAR_SLOT;
    await tween(0.7, (k) => {
      g.x = lerp(tx, gx, k);
      g.z = lerp(tz, gz + 1, k);
      g.y = lerp(5, gy, k) + Math.sin(k * Math.PI) * 5;
    }, ease.inOut);
    g.y = gy;
    g.at = "clock";
    flags.gearIn = true;
    sfx.click();
    chirp();
    say("Klik! Roda gigi pas di dalam jam. Jam ini mirip jam di Menara Jam!", 5);
    release("p");
    complete("E", 2.2);
  }

  async function startClock() {
    sfx.tick(true);
    await tween(0.8, (k) => (s.clock = k), ease.out);
    s.clock = 1;
    await tween(0.3, (k) => (s.cuckoo = k), ease.out);
    sfx.cuckoo();
    await wait(0.6);
    await tween(0.3, (k) => (s.cuckoo = 1 - k), ease.in);
    s.cuckoo = 0;
    say("Tik-tok, kuk-kuk! Jam berjalan dan rantainya menarik batu matahari kedua!", 4);
    sfx.creak();
    await tween(2.4, (k) => (s.stoneR = k), ease.inOut);
    s.stoneR = 1;
    sfx.click();
    sparkle(P.SOCKET_R[0], P.SOCKET_Y, P.SOCKET_R[1] + 2, 14);
    await afterStone("E");
  }

  async function openDoor() {
    hold.p = true;
    hold.c = true;
    say("Biscuit ke papan tapak kaki, Pebble ke tombol jamur. Satu, dua, tiga!", 4);
    await Promise.all([bring(biscuit, { x: P.PLATE[0], y: P.PLATE[1] }), bring(pebble, { x: P.BUTTON[0] - 5, y: P.BUTTON[1] + 2 })]);
    biscuit.face = 1;
    biscuit.sitting = true;
    biscuit.act?.("sit");
    tween(0.4, (k) => (s.plate = k), ease.out);
    await pebble.go({ x: P.BUTTON[0] - 3, y: P.BUTTON[1] + 2 }, { speed: 6, anim: "push", face: 1 });
    await tween(0.3, (k) => (s.button = k), ease.out);
    sfx.click();
    sfx.rumble(2.6);
    await tween(2.6, (k) => (s.door = k), ease.inOut);
    s.door = 1;
    chime();
    say("Pintu Batu Matahari terbuka! Di dalam batang ada Getah Bintang yang berkilau seperti madu emas.", 6);
    biscuit.sitting = false;
    tween(0.4, (k) => {
      s.plate = 1 - k;
      s.button = 1 - k;
    });
    release("p");
    release("c");
    complete(null, 2.5);
  }

  async function sapUp() {
    const B = s.bub.sap, sp = s.sap;
    Object.assign(B, { x: sp.x, y: sp.y, z: sp.z });
    sfx.blub();
    await tween(0.7, (k) => (B.on = k), ease.out);
    say("Getah Bintang melayang di dalam gelembung... naik, naik, ke puncak pohon!", 5);
    await tween(3, (k) => {
      sp.y = lerp(6, 40, k);
      B.y = sp.y;
    }, ease.in);
    sp.vis = false;
    B.on = 0;
    sfx.starSong();
    await tween(3, (k) => {
      s.veins = 1 + k * 1.2;
      s.fruit = lerp(0.5, 1.1, k);
      s.dawn = lerp(0.35, 0.65, k);
    }, ease.inOut);
    sfx.rustle();
    say("Mahkota pohon bersinar! Lihat... dahan-dahan besar turun pelan-pelan, seperti tangan yang mengulur.", 6);
    sfx.rumble(3);
    await Promise.all([
      tween(3.4, (k) => (s.platL = 1 - k), ease.inOut),
      wait(0.6).then(() => tween(3.4, (k) => (s.platR = 1 - k), ease.inOut)),
      wait(1).then(() => tween(3.6, (k) => (s.nest = 1 - k), ease.out)),
    ]);
    s.platL = 0;
    s.platR = 0;
    s.nest = 0;
    s.act = 3;
    ST[1].vis = true;
    ST[1].b = 0.45;
    tockTo(2);
    say(`Babak tiga: Mahkota! Tiga bintang kecil masih tidur di dahan. Bawa mereka ke Sarang Bintang! ${TOCK_LINE[2]}`, 7);
    complete(null, 4);
  }

  async function starToNest(i) {
    const st = ST[i], [dx, dy, dz] = world.nestSpot[i];
    const x0 = st.x, y0 = st.y, z0 = st.z, tx = P.NEST[0] + dx, ty = dy + 2, tz = P.NEST[1] + dz;
    st.sleep = 0;
    sfx.twinkle(4);
    await tween(0.8, (k) => (st.b = lerp(st.b, 1.3, k)), ease.out);
    const L = Math.hypot(tx - x0, tz - z0);
    await tween(Math.max(2, L / 70), (k) => {
      st.x = lerp(x0, tx, k);
      st.z = lerp(z0, tz, k);
      st.y = lerp(y0, ty, k) + Math.sin(k * Math.PI) * 40;
      st.spin = k * 12;
      st.s = lerp(1, 0.7, k);
    }, ease.inOut);
    Object.assign(st, { x: tx, y: ty, z: tz, spin: 0, s: 0.7, b: 1.1 });
    flags.nested[i] = true;
    chime();
    sparkle(tx, ty + 4, tz, 14);
    const n = flags.nested.filter(Boolean).length;
    say(n === 3 ? "Tiga bintang kecil di Sarang Bintang! Mereka berbisik... mereka punya lagu untuk Lumi." : n === 2 ? "Dua bintang di sarang! Satu lagi masih tidur di dahan." : "Satu bintang kecil sampai di sarang! Masih dua lagi.", 6);
  }

  async function lightLighthouse() {
    sfx.twinkle(4);
    await tween(1.2, (k) => (s.lamp3 = k), ease.out);
    s.lamp3 = 1;
    ST[0].vis = true;
    ST[0].b = 0.35;
    chime();
    say("Mercusuar menyala, seperti Mercusuar Kecil di pantai! Sinarnya menemukan bintang kecil tidur di dalam awan, di atas lonceng.", 7);
    complete("G", 2.5);
  }

  async function blowCloud() {
    sfx.whoosh();
    await tween(2, (k) => (s.cloud = 1 - k), ease.out);
    s.cloud = 0;
    say("Awan terbang pergi! Ada lonceng pelangi, seperti di Istana Awan. Bintang kecil tidur di atasnya... zzz.", 6);
    complete("G", 2.5);
  }

  async function ringBell() {
    hold.p = true;
    hold.c = true;
    say("Pebble, naik ke punggung Biscuit! Tarik talinya!", 4);
    const bx = P.BELL[0], bz = P.BELL[1] + 4;
    await Promise.all([bring(biscuit, { x: bx - 3, y: bz }), bring(pebble, { x: bx - 12, y: bz + 4 })]);
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 6 });
    pebble.riding = biscuit;
    chirp();
    biscuit.face = 1;
    biscuit.act?.("stretch", 2.4);
    await wait(0.8);
    sfx.squeak();
    for (let i = 0; i < 3; i++) {
      s.bellSwing = 1;
      sfx.bell(i === 2);
      await wait(0.8);
    }
    say("Dong! Dong! Bintang kecil bangun dan terbang ke Sarang Bintang!", 4);
    pebble.riding = null;
    pebble.x = biscuit.x - 8;
    pebble.y = biscuit.y + 4;
    release("p");
    release("c");
    await starToNest(0);
    complete("G", 2);
  }

  function enterCastle() {
    flags.castleIn = true;
    sfx.twinkle(3);
    say("Lumi masuk ke istana bulan mungil, seperti Kastil Bulan! Bintang kecil tidur di bantal. Dia terlalu berat untuk Lumi yang mungil...", 7);
    complete("H", 2.5);
  }

  async function castleBubble() {
    const st = ST[1], B = s.bub.star;
    Object.assign(B, { x: st.x, y: st.y, z: st.z });
    sfx.blub();
    await tween(0.6, (k) => (B.on = k), ease.out);
    await tween(1.6, (k) => {
      st.y = lerp(9, 30, k);
      B.y = st.y;
    }, ease.inOut);
    sfx.pop();
    B.on = 0;
    say("Bintang kecil melayang keluar dari istana... dan terbang!", 3);
    await starToNest(1);
    complete("H", 2);
  }

  async function growDandelion() {
    sfx.sprout();
    await tween(2.4, (k) => (s.dandelion = k), ease.out);
    s.dandelion = 1;
    ST[2].vis = true;
    ST[2].b = 0.5;
    chime();
    say("Tunasnya jadi bunga dandelion raksasa! Di dalam bulu-bulunya ada bintang kecil yang tidur.", 6);
    complete("I", 2.5);
  }

  async function blowDandelion() {
    sfx.whoosh();
    const f = lumi.face ?? { x: 1, y: 0 };
    for (let i = 0; i < 26; i++) fx.leaf.emit(P.POT[0] + (R() - 0.5) * 10, 34 + (R() - 0.5) * 10, P.POT[1] + (R() - 0.5) * 6, f.x * 30 + (R() - 0.5) * 20, 8 + R() * 10, f.y * 30 + (R() - 0.5) * 20, 1 + R(), 2.6, 0xffffff);
    await tween(1, (k) => (s.fluff = 1 - k), ease.out);
    s.fluff = 0;
    say("Bulu dandelion beterbangan! Bintang kecil ikut lepas...", 3);
    await starToNest(2);
    complete("I", 2);
  }

  async function playSong() {
    playing = true;
    seq = 0;
    s.glyph.fill(0);
    if (s.glyphShow < 1) await tween(1, (k) => (s.glyphShow = k), ease.out);
    s.glyphShow = 1;
    await wait(0.5);
    for (let i = 0; i < 6; i++) {
      s.glyph[i] = 1;
      sfx.note(SEQ[i]);
      const sp = world.glyphs.spots[i];
      sparkle(sp[0], sp[1], sp[2], 6, [world.glyphs.colors[i], 0xffffff]);
      await wait(0.75);
      s.glyph[i] = 0.12;
      await wait(0.2);
    }
    s.glyph.fill(0);
    playing = false;
  }

  async function listen() {
    say("Bintang-bintang bernyanyi. Lihat gambar yang menyala, dan ingat urutannya!", 5);
    await playSong();
    flags.listened = true;
    goTo("j_repeat");
  }

  async function replay() {
    await wait(0.8);
    say("Dengarkan sekali lagi...", 3);
    await playSong();
    say("Giliran Lumi! Mulai dari awal, ya.", 4);
  }

  function seqSkill(id) {
    if (playing) return true;
    if (id === SEQ[seq]) {
      s.glyph[seq] = 1;
      sfx.note(id);
      const sp = world.glyphs.spots[seq];
      sparkle(sp[0], sp[1], sp[2], 10, [world.glyphs.colors[seq], 0xffffff]);
      seq++;
      if (seq >= 6) act(finale);
      else if (seq === 3) flavour("Bagus! Setengah lagu sudah benar...");
      return true;
    }
    sfx.wrong();
    s.glyph.fill(0);
    const was = seq;
    seq = 0;
    say(was ? "Hmm, nadanya lain. Tidak apa-apa! Kita dengar lagi dari awal." : `Hmm, bukan itu nada pertama. Coba ingat gambar pertama yang menyala!`, 5);
    if (was >= 2) act(replay);
    return true;
  }

  async function finale() {
    pTok++;
    cTok++;
    hold.p = true;
    hold.c = true;
    comp.p.busy = true;
    comp.c.busy = true;
    pebble.riding = null;
    biscuit.sitting = false;
    sfx.starSong();
    say("Lagu Bintang lengkap! Bintang-bintang kecil bersinar terang sekali...", 5);
    for (let i = 0; i < 6; i++) s.glyph[i] = 1;
    await tween(2, (k) => {
      for (const st of ST) {
        st.b = 1.1 + k * 1.2;
        st.y += 0.3;
      }
      s.veins = 2.2 + k * 0.8;
    }, ease.inOut);
    sfx.rumble(2.4);
    say("Hoaaam... Pohon Bintang membuka matanya!", 4);
    await tween(2.4, (k) => (s.wake = k), ease.inOut);
    s.wake = 1;
    sfx.hoot();
    say("Pohon Bintang: 'Terima kasih, Lumi, Pebble, Biscuit, dan Tock! Sekarang... bintang pagi, terbanglah!'", 6);
    tween(1.2, (k) => (s.glyphShow = 1 - k), ease.in);
    lumi.glowing = false;
    ui.setGlow?.(false);
    if (lumi.small) {
      lumi.small = false;
      ui.setSkill?.("shrink", false);
    }
    const p0 = ST.map((st) => [st.x, st.y, st.z]);
    tween(2.4, (k) => {
      ST.forEach((st, i) => {
        st.y = p0[i][1] + k * 90;
        st.z = p0[i][2] - k * 40;
        st.spin = k * 10;
      });
    }, ease.in).then(() => ST.forEach((st) => (st.vis = false)));
    sfx.fanfare();
    await tween(3, (k) => {
      s.rise = k;
      s.dawn = lerp(0.65, 1, k);
      s.party = k;
      s.fruit = lerp(1.1, 1.8, k);
    }, ease.inOut);
    s.sailSpeed = 3;
    s.bellSwing = 1;
    s.hiveKick = 1;
    s.volcanoKick = 1;
    s.shipKick = 1;
    s.pineKick = 1;
    s.ring = 1;
    s.cuckoo = 1;
    sfx.bell();
    sfx.cuckoo();
    pebble.go({ x: P.NEST[0] - 16, y: P.NEST[1] + 18 }, { hop: 8 });
    biscuit.go({ x: P.NEST[0] + 16, y: P.NEST[1] + 18 }, { hop: 8 }).then(() => biscuit.act?.("purr", 3));
    for (let i = 0; i < 3; i++) {
      sfx.twinkle(5);
      sparkle(120 + i * 60, 40, 200, 18, [0xfff2a0, 0xd8e8ff, 0xffd06a, 0xffa8e8]);
      await wait(0.5);
    }
    sfx.purr();
    chirp();
    await lumi.flyTo({ x: P.NEST[0], y: P.NEST[1] + 30 });
    await celebrate("Hore! Pohon Bintang bangun, dan bintang-bintang pagi naik ke langit fajar! Semua teman merayakan bersama!");
  }

  const nearHeart = (r = 24) => dist(P.HEART[0], P.HEART[1] + 8) < r;
  const nearFog = (r = 60) => dist(P.FOG[0], P.FOG[1]) < r;
  const nearLantern = (r = 34) => dist(P.LANTERN[0], P.LANTERN[1] + 4) < r;
  const nearCave = (r = 42) => dist(P.MOUTH[0], P.MOUTH[1] + 6) < r;
  const nearCat = (r = 40) => dist(biscuit.x, biscuit.y) < r;
  const nearPebble = (r = 30) => dist(pebble.x, pebble.y) < r;
  const nearFountain = (r = 38) => dist(P.FOUNTAIN[0], P.FOUNTAIN[1] + 6) < r;
  const nearMill = (r = 40) => dist(P.WINDMILL[0], P.WINDMILL[1] + 10) < r;
  const nearFungi = (r = 40) => dist(FUNGI[0][0] + 4, FUNGI[0][1] + 12) < r;
  const nearClock = (r = 44) => dist(P.CLOCK[0], P.CLOCK[1] + 12) < r;
  const nearDoor = (r = 44) => dist(DOOR.x, DOOR.front + 10) < r;
  const nearNest = (r = 60) => dist(P.NEST[0], P.NEST[1] + 10) < r;
  const nearLight = (r = 40) => dist(P.LIGHTHOUSE[0], P.LIGHTHOUSE[1] + 8) < r;
  const nearBell = (r = 40) => dist(P.BELL[0], P.BELL[1] + 8) < r;
  const nearCastle = (r = 36) => dist(317, CASTLE.z1) < r;
  const nearPot = (r = 36) => dist(P.POT[0], P.POT[1] + 6) < r;
  const nearHive = (r = 34) => dist(P.HIVE[0], P.HIVE[1] + 6) < r;
  const nearVolcano = (r = 36) => dist(P.VOLCANO[0], P.VOLCANO[1] + 10) < r;
  const nearRing = (r = 32) => dist(P.RING[0], P.RING[1]) < r;
  const nearShip = (r = 30) => dist(P.SHIP[0], P.SHIP[1] + 6) < r;
  const nearPine = (r = 30) => dist(P.PINECONE[0], P.PINECONE[1] + 6) < r;
  const act2Lock = "Batang pohon masih tidur. Bangunkan Jantung Akar di bawah dulu, ya.";
  const repeating = () => api.step === "j_repeat" && flags.listened && nearNest(80);

  function onGlow() {
    if (repeating()) return seqSkill("glow");
    if (!lumi.glowing) return;
    if (s.act === 1) {
      if (s.fog > 0.01 && nearFog(54)) return flavour("Cahaya Lumi tenggelam di kabut tebal... kabutnya harus pergi dulu.");
      if (s.lamp < 1 && nearLantern()) {
        if (s.fog > 0.01) return flavour("Lentera jamur berkedip... tapi kabut tebal menelan cahayanya.");
        return act(lightLamp);
      }
      if (nearCave()) {
        if (s.boulder.rot <= 0) return flavour("Cahaya Lumi menyinari batu bulat. Batu itu menutupi mulut gua...");
        if (s.crystal < 1) return act(wakeCrystal);
        return flavour("Kristal berkilau makin terang. Dia menunggu sebuah lagu...");
      }
      if (!flags.cat && nearCat(36)) return flavour("Cahaya Lumi hangat sekali... Biscuit malah tidur makin nyenyak. Purrr.");
      if (nearHeart()) return flavour("Jantung Akar berkilau sedikit. Dia butuh tiga hadiah: benih, pelangi, dan air.");
    }
    if (s.act >= 2) {
      if (s.act === 2 && s.ice > 0 && nearMill()) return act(thaw);
      if (nearDoor(40) && s.act === 2) return flavour(s.sun ? "Matahari di pintu bersinar makin hangat." : "Dua lubang bulat di pintu batu masih gelap.");
    } else if (nearMill()) return flavour(`Kincir kecil membeku dan berkilau. ${act2Lock}`);
    if (s.act >= 3) {
      if (s.lamp3 < 1 && nearLight()) return act(lightLighthouse);
      if (nearPine()) return flavour("Buah pinus emas berkilau seperti bintang! Tapi... itu cuma buah pinus yang mengkilap.");
      if (nearCastle()) return flavour("Jendela istana bulan berkilau. Ada yang tidur di dalam...");
    }
    if (nearRing()) {
      s.ring = 1;
      return flavour("Jamur-jamur kecil menyala dan menari! Cantik sekali... tapi tidak ada yang terbuka.");
    }
    if (nearVolcano()) {
      s.volcanoKick = 0.6;
      return flavour("Gunung api mungil bersinar oranye. Dia tersenyum hangat.");
    }
    if (dist(tock.x ?? 0, tock.y ?? 0) < 26) return flavour("Mata Tock berkilau seperti dua bulan kecil. 'Huu-huu!'");
  }

  function onGust() {
    if (repeating()) return seqSkill("gust");
    if (s.act === 1 && s.fog > 0.01 && (nearFog(50) || facing(P.FOG[0], P.FOG[1], 90))) return act(clearFog);
    if (s.act === 2 && s.ice <= 0 && s.stoneL < 1 && facing(P.WINDMILL[0], P.WINDMILL[1], 80)) return act(spinMill);
    if (s.act === 2 && s.ice > 0 && facing(P.WINDMILL[0], P.WINDMILL[1], 70)) return flavour("Baling-baling beku tidak mau berputar. Kriiik... esnya keras sekali.");
    if (s.act === 1 && facing(P.WINDMILL[0], P.WINDMILL[1], 60)) return flavour(`Kincir kecil membeku. ${act2Lock}`);
    if (s.act >= 3) {
      if (s.cloud > 0.01 && facing(P.BELL[0], P.BELL[1] + 4, 80)) {
        if (s.lamp3 < 1) return flavour("Awan gelap di atas lonceng bergoyang... tapi terlalu gelap untuk melihat isinya. Mungkin butuh sinar terang dulu.");
        return act(blowCloud);
      }
      if (s.dandelion >= 1 && !flags.nested[2] && facing(P.POT[0], P.POT[1], 80)) return act(blowDandelion);
      if (s.dandelion < 1 && nearPot()) return flavour("Angin meniup tunas kecil di pot. Tunasnya masih terlalu kecil.");
      if (facing(P.SHIP[0], P.SHIP[1], 60)) {
        s.shipKick = 1;
        return flavour("Layar kapal kecil menggembung! Kapal bergoyang, seperti di Teluk Kapal Karam. Tapi kapalnya tidak bisa berlayar di dahan.");
      }
      if (facing(P.PINECONE[0], P.PINECONE[1], 60)) {
        s.pineKick = 1;
        return flavour("Buah pinus emas berputar-putar! Wuuu... lucu, tapi itu bukan bintang.");
      }
    }
    if (facing(P.HIVE[0], P.HIVE[1], 50)) {
      s.hiveKick = 1;
      sfx.buzz();
      return flavour("Bzzz! Lebah-lebah terbang berputar. 'Hei, jangan tiup rumah kami!' Maaf, lebah!");
    }
    if (facing(P.VOLCANO[0], P.VOLCANO[1], 55)) {
      s.volcanoKick = 1;
      sfx.puff();
      for (let i = 0; i < 6; i++) fx.puff.emit(P.VOLCANO[0] + (R() - 0.5) * 4, 16, P.VOLCANO[1], (R() - 0.5) * 6, 10, (R() - 0.5) * 6, 2.5, 1.6, 0xf4e4ff);
      return flavour("Puff! Gunung api mungil mengeluarkan cincin asap. Dia tertawa kecil.");
    }
    if (!flags.cat && facing(biscuit.x, biscuit.y, 40)) return flavour("Bulu Biscuit berkibar. Dia menggulung lebih rapat... zzz.");
    if (nearRing()) {
      s.ring = 0.6;
      return flavour("Jamur-jamur kecil bergoyang kena angin. Hihi!");
    }
  }

  function onGrow() {
    if (repeating()) return seqSkill("grow");
    if (s.act === 1 && !flags.cat && nearCat(42)) return act(wakeCat);
    if (s.act === 2 && s.fungi[2] < 1 && nearFungi(44)) return act(growFungi);
    if (s.act === 1 && nearFungi(40)) return flavour(`Batang pohon bergetar sedikit. ${act2Lock}`);
    if (s.act >= 3 && s.dandelion < 1 && nearPot(38)) return act(growDandelion);
    if (s.act >= 3 && nearPot(38)) return flavour("Dandelion sudah tinggi sekali!");
    if (nearRing()) {
      s.ring = 1;
      return flavour("Jamur-jamur kecil tumbuh besar... lalu mengecil lagi. Mereka suka bermain!");
    }
    if (nearHive()) {
      s.hiveKick = 0.5;
      return flavour("Bunga-bunga kecil mekar di dekat sarang lebah. Lebah senang! Bzzz...");
    }
    if (nearHeart()) return flavour("Rumput kecil tumbuh di sekitar Jantung Akar. Dia butuh hadiah lain...");
    if (s.act === 1 && nearMill()) return flavour("Lumut tumbuh di kaki kincir yang beku.");
    flavour("Bunga-bunga kecil mekar di sekitar Lumi... cantik, tapi tidak terjadi apa-apa.");
  }

  function onBubble() {
    if (repeating()) return seqSkill("bubble");
    if (s.act === 1 && s.water >= 1 && s.orbs[2] < 1 && nearFountain(40)) return act(waterBubble);
    if (s.act === 1 && s.water < 1 && nearFountain(40)) return flavour("Gelembung kosong memantul di air mancur kering... pop! Belum ada airnya.");
    if (s.act === 2 && s.door >= 1 && s.sap.vis && nearDoor(46)) return act(sapUp);
    if (s.act === 2 && nearDoor(46)) return flavour("Gelembung memantul di pintu batu. Pop! Pintunya masih tertutup.");
    if (s.act >= 3 && !flags.nested[1] && lumi.small && (inCastle(lumi.x, lumi.y) || dist(ST[1].x, ST[1].z) < 16)) return act(castleBubble);
    if (s.act >= 3 && !flags.nested[1] && nearCastle(40)) return flavour("Gelembung memantul di dinding istana bulan. Pop! Bintangnya ada di dalam.");
    if (s.act >= 3 && nearPine()) {
      s.pineKick = 0.6;
      return flavour("Buah pinus emas melayang sebentar... lalu turun lagi. Pop!");
    }
    if (nearHive()) {
      s.hiveKick = 0.6;
      return flavour("Gelembung berisi sedikit madu! Lebah mengejarnya. Pop!");
    }
    if (nearCat(30)) return flavour(flags.cat ? "Biscuit menepuk gelembung. Pop! Kucing tidak suka melayang." : "Gelembung pecah di hidung Biscuit. Hachi! Dia tidur lagi.");
    if (nearPebble(30)) return flavour("Pebble melayang sebentar dalam gelembung, tertawa, lalu pop! 'Lagi, lagi!'");
  }

  function onSong() {
    if (repeating()) return seqSkill("song");
    if (s.act === 1 && s.crystal >= 1 && s.orbs[1] < 1 && nearCave(48)) {
      if (!lumi.glowing) return flavour("Kristal bergumam pelan di gelap... dia ingin melihat cahaya Lumi sambil mendengar lagunya.");
      return act(crystalSong);
    }
    if (s.act === 1 && nearCave(48)) return flavour(s.boulder.rot <= 0 ? "Ada yang berdenting pelan di balik batu bulat..." : "Lagu Lumi bergema di gua yang gelap. Ting... ada yang menjawab dalam gelap.");
    if (s.act === 1 && !flags.cat && nearCat(40)) return flavour("Biscuit mendengkur mengikuti lagu, tapi tetap tidur. Pagi ini dia butuh sesuatu yang wangi...");
    if (s.act === 2 && flags.gearIn && s.clock <= 0 && nearClock()) return act(startClock);
    if (s.act === 2 && !flags.gearIn && nearClock()) return flavour("Jam kecil bersenandung... tapi ada lubang kosong untuk roda gigi.");
    if (s.act === 1 && nearClock()) return flavour(`Jam kecil diam saja. ${act2Lock}`);
    if (nearHive()) {
      s.hiveKick = 0.8;
      sfx.buzz();
      return flavour("Lebah-lebah menari mengikuti lagu, seperti di Taman Lebah! Madu menetes manis.");
    }
    if (nearVolcano()) {
      s.volcanoKick = 1;
      sfx.hiccup();
      return flavour("Gunung api mungil cegukan... hik! Lalu tertawa. Dia ingat lagu Lumi!");
    }
    if (nearRing()) {
      s.ring = 1;
      return flavour("Jamur-jamur kecil bernyanyi 'la-la-la'! Mereka ikut menari.");
    }
    if (s.act >= 3 && nearShip()) {
      s.shipKick = 0.6;
      return flavour("Kapal kecil bergoyang mengikuti lagu. Dia rindu laut.");
    }
    if (dist(tock.x ?? 0, tock.y ?? 0) < 30) {
      sfx.hoot();
      return flavour("Tock ikut bernyanyi. 'Huu-huu! Huu-huu!'");
    }
    if (flags.cat && nearCat(36)) {
      biscuit.act?.("purr");
      sfx.purr();
      return flavour("Biscuit mendengkur mengikuti irama. Purrr...");
    }
    flavour("Lagu Lumi terbang ke daun-daun... Pohon Bintang bergumam dalam tidurnya.");
  }

  function onShrink() {
    if (repeating()) return seqSkill("shrink");
    if (!lumi.small) {
      if (inHouse(lumi.x, lumi.y) || inCastle(lumi.x, lumi.y)) flavour("Lumi jadi besar lagi... wah, sempit! Untuk keluar, jadi kecil dulu ya.");
      return;
    }
    if (s.act === 1 && s.houseDoor < 1 && dist(HOUSE.x, HOUSE.front) < 40) return flavour("Lumi jadi mungil! Tapi pintu rumah jamur masih tertutup rapat.");
    if (nearPebble(30)) return flavour("Sekarang Lumi hampir sebesar Pebble! Pebble tertawa, 'Hai, teman kecil!'");
    if (flags.cat && nearCat(34)) return flavour("Biscuit menatap Lumi yang mungil dengan mata bulat besar. 'Meong?'");
  }

  function onAction(tag) {
    if (acting) return;
    switch (tag) {
      case "glow": return onGlow();
      case "gust": return onGust();
      case "grow": return onGrow();
      case "bubble": return onBubble();
      case "song": return onSong();
      case "shrink": return onShrink();
      case "house":
        if (s.fog > 0.01) return flavour("Ada sesuatu di balik kabut... bentuknya bulat seperti jamur.");
        if (s.houseDoor < 1) return flavour("Rumah jamur tertidur. Pintunya tertutup, dan lentera di dekatnya padam.");
        if (flags.seedGot) return flavour("Rumah jamur yang hangat. Terima kasih, rumah jamur!");
        return flavour(lumi.small ? "Pintunya pas sekali untuk Lumi yang mungil. Terbang masuk!" : "Pintunya mungil sekali... Lumi terlalu besar untuk masuk.");
      case "lantern":
        return flavour(s.lamp >= 1 ? "Lentera jamur bersinar hijau lembut." : "Lentera jamur padam. Dia ingin sedikit sinar.");
      case "ring":
        s.ring = 1;
        return flavour("Lingkaran jamur peri! Mereka melompat-lompat. Lucu, tapi tidak ada yang terjadi.");
      case "heart":
        if (s.seed.follow) return act(deliverSeed);
        if (s.heart >= 1) return flavour("Jantung Akar berdetak hangat. Dug... dug...");
        return flavour(`Jantung Akar butuh tiga hadiah: Benih Cahaya, sinar pelangi, dan air segar. Sudah ada ${s.orbs.filter((v) => v >= 1).length}.`);
      case "boulder":
        if (s.boulder.rot <= 0) return act(pushBoulder);
        return;
      case "cave":
        if (s.boulder.rot <= 0) return flavour("Gua di bawah akar ditutup batu bulat yang besar.");
        if (s.crystal < 1) return flavour("Gua itu gelap gulita. Tidak kelihatan apa-apa...");
        return flavour(s.orbs[1] >= 1 ? "Kristal bersenandung pelan. Terima kasih, kristal!" : "Kristal berkilau. Dia ingin bernyanyi bersama Lumi.");
      case "fountain":
        if (s.water >= 1) return flavour(s.orbs[2] >= 1 ? "Air mancur bulan bergemericik." : "Air mancur penuh air segar. Air itu ingin dibawa ke Jantung Akar...");
        if (!flags.cat) return act(pebbleTriesCork);
        return act(uncork);
      case "windmill":
        if (s.act < 2) return flavour(`Kincir kecil membeku. ${act2Lock}`);
        if (s.ice > 0) return flavour("Kincir kecil membeku. Brrr... dingin sekali.");
        return flavour(s.stoneL >= 1 ? "Kincir berputar riang. Wuuung..." : "Kincir sudah hangat. Baling-balingnya menunggu angin.");
      case "fungi":
        if (s.act < 2) return flavour(`Ada roda gigi berkilau tinggi di dahan. ${act2Lock}`);
        if (s.gear.at !== "trunk") return flavour("Tangga jamur rak berwarna emas. Kuat sekali!");
        if (s.fungi[2] < 1) return flavour("Roda gigi tersangkut tinggi di dahan. Batangnya licin, tidak ada pijakan.");
        if (!flags.cat) return flavour("Butuh teman yang pandai melompat.");
        return act(catClimb);
      case "gear":
        if (s.gear.at !== "ground") return;
        return act(rollGear);
      case "clock":
        if (s.act < 2) return flavour(`Jam kecil diam. ${act2Lock}`);
        if (!flags.gearIn) return flavour("Jam kecil diam. Ada lubang bulat kosong di depannya.");
        return flavour(s.clock > 0 ? "Tik-tok, tik-tok. Jamnya berjalan!" : "Roda giginya sudah pas. Jam menunggu musik...");
      case "door":
        if (s.act < 2) return flavour(`Pintu batu besar di batang. ${act2Lock}`);
        if (s.door >= 1) return flavour(s.sap.vis ? "Getah Bintang berkilau di dalam. Dia berat, tapi ingin naik ke puncak." : "Batangnya bercahaya dari dalam.");
        if (!(s.stoneL >= 1 && s.stoneR >= 1)) return flavour(s.stoneL >= 1 || s.stoneR >= 1 ? "Pintu Batu Matahari terkunci. Satu lubang matahari sudah terisi, satu lagi masih gelap." : "Pintu Batu Matahari terkunci. Dua lubang bulat di atasnya masih gelap.");
        return act(openDoor);
      case "hive":
        s.hiveKick = 0.7;
        sfx.buzz();
        return flavour("Sarang lebah dari Taman Lebah! 'Bzzz, selamat pagi, Lumi!'");
      case "volcano":
        s.volcanoKick = 0.8;
        sfx.hiccup();
        return flavour("Gunung api mungil! Hik! Dia masih suka cegukan kecil.");
      case "nest":
        if (!flags.nested.every(Boolean)) return flavour(`Sarang Bintang menunggu tiga bintang kecil. Sudah ada ${flags.nested.filter(Boolean).length}.`);
        if (!flags.listened) return act(listen);
        seq = 0;
        s.glyph.fill(0);
        return act(replay);
      case "lighthouse":
        return flavour(s.lamp3 >= 1 ? "Mercusuar bersinar berputar-putar." : "Mercusuar kecil di dahan. Lampunya padam...");
      case "bell":
        if (s.cloud > 0.01) return flavour("Lonceng tertutup awan tebal.");
        if (flags.nested[0]) return flavour("Lonceng pelangi berayun pelan. Ding...");
        return act(ringBell);
      case "ship":
        s.shipKick = 0.6;
        return flavour("Kapal kecil dari Teluk Kapal Karam! Dia berlabuh di dahan untuk istirahat.");
      case "castle":
        if (flags.nested[1]) return flavour("Istana bulan mungil. Bantalnya kosong sekarang.");
        return flavour(lumi.small ? "Gerbangnya pas untuk Lumi yang mungil. Terbang masuk!" : "Istana bulan mungil. Gerbangnya kecil sekali... Lumi terlalu besar.");
      case "pot":
        return flavour(s.dandelion >= 1 ? "Dandelion raksasa. Bulunya lembut sekali." : "Pot tanah liat dengan tunas kecil yang bermimpi.");
      case "pinecone":
        s.pineKick = 0.6;
        return flavour("Buah pinus emas! Pebble berbisik, 'Aku jago mendorong buah pinus, ingat?' Tapi ini bukan bintang.");
      case "pebble":
        if (comp.p.busy) return;
        if (s.boulder.rot <= 0 && dist(s.boulder.x, s.boulder.z) < 50) return act(pushBoulder);
        if (s.act === 1 && s.water < 1 && nearFountain(50)) return onAction("fountain");
        if (s.act === 2 && s.gear.at === "ground" && dist(s.gear.x, s.gear.z) < 50) return act(rollGear);
        if (s.act === 2 && s.door < 1 && s.stoneL >= 1 && s.stoneR >= 1 && nearDoor(56)) return act(openDoor);
        if (s.act >= 3 && s.cloud <= 0.01 && !flags.nested[0] && nearBell(50)) return act(ringBell);
        chirp();
        return flavour("Pebble mencicit senang. 'Aku siap membantu, Lumi!'");
      case "biscuit":
        if (!flags.cat) return flavour("Biscuit tidur pulas di akar yang hangat. Hidungnya bergerak-gerak, mencium-cium...");
        if (comp.c.busy) return;
        if (s.act === 1 && s.water < 1 && nearFountain(56)) return act(uncork);
        if (s.act === 2 && s.fungi[2] >= 1 && s.gear.at === "trunk" && nearFungi(56)) return act(catClimb);
        if (s.act === 2 && s.fungi[2] < 1 && nearFungi(56)) return flavour("Biscuit melihat ke atas batang. 'Meong... terlalu tinggi dan licin.'");
        if (s.act === 2 && s.gear.at === "ground" && dist(s.gear.x, s.gear.z) < 40) return flavour("Biscuit menyentuh roda gigi dengan kaki... mendorong itu tugas Pebble.");
        if (s.act === 2 && s.door < 1 && s.stoneL >= 1 && s.stoneR >= 1 && nearDoor(56)) return act(openDoor);
        if (s.act >= 3 && s.cloud <= 0.01 && !flags.nested[0] && nearBell(50)) return act(ringBell);
        biscuit.act?.("purr");
        sfx.purr();
        return flavour("Biscuit menggosokkan kepalanya ke Lumi. Purrr...");
    }
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [target, skill0] = goal.split("|");
    const skill = skill0 === "seq" ? SEQ[seq] : skill0;
    let p = null;
    if (target === "fog") p = { x: P.FOG[0] + 30, y: P.FOG[1] + 10 };
    else if (target === "lantern") p = { x: P.LANTERN[0], y: P.LANTERN[1] + 6 };
    else if (target === "house") p = lumi.small ? { x: HOUSE.x, y: HOUSE.z } : { x: HOUSE.x, y: HOUSE.front + 6 };
    else if (target === "heart") p = { x: P.HEART[0], y: P.HEART[1] + 13 };
    else if (target === "boulder") p = { x: s.boulder.x - 4, y: s.boulder.z + 8 };
    else if (target === "cave") p = { x: P.MOUTH[0], y: P.MOUTH[1] + 8 };
    else if (target === "biscuit") p = { x: biscuit.x, y: biscuit.y + 8 };
    else if (target === "fountain") p = { x: P.FOUNTAIN[0] + 4, y: P.FOUNTAIN[1] + 13 };
    else if (target === "windmill") p = { x: P.WINDMILL[0], y: P.WINDMILL[1] + 16 };
    else if (target === "fungi") p = { x: FUNGI[0][0] + 4, y: FUNGI[0][1] + 13 };
    else if (target === "gear") p = { x: s.gear.x, y: s.gear.z + 6 };
    else if (target === "clock") p = { x: P.CLOCK[0], y: P.CLOCK[1] + 14 };
    else if (target === "door") p = { x: DOOR.x, y: DOOR.front + 12 };
    else if (target === "lighthouse") p = { x: P.LIGHTHOUSE[0] + 4, y: P.LIGHTHOUSE[1] + 12 };
    else if (target === "bell") p = { x: P.BELL[0], y: P.BELL[1] + 12 };
    else if (target === "castle") p = lumi.small ? { x: 317, y: 40 } : { x: 317, y: CASTLE.z1 + 7 };
    else if (target === "pot") p = { x: P.POT[0], y: P.POT[1] + 10 };
    else if (target === "nest") p = { x: P.NEST[0], y: P.NEST[1] + 14 };
    if (!p) return null;
    if (skill === "shrink" && lumi.small) return p;
    if (skill && dist(p.x, p.y) < 28) {
      const btn = ui.skillButton?.(skill) ?? (skill === "glow" ? ui.glowButton : null);
      if (btn) return btn;
    }
    return p;
  }

  function hint(step, tier) {
    if ((inHouse(lumi.x, lumi.y) || inCastle(lumi.x, lumi.y)) && !lumi.small) return "Lumi terlalu besar di tempat sempit ini. Pakai Mengecil dulu, ya!";
    if (step === "b_song" && tier >= 2 && !lumi.glowing) return "Nyalakan Cahaya dulu di depan gua kanan, lalu pakai Nyanyi.";
    if (step === "j_repeat" && tier >= 2) {
      const rest = SEQ.slice(seq).map((k) => SEQ_NAME[k]);
      const line = rest.length > 1 ? `${rest.slice(0, -1).join(", ")}, lalu ${rest[rest.length - 1]}` : rest[0];
      return `Di dekat Sarang Bintang, pakai ${line}.${seq ? " Lanjutkan dari situ!" : ""}`;
    }
    return undefined;
  }

  function follow(key, dt) {
    const c = comp[key], a = c.a;
    if (c.busy || hold[key]) return;
    if (key === "c" && !flags.cat) return;
    c.cd -= dt;
    if (c.cd > 0) return;
    c.cd = 0.9;
    const tx = lumi.x + c.off[0], ty = lumi.y + c.off[1];
    if (Math.hypot(a.x - tx, a.y - ty) < 40 && Math.hypot(a.x - lumi.x, a.y - lumi.y) < 52) return;
    const p = { x: tx, y: ty, small: false };
    world.collide(p, 7);
    p.x = Math.max(16, Math.min(344, p.x));
    p.y = Math.max(16, Math.min(308, p.y));
    if (s.act < 3 && p.y < 104 && (p.x < 146 || p.x > 214)) p.y = 108;
    route(a, p, { speed: 62 });
  }

  function update(dt) {
    clock += dt;
    if (!pebble.riding && !hold.p) pebble.lift = lerp(pebble.lift ?? 0, world.groundAt(pebble.x, pebble.y), Math.min(1, dt * 10));
    if (!hold.c && !biscuit.sitting) biscuit.height = lerp(biscuit.height ?? 0, world.groundAt(biscuit.x, biscuit.y), Math.min(1, dt * 10));
    if (api.step === "done") return;
    follow("p", dt);
    follow("c", dt);
    if (acting) return;
    if (s.act === 1 && !flags.seedGot && s.houseDoor >= 1 && lumi.small && inHouse(lumi.x, lumi.y)) return grabSeed();
    if (s.act === 1 && s.seed.follow && dist(P.HEART[0], P.HEART[1]) < 22) return act(deliverSeed);
    if (s.act >= 3 && !flags.castleIn && lumi.small && inCastle(lumi.x, lumi.y)) return enterCastle();
    if (s.act >= 3 && api.step !== "j_listen" && api.step !== "j_repeat" && flags.nested.every(Boolean)) step();
  }

  return { first: "a_fog", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
