import * as THREE from "three";
import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { organ, bell, box, whoosh, flutter, squeak, meow, purr, munch, creak, clunk, click, sprout, pop, plonk, yawn } from "./sfx.js";
import { C, BELL_NAME, NOTE, TUNE } from "./palette.js";
import { P, SPOT } from "./layout.js";

const STEPS = {
  carousel: {
    goal: "song:carousel",
    hint: "Pasar Malam Peri sepi dan sunyi... Lumi punya sihir baru: Nyanyi! Kalau Lumi bernyanyi, makhluk dan benda ajaib di dekatnya bisa mendengar. Coba bernyanyi di dekat korsel yang diam!",
    hint2: "Terbang ke korsel di sebelah kiri, lalu pakai Nyanyi.",
  },
  flower: {
    goal: "grow:flowers",
    hint: "Di pojok kiri depan ada yang tertidur di samping kuncup kecil. Kuncup itu ingin cepat besar...",
    hint2: "Terbang ke kios bunga Pak Siput, lalu pakai Tumbuh di dekat pot besar.",
  },
  moth: {
    goal: "song:moth",
    hint: "Di kios yang penuh cahaya, ada sepasang antena yang mengintip. Yang pemalu biasanya berani kalau mendengar sesuatu yang merdu...",
    hint2: "Terbang ke kios lampion di kanan depan, lalu pakai Nyanyi supaya Bu Ngengat berani keluar.",
  },
  swap1: {
    goal: "moth",
    hint: "Ada yang suka sekali bunga yang harum... mungkin dia mau bertukar.",
    hint2: "Bawa Bunga Bulan ke Bu Ngengat di kios lampion, lalu tekan Aksi.",
  },
  baker: {
    goal: "song:baker",
    hint: "Di gerobak dekat sana ada bola berduri yang gemetar. Ingat cara membuat yang pemalu jadi berani?",
    hint2: "Terbang ke gerobak kue Bu Landak, lalu pakai Nyanyi.",
  },
  swap2: {
    goal: "baker",
    hint: "Gerobak kue itu gelap sekali. Tukang kue tidak bisa memanggang kalau tidak bisa melihat adonannya...",
    hint2: "Bawa lampion ikan ke gerobak kue Bu Landak, lalu tekan Aksi.",
  },
  wake: {
    goal: "biscuit",
    hint: "Si kucing tidur nyenyak sekali. Hidungnya bergerak-gerak... apa yang paling disukai kucing?",
    hint2: "Bawa kue ikan ke Biscuit, lalu tekan Aksi di dekatnya.",
  },
  curtain: {
    goal: "gust:stage",
    hint: "Panggung di kanan tertutup kain tebal. Kain yang berat pun bisa berkibar...",
    hint2: "Hadap ke tirai merah panggung wayang, lalu pakai Tiup.",
  },
  shadow: {
    goal: "glow:stage",
    hint: "Layar putih di panggung itu kosong dan gelap. Wayang hanya bisa bercerita kalau ada...",
    hint2: "Terbang ke layar panggung wayang, lalu pakai Cahaya.",
  },
  under: {
    goal: "hatch",
    hint: "Bayangan tadi bercerita: yang besar duduk, yang kecil masuk. Teman-teman Lumi bisa melakukannya bersama!",
    hint2: "Tekan Aksi di pintu kecil di bawah panggung. Biscuit akan duduk di keranjang, lalu Pebble masuk ke kolong.",
  },
  bubble: {
    goal: "bubble:cylinder",
    hint: "Benda emas itu berat sekali, dan tempatnya tinggi di atas gerbang. Andai dia bisa melayang...",
    hint2: "Terbang ke silinder emas, hadap ke sana, lalu pakai Gelembung.",
  },
  place: {
    goal: "gate",
    hint: "Benda emas itu melayang mengikuti Lumi! Di atas gerbang ada kotak yang kosong...",
    hint2: "Bawa gelembung ke gerbang kotak musik, lalu tekan Aksi.",
  },
  wind: {
    goal: "wheel",
    hint: "Kotak musik perlu diputar dulu. Roda besar itu terkunci... butuh yang berat untuk menekan, dan yang kecil untuk berlari.",
    hint2: "Tekan Aksi di roda putar di samping gerbang. Biscuit duduk di batu, Pebble berlari di dalam roda.",
  },
  bells: {
    goal: "grow:vine",
    hint: "Di depan gerbang ada tiang-tiang kering. Dulu di sana tumbuh bunga yang bisa berdenting...",
    hint2: "Terbang ke dekat gerbang, lalu pakai Tumbuh supaya bunga lonceng tumbuh.",
  },
  tune: {
    goal: "song:bell",
    hint: "Bunga-bunga itu ingin bernyanyi bersama. Lagu korsel tadi... masih ingat urutan warnanya?",
    hint2: "Pakai Nyanyi di dekat bunga lonceng sesuai urutan lagu korsel: kuning, merah, ungu, lalu biru. Lupa? Bernyanyi lagi di dekat korsel.",
  },
  release: {
    goal: "gust:gate",
    hint: "Gerbangnya terbuka! Lampion-lampion kertas itu ringan sekali... mereka ingin terbang ke langit.",
    hint2: "Hadap ke lampion di gerbang kotak musik, lalu pakai Tiup!",
  },
};

export default function pasarPeri({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, I = s.items, cy = s.cyl, fx = world.fx;
  const F = { carousel: false, bloom: false, mothCharm: false, traded1: false, bakerCharm: false, traded2: false, awake: false, curtain: false, show: false, cylOut: false, placed: false, wound: false, vine: false, tune: false, open: false, released: false };
  let focus = "A", acting = false, prog = 0, flip = 0, nearGate = 0;
  const v3 = new THREE.Vector3();

  biscuit.scripted = true;
  biscuit.mode = "sleep";
  biscuit.sleep?.();
  pebble.scripted = false;

  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const facing = (x, z, range = 70) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 20) return true;
    const f = face(), fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (z - lumi.y) * f.y) / (d * fl) > 0.2;
  };
  const alt = (a, b) => (flip++ % 2 ? b : a);
  const carrying = () => (I.flower.mode === "lumi" ? "flower" : I.lampion.mode === "lumi" ? "lampion" : I.cake.mode === "lumi" ? "cake" : null);
  const glowOff = () => {
    lumi.glowing = false;
    ui.setGlow(false);
  };

  function next() {
    if (!F.carousel) return "carousel";
    const A = !F.bloom ? "flower" : !F.mothCharm ? "moth" : !F.traded1 ? "swap1" : !F.bakerCharm ? "baker" : !F.traded2 ? "swap2" : !F.awake ? "wake" : null;
    const B = !F.curtain ? "curtain" : !F.show ? "shadow" : null;
    if (A || B) return focus === "B" ? B ?? A : A ?? B;
    if (!F.cylOut) return "under";
    const C1 = !F.placed ? (cy.where === "bubble" ? "place" : "bubble") : null, C2 = !F.wound ? "wind" : null;
    if (C1 || C2) return focus === "W" ? C2 ?? C1 : C1 ?? C2;
    if (!F.vine) return "bells";
    if (!F.tune) return "tune";
    return "release";
  }

  function refresh(delay = 0) {
    const go = () => {
      if (api.step === "done") return;
      const n = next();
      if (n !== api.step) goTo(n);
    };
    if (delay > 0) wait(delay).then(go);
    else go();
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    run(fn).finally(() => (acting = false));
  }

  async function walk(path, speed = 48) {
    pebble.scripted = true;
    for (const [x, y] of path) await pebble.go({ x, y }, { speed });
  }

  function wander(x, y) {
    if (api.step === "done") return;
    pebble.stops = [x - 12, x + 10, x - 4, x + 14];
    pebble.scripted = false;
  }

  async function catWalk(path, speed = 45, opts = {}) {
    for (const [x, y] of path) await biscuit.go?.({ x, y }, { speed, ...opts });
  }

  function lit(j, k = 1.4) {
    if (s.lit[j] < 1) tween(k, (u) => (s.lit[j] = Math.max(s.lit[j], u)), ease.out);
  }

  function noteBurst(x, y, z, hex, n = 5) {
    for (let i = 0; i < n; i++) fx.note(x + (Math.random() - 0.5) * 6, y + Math.random() * 3, z + (Math.random() - 0.5) * 4, hex, 1.1);
  }

  async function playTune() {
    for (let n = 0; n < 4; n++) {
      const i = TUNE[n];
      s.flash[i] = 1;
      organ(NOTE[i], 0, 0.08, 0.5);
      world.animals[i].g.getWorldPosition(v3);
      noteBurst(v3.x, v3.y + 8, v3.z, C.animal[i], 3);
      await wait(0.65);
    }
  }

  const startCarousel = () => act(async () => {
    say("Korselnya mendengar lagu Lumi...", 3);
    await tween(2, (k) => (s.car = k), ease.inOut);
    s.car = 1;
    chime();
    lit(0);
    lit(2);
    await wait(0.4);
    await playTune();
    F.carousel = true;
    say("Korselnya berputar lagi! Lihat, hewan-hewan korsel bernyanyi satu per satu. Ingat urutan warnanya, ya!", 7);
    refresh(5);
  });

  const replay = () => act(async () => {
    say("Dengarkan baik-baik lagu korsel...", 4);
    await playTune();
  });

  const charmMoth = () => act(async () => {
    flutter();
    await tween(1.6, (k) => {
      s.moth.shy = 1 - k;
      s.moth.happy = k;
    }, ease.out);
    F.mothCharm = true;
    lit(3);
    lit(5);
    vfx.spawn("collect-burst", P.MOTH[0], P.MOTH[1] + 4, { height: 14 });
    if (carrying() === "flower") say("Bu Ngengat keluar dari balik meja! 'Lagunya indah sekali... Wah, kamu bawa Bunga Bulan? Aku suka sekali bunga itu!'", 7);
    else say("Bu Ngengat keluar dari balik meja! 'Terima kasih atas lagunya! Aku suka bunga yang harum... Kalau kamu punya, aku tukar dengan lampion ikan.'", 7);
    refresh(5);
  });

  const charmBaker = () => act(async () => {
    yawn();
    await tween(1.4, (k) => {
      s.baker.shy = 1 - k;
      s.baker.happy = k;
    }, ease.out);
    F.bakerCharm = true;
    vfx.spawn("collect-burst", P.BAKER[0], P.BAKER[1] + 2, { height: 14 });
    if (carrying() === "lampion") say("Bu Landak membuka gulungannya. 'Lagunya membuatku berani! Wah, lampion! Gantungkan di gerobakku, ya?'", 7);
    else say("Bu Landak membuka gulungannya. 'Lagunya membuatku berani! Tapi gerobakku gelap sekali... aku tidak bisa memanggang tanpa lampu.'", 7);
    refresh(5);
  });

  const growFlower = () => act(async () => {
    sprout();
    await tween(1.8, (k) => (s.bloom = k), ease.out);
    s.bloom = 1;
    chime();
    vfx.spawn("collect-burst", P.FLOWER[0], P.FLOWER[1], { height: 18 });
    await tween(1, (k) => {
      s.snail.sleep = 1 - k;
      s.snail.happy = k;
    }, ease.out);
    lit(4);
    F.bloom = true;
    if (!carrying()) {
      Object.assign(I.flower, { mode: "at", x: P.FLOWER[0] + 0.5, y: 18, z: P.FLOWER[1] + 4 });
      await wait(0.3);
      I.flower.mode = "lumi";
      bloop();
    }
    say("Kuncupnya mekar jadi Bunga Bulan! Pak Siput bangun: 'Wah, indah sekali! Ambil satu, ya. Ada yang suka sekali bunga ini.'", 7);
    refresh(5);
  });

  async function handOff(from, to, tx, ty, tz, seconds = 0.9) {
    from.mode = "at";
    const x0 = from.x, y0 = from.y, z0 = from.z;
    await tween(seconds, (k) => {
      from.x = x0 + (tx - x0) * k;
      from.y = y0 + (ty - y0) * k + Math.sin(k * Math.PI) * 6;
      from.z = z0 + (tz - z0) * k;
    }, ease.inOut);
    from.mode = "off";
    if (to) {
      Object.assign(to, { mode: "at", x: tx, y: ty, z: tz });
      const t0 = { x: tx, y: ty, z: tz };
      await tween(seconds, (k) => {
        to.x = t0.x + (lumi.x + 4.5 - t0.x) * k;
        to.y = t0.y + (19 - t0.y) * k + Math.sin(k * Math.PI) * 6;
        to.z = t0.z + (lumi.y + 5 - t0.z) * k;
      }, ease.inOut);
      to.mode = "lumi";
    }
  }

  const swap1 = () => act(async () => {
    await lumi.flyTo({ x: SPOT.moth[0], y: SPOT.moth[1] - 2 });
    await handOff(I.flower, I.lampion, P.MOTH[0] + 0.5, 16, P.MOTH[1] + 6);
    flutter();
    bloop();
    F.traded1 = true;
    s.moth.happy = 1;
    say("Bu Ngengat menukar Bunga Bulan dengan lampion ikan yang bersinar! 'Lampion ini bisa menerangi tempat yang gelap.'", 7);
    refresh(5);
  });

  const swap2 = () => act(async () => {
    await lumi.flyTo({ x: SPOT.baker[0] + 6, y: SPOT.baker[1] - 2 });
    await handOff(I.lampion, null, P.BAKER[0] + 9.5, 18, P.BAKER[1] + 2.5);
    s.hung = 1;
    click();
    await tween(0.8, (k) => (s.oven = k), ease.out);
    say("Lampionnya tergantung, gerobak jadi terang! Bu Landak mulai memanggang...", 4);
    s.baker.bake = 1;
    await wait(2.2);
    s.baker.bake = 0;
    Object.assign(I.cake, { mode: "at", x: P.BAKER[0] - 6, y: 14, z: P.BAKER[1] + 3 });
    const t0 = { x: I.cake.x, y: I.cake.y, z: I.cake.z };
    await tween(0.9, (k) => {
      I.cake.x = t0.x + (lumi.x + 4.5 - t0.x) * k;
      I.cake.y = t0.y + (19 - t0.y) * k + Math.sin(k * Math.PI) * 6;
      I.cake.z = t0.z + (lumi.y + 5 - t0.z) * k;
    }, ease.inOut);
    I.cake.mode = "lumi";
    bloop();
    F.traded2 = true;
    say("Kue ikan hangat untuk Lumi! Baunya harum sekali... ada yang pasti suka bau ikan.", 7);
    refresh(5);
  });

  const wakeCat = () => act(async () => {
    await lumi.flyTo({ x: biscuit.x + 12, y: biscuit.y + 10 });
    await handOff(I.cake, null, biscuit.x - 6, 2, biscuit.y + 4, 0.8);
    Object.assign(I.cake, { mode: "at", x: biscuit.x - 6, y: 1.2, z: biscuit.y + 4, ry: 0.4 });
    await wait(0.8);
    say("Biscuit mencium bau kue ikan... hidungnya bergerak-gerak...", 4);
    await (biscuit.wake?.() ?? wait(1.5));
    biscuit.mode = "awake";
    meow();
    munch();
    await biscuit.act?.("look", 0.6);
    await wait(0.8);
    I.cake.mode = "off";
    purr();
    biscuit.act?.("purr");
    F.awake = true;
    vfx.spawn("collect-burst", biscuit.x, biscuit.y, { height: 10 });
    say("Biscuit bangun dan makan kue ikan. Nyam, nyam! Sekarang Biscuit siap membantu!", 6);
    refresh(5);
  });

  const openCurtain = () => act(async () => {
    whoosh();
    s.billow = 1;
    await tween(1.5, (k) => (s.curtain = k), ease.inOut);
    s.curtain = 1;
    F.curtain = true;
    focus = "B";
    bloop();
    say("Wusss! Tirai merah terbuka. Ada layar putih dan wayang di dalamnya... tapi gelap sekali.", 6);
    refresh(4);
  });

  const shadowShow = () => act(async () => {
    chime();
    await tween(1.2, (k) => (s.screen = k), ease.out);
    s.screen = 1;
    glowOff();
    lit(1);
    say("Layarnya menyala! Bayangan wayang mulai bercerita...", 5);
    await tween(5, (k) => (s.show = k), ease.linear);
    F.show = true;
    focus = "B";
    say("Bayangan bercerita: kucing besar duduk di keranjang, pintu kecil terangkat, lalu tikus kecil masuk ke kolong panggung... dan keluar membawa benda emas!", 8);
    refresh(6);
  });

  const under = () => act(async () => {
    lumi.flyTo({ x: 156, y: 104 });
    say("Ayo, Biscuit! Duduk di keranjang. Pebble, masuk ke kolong panggung!", 5);
    pebble.scripted = true;
    const pw = walk([[150, 108], [180, 92], [188, 82]], 52);
    await catWalk([[160, 90], [164, 84]], 50);
    await biscuit.go?.({ x: 170.5, y: 77.5 }, { hop: 7 });
    biscuit.sitting = true;
    biscuit.act?.("sit");
    creak();
    await tween(1.1, (k) => {
      s.basket = k;
      s.hatch = k;
    }, ease.inOut);
    await pw;
    await walk([[188, 74], [188, 64]], 30);
    squeak();
    await wait(0.9);
    Object.assign(cy, { where: "ground", x: 188, y: 3.6, z: 66, roll: 0 });
    const z0 = cy.z;
    await pebble.go({ x: 188, y: 88 }, {
      speed: 12, anim: "push",
      carry: (x, y) => {
        cy.z = Math.max(z0, y + 6);
        cy.roll = (cy.z - z0) / 3.6;
      },
    });
    clunk();
    vfx.spawn("poof", 188, 94, { height: 3 });
    biscuit.sitting = false;
    await biscuit.go?.({ x: 164, y: 86 }, { hop: 6 });
    tween(1, (k) => {
      s.basket = 1 - k;
      s.hatch = 1 - k;
    }, ease.inOut);
    F.cylOut = true;
    chime();
    say("Pebble mendorong keluar silinder lagu emas! Berat sekali... Bagaimana cara membawanya ke atas gerbang?", 7);
    walk([[176, 100], [150, 110]], 45).then(() => wander(150, 110));
    catWalk([[156, 100]], 40).then(() => biscuit.act?.("purr"));
    refresh(4);
  });

  const bubbleCyl = () => act(async () => {
    pop();
    cy.where = "bubble";
    await tween(0.8, (k) => (s.bub = k), ease.out);
    s.bub = 1;
    say("Silinder emas melayang di dalam gelembung! Gelembungnya mengikuti Lumi.", 5);
    refresh(3);
  });

  const place = () => act(async () => {
    await lumi.flyTo({ x: SPOT.gate[0], y: SPOT.gate[1] + 2 });
    cy.where = "at";
    const [tx, ty, tz] = world.points.CYL_BOX, x0 = cy.x, y0 = cy.y, z0 = cy.z;
    await tween(1.8, (k) => {
      cy.x = x0 + (tx - x0) * k;
      cy.y = y0 + (ty - y0) * k;
      cy.z = z0 + (tz - z0) * k;
      cy.roll += 0.02;
    }, ease.inOut);
    pop();
    await tween(0.25, (k) => (s.bub = 1 - k));
    s.bub = 0;
    Object.assign(cy, { where: "box", x: tx, y: ty, z: tz });
    click(2);
    F.placed = true;
    vfx.spawn("collect-burst", tx, tz + 6, { height: ty - 4 });
    if (F.wound) {
      await tween(0.6, (k) => (s.drum = k));
      box();
      await wait(2);
      await tween(0.8, (k) => (s.drum = 1 - k));
      say("Pop! Silinder lagu masuk ke kotak musik dan berbunyi! Tapi lagunya belum lengkap...", 6);
    } else say("Pop! Silinder lagu masuk ke kotak musik. Klik! Tapi kotak musiknya belum diputar...", 6);
    focus = "W";
    refresh(4);
  });

  const windUp = () => act(async () => {
    say("Biscuit, duduk di batu yang berat! Pebble, lari di dalam roda!", 5);
    lumi.flyTo({ x: 172, y: 50 });
    pebble.scripted = true;
    const pw = walk([[140, 104], [140, 46], [160, 34], [166.5, 27]], 55);
    await catWalk([[164, 86], [170, 48], [P.PLATE[0] + 0.5, P.PLATE[1] + 0.5]], 50);
    biscuit.sitting = true;
    biscuit.act?.("sit");
    clunk();
    await tween(0.6, (k) => (s.pad = k), ease.out);
    click();
    await tween(0.8, (k) => (s.peg = k), ease.inOut);
    await pw;
    squeak();
    click(16, 0.16);
    const spin = tween(3.2, (k) => {
      s.wheelV = 5 * Math.sin(k * Math.PI);
      s.music = Math.sin(k * Math.PI);
      if (F.placed) s.drum = Math.sin(k * Math.PI);
    }, ease.linear);
    await pebble.go({ x: 166.6, y: 27 }, { speed: 0.03, anim: "walk" });
    await spin;
    s.wheelV = 0;
    s.music = 0;
    s.drum = 0;
    if (F.placed) box();
    F.wound = true;
    chime();
    vfx.spawn("collect-burst", P.BOX[0], P.BOX[2] + 6, { height: 50 });
    biscuit.sitting = false;
    tween(0.6, (k) => {
      s.pad = 1 - k;
      s.peg = 1 - k;
    });
    say(F.placed ? "Krek-krek-krek! Kotak musiknya sudah diputar penuh dan silinder lagunya berputar!" : "Krek-krek-krek! Kotak musiknya sudah diputar penuh... tapi masih kosong.", 6);
    walk([[160, 34], [140, 46], [140, 100]], 50).then(() => wander(140, 100));
    catWalk([[170, 48], [164, 86], [156, 100]], 45).then(() => biscuit.act?.("purr"));
    focus = "W";
    refresh(4);
  });

  const growVine = () => act(async () => {
    sprout();
    await tween(3, (k) => (s.vine = k), ease.inOut);
    s.vine = 1;
    for (let i = 0; i < 4; i++) {
      tween(0.9, (k) => (s.bells[i] = k), ease.out);
      bell(i, 0, 0.25);
      s.ring[i] = 0.6;
      await wait(0.35);
    }
    F.vine = true;
    chime();
    say("Sulur tumbuh merambat ke tiang-tiang! Empat bunga lonceng mekar: merah, kuning, biru, dan ungu.", 6);
    refresh(4);
  });

  const openGate = () => act(async () => {
    F.tune = true;
    await wait(0.4);
    for (let n = 0; n < 4; n++) {
      const i = TUNE[n];
      s.ring[i] = 1;
      bell(i);
      await wait(0.3);
    }
    tween(1, (k) => (s.chorus = k), ease.out);
    say("Ting, tung, ting, tang! Kotak musik di atas gerbang bernyanyi!", 5);
    tween(1.2, (k) => {
      s.music = k;
      s.drum = k;
    }, ease.out);
    box();
    await wait(2.2);
    creak();
    await tween(2.6, (k) => (s.doors = k), ease.inOut);
    s.doors = 1;
    clunk();
    F.open = true;
    vfx.spawn("collect-burst", P.GATE[0], P.GATE[1] + 10, { height: 14 });
    say("Gerbang kotak musik terbuka! Di dalamnya ada banyak lampion kertas yang menunggu...", 6);
    refresh(4);
  });

  const finale = () => act(async () => {
    F.released = true;
    pebble.scripted = true;
    await lumi.flyTo({ x: P.GATE[0], y: 56 });
    whoosh(0.12);
    s.release = 1;
    s.swing = 1;
    for (let j = 0; j < 6; j++) lit(j, 0.8);
    tween(4, (k) => {
      s.festival = k;
      s.car = 1 + k * 0.6;
      s.moth.happy = 1;
      s.baker.happy = 1;
      s.snail.happy = 1;
    }, ease.inOut);
    box();
    await wait(1.2);
    chime();
    biscuit.act?.("purr");
    purr();
    pebble.go({ x: pebble.x, y: pebble.y }, { hop: 8 });
    await wait(1.4);
    await celebrate("Hore! Lampion terbang tinggi, gerbang kotak musik bernyanyi, dan Pasar Malam Peri ramai kembali!");
  });

  function ringBell(i) {
    s.ring[i] = 1;
    bell(i);
    noteBurst(P.BELLS[i][0], 16, P.BELLS[i][1] + 5, C.bell[i], 4);
    if (F.tune) return say(`Ting! Bunga lonceng ${BELL_NAME[i]} bernyanyi gembira.`, 3);
    if (!F.placed || !F.wound) {
      prog = 0;
      return say(`Ting! Bunga lonceng ${BELL_NAME[i]} berdenting... tapi kotak musik di atas gerbang belum siap.`, 5);
    }
    if (TUNE[prog] === i) {
      prog++;
      if (prog >= 4) return openGate();
      return say(prog === 1 ? `Ting! Bunga lonceng ${BELL_NAME[i]} berbunyi. Lalu?` : `Ting! ${BELL_NAME[i][0].toUpperCase()}${BELL_NAME[i].slice(1)} juga! Terus...`, 4);
    }
    plonk();
    for (let k = 0; k < 4; k++) s.ring[k] = 0;
    s.ring[i] = 0.4;
    prog = TUNE[0] === i ? 1 : 0;
    say("Plung! Lagunya belum pas, jadi bunga lonceng mulai lagi dari awal. Kalau lupa, dengarkan lagi lagu korsel.", 6);
  }

  function nearestBell(range = 24) {
    let best = -1, bd = range;
    for (let i = 0; i < 4; i++) {
      const d = dist(P.BELLS[i][0], P.BELLS[i][1] + 5);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  function pickNear(list) {
    let best = null;
    for (const e of list) if (e[0] < e[1] && (!best || e[0] < best[0])) best = e;
    if (best) {
      best[2]();
      return true;
    }
    return false;
  }

  function onSong() {
    const c = [];
    if (F.vine) {
      const b = nearestBell();
      if (b >= 0) c.push([dist(P.BELLS[b][0], P.BELLS[b][1] + 5) - 8, 24, () => ringBell(b)]);
    }
    c.push([dist(P.CAROUSEL[0], P.CAROUSEL[1]), 44, () => (F.carousel ? replay() : startCarousel())]);
    c.push([dist(P.MOTH[0], P.MOTH[1] + 12), 32, () => (F.mothCharm ? (flutter(), say("Bu Ngengat menari sambil mengepakkan sayapnya. Indah sekali!", 4)) : charmMoth())]);
    c.push([dist(P.BAKER[0], P.BAKER[1] + 10), 30, () => (F.bakerCharm ? say("Bu Landak bersenandung sambil mengaduk adonan. Hmm-hmm~", 4) : charmBaker())]);
    c.push([dist(P.FLOWER[0], P.FLOWER[1] + 12), 30, () => say(F.bloom ? "Pak Siput menggoyang-goyangkan matanya mengikuti lagu." : "Pak Siput mendengkur mengikuti lagu... Zzz. Lagu tidak membuat kuncupnya mekar.", 5)]);
    c.push([dist(biscuit.x, biscuit.y), 30, () => {
      if (F.awake) return say("Biscuit menggoyangkan ekornya mengikuti lagu. Purrr!", 4);
      purr();
      say("Lagunya seperti lagu nina bobo... Biscuit malah tidur makin nyenyak. Zzz.", 5);
    }]);
    c.push([dist(P.GATE[0], P.GATE[1] + 22), 34, () => say(F.vine ? "Gerbangnya ingin mendengar lagu dari bunga lonceng, satu per satu." : "Gerbang kotak musik diam saja. Kotak musiknya belum bisa ikut bernyanyi.", 5)]);
    c.push([dist(SPOT.stage[0], SPOT.stage[1]), 30, () => say(F.curtain ? "Wayang di panggung seperti ikut menari... tapi layarnya masih gelap." : "Suara Lumi memantul di tirai yang tebal. Tirainya tidak bergerak.", 5)]);
    c.push([dist(P.FOUNTAIN[0], P.FOUNTAIN[1]), 22, () => say("Ikan-ikan kecil melompat dari air mancur! Mereka suka lagunya.", 4)]);
    c.push([dist(P.TOCK[0], P.TOCK[1]), 20, () => say("Tock ikut bersenandung. Hu-huu~ hu-huu~", 3)]);
    c.push([dist(pebble.x, pebble.y), 18, () => say("Pebble menari-nari! Ciit, ciit!", 3)]);
    if (!pickNear(c)) say(alt("La-la-la! Suara Lumi merdu. Coba bernyanyi di dekat sesuatu yang ajaib.", "Lagu peri melayang di udara... tapi di sini tidak ada yang mendengar."), 4);
  }

  function onGrow() {
    const c = [];
    c.push([dist(P.FLOWER[0], P.FLOWER[1] + 12), 36, () => (F.bloom ? say("Bunga-bunga di kios Pak Siput jadi makin segar.", 3) : growFlower())]);
    if (!F.vine) {
      c.push([dist(P.VINE[0], P.VINE[1] + 12), 46, growVine]);
      const b = nearestBell(26);
      if (b >= 0) c.push([0, 1, growVine]);
    }
    c.push([dist(biscuit.x, biscuit.y), 26, () => say(F.awake ? "Rumput lembut tumbuh di dekat Biscuit. Dia berguling senang." : "Rumput lembut tumbuh di sekitar Biscuit... dia makin nyaman tidur. Zzz.", 4)]);
    c.push([dist(SPOT.stage[0], SPOT.stage[1]), 28, () => say("Tirai beludru tidak bisa tumbuh. Hihi!", 3)]);
    c.push([dist(P.MOTH[0], P.MOTH[1] + 12), 28, () => say("Bunga kecil di pot kios lampion mekar sedikit. Cantik, tapi tidak terjadi apa-apa.", 4)]);
    if (!pickNear(c)) say(alt("Rumput kecil di sela batu jalan tumbuh sedikit... tapi tidak terjadi apa-apa.", "Daun-daun kecil bermunculan, lalu menguap jadi kilauan hijau."), 4);
  }

  function onGlow() {
    if (!lumi.glowing) return;
    const c = [];
    c.push([dist(196, 76), 34, () => (!F.curtain ? say("Cahaya Lumi tidak bisa menembus tirai yang tebal.", 4) : !F.show ? shadowShow() : say("Layar wayangnya bersinar hangat.", 3))]);
    c.push([dist(P.MOTH[0], P.MOTH[1] + 12), 30, () => say(F.mothCharm ? "Bu Ngengat berputar-putar di sekitar cahaya Lumi. Hihi!" : "Antena itu mengintip ke arah cahaya... tapi pemiliknya masih terlalu malu untuk keluar.", 5)]);
    c.push([dist(P.BAKER[0], P.BAKER[1] + 10), 28, () => say(!F.bakerCharm ? "Bola berduri itu gemetar... dia malu sekali." : !F.traded2 ? "Bu Landak tersenyum di bawah cahaya Lumi. 'Tapi kamu tidak bisa menemaniku semalaman... aku butuh lampu sendiri.'" : "Gerobak kuenya sudah terang.", 6)]);
    c.push([dist(biscuit.x, biscuit.y), 26, () => say(F.awake ? "Biscuit mengejar bayangan Lumi. Hap!" : "Cahayanya hangat... Biscuit malah tidur makin nyenyak. Purrr.", 4)]);
    c.push([dist(P.CAROUSEL[0], P.CAROUSEL[1]), 40, () => say(F.carousel ? "Lampu korsel berkilau-kilau." : "Lampu korsel berkilau sebentar... tapi korselnya tetap diam. Dia ingin mendengar sesuatu.", 4)]);
    c.push([dist(188, 84), 13, () => say(F.show || F.cylOut ? "Di kolong panggung gelap dan berdebu." : "Ada pintu kecil di bawah panggung. Gelap di dalamnya...", 4)]);
    pickNear(c);
  }

  function onGust() {
    if (F.open && !F.released && facing(P.GATE[0], P.GATE[1], 100)) return finale();
    if (!F.curtain && facing(196, 70, 72)) return openCurtain();
    if (!F.bakerCharm && facing(P.BAKER[0], P.BAKER[1], 34)) return say("Bu Landak menggulung makin rapat. Brr! Angin membuatnya takut.", 4);
    if (!F.mothCharm && facing(P.MOTH[0], P.MOTH[1], 36)) return say("Wusss! Lampion-lampion bergoyang... antena itu bersembunyi lebih dalam.", 4);
    if (!F.awake && facing(biscuit.x, biscuit.y, 30)) return say("Bulu Biscuit berkibar... dia cuma menggaruk telinganya. Zzz.", 4);
    if (F.vine && nearestBell(30) >= 0 && facing(P.BELLS[nearestBell(30)][0], P.BELLS[nearestBell(30)][1], 30)) return say("Bunga lonceng bergoyang... tapi tidak berbunyi. Mereka ingin mendengar lagu, bukan angin.", 5);
    if (facing(P.CAROUSEL[0], P.CAROUSEL[1], 50)) return say(F.carousel ? "Wiii! Kanopi korsel berkibar riang." : "Kanopi korsel berkibar, tapi korselnya tidak bergerak. Dia butuh musik, bukan angin.", 4);
    if (F.curtain && facing(196, 70, 50)) return say("Tirainya sudah terbuka lebar.", 3);
    if (facing(P.FOUNTAIN[0], P.FOUNTAIN[1], 36)) return say("Cipratan air mancur berkilau ke mana-mana!", 3);
    if (facing(P.GATE[0], P.GATE[1], 60)) return say("Wusss! Gerbangnya kokoh sekali. Tetap tertutup.", 3);
    say("Wusss! Lampion-lampion di tali bergoyang.", 3);
  }

  function onBubble() {
    if (cy.where === "ground" && (dist(cy.x, cy.z) < 18 || facing(cy.x, cy.z, 50))) return bubbleCyl();
    if (cy.where === "bubble") return say("Gelembungnya masih kuat membawa silinder emas.", 3);
    if (dist(biscuit.x, biscuit.y) < 28) return say(F.awake ? "Gelembungnya menempel di hidung Biscuit... pop! Biscuit terlalu berat untuk gelembung." : "Gelembungnya menempel di hidung Biscuit... pop! Dia tetap tidur.", 4);
    if (dist(P.FOUNTAIN[0], P.FOUNTAIN[1]) < 28) return say("Ikan-ikan mengejar gelembung kecil... pop! Mereka lebih suka di air.", 4);
    if (dist(pebble.x, pebble.y) < 20) return say("Pebble melayang sebentar... ciit! lalu turun lagi. Sekarang tidak perlu terbang.", 4);
    if (dist(188, 84) < 30 && cy.where === "hidden") return say("Gelembung kecil melayang ke kolong panggung... pop! Ada sesuatu di dalam sana.", 4);
    say(alt("Gelembungnya melayang... lalu pop! Tidak ada yang perlu diangkat di sini.", "Gelembung pelangi terbang tinggi, lalu pecah. Pop!"), 4);
  }

  const underReady = () => F.show && F.awake && cy.where === "hidden";
  const windReady = () => F.awake && F.cylOut && !F.wound;

  function onAction(tag) {
    switch (tag) {
      case "song": return onSong();
      case "grow": return onGrow();
      case "glow": return onGlow();
      case "gust": return onGust();
      case "bubble": return onBubble();
      case "carousel":
        return say(F.carousel ? "Hewan korsel naik-turun dengan gembira. Mau dengar lagunya lagi? Korsel suka kalau ada yang bernyanyi." : "Korsel yang diam dan sunyi. Hewan-hewannya seperti tidur, menunggu musik.", 5);
      case "flowers":
        return say(F.bloom ? "Bunga Bulan bersinar lembut. Pak Siput tersenyum." : "Pak Siput tidur di samping pot besar. Kuncupnya masih tertutup rapat.", 4);
      case "moth":
        if (!F.mothCharm) return say("Ada sepasang antena yang mengintip dari balik meja. Pemiliknya malu sekali...", 4);
        if (carrying() === "flower") return swap1();
        if (F.traded1) return say("Bu Ngengat mencium Bunga Bulan. 'Harum sekali! Terima kasih, Lumi.'", 4);
        return say("Bu Ngengat: 'Aku suka sekali bunga yang harum. Bawakan aku satu, nanti kutukar dengan lampion ikan!'", 5);
      case "baker":
        if (!F.bakerCharm) return say("Bola berduri kecil gemetar di balik gerobak. Dia pemalu sekali...", 4);
        if (carrying() === "lampion") return swap2();
        if (F.traded2) return say("Bu Landak: 'Kue ikannya enak, kan? Kucing pasti suka!'", 4);
        return say("Bu Landak: 'Gerobakku gelap... kalau ada lampion, aku bisa memanggang kue ikan.'", 5);
      case "biscuit":
        if (!F.awake) return carrying() === "cake" ? wakeCat() : say("Biscuit tidur pulas di bantalnya. Hidungnya bergerak-gerak... dia bermimpi tentang ikan.", 5);
        if (underReady()) return under();
        if (windReady()) return windUp();
        biscuit.act?.("purr");
        purr();
        return say(alt("Biscuit mendengkur. Dia siap membantu kalau ada yang perlu ditekan atau diduduki.", "Purrr! Biscuit menggosokkan kepalanya ke Lumi."), 4);
      case "pebble":
        if (underReady()) return under();
        if (windReady()) return windUp();
        squeak();
        return say(!F.show && F.curtain ? "Pebble melihat pintu kecil di bawah panggung... tapi dia takut masuk ke tempat yang gelap." : "Pebble siap membantu! Ciit!", 4);
      case "stage":
        return say(!F.curtain ? "Tirai beludru merah yang berat. Di baliknya pasti ada sesuatu." : !F.show ? "Layar putih wayang. Gelap sekali, tidak ada cerita yang kelihatan." : "Layar wayang bercerita tentang kucing dan tikus yang bekerja sama.", 5);
      case "hatch":
        if (!F.show) return say("Pintu kecil di bawah panggung, tersambung ke keranjang tali. Gelap sekali di dalam... Pebble takut masuk kalau tidak tahu ada apa.", 6);
        if (!F.awake) return say("Pintunya terangkat kalau ada yang berat duduk di keranjang. Pebble terlalu ringan... kucing yang tidur itu pasti cukup berat.", 6);
        return under();
      case "cylinder":
        return say("Silinder lagu emas. Berat sekali! Sayap Lumi tidak kuat mengangkatnya.", 4);
      case "gate":
        if (cy.where === "bubble") return place();
        if (!F.placed) return say("Gerbang kotak musik terkunci. Kotak musik di atas gerbang kosong... ada lubang berbentuk tabung.", 5);
        if (!F.wound) return say("Silindernya sudah di tempat. Tapi kotak musiknya belum diputar...", 4);
        if (!F.vine) return say("Kotak musiknya siap! Di depan gerbang ada tiang-tiang yang kering...", 4);
        if (!F.tune) return say("Gerbangnya menunggu lagu yang tepat dari bunga lonceng.", 4);
        return say("Lampion kertas siap terbang. Mereka ringan sekali!", 4);
      case "wheel":
        if (F.wound) return say("Rodanya sudah memutar kotak musik. Krek!", 3);
        if (!F.awake) return say("Roda besar terkunci pasak. Perlu yang berat untuk menekan batu itu... dan yang kecil untuk berlari di dalam roda.", 6);
        if (!F.cylOut) return say("Biscuit dan Pebble bisa memutar roda ini... tapi kotak musiknya belum punya lagu. Ada lagu yang hilang di pasar ini.", 6);
        return windUp();
      case "fountain":
        return say("Air mancur teratai. Ikan-ikan kecil berenang berputar-putar.", 3);
      default:
        if (tag.startsWith("bell")) {
          const i = +tag.slice(4);
          return say(F.vine ? `Bunga lonceng ${BELL_NAME[i]}. Dia ingin bernyanyi...` : "Tiang kayu dengan kait kosong. Ada ranting kering melilit.", 4);
        }
    }
  }

  function hint(step, tier) {
    if (step === "tune" && tier > 0 && prog > 0 && prog < 4) return `Bagus! Sekarang bernyanyi di dekat bunga lonceng ${BELL_NAME[TUNE[prog]]}.`;
    return undefined;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    let p = null;
    if (target === "biscuit") p = { x: biscuit.x, y: biscuit.y };
    else if (target === "cylinder") p = { x: cy.x, y: cy.z + 4 };
    else if (target === "vine") p = { x: P.VINE[0], y: P.VINE[1] + 14 };
    else if (target === "bell") {
      const b = P.BELLS[TUNE[Math.min(prog, 3)]];
      p = { x: b[0], y: b[1] + 8 };
    } else {
      const i = world.interact.find((o) => o.tag === target);
      if (i) p = { x: i.x, y: i.y };
    }
    if (!p) return null;
    if (skill && Math.hypot(lumi.x - p.x, lumi.y - p.y) < 26) return ui.skillButton?.(skill) ?? (skill === "glow" ? ui.glowButton : p);
    return p;
  }

  function update(dt) {
    if (acting || api.step === "done") return;
    if (lumi.glowing && F.curtain && !F.show && dist(196, 76) < 26) return shadowShow();
    if (cy.where === "bubble" && !F.placed && dist(SPOT.gate[0], SPOT.gate[1]) < 18) {
      nearGate += dt;
      if (nearGate > 1.2) {
        nearGate = 0;
        place();
      }
    } else nearGate = 0;
  }

  return { first: "carousel", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
