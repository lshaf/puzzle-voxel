import { tween, wait, ease } from "../../../game/tween.js";
import { chime, chirp } from "../../../audio/sfx.js";
import * as sfx from "./sfx.js";
import { P, POND, PLAZA, STARS, ORDER, STAR_TOWER, starAt, onIsland } from "./layout.js";

const STEPS = {
  bloom: {
    goal: "grow:flower",
    hint: "Tiga bintang kecil hilang dari Kubah Rasi, jadi Kastil Bulan redup. Biscuit tidur di ayunan... di dekatnya, sebuah kuncup putih menunggu.",
    hint2: "Lihat taman di sebelah kiri. Kuncup putih di dekat ayunan butuh sihir alam.",
    hint3: "Terbang ke kuncup putih di dekat ayunan Biscuit, lalu pakai Tumbuh.",
  },
  scent: {
    goal: "gust:scent",
    hint: "Wangi manis melayang... tapi ke arah yang salah.",
    hint2: "Wangi Bunga Susu Bulan harus sampai ke hidung Biscuit. Angin bisa membawanya.",
    hint3: "Berdiri di dekat bunga, hadap ke arah Biscuit di ayunan, lalu pakai Tiup.",
  },
  find: {
    goal: "glow:pond",
    hint: "Kolam perak menyimpan rahasia di dalam gelap.",
    hint2: "Ada sesuatu di kolam taman, di kiri depan. Airnya terlalu gelap untuk dilihat.",
    hint3: "Terbang ke atas kolam perak, lalu pakai Cahaya.",
  },
  drift: {
    goal: "gust:bottle",
    hint: "Botol itu ringan, mengapung jauh dari tepi.",
    hint2: "Botol kaca di tengah kolam harus sampai ke tepi. Dorongan angin bisa membuatnya berlayar.",
    hint3: "Terbang ke dekat botol di kolam, hadap ke botol, lalu pakai Tiup.",
  },
  cork: {
    goal: "biscuit",
    hint: "Gabusnya macet. Satu memegang, satu menarik.",
    hint2: "Botol di tepi kolam butuh dua teman: yang besar memegang, yang kecil menarik.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit memegang botol, Pebble menarik gabusnya.",
  },
  tiny: {
    goal: "shrink:bottle",
    hint: "Leher botol itu sempit sekali...",
    hint2: "Bintang di dasar botol hanya bisa dicapai oleh yang sangat kecil.",
    hint3: "Terbang ke botol di tepi kolam, lalu pakai Mengecil.",
  },
  lift: {
    goal: "bubble:bottle",
    hint: "Bintang Biru tidur di dasar botol, terlalu dalam.",
    hint2: "Lumi yang mungil bisa meniup sesuatu yang bulat dan ringan ke dalam botol...",
    hint3: "Saat Lumi masih mungil, terbang ke botol, lalu pakai Gelembung.",
  },
  dust: {
    goal: "gust:machine",
    hint: "Di timur ada sesuatu yang terkubur debu.",
    hint2: "Gundukan debu di dekat menara kanan menyembunyikan sebuah mesin. Debu bulan ringan sekali...",
    hint3: "Terbang ke gundukan debu di dekat menara kanan, hadap ke sana, lalu pakai Tiup.",
  },
  planet: {
    goal: "biscuit",
    hint: "Satu planet hilang... dia duduk di tempat tinggi.",
    hint2: "Bola hijau ada di atas tiang batu di kanan. Yang pandai melompat bisa menjatuhkannya, yang kecil bisa menangkapnya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit menjatuhkan planet hijau, Pebble memasangnya.",
  },
  tune: {
    goal: "song:machine",
    hint: "Mesin Bintang seperti kotak musik besar. Tapi dia diam saja.",
    hint2: "Mesin Bintang di dekat menara kanan bergerak kalau mendengar suara merdu.",
    hint3: "Terbang ke Mesin Bintang, lalu pakai Nyanyi.",
  },
  ride: {
    goal: "pebble",
    hint: "Keranjang sudah turun. Siapa yang naik, siapa yang menekan?",
    hint2: "Pebble bisa naik keranjang di kaki menara. Pelat bulan di sebelahnya butuh seseorang yang berat.",
    hint3: "Terbang ke Pebble, lalu tekan Aksi. Pebble naik keranjang dan Biscuit duduk di pelat bulan.",
  },
  warm: {
    goal: "glow:tower",
    hint: "Bintang Emas menggigil di puncak menara.",
    hint2: "Bintang di sangkar puncak menara kedinginan. Dia butuh sesuatu yang hangat dan terang...",
    hint3: "Terbang ke kaki menara bintang, lalu pakai Cahaya.",
  },
  rock: {
    goal: "bubble:rock",
    hint: "Pulau Awan terlalu jauh. Batu bulan di tepi terlalu berat... kecuali dia melayang.",
    hint2: "Batu bulan bulat di tepi kanan depan bisa dibuat ringan oleh sesuatu yang penuh udara.",
    hint3: "Terbang ke batu bulan di tepi kanan depan, lalu pakai Gelembung.",
  },
  push: {
    goal: "gust:push",
    hint: "Batu melayang menunggu dorongan... ke arah celah.",
    hint2: "Batu bulan dalam gelembung harus pergi ke tengah celah menuju Pulau Awan. Angin bisa mendorongnya.",
    hint3: "Terbang ke sisi kiri batu yang melayang, hadap ke kanan ke arah Pulau Awan, lalu pakai Tiup.",
  },
  jump: {
    goal: "biscuit",
    hint: "Sekarang ada pijakan di tengah celah.",
    hint2: "Biscuit bisa melompat lewat batu bulan ke Pulau Awan sambil menggendong teman kecilnya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit menggendong Pebble ke Pulau Awan.",
  },
  moths: {
    goal: "bud",
    hint: "Kuncup ungu terkubur debu, dan ngengat tidur di atasnya.",
    hint2: "Di Pulau Awan, Biscuit dan Pebble bisa membersihkan kuncup ungu: satu mengusir ngengat, satu menggali.",
    hint3: "Terbang ke Pulau Awan, lalu tekan Aksi di kuncup ungu. Biscuit dan Pebble akan membantu.",
  },
  open: {
    goal: "song:bud",
    hint: "Kuncup ungu takut gelap, tapi suka lagu.",
    hint2: "Kuncup ungu di Pulau Awan mau mekar kalau ada lagu... dan ada terang.",
    hint3: "Terbang ke kuncup ungu di Pulau Awan. Pakai Cahaya, lalu pakai Nyanyi sambil tetap bercahaya.",
  },
  ribbon: {
    goal: "biscuit",
    hint: "Ada permadani rahasia, tergulung tinggi dan terikat pita.",
    hint2: "Di atas pintu kastil ada gulungan permadani. Yang pandai melompat bisa naik ke balkon, yang bergigi tajam bisa memotong pitanya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit membawa Pebble ke balkon kastil untuk menggigit pitanya.",
  },
  unroll: {
    goal: "gust:tapestry",
    hint: "Gulungan kaku itu ingin terbuka.",
    hint2: "Permadani di depan kastil masih tergulung. Embusan dari depan bisa membukanya.",
    hint3: "Terbang ke depan permadani di pintu kastil, hadap ke permadani, lalu pakai Tiup.",
  },
  read: {
    goal: "glow:tapestry",
    hint: "Benang perak hanya bersinar dalam terang.",
    hint2: "Gambar di permadani kastil terlalu gelap untuk dilihat...",
    hint3: "Terbang ke depan permadani, lalu pakai Cahaya. Lihat urutan bintangnya!",
  },
  stars: {
    goal: "stars",
    hint: "Kubah Rasi menunggu. Sambungkan bintang seperti di permadani.",
    hint2: "Tekan Aksi di bintang-bintang Plaza Rasi sesuai urutan di permadani. Lupa? Tekan Aksi di permadani untuk melihatnya lagi.",
    hint3: "Tekan Aksi di bintang: ungu, biru, kuning, hijau, merah muda, lalu putih.",
  },
  moon: {
    goal: "song:plaza",
    hint: "Rasi sudah menyala, tapi Bulan masih tidur.",
    hint2: "Bulan sabit di kiri belakang suka lagu. Lagu bangun yang ceria!",
    hint3: "Terbang ke Plaza Rasi, lalu pakai Nyanyi.",
  },
};

const BR = { A: ["find", "drift", "cork", "tiny", "lift"], B: ["dust", "planet", "tune", "ride", "warm"], C: ["rock", "push", "jump", "moths", "open"], D: ["ribbon", "unroll", "read"] };
const NEEDS_CAT = ["cork", "planet", "ride", "jump", "moths", "ribbon"];
const KEYS = ["A", "B", "C", "D"];
const HOME_Y = 182, HOME_STOPS = [146, 190, 160, 198];
const SLOTS = [[160, 59, 42], [170, 63, 41], [180, 59, 42]];
const TOWER_SPOT = { x: STAR_TOWER.x, y: STAR_TOWER.z + 18 };
const NAMES = ["Bintang Biru", "Bintang Emas", "Bintang Merah Muda"];

export default function kastilBulan({ world, lumi, pebble, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, B = s.bottle, RK = s.rock, RB = s.rockBub, TB = s.tiny, K = s.kids;
  const done = {};
  let focus = "A", away = null, acting = false, clock = 0, lastFlavour = -9;
  let catLift = 8, catAt = "hammock", pebLift = 0, inBasket = false, carryPlanet = false, pdx = 0, pdz = 1;
  let seq = 0, playing = false, stone = false, shore = false, rockFloat = false;

  Object.assign(biscuit, { x: P.HAMMOCK[0], y: P.HAMMOCK[1] + 1, scripted: true, sitting: false, height: 8, face: 1 });
  biscuit.mode = "sleep";
  biscuit.sleep?.();
  pebble.lift = 0;

  const lerp = (a, b, k) => a + (b - a) * k;
  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const near = (x, z, rr) => dist(x, z) < rr;
  const awake = () => !!done.scent;
  const branchDone = (b) => BR[b].every((k) => done[k]);

  const facing = (x, z, range = 72) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 14) return true;
    const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (z - lumi.y) * f.y) / (d * fl) > 0.2;
  };

  function flavour(line) {
    if (clock - lastFlavour < 1) return;
    lastFlavour = clock;
    say(line, 5);
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    run(fn).finally(() => (acting = false));
  }

  const wakeStep = () => (done.bloom ? "scent" : "bloom");

  function next() {
    const order = away ? [away, ...KEYS.filter((b) => b !== away)] : [focus, ...KEYS.filter((b) => b !== focus)];
    if (!done.bloom && !done.anyBranch) return "bloom";
    for (const b of order) for (const k of BR[b]) if (!done[k]) return NEEDS_CAT.includes(k) && !awake() ? wakeStep() : k;
    if (!awake()) return wakeStep();
    for (const k of ["stars", "moon"]) if (!done[k]) return k;
    return "moon";
  }

  function complete(key, branch, delay = 0) {
    done[key] = true;
    if (branch) {
      focus = branch;
      done.anyBranch = true;
    }
    if (delay > 0) wait(delay).then(() => api.step !== "done" && goTo(next()));
    else goTo(next());
  }

  function stream(x0, y0, z0, x1, y1, z1, n, colors) {
    for (let i = 0; i < n; i++) {
      const k = Math.random();
      world.fx.spark.emit(lerp(x0, x1, k * 0.3), lerp(y0, y1, k * 0.3), lerp(z0, z1, k * 0.3), (x1 - x0) * (0.7 + Math.random() * 0.5), (y1 - y0) * 0.6 + 4, (z1 - z0) * (0.7 + Math.random() * 0.5), 0.5 + Math.random() * 0.4, 1.2 + Math.random() * 0.4, colors[i % colors.length]);
    }
  }

  function wander() {
    if (api.step === "done") return;
    pebble.stops = HOME_STOPS;
    pebble.i = 0;
    pebble.wait = 1.5;
    pebble.scripted = false;
  }

  async function pebbleHome() {
    pebble.scripted = true;
    pebLift = 0;
    await pebble.go({ x: Math.min(198, Math.max(146, pebble.x)), y: HOME_Y }, { speed: 55 });
    wander();
  }

  async function pebbleTo(x, y, o = {}) {
    pebble.scripted = true;
    await pebble.go({ x, y }, { speed: 55, ...o });
  }

  async function catTo(x, y, o = {}) {
    await biscuit.go({ x, y }, { speed: 50, ...o });
  }

  async function catHop(x, y, h, lift0, lift1) {
    const x0 = biscuit.x, y0 = biscuit.y, dd = Math.hypot(x - x0, y - y0) || 1;
    await biscuit.go({ x, y }, {
      hop: h, speed: 60,
      carry: (bx, by) => {
        const k = Math.min(1, Math.hypot(bx - x0, by - y0) / dd);
        catLift = lerp(lift0, lift1, k);
      },
    });
    catLift = lift1;
  }

  async function leave() {
    if (catAt === "home") {
      catAt = "moving";
      await catHop(P.CAT_HOME[0] + 10, P.CAT_HOME[1] - 4, 3, 2, 0);
    }
    catAt = "moving";
  }

  async function catHome() {
    catAt = "moving";
    catLift = 0;
    await catTo(P.CAT_HOME[0] + 10, P.CAT_HOME[1] - 4);
    await catHop(P.CAT_HOME[0], P.CAT_HOME[1], 3, 0, 2);
    biscuit.face = 1;
    catAt = "home";
    biscuit.act?.("purr");
  }

  async function mount() {
    pebble.scripted = true;
    pebLift = 0;
    await pebble.go({ x: biscuit.x - 6, y: biscuit.y + 2 }, { speed: 60 });
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 4 });
    pebble.riding = biscuit;
    sfx.squeak();
  }

  function dismount(x, y, lift = 0) {
    pebble.riding = null;
    pebble.x = x;
    pebble.y = y;
    pebLift = lift;
  }

  async function toDome(i) {
    const k = K[i], x0 = k.x, y0 = k.y, z0 = k.z, [x1, y1, z1] = SLOTS[i];
    k.in = "";
    sfx.giggle();
    await tween(2.6, (u) => {
      k.x = lerp(x0, x1, u);
      k.z = lerp(z0, z1, u);
      k.y = lerp(y0, y1, u) + Math.sin(u * Math.PI) * 26;
      k.s = lerp(k.s, 0.6, Math.min(1, u * 2));
    }, ease.inOut);
    k.x = x1;
    k.y = y1;
    k.z = z1;
    k.in = "dome";
    world.sparkleAt(x1, y1, z1, 16, [0xffffff, STARS[[1, 2, 4][i]].col, 0xfff0b0]);
    const f0 = s.domeFill;
    await tween(1, (u) => (s.domeFill = f0 + u), ease.out);
    s.domeFill = Math.round(f0 + 1);
    chime();
    const n = s.domeFill;
    say(n === 1 ? `${NAMES[i]} pulang ke Kubah Rasi! Masih dua bintang kecil lagi.` : n === 2 ? `${NAMES[i]} pulang! Tinggal satu bintang kecil lagi.` : `${NAMES[i]} pulang! Tiga bintang kecil sudah di Kubah Rasi. Bintang-bintang di Plaza Rasi mulai berkilau...`, 5);
  }

  const bloomFlower = () => act(async () => {
    sfx.sprout();
    await tween(1.8, (k) => (s.bloom = k), ease.out);
    s.bloom = 1;
    world.sparkleAt(P.FLOWER[0], 10, P.FLOWER[1], 14, [0xfff8f0, 0xffe08a, 0xffd8f0]);
    stream(P.FLOWER[0], 10, P.FLOWER[1], P.FLOWER[0] + 30, 14, P.FLOWER[1] + 16, 10, [0xfff4f0, 0xffe8a0]);
    say("Bunga Susu Bulan mekar! Wanginya manis sekali... tapi angin malam membawanya ke arah lain.", 5);
    complete("bloom", null, 0.5);
  });

  const wakeCat = () => act(async () => {
    sfx.swish();
    stream(P.FLOWER[0], 10, P.FLOWER[1], biscuit.x, 10, biscuit.y, 22, [0xfff4f0, 0xffe8a0, 0xffd8f0]);
    lumi.flyTo({ x: P.FLOWER[0] + 16, y: P.FLOWER[1] + 18 });
    await wait(1);
    await biscuit.act?.("look", 1);
    sfx.mew();
    await biscuit.wake?.();
    biscuit.mode = "awake";
    say("Biscuit mencium wangi Bunga Susu Bulan... dia bangun dan menggeliat. 'Mrrr... wangi sekali!'", 5);
    catAt = "moving";
    await catHop(P.HAMMOCK[0], P.HAMMOCK[1] + 12, 5, 8, 0);
    await catTo(P.CAT_HOME[0] + 10, P.CAT_HOME[1] - 4);
    await catHop(P.CAT_HOME[0], P.CAT_HOME[1], 3, 0, 2);
    catAt = "home";
    biscuit.face = 1;
    biscuit.act?.("purr");
    complete("scent", null, 1);
  });

  const findBottle = () => act(async () => {
    sfx.sparkle();
    B.show = 1;
    await tween(1.6, (k) => {
      s.pondLit = k;
      B.y = lerp(-3, 0.2, k);
      K[0].glow = lerp(0.25, 0.7, k);
    }, ease.inOut);
    sfx.splash();
    world.sparkleAt(B.x, 2, B.z, 10, [0xa8d8ff, 0xffffff]);
    say("Cahaya Lumi menembus air... sebuah botol kaca muncul! Di dalamnya ada sesuatu yang berkedip biru.", 5);
    tween(2, (k) => (s.pondLit = 1 - k * 0.6), ease.inOut);
    complete("find", "A", 1);
  });

  const driftBottle = () => act(async () => {
    sfx.swish();
    const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    let dx = f.x / fl, dz = f.y / fl;
    let tx = POND.x + dx * (POND.r + 3), tz = POND.z + dz * (POND.r + 3) / 1.15;
    if (!onIsland(tx + dx * 14, tz + dz * 14) || !onIsland(tx - dz * 10, tz + dx * 10)) {
      dx = 1;
      dz = 0;
      tx = POND.x + POND.r + 3;
      tz = POND.z;
    }
    const x0 = B.x, z0 = B.z, r0 = B.rot, r1 = Math.atan2(-dz, dx);
    await tween(2.4, (k) => {
      B.x = lerp(x0, tx, k);
      B.z = lerp(z0, tz, k);
      B.rot = lerp(r0, r1, Math.min(1, k * 1.5));
      B.y = 0.2 + Math.max(0, k - 0.8) * 7;
    }, ease.inOut);
    B.y = 1.6;
    shore = true;
    sfx.thunk();
    say("Wuss! Botolnya berlayar ke tepi kolam. Tapi gabusnya macet sekali...", 5);
    complete("drift", "A", 1);
  });

  const neck = (k = 9) => ({ x: B.x + Math.cos(B.rot) * k, y: B.z - Math.sin(B.rot) * k });

  const uncork = () => act(async () => {
    const nx = Math.cos(B.rot), nz = -Math.sin(B.rot);
    lumi.flyTo({ x: B.x - nz * 18 + nx * 4, y: B.z + nx * 18 + nz * 4 + 6 });
    say("Biscuit, pegang botolnya! Pebble, tarik gabusnya!", 4);
    await leave();
    const hold = pebbleTo(neck(11).x, neck(11).y);
    await catTo(B.x - nx * 7, B.z - nz * 7 + 3);
    biscuit.face = nx >= 0 ? 1 : -1;
    biscuit.sitting = true;
    await biscuit.act?.("sit", 0.8);
    await hold;
    await pebble.go({ x: neck(8).x, y: neck(8).y }, { speed: 20, anim: "push" });
    sfx.creak();
    await pebble.go({ x: neck(12).x, y: neck(12).y }, {
      speed: 6, anim: "push", face: nx >= 0 ? -1 : 1,
      carry: (x, y) => (s.cork.x = Math.hypot(x - neck(8).x, y - neck(8).y) * 0.5),
    });
    sfx.cork();
    await tween(0.7, (k) => {
      s.cork.x = 2 + k * 10;
      s.cork.y = Math.sin(k * Math.PI) * 10;
    }, ease.out);
    s.cork.off = 1;
    world.sparkleAt(neck(6).x, 3, neck(6).y, 12, [0xa8d8ff, 0xffffff]);
    biscuit.sitting = false;
    say("Plop! Biscuit memegang botolnya, Pebble menarik gabusnya. Tapi Bintang Biru masih tidur di dasar botol...", 5);
    pebbleHome();
    await catHome();
    complete("cork", "A", 0.5);
  });

  const tinyDone = () => {
    if (done.tiny) return;
    sfx.sparkle();
    say("Lumi jadi mungil! Sekarang leher botolnya terasa seperti pintu yang lebar.", 4);
    complete("tiny", "A");
  };

  const liftStar = () => act(async () => {
    done.tiny = true;
    const n0 = neck(9), k0 = K[0];
    TB.x = lumi.x;
    TB.y = 16;
    TB.z = lumi.y;
    TB.r = 1.4;
    sfx.pop();
    await tween(0.5, (k) => (TB.on = k), ease.out);
    await tween(1.1, (k) => {
      TB.x = lerp(lumi.x, n0.x, k);
      TB.z = lerp(lumi.y, n0.y, k);
      TB.y = lerp(16, B.y, k);
    }, ease.inOut);
    await tween(0.8, (k) => {
      TB.x = lerp(n0.x, k0.x, k);
      TB.z = lerp(n0.y, k0.z, k);
    }, ease.inOut);
    k0.in = "";
    await tween(0.6, (k) => (TB.r = lerp(1.4, 2.6, k)), ease.out);
    const x0 = k0.x, z0 = k0.z;
    await tween(1.6, (k) => {
      const u = Math.min(1, k * 1.6), xs = lerp(x0, n0.x + Math.cos(B.rot) * 4, u), zs = lerp(z0, n0.y - Math.sin(B.rot) * 4, u);
      k0.x = xs;
      k0.z = zs;
      k0.y = B.y + Math.max(0, k - 0.6) * 22;
      k0.glow = lerp(0.7, 1.2, k);
      TB.x = xs;
      TB.z = zs;
      TB.y = k0.y;
    }, ease.inOut);
    sfx.pop();
    tween(0.3, (k) => (TB.on = 1 - k), ease.in).then(() => (TB.on = 0));
    say("Gelembung mungil masuk ke botol... Bintang Biru melayang keluar! 'Terima kasih, peri kecil!'", 5);
    await toDome(0);
    complete("lift", "A", 0.5);
  });

  const clearDust = () => act(async () => {
    sfx.dustPuff();
    sfx.swish();
    for (let i = 0; i < 4; i++) {
      world.puffs(P.MACHINE[0], P.MACHINE[1], 10, 22);
      await tween(0.4, (k) => (s.dust = Math.min(1, (i + k) / 4)), ease.linear);
    }
    s.dust = 1;
    world.sparkleAt(P.MACHINE[0], 14, P.MACHINE[1], 12, [0xffd86a, 0xffffff]);
    say("Wusss! Debu bulan beterbangan. Di bawahnya ada Mesin Bintang... tapi satu planetnya hilang. Lihat, ada bola hijau di atas tiang batu!", 6);
    complete("dust", "B", 1);
  });

  const fetchPlanet = () => act(async () => {
    lumi.flyTo({ x: P.PILLAR[0] - 26, y: P.PILLAR[1] + 30 });
    say("Biscuit, lompat ke tiang! Pebble, tangkap planetnya!", 4);
    await leave();
    const peb = pebbleTo(P.PILLAR[0] + 6, P.PILLAR[1] + 12);
    await catTo(P.PILLAR[0] - 14, P.PILLAR[1] + 14);
    await catHop(P.PILLAR[0] - 8, P.PILLAR[1] + 6, 5, 0, 8);
    await catHop(P.PILLAR[0], P.PILLAR[1], 6, 8, 19);
    sfx.mew();
    await peb;
    biscuit.face = 1;
    await biscuit.act?.("swat", 0.8);
    const p = s.planet, x0 = p.x, y0 = p.y, z0 = p.z, tx = pebble.x - 2, tz = pebble.y - 2;
    await tween(0.9, (k) => {
      p.x = lerp(x0, tx, k);
      p.z = lerp(z0, tz, k);
      p.y = lerp(y0, 2, k * k) + Math.sin(k * Math.PI) * 4;
    }, ease.linear);
    sfx.thunk();
    chirp();
    s.planetAt = 1;
    carryPlanet = true;
    say("Hap! Pebble menangkap planet hijau!", 3);
    const back = (async () => {
      await catHop(P.PILLAR[0] - 8, P.PILLAR[1] + 6, 5, 19, 8);
      await catHop(P.PILLAR[0] - 14, P.PILLAR[1] + 16, 4, 8, 0);
      await catHome();
    })();
    await pebble.go({ x: P.MACHINE[0] + 18, y: P.MACHINE[1] + 6 }, { speed: 30, anim: "push" });
    carryPlanet = false;
    s.planetAt = 2;
    sfx.clank();
    world.sparkleAt(P.MACHINE[0] + 15, 9, P.MACHINE[1], 12, [0x8ae07a, 0xffd86a]);
    say("Klik! Planet hijau terpasang di Mesin Bintang. Sekarang mesinnya lengkap!", 4);
    pebbleHome();
    await back;
    complete("planet", "B", 0.5);
  });

  const tune = () => act(async () => {
    sfx.musicBox();
    lumi.flyTo({ x: P.MACHINE[0] - 4, y: P.MACHINE[1] + 26 });
    await tween(1.6, (k) => (s.spin = k), ease.in);
    s.spin = 1;
    sfx.creak();
    say("Mesin Bintang berputar sambil bermain musik! Keranjang di menara turun pelan-pelan...", 5);
    const y0 = s.basketY;
    await tween(3.2, (k) => (s.basketY = lerp(y0, 0, k)), ease.inOut);
    s.basketY = 0;
    sfx.thunk();
    complete("tune", "B", 0.5);
  });

  const ride = () => act(async () => {
    lumi.flyTo({ x: P.PLATE[0] - 6, y: P.PLATE[1] + 30 });
    say("Pebble, naik keranjang! Biscuit, duduk di pelat bulan!", 4);
    pebble.riding = null;
    const peb = (async () => {
      await pebbleTo(P.BASKET[0], P.BASKET[1] + 9);
      await pebble.go({ x: P.BASKET[0], y: P.BASKET[1] }, { hop: 3 });
      inBasket = true;
      sfx.squeak();
    })();
    await leave();
    await catTo(P.PLATE[0], P.PLATE[1] + 12);
    await catHop(P.PLATE[0], P.PLATE[1], 4, 0, 2);
    await peb;
    biscuit.sitting = true;
    biscuit.face = 1;
    catAt = "plate";
    away = "B";
    await biscuit.act?.("sit", 0.8);
    sfx.creak();
    await tween(0.6, (k) => (s.press = k), ease.out);
    await tween(3, (k) => (s.basketY = lerp(0, 58, k)), ease.inOut);
    s.basketY = 58;
    inBasket = false;
    const lx0 = pebLift;
    await pebble.go({ x: P.BASKET[0], y: STAR_TOWER.z + 9 }, { speed: 10, carry: () => (pebLift = lx0 + 3) });
    pebLift = 62;
    await pebble.go({ x: P.BASKET[0] - 1, y: STAR_TOWER.z + 7 }, { speed: 8, anim: "push" });
    sfx.clank();
    await tween(0.8, (k) => (s.cageOpen = k), ease.out);
    say("Keranjang naik! Pebble membuka pintu sangkar... Bintang Emas di dalamnya kedinginan dan tertidur. Brrr.", 5);
    complete("ride", "B", 0.5);
  });

  const warm = () => act(async () => {
    sfx.sparkle();
    const k1 = K[1];
    await tween(1.8, (k) => (k1.glow = lerp(0.2, 1.2, k)), ease.inOut);
    sfx.yawn();
    say("Cahaya Lumi menghangatkan Bintang Emas. Dia menguap... lalu tersenyum!", 4);
    await wait(0.6);
    const back = (async () => {
      await pebble.go({ x: P.BASKET[0], y: P.BASKET[1] }, { speed: 10 });
      pebLift = 59;
      inBasket = true;
      biscuit.sitting = false;
      await tween(0.4, (k) => (s.press = 1 - k), ease.out);
      sfx.creak();
      await tween(3, (k) => (s.basketY = lerp(58, 0, k)), ease.inOut);
      s.basketY = 0;
      inBasket = false;
      await pebble.go({ x: P.BASKET[0], y: P.BASKET[1] + 9 }, { hop: 3 });
      pebLift = 0;
      pebbleHome();
      await catHop(P.PLATE[0], P.PLATE[1] + 12, 4, 2, 0);
      away = null;
      await catHome();
    })();
    await toDome(1);
    await back;
    complete("warm", "B", 0.5);
  });

  const floatRock = () => act(async () => {
    sfx.pop();
    RB.x = RK.x;
    RB.y = RK.y;
    RB.z = RK.z;
    RB.r = 7;
    await tween(0.7, (k) => (RB.on = k), ease.out);
    RB.on = 1;
    await tween(1.6, (k) => {
      RK.y = lerp(4, 12, k);
      RB.y = RK.y;
    }, ease.inOut);
    rockFloat = true;
    say("Batu bulan melayang di dalam gelembung!", 4);
    complete("rock", "C", 1);
  });

  const pushRock = () => act(async () => {
    sfx.swish();
    const x0 = RK.x, z0 = RK.z;
    await tween(2.2, (k) => {
      RK.x = lerp(x0, P.STONE[0], k);
      RK.z = lerp(z0, P.STONE[1], k);
      RK.y = 12 + Math.sin(k * Math.PI) * 3;
      RB.x = RK.x;
      RB.y = RK.y;
      RB.z = RK.z;
    }, ease.inOut);
    sfx.pop();
    await tween(0.3, (k) => (RB.on = 1 - k), ease.in);
    RB.on = 0;
    rockFloat = false;
    await tween(1.2, (k) => (RK.y = lerp(12, -0.6, k)), ease.bounce);
    stone = true;
    world.sparkleAt(RK.x, 2, RK.z, 14, [0xe8e4c8, 0xffffff, 0xc8d8ff]);
    say("Pop! Gelembungnya pecah, tapi di bulan batu bisa melayang. Sekarang ada batu loncatan di tengah celah!", 5);
    complete("push", "C", 1);
  });

  const jumpIslet = () => act(async () => {
    lumi.flyTo({ x: P.STONE[0], y: P.STONE[1] + 26 });
    say("Ayo, Pebble, naik ke punggung Biscuit! Kita ke Pulau Awan!", 4);
    await leave();
    await mount();
    await catTo(P.ROCK[0] - 2, P.ROCK[1] - 1);
    biscuit.face = 1;
    await biscuit.act?.("look", 0.6);
    await catHop(RK.x, RK.z, 9, 0, 3.6);
    sfx.mew();
    await catHop(P.ISLET_EDGE[0] + 2, P.ISLET_EDGE[1], 9, 3.6, 0);
    await catTo(P.BUD[0] - 14, P.BUD[1] + 6);
    dismount(P.BUD[0] - 8, P.BUD[1] + 9);
    catAt = "islet";
    away = "C";
    chirp();
    say("Hop, hop! Biscuit melompat lewat batu bulan sambil menggendong Pebble. Mereka sampai di Pulau Awan!", 5);
    complete("jump", "C", 1);
  });

  const shoo = () => act(async () => {
    lumi.flyTo({ x: P.BUD[0] - 4, y: P.BUD[1] + 26 });
    biscuit.face = 1;
    await biscuit.act?.("pounce", 1.2);
    sfx.flutter();
    tween(2.6, (k) => (s.moths = k), ease.inOut).then(() => (s.moths = 1));
    say("Biscuit melompat main-main. Ngengat bulan terbang ke lampu-lampu!", 4);
    await wait(1);
    await pebble.go({ x: P.BUD[0] - 5, y: P.BUD[1] + 5 }, { speed: 30 });
    sfx.dustPuff();
    for (let i = 0; i < 3; i++) {
      world.puffs(P.BUD[0], P.BUD[1], 8, 12);
      await pebble.go({ x: P.BUD[0] - 5 + (i % 2 ? 2 : -2), y: P.BUD[1] + 5 }, { speed: 14, anim: "push" });
      s.mound = 1 - (i + 1) / 3;
    }
    s.mound = 0;
    await tween(1.4, (k) => (s.budDroop = 1 - k), ease.out);
    s.budDroop = 0;
    sfx.sprout();
    say("Pebble menggali debu, dan kuncup ungu besar itu berdiri tegak!", 4);
    complete("moths", "C", 0.5);
  });

  const openBud = () => act(async () => {
    sfx.musicBox();
    await tween(2, (k) => (s.budOpen = k), ease.out);
    s.budOpen = 1;
    const k2 = K[2];
    k2.x = P.BUD[0];
    k2.y = 12;
    k2.z = P.BUD[1];
    k2.s = 0.2;
    k2.show = 1;
    await tween(1, (k) => {
      k2.s = lerp(0.2, 0.6, k);
      k2.y = 12 + k * 6;
    }, ease.out);
    say("Kuncup ungu mekar mendengar lagu dalam terang... Bintang Merah Muda keluar sambil tertawa!", 5);
    const back = (async () => {
      await mount();
      await catTo(P.ISLET_EDGE[0] + 2, P.ISLET_EDGE[1]);
      biscuit.face = -1;
      await catHop(RK.x, RK.z, 9, 0, 3.6);
      await catHop(P.ROCK[0] - 2, P.ROCK[1] - 1, 9, 3.6, 0);
      await catTo(P.ROCK[0] - 14, P.ROCK[1] - 6);
      dismount(P.ROCK[0] - 18, P.ROCK[1] - 4);
      away = null;
      pebbleHome();
      await catHome();
    })();
    await toDome(2);
    await back;
    complete("open", "C", 0.5);
  });

  const ribbon = () => act(async () => {
    lumi.flyTo({ x: P.TAPESTRY[0] + 12, y: P.TAPESTRY[1] + 30 });
    say("Biscuit, bawa Pebble ke balkon! Pebble, gigit pitanya!", 4);
    await leave();
    await mount();
    await catTo(153, 68);
    await catHop(153, 56, 5, 0, 8);
    await catHop(148, 49, 6, 8, 18);
    await catHop(158, 49, 7, 18, 32);
    await catTo(162, 49, { speed: 25 });
    catAt = "balcony";
    dismount(167, 49, 32);
    await pebble.go({ x: 168, y: 49 }, { speed: 12 });
    for (let i = 0; i < 3; i++) {
      sfx.squeak();
      await pebble.go({ x: 168 + (i % 2 ? 1 : -1), y: 49 }, { speed: 8, anim: "push" });
    }
    await tween(0.8, (k) => (s.ribbon = k), ease.out);
    s.ribbon = 1;
    sfx.thunk();
    world.sparkleAt(170, 24, 50, 12, [0xe8ecff, 0xffffff]);
    say("Pebble menggigit pita perak sampai putus! Permadaninya terlepas... tapi masih tergulung kaku.", 5);
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { speed: 20 });
    pebble.riding = biscuit;
    pebLift = 0;
    await catTo(158, 49, { speed: 25 });
    await catHop(148, 49, 6, 32, 18);
    await catHop(153, 56, 5, 18, 8);
    await catHop(153, 68, 5, 8, 0);
    dismount(158, 70);
    pebbleHome();
    await catHome();
    complete("ribbon", "D", 0.5);
  });

  const unroll = () => act(async () => {
    sfx.swish();
    await tween(2, (k) => (s.unroll = k), ease.out);
    s.unroll = 1;
    sfx.thunk();
    say("Wuss! Permadani terbuka lebar. Ada gambar dari benang perak... tapi gelap sekali, susah dilihat.", 5);
    complete("unroll", "D", 1);
  });

  async function playSequence(delay = 0.4) {
    if (playing) return;
    playing = true;
    await wait(delay);
    for (const i of ORDER) {
      sfx.note(i);
      await tween(0.8, (k) => (s.tapLit[i] = Math.sin(k * Math.PI)), ease.linear);
      s.tapLit[i] = 0;
      await wait(0.15);
    }
    playing = false;
  }

  const read = () => act(async () => {
    sfx.sparkle();
    await tween(1.6, (k) => (s.read = k), ease.inOut);
    s.read = 1;
    say("Benang perak menyala! Ini rasi Kelinci Bulan. Lihat urutan bintangnya...", 5);
    await playSequence(0.6);
    say("Ingat urutannya, ya! Bintang yang sama ada di Plaza Rasi.", 5);
    complete("read", "D", 0.5);
  });

  const replay = () => {
    if (playing) return;
    say("Permadani Kelinci Bulan menunjukkan urutannya lagi...", 4);
    playSequence(0.3);
  };

  const ready = () => s.domeFill >= 3 && done.read && !done.stars;

  function resetStars() {
    seq = 0;
    for (let q = 0; q < 6; q++) s.gemLit[q] = 0;
    s.lines = 0;
  }

  const pressStar = (i) => {
    if (!ready()) {
      sfx.note(i);
      tween(0.6, (k) => (s.gemLit[i] = (1 - k) * 0.6), ease.out);
      if (done.stars) return flavour(`Bintang ${STARS[i].name} bersinar terang. Ting!`);
      if (s.domeFill < 3) return flavour(`Bintang ${STARS[i].name} berbunyi 'ting'... tapi Kubah Rasi masih redup. Bintang kecilnya belum pulang semua.`);
      return flavour(`Bintang ${STARS[i].name} berbunyi 'ting'. Bintang-bintang ini menunggu sebuah gambar rasi... mungkin tersembunyi di kastil.`);
    }
    if (playing) return;
    if (ORDER[seq] === i) {
      sfx.note(i);
      s.gemLit[i] = 1;
      world.sparkleAt(starAt(i)[0], 8, starAt(i)[1], 8, [STARS[i].col, 0xffffff]);
      const l0 = s.lines, l1 = seq;
      if (seq > 0) tween(0.5, (k) => (s.lines = lerp(l0, l1, k)), ease.out).then(() => (s.lines = l1));
      seq++;
      if (seq === ORDER.length) {
        return act(async () => {
          await wait(0.5);
          for (let k = 0; k < 6; k++) sfx.note(k, k * 0.1, 0.22);
          s.lines = 5;
          chime();
          world.sparkleAt(PLAZA.x, 10, PLAZA.z, 24, [0xffffff, 0xd8e0ff, 0xffe08a]);
          say("Rasi Kelinci Bulan tersambung! Kubah Rasi bersinar... tapi Bulan sabit di belakang kastil masih tidur.", 6);
          complete("stars", null, 1);
        });
      }
      return;
    }
    sfx.buzz();
    resetStars();
    act(async () => {
      say("Hmm, bukan bintang itu. Lihat permadaninya lagi, ya!", 3);
      await wait(1);
      await playSequence(0.2);
    });
  };

  const finale = () => act(async () => {
    done.moon = true;
    pebble.scripted = true;
    sfx.musicBox();
    await lumi.flyTo({ x: PLAZA.x, y: PLAZA.z + 40 });
    sfx.yawn();
    await tween(1.2, (k) => (s.face = k), ease.inOut);
    s.face = 1;
    chime();
    tween(4, (k) => (s.wake = k), ease.inOut);
    for (let q = 0; q < 6; q++) sfx.note(q, q * 0.15, 0.28);
    say("Bulan sabit membuka matanya dan tersenyum!", 4);
    pebble.riding = null;
    pebLift = 0;
    pebble.go({ x: PLAZA.x - 16, y: PLAZA.z + 44 }, { speed: 50 });
    if (catAt === "home") await leave();
    biscuit.sitting = false;
    catLift = 0;
    biscuit.go({ x: PLAZA.x + 16, y: PLAZA.z + 44 }, { speed: 50 }).then(() => biscuit.act?.("purr", 3));
    for (let i = 0; i < 3; i++) world.sparkleAt(SLOTS[i][0], SLOTS[i][1], SLOTS[i][2], 12, [0xffffff, 0xffe08a]);
    await wait(2.4);
    lumi.glowing = false;
    ui.setGlow?.(false);
    ui.setSkill?.("glow", false);
    if (lumi.small) {
      lumi.small = false;
      ui.setSkill?.("shrink", false);
    }
    await celebrate("Hore! Bulan bangun dan tersenyum. Rasi Kelinci Bulan bersinar, dan Kastil Bulan berkilau perak lagi!");
  });

  const atBottle = (rr = 30) => B.show > 0 && near(B.x, B.z, rr);
  const atTower = (rr = 48) => near(TOWER_SPOT.x, TOWER_SPOT.y, rr);
  const atTap = (rr = 46) => near(P.TAPESTRY[0], P.TAPESTRY[1] + 14, rr);
  const atBud = (rr = 36) => near(P.BUD[0], P.BUD[1], rr);
  const atMoon = () => lumi.x < 70 && lumi.y < 70;
  const catBusy = () => catAt === "plate" || catAt === "islet" || catAt === "balcony" || catAt === "moving";

  function catTask() {
    if (!awake()) return null;
    if (away === "C") return done.jump && !done.moths ? shoo : null;
    if (catBusy()) return null;
    const list = { cork: shore && !done.cork ? uncork : null, planet: done.dust && !done.planet ? fetchPlanet : null, ride: done.tune && !done.ride ? ride : null, jump: done.push && !done.jump ? jumpIslet : null, ribbon: !done.ribbon ? ribbon : null };
    if (list[api.step]) return list[api.step];
    for (const b of [focus, ...KEYS.filter((k) => k !== focus)]) for (const k of BR[b]) if (list[k]) return list[k];
    return null;
  }

  function onCat() {
    if (!awake()) return flavour("Biscuit tidur pulas di ayunan. Zzz... hidungnya bergerak-gerak, seperti mencium sesuatu dalam mimpi.");
    if (catAt === "plate") return flavour("Biscuit duduk di pelat bulan, menahan keranjang supaya tetap di atas. 'Meong!'");
    if (catAt === "islet" && done.moths) return flavour("Biscuit menunggu di Pulau Awan, menatap kuncup ungu.");
    const task = catTask();
    if (task) return task();
    if (catAt !== "home") return;
    biscuit.act?.("purr");
    if (done.rock && !done.push) return flavour("Biscuit menatap celah ke Pulau Awan. 'Meong... terlalu lebar untuk dilompati!'");
    return flavour("Biscuit mendengkur. Dia siap membantu kalau ada yang perlu dipegang, dilompati, atau diduduki.");
  }

  function onPebble() {
    if (away === "C") return done.moths ? flavour("Pebble melambai dari Pulau Awan. 'Kuncupnya sudah bersih!'") : shoo();
    if (away === "B") return flavour("Pebble melambai dari puncak menara. 'Bintangnya kedinginan, Lumi!'");
    if (done.tune && !done.ride) return awake() && !catBusy() ? ride() : flavour("Pebble melompat ke keranjang... tapi tidak ada yang berat untuk duduk di pelat bulan.");
    if (shore && !done.cork) return awake() && !catBusy() ? uncork() : flavour("Pebble menarik gabusnya... botolnya ikut menggelinding! Butuh teman yang memegang botolnya.");
    if (done.dust && !done.planet) return flavour("Pebble menatap bola hijau di atas tiang. 'Tiangnya licin, aku tidak bisa memanjat. Siapa yang pandai melompat?'");
    return flavour("Pebble siap membantu! Dia bisa menarik, menggali, dan menangkap benda kecil.");
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (!done.find && near(POND.x, POND.z, 36)) return findBottle();
    if (done.ride && !done.warm && atTower()) return warm();
    if (done.unroll && !done.read && atTap()) return read();
    if (done.read && atTap()) return replay();
    if (!awake() && near(biscuit.x, biscuit.y, 36)) return flavour("Biscuit menutup matanya dengan kaki. Terlalu silau! Dia tidur lagi.");
    if (atBud()) return flavour(done.moths && !done.open ? "Kuncup ungu hangat dan berkilau... sepertinya dia menunggu sebuah lagu." : done.open ? "Bunga ungu besar berkilau indah." : "Ngengat bulan menggeliat dalam cahaya... tapi tetap tidur di atas kuncup.");
    if (near(P.MIRROR[0], P.MIRROR[1], 32)) {
      s.mirror = 1;
      tween(1.6, (k) => (s.mirror = 1 - k), ease.out);
      return flavour("Cermin bulan memantulkan cahaya Lumi... ke wajah Lumi sendiri! Hai, Lumi! Tapi tidak ada yang terbuka.");
    }
    if (near(P.FAKE[0], P.FAKE[1], 26)) return flavour("Batu bintang itu tetap abu-abu, walau disinari. Dia bukan bintang sungguhan.");
    if (near(P.CHEST[0], P.CHEST[1], 28)) return flavour("Peti perak berkilau kena cahaya. Cantik!");
    if (atTower() && !done.ride) return flavour("Cahaya Lumi naik ke puncak menara... ada sesuatu yang berkilau di dalam sangkar yang terkunci.");
    if (atTap()) return flavour(done.ribbon ? "Gulungan permadani berkilau... tapi gambarnya masih tergulung di dalam." : "Gulungan permadani terikat pita perak di atas pintu kastil.");
    if (near(P.MACHINE[0], P.MACHINE[1], 34)) return flavour(s.dust < 1 ? "Ada kilau kuningan di bawah gundukan debu." : "Mesin Bintang berkilau kuningan.");
    if (atMoon()) return flavour("Bulan sabit tersenyum dalam tidurnya. Zzz...");
    if (near(PLAZA.x, PLAZA.z, PLAZA.r)) return flavour(s.domeFill >= 3 ? "Bintang-bintang di plaza berkedip, menunggu disambungkan." : "Bintang-bintang di Plaza Rasi masih redup.");
  }

  function onSong() {
    if (done.stars && !done.moon && (near(PLAZA.x, PLAZA.z, 110) || atMoon())) return finale();
    if (atBud(40)) {
      if (!done.moths) return flavour("Ngengat bulan tidur makin nyenyak mendengar lagu Lumi. Mereka masih menutupi kuncup ungu.");
      if (!done.open) return lumi.glowing ? openBud() : flavour("Kuncup ungu bergoyang mengikuti lagu... tapi di sini gelap sekali. Dia takut membuka kelopaknya dalam gelap.");
    }
    if (near(P.MACHINE[0], P.MACHINE[1], 50)) {
      if (s.dust < 1) return flavour("Ada bunyi 'ting' samar dari bawah gundukan debu...");
      if (s.planetAt !== 2) {
        s.spin = 0.4;
        tween(1.4, (k) => (s.spin = 0.4 * (1 - k)), ease.out).then(() => !done.tune && (s.spin = 0));
        return flavour("Mesin Bintang berputar sebentar... lalu macet. Satu planetnya belum ada.");
      }
      if (!done.tune) return tune();
      return flavour("Mesin Bintang ikut bernyanyi. Ting-ting-ting!");
    }
    if (!awake() && near(biscuit.x, biscuit.y, 40)) {
      biscuit.act?.("purr");
      return flavour("Lagu Lumi seperti lagu nina bobo... Biscuit mendengkur makin nyenyak. Purrr...");
    }
    if (atMoon()) return flavour("Bulan sabit mendengkur pelan. Dia belum mau bangun... langitnya belum lengkap.");
    if (atTap() && done.read) return replay();
    if (near(biscuit.x, biscuit.y, 30)) {
      biscuit.act?.("purr");
      return flavour("Biscuit mendengkur mendengar lagu Lumi. Purrr...");
    }
    return flavour("Kelinci bulan melompat-lompat mengikuti lagu Lumi!");
  }

  function onGust() {
    if (done.bloom && !done.scent) {
      if ((near(P.FLOWER[0], P.FLOWER[1], 64) || near(biscuit.x, biscuit.y, 44)) && facing(biscuit.x, biscuit.y, 100)) return wakeCat();
      if (near(P.FLOWER[0], P.FLOWER[1], 64)) return flavour("Wuss! Wanginya terbang ke arah lain... Biscuit ada di ayunan, di sebelah sana.");
    }
    if (!awake() && near(biscuit.x, biscuit.y, 34)) return flavour("Bulu Biscuit berkibar... dia menggaruk telinga, lalu tidur lagi. Zzz.");
    if (done.find && !done.drift && facing(B.x, B.z, 70)) return driftBottle();
    if (!done.find && near(POND.x, POND.z, 40)) return flavour("Air kolam beriak... tapi kolamnya terlalu gelap untuk melihat apa-apa.");
    if (s.dust < 1 && facing(P.MACHINE[0], P.MACHINE[1], 70)) return clearDust();
    if (rockFloat && !done.push && near(RK.x, RK.z, 60)) {
      const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1, gx = P.STONE[0] - RK.x, gz = P.STONE[1] - RK.z, gl = Math.hypot(gx, gz) || 1;
      if ((f.x * gx + f.y * gz) / (fl * gl) > 0.3) return pushRock();
      return flavour("Gelembung batu bergoyang di tempat. Tiup ke arah celah, menuju Pulau Awan di kanan.");
    }
    if (!done.unroll && facing(P.TAPESTRY[0], P.TAPESTRY[1], 80) && near(P.TAPESTRY[0], P.TAPESTRY[1], 80)) return done.ribbon ? unroll() : flavour("Gulungan permadani bergoyang, tapi pita perak mengikatnya erat-erat.");
    if (!done.rock && near(RK.x, RK.z, 40)) return flavour("Batu bulan terlalu berat untuk ditiup. Dia tidak bergerak sama sekali.");
    if (atBud() && !done.moths) return flavour("Ngengat bulan berpegangan erat pada kuncup. Mereka tidak mau pergi!");
    if (near(P.TELESCOPE[0], P.TELESCOPE[1], 34)) return flavour("Teropong berputar sedikit... lalu menunjuk ke langit lagi.");
    if (near(P.CHEST[0], P.CHEST[1], 30)) return flavour("Wuss! Tutup peti bergetar, tapi tetap tertutup.");
    if (near(P.PILLAR[0], P.PILLAR[1], 40) && s.planetAt === 0) return flavour("Bola hijau di atas tiang bergoyang sedikit... tapi tidak jatuh. Dia terlalu berat.");
  }

  function onGrow() {
    if (!done.bloom && near(P.FLOWER[0], P.FLOWER[1], 38)) return bloomFlower();
    if (done.bloom && near(P.FLOWER[0], P.FLOWER[1], 38)) return flavour("Bunga Susu Bulan sudah mekar lebar. Harum sekali!");
    if (atBud() && !done.moths) return flavour("Kuncup ungu bertambah besar sedikit... tapi masih terkubur debu dan ngengat.");
    if (near(POND.x, POND.z, 34)) return flavour("Bunga teratai perak kecil muncul di tepi kolam. Cantik, tapi tidak terjadi apa-apa.");
    if (near(P.MACHINE[0], P.MACHINE[1], 34)) return flavour("Lumut perak tumbuh di mesin... itu tidak membantu.");
    if (atTap()) return flavour("Sulur perak merambat di dinding kastil. Cantik, tapi gulungannya tetap tertutup.");
    if (near(biscuit.x, biscuit.y, 30) && !awake()) return flavour("Rumput perak tumbuh di bawah ayunan. Biscuit tetap tidur.");
    flavour("Rumput perak bergoyang dan tumbuh sedikit... tapi tidak terjadi apa-apa.");
  }

  function onBubble() {
    if (done.cork && !done.lift && atBottle(30)) return lumi.small ? liftStar() : flavour("Gelembungnya terlalu besar untuk leher botol. Pop!");
    if (atBottle(30) && !done.cork) return flavour(shore ? "Gelembung menempel di gabus... botolnya masih tertutup rapat." : "Gelembung memantul di botol yang mengapung. Pop!");
    if (!done.rock && near(RK.x, RK.z, 36)) return floatRock();
    if (near(P.PILLAR[0], P.PILLAR[1], 36) && s.planetAt === 0) return flavour("Gelembung naik... tapi bola hijau di atas tiang sudah tinggi. Dia butuh turun, bukan naik!");
    if (near(biscuit.x, biscuit.y, 26)) return flavour(awake() ? "Biscuit menepuk gelembung dengan cakarnya. Pop! Hihi." : "Gelembung meletus di hidung Biscuit. Pop! Dia tetap tidur.");
    if (near(pebble.x, pebble.y, 24)) return flavour("Pebble melayang sebentar dalam gelembung, lalu pop! 'Hihi, geli!'");
    if (near(P.CHEST[0], P.CHEST[1], 30)) return flavour("Peti perak terlalu berat untuk melayang.");
    if (near(P.TELESCOPE[0], P.TELESCOPE[1], 30)) return flavour("Gelembung melayang lewat teropong... dan pop! di bintang yang jauh.");
  }

  function onShrink() {
    if (!lumi.small) return;
    if (atBottle(34) && done.cork && !done.tiny) return tinyDone();
    if (atBottle(34) && !done.cork) return flavour("Lumi jadi mungil! Tapi gabusnya masih menutup botol.");
    if (near(P.MACHINE[0], P.MACHINE[1], 34)) return flavour("Lumi jadi mungil! Roda gigi mesin kelihatan seperti bianglala raksasa.");
    flavour("Lumi jadi mungil! Bunga-bunga perak kelihatan seperti pohon besar.");
  }

  function onAction(tag) {
    if (acting) return;
    switch (tag) {
      case "glow": return onGlow();
      case "song": return onSong();
      case "gust": return onGust();
      case "bubble": return onBubble();
      case "grow": return onGrow();
      case "shrink": return onShrink();
      case "biscuit": return onCat();
      case "pebble": return onPebble();
      case "flower": return flavour(done.bloom ? "Bunga Susu Bulan harum sekali. Wanginya manis seperti susu hangat." : "Kuncup putih yang tertutup rapat. Dia ingin tumbuh...");
      case "pond": return flavour("Kolam perak gelap sekali. Ada riak kecil di tengahnya...");
      case "bottle":
        if (!shore) return flavour("Botolnya mengapung terlalu jauh di tengah kolam.");
        if (!done.cork) return awake() && !catBusy() ? uncork() : flavour("Gabusnya macet sekali. Pebble tidak bisa memegang botol sambil menarik.");
        if (!done.lift) return flavour("Bintang Biru tidur di dasar botol. Leher botolnya sempit sekali...");
        return flavour("Botol kaca kosong. Bintang Biru sudah pulang!");
      case "machine":
        if (s.dust < 1) return flavour("Gundukan debu bulan yang besar. Ada sesuatu dari kuningan di bawahnya...");
        if (s.planetAt !== 2) return flavour("Mesin Bintang punya tiga lengan, tapi planet ketiganya hilang.");
        if (!done.tune) return flavour("Mesin Bintang seperti kotak musik raksasa. Dia menunggu lagu.");
        return flavour("Planet-planet berputar riang mengelilingi matahari kecil.");
      case "pillar":
        if (s.planetAt === 0) return awake() && done.dust && !catBusy() ? fetchPlanet() : flavour("Ada bola hijau di atas tiang batu yang tinggi. Lumi tidak bisa mengangkatnya.");
        return flavour("Tiang batu bulan yang tinggi dan licin.");
      case "basket":
      case "plate":
        if (done.tune && !done.ride) return awake() && !catBusy() ? ride() : flavour(tag === "plate" ? "Lumi duduk di pelat bulan... tapi Lumi terlalu ringan!" : "Keranjang sudah di bawah. Tapi siapa yang membuatnya naik?");
        if (!done.tune) return flavour(tag === "plate" ? "Pelat bulan bundar. Kalau ada yang berat duduk di atasnya, sesuatu bergerak..." : "Keranjang tergantung tinggi di puncak menara.");
        if (done.ride && !done.warm) return flavour("Pebble di puncak menara, Biscuit di pelat bulan. Bintang Emas masih kedinginan.");
        return flavour("Keranjang menara bergoyang pelan.");
      case "rock":
        if (!done.rock) return flavour("Batu bulan bulat dan berat. Lumi tidak bisa mengangkatnya.");
        if (!done.push) return flavour("Batu bulan melayang dalam gelembung, menunggu dorongan.");
        if (!done.jump && awake() && !catBusy()) return jumpIslet();
        return flavour("Batu bulan melayang di tengah celah. Pijakan yang bagus!");
      case "bud":
        if (!done.jump) return flavour("Kuncup ungu besar terkubur debu di Pulau Awan, dan ngengat bulan tidur di atasnya.");
        if (!done.moths) return away === "C" ? shoo() : flavour("Kuncup ungu menunggu Biscuit dan Pebble.");
        if (!done.open) return flavour("Kuncup ungu berdiri tegak. Kelopaknya menunggu sesuatu...");
        return flavour("Bunga ungu besar mekar indah di Pulau Awan.");
      case "tapestry":
        if (!done.ribbon) return awake() && !catBusy() ? ribbon() : flavour("Gulungan permadani terikat pita perak, tinggi di atas pintu kastil.");
        if (!done.unroll) return flavour("Permadaninya kaku, masih tergulung.");
        if (!done.read) return flavour("Ada gambar di permadani, tapi terlalu gelap untuk dilihat.");
        return replay();
      case "chest":
        tween(0.6, (k) => (s.chest = k), ease.out).then(() => wait(2)).then(() => tween(0.6, (k) => (s.chest = 1 - k), ease.in));
        sfx.creak();
        return flavour("Peti perak! Isinya... kaus kaki bulan berbintik-bintik. Hihi! Tidak ada bintang di sini.");
      case "telescope":
        return flavour("Lumi mengintip lewat teropong... ada bulan kecil di kejauhan yang melambai! Tapi tidak ada bintang yang tersesat di sana.");
      case "fake":
        return flavour("Ini bukan bintang sungguhan, cuma batu yang dipahat berbentuk bintang. Tidak berbunyi, tidak bersinar.");
      case "mirror":
        return flavour("Lumi melihat dirinya di cermin bulan. Sayapnya berkilau!");
      case "moon":
        return flavour(done.stars ? "Bulan sabit menggeliat dalam tidurnya... mungkin sebuah lagu bisa membangunkannya." : "Bulan sabit tidur nyenyak. Dengkurnya pelan sekali... Zzz.");
      default:
        if (tag.startsWith("star")) return pressStar(Number(tag.slice(4)));
    }
  }

  function spot(target) {
    switch (target) {
      case "flower": return { x: P.FLOWER[0], y: P.FLOWER[1] + 10 };
      case "scent": {
        const dx = P.FLOWER[0] - biscuit.x, dz = P.FLOWER[1] - biscuit.y, d = Math.hypot(dx, dz) || 1;
        return { x: P.FLOWER[0] + dx / d * 14, y: P.FLOWER[1] + dz / d * 14 };
      }
      case "biscuit": return { x: biscuit.x, y: biscuit.y + 4 };
      case "pebble": return { x: pebble.x, y: pebble.y };
      case "pond": return { x: POND.x, y: POND.z };
      case "bottle": return { x: B.x, y: B.z + (shore ? 8 : 18) };
      case "machine": return { x: P.MACHINE[0], y: P.MACHINE[1] + 20 };
      case "tower": return TOWER_SPOT;
      case "rock": return { x: RK.x, y: RK.z + 8 };
      case "push": return { x: RK.x - 14, y: RK.z - 4 };
      case "bud": return { x: P.BUD[0], y: P.BUD[1] + 10 };
      case "tapestry": return { x: P.TAPESTRY[0], y: P.TAPESTRY[1] + 22 };
      case "plaza": return { x: PLAZA.x, y: PLAZA.z + 20 };
      case "stars": {
        const [x, z] = starAt(ORDER[Math.min(seq, 5)]);
        return { x, y: z + 3 };
      }
    }
    return null;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    const p = spot(target);
    if (!p) return null;
    let close = dist(p.x, p.y) < 24;
    if (target === "scent") close = dist(p.x, p.y) < 18;
    if (target === "bud" && skill === "song") {
      if (!close) return p;
      return ui.skillButton?.(lumi.glowing ? "song" : "glow") ?? p;
    }
    if (skill === "bubble" && target === "bottle" && !lumi.small && close) return ui.skillButton?.("shrink") ?? p;
    if (skill && close) return ui.skillButton?.(skill) ?? (skill === "glow" ? ui.glowButton : null) ?? p;
    return p;
  }

  function hint(step, tier) {
    if (step === "stars" && tier >= 2) {
      const left = ORDER.slice(seq).map((i) => STARS[i].name);
      return `Tekan Aksi di bintang: ${left.length > 1 ? left.slice(0, -1).join(", ") + ", lalu " + left[left.length - 1] : left[0]}.`;
    }
    if (step === "lift" && tier >= 2 && !lumi.small) return "Terbang ke botol di tepi kolam, pakai Mengecil, lalu pakai Gelembung saat Lumi masih mungil.";
    return null;
  }

  function update(dt) {
    clock += dt;
    biscuit.height = catLift;
    if (inBasket) {
      pebble.x = P.BASKET[0];
      pebble.y = P.BASKET[1];
      pebLift = s.basketY + 1;
    }
    pebble.lift = pebble.riding ? 0 : pebLift;
    if (carryPlanet) {
      const m = pebble.move;
      if (m) {
        const dx = m.to.x - m.from.x, dz = m.to.y - m.from.y, d = Math.hypot(dx, dz);
        if (d > 0.5) {
          pdx = dx / d;
          pdz = dz / d;
        }
      }
      s.planet.x = pebble.x + pdx * 4;
      s.planet.y = 2;
      s.planet.z = pebble.y + pdz * 4;
    }
    if (stone) RK.y = -0.6 + Math.sin(clock * 1.3) * 0.4;
    if (acting || api.step === "done") return;
    if (done.cork && !done.tiny && lumi.small && atBottle(30)) return tinyDone();
    if (!lumi.glowing) return;
    if (!done.find && near(POND.x, POND.z, 28)) findBottle();
    else if (done.ride && !done.warm && atTower(40)) warm();
    else if (done.unroll && !done.read && atTap(36)) read();
  }

  return { first: "bloom", steps: STEPS, vague: true, onAction, goalPoint, hint, update };
}
