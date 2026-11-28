import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { bellNote, bigBell, clunk, ratchet, creak, coo, flutter, kukuk, pop, blub, whoosh, sprout, boing, sparkle } from "./sfx.js";
import { GEARS, GEAR_Z, PIT, LIFT, TREAD, LEVER, VINEPOT, PEND, HALL, BELLS, TUNE, CLOCK, TINY, P, SYMBOLS, HAND_GOAL, BELL_NAMES, inTiny } from "./layout.js";

const STEPS = {
  wake: {
    goal: "gust:yarn",
    hint: "Menara Jam berhenti berdetak, dan burung kukuk tidak bisa keluar menyanyikan lagu senja. Kita butuh semua teman! Tapi ada yang masih tidur pulas... dan di atasnya ada sesuatu yang bulat dan suka menggelinding.",
    hint2: "Ada bola benang di rak di atas bantal Biscuit. Kalau ada yang mendorongnya tanpa menyentuh, bolanya pasti jatuh...",
    hint3: "Terbang ke rak di dekat Biscuit, menghadap bola benang, lalu pakai Tiup.",
  },
  birds: {
    goal: "pendulum",
    hint: "Bandul besar diam saja. Ada tamu-tamu kecil yang bersantai di atasnya... mereka berat juga, lho.",
    hint2: "Burung merpati duduk di bandul besar. Teman yang suka mengejar burung bisa mengusir mereka dengan lembut...",
    hint3: "Terbang ke bandul besar, lalu tekan Aksi. Biscuit akan mengusir merpati.",
  },
  pendulum: {
    goal: "gust:pendulum",
    hint: "Bandul itu seperti ayunan. Ayunan tidak bergerak sendiri... dan dorongannya harus pas waktunya.",
    hint2: "Bandul besar perlu didorong berkali-kali. Tunggu bulatannya berkilau, lalu beri dia sesuatu yang kencang tapi tidak kelihatan...",
    hint3: "Hadap ke bandul besar. Setiap kali bulatan bandul bersinar emas, pakai Tiup. Tiga kali!",
  },
  platform: {
    goal: "platform",
    hint: "Bandulnya berayun, dan papan kuningan naik-turun mengikuti iramanya. Di rak tinggi ada yang berkilau...",
    hint2: "Roda gigi kecil ada di rak tinggi dekat papan naik-turun. Teman kecil yang lincah bisa naik papan itu... kalau waktunya tepat.",
    hint3: "Terbang ke papan naik-turun. Tekan Aksi saat papannya di bawah dan lampunya hijau. Pebble akan naik dan mengambil roda gigi kecil.",
  },
  smallGear: {
    goal: "gear4",
    hint: "Pebble memegang roda gigi kecil. Tempatnya tinggi di dinding... terlalu tinggi untuk kaki pendek.",
    hint2: "Roda gigi kecil cocok di poros paling kanan, dekat menara. Pebble butuh teman yang tinggi dan pandai melompat.",
    hint3: "Terbang ke poros kosong paling kanan di dinding roda gigi, lalu tekan Aksi. Pebble naik ke punggung Biscuit untuk memasangnya.",
  },
  pitGear: {
    goal: "bubble:bigGear",
    hint: "Di lubang yang dalam ada sesuatu yang besar dan bulat. Terlalu berat untuk diangkat... kecuali kalau dia jadi ringan.",
    hint2: "Roda gigi besar ada di dasar lubang. Sesuatu yang bulat, bening, dan ringan bisa mengangkatnya...",
    hint3: "Terbang ke lubang roda gigi, lalu pakai Gelembung.",
  },
  pitBlow: {
    goal: "gust:bigGear",
    hint: "Gelembungnya naik, tapi pelan-pelan turun lagi! Yang ringan bisa pergi ke mana saja... asal ada yang mendorong.",
    hint2: "Gelembung roda gigi harus digeser keluar dari atas lubang, cepat sebelum turun. Dorong dengan sesuatu yang tidak kelihatan...",
    hint3: "Hadap ke gelembung roda gigi, lalu pakai Tiup sebelum gelembungnya turun lagi.",
  },
  rollGear: {
    goal: "bigGear",
    hint: "Roda gigi besar sudah keluar! Terlalu berat untuk satu teman... tapi dua teman, mungkin bisa.",
    hint2: "Roda gigi besar harus dibawa ke poros paling kiri. Satu teman mendorong dari belakang, satu lagi tinggi dan bisa meraih.",
    hint3: "Terbang ke roda gigi besar, lalu tekan Aksi. Pebble menggelindingkannya, lalu Biscuit memasangnya di poros paling kiri.",
  },
  shrink: {
    goal: "shrink:tiny",
    hint: "Di samping menara ada rumah yang mungil sekali. Celah pagarnya sempit... hanya untuk tamu yang sangat kecil.",
    hint2: "Rumah mungil itu terlalu kecil untuk Lumi. Andai Lumi bisa jadi sebesar semut...",
    hint3: "Pakai Mengecil, lalu terbang masuk lewat celah pagar rumah mungil.",
  },
  clue: {
    goal: "glow:board",
    hint: "Di dalam rumah mungil gelap sekali. Ada gambar di dinding... tapi mata tidak bisa melihatnya.",
    hint2: "Ada papan gambar di dinding belakang rumah mungil. Papan itu menunggu sedikit sinar...",
    hint3: "Di dalam rumah mungil, nyalakan Cahaya.",
  },
  key: {
    goal: "key",
    hint: "Gambar jam kecil itu menunjukkan waktu yang benar! Dan ada yang berkilau di meja mungil...",
    hint2: "Di meja mungil ada kunci jam. Kenop di bawah jam besar butuh kunci itu.",
    hint3: "Tekan Aksi di kunci kecil di atas meja, di dalam rumah mungil.",
  },
  belt: {
    goal: "grow:vinepot",
    hint: "Roda lari Pebble tidak tersambung ke roda gigi. Talinya putus... tapi ada pot kecil yang penuh tunas di dekatnya.",
    hint2: "Pot tunas di dekat roda lari bisa jadi tali baru. Tanamannya cuma perlu jadi panjang sekali...",
    hint3: "Terbang ke pot tunas di antara roda lari dan dinding roda gigi, lalu pakai Tumbuh.",
  },
  mesh: {
    goal: "gearNext",
    hint: "Semua roda gigi sudah ada, tapi mereka belum saling menggigit. Seperti antre, harus mulai dari depan...",
    hint2: "Dorong roda gigi masuk satu per satu. Mulai dari yang paling dekat roda lari...",
    hint3: "Tekan Aksi di roda gigi secara berurutan: yang paling besar di kiri dulu, lalu ke kanan satu per satu.",
  },
  wind: {
    goal: "lever",
    hint: "Mesinnya siap! Tapi roda lari terkunci rem yang berat. Satu teman yang berat, satu teman yang cepat...",
    hint2: "Tuas rem di samping roda lari perlu ditekan oleh yang berat, sementara yang kecil berlari di dalam roda.",
    hint3: "Terbang ke tuas rem, lalu tekan Aksi. Biscuit duduk di tuas, dan Pebble berlari di roda lari.",
  },
  hour: {
    goal: "hourKnob",
    hint: "Ingat gambar jam di rumah mungil? Jarum yang pendek punya tempat favorit...",
    hint2: "Kenop kiri di bawah jam memutar jarum pendek. Gambar di rumah mungil tahu jawabannya.",
    hint3: "Tekan Aksi di kenop kiri sampai jarum pendek menunjuk ke Bulan.",
  },
  minute: {
    goal: "minuteKnob",
    hint: "Jarum pendek sudah benar. Jarum yang panjang juga punya tempat favorit...",
    hint2: "Kenop kanan di bawah jam memutar jarum panjang. Gambar di rumah mungil tahu jawabannya.",
    hint3: "Tekan Aksi di kenop kanan sampai jarum panjang menunjuk ke Bintang.",
  },
  listen: {
    goal: "song:bells",
    hint: "Jam sudah berdetak dan waktunya pas, tapi pintu kukuk masih terkunci. Kuncinya bukan dari besi... kunci itu mendengarkan.",
    hint2: "Lonceng-lonceng di depan menara tahu lagu pembuka pintu. Mereka mau menjawab kalau ada yang ikut bermusik...",
    hint3: "Terbang ke lonceng-lonceng, lalu pakai Nyanyi. Dengarkan lagu loncengnya baik-baik.",
  },
  play: {
    goal: "bellNext",
    hint: "Lonceng sudah bernyanyi. Sekarang giliran Lumi mengulang lagunya, nada demi nada.",
    hint2: "Bunyikan lonceng dengan urutan yang sama seperti tadi. Lupa? Bernyanyilah lagi di dekat lonceng.",
    hint3: "Tekan Aksi di lonceng berurutan: kuning, biru, merah, hijau, lalu kuning lagi.",
  },
  cuckoo: {
    goal: "song:cuckoo",
    hint: "Pintu kecil di atas jam terbuka sedikit... ada yang malu-malu mengintip. Dia suka teman yang bermusik.",
    hint2: "Burung kukuk menunggu di balik pintu di atas jam. Ajak dia bermusik bersama...",
    hint3: "Terbang ke depan jam besar, lalu pakai Nyanyi.",
  },
};

const BRANCH = { A: ["birds", "pendulum", "platform", "smallGear"], B: ["pitGear", "pitBlow", "rollGear"], C: ["shrink", "clue", "key"] };
const FINAL = ["belt", "mesh", "wind", "hour", "minute", "listen", "play", "cuckoo"];
const NEEDS_CAT = ["birds", "smallGear", "rollGear", "wind"];
const HOME = { cat: P.CUSHION, y: 100, stops: [52, 92, 66, 112] };
const BELL_MID = { x: (BELLS.xs[0] + BELLS.xs[3]) / 2, y: BELLS.z + 10 };

export default function menaraJam({ world, lumi, pebble, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx;
  let focus = "A", acting = false, entered = false, heard = false, seq = 0, unlocked = false, onLift = false, inWheel = false, sinking = false, lastSay = -99, clockT = 0;

  biscuit.scripted = true;
  if (biscuit.mode !== "sleep") biscuit.sleep?.();
  biscuit.mode = "sleep";
  biscuit.height = 0;
  pebble.scripted = false;
  pebble.lift = 0;
  pebble.stops = HOME.stops.slice();

  const awake = () => biscuit.mode === "awake" || s.catUp;
  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const handsOk = () => s.hand.hour === HAND_GOAL.hour && s.hand.minute === HAND_GOAL.minute;

  const done = {
    birds: () => s.birds >= 1, pendulum: () => s.pend.latched, platform: () => s.small.where !== "shelf", smallGear: () => s.placed[3],
    pitGear: () => s.big.where !== "pit", pitBlow: () => s.big.where !== "pit" && s.big.where !== "bubble", rollGear: () => s.placed[0],
    shrink: () => entered, clue: () => s.reveal >= 1, key: () => s.key !== "table",
    belt: () => s.belt >= 1, mesh: () => s.meshed >= 4, wind: () => s.run >= 1,
    hour: () => s.hand.hour === HAND_GOAL.hour, minute: () => s.hand.minute === HAND_GOAL.minute,
    listen: () => heard, play: () => unlocked, cuckoo: () => false,
  };

  function next() {
    if (!awake()) {
      const order = [focus, ...["A", "B", "C"].filter((b) => b !== focus)];
      for (const b of order) for (const k of BRANCH[b]) if (!done[k]()) return NEEDS_CAT.includes(k) ? "wake" : k;
    }
    const order = [focus, ...["A", "B", "C"].filter((b) => b !== focus)];
    for (const b of order) for (const k of BRANCH[b]) if (!done[k]()) return k;
    for (const k of FINAL) if (!done[k]()) return k;
    return "cuckoo";
  }

  function advance(branch = focus, delay = 0) {
    focus = branch;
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

  async function until(fn, max = 20) {
    for (let t = 0; t < max && !fn(); t += 0.05) await wait(0.05);
  }

  function talk(line, sec = 6) {
    say(line, sec);
  }

  function detour(from, x, y) {
    const dx = x - from.x, dy = y - from.y, L2 = dx * dx + dy * dy || 1;
    const u = Math.max(0, Math.min(1, ((PIT.x - from.x) * dx + (PIT.z - from.y) * dy) / L2));
    const px = from.x + dx * u - PIT.x, py = from.y + dy * u - PIT.z, R = PIT.r + 7;
    if (Math.hypot(px, py) > R || Math.hypot(from.x - PIT.x, from.y - PIT.z) < R || Math.hypot(x - PIT.x, y - PIT.z) < R) return null;
    const l = Math.hypot(px, py) || 1, k = (R + 4) / l;
    return { x: PIT.x + px * k, y: PIT.z + py * k };
  }

  async function catGo(x, y, o = {}) {
    const w = o.hop ? null : detour(biscuit, x, y);
    if (w) await biscuit.go(w, { speed: 58, ...o });
    await biscuit.go({ x, y }, { speed: 58, ...o });
  }

  async function catHome() {
    biscuit.sitting = false;
    biscuit.height = 0;
    await catGo(HOME.cat[0], HOME.cat[1] - 2);
    biscuit.act?.("purr");
  }

  async function peb(x, y, o = {}) {
    pebble.scripted = true;
    const w = o.hop ? null : detour(pebble, x, y);
    if (w) await pebble.go(w, { speed: 50, ...o });
    await pebble.go({ x, y }, { speed: 50, ...o });
  }

  function wander() {
    if (api.step === "done") return;
    pebble.lift = 0;
    pebble.stops = HOME.stops.slice();
    pebble.scripted = false;
  }

  async function pebHome() {
    await peb(Math.min(140, Math.max(44, pebble.x)), HOME.y);
    wander();
  }

  const facing = (x, z, range = 72) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 22) return true;
    const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (z - lumi.y) * f.y) / (d * fl) > 0.2;
  };

  const wakeCat = () => act(async () => {
    const Y = s.yarn, x0 = Y.x, z0 = Y.z;
    whoosh();
    await tween(0.4, (k) => (Y.x = x0 + k * 3), ease.out);
    await tween(0.5, (k) => {
      Y.y = P.YARN[2] * (1 - k) + 3.2 * k + Math.sin(k * Math.PI) * 3;
      Y.z = z0 + k * 6;
      Y.roll = k * 3;
    }, ease.in);
    boing();
    await tween(0.9, (k) => {
      Y.x = x0 + 3 + k * 9;
      Y.z = z0 + 6 + k * 8;
      Y.y = 3.2 + Math.abs(Math.sin(k * Math.PI * 2)) * 2.5 * (1 - k);
      Y.roll = 3 + k * 6;
    }, ease.out);
    Y.where = "floor";
    talk("Bola benang memantul ke hidung Biscuit... Dia bangun!", 4);
    await biscuit.wake?.();
    biscuit.mode = "awake";
    s.catUp = true;
    biscuit.face = 1;
    await biscuit.act?.("pounce");
    tween(0.6, (k) => { Y.x = x0 + 12 + k * 5; Y.roll = 9 + k * 3; }, ease.out);
    bloop();
    await biscuit.act?.("purr", 1.4);
    talk("Biscuit siap membantu! Dia besar, berat, dan pandai melompat.", 5);
    advance("A", 2.5);
  });

  const shooBirds = () => act(async () => {
    lumi.flyTo({ x: PEND.x - 24, y: HALL.z + 30 });
    talk("Ayo, Biscuit! Ajak merpati pindah dengan lembut.", 4);
    await catGo(PEND.x - 6, HALL.z + 12);
    biscuit.face = 1;
    await biscuit.act?.("look");
    await biscuit.act?.("pounce");
    flutter();
    coo();
    await tween(2.2, (k) => (s.birds = k), ease.inOut);
    s.birds = 1;
    talk("Merpati-merpati terbang ke atap. Biscuit cuma ingin bermain, kok! Bandulnya bebas sekarang.", 5);
    catHome();
    advance("A", 1);
  });

  function pushPendulum() {
    const p = s.pend;
    if (p.latched) return talk("Bandulnya sudah berayun dengan irama yang pas. Tik... tok...");
    if (s.birds < 1) return talk("Wusss! Merpati-merpati berpegangan erat. Bandulnya terlalu berat dengan mereka di atasnya.");
    if (!world.pendWindow()) {
      p.kick = 0.4;
      return talk("Wusss... dorongannya kurang pas. Tunggu bulatan bandul bersinar dulu, ya.", 4);
    }
    whoosh();
    p.idle = 0;
    p.kick = 1;
    p.amp = Math.min(0.4, p.amp + 0.13);
    if (p.amp >= 0.36) {
      p.latched = true;
      clunk();
      wait(0.3).then(chime);
      talk("Bandulnya berayun dengan irama yang pas! Tik... tok... Papan kuningan mulai naik-turun.", 5);
      return advance("A", 2.5);
    }
    talk(p.amp > 0.2 ? "Hebat! Bandulnya berayun lebih tinggi. Sekali lagi!" : "Bagus! Bandulnya mulai berayun. Tunggu kilaunya lagi...", 4);
  }

  const callPebbleToLift = () => act(async () => {
    talk("Pebble lari ke papan naik-turun. Tekan Aksi lagi saat lampunya hijau!", 5);
    await peb(LIFT.x - 14, LIFT.z + 6);
  });

  const rideLift = () => act(async () => {
    lumi.flyTo({ x: LIFT.x - 26, y: LIFT.z + 20 });
    await until(() => world.liftDown(), 3);
    pebble.scripted = true;
    boing();
    await pebble.go({ x: LIFT.x, y: LIFT.z }, { hop: 6 });
    onLift = true;
    talk("Hop! Pebble naik papan. Pegangan yang erat!", 4);
    await until(() => s.lift.y >= LIFT.top - 0.2, 10);
    await wait(0.4);
    const sm = s.small, y0 = sm.y, z0 = sm.z;
    ratchet(3, 0.08);
    await tween(0.6, (k) => {
      sm.z = z0 + (LIFT.z - z0) * k;
      sm.y = y0 + (LIFT.top + 14 - y0) * k;
    }, ease.inOut);
    sm.where = "pebble";
    sparkle(3);
    await until(() => world.liftDown(), 10);
    onLift = false;
    pebble.lift = 0;
    await pebble.go({ x: LIFT.x - 14, y: LIFT.z + 10 }, { hop: 6 });
    talk("Pebble dapat roda gigi kecil! Tapi porosnya tinggi sekali di dinding...", 5);
    await peb(P.CRATE[0] + 10, P.CRATE[1] + 18);
    advance("A");
  });

  const placeSmall = () => act(async () => {
    lumi.flyTo({ x: P.CRATE[0] + 14, y: P.CRATE[1] + 30 });
    talk("Pebble naik ke punggung Biscuit. Satu, dua, hop!", 4);
    await Promise.all([catGo(P.CRATE[0], P.CRATE[1] + 16), peb(P.CRATE[0] + 8, P.CRATE[1] + 16)]);
    await peb(P.CRATE[0] + 1, P.CRATE[1] + 16, { hop: 6 });
    pebble.riding = biscuit;
    biscuit.face = -1;
    tween(0.6, (k) => (biscuit.height = 8 * k), ease.out);
    await biscuit.go({ x: P.CRATE[0], y: P.CRATE[1] + 1 }, { hop: 10 });
    biscuit.height = 8;
    await biscuit.act?.("stretch", 1.2);
    const sm = s.small, g = GEARS[3], x0 = sm.x, y0 = sm.y, z0 = sm.z;
    await tween(0.8, (k) => {
      sm.x = x0 + (g.x - x0) * k;
      sm.y = y0 + (g.y - y0) * k;
      sm.z = z0 + (GEAR_Z + 3.5 - z0) * k;
    }, ease.inOut);
    sm.where = "wall";
    s.placed[3] = true;
    s.gearIn[3] = 0;
    s.wob[3] = 1;
    clunk();
    talk("Roda gigi kecil terpasang di poros paling kanan! Tapi belum menggigit teman-temannya.", 5);
    tween(0.6, (k) => (biscuit.height = 8 * (1 - k)), ease.in);
    await biscuit.go({ x: P.CRATE[0] + 6, y: P.CRATE[1] + 16 }, { hop: 8 });
    biscuit.height = 0;
    pebble.riding = null;
    pebble.x = P.CRATE[0] + 12;
    pebble.y = P.CRATE[1] + 18;
    pebHome();
    catHome();
    advance("A", 1.5);
  });

  const liftBig = () => act(async () => {
    const B = s.big, b = s.bub;
    blub();
    b.x = PIT.x;
    b.z = PIT.z;
    b.y = B.y;
    await tween(0.6, (k) => (b.on = k), ease.out);
    B.where = "bubble";
    const y0 = B.y;
    await tween(2, (k) => {
      B.y = y0 + (20 - y0) * k;
      B.spin = k * 1.2;
      b.y = B.y;
    }, ease.inOut);
    b.t = 13;
    talk("Roda gigi besar melayang di dalam gelembung! Tapi gelembungnya pelan-pelan turun...", 5);
    advance("B");
  });

  const sinkBack = () => act(async () => {
    sinking = true;
    const B = s.big, b = s.bub, y0 = B.y;
    await tween(1.4, (k) => {
      B.y = y0 + (-PIT.d + 1.5 - y0) * k;
      b.y = B.y;
      b.on = 1 - k * 0.6;
    }, ease.in);
    pop();
    b.on = 0;
    B.where = "pit";
    B.y = -PIT.d + 1.5;
    sinking = false;
    talk("Ups! Gelembungnya turun lagi ke dalam lubang. Tidak apa-apa, coba lagi!", 5);
    focus = "B";
    goTo(next());
  });

  const blowBig = () => act(async () => {
    const B = s.big, b = s.bub, x0 = B.x, z0 = B.z, y0 = B.y;
    whoosh();
    await tween(1.8, (k) => {
      B.x = x0 + (P.LAND[0] - x0) * k;
      B.z = z0 + (P.LAND[1] - z0) * k;
      B.y = y0 + (9 - y0) * k + Math.sin(k * Math.PI) * 3;
      B.spin = 1.2 + k * 2;
      b.x = B.x;
      b.z = B.z;
      b.y = B.y;
    }, ease.inOut);
    pop();
    for (let i = 0; i < 16; i++) fx.spark.emit(B.x + (Math.random() - 0.5) * 20, B.y + (Math.random() - 0.5) * 14, B.z + (Math.random() - 0.5) * 20, (Math.random() - 0.5) * 20, 6, (Math.random() - 0.5) * 20, 0.6, 0.8, 0xe8f6ff);
    b.on = 0;
    await tween(0.35, (k) => (B.y = 9 * (1 - k) + 1.5 * k), ease.in);
    clunk();
    B.where = "floor";
    B.y = 1.5;
    talk("Pop! Roda gigi besar jatuh di lantai. Duk! Berat sekali!", 5);
    advance("B", 1);
  });

  const rollBig = () => act(async () => {
    const B = s.big;
    lumi.flyTo({ x: B.x + 20, y: B.z + 24 });
    talk("Biscuit mendirikan roda gigi, Pebble mendorong dari belakang. Ayo, bersama!", 5);
    await Promise.all([catGo(B.x + 14, B.z + 4), peb(B.x, B.z + 14)]);
    biscuit.face = -1;
    await biscuit.act?.("stretch", 1);
    await tween(0.7, (k) => {
      B.flat = 1 - k;
      B.y = 1.5 + (GEARS[0].r - 1.5) * k;
      B.spin = 3.2 * (1 - k) + (Math.PI / 2) * k;
    }, ease.out);
    clunk();
    const path = [[B.x, 40], [GEARS[0].x, 26]];
    for (const [tx, tz] of path) {
      const dx = tx - B.x, dz = tz - B.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d, OFF = 4;
      const yaw0 = B.spin, yaw1 = Math.abs(ux) > 0.5 ? 0 : Math.PI / 2;
      await peb(B.x - ux * OFF, B.z - uz * OFF + 1);
      await tween(0.3, (k) => (B.spin = yaw0 + (yaw1 - yaw0) * k), ease.inOut);
      const sx = B.x, sz = B.z;
      biscuit.go({ x: tx + 12, y: tz + 4 }, { speed: 16 });
      await pebble.go({ x: tx - ux * OFF, y: tz - uz * OFF + 1 }, {
        speed: 16, anim: "push", face: Math.abs(ux) > 0.2 ? Math.sign(ux) : null,
        carry: (x, y) => {
          B.x = x + ux * OFF;
          B.z = y - 1 + uz * OFF;
          B.roll = -Math.hypot(B.x - sx, B.z - sz) / GEARS[0].r * (ux < 0 ? -1 : 1);
        },
      });
    }
    B.spin = 0;
    await catGo(GEARS[0].x + 6, 28);
    biscuit.face = -1;
    await biscuit.act?.("stretch", 1.4);
    const x0 = B.x, y0 = B.y, z0 = B.z;
    await tween(0.9, (k) => {
      B.x = x0 + (GEARS[0].x - x0) * k;
      B.y = y0 + (GEARS[0].y - y0) * k;
      B.z = z0 + (GEAR_Z + 3.5 - z0) * k;
    }, ease.inOut);
    B.where = "wall";
    s.placed[0] = true;
    s.gearIn[0] = 0;
    s.wob[0] = 1;
    clunk();
    sparkle(4);
    talk("Roda gigi besar terpasang di poros paling kiri! Kalian tim yang hebat!", 5);
    pebHome();
    catHome();
    advance("B", 1.5);
  });

  const enterTiny = () => {
    entered = true;
    talk("Lumi masuk ke rumah mungil! Wah, gelap sekali di sini...", 5);
    advance("C", 0.5);
  };

  const reveal = () => act(async () => {
    sparkle(5);
    await tween(1.6, (k) => (s.reveal = k), ease.inOut);
    s.reveal = 1;
    chime();
    talk("Ada gambar jam kecil! Jarum pendek menunjuk ke Bulan, jarum panjang menunjuk ke Bintang. Ingat, ya!", 8);
    advance("C", 3.5);
  });

  const growBelt = () => act(async () => {
    sprout();
    await tween(2.8, (k) => (s.belt = k), ease.out);
    s.belt = 1;
    sparkle(3);
    talk("Tanaman merambat tumbuh melingkar, jadi tali baru antara roda lari dan roda gigi besar!", 5);
    advance(focus, 1);
  });

  function tryMesh(i) {
    if (!s.placed[i]) {
      if (i === 0) {
        if (s.big.where === "floor") return awake() ? rollBig() : talk("Roda gigi besarnya berat sekali. Butuh dua teman: satu mendorong, satu yang tinggi untuk memasang.");
        return talk("Poros besar ini kosong. Roda gigi besarnya... mungkin terjatuh ke suatu tempat yang dalam.");
      }
      if (s.small.where === "pebble") return awake() ? placeSmall() : talk("Porosnya terlalu tinggi untuk Pebble. Dia butuh teman yang tinggi dan pandai melompat.");
      return talk("Poros kecil paling kanan ini kosong. Ada roda gigi kecil yang berkilau di tempat tinggi...");
    }
    if (i < s.meshed) return talk("Roda gigi ini sudah menggigit temannya. Krek!");
    if (i > s.meshed) {
      s.wob[i] = 1;
      ratchet(4, 0.05);
      tween(0.35, (k) => (s.gearIn[i] = 0.6 * k), ease.out).then(() => tween(0.5, (k) => (s.gearIn[i] = 0.6 * (1 - k)), ease.in));
      return talk(!s.placed[s.meshed] ? "Roda gigi ini mau menggigit temannya di sebelah kiri... tapi porosnya masih kosong." : "Roda gigi itu berputar sendirian, lalu lepas lagi. Hmm... mesin ini mulai bergerak dari mana, ya?", 5);
    }
    return act(async () => {
      ratchet(6, 0.05);
      const a0 = s.ang;
      await tween(0.5, (k) => {
        s.gearIn[i] = k;
        s.ang = a0 + k * 0.3;
      }, ease.out);
      s.gearIn[i] = 1;
      s.meshed = i + 1;
      clunk();
      if (s.meshed >= 4) {
        chime();
        talk("Semua roda gigi saling menggigit! Krek-krek-krek!", 5);
        advance(focus, 1);
      } else talk(["Klik! Roda gigi besar masuk ke porosnya.", "Klik! Dua roda gigi saling menggigit.", "Klik! Tiga roda gigi bersambung. Satu lagi!"][i], 4);
    });
  }

  const windUp = () => act(async () => {
    lumi.flyTo({ x: LEVER.x1 + 16, y: LEVER.z + 24 });
    talk("Biscuit duduk di tuas rem yang berat... Pebble, lari di roda!", 5);
    await Promise.all([catGo(LEVER.x1 - 3, LEVER.z + 2), peb(TREAD.x + 2, TREAD.z + 12)]);
    biscuit.face = -1;
    await tween(0.3, (k) => (biscuit.height = 5 * k), ease.out);
    biscuit.sitting = true;
    biscuit.act?.("sit");
    creak();
    await tween(0.8, (k) => {
      s.lever = k;
      biscuit.height = 5 - 2.5 * k;
    }, ease.out);
    await pebble.go({ x: TREAD.x, y: TREAD.z }, { hop: 7 });
    inWheel = true;
    pebble.lift = 1;
    s.tread = 1;
    for (let i = 0; i < 8; i++) await pebble.go({ x: TREAD.x + (i & 1 ? 0.6 : -0.6), y: TREAD.z }, { speed: 4, anim: "walk", face: 1 });
    await tween(1.6, (k) => (s.run = k), ease.inOut);
    s.run = 1;
    bigBell();
    chime();
    talk("Tik... tok... tik... tok! Menara Jam berdetak lagi! Pegasnya sudah penuh.", 6);
    s.tread = 0;
    inWheel = false;
    pebble.lift = 0;
    await pebble.go({ x: TREAD.x + 2, y: TREAD.z + 12 }, { hop: 7 });
    biscuit.sitting = false;
    await biscuit.go({ x: LEVER.x1 + 6, y: LEVER.z + 8 }, { hop: 5 });
    biscuit.height = 0;
    tween(0.6, (k) => (s.lever = 1 - k), ease.in);
    pebHome();
    catHome();
    advance(focus, 2);
  });

  function windBlocked() {
    if (s.belt < 1) return "Pebble bisa berlari di roda lari... tapi rodanya tidak tersambung ke apa pun. Talinya putus!";
    if (s.meshed < 4) return "Roda-roda gigi di dinding belum saling menggigit. Mesinnya belum siap.";
    if (!s.pend.latched) return "Bandul besar belum berayun. Jam butuh irama bandul untuk berdetak.";
    if (!awake()) return "Tuas remnya berat sekali. Butuh teman yang besar dan berat untuk menahannya...";
    return null;
  }

  function turnKnob(k) {
    if (unlocked) return talk("Jarumnya sudah pas. Jangan diubah lagi, ya!");
    if (s.key === "table") return talk("Kenop kecil ini butuh kunci jam. Kunci sekecil itu... pasti disimpan di tempat yang kecil juga.");
    if (s.key === "lumi") {
      s.key = "knob";
      lumi.carrying = false;
      clunk();
      talk("Klik! Kunci jam masuk ke kenop. Sekarang kedua jarum bisa diputar.", 4);
    }
    s.hand[k] = (s.hand[k] + 1) % 4;
    ratchet(5, 0.05);
    const a0 = s.knob[k];
    tween(0.4, (u) => (s.knob[k] = a0 - u * Math.PI / 2), ease.out);
    const who = k === "hour" ? "Jarum pendek" : "Jarum panjang";
    const sym = SYMBOLS[s.hand[k]];
    if (handsOk()) {
      chime();
      talk(s.run >= 1 ? `${who} menunjuk ke ${sym}. Waktunya pas sekali! Ding!` : `${who} menunjuk ke ${sym}. Waktunya pas! Tapi jamnya belum berdetak.`, 5);
    } else talk(`${who} sekarang menunjuk ke ${sym}.`, 3);
    const n = next();
    if (n !== api.step && ["hour", "minute", "listen"].some((q) => q === n || q === api.step)) goTo(n);
  }

  const playTune = () => act(async () => {
    seq = 0;
    await wait(1.5);
    talk("Dengar! Lonceng-lonceng menjawab...", 4);
    for (let j = 0; j < TUNE.length; j++) {
      const i = TUNE[j];
      s.bellSwing[i] = 1;
      s.bellLit[i] = 1.2;
      bellNote(i);
      await wait(0.7);
    }
    await wait(0.4);
    heard = true;
    talk("Sekarang ulangi lagunya! Bunyikan lonceng dengan urutan yang sama.", 7);
    advance(focus, 1.5);
  });

  function ringBell(i) {
    s.bellSwing[i] = 1;
    s.bellLit[i] = 1;
    bellNote(i);
    if (unlocked) return talk("Ding! Lonceng " + BELL_NAMES[i] + " berbunyi riang.", 3);
    if (!heard) return talk(`Ding! Lonceng ${BELL_NAMES[i]} berbunyi nyaring. Lonceng-lonceng ini sepertinya tahu sebuah lagu...`, 4);
    if (i === TUNE[seq]) {
      seq++;
      if (seq >= TUNE.length) return act(async () => {
        await wait(0.6);
        sparkle(5);
        clunk();
        s.rattle = 1;
        await wait(0.6);
        await tween(0.8, (k) => (s.doors = 0.28 * k), ease.out);
        unlocked = true;
        await tween(0.6, (k) => (s.cuckoo = 0.2 * k), ease.out);
        kukuk();
        talk("Klik! Pintu kecil di atas jam terbuka sedikit... ada yang mengintip!", 6);
        advance(focus, 2);
      });
      return;
    }
    seq = 0;
    for (let j = 0; j < 4; j++) s.bellSwing[j] = 0.5;
    return talk("Ups, nadanya beda. Ulangi dari awal, ya! Lupa lagunya? Bernyanyilah lagi di dekat lonceng.", 5);
  }

  const finale = () => act(async () => {
    pebble.scripted = true;
    await lumi.flyTo({ x: CLOCK.x, y: 48 });
    talk("Burung kukuk mendengar lagu Lumi...", 4);
    await wait(0.8);
    await tween(1, (k) => (s.doors = 0.28 + 0.72 * k), ease.out);
    await tween(0.8, (k) => (s.cuckoo = 0.2 + 0.8 * k), ease.out);
    s.sing = 1;
    for (let i = 0; i < 3; i++) {
      kukuk();
      await wait(0.9);
    }
    lumi.glowing = false;
    ui.setGlow?.(false);
    bigBell();
    for (let j = 0; j < 4; j++) {
      s.bellSwing[j] = 1;
      bellNote(j, j * 0.18, 0.7);
    }
    peb(CLOCK.x - 18, 56, { hop: 5 });
    catGo(CLOCK.x + 20, 58).then(() => biscuit.act?.("purr", 3));
    await tween(3, (k) => (s.finale = k), ease.inOut);
    bigBell(0.2);
    await lumi.flyTo({ x: CLOCK.x, y: 70 });
    await celebrate("Hore! Menara Jam berdetak lagi, dan burung kukuk menyanyikan lagu senja!");
  });

  function onGust() {
    if (!awake() && s.yarn.where === "shelf" && facing(P.YARN[0], P.YARN[1], 60)) return wakeCat();
    if (s.big.where === "bubble" && !sinking && facing(s.big.x, s.big.z, 80)) return blowBig();
    if (facing(PEND.x, HALL.z, 80) && dist(PEND.x, HALL.z) < 80) return pushPendulum();
    if (!awake() && facing(biscuit.x, biscuit.y, 30)) return talk("Bulu Biscuit berkibar... dia menggeliat, lalu tidur lagi. Zzz.");
    if (s.belt < 1 && dist(VINEPOT[0], VINEPOT[1]) < 40) return talk("Daun-daun kecil di pot bergoyang. Tunasnya masih terlalu pendek.");
    if (dist(CLOCK.x, 36) < 80 && facing(CLOCK.x, 20, 90)) {
      s.vaneV = 7;
      return talk("Ayam-ayaman di puncak menara berputar kencang! Kukuruyuk? Bukan, dia bukan burung kukuk.");
    }
    if (facing(BELL_MID.x, BELLS.z, 50)) {
      for (let j = 0; j < 4; j++) s.bellSwing[j] = 0.4;
      return talk("Lonceng bergoyang pelan... tring, tring. Mereka ingin dibunyikan dengan benar.");
    }
    if (dist(P.TREE[0], P.TREE[1]) < 50) return talk("Daun-daun emas beterbangan dari pohon. Cantik sekali!");
  }

  function onGrow() {
    if (s.belt < 1 && dist(VINEPOT[0], VINEPOT[1]) < 36) return growBelt();
    if (dist(PIT.x, PIT.z) < 30 && s.big.where === "pit") return talk("Lumut kecil tumbuh di pinggir lubang... tapi roda gigi besarnya tetap di dasar.");
    if (dist(CLOCK.x, 32) < 46) return talk("Bunga di jendela menara mekar lebih besar. Cantik! Tapi jamnya tetap diam.");
    if (dist(P.TREE[0], P.TREE[1]) < 40) return talk("Pohonnya bertambah rimbun. Daun-daunnya berkilau keemasan!");
    if (!awake() && dist(biscuit.x, biscuit.y) < 34) return talk("Rumput di dekat bantal jadi lembut... Biscuit makin nyaman tidur. Zzz.");
    if (s.belt >= 1 && dist(VINEPOT[0], VINEPOT[1]) < 36) return talk("Tali tanamannya sudah kuat dan panjang.");
    talk("Rumput di sela batu tumbuh sedikit... tapi tidak terjadi apa-apa.");
  }

  function onBubble() {
    if (s.big.where === "pit" && dist(PIT.x, PIT.z) < 36) return liftBig();
    if (s.big.where === "bubble") return talk("Roda gigi besarnya sudah di dalam gelembung. Cepat, dorong dia!");
    if (s.small.where === "shelf" && dist(LIFT.x, LIFT.z) < 34) return talk("Gelembung melayang ke rak tinggi... tapi roda gigi kecil itu tersangkut di raknya. Pop!");
    if (s.big.where === "floor" && dist(s.big.x, s.big.z) < 30) return talk("Gelembungnya pecah kena gigi-gigi yang tajam. Pop! Roda gigi ini butuh didorong teman.");
    if (dist(PEND.x, HALL.z) < 50) return talk("Gelembung melayang ke bandul... lalu pop! Bandul itu terlalu berat dan kuat.");
    talk("Gelembungnya melayang tinggi, berkilau, lalu pop! Tidak ada yang perlu diangkat di sini.");
  }

  function onSong() {
    if (unlocked && dist(CLOCK.x, 40) < 60) return finale();
    if (dist(BELL_MID.x, BELL_MID.y) < 56) {
      if (s.run < 1) return talk("Lonceng-lonceng diam saja. Mereka menunggu Menara Jam berdetak lagi.");
      if (!handsOk()) {
        s.bellSwing[0] = s.bellSwing[2] = 0.6;
        bellNote(0, 1.4, 0.5);
        bellNote(2, 1.6, 0.5);
        return talk("Lonceng berbunyi sumbang... ding-dong? Mungkin jarum jamnya belum menunjuk waktu yang benar.");
      }
      if (unlocked) return talk("Lonceng-lonceng ikut bernyanyi riang!");
      return playTune();
    }
    if (dist(CLOCK.x, 40) < 60) return talk(s.run < 1 ? "Lagu Lumi bergema di menara... tapi jamnya masih tidur." : "Pintu kecil di atas jam bergetar sedikit... tapi masih terkunci rapat.");
    if (!awake() && dist(biscuit.x, biscuit.y) < 40) return talk("Biscuit mendengkur... lagunya merdu sekali, dia makin nyenyak tidur.");
    if (s.birds < 1 && dist(PEND.x, HALL.z) < 70) {
      coo();
      return talk("Merpati-merpati ikut bersenandung: kruu, kruu! Tapi mereka tetap duduk di bandul.");
    }
    if (dist(world.ambient?.bug?.position.x ?? -999, world.ambient?.bug?.position.z ?? -999) < 30) return talk("Kumbang mainan berputar-putar menari mengikuti lagu Lumi!");
    talk("Lagu Lumi terdengar indah di Menara Jam. Tik, tok, tra-la-la!");
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (inTiny(lumi.x, lumi.y) && s.reveal < 1) return reveal();
    if (!awake() && dist(biscuit.x, biscuit.y) < 34) return talk("Cahayanya hangat... Biscuit malah tidur makin nyenyak. Purrr.");
    if (dist(164, TINY.z1) < 30 && s.reveal < 1) return talk("Cahayanya tidak bisa masuk lewat celah sekecil itu. Lumi harus masuk dulu ke dalam.");
    if (dist(P.SUNDIAL[0], P.SUNDIAL[1]) < 34) return talk("Jam matahari berkilau. Bayangannya menunjuk ke menara... cantik, tapi bukan jam ini yang rusak.");
    if (dist(PIT.x, PIT.z) < 34 && s.big.where === "pit") return talk("Cahaya Lumi menerangi lubang. Ada roda gigi besar di dasarnya! Berat sekali kelihatannya.");
  }

  function onShrink() {
    if (lumi.small) {
      if (dist(164, TINY.z1) < 40) return talk("Lumi jadi mungil! Sekarang celah pagar itu cukup lebar.", 4);
      return talk("Lumi jadi mungil! Semuanya terlihat raksasa sekarang.", 4);
    }
    if (inTiny(lumi.x, lumi.y)) return talk("Lumi jadi besar lagi... rumah mungil ini sempit sekali! Mengecil lagi supaya bisa keluar lewat celah.", 6);
  }

  function onPebble() {
    if (s.small.where === "shelf" && s.pend.latched) return liftPress();
    if (s.small.where === "pebble" && !s.placed[3]) return awake() ? placeSmall() : talk("Pebble memegang roda gigi kecil erat-erat. Porosnya terlalu tinggi untuk dia sendiri.");
    if (s.big.where === "floor" && !s.placed[0]) return awake() ? rollBig() : talk("Pebble mendorong roda gigi besar... tapi tidak bisa mendirikannya sendirian.");
    if (s.run < 1 && s.meshed >= 4 && s.belt >= 1 && s.pend.latched) return awake() ? windUp() : talk(windBlocked());
    talk(s.run >= 1 ? "Pebble melompat-lompat mengikuti irama tik-tok!" : "Pebble siap membantu! Dia kecil, kuat, dan suka berlari.");
  }

  function onBiscuit() {
    if (!awake()) return talk("Biscuit tidur pulas. Zzz... Ekornya bergerak-gerak. Dia bermimpi mengejar sesuatu yang bulat.");
    if (s.birds < 1) return shooBirds();
    if (s.small.where === "pebble" && !s.placed[3]) return placeSmall();
    if (s.big.where === "floor" && !s.placed[0]) return rollBig();
    if (s.run < 1 && s.meshed >= 4 && s.belt >= 1 && s.pend.latched) return windUp();
    biscuit.act?.("purr");
    talk(s.run >= 1 ? "Biscuit mendengkur mengikuti irama jam. Purrr... tik... tok..." : "Biscuit mendengkur. Dia siap membantu kalau ada yang berat, tinggi, atau perlu diusir dengan lembut.");
  }

  function liftPress() {
    if (!s.pend.latched) return talk("Papan kuningan ini diam saja. Sepertinya dia bergerak mengikuti sesuatu yang berayun...");
    if (s.small.where !== "shelf") return talk("Papan kuningan naik dan turun mengikuti irama bandul. Tik... tok...");
    if (Math.hypot(pebble.x - LIFT.x, pebble.y - LIFT.z) > 22) return callPebbleToLift();
    if (world.liftDown() || world.liftSoon()) return rideLift();
    return talk("Papannya sedang tidak di bawah. Tunggu sampai turun dan lampunya hijau, lalu tekan Aksi!", 4);
  }

  function onAction(tag) {
    switch (tag) {
      case "gust": return onGust();
      case "grow": return onGrow();
      case "glow": return onGlow();
      case "bubble": return onBubble();
      case "song": return onSong();
      case "shrink": return onShrink();
      case "pebble": return onPebble();
      case "biscuit": return onBiscuit();
      case "yarn":
        if (!awake()) return talk("Bola benang biru di atas rak. Bulat sekali... dan kelihatannya mudah menggelinding.");
        biscuit.act?.("swat");
        return talk("Biscuit menepuk bola benang. Tap, tap! Dia suka sekali mainan ini.");
      case "pendulum":
        if (s.birds < 1) return awake() ? shooBirds() : talk("Ada merpati duduk di bandul besar. Bandulnya tidak bisa bergerak dengan mereka di atasnya.");
        if (!s.pend.latched) return talk("Bandul besar ini perlu didorong, seperti ayunan. Dorongan yang pas waktunya!");
        return talk("Bandulnya berayun dengan tenang. Tik... tok...");
      case "platform": return liftPress();
      case "gear1": return tryMesh(0);
      case "gear2": return tryMesh(1);
      case "gear3": return tryMesh(2);
      case "gear4": return tryMesh(3);
      case "bigGear":
        if (s.big.where === "pit") return talk("Roda gigi besar di dasar lubang yang dalam. Berat sekali! Andai dia bisa melayang...");
        if (s.big.where === "bubble") return talk("Roda gigi besarnya melayang di gelembung. Dorong dia keluar dari atas lubang!");
        if (s.big.where === "floor") return awake() ? rollBig() : talk("Roda gigi besar ini berat sekali. Butuh dua teman: satu mendorong, satu yang tinggi untuk memasangnya.");
        return tryMesh(0);
      case "tiny":
        return talk(lumi.small ? "Celahnya pas sekali untuk Lumi yang mungil. Ayo masuk!" : "Rumah mungil yang lucu! Celah pagarnya sempit sekali... Lumi terlalu besar untuk masuk.");
      case "board":
        return talk(s.reveal >= 1 ? "Gambar jam kecil: jarum pendek ke Bulan, jarum panjang ke Bintang." : "Ada papan di dinding, tapi terlalu gelap untuk melihat gambarnya.");
      case "key":
        if (s.key !== "table") return;
        if (s.reveal < 1) return talk("Ada yang berkilau sedikit di meja... tapi terlalu gelap untuk melihatnya.");
        s.key = "lumi";
        lumi.carrying = "key";
        sparkle(4);
        talk("Lumi mengambil kunci jam mungil! Kunci ini cocok untuk kenop di bawah jam besar.", 5);
        return advance("C", 1);
      case "tread":
      case "lever": {
        if (s.run >= 1) return talk("Pegas jam sudah penuh. Tik... tok... Jamnya berdetak dengan riang.");
        const why = windBlocked();
        if (why) return talk(why);
        return windUp();
      }
      case "hourKnob": return turnKnob("hour");
      case "minuteKnob": return turnKnob("minute");
      case "clock":
        if (unlocked) return talk("Burung kukuk mengintip dari balik pintu kecil. Dia suka teman yang bermusik...");
        return talk(`Jam besar Menara Jam. Jarum pendek di ${SYMBOLS[s.hand.hour]}, jarum panjang di ${SYMBOLS[s.hand.minute]}.${s.run >= 1 ? " Tik... tok..." : " Jamnya diam."}`);
      case "bell0": return ringBell(0);
      case "bell1": return ringBell(1);
      case "bell2": return ringBell(2);
      case "bell3": return ringBell(3);
      case "sundial": return talk("Jam matahari dari batu. Dia hanya bekerja kalau matahari bersinar... dan tidak punya burung kukuk.");
    }
  }

  function targetPoint(target) {
    if (target === "gearNext") target = `gear${Math.min(4, s.meshed + 1)}`;
    if (target === "bellNext") target = `bell${TUNE[Math.min(seq, TUNE.length - 1)]}`;
    if (target === "vinepot") return { x: VINEPOT[0], y: VINEPOT[1] + 6 };
    if (target === "bells") return { x: BELL_MID.x, y: BELL_MID.y };
    if (target === "cuckoo") return { x: CLOCK.x, y: 42 };
    if (target === "pebble") return { x: pebble.x, y: pebble.y };
    if (target === "biscuit") return { x: biscuit.x, y: biscuit.y };
    if (target === "board") return { x: P.BOARD[0], y: P.BOARD[1] + 8 };
    const spot = world.interact.find((o) => o.tag === target);
    return spot ? { x: spot.x, y: spot.y } : null;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    const p = targetPoint(target);
    if (!p) return null;
    if (skill === "shrink") return lumi.small ? { x: (TINY.gap0 + TINY.gap1) / 2, y: TINY.z1 - 6 } : dist(p.x, p.y) < 40 ? ui.skillButton?.("shrink") ?? p : p;
    if (skill === "glow" && target === "board") return inTiny(lumi.x, lumi.y) ? ui.skillButton?.("glow") ?? ui.glowButton ?? p : lumi.small ? { x: 164, y: 22 } : { x: 164, y: TINY.z1 + 4 };
    if (skill && dist(p.x, p.y) < 28) return ui.skillButton?.(skill) ?? ui.glowButton ?? p;
    return p;
  }

  function update(dt) {
    if (onLift) {
      pebble.lift = s.lift.y + 1;
      pebble.x = LIFT.x;
      pebble.y = LIFT.z;
    }
    const sm = s.small;
    if (sm.where === "pebble") {
      const h = pebble.riding ? (biscuit.height ?? 0) + (biscuit.backHeight ?? 8.6) : pebble.lift ?? 0;
      sm.x = pebble.x + 0.5;
      sm.y = h + 15;
      sm.z = pebble.y + 1;
    }
    if (s.key === "lumi" && !lumi.carrying) lumi.carrying = "key";
    if (api.step === "done") return;
    if (s.big.where === "bubble" && !acting && !sinking) {
      const b = s.bub;
      b.t -= dt;
      clockT += dt;
      s.big.y = 20 + Math.sin(clockT * 1.6) * 0.8 - Math.max(0, 4 - b.t) * 1.2;
      b.y = s.big.y;
      s.big.spin += dt * 0.4;
      if (b.t <= 0) sinkBack();
      else if (b.t < 4 && lastSay < 0.5) {
        lastSay = 1;
        talk("Gelembungnya mulai turun! Cepat, tiup dia keluar!", 3);
      }
    } else lastSay = 0;
    if (acting) return;
    if (!entered && lumi.small && inTiny(lumi.x, lumi.y)) return enterTiny();
    if (lumi.glowing && inTiny(lumi.x, lumi.y) && s.reveal < 1) return reveal();
  }

  return { first: "wake", steps: STEPS, vague: true, onAction, goalPoint, update };
}
