import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import { clack, rumble, thunk, ding, creak, clunk, squeak, pop, blub, swish, sparkle, sprout, sneeze, mew, note, buzz, echo, hum } from "./sfx.js";
import { P, route, sample } from "./layout.js";
import { GEM_NAMES, MIX_NAMES, PATTERN } from "./palette.js";

const MIXHINT = PATTERN.map((m) => [1, 2, 4].filter((b) => m & b).map((b) => `kristal ${GEM_NAMES[[1, 2, 4].indexOf(b)]}`).join(" dan "));
const ORD = ["pertama", "kedua", "ketiga", "keempat"];

const mixStep = (i) => ({
  goal: "mix",
  hint: i === 0
    ? "Jendela pertama ingin warna yang tadi dinyanyikan pintu. Kristal-kristal di kait lentera bisa bercampur kalau bersinar bersama..."
    : `Satu jendela lagi menyala! Jendela ${ORD[i]} ingin warna berikutnya dari lagu pintu.`,
  hint2: `Jendela ${ORD[i]} ingin warna ${MIX_NAMES[PATTERN[i]]}. Kristal di kait lentera hanya mau bersinar kalau Lumi sendiri sedang terang...`,
  hint3: `Pakai Cahaya, lalu tekan Aksi di ${MIXHINT[i]}.`,
});

const STEPS = {
  wake: {
    goal: "grow:catnip",
    hint: "Prisma Agung padam, dan tiga kristal warnanya hilang. Biscuit tidur nyenyak di atas karung... di celah batu dekat hidungnya, ada sesuatu kecil yang juga sedang tidur.",
    hint2: "Ada biji kecil di celah batu dekat Biscuit. Kalau biji itu menjadi daun, baunya pasti membuat kucing terbangun...",
    hint3: "Terbang ke dekat Biscuit, lalu pakai Tumbuh.",
  },
  leverA: {
    goal: "leverA",
    hint: "Rel di depan depot bercabang. Gerobak selalu ikut ke mana panah kuning menunjuk...",
    hint2: "Tuas di dekat depot memindahkan rel. Gerobak harus belok ke utara, ke arah jembatan.",
    hint3: "Terbang ke tuas dekat depot, lalu tekan Aksi sampai panahnya menunjuk ke atas.",
  },
  leverB: {
    goal: "leverB",
    hint: "Ada tuas kedua dekat jembatan. Tuas itu tua dan berkarat... peri sekecil Lumi terlalu ringan untuk menariknya.",
    hint2: "Tuas berkarat dekat jembatan butuh teman yang berat untuk duduk di atasnya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit akan duduk di tuas berkarat.",
  },
  board: {
    goal: "board",
    hint: "Pulau Kristal ada di seberang jurang yang lebar. Kaki kecil dan kaki berbulu tidak bisa melompat sejauh itu...",
    hint2: "Gerobak tambang di depot bisa menyeberangi jurang. Ajak Biscuit dan Pebble naik.",
    hint3: "Terbang ke gerobak di depot, lalu tekan Aksi.",
  },
  push: {
    goal: "gust:cart",
    hint: "Semua sudah di gerobak, tapi rodanya diam saja. Gerobak ini butuh dorongan dari belakang...",
    hint2: "Gerobak tambang perlu didorong sesuatu yang berembus kuat, dari belakangnya...",
    hint3: "Terbang ke sebelah kiri gerobak, menghadap ke kanan, lalu pakai Tiup.",
  },
  ruby: {
    goal: "biscuit",
    hint: "Kristal merah berkilau di puncak tiang batu. Siapa yang pandai melompat? Siapa yang siap menangkap?",
    hint2: "Kristal merah menempel di puncak tiang di Pulau Kristal. Biscuit bisa melompat ke atas, Pebble menunggu di bawah.",
    hint3: "Terbang ke Biscuit di Pulau Kristal, lalu tekan Aksi.",
  },
  return: {
    goal: "gust:cart",
    hint: "Kristal merah sudah di gerobak. Sekarang waktunya pulang... rodanya menunggu dorongan lagi.",
    hint2: "Gerobak di Pulau Kristal harus kembali ke depot. Embusan dari sisi pulau akan mendorongnya...",
    hint3: "Terbang ke sebelah kiri gerobak di pulau, menghadap ke kanan, lalu pakai Tiup.",
  },
  bats: {
    goal: "song:bats",
    hint: "Bukit batu kecil punya lubang mungil. Tapi teman-teman bersayap tidur bergelantungan di depannya.",
    hint2: "Kelelawar menutupi lubang di bukit batu kecil. Mereka mudah terbuai oleh suara yang lembut...",
    hint3: "Terbang ke kelelawar di bukit batu kecil, lalu pakai Nyanyi.",
  },
  tiny: {
    goal: "shrink:tunnel",
    hint: "Lubangnya sudah kelihatan. Ukurannya seukuran kumbang... dan Lumi jauh lebih besar.",
    hint2: "Lubang di bukit batu kecil hanya muat untuk peri yang sangat, sangat kecil...",
    hint3: "Pakai Mengecil di depan lubang, lalu terbang masuk ke dalam bukit batu.",
  },
  minicart: {
    goal: "gust:minicart",
    hint: "Di dalam bukit ada rel mungil dan gerobak mungil berisi kristal kuning. Gerobak kecil juga suka didorong...",
    hint2: "Gerobak mungil bisa meluncur keluar lewat lubang kanan, kalau ada yang berembus dari belakangnya...",
    hint3: "Di dalam bukit batu, menghadap ke kanan ke arah gerobak mungil, lalu pakai Tiup.",
  },
  catch: {
    goal: "pebble",
    hint: "Gerobak mungil sudah keluar dari bukit. Kristal kuningnya terlalu berat untuk peri yang mungil...",
    hint2: "Kristal kuning menunggu di ujung rel mungil. Teman kecil yang kuat bisa membawanya.",
    hint3: "Terbang ke Pebble, lalu tekan Aksi.",
  },
  dark: {
    goal: "glow:shaft",
    hint: "Lubang tambang di kanan dalam sekali dan gelap gulita. Ada yang berkilau biru jauh di bawah sana?",
    hint2: "Lubang tambang terlalu gelap untuk dilihat. Lumi bisa menjadi lampu kecil...",
    hint3: "Terbang ke dekat lubang tambang, lalu pakai Cahaya.",
  },
  float: {
    goal: "bubble:shaft",
    hint: "Ember di dasar lubang membawa kristal biru, tapi talinya putus. Andai ember itu bisa melayang naik...",
    hint2: "Ember di dasar lubang tambang butuh sesuatu yang bulat dan penuh udara untuk naik.",
    hint3: "Terbang ke lubang tambang, lalu pakai Gelembung.",
  },
  blow: {
    goal: "gust:bucket",
    hint: "Ember melayang di tengah lubang, terlalu jauh dari pinggir. Ke mana dorongan pergi, ke sana dia ikut...",
    hint2: "Gelembung ember harus sampai ke papan kayu di depan lubang. Dorong dari belakangnya...",
    hint3: "Terbang ke belakang lubang tambang, menghadap ke bawah ke arah papan kayu, lalu pakai Tiup.",
  },
  swat: {
    goal: "biscuit",
    hint: "Gelembung ember menunggu di pinggir lubang. Ada teman yang suka sekali memukul gelembung... dan teman yang suka membawa barang.",
    hint2: "Biscuit bisa memecahkan gelembung ember di papan kayu, lalu Pebble mengambil kristal birunya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Jangan terlalu lama, nanti gelembungnya melayang ke tengah lagi!",
  },
  hear: {
    goal: "song:door",
    hint: "Tiga kristal sudah di kait lentera! Pintu Pelangi punya empat jendela bundar yang diam... pintu itu suka lagu.",
    hint2: "Pintu Pelangi menyimpan urutan warna rahasia. Ia menunggu suara Lumi...",
    hint3: "Terbang ke depan Pintu Pelangi, lalu pakai Nyanyi. Perhatikan warna jendelanya.",
  },
  mix0: mixStep(0), mix1: mixStep(1), mix2: mixStep(2), mix3: mixStep(3),
  prism: {
    goal: "glow:prism",
    hint: "Pintu Pelangi terbuka! Prisma Agung di dalamnya tertidur... dia rindu cahaya peri.",
    hint2: "Prisma Agung di balik Pintu Pelangi ingin sesuatu yang terang...",
    hint3: "Terbang ke Prisma Agung di balik pintu, lalu pakai Cahaya.",
  },
};

const BR = { A: ["leverA", "leverB", "board", "push", "ruby", "return"], B: ["bats", "tiny", "minicart", "catch"], C: ["dark", "float", "blow", "swat"] };
const NEEDS_CAT = ["leverB", "board", "ruby", "swat"];
const HOME_Y = 180, HOME_STOPS = [140, 176, 150, 168], CAR = 3.6, RIM_TIME = 30;
const BIT = [1, 2, 4];

export default function tambangPermata({ world, lumi, pebble, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx, CT = s.cart, G = s.gems, BK = s.bucket, BB = s.bub;
  const [sx, sz] = P.SHAFT;
  const done = {};
  let focus = "A", acting = false, clock = 0, lastFlavour = -9;
  let catLift = 4, catAt = "bed", inCart = false, away = false, cartAt = "depot", rt = null;
  let pebbleHas = -1, heard = false, singing = false, bucketAt = "bottom", rimT = RIM_TIME;
  let litMask = 0, winIdx = 0, follow = false, followN = 0, pdx = 0, pdz = -1;
  const smp = { x: 0, z: 0, yaw: 0, dx: 1, dz: 0 };

  Object.assign(biscuit, { x: P.BED[0], y: P.BED[1], scripted: true, sitting: false, height: 4, face: -1 });
  biscuit.mode = "sleep";
  biscuit.sleep?.();

  const lerp = (a, b, k) => a + (b - a) * k;
  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const near = (x, z, rr) => dist(x, z) < rr;
  const awake = () => !!done.wake;
  const placed = () => s.placed[0] + s.placed[1] + s.placed[2];
  const home = () => !away && (catAt === "rest" || (catAt === "cart" && cartAt === "depot"));
  const faceV = () => lumi.face ?? { x: 1, y: 0 };

  const facing = (x, z, range = 70) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 14) return true;
    const f = faceV(), fl = Math.hypot(f.x, f.y) || 1;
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

  const isDone = (k) => (k === "leverA" ? s.lever[0] === 1 || !!done.push : k === "leverB" ? s.lever[1] === 1 || !!done.push : !!done[k]);

  function next() {
    if (!done.wake && !done.anyBranch) return "wake";
    const order = away ? ["A", "B", "C"] : [focus, ...["A", "B", "C"].filter((b) => b !== focus)];
    for (const b of order) for (const k of BR[b]) if (!isDone(k)) return NEEDS_CAT.includes(k) && !awake() ? "wake" : k;
    if (!awake()) return "wake";
    if (!done.hear) return "hear";
    if (s.door < 1) return `mix${winIdx}`;
    return "prism";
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

  function refresh() {
    const n = next();
    if (n !== api.step && api.step !== "done") goTo(n);
  }

  function sparkleAt(x, y, z, n = 14, colors = [0xfff2a0, 0xffd0ec, 0xc8f8ff]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 18, 6 + Math.random() * 12, (Math.random() - 0.5) * 18, 0.6 + Math.random() * 0.5, 1 + Math.random() * 0.5, colors[i % colors.length]);
  }

  function puffs(x, z, n = 14, spread = 12, y = 1) {
    for (let i = 0; i < n; i++) fx.puff.emit(x + (Math.random() - 0.5) * spread, y + Math.random() * 4, z + (Math.random() - 0.5) * spread * 0.7, (Math.random() - 0.5) * 20, 5 + Math.random() * 8, (Math.random() - 0.5) * 14, 1.2 + Math.random() * 1.2, 1.1 + Math.random() * 0.6, [0xd8b88a, 0xc8a478, 0xe6caa0][i % 3]);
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
    pebble.lift = 0;
    await pebble.go({ x: Math.min(176, Math.max(140, pebble.x)), y: HOME_Y }, { speed: 55 });
    wander();
  }

  async function catTo(x, y, o = {}) {
    await biscuit.go({ x, y }, { speed: 48, ...o });
  }

  async function catHop(x, y, h, lift0, lift1) {
    const x0 = biscuit.x, y0 = biscuit.y, dd = Math.hypot(x - x0, y - y0) || 1;
    await biscuit.go({ x, y }, {
      hop: h, speed: 60,
      carry: (bx, by) => {
        catLift = lerp(lift0, lift1, Math.min(1, Math.hypot(bx - x0, by - y0) / dd));
      },
    });
    catLift = lift1;
  }

  async function catRest() {
    catAt = "moving";
    biscuit.sitting = false;
    await catTo(P.CAT_REST[0], P.CAT_REST[1]);
    biscuit.face = 1;
    catAt = "rest";
  }

  async function mount() {
    pebble.scripted = true;
    pebble.lift = 0;
    await pebble.go({ x: biscuit.x + 6, y: biscuit.y + 2 }, { speed: 60 });
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 2 });
    pebble.riding = biscuit;
    chirp();
  }

  function dismount(dx = 6, dz = 3) {
    pebble.riding = null;
    pebble.x = biscuit.x + dx;
    pebble.y = biscuit.y + dz;
  }

  async function intoCart() {
    catAt = "moving";
    await catHop(CT.x, CT.z, 5, catLift, CAR);
    inCart = true;
    catAt = "cart";
    biscuit.sitting = true;
    biscuit.face = 1;
  }

  async function outOfCart(x, z) {
    inCart = false;
    biscuit.sitting = false;
    catAt = "moving";
    await catHop(x, z, 5, CAR, 0);
  }

  async function getOut() {
    if (!inCart || cartAt !== "depot") return;
    await outOfCart(CT.x + 4, CT.z + 12);
    dismount();
    if (!done.push) done.board = false;
    catAt = "rest";
  }

  async function deliver(i) {
    const g = G[i], at = world.gemAt[i], [stx, stz] = P.STANDS[i];
    pebble.scripted = true;
    pebbleHas = i;
    await pebble.go({ x: stx + 2, y: stz + 10 }, { speed: 50 });
    pebbleHas = -1;
    const x0 = g.x, y0 = g.y, z0 = g.z;
    bloop();
    await tween(1, (k) => {
      g.x = lerp(x0, at.x, k);
      g.z = lerp(z0, at.z, k);
      g.y = lerp(y0, at.y, k) + Math.sin(k * Math.PI) * 8;
    }, ease.inOut);
    g.x = at.x;
    g.y = at.y;
    g.z = at.z;
    s.placed[i] = 1;
    g.glow = 0.7;
    thunk();
    chime();
    sparkleAt(at.x, at.y, at.z, 16);
    const n = placed();
    say(n === 1 ? `Kristal ${GEM_NAMES[i]} tergantung di kait lentera! Masih dua lagi.` : n === 2 ? `Kristal ${GEM_NAMES[i]} sudah di tempatnya! Tinggal satu lagi.` : `Kristal ${GEM_NAMES[i]}! Tiga kait lentera sudah penuh. Pintu Pelangi sepertinya menunggu sesuatu...`, 5);
    await pebbleHome();
  }

  const growCatnip = () => act(async () => {
    sprout();
    lumi.flyTo({ x: P.CATNIP[0] + 16, y: P.CATNIP[1] + 16 });
    await tween(2, (k) => (s.catnip = k), ease.out);
    s.catnip = 1;
    sparkleAt(P.CATNIP[0], 4, P.CATNIP[1], 14, [0xb8ff8a, 0xc8a0ff, 0xffffff]);
    say("Daun kucing tumbuh dari celah batu! Baunya harum sekali...", 4);
    await biscuit.act?.("look", 1.2);
    sneeze();
    await wait(0.8);
    mew();
    await biscuit.wake?.();
    biscuit.mode = "awake";
    catAt = "moving";
    await catHop(P.CATNIP[0] + 8, P.CATNIP[1] + 6, 4, 4, 0);
    biscuit.face = -1;
    await biscuit.act?.("purr", 1.6);
    say("Biscuit bangun, mengendus daun kucing, lalu berguling senang. 'Meong! Aku siap membantu!'", 5);
    await catRest();
    complete("wake", null, 1);
  });

  function toggleA() {
    s.lever[0] = s.lever[0] ? 0 : 1;
    const v = s.lever[0];
    clunk();
    tween(0.4, (k) => (s.leverK[0] = v ? k : 1 - k), ease.out);
    say(v ? "Klik! Panah kuning menunjuk ke utara, ke arah jembatan." : "Klik! Panah kuning menunjuk lurus ke kanan.", 4);
    if (!done.push) {
      if (v && api.step === "leverA") complete("leverA", "A", 0.6);
      else refresh();
    }
  }

  const catLever = () => act(async () => {
    const wasCart = inCart;
    pebble.scripted = true;
    lumi.flyTo({ x: P.LEVER_B[0] + 22, y: P.LEVER_B[1] + 22 });
    if (wasCart) {
      if (!pebble.riding) await mount();
      await outOfCart(CT.x + 6, CT.z - 10);
    } else catAt = "moving";
    say("Ayo, Biscuit! Duduk di tuas berkarat!", 3);
    await catTo(P.SWB[0] + 12, 150);
    await catTo(P.PEDAL_B[0] + 8, P.PEDAL_B[1] + 10);
    await catHop(P.PEDAL_B[0], P.PEDAL_B[1], 4, 0, 3.2);
    biscuit.face = -1;
    biscuit.sitting = true;
    await biscuit.act?.("sit", 0.8);
    creak();
    s.shakeB = 1;
    await wait(0.9);
    creak();
    await tween(0.7, (k) => {
      s.leverK[1] = k;
      catLift = lerp(3.2, 2.2, k);
    }, ease.in);
    clunk();
    thunk();
    s.lever[1] = 1;
    s.rust = 0;
    sparkleAt(P.LEVER_B[0], 6, P.LEVER_B[1], 12, [0xffd24a, 0xffffff]);
    say("Kreeek... KLAK! Biscuit yang berat membuat tuasnya bergerak. Panahnya menunjuk ke kiri, ke jembatan!", 5);
    biscuit.sitting = false;
    await catHop(P.PEDAL_B[0] + 8, P.PEDAL_B[1] + 10, 4, 2.2, 0);
    if (wasCart) {
      await catTo(CT.x + 6, CT.z - 10);
      await intoCart();
    } else {
      if (pebble.riding) dismount();
      await catRest();
      if (!pebble.riding) pebbleHome();
    }
    if (api.step === "leverB") complete("leverB", "A", 0.5);
    else refresh();
  });

  const boardCart = () => act(async () => {
    pebble.scripted = true;
    lumi.flyTo({ x: CT.x + 16, y: CT.z + 20 });
    say("Ayo naik, Biscuit dan Pebble!", 3);
    catAt = "moving";
    await catTo(CT.x + 4, CT.z + 12);
    await mount();
    await intoCart();
    mew();
    say("Hop! Biscuit melompat ke gerobak, dan Pebble duduk di punggungnya. Siap berangkat!", 5);
    complete("board", "A", 0.8);
  });

  async function travel(from, to, speed) {
    const L = Math.abs(to - from);
    let last = from;
    follow = true;
    CT.rock = 1;
    await tween(Math.max(0.8, L / speed), (k) => {
      const d = lerp(from, to, k);
      sample(rt, d, smp);
      CT.x = smp.x;
      CT.z = smp.z;
      CT.yaw = smp.yaw;
      CT.roll += (d - last) / 2.2;
      if (Math.abs(d - last) > 0 && Math.floor(d / 6) !== Math.floor(last / 6)) clack(0.05);
      last = d;
    }, ease.inOut);
    follow = false;
    CT.rock = 0;
  }

  const pushCart = () => act(async () => {
    rt = route(s.lever[0], s.lever[1]);
    swish();
    rumble(1.2);
    cartAt = "moving";
    away = true;
    await travel(0, rt.total, 52);
    if (rt.end === "island") {
      thunk();
      cartAt = "island";
      lumi.flyTo({ x: CT.x + 22, y: CT.z + 18 });
      say("Gerobak meluncur di atas jembatan, melewati jurang yang dalam... dan sampai di Pulau Kristal! Wah, kristalnya berkilauan.", 5);
      await outOfCart(P.ISLE_CAT[0], P.ISLE_CAT[1]);
      dismount(4, 4);
      catAt = "island";
      await pebble.go({ x: P.ISLE_CAT[0] + 6, y: P.ISLE_CAT[1] + 6 }, { speed: 40 });
      complete("push", "A", 0.6);
      return;
    }
    thunk();
    puffs(CT.x, CT.z, 16, 14);
    say(rt.end === "bumpA" ? "Wheee! Gerobak meluncur lurus ke kanan... Duk! Menabrak gundukan pasir. Jalannya salah, gerobak kembali ke depot." : "Wheee! Gerobak meluncur ke utara... Duk! Rel buntu! Tuas kedua belum menunjuk ke jembatan. Gerobak kembali ke depot.", 6);
    await wait(0.6);
    await travel(rt.total, 0, 40);
    cartAt = "depot";
    away = false;
    clack();
    refresh();
  });

  const shortRoll = () => act(async () => {
    rt = route(s.lever[0], s.lever[1]);
    swish();
    await travel(0, 8, 14);
    await travel(8, 0, 10);
    say("Gerobak kosong meluncur sedikit, lalu berhenti. Belum ada penumpangnya!", 4);
  });

  const grabRuby = () => act(async () => {
    const R = G[0], [px, pz] = P.PILLAR;
    pebble.scripted = true;
    lumi.flyTo({ x: px + 24, y: pz + 30 });
    say("Biscuit, lompat! Pebble, siap menangkap!", 3);
    pebble.go({ x: P.CATCH[0], y: P.CATCH[1] }, { speed: 45 });
    catAt = "moving";
    await catTo(px + 10, pz + 12);
    await catHop(P.LEDGE[0], P.LEDGE[1], 10, 0, 15);
    biscuit.face = -1;
    await biscuit.act?.("stretch", 1);
    await biscuit.act?.("swat", 0.8);
    clunk();
    R.glow = 1;
    const x0 = R.x, y0 = R.y, z0 = R.z, tx = P.CATCH[0] - 4, tz = P.CATCH[1] + 1;
    await tween(1, (k) => {
      R.x = lerp(x0, tx, k);
      R.z = lerp(z0, tz, k);
      R.y = lerp(y0, 2.4, k * k) + Math.sin(k * Math.PI) * 5;
    }, ease.linear);
    bloop();
    pebbleHas = 0;
    sparkleAt(tx, 3, tz, 14, [0xff6a7a, 0xffffff]);
    chirp();
    say("Tap! Biscuit menepuk kristal merah dari puncak tiang... dan Hap! Pebble menangkapnya!", 5);
    await catHop(px + 12, pz + 14, 8, 15, 0);
    await catTo(CT.x + 4, CT.z - 10);
    await mount();
    await intoCart();
    say("Semua kembali ke gerobak dengan kristal merah. Sekarang, pulang!", 4);
    complete("ruby", "A", 0.8);
  });

  const returnCart = () => act(async () => {
    swish();
    rumble(1.2);
    cartAt = "moving";
    await travel(rt.total, 0, 52);
    cartAt = "depot";
    away = false;
    thunk();
    say("Gerobak kembali ke depot dengan selamat. Terima kasih, Biscuit dan Pebble!", 4);
    await outOfCart(CT.x + 4, CT.z + 12);
    dismount();
    G[0].show = 1;
    catRest();
    await deliver(0);
    complete("return", "A", 0.5);
  });

  const batsAway = () => act(async () => {
    hum();
    s.batStir = 1;
    await wait(0.6);
    squeak(5);
    s.batFly = 0;
    say("Kelelawar terbangun dan menari mengikuti lagu Lumi...", 4);
    await tween(4.5, (k) => (s.batFly = k), ease.linear);
    s.bats = 1;
    s.batFly = -1;
    squeak(2);
    say("...lalu mereka terbang ke tebing belakang dan tidur lagi. Sekarang lubang mungil di bukit batu kelihatan!", 5);
    complete("bats", "B", 0.6);
  });

  function enterChamber() {
    if (done.tiny) return;
    sparkle();
    say("Lumi yang mungil masuk ke dalam bukit batu! Ada rel mungil, dan gerobak mungil berisi kristal kuning.", 5);
    complete("tiny", "B");
  }

  const rollMini = () => act(async () => {
    swish();
    await tween(1.8, (k) => {
      s.mini = k;
      if (Math.floor(k * 10) !== Math.floor((k - 0.02) * 10)) clack(0.03);
    }, ease.inOut);
    s.mini = 1;
    ding(0.12);
    sparkleAt(P.MINI1[0], 4, P.MINI1[1], 10, [0xffd23a, 0xffffff]);
    say("Wuss! Gerobak mungil meluncur keluar lewat lubang kanan... Ting! Berhenti di ujung rel.", 5);
    complete("minicart", "B", 0.6);
  });

  const catchTopaz = () => act(async () => {
    if (inCart) await getOut();
    if (pebble.riding) dismount();
    pebble.scripted = true;
    lumi.flyTo({ x: P.MINI_CATCH[0] + 6, y: P.MINI_CATCH[1] + 22 });
    say("Pebble, ambil kristal kuningnya!", 3);
    await pebble.go({ x: P.MINI_CATCH[0], y: P.MINI_CATCH[1] }, { speed: 60 });
    await pebble.go({ x: P.MINI_CATCH[0] - 1, y: P.MINI_CATCH[1] - 2 }, { speed: 10, anim: "push" });
    pebbleHas = 1;
    chirp();
    say("Pebble mengangkat kristal kuning. 'Berat, tapi aku kuat!'", 4);
    await deliver(1);
    complete("catch", "B", 0.5);
  });

  const revealShaft = () => act(async () => {
    sparkle();
    await tween(1.8, (k) => {
      s.veil = 1 - k * 0.78;
      s.shaftLit = k;
      G[2].glow = lerp(0.05, 0.9, k);
    }, ease.inOut);
    chime();
    say("Cahaya Lumi menerangi lubang tambang... Jauh di bawah ada ember berisi kristal biru! Tapi talinya putus.", 5);
    complete("dark", "C", 0.6);
  });

  const floatBucket = () => act(async () => {
    blub(4);
    BB.x = sx;
    BB.z = sz;
    BB.y = BK.y + 3;
    BB.r = 7;
    await tween(0.7, (k) => (BB.on = k), ease.out);
    BB.on = 1;
    const y0 = BK.y, t0 = BK.tilt;
    await tween(2.4, (k) => {
      BK.y = lerp(y0, 13, k);
      BK.tilt = lerp(t0, 0, k);
      BB.y = BK.y + 3;
    }, ease.inOut);
    bucketAt = "float";
    pop();
    say("Gelembung besar membungkus ember dan... melayang naik! Ember berhenti di tengah lubang, terlalu jauh dari pinggir.", 5);
    complete("float", "C", 0.6);
  });

  async function drift(tx, tz, dur) {
    const x0 = BK.x, z0 = BK.z;
    await tween(dur, (k) => {
      BK.x = lerp(x0, tx, k);
      BK.z = lerp(z0, tz, k);
      BK.y = 13 + Math.sin(k * Math.PI) * 2;
      BB.x = BK.x;
      BB.z = BK.z;
      BB.y = BK.y + 3;
    }, ease.inOut);
  }

  const blowBucket = () => act(async () => {
    swish();
    const f = faceV(), fl = Math.hypot(f.x, f.y) || 1;
    if (f.y / fl > 0.45) {
      await drift(sx, sz + 13, 1.6);
      bucketAt = "rim";
      rimT = RIM_TIME;
      blub(2);
      say("Wuss! Gelembung ember melayang ke papan kayu di depan lubang. Siapa yang bisa memecahkannya?", 5);
      complete("blow", "C", 0.6);
      return;
    }
    await drift(sx + (f.x / fl) * 9, sz + (f.y / fl) * 7, 0.8);
    thunk();
    await drift(sx, sz, 1.2);
    say("Duk! Gelembungnya memantul di tiang menara, lalu melayang ke tengah lagi. Dorong ke arah papan kayu di depan lubang!", 5);
  });

  const sinkBack = () => act(async () => {
    say("Pelan-pelan, gelembung ember melayang ke tengah lubang lagi. Tidak apa-apa, tiup sekali lagi!", 5);
    await drift(sx, sz, 2.4);
    bucketAt = "float";
    done.blow = false;
    if (api.step === "swat") goTo(next());
  });

  const swatBubble = () => act(async () => {
    if (inCart) await getOut();
    if (pebble.riding) dismount();
    pebble.scripted = true;
    lumi.flyTo({ x: sx - 22, y: sz + 34 });
    say("Biscuit, pecahkan gelembungnya! Pebble, siap-siap!", 3);
    catAt = "moving";
    pebble.go({ x: sx + 8, y: sz + 24 }, { speed: 55 });
    await catTo(P.CAT_SHAFT[0], P.CAT_SHAFT[1]);
    await catTo(sx - 5, sz + 21);
    biscuit.face = 1;
    await biscuit.act?.("stretch", 1);
    await biscuit.act?.("swat", 0.7);
    pop();
    BB.on = 0;
    puffs(BK.x, BK.z, 8, 8, 12);
    const y0 = BK.y, z0 = BK.z;
    await tween(0.6, (k) => {
      BK.y = lerp(y0, 0.4, k * k);
      BK.z = lerp(z0, sz + 17, k);
    }, ease.linear);
    thunk();
    BK.tilt = 0.15;
    G[2].glow = 1;
    sparkleAt(BK.x, 4, BK.z, 14, [0x6ab8ff, 0xffffff]);
    bucketAt = "done";
    await pebble.go({ x: BK.x + 4, y: BK.z + 5 }, { speed: 40 });
    pebbleHas = 2;
    chirp();
    say("Pop! Biscuit menepuk gelembung, ember jatuh di papan kayu, dan Pebble mengambil kristal biru!", 5);
    catRest();
    await deliver(2);
    complete("swat", "C", 0.5);
  });

  async function playPattern() {
    singing = true;
    await wait(0.4);
    for (let k = 0; k < 4; k++) {
      const m = PATTERN[k];
      s.winShow[k] = m;
      note(m);
      await tween(0.85, (q) => (s.winK[k] = Math.sin(q * Math.PI)), ease.linear);
      s.winK[k] = 0;
      await wait(0.15);
    }
    singing = false;
  }

  const singDoor = () => act(async () => {
    lumi.flyTo({ x: P.DOOR[0], y: 52 });
    say("Pintu Pelangi ikut bernyanyi! Lihat warna jendelanya satu per satu...", 4);
    await playPattern();
    heard = true;
    if (!done.hear) complete("hear", null, 0.2);
    else say(`Jendela ${ORD[winIdx]} ingin warna ${MIX_NAMES[PATTERN[winIdx]]}.`, 4);
  });

  function resetLights(delay) {
    const from = s.lit.slice();
    tween(delay, (k) => {
      for (let i = 0; i < 3; i++) s.lit[i] = from[i] * (1 - k);
      s.lensK = 1 - k;
    }, ease.in).then(() => {
      s.lens = 0;
      s.lensK = 0;
    });
    litMask = 0;
  }

  const windowDone = () => act(async () => {
    const k = winIdx, m = PATTERN[k];
    await wait(0.5);
    chime();
    s.winShow[k] = m;
    s.win[k] = 1;
    const wx = [113.5, 119.5, 136.5, 142.5][k] + P.DOOR[0] - 128;
    sparkleAt(wx, 32, 16, 14);
    resetLights(1);
    winIdx++;
    if (winIdx < 4) {
      say(`Jendela ${ORD[k]} menyala ${MIX_NAMES[m]}!`, 4);
      complete(`mix${k}`, null, 1);
      return;
    }
    say("Keempat jendela menyala! Pintu Pelangi bergemuruh pelan...", 4);
    await wait(1);
    rumble(2.4);
    await tween(2.6, (q) => {
      s.door = q;
      s.prism = q * 0.35;
    }, ease.inOut);
    s.door = 1;
    sparkle();
    say("Pintu Pelangi terbuka! Di dalamnya, Prisma Agung tertidur dengan cahaya redup.", 5);
    complete(`mix${k}`, null, 1);
  });

  const wrongMix = () => act(async () => {
    buzz();
    const m = litMask;
    say(m === 7 ? "Warnanya jadi keruh seperti lumpur. Hihi! Jendela itu ingin warna lain. Coba lagi!" : `Lensa jadi ${MIX_NAMES[m]}... tapi jendela ${ORD[winIdx]} ingin warna lain. Kristalnya padam, coba lagi!`, 5);
    await wait(1.2);
    resetLights(0.8);
    await wait(0.8);
  });

  function pressGem(i) {
    const nm = GEM_NAMES[i];
    if (!s.placed[i]) return flavour(`Kait lentera ini masih kosong. Kristal ${nm} belum ditemukan.`);
    if (s.door >= 1) return flavour(`Kristal ${nm} berkilau bangga di kait lentera.`);
    if (!heard || placed() < 3) {
      note(BIT[i]);
      tween(0.8, (k) => (s.lit[i] = Math.sin(k * Math.PI) * 0.6), ease.linear);
      return flavour(placed() < 3 ? `Kristal ${nm} berkilau sebentar. Kait lentera lainnya masih menunggu.` : `Kristal ${nm} berkilau sebentar... Pintu Pelangi belum memberi tahu warna yang dia mau.`);
    }
    if (!lumi.glowing) return flavour(`Kristal ${nm} gelap. Kristal hanya mau bersinar kalau Lumi juga bersinar...`);
    if (litMask & BIT[i]) return flavour(`Kristal ${nm} sudah bersinar.`);
    litMask |= BIT[i];
    note(BIT[i]);
    tween(0.5, (k) => (s.lit[i] = Math.max(s.lit[i], k)), ease.out);
    s.lens = litMask;
    tween(0.5, (k) => (s.lensK = k), ease.out);
    const T = PATTERN[winIdx];
    if (litMask === T) return windowDone();
    if (litMask & ~T) return wrongMix();
    flavour(`Kristal ${nm} bersinar! Lensa pintu jadi ${MIX_NAMES[litMask]}...`);
  }

  const finale = () => act(async () => {
    done.prism = true;
    pebble.scripted = true;
    if (pebble.riding) dismount();
    await lumi.flyTo({ x: P.PRISM_IN[0], y: P.PRISM_IN[1] });
    sparkle();
    await tween(1.6, (k) => (s.prism = lerp(0.35, 1, k)), ease.inOut);
    chime();
    tween(3, (k) => (s.finale = k), ease.inOut);
    s.party = 1;
    s.bell = 1;
    s.mole = 1;
    ding();
    for (let q = 0; q < 6; q++) note([1, 3, 2, 6, 4, 5][q], q * 0.16, 0.28);
    sparkleAt(P.PRISM[0], 16, P.PRISM[1] + 10, 24, [0xff6a7a, 0xffd24a, 0x6aff8a, 0x6ab8ff, 0xc06aff]);
    pebble.go({ x: P.DOOR[0] - 14, y: 58 }, { speed: 50 });
    if (inCart && cartAt === "depot") {
      inCart = false;
      catLift = 0;
    }
    biscuit.sitting = false;
    catLift = 0;
    biscuit.go({ x: P.DOOR[0] + 14, y: 58 }, { speed: 55 }).then(() => biscuit.act?.("purr", 3));
    await wait(2.6);
    lumi.glowing = false;
    ui.setGlow?.(false);
    ui.setSkill?.("glow", false);
    await lumi.flyTo({ x: P.DOOR[0], y: 64 });
    await celebrate("Hore! Prisma Agung menyala, dan pelangi menari di seluruh Tambang Permata!");
  });

  const atShaft = (rr = 40) => near(sx, sz + 6, rr);
  const nearDoor = (rr = 48) => near(P.DOOR[0], 40, rr);
  const nearCart = (rr = 50) => near(CT.x, CT.z, rr);

  function onGlow() {
    if (!lumi.glowing) return;
    if (s.door >= 1 && !done.prism && near(P.PRISM_IN[0], P.PRISM_IN[1], 34)) return finale();
    if (!done.dark && atShaft(40)) return revealShaft();
    if (!awake() && near(biscuit.x, biscuit.y, 36)) return flavour("Biscuit menggeliat di cahaya hangat Lumi... lalu tidur makin pulas. Zzz.");
    if (near(P.BATS[0], P.BATS[1], 40) && s.bats < 1) {
      s.batStir = 1;
      squeak(2);
      return flavour("Kelelawar menutup mata dengan sayapnya. Terlalu silau! Mereka makin rapat menutupi lubang.");
    }
    if (heard && s.door < 1 && nearDoor(52)) return flavour("Kristal-kristal di kait lentera berkilau menunggu disentuh. Tekan Aksi di kristal yang ingin dinyalakan.");
    if (near(P.PYRITE[0], P.PYRITE[1], 36)) return flavour("Batu kilau memantulkan cahaya Lumi. Cantik... tapi bukan kristal ajaib.");
    if (s.door < 1 && nearDoor(40)) return flavour("Pintu Pelangi berkilau sebentar. Jendela bundarnya masih gelap.");
    if (near(P.PILLAR[0], P.PILLAR[1], 44)) return flavour("Kristal-kristal di Pulau Kristal ikut berkelip menyapa Lumi!");
  }

  function onSong() {
    if (singing) return;
    if (s.bats < 1 && near(P.BATS[0], P.BATS[1], 50)) return batsAway();
    if (placed() === 3 && s.door < 1 && nearDoor()) return singDoor();
    if (nearDoor(40) && s.door < 1) {
      hum();
      return flavour("Pintu Pelangi bersenandung pelan... tapi kait lenteranya belum lengkap.");
    }
    if (atShaft(40)) {
      echo();
      return flavour("Lalala... la... la... Lagu Lumi bergema jauh ke dalam lubang tambang. Dalam sekali!");
    }
    if (near(biscuit.x, biscuit.y, 30)) {
      biscuit.act?.("purr");
      return flavour(awake() ? "Biscuit mendengkur mendengar lagu Lumi. Purrr..." : "Biscuit mendengkur makin nyenyak. Lagu Lumi seperti lagu tidur!");
    }
    if (near(P.MOLE[0], P.MOLE[1], 34)) {
      tween(2.4, (k) => (s.mole = Math.sin(k * Math.PI)), ease.linear);
      return flavour("Tikus tanah muncul dan menggoyangkan hidungnya mengikuti lagu. Lucu sekali!");
    }
    if (near(P.BELL[0], P.BELL[1], 34)) {
      s.bell = 0.4;
      return flavour("Lonceng tambang ikut berdengung pelan. Hmmm...");
    }
  }

  function onGust() {
    if (lumi.small && world.inChamber(lumi.x, lumi.y)) {
      if (s.mini > 0) return flavour("Wuss! Debu mungil beterbangan di dalam bukit.");
      const f = faceV();
      if (f.x / (Math.hypot(f.x, f.y) || 1) > 0.2) return rollMini();
      return flavour("Gerobak mungil bergoyang sedikit. Tiup ke arah lubang kanan!");
    }
    if (bucketAt === "float" && facing(sx, sz, 64)) return blowBucket();
    if ((cartAt === "depot" || cartAt === "island") && nearCart(52)) {
      const f = faceV(), fl = Math.hypot(f.x, f.y) || 1, ok = f.x / fl > 0.2 && lumi.x < CT.x + 8;
      if (!ok) return flavour(cartAt === "island" ? "Gerobaknya bergoyang. Tiup dari sisi pulau, ke arah jembatan!" : "Gerobaknya bergoyang di tempat. Tiup dari belakang, ke arah rel!");
      if (cartAt === "island") return inCart ? returnCart() : flavour("Gerobaknya masih kosong. Biscuit dan Pebble belum naik lagi!");
      return inCart ? pushCart() : shortRoll();
    }
    if (s.bats < 1 && facing(P.BATS[0], P.BATS[1], 50)) return flavour("Wuss! Kelelawar bergoyang-goyang... lalu berpegangan makin erat di batu.");
    if (!done.dark && atShaft(40)) {
      echo();
      return flavour("Huuuu... angin Lumi bergema di dalam lubang yang gelap.");
    }
    if (!awake() && near(biscuit.x, biscuit.y, 30)) return flavour("Kumis Biscuit bergetar... dia menggaruk telinga, lalu tidur lagi.");
    if (facing(P.PYRITE[0], P.PYRITE[1], 40)) {
      puffs(P.PYRITE[0], P.PYRITE[1], 8, 8);
      return flavour("Debu emas beterbangan dari batu kilau. Hachoo! Tidak ada apa-apa di bawahnya.");
    }
    if (facing(P.MOLE[0], P.MOLE[1], 36)) return flavour("Tikus tanah menutup hidungnya dari debu. Hihi!");
  }

  function onBubble() {
    if (atShaft(42)) {
      if (!done.dark) return flavour("Gelembung jatuh ke dalam lubang yang gelap... Lumi tidak bisa melihat apa-apa di bawah sana.");
      if (bucketAt === "bottom") return floatBucket();
      if (bucketAt === "float" || bucketAt === "rim") return flavour("Ember sudah melayang di dalam gelembung.");
    }
    if (nearCart(30)) return flavour("Gelembungnya menempel di gerobak... tapi gerobak besi terlalu berat. Pop!");
    if (s.bats < 1 && near(P.BATS[0], P.BATS[1], 40)) {
      squeak(2);
      return flavour("Gelembung memantul di kelelawar. Pop! Mereka mencicit, tapi tidak mau pindah.");
    }
    if (near(P.PILLAR[0], P.PILLAR[1], 34)) return flavour("Gelembung melayang ke kristal merah... tapi kristalnya menempel kuat di batu. Pop!");
    if (near(biscuit.x, biscuit.y, 28)) return flavour(awake() ? "Biscuit menepuk gelembung dengan cakarnya. Pop! Dia suka sekali memecahkan gelembung." : "Gelembung meletus di hidung Biscuit. Pop! Dia mendengkur lagi.");
    if (near(pebble.x, pebble.y, 24)) return flavour("Pebble tertawa dan meletuskan gelembungnya. 'Kakiku lebih suka di tanah!'");
    if (near(P.PYRITE[0], P.PYRITE[1], 34)) return flavour("Batu kilau terlalu banyak untuk satu gelembung.");
  }

  function onGrow() {
    if (!done.wake && (near(P.CATNIP[0], P.CATNIP[1], 42) || near(biscuit.x, biscuit.y, 40))) return growCatnip();
    if (near(P.CATNIP[0], P.CATNIP[1], 30)) return flavour("Daun kucing bergoyang. Harum sekali!");
    if (near(P.LEVER_B[0], P.LEVER_B[1], 30) && !s.lever[1]) return flavour("Lumut kecil tumbuh di tuas berkarat... tapi tuasnya tetap macet.");
    if (atShaft(40)) return flavour("Akar kecil merambat di pinggir lubang... tapi tidak sampai ke dasar yang dalam.");
    if (near(P.PYRITE[0], P.PYRITE[1], 34)) return flavour("Lumut hijau tumbuh di sela batu kilau. Tidak ada apa-apa di bawahnya.");
    flavour("Jamur-jamur kecil bercahaya tumbuh sebentar di tanah tambang, lalu mengecil lagi.");
  }

  function onShrink() {
    if (!lumi.small) return;
    if (near(P.MOUTH[0], P.MOUTH[1], 36)) return flavour(s.bats < 1 ? "Lumi jadi mungil! Tapi kelelawar masih menutupi lubangnya." : done.tiny ? "Lumi jadi mungil lagi." : "Lumi jadi mungil! Sekarang terbang masuk ke lubang di bukit batu.");
    flavour("Lumi jadi mungil sekali! Batu kerikil kelihatan seperti gunung.");
  }

  function onCat() {
    if (!awake()) return flavour("Biscuit tidur pulas di atas karung. Zzz... Hidungnya berkedut, seperti mencium sesuatu dalam mimpi.");
    if (catAt === "island") {
      if (!done.ruby) return grabRuby();
      return flavour("Biscuit menunggu di gerobak. 'Meong, ayo pulang!'");
    }
    if (away) return flavour("Biscuit duduk di gerobak bersama Pebble.");
    if (bucketAt === "rim" && home()) return swatBubble();
    if (!s.lever[1] && !done.push && home()) return catLever();
    if (!inCart && cartAt === "depot" && catAt === "rest" && !done.push) return boardCart();
    if (inCart) return flavour("Biscuit duduk manis di gerobak. Rodanya menunggu dorongan...");
    biscuit.act?.("purr");
    return flavour("Biscuit mendengkur. Dia siap membantu kalau ada yang perlu dilompati atau diduduki.");
  }

  function onPebble() {
    if (away) return flavour(catAt === "island" ? "Pebble melambai dari Pulau Kristal. 'Kristal merahnya di atas tiang!'" : "Pebble duduk di punggung Biscuit di gerobak.");
    if (s.mini >= 1 && !done.catch) return catchTopaz();
    if (bucketAt === "rim") return awake() && home() ? swatBubble() : flavour("Pebble menatap gelembung ember. 'Siapa yang bisa memecahkannya? Aku terlalu kecil!'");
    if (awake() && !inCart && cartAt === "depot" && catAt === "rest" && !done.push) return boardCart();
    return flavour(placed() === 3 ? "Pebble melompat senang. 'Tiga kristal sudah di kait lentera!'" : "Pebble siap membantu! Dia kuat membawa barang kecil yang berat.");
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
      case "catnip":
        return flavour(done.wake ? "Daun kucing yang harum. Biscuit suka sekali!" : "Ada celah batu berisi biji kecil yang sedang tidur.");
      case "leverA":
        if (cartAt !== "depot") return flavour("Tunggu gerobaknya kembali dulu, ya.");
        return toggleA();
      case "leverB":
        if (s.lever[1]) return flavour("Tuas ini sudah menunjuk ke jembatan. Hebat, Biscuit!");
        s.shakeB = 1;
        creak();
        if (awake() && home() && !done.push) return catLever();
        return flavour("Lumi menarik tuas sekuat tenaga... Kreek! Tidak bergerak. Tuas berkarat ini butuh teman yang berat.");
      case "cart":
        if (cartAt === "island") return catAt === "island" && !done.ruby ? flavour("Gerobak menunggu di Pulau Kristal.") : flavour("Biscuit dan Pebble sudah di gerobak. Rodanya menunggu dorongan ke arah jembatan.");
        if (cartAt !== "depot") return;
        if (inCart) return flavour("Biscuit dan Pebble sudah di gerobak. Rodanya menunggu dorongan dari belakang...");
        if (!awake()) return flavour("Gerobak tambang yang kokoh. Tapi penumpangnya masih tidur...");
        if (done.push) return flavour("Gerobak tambang beristirahat di depot. Terima kasih, gerobak!");
        if (catAt === "rest") return boardCart();
        return;
      case "pillar":
        if (catAt === "island" && !done.ruby) return grabRuby();
        if (done.ruby) return flavour("Tiang batu di Pulau Kristal. Puncaknya kosong sekarang.");
        return flavour("Kristal merah menempel kuat di puncak tiang batu. Butuh tepukan cakar yang kuat!");
      case "bats":
        if (s.bats >= 1) return flavour("Kelelawar tidur nyenyak di tebing belakang.");
        s.batStir = 0.6;
        return flavour("Kelelawar tidur bergelantungan di depan lubang mungil. Ssst... mereka suka suara yang lembut.");
      case "tunnel":
        if (s.bats < 1) return flavour("Ada lubang kecil di balik kelelawar yang tidur.");
        return flavour(done.tiny ? "Lubang mungil menuju dalam bukit batu." : "Lubangnya kecil sekali! Lumi tidak muat kalau sebesar ini.");
      case "minicart":
        if (s.mini >= 1) return done.catch ? flavour("Gerobak mungil sudah kosong. Terima kasih!") : flavour("Gerobak mungil membawa kristal kuning. Terlalu berat untuk Lumi... siapa yang kuat?");
        return flavour("Gerobak mungil berisi kristal kuning. Tangan peri terlalu kecil untuk mendorongnya... tapi angin bisa!");
      case "shaft":
        if (!done.dark) return flavour("Lubang tambang yang dalam dan gelap gulita.");
        if (bucketAt === "bottom") return flavour("Ember di dasar lubang membawa kristal biru. Talinya putus...");
        if (bucketAt === "float") return flavour("Ember melayang di tengah lubang, terlalu jauh dari pinggir.");
        if (bucketAt === "rim") return awake() && home() ? swatBubble() : flavour("Gelembung ember menunggu di papan kayu.");
        return flavour("Ember kosong di papan kayu. Terima kasih, ember!");
      case "door":
        if (s.door >= 1) return flavour("Pintu Pelangi terbuka lebar. Prisma Agung ada di dalamnya.");
        if (placed() < 3) return flavour("Pintu Pelangi tertutup rapat. Tiga kait lentera di depannya belum penuh.");
        if (!heard) return flavour("Pintu Pelangi punya empat jendela bundar dan satu lensa. Sepertinya dia suka lagu...");
        return flavour(`Jendela ${ORD[winIdx]} ingin warna ${MIX_NAMES[PATTERN[winIdx]]}. Mau dengar lagi? Bernyanyilah di depan pintu.`);
      case "prism":
        if (s.door < 1) return;
        return flavour(lumi.glowing ? "Prisma Agung bergetar..." : "Prisma Agung tertidur. Dia rindu cahaya peri...");
      case "bell":
        s.bell = 1;
        ding();
        if (s.bats < 1) s.batStir = 1;
        return flavour(s.bats < 1 ? "Ting-tong! Lonceng tambang berbunyi. Kelelawar di bukit batu menggeliat... lalu tidur lagi." : "Ting-tong! Suaranya bergema ke seluruh tambang.");
      case "map":
        return flavour("Peta rel: dari depot, belok ke utara di tuas pertama. Lalu belok ke kiri di tuas kedua, lewat jembatan, sampai Pulau Kristal.");
      case "chart":
        return flavour("Papan warna: merah dan kuning jadi jingga. Kuning dan biru jadi hijau. Merah dan biru jadi ungu.");
      case "pyrite":
        return flavour("Tumpukan batu kuning berkilau! Ooh... tapi ini cuma batu kilau biasa, bukan kristal ajaib.");
      case "mole":
        tween(2, (k) => (s.mole = Math.sin(k * Math.PI)), ease.linear);
        return flavour("Halo! Tikus tanah mengintip dari lubangnya, melambai, lalu masuk lagi.");
      default:
        if (tag.startsWith("gem")) return pressGem(Number(tag.slice(3)));
    }
  }

  function spot(target) {
    switch (target) {
      case "catnip": return { x: P.CATNIP[0] + 6, y: P.CATNIP[1] + 8 };
      case "leverA": return { x: P.LEVER_A[0], y: P.LEVER_A[1] + 4 };
      case "leverB": return awake() ? { x: biscuit.x, y: biscuit.y + 4 } : { x: P.LEVER_B[0], y: P.LEVER_B[1] + 6 };
      case "board": return { x: CT.x, y: CT.z + 8 };
      case "cart": return { x: CT.x - 18, y: CT.z };
      case "biscuit": return { x: biscuit.x, y: biscuit.y + 4 };
      case "pebble": return { x: pebble.x, y: pebble.y };
      case "bats": return { x: P.BATS[0] - 10, y: P.BATS[1] + 6 };
      case "tunnel": return lumi.small ? { x: P.MINI0[0] + 6, y: P.MINI0[1] } : { x: P.MOUTH[0] - 8, y: P.MOUTH[1] };
      case "minicart": return lumi.small ? { x: P.MINI0[0] - 2, y: P.MINI0[1] } : { x: P.MOUTH[0] - 8, y: P.MOUTH[1] };
      case "shaft": return { x: sx, y: sz + 20 };
      case "bucket": return { x: sx, y: sz - 22 };
      case "door": return { x: P.DOOR[0], y: 44 };
      case "prism": return { x: P.PRISM_IN[0], y: P.PRISM_IN[1] };
    }
    return null;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    if (goal === "mix") {
      const T = PATTERN[winIdx];
      const i = [0, 1, 2].find((q) => T & BIT[q] && !(litMask & BIT[q])) ?? 0;
      const [x, z] = P.STANDS[i], p = { x, y: z + 6 };
      if (!lumi.glowing && dist(p.x, p.y) < 40) return ui.skillButton?.("glow") ?? ui.glowButton ?? p;
      return p;
    }
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    const p = spot(target);
    if (!p) return null;
    if (skill === "shrink" || (target === "minicart" && !lumi.small)) {
      if (lumi.small) return spot("minicart");
      return dist(p.x, p.y) < 30 ? ui.skillButton?.("shrink") ?? p : p;
    }
    if (target === "minicart" && lumi.small && !world.inChamber(lumi.x, lumi.y)) return p;
    if (skill && dist(p.x, p.y) < 26) return ui.skillButton?.(skill) ?? (skill === "glow" ? ui.glowButton : null) ?? p;
    return p;
  }

  function update(dt) {
    clock += dt;
    if (inCart) {
      const c = Math.cos(CT.yaw), sn = Math.sin(CT.yaw);
      biscuit.x = CT.x - c * 0.6;
      biscuit.y = CT.z + sn * 0.6;
      biscuit.face = c >= 0 ? 1 : -1;
      biscuit.height = CAR + Math.abs(Math.sin(clock * 30)) * 0.15 * CT.rock;
    } else biscuit.height = catLift;
    if (follow && ++followN % 12 === 0) lumi.flyTo({ x: CT.x, y: CT.z + 22 }, 70);
    if (pebbleHas >= 0) {
      const g = G[pebbleHas];
      if (inCart) {
        g.x = CT.x;
        g.y = CAR + 9;
        g.z = CT.z + 2;
      } else {
        const m = pebble.move;
        if (m) {
          const dx = m.to.x - m.from.x, dz = m.to.y - m.from.y, d = Math.hypot(dx, dz);
          if (d > 0.5) {
            pdx = dx / d;
            pdz = dz / d;
          }
        }
        g.x = pebble.x + pdx * 4.5;
        g.y = 3 + (pebble.riding ? 10 : 0);
        g.z = pebble.y + pdz * 4.5;
      }
    } else if (!s.placed[1] && !done.catch) G[1].x = P.MINI0[0] + (P.MINI1[0] - P.MINI0[0]) * s.mini;
    if (!s.placed[2] && bucketAt !== "bottom" && pebbleHas !== 2 && bucketAt !== "done") {
      G[2].x = BK.x;
      G[2].y = BK.y + 4;
      G[2].z = BK.z;
    } else if (bucketAt === "bottom") G[2].y = BK.y + 3;
    if (acting || api.step === "done") return;
    if (bucketAt === "rim" && awake() && home()) {
      rimT -= dt;
      if (rimT <= 0) return sinkBack();
    }
    if (!done.tiny && s.bats >= 1 && lumi.small && world.inChamber(lumi.x, lumi.y)) enterChamber();
    if (!lumi.glowing) return;
    if (!done.dark && atShaft(28)) revealShaft();
    else if (s.door >= 1 && !done.prism && near(P.PRISM_IN[0], P.PRISM_IN[1], 22)) finale();
  }

  return { first: "wake", steps: STEPS, vague: true, onAction, goalPoint, update };
}
