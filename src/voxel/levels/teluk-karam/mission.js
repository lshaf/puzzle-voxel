import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import { shellNote, blub, pop, whoosh, creak, sprout, sparkle, thunk, giggle, gnaw, rattle, splash, fanfare, gullCall } from "./sfx.js";
import { P, LANES, LAGOON, POOL, SHIP, groundY } from "./layout.js";

const SEQ = [2, 0, 3, 1];

const STEPS = {
  fish: {
    goal: "bubble:pool",
    hint: "Kapal tua di teluk ingin berlayar lagi, tapi butuh bantuan semua teman. Si bulu jingga masih tidur pulas... Apa yang paling disukai hidung kucing? Ada yang berenang-renang di antara batu.",
    hint2: "Terbang ke kolam batu di pantai kiri, lalu pakai Gelembung untuk mengangkat ikan kecil.",
  },
  blow: {
    goal: "gust:fish",
    hint: "Si perenang kecil sekarang melayang di dalam bola air. Bola itu ringan sekali... ke mana pun angin pergi, dia ikut.",
    hint2: "Terbang ke belakang gelembung ikan, menghadap ke Biscuit, lalu pakai Tiup.",
  },
  ride: {
    goal: "biscuit",
    hint: "Rumah kayu besar di tengah teluk menunggu. Air laut naik dan turun sendiri... kaki kecil tidak suka air yang dalam, tapi punggung yang besar bisa menolong.",
    hint2: "Tunggu air surut (lihat tiang belang), lalu tekan Aksi di dekat Biscuit. Pebble naik ke punggungnya, lalu mereka menyeberang ke kapal.",
  },
  mast: {
    goal: "grow:mast",
    hint: "Di tengah rumah kayu itu ada batang yang patah, tinggal pendek. Tapi lihat... masih ada yang hijau dan mungil di atasnya.",
    hint2: "Terbang ke tunggul tiang di tengah kapal, lalu pakai Tumbuh.",
  },
  gulls: {
    goal: "biscuit",
    hint: "Yang tinggi dan baru itu jadi tempat tidur favorit tamu bersayap putih. Siapa yang pandai menyuruh mereka pindah dengan lembut?",
    hint2: "Tekan Aksi di dekat Biscuit di kapal. Biscuit akan mengusir burung camar dengan lembut.",
  },
  knot: {
    goal: "mast",
    hint: "Kain putih besar masih tergulung dan terikat simpul merah, tinggi sekali. Gigi kecil yang tajam bisa membantu... kalau ada yang menggendongnya.",
    hint2: "Tekan Aksi di tiang kapal. Biscuit menggendong Pebble, lalu Pebble memanjat dan menggigit simpul talinya.",
  },
  hole: {
    goal: "grow:hole",
    hint: "Ada yang bocor di sisi rumah kayu, dekat pasir. Kalau air naik, airnya masuk! Sesuatu yang hidup di laut bisa menutupnya...",
    hint2: "Saat air surut, terbang ke lubang di sisi depan kapal, lalu pakai Tumbuh supaya karang menambalnya.",
  },
  dark: {
    goal: "glow:jar",
    hint: "Di sebelah kiri, airnya segelap malam. Ada gelembung kecil naik dari dasarnya... siapa yang tinggal di sana?",
    hint2: "Terbang ke atas laguna, lalu nyalakan Cahaya.",
  },
  octo: {
    goal: "song:jar",
    hint: "Sepasang mata mengintip dari dasar air, lalu bersembunyi lagi. Si pemalu suka sesuatu yang lembut dan merdu...",
    hint2: "Terbang ke guci di laguna, lalu pakai Nyanyi supaya Gurita Oki mau keluar.",
  },
  shells: {
    goal: "shell",
    hint: "Si delapan tangan menari dengan warna-warni. Di atas batu ada teman-teman yang warnanya sama... ingat urutannya!",
    hint2: "Tekan Aksi di kerang sesuai urutan warna Oki: biru, merah muda, ungu, lalu kuning. Mau lihat lagi? Nyanyi di dekat Oki.",
  },
  pearl: {
    goal: "bubble:clam",
    hint: "Pintu bercangkang sudah terbuka! Ada yang bulat dan bersinar di dalamnya, jauh di bawah air. Yang ringan suka naik ke atas...",
    hint2: "Terbang ke kerang raksasa, lalu pakai Gelembung untuk mengangkat mutiara cahaya.",
  },
  clean: {
    goal: "gust:lantern",
    hint: "Mata kapal yang paling tinggi tertutup pasir dan kerang kecil. Dia tidak bisa melihat laut sama sekali.",
    hint2: "Hadap ke lentera di atas kabin kapal, lalu pakai Tiup untuk membersihkan pasirnya.",
  },
  lantern: {
    goal: "lantern",
    hint: "Si bulat bercahaya ingin rumah yang tinggi, supaya bisa menerangi laut.",
    hint2: "Bawa mutiara ke lentera kapal, lalu tekan Aksi.",
  },
  light: {
    goal: "glow:lantern",
    hint: "Si bulat bercahaya tidur di rumah barunya. Dia rindu cahaya kecil yang hangat...",
    hint2: "Terbang ke lentera kapal, lalu nyalakan Cahaya.",
  },
  helmet: {
    goal: "bubble:pebble",
    hint: "Ada yang terlilit rumput laut di dasar air. Gigi kecil bisa memotongnya... tapi bagaimana si kecil bernapas di bawah air?",
    hint2: "Terbang ke Pebble di kapal, lalu pakai Gelembung. Pebble akan menyelam dengan helm gelembung!",
  },
  anchor: {
    goal: "bubble:anchor",
    hint: "Rumput lautnya sudah putus! Tapi yang berat itu masih tertanam di pasir. Yang ringan suka naik ke atas...",
    hint2: "Terbang ke atas jangkar di dasar laut dekat depan kapal, lalu pakai Gelembung.",
  },
  capstan: {
    goal: "capstan",
    hint: "Si berat sudah mengapung, tapi rantainya masih kendur. Roda di depan butuh yang berat dan yang kuat, bersama-sama.",
    hint2: "Tekan Aksi di roda putar di depan kapal. Biscuit dan Pebble akan memutarnya bersama.",
  },
  sail: {
    goal: "gust:ship",
    hint: "Semuanya sudah siap! Tapi rumah kayu besar hanya bisa pergi saat airnya dalam... lalu kain putihnya butuh dorongan.",
    hint2: "Tunggu air pasang, lalu hadap ke layar kapal dan pakai Tiup!",
  },
};

const CREW = ["gulls", "knot", "helmet", "anchor", "capstan"];
const BRANCH = { O: ["fish", "blow", "ride"], A: ["mast", "gulls", "knot", "hole"], B: ["dark", "octo", "shells", "pearl", "clean", "lantern", "light"], C: ["helmet", "anchor", "capstan"] };
const DECK = { cat: [184, 58], peb: [161, 58] };
const DY = SHIP.deck, YARD = SHIP.deck + 28;

export default function telukKapalKaram({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, B = world.B, fx = world.fx, ship = world.ship;
  let focus = "O", acting = false, shown = false, prog = 0, pending = null, token = 0, lastTide = 0, lowSaid = -1, highSaid = -1, clock = 0, lastFlav = -9;
  world.pebble = pebble;
  Object.assign(biscuit, { scripted: true, sitting: false, height: world.boatTop ?? biscuit.height ?? 0 });
  biscuit.mode = "sleep";
  pebble.lift = 0;
  let catAwake = false;

  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const lerp = (a, b, k) => a + (b - a) * k;
  const low = () => s.tide < 0.12;
  const high = () => s.tide > 0.88;
  const onShip = () => s.crew === "wreck";
  const an = s.anchor;

  const done = {
    fish: () => s.fish !== "pool" || catAwake,
    blow: () => catAwake,
    ride: () => onShip(),
    mast: () => s.mast >= 1,
    gulls: () => s.gullFly >= 1,
    knot: () => s.knot <= 0,
    hole: () => s.plug >= 1,
    dark: () => s.reveal >= 1,
    octo: () => shown,
    shells: () => s.clamOpen >= 1,
    pearl: () => s.pearl.where !== "clam",
    clean: () => s.crust <= 0,
    lantern: () => s.pearl.where === "lantern",
    light: () => s.lamp >= 1,
    helmet: () => s.kelp <= 0,
    anchor: () => an.where !== "sand",
    capstan: () => an.where === "up",
  };
  const KEYS = Object.keys(done);
  const ready = () => {
    for (let i = 0; i < KEYS.length; i++) if (!done[KEYS[i]]()) return false;
    return true;
  };

  function usable(k) {
    if (!k) return null;
    if (CREW.includes(k) && !onShip()) return null;
    if (k === "helmet" && !done.dark()) return "dark";
    return k;
  }

  function next() {
    for (const b of [focus, "O", "A", "B", "C"]) {
      const k = usable(BRANCH[b].find((x) => !done[x]()));
      if (k) return k;
    }
    return "sail";
  }

  function advance(branch, line) {
    focus = branch;
    if (line) say(line, 4);
    const my = ++token;
    wait(line ? 2.6 : 0.01).then(() => {
      if (my !== token || api.step === "done") return;
      const n = next();
      if (n !== api.step) goTo(n);
    });
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    pending = null;
    run(fn).finally(() => (acting = false));
  }

  function flavour(line) {
    if (clock - lastFlav < 1) return;
    lastFlav = clock;
    say(line, 5);
  }

  function burst(x, y, z, n, colors, up = 12) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 3, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 18, up * (0.5 + Math.random()), (Math.random() - 0.5) * 18, 0.5 + Math.random() * 0.5, 1 + Math.random() * 0.5, colors[i % colors.length]);
  }

  const facing = (x, z, range = 75) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 20) return true;
    const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (z - lumi.y) * f.y) / (d * fl) > 0.2;
  };

  function wander(where) {
    if (api.step === "done") return;
    if (where === "deck") {
      pebble.y = DECK.peb[1];
      pebble.lift = DY;
      pebble.stops = LANES.deck;
    } else pebble.stops = LANES.beach;
    pebble.i = 0;
    pebble.wait = 1.5;
    pebble.scripted = false;
  }

  async function catHop(to, h, h0, h1) {
    const fx0 = biscuit.x, fy0 = biscuit.y, dd = Math.hypot(to.x - fx0, to.y - fy0) || 1;
    await biscuit.go(to, {
      hop: h, speed: 60,
      carry: (x, y) => {
        const k = Math.min(1, Math.hypot(x - fx0, y - fy0) / dd);
        biscuit.height = lerp(h0, h1, k);
      },
    });
    biscuit.height = h1;
  }

  async function pebbleLift(x, y, l0, l1, sec) {
    const y0 = pebble.y, dy = 0.4;
    await pebble.go({ x, y: y0 + dy }, {
      speed: dy / sec, anim: "walk",
      carry: (px, py) => (pebble.lift = lerp(l0, l1, Math.min(1, Math.abs(py - y0) / dy))),
    });
    pebble.lift = l1;
  }

  const bubbleFish = () => act(async () => {
    blub();
    s.fish = "bubble";
    const fp = s.fishPos, y0 = fp.y;
    B.fish.on = 0;
    await tween(0.5, (k) => (B.fish.on = k), ease.out);
    await tween(1.6, (k) => (fp.y = lerp(y0, 14, k)), ease.inOut);
    chirp();
    advance("O", "Ikan kecil melayang di dalam gelembung air! Dia tersenyum, tidak takut sama sekali.");
  });

  async function fishHome() {
    const fp = s.fishPos, x0 = fp.x, y0 = fp.y, z0 = fp.z;
    await tween(2, (k) => {
      fp.x = lerp(x0, POOL.x, k);
      fp.z = lerp(z0, POOL.z, k);
      fp.y = lerp(y0, 4, k) + Math.sin(k * Math.PI) * 6;
    }, ease.inOut);
    pop();
    splash();
    burst(POOL.x, 4, POOL.z, 10, [0xe8ffff, 0x8af0ff]);
    B.fish.on = 0;
    s.fish = "home";
  }

  const blowFish = (good) => act(async () => {
    whoosh();
    const fp = s.fishPos, x0 = fp.x, y0 = fp.y, z0 = fp.z;
    if (!good) {
      const f = lumi.face ?? { x: 1, y: 0 }, tx = x0 + f.x * 16, tz = z0 + f.y * 12;
      await tween(1.2, (k) => {
        fp.x = lerp(x0, tx, k);
        fp.z = lerp(z0, tz, k);
      }, ease.out);
      say("Wuss! Gelembungnya melayang ke arah lain... lalu pelan-pelan kembali ke atas kolam.", 4);
      await tween(1.6, (k) => {
        fp.x = lerp(tx, POOL.x, k);
        fp.z = lerp(tz, POOL.z, k);
      }, ease.inOut);
      return;
    }
    const tx = biscuit.x + 4, tz = biscuit.y - 2, ty = biscuit.height + 9;
    await tween(2.4, (k) => {
      fp.x = lerp(x0, tx, k);
      fp.z = lerp(z0, tz, k);
      fp.y = lerp(y0, ty, k) + Math.sin(k * Math.PI) * 4;
    }, ease.inOut);
    say("Sniff, sniff... Biscuit mencium bau ikan. Matanya terbuka!", 4);
    await biscuit.wake();
    biscuit.mode = "awake";
    catAwake = true;
    bloop();
    burst(biscuit.x, biscuit.height + 10, biscuit.y, 8, [0xffd0ec, 0xffffff]);
    fishHome();
    await catHop({ x: 104, y: 130 }, 6, biscuit.height, 0);
    await biscuit.act("purr");
    advance("O", "Biscuit sudah bangun! Ikan kecil pulang ke kolamnya. Dadah, ikan!");
  });

  const doRide = () => act(async () => {
    s.hold = true;
    pebble.scripted = true;
    lumi.flyTo({ x: 150, y: 110 });
    say("Air surut! Ayo, Pebble, naik ke punggung Biscuit!", 4);
    await Promise.all([biscuit.go({ x: P.SHORE[0], y: P.SHORE[1] }, { speed: 50 }), pebble.go({ x: P.SHORE[0] - 8, y: P.SHORE[1] + 3 }, { speed: 55 })]);
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { speed: 40 });
    pebble.riding = biscuit;
    chirp();
    await biscuit.act("look", 0.6);
    lumi.flyTo({ x: 166, y: 96 });
    let splashT = 0;
    await biscuit.go({ x: P.SIDE[0], y: P.SIDE[1] }, {
      speed: 34, anim: "sneak",
      carry: (x, y) => {
        if ((splashT += 1) % 10 === 0) fx.puff.emit(x + (Math.random() - 0.5) * 6, 0.5, y + 2, (Math.random() - 0.5) * 6, 4, 2, 0.8, 0.6, 0xf0f8ff);
      },
    });
    splash();
    await catHop({ x: P.CLIMB[0], y: P.CLIMB[1] }, 8, 0, DY);
    thunk();
    pebble.riding = null;
    pebble.x = P.CLIMB[0] - 2;
    pebble.y = DECK.peb[1];
    pebble.lift = DY;
    await Promise.all([biscuit.go({ x: DECK.cat[0], y: DECK.cat[1] }, { speed: 40 }), pebble.go({ x: DECK.peb[0], y: DECK.peb[1] }, { speed: 40 })]);
    biscuit.face = -1;
    s.crew = "wreck";
    s.hold = false;
    wander("deck");
    biscuit.act("purr");
    advance("A", "Hop! Biscuit menggendong Pebble menyeberangi pasir basah, lalu melompat ke atas kapal!");
  });

  function askRide() {
    if (low()) return doRide();
    pending = "ride";
    say("Airnya masih dalam. Biscuit tidak mau basah kuyup... Tunggu air surut, ya. Lihat tiang belang!", 5);
  }

  const growMast = () => act(async () => {
    sprout();
    await tween(2.6, (k) => (s.mast = k), ease.out);
    s.mast = 1;
    sparkle();
    burst(P.MAST[0], YARD + 2, P.MAST[1], 14, [0x9ae87a, 0xff9ac0, 0xffffff]);
    await wait(0.5);
    gullCall();
    s.gulls = 1;
    advance("A", "Tiang kapal tumbuh tinggi lagi, lengkap dengan daun! Eh... burung camar langsung hinggap dan tidur di sana.");
  });

  const shooGulls = () => act(async () => {
    lumi.flyTo({ x: 172, y: 86 });
    await biscuit.go({ x: 176, y: 61 }, { speed: 40 });
    biscuit.face = -1;
    await biscuit.act("look", 0.8);
    await biscuit.act("hiss");
    gullCall();
    await tween(2.2, (k) => (s.gullFly = k), ease.in);
    s.gullFly = 1;
    await biscuit.go({ x: DECK.cat[0], y: DECK.cat[1] }, { speed: 40 });
    biscuit.act("purr");
    advance("A", "Biscuit mengembang bulunya, lucu sekali. Burung camar terbang ke langit senja. Kwak kwak!");
  });

  const untie = () => act(async () => {
    pebble.scripted = true;
    lumi.flyTo({ x: 172, y: 90 });
    say("Ayo, Biscuit, gendong Pebble! Pebble, gigit simpulnya!", 4);
    await biscuit.go({ x: 173, y: 58 }, { speed: 40 });
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { speed: 40 });
    pebble.riding = biscuit;
    await biscuit.act("stretch");
    pebble.riding = null;
    pebble.x = P.MAST[0] + 1;
    pebble.y = P.MAST[1] + 2.5;
    await pebbleLift(pebble.x, pebble.y, DY + 9, YARD, 1.6);
    gnaw();
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 4; j++) fx.bit.emit(P.MAST[0] + 1, YARD + 3, P.MAST[1] + 4, (Math.random() - 0.5) * 12, 6, 4, 0.6, 0.8, 0xe85a5a);
      await wait(0.35);
    }
    await tween(0.4, (k) => (s.knot = 1 - k), ease.in);
    s.knot = 0;
    whoosh();
    await tween(1.8, (k) => (s.open = k), ease.out);
    s.open = 1;
    chime();
    await pebbleLift(pebble.x, pebble.y, YARD, DY, 0.9);
    await pebble.go({ x: DECK.peb[0], y: DECK.peb[1] }, { speed: 40 });
    biscuit.go({ x: DECK.cat[0], y: DECK.cat[1] }, { speed: 40 });
    wander("deck");
    advance("A", "Simpulnya putus! Layar putih dengan bintang emas terbuka lebar.");
  });

  const plugHole = () => act(async () => {
    s.hold = true;
    sprout();
    await tween(2.2, (k) => (s.plug = k), ease.out);
    s.plug = 1;
    sparkle();
    burst(P.HOLE[0], 2, P.HOLE[1] + 2, 12, [0xff7a8a, 0xffb48a, 0xffd0e0]);
    s.hold = false;
    advance("A", "Karang merah muda tumbuh dan menambal lubangnya. Rapat sekali!");
  });

  const reveal = () => act(async () => {
    sparkle();
    await tween(1.8, (k) => (s.reveal = k), ease.inOut);
    s.reveal = 1;
    chime();
    advance("B", "Laguna bersinar biru! Ada guci tua, kerang raksasa... dan jangkar kapal yang terlilit rumput laut.");
  });

  async function show() {
    say("Oki menari! Lihat warna-warnanya baik-baik...", 6);
    await wait(0.8);
    for (const i of SEQ) {
      s.okiFlash = i;
      s.flashK = 1;
      s.shellLit[i] = 1;
      shellNote(i);
      burst(P.SHELLS[i][0], 8, P.SHELLS[i][1], 6, [0xffffff]);
      await tween(0.9, (k) => (s.flashK = 1 - k * 0.6), ease.out);
      await wait(0.2);
    }
    s.okiFlash = -1;
    shown = true;
  }

  const okiOut = () => act(async () => {
    blub();
    say("La la la... Ada yang mengintip dari guci! Halo, Gurita Oki!", 4);
    await tween(2.2, (k) => (s.oki = k), ease.out);
    s.oki = 1;
    splash();
    await show();
    prog = 0;
    advance("B");
  });

  const replay = () => act(async () => {
    prog = 0;
    s.shellHold = null;
    await show();
    if (api.step !== "shells" && !done.shells()) goTo(next());
  });

  const openClam = () => act(async () => {
    chime();
    for (let i = 0; i < 4; i++) {
      s.shellLit[i] = 1;
      shellNote(i, i * 0.12);
    }
    s.wave = 1;
    say("Lagu kerang sempurna! Oki menari senang dan membuka kerang raksasa.", 4);
    await wait(0.8);
    creak();
    await tween(1.6, (k) => (s.clamOpen = k), ease.inOut);
    s.clamOpen = 1;
    sparkle();
    s.wave = 0;
    s.shellHold = null;
    advance("B", "Di dalam kerang ada mutiara cahaya yang berkilau!");
  });

  function pressShell(i) {
    shellNote(i);
    s.shellLit[i] = 1;
    if (!shown || done.shells()) {
      if (!shown) flavour("Kerangnya bernyanyi: tiing! Bunyinya cantik.");
      return;
    }
    if (acting) return;
    if (SEQ[prog] === i) {
      s.shellHold = s.shellHold ?? [false, false, false, false];
      s.shellHold[i] = true;
      prog++;
      if (prog >= SEQ.length) return openClam();
      say(prog === 1 ? "Tiing! Benar!" : prog === 2 ? "Tiing! Benar lagi!" : "Tiing! Satu lagi!", 3);
      return;
    }
    giggle();
    prog = 0;
    s.shellHold = null;
    say("Ups, urutannya tertukar! Kerangnya tertawa geli. Lihat Oki menari sekali lagi, ya.", 4);
    wait(1.2).then(() => api.step !== "done" && !done.shells() && replay());
  }

  const liftPearl = () => act(async () => {
    blub();
    const pr = s.pearl, b = B.pearl;
    pr.where = "bubble";
    b.x = pr.x;
    b.y = pr.y;
    b.z = pr.z;
    await tween(0.5, (k) => (b.on = k), ease.out);
    const x0 = pr.x, y0 = pr.y, z0 = pr.z;
    await tween(2.2, (k) => {
      pr.x = lerp(x0, lumi.x + 4, k);
      pr.y = lerp(y0, 20, k);
      pr.z = lerp(z0, lumi.y + 3, k);
      b.x = pr.x;
      b.y = pr.y;
      b.z = pr.z;
    }, ease.inOut);
    pop();
    b.on = 0;
    pr.where = "lumi";
    chime();
    burst(pr.x, pr.y, pr.z, 12, [0xfff0ff, 0xffd0ec, 0xd8f0ff]);
    advance("B", "Lumi menangkap mutiara cahaya! Hangat dan berkilau.");
  });

  const cleanLamp = () => act(async () => {
    whoosh();
    const [lx, lz] = P.LANTERN;
    for (let i = 0; i < 24; i++) fx.puff.emit(lx + (Math.random() - 0.5) * 5, 30 + Math.random() * 4, lz + (Math.random() - 0.5) * 5, (Math.random() - 0.3) * 20, 4 + Math.random() * 6, (Math.random() - 0.5) * 20, 1 + Math.random(), 1, Math.random() < 0.5 ? 0xe8c8b8 : 0xc8d8c0);
    await tween(1.4, (k) => (s.crust = 1 - k), ease.out);
    s.crust = 0;
    sparkle();
    advance("B", "Wusss! Pasirnya terbang. Kaca lenteranya bersih dan bening!");
  });

  const placePearl = () => act(async () => {
    const pr = s.pearl, [lx, lz] = P.LANTERN;
    await lumi.flyTo({ x: lx, y: lz + 14 });
    pr.where = "fly";
    const x0 = pr.x, y0 = pr.y, z0 = pr.z;
    await tween(1, (k) => {
      pr.x = lerp(x0, lx, k);
      pr.y = lerp(y0, 30, k) + Math.sin(k * Math.PI) * 5;
      pr.z = lerp(z0, lz, k);
    }, ease.inOut);
    pr.where = "lantern";
    s.pearlIn = true;
    bloop();
    burst(lx, 30, lz, 10, [0xfff0ff, 0xffd890]);
    advance("B", "Mutiara cahaya masuk ke lentera. Klik!");
  });

  const lightLamp = () => act(async () => {
    sparkle();
    await tween(1.6, (k) => (s.lamp = k), ease.inOut);
    s.lamp = 1;
    chime();
    lumi.glowing = false;
    ui.setGlow(false);
    advance("B", "Lentera kapal menyala terang! Cahayanya hangat sampai ke ujung teluk.");
  });

  const dive = () => act(async () => {
    pebble.scripted = true;
    blub();
    B.helmet.on = 0;
    await tween(0.5, (k) => (B.helmet.on = k), ease.out);
    say("Pebble pakai helm gelembung! Dia bisa bernapas di bawah air.", 4);
    lumi.flyTo({ x: 128, y: 64 });
    await pebble.go({ x: P.BOW[0] + 2, y: P.BOW[1] + 3 }, { speed: 40 });
    await pebble.go({ x: 136, y: 58 }, { speed: 30, carry: (x, y) => (pebble.lift = lerp(DY, -2, Math.min(1, (P.BOW[0] + 2 - x) / 9))) });
    splash();
    const tx = P.ANCHOR[0] + 4, tz = P.ANCHOR[1] + 4;
    await pebble.go({ x: tx, y: tz }, { speed: 22, carry: (x, y) => (pebble.lift = groundY(x, y)) });
    gnaw();
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) fx.bit.emit(P.ANCHOR[0] + (Math.random() - 0.5) * 6, -8, P.ANCHOR[1] + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8, 8, (Math.random() - 0.5) * 8, 0.6, 0.9, 0x5a9a42);
      fx.spark.emit(tx, -6, tz, 0, 8, 0, 0.5, 1.4, 0xe8ffff);
      await wait(0.4);
    }
    await tween(0.9, (k) => (s.kelp = 1 - k), ease.in);
    s.kelp = 0;
    chirp();
    await pebble.go({ x: 136, y: 58 }, { speed: 26, carry: (x, y) => (pebble.lift = groundY(x, y)) });
    await pebble.go({ x: P.BOW[0] + 2, y: P.BOW[1] + 3 }, { speed: 20, carry: (x, y) => (pebble.lift = lerp(-2, DY, Math.min(1, (x - 136) / 9))) });
    pebble.lift = DY;
    pop();
    B.helmet.on = 0;
    await pebble.go({ x: DECK.peb[0], y: DECK.peb[1] }, { speed: 40 });
    wander("deck");
    advance("C", "Kriuk kriuk! Pebble memotong rumput laut, lalu naik lagi ke kapal. Hebat!");
  });

  const floatAnchor = () => act(async () => {
    blub();
    B.anchor.on = 0;
    await tween(0.6, (k) => (B.anchor.on = k), ease.out);
    const y0 = an.y, t0 = an.tilt;
    await tween(2.4, (k) => {
      an.y = lerp(y0, world.level + 0.5, k);
      an.tilt = lerp(t0, 0.2, k);
    }, ease.inOut);
    an.where = "float";
    splash(true);
    advance("C", "Jangkar berat melayang naik di dalam gelembung besar!");
  });

  const winch = () => act(async () => {
    pebble.scripted = true;
    lumi.flyTo({ x: 150, y: 92 });
    say("Biscuit mendorong, Pebble menarik. Satu, dua, putar!", 4);
    const [cx, cz] = P.CAPSTAN, R = 6;
    await Promise.all([biscuit.go({ x: cx, y: cz + R }, { speed: 45 }), pebble.go({ x: cx, y: cz - R }, { speed: 45 })]);
    const ax = an.x, ay = an.y, az = an.z, Q = 12, hang = { x: 0, y: 0, z: 0 };
    ship.toWorld(-32, -1.5, 3.5, hang);
    for (let q = 0; q < Q; q++) {
      const a = Math.PI / 2 + ((q + 1) * Math.PI) / 2;
      if (q % 2 === 0) rattle(0.6);
      await Promise.all([
        biscuit.go({ x: cx + Math.cos(a) * R, y: cz + Math.sin(a) * R }, {
          speed: 22,
          carry: (x, y) => {
            s.cap = -Math.atan2(y - cz, x - cx);
            const k = Math.min(1, (q + 0.5) / Q);
            an.x = lerp(ax, hang.x, k);
            an.z = lerp(az, hang.z, k);
            an.y = lerp(ay, hang.y, k);
          },
        }),
        pebble.go({ x: cx - Math.cos(a) * R, y: cz - Math.sin(a) * R }, { speed: 22, anim: "push" }),
      ]);
    }
    pop();
    B.anchor.on = 0;
    an.where = "up";
    thunk();
    chime();
    await Promise.all([biscuit.go({ x: DECK.cat[0], y: DECK.cat[1] }, { speed: 40 }), pebble.go({ x: DECK.peb[0], y: DECK.peb[1] }, { speed: 40 })]);
    wander("deck");
    biscuit.act("purr");
    advance("C", "Klonk! Jangkar sudah naik dan tergantung di depan kapal.");
  });

  const finale = () => act(async () => {
    s.hold = true;
    pebble.scripted = true;
    await lumi.flyTo({ x: 150, y: 98 });
    whoosh();
    await tween(1.2, (k) => (s.billow = k), ease.out);
    s.billow = 1;
    say("Layarnya mengembang! Kapal tua mulai terapung...", 4);
    creak();
    s.wave = 1;
    const v = { x: 0, y: 0, z: 0 };
    const crew = () => {
      ship.toWorld(14, 12, 3, v);
      biscuit.x = v.x;
      biscuit.y = v.z;
      biscuit.height = v.y;
      ship.toWorld(-9, 12, 3, v);
      pebble.x = v.x;
      pebble.y = v.z;
      pebble.lift = v.y;
    };
    await tween(1.6, (k) => {
      s.float = k;
      s.ship.y = SHIP.base + k * 8;
      crew();
    }, ease.out);
    fanfare();
    const p = s.ship, A = [170, 55, 0], M = [148, 42, -0.18], E = [130, 58, -0.35];
    await tween(6, (k) => {
      const u = 1 - k;
      p.x = u * u * A[0] + 2 * u * k * M[0] + k * k * E[0];
      p.z = u * u * A[1] + 2 * u * k * M[1] + k * k * E[1];
      p.rot = u * u * A[2] + 2 * u * k * M[2] + k * k * E[2];
      crew();
      if (Math.random() < 0.3) fx.puff.emit(p.x - 26 + Math.random() * 10, world.level + 0.4, p.z + 8, (Math.random() - 0.5) * 6, 3, 4, 1 + Math.random(), 0.8, 0xffffff);
    }, ease.inOut);
    lumi.flyTo({ x: 130, y: 96 });
    tween(2.5, (k) => (s.celebrate = k), ease.out);
    await celebrate("Hore! Kapal tua berlayar lagi! Lenteranya bersinar, dan semua teman bersorak di Teluk Kapal Karam!");
  });

  function askSail() {
    if (high()) return finale();
    pending = "sail";
    say("Layarnya mengembang... tapi kapalnya masih duduk di pasir. Tunggu air pasang, lalu tiup lagi!", 5);
  }

  function onGust() {
    if (s.fish === "bubble" && !catAwake && dist(s.fishPos.x, s.fishPos.z) < 50) {
      const fp = s.fishPos, dx = biscuit.x - fp.x, dz = biscuit.y - fp.z, d = Math.hypot(dx, dz) || 1, f = lumi.face ?? { x: 1, y: 0 };
      return blowFish((f.x * dx + f.y * dz) / d > 0.2);
    }
    if (ready() && facing(P.MAST[0], P.MAST[1], 110)) return askSail();
    if (s.crust > 0 && facing(P.LANTERN[0], P.LANTERN[1], 80)) return cleanLamp();
    if (!catAwake && facing(biscuit.x, biscuit.y, 30)) return flavour("Bulu Biscuit berkibar... dia menggeliat, lalu tidur lagi. Zzz.");
    if (s.gulls > 0 && s.gullFly <= 0 && facing(P.MAST[0], P.MAST[1], 80)) return flavour("Burung camar berpegangan erat di tiang. Bulunya mengembang, lucu! Tapi mereka tidak mau pergi.");
    if (s.open >= 1 && facing(P.MAST[0], P.MAST[1], 90)) return flavour("Layarnya mengembang sebentar! Tapi kapalnya belum siap berlayar. Masih ada yang perlu diperbaiki.");
    if (facing(P.BOTTLE[0], P.BOTTLE[1], 30)) return flavour("Botolnya berguling-guling di pasir. Ting, ting!");
    if (facing(P.POLE[0], P.POLE[1], 26)) return flavour("Bendera kecil di tiang belang berkibar-kibar.");
    if (dist(LAGOON.x, LAGOON.z) < 40) return flavour("Air laguna berkerut kecil... tapi angin tidak bisa masuk ke bawah air.");
  }

  function onGrow() {
    const c = [];
    if (s.mast <= 0) c.push([dist(P.MAST[0], P.MAST[1]), 42, growMast]);
    if (s.plug <= 0) c.push([dist(P.HOLE[0], P.HOLE[1] + 4), 36, () => (low() ? plugHole() : (pending = "hole", say("Lubangnya tertutup air sekarang. Tunggu air surut supaya lubangnya kelihatan, ya.", 5)))]);
    let best = null;
    for (const e of c) if (e[0] < e[1] && (!best || e[0] < best[0])) best = e;
    if (best) return best[2]();
    if (s.kelp > 0 && dist(P.ANCHOR[0], P.ANCHOR[1]) < 36) return flavour(s.reveal >= 1 ? "Rumput lautnya malah makin panjang dan bergoyang-goyang! Wah, jangkarnya tambah terlilit." : "Ada sesuatu yang tumbuh di air gelap... tapi tidak kelihatan.");
    if (!catAwake && dist(biscuit.x, biscuit.y) < 34) return flavour("Rumput pantai tumbuh di dekat Biscuit. Dia tidak peduli. Zzz...");
    if (dist(POOL.x, POOL.z) < 30) return flavour("Anemon di kolam batu mekar warna-warni. Ikan kecil bersembunyi di sela-selanya.");
    if (s.mast >= 1 && dist(P.MAST[0], P.MAST[1]) < 42) return flavour("Daun di puncak tiang berkilau segar.");
    if (dist(P.CHEST[0], P.CHEST[1]) < 28) return flavour("Rumput laut kecil tumbuh di samping peti. Hiasan yang cantik!");
    flavour("Rumput laut kecil bergoyang dan tumbuh sedikit... tapi tidak terjadi apa-apa.");
  }

  function onBubble() {
    const c = [];
    if (s.fish === "pool" && !catAwake) c.push([dist(POOL.x, POOL.z), 32, bubbleFish]);
    if (s.clamOpen >= 1 && s.pearl.where === "clam") c.push([dist(P.CLAM[0], P.CLAM[1]), 36, liftPearl]);
    if (s.kelp > 0) c.push([dist(pebble.x, pebble.y), 32, () => (!onShip() ? flavour("Pebble melayang di dalam gelembung, terkikik, lalu turun lagi. Tidak ada yang perlu dicari di pantai.") : s.reveal < 1 ? flavour("Pebble mengintip ke air... gelap sekali. Dia tidak tahu harus menyelam ke mana.") : dive())]);
    if (an.where === "sand") c.push([dist(P.ANCHOR[0], P.ANCHOR[1]), 36, () => (s.kelp <= 0 ? floatAnchor() : flavour(s.reveal >= 1 ? "Jangkarnya bergoyang sedikit... tapi rumput laut menahannya erat sekali!" : "Gelembungnya hilang di air yang gelap. Pop!"))]);
    let best = null;
    for (const e of c) if (e[0] < e[1] && (!best || e[0] < best[0])) best = e;
    if (best) return best[2]();
    if (s.fish === "bubble" && dist(s.fishPos.x, s.fishPos.z) < 32) return flavour("Ikan kecil sudah di dalam gelembung. Dia melambai dengan siripnya!");
    if (s.clamOpen < 1 && dist(P.CLAM[0], P.CLAM[1]) < 32) return flavour(s.reveal >= 1 ? "Gelembungnya memantul di kerang raksasa. Kerangnya tertutup rapat." : "Gelembungnya tenggelam di air yang gelap. Pop!");
    if (!catAwake && dist(biscuit.x, biscuit.y) < 30) return flavour("Gelembungnya pecah di hidung Biscuit. Hachi! Dia bersin kecil... lalu tidur lagi.");
    if (dist(P.BOTTLE[0], P.BOTTLE[1]) < 26) return flavour("Botolnya melayang sebentar di dalam gelembung, lalu turun lagi. Ada kertas di dalamnya!");
    if (dist(P.CHEST[0], P.CHEST[1]) < 28) return flavour("Petinya terlalu berat dan tertanam di pasir. Gelembungnya pecah. Pop!");
    flavour("Gelembungnya melayang ke langit senja... pop!");
  }

  function onSong() {
    if (s.oki <= 0 && dist(P.JAR[0], P.JAR[1]) < 40) return s.reveal >= 1 ? okiOut() : flavour("Ada yang bergerak di air gelap, mengikuti lagu... tapi terlalu gelap untuk melihatnya.");
    if (s.oki >= 1 && !done.shells() && (dist(P.OKI[0], P.OKI[1]) < 44 || P.SHELLS.some(([x, z]) => dist(x, z) < 20))) return replay();
    if (!catAwake && dist(biscuit.x, biscuit.y) < 34) return flavour("Biscuit mendengkur mengikuti lagu... purrr... tapi dia tetap tidur.");
    if (s.gulls > 0 && s.gullFly <= 0 && dist(P.MAST[0], P.MAST[1]) < 50) return flavour("Burung camar ikut bernyanyi: kwak kwak! Tapi mereka tetap tidur di tiang.");
    if (s.clamOpen < 1 && dist(P.CLAM[0], P.CLAM[1]) < 30) return flavour("Kerang raksasa bergoyang geli... tapi tetap tertutup.");
    if (P.SHELLS.some(([x, z]) => dist(x, z) < 24)) return flavour("Kerang-kerang di batu bersenandung pelan. Hmmm...");
    if (s.oki >= 1 && dist(P.OKI[0], P.OKI[1]) < 50) {
      s.wave = 1;
      wait(2).then(() => (s.wave = 0));
      return flavour("Oki menari dan melambai dengan delapan tangannya!");
    }
    flavour("Kepiting-kepiting kecil di pantai ikut menari! Tik tik tik.");
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (s.pearlIn && s.lamp <= 0 && dist(P.LANTERN[0], P.LANTERN[1]) < 44) return lightLamp();
    if (s.reveal <= 0 && dist(LAGOON.x, LAGOON.z + 4) < 46) return reveal();
    if (s.reveal >= 1 && s.oki <= 0 && dist(P.JAR[0], P.JAR[1]) < 36) return flavour("Sepasang mata kecil mengintip dari guci... silau! Dia bersembunyi lagi. Si pemalu ini tidak suka cahaya terang.");
    if (!catAwake && dist(biscuit.x, biscuit.y) < 34) return flavour("Cahayanya hangat sekali... Biscuit malah tidur makin nyenyak. Purrr.");
    if (dist(P.LANTERN[0], P.LANTERN[1]) < 44) return flavour(s.crust > 0 ? "Kaca lenteranya penuh pasir. Cahayanya tidak bisa masuk." : s.lamp >= 1 ? "Lenteranya sudah menyala terang!" : "Lenteranya kosong. Belum ada yang bisa dinyalakan.");
    if (dist(P.CHEST[0], P.CHEST[1]) < 30) return flavour("Petinya berkilau sedikit. Hmm, tidak ada yang istimewa.");
  }

  function crewLine() {
    return "Pebble dan Biscuit masih di pantai. Kapalnya di tengah teluk...";
  }

  function onAction(tag) {
    switch (tag) {
      case "gust": return onGust();
      case "grow": return onGrow();
      case "bubble": return onBubble();
      case "song": return onSong();
      case "glow": return onGlow();
      case "biscuit":
        if (!catAwake) return say("Biscuit tidur pulas di atas perahu terbalik. Hidungnya mengendus-endus... bau laut.");
        if (!onShip()) return askRide();
        if (s.gulls > 0 && s.gullFly <= 0) return shooGulls();
        if (s.open < 1 && s.gullFly >= 1) return untie();
        if (an.where === "float") return winch();
        biscuit.act("purr");
        return say(ready() ? "Biscuit mendengkur bangga di dek. Kapalnya siap!" : "Biscuit mendengkur. Dia siap membantu kalau ada yang berat atau tinggi.");
      case "pebble":
        if (!onShip()) return catAwake ? askRide() : say("Pebble ingin ke kapal, tapi airnya terlalu dalam untuk kaki kecilnya. Mungkin Biscuit bisa menggendongnya... kalau dia bangun.");
        if (s.open < 1 && s.gullFly >= 1) return untie();
        if (an.where === "float") return winch();
        if (s.kelp > 0 && s.reveal >= 1) return say("Pebble menunjuk ke air: 'Aku bisa memotong rumput laut itu... tapi aku tidak bisa bernapas di bawah air!'");
        return say(ready() ? "Pebble melompat senang di dek!" : "Pebble siap membantu! Gigi kecilnya tajam sekali.");
      case "pool":
        if (s.fish === "pool") return say("Ada ikan kecil oranye berenang berputar-putar di kolam batu.");
        return say(s.fish === "bubble" ? "Ikan kecil menunggu di dalam gelembung." : "Ikan kecil berenang senang di kolamnya lagi.");
      case "mast":
        if (s.mast < 1) return say("Tiang kapalnya patah. Tunggul kayunya masih punya tunas hijau kecil...");
        if (!onShip()) return say(s.gulls > 0 && s.gullFly <= 0 ? "Burung camar tidur di tiang. " + crewLine() : crewLine());
        if (s.gulls > 0 && s.gullFly <= 0) return shooGulls();
        if (s.open < 1) return untie();
        return say("Layarnya sudah terbuka. Bintang emasnya bersinar!");
      case "hole":
        if (s.plug >= 1) return say("Karang merah muda menambal lubangnya. Rapat!");
        return say(low() ? "Ada lubang besar di sisi kapal. Air bisa masuk lewat sini!" : "Lubangnya ada di bawah air sekarang. Air masuk ke kapal... blub blub.");
      case "lantern":
        if (s.pearl.where === "lumi") return s.crust > 0 ? say("Kaca lenteranya penuh pasir. Mutiaranya tidak bisa masuk!") : placePearl();
        if (s.lamp >= 1) return say("Lentera kapal bersinar terang dan hangat.");
        if (s.pearlIn) return say("Mutiaranya ada di dalam lentera, tapi masih tidur.");
        return say(s.crust > 0 ? "Lentera tua ini tertutup pasir dan kerang kecil." : "Kaca lenteranya bersih, tapi lenteranya kosong.");
      case "capstan":
        if (an.where === "up") return say("Rantai jangkarnya sudah tergulung rapi.");
        if (an.where === "float") return onShip() ? winch() : say(crewLine());
        return say("Roda putar untuk rantai jangkar. Rantainya turun ke dasar laut.");
      case "anchor":
        if (an.where === "up") return say("Jangkarnya sudah naik!");
        if (s.reveal < 1) return say("Ada rantai yang masuk ke air gelap...");
        return say(s.kelp > 0 ? "Jangkar kapal terlilit rumput laut yang tebal di dasar air." : "Rumput lautnya sudah putus. Tapi jangkarnya berat sekali!");
      case "jar":
        if (s.reveal < 1) return say("Airnya gelap sekali di sini. Ada gelembung kecil naik dari bawah.");
        if (s.oki <= 0) return say("Guci tua di dasar laguna. Ada mata kecil yang malu-malu di dalamnya.");
        if (!done.shells()) return replay();
        s.wave = 1;
        wait(2).then(() => (s.wave = 0));
        return say("Oki melambai dengan delapan tangannya. Halo, Oki!");
      case "clam":
        if (s.reveal < 1) return say("Terlalu gelap untuk melihat apa pun di bawah air.");
        if (s.clamOpen < 1) return say("Kerang raksasa tertutup rapat. Kerang-kerang di batu kelihatannya teman dekatnya...");
        return say(s.pearl.where === "clam" ? "Mutiara cahaya berkilau di dalam kerang, jauh di bawah air." : "Kerang raksasa tersenyum lebar.");
      case "shell0": return pressShell(0);
      case "shell1": return pressShell(1);
      case "shell2": return pressShell(2);
      case "shell3": return pressShell(3);
      case "pole": {
        const u = s.tide, rising = world.tideAt(s.tc + 0.5) > u;
        if (u < 0.1) return say("Tiang belang: airnya SURUT! Pasir di tengah teluk kelihatan. Sekarang gampang menyeberang.");
        if (u > 0.9) return say("Tiang belang: airnya PASANG! Teluk jadi dalam. Kapal besar suka air dalam.");
        return say(rising ? "Tiang belang: airnya mulai naik..." : "Tiang belang: airnya mulai turun...");
      }
      case "bottle":
        return say("Ada surat di dalam botol: 'Kapal tua butuh tiang, layar, lampu, tambalan, dan jangkar. Lalu tunggu air pasang!'");
      case "chest":
        tween(0.4, (k) => (s.chest = k), ease.out).then(() => wait(1.4)).then(() => tween(0.5, (k) => (s.chest = 1 - k), ease.inOut));
        return say("Peti harta karun! Isinya... sendok tua, kaus kaki bajak laut, dan seekor kepiting yang kaget. Hihi!");
    }
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    let spot;
    if (target === "pebble") spot = { x: pebble.x, y: pebble.y };
    else if (target === "biscuit") spot = { x: biscuit.x, y: biscuit.y };
    else if (target === "fish") spot = { x: s.fishPos.x, y: s.fishPos.z + 6 };
    else if (target === "ship") spot = { x: P.MAST[0], y: P.MAST[1] + 20 };
    else if (target === "shell") spot = world.interact.find((o) => o.tag === "shell" + SEQ[prog]);
    else spot = world.interact.find((o) => o.tag === target);
    if (!spot) return null;
    if (skill && Math.hypot(lumi.x - spot.x, lumi.y - spot.y) < 30) return ui.skillButton?.(skill) ?? ui.glowButton ?? { x: spot.x, y: spot.y };
    return { x: spot.x, y: spot.y };
  }

  function update(dt) {
    clock += dt;
    const waiting = pending === "ride" || pending === "hole" || pending === "sail" || (api.step === "ride" && catAwake) || (api.step === "sail" && ready());
    s.speed = waiting && !s.hold ? 2.6 : 1;
    if (api.step === "done") return;
    const cyc = Math.floor(s.tc / 38);
    if (!acting) {
      if (pending === "ride" && low()) return askRide();
      if (pending === "hole" && low() && s.plug <= 0 && dist(P.HOLE[0], P.HOLE[1]) < 60) return plugHole();
      if (low() && lastTide >= 0.12 && api.step === "hole" && lowSaid !== cyc) {
        lowSaid = cyc;
        say("Air surut! Lubang di sisi kapal kelihatan lagi.", 4);
      }
      if (high() && lastTide <= 0.88 && ready() && highSaid !== cyc) {
        highSaid = cyc;
        say("Air pasang! Kapalnya mulai terapung-apung. Sekarang tiup layarnya!", 5);
      }
      if (lumi.glowing) {
        if (s.reveal <= 0 && dist(LAGOON.x, LAGOON.z + 4) < 30) reveal();
        else if (s.pearlIn && s.lamp <= 0 && dist(P.LANTERN[0], P.LANTERN[1]) < 26) lightLamp();
      }
    }
    lastTide = s.tide;
  }

  return { first: "fish", steps: STEPS, vague: true, onAction, goalPoint, update };
}
