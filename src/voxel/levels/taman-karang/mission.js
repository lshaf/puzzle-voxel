import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import { blub, pop, swish, sandPuff, note, buzz, hum, creak, thunk, giggle, mew, brr, sparkle, sprout } from "./sfx.js";
import { P, DRIFT, CURRENT } from "./layout.js";
import { NOTE_NAMES, PATTERN } from "./palette.js";

const STEPS = {
  wake: {
    goal: "glow:biscuit",
    hint: "Mahkota Karang kehilangan tiga mutiaranya, jadi Taman Karang meredup. Biscuit masih tidur di bantal spons... kucing paling senang menonton ikan, dan ikan kecil suka yang berkilau.",
    hint2: "Biscuit tidur di bantal spons dekat dinding kubah. Ikan lentera di luar suka sesuatu yang terang...",
    hint3: "Terbang ke dekat Biscuit, lalu pakai Cahaya. Ikan lentera akan datang ke kaca dan Biscuit bangun.",
  },
  turtle: {
    goal: "song:turtle",
    hint: "Di padang rumput laut ada teman besar yang pemalu. Kalau hatinya senang, mungkin dia mau keluar dari cangkangnya.",
    hint2: "Penyu laut bersembunyi di rumput laut sebelah kanan. Penyu suka suara yang merdu...",
    hint3: "Terbang ke penyu di rumput laut kanan, lalu pakai Nyanyi.",
  },
  saddle: {
    goal: "bubble:turtle",
    hint: "Penyu menunggu di depan pintu kubah. Tapi teman-teman kita tidak bisa bernapas di air... mereka butuh rumah udara kecil.",
    hint2: "Punggung penyu di depan pintu kubah butuh sesuatu yang bulat dan penuh udara...",
    hint3: "Terbang ke penyu di depan pintu kubah, lalu pakai Gelembung.",
  },
  board: {
    goal: "biscuit",
    hint: "Rumah udara sudah siap di punggung penyu. Siapa yang mau naik? Yang satu kecil, yang satu tidak suka basah...",
    hint2: "Ajak Biscuit naik ke gelembung di punggung penyu. Pebble bisa ikut di punggungnya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit menggendong Pebble naik ke penyu.",
  },
  sand: {
    goal: "gust:clam",
    hint: "Di ladang kerang ada gundukan pasir yang berkilau. Ada sesuatu yang besar tidur di bawahnya.",
    hint2: "Kerang raksasa tertutup gundukan pasir. Pasir itu ringan kalau ada yang berembus...",
    hint3: "Terbang ke gundukan pasir di ladang kerang, menghadap ke sana, lalu pakai Tiup.",
  },
  clam: {
    goal: "clam",
    hint: "Kerang raksasa menutup mulutnya rapat-rapat. Ada papan jungkat di sebelahnya... satu teman berat, satu teman kuat.",
    hint2: "Kerang raksasa bisa diungkit dengan papan jungkat. Minta tolong Biscuit dan Pebble di kerang itu.",
    hint3: "Terbang ke kerang raksasa, lalu tekan Aksi. Biscuit duduk di papan jungkat, Pebble mengambil mutiaranya.",
  },
  weed: {
    goal: "gust:tunnel",
    hint: "Istana karang di kiri belakang punya pintu mungil... tapi tertutup rumput laut yang menari-nari.",
    hint2: "Rumput laut menutupi pintu mungil istana karang. Daunnya akan menyingkir kalau terdorong arus...",
    hint3: "Terbang ke depan istana karang, menghadap rumput laut di pintunya, lalu pakai Tiup.",
  },
  tunnel: {
    goal: "shrink:tunnel",
    hint: "Pintu istana karang kecil sekali, seukuran kumbang. Lumi terlalu besar untuk masuk...",
    hint2: "Terowongan istana karang hanya muat untuk peri yang sangat, sangat kecil...",
    hint3: "Pakai Mengecil di depan istana karang, lalu terbang masuk lewat terowongan sampai ke gua di dalamnya.",
  },
  dark: {
    goal: "glow:grotto",
    hint: "Gua di dalam istana karang gelap gulita. Ada sesuatu yang berkilau samar sekali...",
    hint2: "Gua karang sangat gelap. Lumi bisa menjadi lampu kecil di sana...",
    hint3: "Saat di dalam gua karang, pakai Cahaya.",
  },
  push: {
    goal: "gust:grotto",
    hint: "Mutiaranya terjepit dekat lubang di dinding kanan gua. Di luar lubang itu, arus laut mengalir...",
    hint2: "Mutiara di gua karang perlu didorong ke lubang kanan. Embusan peri kecil pun cukup kuat...",
    hint3: "Di dalam gua karang, hadap ke kanan ke arah mutiara, lalu pakai Tiup.",
  },
  float: {
    goal: "bubble:pearl",
    hint: "Arus membawa mutiara ke rumput laut kusut. Mutiaranya berat... andai saja dia bisa melayang.",
    hint2: "Mutiara tersangkut di rumput laut kusut di belakang kubah. Sesuatu yang penuh udara bisa mengangkatnya...",
    hint3: "Terbang ke mutiara di rumput laut kusut, lalu pakai Gelembung.",
  },
  drift: {
    goal: "gust:pearl",
    hint: "Mutiara melayang di dalam gelembung. Ke mana dorongan pergi, ke sana dia ikut... menuju jendela bundar di kubah.",
    hint2: "Gelembung mutiara harus sampai ke jendela bundar di belakang kubah. Dorong dari belakangnya...",
    hint3: "Terbang ke sisi kiri gelembung mutiara, menghadap ke kanan, lalu pakai Tiup. Dua kali!",
  },
  catch: {
    goal: "pebble",
    hint: "Gelembung menempel di jendela bundar kubah. Siapa di dalam yang bisa menangkapnya?",
    hint2: "Mutiara menunggu di jendela bundar belakang kubah. Teman kecil yang kuat bisa menangkapnya.",
    hint3: "Terbang ke Pebble, lalu tekan Aksi. Pebble akan menangkap mutiaranya.",
  },
  coral: {
    goal: "grow:tree",
    hint: "Pohon karang di kiri kubah tinggi dan licin. Di puncaknya, bintang laut memeluk sesuatu yang berkilau.",
    hint2: "Pohon karang tidak punya cabang untuk dipanjat. Sihir alam bisa membuatnya bercabang...",
    hint3: "Terbang ke pohon karang, lalu pakai Tumbuh.",
  },
  climb: {
    goal: "biscuit",
    hint: "Cabang karang sudah seperti tangga. Siapa yang pandai melompat tinggi? Dan siapa yang berjaga di bawah?",
    hint2: "Biscuit bisa melompat ke puncak pohon karang, dan Pebble menyiapkan bantal spons di bawahnya.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Biscuit memanjat, Pebble mendorong bantal spons.",
  },
  tickle: {
    goal: "gust:tree",
    hint: "Bintang laut memeluk mutiaranya erat-erat... tapi kelihatannya dia gampang geli.",
    hint2: "Bintang laut di puncak pohon karang gampang geli. Embusan lembut akan membuatnya tertawa...",
    hint3: "Terbang ke pohon karang, menghadap bintang laut, lalu pakai Tiup.",
  },
  sing: {
    goal: "song:shells",
    hint: "Tiga mutiara sudah di Mahkota Karang! Lima kerang di depannya diam saja... mereka ingin ikut bernyanyi.",
    hint2: "Lima kerang di depan Mahkota Karang menyimpan lagu rahasia. Mereka menunggu suara Lumi...",
    hint3: "Terbang ke dekat lima kerang, lalu pakai Nyanyi. Perhatikan urutan kerang yang menyala.",
  },
  shells: {
    goal: "shells",
    hint: "Kerang-kerang menyanyikan urutan lagu. Bisakah Lumi mengulanginya?",
    hint2: "Tekan Aksi di kerang sesuai urutan yang menyala tadi. Mau dengar lagi? Bernyanyilah di dekat kerang.",
    hint3: "Tekan Aksi di kerang: hijau, merah muda, ungu, kuning, lalu biru.",
  },
  light: {
    goal: "glow:crown",
    hint: "Mahkota Karang terbuka. Mutiara Induk di tengahnya mengantuk... dia rindu sinar matahari.",
    hint2: "Mutiara Induk di Mahkota Karang ingin sesuatu yang terang...",
    hint3: "Terbang ke Mahkota Karang, lalu pakai Cahaya.",
  },
};

const BR = { A: ["turtle", "saddle", "board", "sand", "clam"], B: ["weed", "tunnel", "dark", "push", "float", "drift", "catch"], C: ["coral", "climb", "tickle"] };
const NEEDS_CAT = ["board", "climb"];
const HOME_Y = 114, HOME_STOPS = [78, 104, 86, 98];

export default function tamanKarang({ world, lumi, pebble, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx, T = s.turtle, SD = s.saddle, BB = s.pbub;
  const PA = s.pearls[0], PB = s.pearls[1], PC = s.pearls[2];
  const done = {};
  let focus = "A", acting = false, clock = 0, lastFlavour = -9;
  let catLift = 3, ride = false, saddleFollow = false, away = false, catAt = "bed";
  let bWhere = "grotto", bIdx = 0, pebbleHas = -1, seq = 0, heard = false, singing = false;
  let turtleAt = "home", pdx = 0, pdz = -1;

  Object.assign(biscuit, { x: P.BED[0], y: P.BED[1], scripted: true, sitting: false, height: 3, face: -1 });
  biscuit.mode = "sleep";
  biscuit.sleep?.();

  const lerp = (a, b, k) => a + (b - a) * k;
  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const awake = () => done.wake;
  const filled = () => s.filled[0] + s.filled[1] + s.filled[2];
  const allPearls = () => filled() === 3;

  const facing = (x, z, range = 72) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 16) return true;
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

  function next() {
    if (done.wake === undefined && !done.anyBranch) return "wake";
    const order = away ? ["A", "B", "C"] : [focus, ...["A", "B", "C"].filter((b) => b !== focus)];
    for (const b of order) for (const k of BR[b]) if (!done[k]) return NEEDS_CAT.includes(k) && !awake() ? "wake" : k;
    if (!awake()) return "wake";
    for (const k of ["sing", "shells", "light"]) if (!done[k]) return k;
    return "light";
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

  function sparkleAt(x, y, z, n = 14, colors = [0xfff2a0, 0xffd0ec, 0xc8f8ff]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 18, 6 + Math.random() * 12, (Math.random() - 0.5) * 18, 0.6 + Math.random() * 0.5, 1 + Math.random() * 0.5, colors[i % colors.length]);
  }

  function puffs(x, z, n = 16, spread = 12) {
    for (let i = 0; i < n; i++) fx.puff.emit(x + (Math.random() - 0.5) * spread, 1 + Math.random() * 4, z + (Math.random() - 0.5) * spread * 0.7, (Math.random() - 0.5) * 20, 6 + Math.random() * 10, (Math.random() - 0.5) * 14, 1.4 + Math.random() * 1.4, 1.2 + Math.random() * 0.6, [0xe2cc96, 0xd8c08a, 0xf2e0b0][i % 3]);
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
    await pebble.go({ x: Math.min(104, Math.max(78, pebble.x)), y: HOME_Y }, { speed: 48 });
    wander();
  }

  async function catTo(x, y, o = {}) {
    await biscuit.go({ x, y }, { speed: 45, ...o });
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

  async function leaveBed() {
    if (catAt !== "bed") return;
    catAt = "moving";
    await catHop(P.BED[0] - 9, P.BED[1] - 2, 3, 3, 0);
  }

  async function catRest() {
    catAt = "moving";
    catLift = 0;
    await catTo(P.BED[0] - 9, P.BED[1] - 2);
    await catHop(P.BED[0], P.BED[1], 3, 0, 3);
    biscuit.face = -1;
    catAt = "bed";
    biscuit.act?.("purr");
  }

  async function deliver(i) {
    const p = s.pearls[i], sk = world.socket(i);
    pebble.scripted = true;
    pebbleHas = i;
    await pebble.go({ x: P.CROWN[0] + P.SOCKETS[i][0] * 1.4, y: P.CROWN[1] + 12 }, { speed: 30, anim: "push" });
    pebbleHas = -1;
    const x0 = p.x, y0 = p.y, z0 = p.z;
    bloop();
    await tween(0.9, (k) => {
      p.x = lerp(x0, sk.x, k);
      p.z = lerp(z0, sk.z, k);
      p.y = lerp(y0, sk.y, k) + Math.sin(k * Math.PI) * 8;
    }, ease.inOut);
    p.x = sk.x;
    p.y = sk.y;
    p.z = sk.z;
    thunk();
    sparkleAt(sk.x, sk.y + 2, sk.z, 16);
    await tween(0.8, (k) => (s.filled[i] = k), ease.out);
    chime();
    const n = filled();
    say(n === 1 ? "Satu mutiara kembali ke Mahkota Karang! Masih dua lagi." : n < 2.5 ? "Dua mutiara! Tinggal satu lagi." : "Tiga mutiara! Mahkota Karang berkilau... tapi lima kerangnya masih diam.", 5);
    await pebbleHome();
  }

  function syncRide() {
    const c = Math.cos(T.yaw), sn = Math.sin(T.yaw);
    if (ride) {
      biscuit.x = T.x - c * 1.5;
      biscuit.y = T.z + sn * 1.5;
    }
    if (saddleFollow) {
      SD.x = T.x - c * (turtleAt === "dock" ? 4 : 1);
      SD.y = T.alt + 11;
      SD.z = T.z + sn * (turtleAt === "dock" ? 4 : 1);
    }
  }

  async function swim(path, speed = 26, alt = 7) {
    turtleAt = "moving";
    for (let i = 0; i < path.length; i++) {
      const [tx, tz] = path[i], x0 = T.x, z0 = T.z, a0 = T.alt, d = Math.hypot(tx - x0, tz - z0);
      if (d < 0.5) continue;
      const yaw = Math.atan2(-(tz - z0), tx - x0);
      let y0 = T.yaw, dy = yaw - y0;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      await tween(Math.max(0.6, d / speed), (k) => {
        T.x = lerp(x0, tx, k);
        T.z = lerp(z0, tz, k);
        T.yaw = y0 + dy * Math.min(1, k * 3);
        T.alt = lerp(a0, alt, Math.min(1, k * 2));
        T.swim = Math.min(1, k * 4);
        syncRide();
      }, ease.inOut);
    }
  }

  async function land(alt, yaw) {
    const a0 = T.alt, y0 = T.yaw;
    let dy = yaw - y0;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    await tween(1, (k) => {
      T.alt = lerp(a0, alt, k);
      T.yaw = y0 + dy * k;
      T.swim = 1 - k;
      syncRide();
    }, ease.out);
  }

  const wakeCat = () => act(async () => {
    sparkle();
    lumi.flyTo({ x: P.BED[0] - 18, y: P.BED[1] + 10 });
    await tween(2.2, (k) => (s.fishCall = k), ease.inOut);
    say("Ikan-ikan lentera berenang ke kaca kubah, berkilau-kilau...", 4);
    await biscuit.act?.("look", 1);
    mew();
    await biscuit.wake?.();
    biscuit.mode = "awake";
    catAt = "moving";
    await catHop(P.WINDOW[0] - 9, P.WINDOW[1] - 1, 3, 3, 0);
    biscuit.face = 1;
    await biscuit.act?.("pounce", 0.9);
    say("Biscuit bangun dan menempelkan hidungnya ke kaca. 'Ikaaan!' Tapi dia tidak mau basah, jadi dia cuma menonton.", 5);
    await biscuit.act?.("look", 1.2);
    tween(3, (k) => (s.fishCall = 1 - k * 0.75), ease.inOut);
    await catRest();
    complete("wake", null, 1.5);
  });

  const singTurtle = () => act(async () => {
    hum();
    T.look = 0;
    await tween(1.8, (k) => (T.hide = 1 - k), ease.out);
    say("Penyu laut mengeluarkan kepalanya. Dia suka lagumu! Dia berenang ke pintu kubah.", 5);
    chirp();
    lumi.flyTo({ x: 176, y: 128 });
    await swim([[188, 122], [P.DOCK[0] + 4, P.DOCK[1] + 2], P.DOCK], 26, 7);
    await land(3, Math.PI);
    turtleAt = "dock";
    world.dome.poke(P.GATE[0], P.GATE[1], 0.6);
    complete("turtle", "A", 1);
  });

  const saddleUp = () => act(async () => {
    blub(4);
    saddleFollow = true;
    syncRide();
    await tween(1, (k) => (SD.on = k), ease.out);
    SD.on = 1;
    pop();
    world.dome.poke(P.GATE[0], P.GATE[1], 1);
    say("Gelembung besar menempel di punggung penyu, sampai menyentuh pintu kubah. Rumah udara siap!", 5);
    complete("saddle", "A", 1);
  });

  const wetPaw = () => act(async () => {
    await leaveBed();
    lumi.flyTo({ x: P.GATE[0] - 14, y: P.GATE[1] + 16 });
    await catTo(P.GATE_IN[0], P.GATE_IN[1]);
    await catTo(P.GATE[0] - 2, P.GATE[1], { anim: "sneak", speed: 24 });
    biscuit.face = 1;
    await biscuit.act?.("look", 0.6);
    brr();
    await biscuit.act?.("hiss", 1.2);
    say("Biscuit menyentuh air dengan kakinya... Brrr! Basah! Dia mengibaskan kakinya dan lari kembali. Kucing tidak suka basah!", 5);
    await catRest();
  });

  const board = () => act(async () => {
    pebble.scripted = true;
    await leaveBed();
    say("Ayo, Pebble! Naik ke punggung Biscuit!", 4);
    lumi.flyTo({ x: 150, y: 126 });
    await catTo(P.GATE_IN[0], P.GATE_IN[1] + 2);
    await pebble.go({ x: P.GATE_IN[0] - 6, y: P.GATE_IN[1] + 2 }, { speed: 55 });
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 4 });
    pebble.riding = biscuit;
    chirp();
    await catTo(P.GATE[0] + 2, P.GATE[1] + 1, { speed: 35 });
    await catHop(T.x - 1.5, T.z, 6, 0, T.alt + 10);
    ride = true;
    catAt = "turtle";
    away = true;
    mew();
    say("Hop! Biscuit dan Pebble masuk ke gelembung di punggung penyu. Kering dan aman!", 4);
    await wait(0.6);
    world.dome.poke(P.GATE[0], P.GATE[1], 0.8);
    lumi.flyTo({ x: 206, y: 92 });
    turtleAt = "moving";
    await swim([[184, 94], P.PARK], 22, 8);
    await land(2, Math.PI * 0.5);
    turtleAt = "clam";
    saddleFollow = false;
    blub(5);
    const x0 = SD.x, y0 = SD.y, z0 = SD.z;
    await tween(1.6, (k) => {
      SD.x = lerp(x0, P.BUBBLE_CLAM[0], k);
      SD.y = lerp(y0, 4, k);
      SD.z = lerp(z0, P.BUBBLE_CLAM[1], k);
      SD.r = lerp(12, 25, k);
    }, ease.inOut);
    pop();
    ride = false;
    await catHop(P.SEESAW[0] - 6, P.SEESAW[1] + 7, 5, T.alt + 10, 0);
    pebble.riding = null;
    pebble.x = biscuit.x + 2;
    pebble.y = biscuit.y;
    await pebble.go({ x: 198, y: 66 }, { speed: 40 });
    catAt = "clam";
    say("Gelembungnya membesar jadi kubah kecil di ladang kerang. Biscuit dan Pebble tetap kering!", 5);
    complete("board", "A", 1);
  });

  const blowSand = () => act(async () => {
    sandPuff();
    swish();
    for (let i = 0; i < 4; i++) {
      puffs(P.CLAM[0], P.CLAM[1], 10, 20);
      await tween(0.4, (k) => (s.sand = Math.min(1, (i + k) / 4)), ease.linear);
    }
    s.sand = 1;
    sparkleAt(P.CLAM[0], 6, P.CLAM[1], 12, [0x7af0ff, 0xb87aff, 0xffffff]);
    say("Wusss! Pasirnya beterbangan. Di bawahnya ada kerang raksasa berwarna-warni!", 5);
    complete("sand", "A", 1);
  });

  const openClam = () => act(async () => {
    lumi.flyTo({ x: 196, y: 86 });
    catAt = "moving";
    say("Biscuit, duduk di papan jungkat! Pebble, siap-siap!", 4);
    await catTo(P.SEESAW[0] - 13, P.SEESAW[1] + 4);
    await catHop(P.SEESAW[0] - 9, P.SEESAW[1], 4, 0, 6.4);
    biscuit.face = 1;
    biscuit.sitting = true;
    biscuit.act?.("sit", 0.8);
    creak();
    await tween(1.2, (k) => {
      s.tilt = k;
      catLift = lerp(6.4, 2.8, k);
    }, ease.inOut);
    creak();
    await tween(1.4, (k) => (s.clamOpen = k), ease.out);
    PA.show = 1;
    sparkleAt(P.CLAM[0], 6, P.CLAM[1], 16, [0xffd8e8, 0xffffff, 0x7af0ff]);
    chime();
    await pebble.go({ x: P.CLAM[0], y: P.CLAM[1] + 9 }, { speed: 40 });
    await pebble.go({ x: P.CLAM[0], y: P.CLAM[1] + 7 }, { speed: 10, anim: "push" });
    const x0 = PA.x, y0 = PA.y, z0 = PA.z;
    bloop();
    await tween(0.7, (k) => {
      PA.x = lerp(x0, P.CLAM[0], k);
      PA.z = lerp(z0, P.CLAM[1] + 11, k);
      PA.y = lerp(y0, 2.2, k) + Math.sin(k * Math.PI) * 5;
    }, ease.inOut);
    pebbleHas = 0;
    say("Pebble mengambil mutiara merah muda! Sekarang pulang ke kubah.", 4);
    biscuit.sitting = false;
    tween(0.8, (k) => (s.tilt = 1 - k), ease.out);
    await catHop(P.SEESAW[0] - 12, P.SEESAW[1] + 8, 4, 2.8, 0);
    await catTo(T.x - 6, T.z - 4);
    await pebble.go({ x: T.x - 10, y: T.z - 4 }, { speed: 40 });
    pebbleHas = -1;
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 4 });
    pebble.riding = biscuit;
    PA.show = 0;
    await catHop(T.x - 1.5, T.z, 6, 0, T.alt + 10);
    ride = true;
    catAt = "turtle";
    const x1 = SD.x, y1 = SD.y, z1 = SD.z;
    blub(4);
    await tween(1.2, (k) => {
      SD.x = lerp(x1, T.x - Math.cos(T.yaw), k);
      SD.y = lerp(y1, T.alt + 11, k);
      SD.z = lerp(z1, T.z + Math.sin(T.yaw), k);
      SD.r = lerp(25, 12, k);
    }, ease.inOut);
    saddleFollow = true;
    lumi.flyTo({ x: 170, y: 126 });
    await swim([[186, 92], P.DOCK], 24, 8);
    await land(3, Math.PI);
    turtleAt = "dock";
    world.dome.poke(P.GATE[0], P.GATE[1], 1);
    ride = false;
    await catHop(P.GATE[0] - 4, P.GATE[1], 6, T.alt + 10, 0);
    away = false;
    pebble.riding = null;
    pebble.x = P.GATE_IN[0];
    pebble.y = P.GATE_IN[1] + 3;
    PA.show = 1;
    PA.x = P.GATE_IN[0] - 4;
    PA.y = 2.2;
    PA.z = P.GATE_IN[1] + 3;
    await pebble.go({ x: P.GATE_IN[0] - 1, y: P.GATE_IN[1] + 3 }, { hop: 3 });
    pop();
    tween(0.8, (k) => (SD.on = 1 - k), ease.in).then(() => {
      SD.on = 0;
      saddleFollow = false;
    });
    chirp();
    say("Terima kasih, penyu laut! Pebble mendorong mutiaranya ke Mahkota Karang.", 4);
    catRest();
    swim([[186, 122], [P.TURTLE_HOME[0] - 4, P.TURTLE_HOME[1] - 6]], 18, 5).then(() => land(1, Math.PI * 0.85)).then(() => (turtleAt = "home2"));
    await deliver(0);
    complete("clam", "A", 1);
  });

  const clearWeed = () => act(async () => {
    swish();
    await tween(1.4, (k) => (s.curtain = k), ease.inOut);
    s.curtain = 1;
    sparkleAt(P.MOUTH[0], 4, P.MOUTH[1] - 4, 10, [0xb8ff8a, 0xffffff]);
    say("Rumput laut menyingkir! Di baliknya ada terowongan kecil... kecil sekali.", 5);
    complete("weed", "B", 1);
  });

  const enterGrotto = () => {
    if (done.tunnel) return;
    done.tunnel = true;
    focus = "B";
    done.anyBranch = true;
    sparkle();
    if (lumi.glowing) return revealGrotto();
    say("Lumi yang mungil masuk ke gua di dalam istana karang. Gelap sekali di sini...", 5);
    goTo(next());
  };

  const revealGrotto = () => act(async () => {
    done.tunnel = true;
    sparkle();
    await tween(1.6, (k) => {
      s.reveal = k;
      PB.bright = lerp(0.12, 1, k);
    }, ease.inOut);
    s.reveal = 1;
    chime();
    say("Kristal-kristal di dinding gua menyala! Ada mutiara biru terjepit di dekat lubang kanan.", 5);
    complete("dark", "B", 1);
  });

  const pushPearl = () => act(async () => {
    swish();
    const p0 = { ...s.plug };
    await tween(0.7, (k) => {
      s.plug.x = lerp(p0.x, P.EXIT[0] + 6, k);
      s.plug.z = lerp(p0.z, P.EXIT[1] + 3, k);
      s.plug.y = Math.sin(k * Math.PI) * 3;
      s.plug.rot = -k * 1.6;
    }, ease.in);
    thunk();
    const x0 = PB.x, z0 = PB.z;
    await tween(0.9, (k) => {
      PB.x = lerp(x0, P.EXIT[0] + 1, k);
      PB.z = lerp(z0, P.EXIT[1], k);
      PB.y = 3.2 + Math.sin(k * Math.PI) * 1.5;
    }, ease.in);
    bWhere = "current";
    say("Wuss! Mutiaranya keluar lewat lubang... dan arus laut membawanya pergi!", 4);
    const [ax, az] = CURRENT[0], [bx, bz] = CURRENT[1];
    await tween(2.4, (k) => {
      PB.x = lerp(ax, bx, k);
      PB.z = lerp(az, bz, k);
      PB.y = 3 + Math.sin(k * Math.PI) * 6;
    }, ease.inOut);
    PB.y = 3;
    bWhere = "tangle";
    puffs(PB.x, PB.z, 6, 6);
    say("Mutiaranya tersangkut di rumput laut kusut di belakang kubah.", 4);
    complete("push", "B", 1);
  });

  const floatPearl = () => act(async () => {
    blub(4);
    BB.x = PB.x;
    BB.z = PB.z;
    BB.y = PB.y + 1;
    await tween(0.7, (k) => (BB.on = k), ease.out);
    BB.on = 1;
    const y0 = PB.y;
    await tween(1.6, (k) => {
      PB.y = lerp(y0, 10, k);
      BB.y = PB.y + 0.5;
    }, ease.inOut);
    bWhere = "bubble";
    bIdx = 0;
    say("Mutiara biru melayang di dalam gelembung!", 4);
    complete("float", "B", 1);
  });

  function along(i) {
    const f = lumi.face ?? { x: 1, y: 0 };
    const dot = (a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      return (f.x * dx + f.y * dy) / d;
    };
    if (i < DRIFT.length - 1 && dot(DRIFT[i], DRIFT[i + 1]) > 0.25) return i + 1;
    if (i > 0 && dot(DRIFT[i], DRIFT[i - 1]) > 0.25) return i - 1;
    return i;
  }

  const blowPearl = (to) => act(async () => {
    swish();
    const x0 = PB.x, z0 = PB.z, [x1, z1] = DRIFT[to];
    await tween(1.5, (k) => {
      PB.x = lerp(x0, x1, k);
      PB.z = lerp(z0, z1, k);
      PB.y = 10 + Math.sin(k * Math.PI) * 2;
      BB.x = PB.x;
      BB.z = PB.z;
      BB.y = PB.y + 0.5;
    }, ease.inOut);
    bIdx = to;
    if (to === DRIFT.length - 1) {
      bWhere = "port";
      world.dome.poke(P.PORT[0], P.PORT[1], 1);
      bloop();
      say("Gelembung mutiara menempel di jendela bundar kubah. Plop!", 4);
      complete("drift", "B", 1);
    } else say(to > 0 ? "Wuss! Gelembungnya melayang mendekati kubah. Sekali lagi!" : "Wuss! Gelembungnya melayang mundur ke rumput laut.", 4);
  });

  const catchPearl = () => act(async () => {
    pebble.scripted = true;
    lumi.flyTo({ x: P.PORT_IN[0] + 14, y: P.PORT_IN[1] + 16 });
    say("Pebble, tangkap mutiaranya!", 3);
    await pebble.go({ x: P.PORT_IN[0], y: P.PORT_IN[1] + 2 }, { speed: 55 });
    const x0 = PB.x, y0 = PB.y, z0 = PB.z;
    world.dome.poke(P.PORT[0], P.PORT[1], 1.2);
    blub(3);
    await tween(1.1, (k) => {
      PB.x = lerp(x0, P.PORT_IN[0], k);
      PB.z = lerp(z0, P.PORT_IN[1] - 3, k);
      PB.y = lerp(y0, 2.2, k) + Math.sin(k * Math.PI) * 3;
      BB.x = PB.x;
      BB.z = PB.z;
      BB.y = PB.y + 0.5;
      BB.on = 1 - k;
    }, ease.inOut);
    BB.on = 0;
    pop();
    chirp();
    bWhere = "pebble";
    sparkleAt(PB.x, 4, PB.z, 12, [0xd0f0ff, 0xffffff]);
    say("Hap! Pebble menangkap mutiara biru!", 3);
    await pebble.go({ x: P.PORT_IN[0], y: P.PORT_IN[1] + 4 }, { speed: 20 });
    await deliver(1);
    bWhere = "crown";
    complete("catch", "B", 1);
  });

  const growCoral = () => act(async () => {
    sprout();
    await tween(2.4, (k) => (s.coral = k), ease.out);
    s.coral = 1;
    sparkleAt(P.TREE[0], 14, P.TREE[1], 14, [0xff9ac0, 0xffd84a, 0xffffff]);
    say("Cabang-cabang karang tumbuh melingkar seperti tangga!", 4);
    complete("coral", "C", 1);
  });

  const climbTree = () => act(async () => {
    pebble.scripted = true;
    await leaveBed();
    lumi.flyTo({ x: P.TREE[0] + 20, y: P.TREE[1] + 26 });
    say("Biscuit memanjat, Pebble menyiapkan bantal spons di bawah!", 4);
    const pushSponge = (async () => {
      await pebble.go({ x: P.SPONGE0[0] + 7, y: P.SPONGE0[1] + 3 }, { speed: 50 });
      const ox = s.sponge.x - (P.SPONGE0[0] + 7), oz = s.sponge.z - (P.SPONGE0[1] + 3);
      await pebble.go({ x: P.SPONGE1[0] - ox, y: P.SPONGE1[1] - oz }, {
        speed: 16, anim: "push", face: -1,
        carry: (x, y) => {
          s.sponge.x = x + ox;
          s.sponge.z = y + oz;
        },
      });
      s.sponge.x = P.SPONGE1[0];
      s.sponge.z = P.SPONGE1[1];
      bloop();
    })();
    await catTo(P.TREE[0] + 8, P.TREE[1] + 12);
    let lift = 0;
    for (let i = 0; i < 4; i++) {
      const [a, h] = world.shelf(i);
      await catHop(P.TREE[0] + Math.cos(a) * 6, P.TREE[1] + Math.sin(a) * 6, 5, lift, h + 1);
      lift = h + 1;
      if (i === 1) chirp();
    }
    await pushSponge;
    biscuit.face = -1;
    await biscuit.act?.("stretch", 1.2);
    catAt = "top";
    await biscuit.act?.("swat", 0.8);
    giggle();
    s.giggle = 0.3;
    tween(0.8, (k) => (s.giggle = 0.3 * (1 - k)), ease.out);
    say("Biscuit mencoba mengambil mutiaranya... tapi bintang laut memeluknya erat-erat. Hihi, dia geli!", 5);
    complete("climb", "C", 1);
  });

  const tickleStar = () => act(async () => {
    giggle();
    await tween(1.6, (k) => (s.giggle = Math.sin(k * Math.PI)), ease.linear);
    s.giggle = 0;
    giggle();
    say("Bintang laut tertawa geli dan melepaskan mutiaranya!", 4);
    const x0 = PC.x, y0 = PC.y, z0 = PC.z, tx = s.sponge.x, tz = s.sponge.z;
    await tween(1, (k) => {
      PC.x = lerp(x0, tx, k);
      PC.z = lerp(z0, tz, k);
      PC.y = lerp(y0, 4.6, k * k);
    }, ease.linear);
    bloop();
    await tween(0.5, (k) => (PC.y = 4.6 + Math.sin(k * Math.PI) * 3), ease.out);
    sparkleAt(tx, 5, tz, 14, [0xfff0b8, 0xffffff]);
    chirp();
    let lift = catLift;
    for (let i = 3; i >= 0; i--) {
      const [a, h] = world.shelf(i);
      await catHop(P.TREE[0] + Math.cos(a) * 6, P.TREE[1] + Math.sin(a) * 6, 4, lift, h + 1);
      lift = h + 1;
    }
    await catHop(P.TREE[0] + 10, P.TREE[1] + 14, 4, lift, 0);
    catRest();
    await pebble.go({ x: tx + 6, y: tz + 4 }, { speed: 45 });
    PC.x = tx + 1;
    PC.y = 2.2;
    PC.z = tz + 5;
    await deliver(2);
    complete("tickle", "C", 1);
  });

  async function playPattern() {
    singing = true;
    await wait(0.4);
    for (const i of PATTERN) {
      note(i);
      s.shellPop[i] = 1;
      tween(0.6, (k) => (s.shellPop[i] = 1 - k), ease.out);
      await tween(0.75, (k) => (s.shellLit[i] = Math.sin(k * Math.PI)), ease.linear);
      s.shellLit[i] = 0;
      await wait(0.15);
    }
    singing = false;
  }

  const singShells = () => act(async () => {
    lumi.flyTo({ x: P.CROWN[0], y: P.CROWN[1] + 40 });
    say("Kerang-kerang ikut bernyanyi! Dengarkan dan lihat urutannya...", 4);
    await playPattern();
    heard = true;
    seq = 0;
    if (!done.sing) complete("sing", null, 0.2);
    else say("Sekarang tekan Aksi di kerang, sesuai urutan tadi.", 4);
  });

  const pressShell = (i) => {
    if (!heard || done.shells) {
      note(i);
      s.shellPop[i] = 1;
      tween(0.5, (k) => (s.shellPop[i] = 1 - k), ease.out);
      tween(0.6, (k) => (s.shellLit[i] = (1 - k) * 0.6), ease.out);
      if (done.shells) return flavour("Kerang itu bernyanyi riang. Ting!");
      return flavour(allPearls() ? `Kerang ${NOTE_NAMES[i]} berbunyi 'ting'. Kerang-kerang ini sepertinya tahu sebuah lagu...` : `Kerang ${NOTE_NAMES[i]} berbunyi 'ting'... lalu diam. Mahkota Karang belum lengkap.`);
    }
    if (PATTERN[seq] === i) {
      note(i);
      s.shellPop[i] = 1;
      tween(0.5, (k) => (s.shellPop[i] = 1 - k), ease.out);
      s.shellLit[i] = 0.8;
      seq++;
      if (seq === PATTERN.length) {
        return act(async () => {
          await wait(0.4);
          for (let k = 0; k < 5; k++) note(k, k * 0.1, 0.25);
          await tween(1, (k) => {
            for (let q = 0; q < 5; q++) s.shellLit[q] = 0.8 + k * 0.4;
          }, ease.out);
          chime();
          await tween(2, (k) => (s.petal = k), ease.inOut);
          s.petal = 1;
          sparkleAt(P.CROWN[0], 18, P.CROWN[1], 20);
          say("Lagu yang sempurna! Kelopak Mahkota Karang terbuka...", 4);
          complete("shells", null, 1);
        });
      }
      return;
    }
    buzz();
    seq = 0;
    for (let q = 0; q < 5; q++) s.shellLit[q] = 0;
    act(async () => {
      say("Hmm, nadanya berbeda. Dengarkan lagi, ya!", 3);
      await wait(1.2);
      await playPattern();
    });
  };

  const finale = () => act(async () => {
    done.light = true;
    pebble.scripted = true;
    await lumi.flyTo({ x: P.CROWN[0], y: P.CROWN[1] + 18 });
    sparkle();
    await tween(1.6, (k) => (s.motherGlow = k), ease.inOut);
    chime();
    world.dome.poke(P.CROWN[0], P.CROWN[1], 1.4);
    tween(4, (k) => (s.bloom = k), ease.inOut);
    tween(3, (k) => (s.awake = k), ease.out);
    tween(2, (k) => (s.fishCall = k), ease.out);
    for (let q = 0; q < 5; q++) note(q, q * 0.15, 0.3);
    pebble.go({ x: P.CROWN[0] - 12, y: P.CROWN[1] + 22 }, { speed: 45 });
    if (catAt === "bed") await leaveBed();
    biscuit.go({ x: P.CROWN[0] + 14, y: P.CROWN[1] + 22 }, { speed: 45 }).then(() => biscuit.act?.("purr", 3));
    if (turtleAt !== "dock") swim([[186, 120], P.DOCK], 26, 6).then(() => land(3, Math.PI)).then(() => (turtleAt = "dock"));
    await wait(2.4);
    lumi.glowing = false;
    ui.setGlow?.(false);
    ui.setSkill?.("glow", false);
    await lumi.flyTo({ x: P.CROWN[0], y: P.CROWN[1] + 30 });
    await celebrate("Hore! Tiga mutiara kembali, Mahkota Karang bersinar, dan seluruh Taman Karang mekar berwarna-warni!");
  });

  const near = (x, z, rr) => dist(x, z) < rr;
  const inGrotto = () => lumi.small && world.inGrotto(lumi.x, lumi.y);
  const atDock = () => turtleAt === "dock";
  const partnersHome = () => !away && catAt === "bed";
  const nearShells = (rr = 30) => P.SHELLS.some(([x, z]) => near(x, z, rr)) || near(P.CROWN[0], P.CROWN[1], 36);

  function onGlow() {
    if (!lumi.glowing) return;
    if (!awake() && near(biscuit.x, biscuit.y, 40)) return wakeCat();
    if (done.tunnel && !done.dark && inGrotto()) return revealGrotto();
    if (done.shells && !done.light && near(P.CROWN[0], P.CROWN[1], 44)) return finale();
    if (near(P.CROWN[0], P.CROWN[1], 40)) return flavour(allPearls() ? "Mutiara Induk berkedip... tapi kelopak mahkotanya masih tertutup." : "Mahkota Karang berkilau sebentar. Mutiaranya belum lengkap.");
    if (near(P.CASTLE[0], P.CASTLE[1], 32) && !done.dark) return flavour(lumi.small ? "Cahayanya belum sampai ke dalam gua. Masuk lebih dalam!" : "Cahaya Lumi menyinari dinding istana karang. Di dalamnya pasti gelap sekali...");
    if (near(P.CHEST[0], P.CHEST[1], 32)) return flavour("Peti harta berkilau kena cahaya... ooh! Tapi tidak ada mutiara di dekatnya.");
    if (near(T.x, T.z, 34)) return flavour("Cangkang penyu berkilau hangat. Penyu itu berkedip pelan.");
    if (!world.inDome(lumi.x, lumi.y)) return flavour("Ubur-ubur di kejauhan ikut berkelip menyapa Lumi. Halo!");
  }

  function onSong() {
    if (singing) return;
    if (turtleAt === "home" && near(T.x, T.z, 50)) return singTurtle();
    if (allPearls() && !done.shells && nearShells()) return singShells();
    if (near(P.SMALL_CLAM[0], P.SMALL_CLAM[1], 36)) {
      tween(0.6, (k) => (s.smallOpen = k), ease.out).then(() => wait(2.4)).then(() => tween(0.6, (k) => (s.smallOpen = 1 - k), ease.in));
      return flavour("Kerang kecil terbuka... ada kepiting mungil yang melambai! Bukan mutiara, tapi lucu sekali.");
    }
    if (nearShells()) {
      const i = Math.floor(Math.random() * 5);
      note(i);
      tween(0.6, (k) => (s.shellLit[i] = (1 - k) * 0.7), ease.out);
      return flavour("Satu kerang bersenandung pelan... yang lain masih diam. Mahkota Karang belum lengkap.");
    }
    if (near(P.PUFFER[0], P.PUFFER[1], 40)) return flavour("Ikan buntal menari berputar-putar mengikuti lagu Lumi!");
    if (near(biscuit.x, biscuit.y, 30)) {
      biscuit.act?.("purr");
      return flavour(awake() ? "Biscuit mendengkur mendengar lagu Lumi. Purrr..." : "Biscuit tersenyum dalam tidurnya... lalu mendengkur makin nyenyak.");
    }
    if (turtleAt !== "home" && near(T.x, T.z, 40)) {
      hum();
      return flavour("Penyu laut ikut bersenandung. Hmmmm...");
    }
  }

  function onGust() {
    if (done.tunnel && !done.push && inGrotto()) {
      if (!done.dark) return flavour("Terlalu gelap! Lumi tidak tahu harus meniup ke mana.");
      if (facing(P.EXIT[0], P.EXIT[1], 40)) return pushPearl();
      return flavour("Wuss! Debu gua beterbangan. Mutiaranya ada di kanan, dekat lubang.");
    }
    if (s.curtain < 1 && facing(P.MOUTH[0], P.MOUTH[1])) return clearWeed();
    if (s.sand < 1 && facing(P.CLAM[0], P.CLAM[1])) return blowSand();
    if (bWhere === "bubble" && facing(PB.x, PB.z)) {
      const to = along(bIdx);
      if (to !== bIdx) return blowPearl(to);
      return flavour("Gelembung mutiara bergoyang di tempat. Dorong dari sisi kiri, ke arah kubah.");
    }
    if (done.climb && !done.tickle && facing(P.TREE[0], P.TREE[1], 60)) return tickleStar();
    if (!done.climb && near(P.TREE[0], P.TREE[1], 44) && facing(P.TREE[0], P.TREE[1], 60)) {
      s.giggle = 0.5;
      tween(1, (k) => (s.giggle = 0.5 * (1 - k)), ease.out);
      giggle();
      return flavour("Bintang laut di puncak tertawa geli... tapi memeluk mutiaranya makin erat. Tidak ada yang berjaga di dekatnya.");
    }
    if (facing(P.PUFFER[0], P.PUFFER[1], 50)) {
      s.puff = 1;
      tween(2.4, (k) => (s.puff = 1 - k), ease.in);
      blub(2);
      return flavour("Ikan buntal kaget dan menggembung seperti bola berduri! Lucu, tapi dia tidak menyembunyikan apa-apa.");
    }
    if (bWhere === "tangle" && facing(PB.x, PB.z, 40)) return flavour("Mutiaranya terlalu berat, cuma bergeser sedikit di rumput laut kusut.");
    if (!awake() && near(biscuit.x, biscuit.y, 30)) return flavour("Bulu Biscuit berkibar... dia menggaruk telinga, lalu tidur lagi. Zzz.");
    if (turtleAt === "home" && facing(T.x, T.z, 50)) return flavour("Penyu laut makin masuk ke cangkangnya. Angin membuatnya malu-malu.");
  }

  function onBubble() {
    if (turtleAt === "dock" && !done.saddle && near(T.x, T.z, 44)) return saddleUp();
    if (bWhere === "tangle" && near(PB.x, PB.z, 40)) return floatPearl();
    if (turtleAt === "home" && near(T.x, T.z, 40)) return flavour("Gelembung memantul di cangkang penyu yang tertutup. Pop! Dia masih malu.");
    if (near(biscuit.x, biscuit.y, 30)) return flavour(awake() ? "Biscuit menepuk gelembung dengan cakarnya. Pop! Dia lebih suka berjalan di tempat kering." : "Gelembung meletus di hidung Biscuit. Pop! Dia mendengkur lagi.");
    if (near(P.PUFFER[0], P.PUFFER[1], 40)) {
      s.puff = 1;
      tween(2.4, (k) => (s.puff = 1 - k), ease.in);
      return flavour("Ikan buntal masuk ke gelembung, menggembung... lalu pop! Dia berenang pergi sambil cemberut.");
    }
    if (near(P.CLAM[0], P.CLAM[1], 30)) return flavour("Gelembung menempel di kerang raksasa. Kerang itu terlalu berat untuk melayang.");
    if (near(pebble.x, pebble.y, 26)) return flavour("Pebble tertawa dan meletuskan gelembungnya. 'Aku di dalam kubah saja, sudah kering!'");
    if (inGrotto()) return flavour("Gelembungnya terlalu besar untuk gua sekecil ini. Pop!");
  }

  function onGrow() {
    if (!done.coral && near(P.TREE[0], P.TREE[1], 42)) return growCoral();
    if (done.coral && near(P.TREE[0], P.TREE[1], 42)) return flavour("Cabang karang sudah seperti tangga. Kuat dan berwarna-warni!");
    if (s.curtain < 1 && near(P.MOUTH[0], P.MOUTH[1], 36)) return flavour("Rumput laut di pintu istana malah tumbuh makin lebat! Hmm... itu tidak membantu.");
    if (near(T.x, T.z, 36)) return flavour("Rumput laut segar tumbuh di dekat penyu. Nyam! Penyu mengunyahnya dengan senang.");
    if (near(P.SPONGE0[0], P.SPONGE0[1], 24)) return flavour("Bantal sponsnya mengembang sedikit, lalu kembali seperti semula.");
    flavour("Rumput laut kecil bergoyang dan tumbuh sedikit... tapi tidak terjadi apa-apa.");
  }

  function onShrink() {
    if (!lumi.small) return;
    if (s.curtain < 1 && near(P.MOUTH[0], P.MOUTH[1], 36)) return flavour("Lumi jadi mungil! Tapi pintu terowongannya masih tertutup rumput laut.");
    if (s.curtain >= 1 && near(P.MOUTH[0], P.MOUTH[1], 40) && !done.tunnel) return flavour("Lumi jadi mungil! Sekarang terbang masuk ke terowongan.");
    if (!world.inDome(lumi.x, lumi.y)) return flavour("Lumi jadi mungil sekali! Ikan-ikan kecil kelihatan seperti paus raksasa.");
    flavour("Lumi jadi mungil! Butiran pasir kelihatan seperti batu besar.");
  }

  function onCat() {
    if (!awake()) return flavour("Biscuit tidur pulas di bantal spons. Zzz... Kumisnya bergerak-gerak, seperti sedang bermimpi tentang ikan.");
    if (catAt === "clam" && done.sand && !done.clam) return openClam();
    if (catAt === "clam") return flavour("Biscuit duduk di dalam gelembung besar, menjauhi air. 'Meong!'");
    if (catAt !== "bed") return;
    if (done.saddle && !done.board && atDock()) return board();
    if (done.coral && !done.climb) return climbTree();
    if (atDock() && !done.saddle) return wetPaw();
    if (turtleAt === "home" && !done.turtle) return flavour("Biscuit menatap laut di luar kubah. 'Meong... terlalu basah untuk kakiku.'");
    biscuit.act?.("purr");
    return flavour("Biscuit mendengkur. Dia siap membantu kalau ada yang perlu dipanjat atau diduduki.");
  }

  function onPebble() {
    if (away && catAt === "clam" && done.sand && !done.clam) return openClam();
    if (away) return flavour("Pebble melambai dari dalam gelembung. 'Aku kering!'");
    if (bWhere === "port") return catchPearl();
    if (done.saddle && !done.board && atDock() && awake() && catAt === "bed") return board();
    if (done.coral && !done.climb && awake() && catAt === "bed") return climbTree();
    if (done.coral && !done.climb) return flavour("Pebble menatap pohon karang. 'Aku bisa menjaga di bawah, tapi siapa yang memanjat?'");
    if (atDock() && !done.saddle) return flavour("Pebble mengintip penyu dari pintu kubah. 'Aku tidak bisa bernapas di air, Lumi!'");
    return flavour(allPearls() ? "Pebble melompat senang. 'Mahkota Karang sudah lengkap!'" : "Pebble siap membantu! Dia bisa mendorong, menangkap, dan membawa benda kecil.");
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
      case "turtle":
        if (turtleAt === "home") return flavour("Penyu laut bersembunyi di dalam cangkangnya. Dia pemalu sekali...");
        if (done.saddle && !done.board && atDock() && awake() && catAt === "bed") return board();
        if (atDock() && !done.saddle) return flavour("Penyu menunggu dengan sabar di depan pintu kubah. Punggungnya lebar dan datar.");
        if (catAt === "clam" && done.sand && !done.clam) return openClam();
        return flavour("Penyu laut mengedipkan matanya dengan ramah.");
      case "clam":
      case "seesaw":
        if (s.sand < 1) return flavour("Gundukan pasir yang besar. Ada sesuatu yang berkilau di bawahnya...");
        if (catAt === "clam" && !done.clam) return openClam();
        if (done.clam) return flavour("Kerang raksasa tersenyum dengan mulut terbuka. Terima kasih sudah dibangunkan!");
        return flavour(tag === "clam" ? "Kerang raksasa menutup rapat. Lumi terlalu ringan untuk mengungkitnya." : "Papan jungkat. Kalau ada yang berat duduk di ujungnya, ujung lainnya terangkat!");
      case "crown":
        if (done.shells) return flavour("Mutiara Induk mengantuk. Dia rindu sinar yang terang...");
        if (allPearls()) return flavour("Tiga mutiara sudah di Mahkota Karang. Lima kerang di depannya seperti menunggu sesuatu...");
        return flavour(`Mahkota Karang punya tiga mangkuk mutiara. Baru terisi ${filled() > 2.5 ? 3 : Math.round(filled())}.`);
      case "tree":
      case "sponge":
        if (done.coral && !done.climb && awake() && catAt === "bed") return climbTree();
        if (!done.coral) return flavour(tag === "tree" ? "Pohon karang ini licin sekali. Tidak ada pijakan untuk memanjat." : "Bantal spons yang empuk. Enak untuk mendarat!");
        if (done.climb && !done.tickle) return flavour("Bintang laut memeluk mutiaranya erat-erat. Kelihatannya dia gampang geli...");
        if (done.coral && !awake()) return flavour("Tangga karang sudah jadi. Siapa yang pandai melompat? Dia masih tidur...");
        return flavour("Pohon karang bercabang warna-warni. Cantik!");
      case "tunnel":
        if (s.curtain < 1) return flavour("Rumput laut menari-nari menutupi pintu mungil istana karang.");
        if (!done.tunnel) return flavour("Terowongannya kecil sekali! Lumi tidak muat kalau sebesar ini.");
        return flavour("Terowongan kecil menuju gua di dalam istana karang.");
      case "pearl":
        if (bWhere === "grotto") return flavour(s.reveal >= 1 ? "Mutiara biru terjepit dekat lubang kanan gua." : "Ada kilau samar di dalam gua...");
        if (bWhere === "tangle") return flavour("Mutiara biru tersangkut di rumput laut kusut. Berat sekali untuk diangkat Lumi.");
        if (bWhere === "bubble") return flavour("Mutiara biru melayang di dalam gelembung, menunggu dorongan.");
        if (bWhere === "port") return away ? flavour("Gelembung mutiara menempel di jendela kubah. Pebble masih di luar bersama penyu.") : catchPearl();
        return;
      case "port":
        if (bWhere === "port") return away ? flavour("Pebble masih di luar bersama penyu. Nanti dia bisa menangkap mutiaranya.") : catchPearl();
        return flavour("Jendela bundar di dinding kubah. Benda yang menempel di sini bisa masuk ke dalam.");
      case "puffer":
        s.puff = 1;
        tween(2, (k) => (s.puff = 1 - k), ease.in);
        blub(2);
        return flavour("Blub! Ikan buntal menggembung karena kaget, lalu mengempis lagi. Hihi!");
      case "smallclam":
        return flavour("Kerang kecil merah muda menutup rapat. Kedengarannya ada yang bersenandung di dalamnya...");
      case "chest":
        tween(0.6, (k) => (s.chestOpen = k), ease.out).then(() => wait(2)).then(() => tween(0.6, (k) => (s.chestOpen = 1 - k), ease.in));
        creak();
        return flavour("Peti harta bajak laut! Isinya... cuma kaus kaki tua yang bolong. Hihi! Tidak ada mutiara.");
      default:
        if (tag.startsWith("shell")) return pressShell(Number(tag.slice(5)));
    }
  }

  function spot(target) {
    switch (target) {
      case "biscuit": return { x: biscuit.x, y: biscuit.y + 4 };
      case "pebble": return { x: pebble.x, y: pebble.y };
      case "turtle": return { x: T.x, y: T.z + 8 };
      case "clam": return { x: P.CLAM[0], y: P.CLAM[1] + 16 };
      case "tunnel": return { x: P.MOUTH[0], y: P.MOUTH[1] + 8 };
      case "grotto": return { x: P.GROTTO[0] + 2, y: P.GROTTO[1] };
      case "pearl": return bWhere === "bubble" ? { x: PB.x - 16, y: PB.z } : { x: PB.x, y: PB.z + 6 };
      case "tree": return { x: P.TREE[0] + 6, y: P.TREE[1] + 14 };
      case "crown": return { x: P.CROWN[0], y: P.CROWN[1] + 16 };
      case "shells": {
        const i = PATTERN[Math.min(seq, PATTERN.length - 1)];
        return { x: P.SHELLS[i][0], y: P.SHELLS[i][1] + 2 };
      }
    }
    return null;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    if (target === "shells" && skill === "song") {
      const p = { x: P.SHELLS[2][0], y: P.SHELLS[2][1] + 8 };
      return dist(p.x, p.y) < 30 ? ui.skillButton?.("song") ?? p : p;
    }
    const p = spot(target);
    if (!p) return null;
    let close = dist(p.x, p.y) < 26;
    if (target === "grotto") close = inGrotto();
    if (skill === "shrink") {
      if (lumi.small) return spot("grotto");
      close = dist(p.x, p.y) < 30;
    }
    if (skill && close) return ui.skillButton?.(skill) ?? (skill === "glow" ? ui.glowButton : null) ?? p;
    return p;
  }

  function hint(step, tier) {
    if (step === "shells" && tier >= 2) {
      const left = PATTERN.slice(seq).map((i) => NOTE_NAMES[i]);
      if (!heard) return null;
      return `Tekan Aksi di kerang: ${left.join(", ")}.`;
    }
    return null;
  }

  function update(dt) {
    clock += dt;
    syncRide();
    biscuit.height = ride ? T.alt + 10 : catLift;
    if (pebbleHas >= 0) {
      const p = s.pearls[pebbleHas], m = pebble.move;
      if (m) {
        const dx = m.to.x - m.from.x, dz = m.to.y - m.from.y, d = Math.hypot(dx, dz);
        if (d > 0.5) {
          pdx = dx / d;
          pdz = dz / d;
        }
      }
      p.x = pebble.x + pdx * 4.5;
      p.y = 2.2;
      p.z = pebble.y + pdz * 4.5;
      p.show = 1;
    }
    if (acting || api.step === "done") return;
    if (!done.tunnel && s.curtain >= 1 && inGrotto()) enterGrotto();
    if (!lumi.glowing) return;
    if (!awake() && dist(biscuit.x, biscuit.y) < 30) wakeCat();
    else if (done.tunnel && !done.dark && inGrotto()) revealGrotto();
    else if (done.shells && !done.light && dist(P.CROWN[0], P.CROWN[1]) < 30) finale();
  }

  return { first: "wake", steps: STEPS, vague: true, onAction, goalPoint, hint, update };
}
