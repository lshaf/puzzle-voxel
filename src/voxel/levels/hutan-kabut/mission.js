import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { bell, whoosh, rustle, dig, creak, click, clunk, flute, yawn, squeak } from "./sfx.js";
import { groundY } from "./ground.js";

const ORDER = [1, 0, 2];
const COLOR = ["merah", "kuning", "ungu"];

const STEPS = {
  gust1: {
    goal: "fogA",
    hint: "Ciit, ciit! Itu suara Pebble. Dia tersesat di dalam kabut! Lumi punya sihir baru: Tiup. Hadap ke kabut, lalu pakai Tiup. Coba tiup kabut di sebelah kiri papan petunjuk!",
    hint2: "Terbang ke kabut di sebelah kiri papan petunjuk. Hadap ke kabut, lalu tekan Tiup!",
  },
  lamp1: {
    goal: "mush1",
    hint: "Wusss! Kabutnya pergi... tapi pelan-pelan dia akan kembali. Ada jamur yang kelihatan mengantuk di sana. Dia suka apa, ya?",
    hint2: "Terbang ke jamur lentera biru, lalu tekan Cahaya. Jamur yang menyala bisa menahan kabut!",
  },
  beacon: {
    goal: "beacon",
    hint: "Dengar... Pebble memanggil dari kabut yang paling tebal. Di sana gelap sekali. Pebble tidak bisa melihat jalan pulang.",
    hint2: "Kabut di dekat batang kayu terlalu tebal untuk ditiup. Terbang ke dekat batang kayu, lalu tekan Cahaya supaya Pebble bisa mengikuti cahaya Lumi.",
  },
  leaves: {
    goal: "pileK",
    hint: "Pintu pohon tua itu butuh kunci. Hmm... ada sesuatu yang berkilau di bawah daun-daun kering.",
    hint2: "Ada dua tumpukan daun. Terbang ke tumpukan yang berkilau, hadap ke sana, lalu tekan Tiup.",
  },
  dig: {
    goal: "pileK",
    hint: "Ada sesuatu yang tertanam di tanah. Lumi terlalu kecil untuk menggali... tapi ada teman yang kakinya kuat.",
    hint2: "Terbang ke tanah yang berkilau, lalu tekan Aksi supaya Pebble menggali.",
  },
  gust2: {
    goal: "fogC",
    hint: "Di sebelah kanan, kabut menyembunyikan sesuatu yang suka sekali dengan angin.",
    hint2: "Terbang ke kabut di sebelah kanan, hadap ke sana, lalu tekan Tiup.",
  },
  lamp2: {
    goal: "mush2",
    hint: "Ada baling-baling dan lonceng angin! Tapi kabutnya akan kembali... Ada jamur mengantuk lagi di sana.",
    hint2: "Terbang ke jamur lentera di dekat baling-baling, lalu tekan Cahaya sebelum kabutnya kembali.",
  },
  chimes: {
    goal: "chimes",
    hint: "Lonceng angin itu ingin bernyanyi. Lonceng angin suka apa, ya?",
    hint2: "Terbang ke lonceng angin, hadap ke sana, lalu tekan Tiup. Lihat dan dengarkan urutan warnanya!",
  },
  spin: {
    goal: "whirl",
    hint: "Ting, tung, ting! Warna lonceng sama dengan warna baling-baling... Ikuti lagunya!",
    hint2: "Tiup baling-baling sesuai urutan lonceng: kuning, merah, lalu ungu. Lupa? Tiup lonceng angin lagi.",
  },
  door: {
    goal: "door",
    hint: "Kunci angin di pintu pohon tua sudah berputar. Sekarang pintunya menunggu sesuatu yang berwarna emas.",
    hint2: "Bawa kunci emas ke pintu pohon tua, lalu tekan Aksi. Pebble akan membantu mendorong pintunya.",
  },
  final: {
    goal: "door",
    hint: "Pohon tua ini berlubang seperti seruling raksasa... Apa jadinya kalau ada angin masuk ke dalamnya?",
    hint2: "Hadap ke pintu pohon yang terbuka, lalu tekan Tiup!",
  },
};

export default function hutanKabut({ world, lumi, pebble, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points, fog = world.fog, leaves = world.leaves;
  s.actors = { pebble };
  pebble.scripted = false;
  const F = { lamp1: false, lamp2: false, rescued: false, keyShown: false, keyDug: false, chimes: false, spun: false, door: false };
  let chain = "A", busy = false, prog = 0, bumpCd = 0, wasA = false, wasC = false, hogLine = 0, idleGlow = 0;

  const dist = (p) => Math.hypot(lumi.x - p[0], lumi.y - p[1]);
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const go = (fn) => {
    if (busy) return;
    busy = true;
    run(async () => {
      try {
        await fn();
      } finally {
        busy = false;
      }
    });
  };
  const glowOff = () => {
    lumi.glowing = false;
    ui.setGlow(false);
  };

  function next() {
    if (!F.lamp1) return fog.isClear("A") ? "lamp1" : "gust1";
    if (!F.rescued) return "beacon";
    const a = !F.keyShown ? "leaves" : !F.keyDug ? "dig" : null;
    const b = !F.lamp2 ? (fog.isClear("C") ? "lamp2" : "gust2") : !F.chimes ? "chimes" : !F.spun ? "spin" : null;
    if (a || b) return chain === "B" ? b ?? a : a ?? b;
    return F.door ? "final" : "door";
  }

  function refresh() {
    const n = next();
    if (n !== api.step) goTo(n);
  }

  function blowBank(id, power = 1) {
    const f = face();
    fog.blow(id, f.x, f.y, power);
    whoosh();
    if (id === "A" && !F.lamp1) wasA = true;
    if (id === "C") {
      chain = "B";
      if (!F.lamp2) wasC = true;
    }
  }

  async function light(j) {
    const p = j ? P.MUSH2 : P.MUSH1, id = j ? "C" : "A";
    await lumi.flyTo({ x: p[0] + 10, y: p[1] + 10 });
    fog.anchor(id);
    bloop();
    await tween(1.3, (k) => (s.lamp[j] = k), ease.out);
    chime();
    vfx.spawn("collect-burst", p[0], p[1], { height: 16 });
    glowOff();
    if (j) F.lamp2 = true;
    else F.lamp1 = true;
    say(j ? "Jamur lentera kedua menyala! Kabut di sini tidak akan kembali." : "Jamurnya menyala! Kabutnya tidak berani kembali ke sini.", 5);
    await wait(1.6);
    refresh();
  }

  async function beacon() {
    s.lost = false;
    say("Ciit! Pebble melihat cahaya Lumi!", 5);
    squeak(1);
    pebble.scripted = true;
    await lumi.flyTo({ x: 100, y: 70 });
    await pebble.go({ x: 54, y: 58 }, { speed: 34 });
    await pebble.go({ x: 94, y: 58 }, { speed: 30 });
    vfx.spawn("poof", 92, 58, { height: 4 });
    await pebble.go({ x: 100, y: 66 }, { speed: 38 });
    await pebble.go({ x: 100, y: 66 }, { hop: 7 });
    squeak(1);
    vfx.spawn("collect-burst", 100, 66, { height: 12 });
    chime();
    glowOff();
    F.rescued = true;
    say("Pebble pulang! Dia memeluk Lumi erat-erat. Terima kasih, Lumi!", 5);
    await pebble.go({ x: 108, y: 100 }, { speed: 45 });
    pebble.stops = [108, 92, 118, 100];
    pebble.scripted = false;
    await wait(1);
    refresh();
  }

  async function digKey() {
    const K = P.PILE_K;
    pebble.scripted = true;
    lumi.flyTo({ x: K[0] + 14, y: K[1] + 12 });
    say("Pebble, tolong gali di sini!", 4);
    await pebble.go({ x: K[0] - 9, y: K[1] + 3 }, { speed: 55 });
    dig();
    const gy = groundY(K[0], K[1]);
    await pebble.go({ x: K[0] - 6, y: K[1] + 3 }, {
      speed: 2.2, anim: "push", face: 1,
      carry: () => {
        if (Math.random() < 0.35) world.fx.dust.emit(K[0] + (Math.random() - 0.5) * 4, gy + 1, K[1] + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 30, 18 + Math.random() * 20, (Math.random() - 0.5) * 20, 0.8 + Math.random() * 0.8, 0.8, 0x6a4632);
      },
    });
    const from = { ...s.keyAt }, to = { x: lumi.x + 4, y: 21, z: lumi.y + 5 };
    bloop();
    await tween(0.9, (k) => {
      s.keyAt.x = from.x + (to.x - from.x) * k;
      s.keyAt.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 14;
      s.keyAt.z = from.z + (to.z - from.z) * k;
      s.keyAt.ry = 0.6 + k * 8;
    }, ease.inOut);
    s.keyHeld = true;
    lumi.carrying = "key";
    chime();
    vfx.spawn("collect-burst", lumi.x, lumi.y, { height: 20 });
    F.keyDug = true;
    say("Kunci emas! Pebble hebat sekali menggalinya.", 4);
    pebble.go({ x: 120, y: 104 }, { speed: 45 }).then(() => {
      if (api.step === "done" || busy) return;
      pebble.stops = [120, 104, 128, 110];
      pebble.scripted = false;
    });
    await wait(1.2);
    refresh();
  }

  async function ringChimes() {
    const C = P.CHIMES;
    for (const tb of world.tubes) tb.amp = 0.9;
    whoosh(0.06);
    await wait(0.6);
    for (const i of ORDER) {
      world.tubes[i].flash = 1;
      world.tubes[i].amp = 1.1;
      world.whirls[i].glow = 1;
      bell(i);
      world.fx.glint.emit(C[0] - 4 + i * 4, 16, C[1] + 2, 0, 6, 2, 1.4, 0.9, 0xfff0c0);
      await wait(0.85);
    }
    if (!F.chimes) {
      F.chimes = true;
      prog = 0;
      await wait(0.4);
      if (api.step === "chimes") refresh();
      else say("Ting, tung, ting! Lonceng angin bernyanyi.", 4);
    }
  }

  async function windLock() {
    await wait(0.8);
    for (const w of world.whirls) w.glow = 1;
    chime();
    say("Ketiga baling-baling berputar bersama! Klik! Kunci angin di pintu pohon ikut berputar.", 5);
    click();
    await tween(1.5, (k) => (s.lock = k), ease.out);
    vfx.spawn("collect-burst", P.DOOR[0], P.DOOR[1] + 2, { height: 18 });
    await wait(1.2);
    refresh();
  }

  async function openDoor() {
    const kx = P.DOOR[0] + 3.5, ky = P.DOOR_Y + 0.5, kz = P.DOOR_Z + 2.5;
    await lumi.flyTo({ x: P.DOOR[0] + 6, y: P.DOOR[1] + 14 });
    s.keyHeld = false;
    lumi.carrying = false;
    s.keyAt.x = lumi.x + 4;
    s.keyAt.y = 21;
    s.keyAt.z = lumi.y + 5;
    const from = { ...s.keyAt };
    await tween(0.8, (k) => {
      s.keyAt.x = from.x + (kx - from.x) * k;
      s.keyAt.y = from.y + (ky - from.y) * k;
      s.keyAt.z = from.z + (kz - from.z) * k;
      s.keyAt.rx = 0;
      s.keyAt.ry = (Math.PI / 2) * k;
      s.keyAt.rz = 0;
    }, ease.inOut);
    click();
    await wait(0.4);
    s.keyGone = true;
    F.door = true;
    say("Klik! Ayo Pebble, dorong pintunya!", 4);
    pebble.scripted = true;
    await pebble.go({ x: P.DOOR[0] + 12, y: P.DOOR[1] + 10 }, { speed: 55 });
    creak();
    await Promise.all([
      pebble.go({ x: P.DOOR[0] + 6, y: P.DOOR[1] + 6 }, { speed: 6, anim: "push", face: -1 }),
      tween(1.8, (k) => (s.door = k), ease.inOut),
    ]);
    clunk();
    for (let i = 0; i < 12; i++) world.fx.dust.emit(P.DOOR[0] + (Math.random() - 0.5) * 12, 2, P.DOOR[1] + 2, (Math.random() - 0.5) * 20, 8 + Math.random() * 10, 6 + Math.random() * 8, 1 + Math.random(), 1, 0xb89a7a);
    tween(1.5, (k) => (s.inner = k), ease.out);
    await pebble.go({ x: P.DOOR[0] + 18, y: P.DOOR[1] + 20 }, { speed: 40 });
    await wait(0.6);
    refresh();
  }

  async function finale() {
    const T = P.TREE;
    await lumi.flyTo({ x: P.DOOR[0], y: P.DOOR[1] + 24 });
    flute();
    say("Huuuuu! Pohon tua bernyanyi seperti seruling raksasa!", 5);
    s.inner = 1;
    await wait(1.2);
    leaves.swirl(T[0], T[1] + 20);
    whoosh(0.14);
    for (const id of ["A", "C", "D", "LOW", "EDGE"]) {
      const b = fog.banks[id], dx = b.cx - T[0], dz = b.cz - T[1], d = Math.hypot(dx, dz) || 1;
      fog.blow(id, dx / d, dz / d, 1.4);
      fog.anchor(id);
    }
    world.deep.off = true;
    for (const w of world.whirls) w.target = 14;
    for (const tb of world.tubes) {
      tb.amp = 1.2;
      tb.flash = 1;
    }
    ORDER.forEach((i, n) => bell(i, n * 0.25));
    await tween(3.6, (k) => {
      fog.lift = k;
      s.finale = k;
    }, ease.inOut);
    pebble.scripted = true;
    pebble.go({ x: P.DOOR[0] + 16, y: P.DOOR[1] + 30 }, { hop: 8 });
    await celebrate("Hore! Kabutnya hilang, matahari senja menyinari Hutan Kabut, dan Pebble pulang bersama Lumi!");
  }

  function aim(list) {
    const f = face();
    let best = null, bs = Infinity;
    for (const t of list) {
      const dx = t.x - lumi.x, dz = t.z - lumi.y, d = Math.hypot(dx, dz);
      if (d > t.reach) continue;
      const dot = d < 10 ? 1 : (dx * f.x + dz * f.y) / d;
      if (dot < 0.2) continue;
      const sc = d * (1.4 - dot * 0.4);
      if (sc < bs) {
        bs = sc;
        best = t;
      }
    }
    return best && { t: best, sc: bs };
  }

  function bankHit() {
    const f = face();
    let best = null, bs = Infinity;
    for (const id of ["A", "C", "D"]) {
      const b = fog.banks[id];
      if (id !== "D" && fog.isClear(id)) continue;
      const dx = b.cx - lumi.x, dz = b.cz - lumi.y, d = Math.hypot(dx, dz) || 1, dot = (dx * f.x + dz * f.y) / d, edge = d - Math.max(b.rx, b.rz) * 0.8;
      const sc = fog.inBank(id, lumi.x, lumi.y) ? -1 : dot > 0.2 && edge < 48 ? edge * (1.5 - dot) : Infinity;
      if (sc < bs) {
        bs = sc;
        best = id;
      }
    }
    return best && { id: best, sc: bs };
  }

  function targets() {
    const L = [
      { id: "pileH", x: P.PILE_H[0], z: P.PILE_H[1], reach: 60 },
      { id: "pileK", x: P.PILE_K[0], z: P.PILE_K[1], reach: 60 },
      { id: "mush1", x: P.MUSH1[0], z: P.MUSH1[1], reach: 50, bank: "A" },
      { id: "mush2", x: P.MUSH2[0], z: P.MUSH2[1], reach: 50, bank: "C" },
      { id: "chimes", x: P.CHIMES[0], z: P.CHIMES[1], reach: 60, bank: "C" },
      { id: "well", x: P.WELL[0], z: P.WELL[1], reach: 40 },
      { id: "tock", x: P.SIGN[0], z: P.SIGN[1], reach: 30 },
      { id: "door", x: P.DOOR[0], z: P.DOOR[1], reach: s.door > 0.5 ? 80 : 40 },
    ];
    P.WH.forEach(([x, z], i) => L.push({ id: `wh${i + 1}`, i, x, z, reach: 55, bank: "C" }));
    if (!s.lost) L.push({ id: "pebble", x: pebble.x, z: pebble.y, reach: 26 });
    return L;
  }

  function spinWhirl(i) {
    const w = world.whirls[i];
    if (F.spun) return say("Baling-balingnya sudah berputar kencang. Wusss!", 3);
    if (!F.chimes) {
      w.speed = 14;
      w.target = 0;
      return say(flip++ % 2 ? "Baling-balingnya berputar... lalu berhenti lagi. Hmm, mungkin ada urutannya?" : "Wusss! Baling-balingnya berputar sebentar, lalu berhenti. Lonceng angin itu sepertinya tahu sesuatu.", 5);
    }
    if (ORDER.indexOf(i) < prog) return say(`Baling-baling ${COLOR[i]} sudah berputar!`, 3);
    if (ORDER[prog] === i) {
      w.target = 12;
      w.glow = 1;
      bell(i);
      prog++;
      if (prog >= 3) {
        F.spun = true;
        go(windLock);
      } else say(prog === 1 ? `Baling-baling ${COLOR[i]} berputar! Ting!` : `Ting! Baling-baling ${COLOR[i]} juga berputar!`, 3);
      return;
    }
    for (const x of world.whirls) x.target = 0;
    w.speed = 10;
    prog = 0;
    clunk();
    say("Ups! Semua baling-baling berhenti. Urutannya belum pas. Tiup lonceng angin lagi untuk mendengar lagunya.", 6);
  }

  function blowPile(j) {
    const f = face();
    if (s.mound[j] < 0.5) {
      if (j === 0) return say(hogLine++ % 2 ? "Landaknya mendengkur. Zzz..." : "Ssst! Landaknya masih tidur.", 3);
      return say("Daunnya sudah tertiup semua.", 3);
    }
    leaves.blow(j, f.x, f.y);
    rustle();
    tween(0.35, (k) => (s.mound[j] = 1 - k), ease.out);
    if (j === 0) {
      say("Eh! Ada landak kecil yang tidur di bawah daun. Hoaam... Maaf, Landak! Dia menarik selimut daunnya lagi.", 6);
      s.hog = 1;
      wait(0.5).then(yawn);
      wait(3.5).then(() => {
        s.hog = 0;
        leaves.gather(0);
        tween(2.6, (k) => (s.mound[0] = Math.max(s.mound[0], k)), ease.inOut);
      });
      return;
    }
    s.keyShown = true;
    F.keyShown = true;
    chain = "A";
    chime();
    vfx.spawn("collect-burst", P.PILE_K[0], P.PILE_K[1], { height: 4 });
    if (!F.rescued) say("Ada kunci emas tertanam di tanah! Lumi tidak bisa menggalinya sendiri... Pebble pasti bisa, kalau dia sudah pulang.", 6);
    else wait(1).then(refresh);
  }

  function gust() {
    if (api.step === "final" && dist(P.DOOR) < 56) return go(finale);
    const hit = aim(targets()), b = bankHit();
    if (b && (!hit || b.sc < hit.sc)) return gustBank(b.id);
    if (!hit) return;
    const t = hit.t;
    if (t.bank && !fog.isClear(t.bank)) return gustBank(t.bank);
    switch (t.id) {
      case "pileH":
        return blowPile(0);
      case "pileK":
        return blowPile(1);
      case "mush1":
      case "mush2": {
        const lit = t.id === "mush1" ? F.lamp1 : F.lamp2;
        return say(lit ? "Jamurnya bergoyang, tapi cahayanya tetap menyala." : "Jamurnya bergoyang... tapi dia tetap tidur. Sepertinya dia butuh sesuatu yang lain, bukan angin.", 4);
      }
      case "chimes":
        return go(ringChimes);
      case "well":
        return say("Wuuung! Sumurnya bersiul seperti seruling kecil.", 3);
      case "tock":
        return say("Hu-huu! Bulu Tock jadi berantakan! Hihi.", 3);
      case "pebble":
        return say("Kumis Pebble bergoyang-goyang. Ciit! Geli!", 3);
      case "door":
        if (F.door && api.step === "final") return go(finale);
        return say("Wusss! Pintu pohon tua bergetar sedikit, tapi tetap tertutup.", 3);
      default:
        if (t.id.startsWith("wh")) return spinWhirl(t.i);
    }
  }

  function gustBank(id) {
    if (id === "D") {
      fog.puff(lumi.x, lumi.y, face().x, face().y, 80, 1.2);
      whoosh();
      if (s.lost) say("Wusss! Kabutnya bergoyang, tapi terlalu tebal. Ciit! Pebble masih di dalam. Dia butuh sesuatu untuk diikuti.", 6);
      else say("Kabut di sini tebal sekali. Biarkan saja dulu.", 3);
      return;
    }
    const was = fog.isClear(id);
    blowBank(id);
    if (was) return;
    if (id === "A" && !F.lamp1 && api.step === "gust1") return refresh();
    if (id === "A" && !F.lamp1) return say("Wusss! Kabutnya pergi lagi. Cepat, sebelum kabutnya kembali!", 4);
    if (id !== "C") return;
    if (!F.rescued) return say("Wusss! Ada baling-baling warna-warni di balik kabut!", 4);
    if (api.step === "lamp2") return say("Wusss! Kabutnya pergi lagi. Cepat, sebelum kabutnya kembali!", 4);
    refresh();
  }

  function glowNear() {
    if (!lumi.glowing) return false;
    if (!F.lamp1 && dist(P.MUSH1) < 36) {
      if (fog.isClear("A")) go(() => light(0));
      else say("Kabutnya menutupi jamur. Cahaya Lumi tidak sampai ke sana.", 4);
      return true;
    }
    if (!F.lamp2 && dist(P.MUSH2) < 36) {
      if (fog.isClear("C")) go(() => light(1));
      else say("Kabutnya menutupi jamur. Cahaya Lumi tidak sampai ke sana.", 4);
      return true;
    }
    if (s.lost && dist(P.DEEP) < 72) {
      go(beacon);
      return true;
    }
    return false;
  }

  function onAction(tag) {
    const step = api.step;
    switch (tag) {
      case "gust":
        return gust();
      case "glow":
        if (glowNear() || !lumi.glowing) return;
        if (dist(P.PILE_K) < 30 && s.mound[1] > 0.5) return say("Daunnya berkilau kena cahaya... ada sesuatu di bawahnya!", 4);
        if (dist(P.PILE_H) < 30 && s.mound[0] < 0.5) return say("Landaknya menutup mata. Silau! Hihi.", 3);
        if (F.door && dist(P.DOOR) < 40) return say("Di dalam pohon jadi terang... tapi kabutnya masih ada. Pohon ini butuh angin!", 4);
        return;
      case "mush1":
      case "mush2": {
        const j = tag === "mush2" ? 1 : 0, lit = j ? F.lamp2 : F.lamp1, id = j ? "C" : "A";
        if (lit) return say("Jamur lentera menyala lembut. Kabutnya takut pada cahaya ini.", 4);
        if (!fog.isClear(id)) return say("Jamurnya tertutup kabut. Brr, dingin dan basah.", 4);
        if (lumi.glowing) return go(() => light(j));
        return say("Jamur lentera ini sedang tidur. Dia suka cahaya hangat.", 4);
      }
      case "pileH":
        return say(s.mound[0] > 0.5 ? "Tumpukan daun kering. Kresek-kresek! Daunnya ringan sekali." : "Ssst... ada landak kecil yang tidur di sini.", 4);
      case "pileK":
        if (s.mound[1] > 0.5) return say("Kresek-kresek! Ada yang berkilau di dalam... tapi daunnya banyak sekali.", 4);
        if (!F.keyDug) return F.rescued ? go(digKey) : say("Ada kunci emas tertanam di tanah! Pebble bisa menggalinya... tapi Pebble masih tersesat.", 5);
        return say("Lubang kecil bekas galian Pebble.", 3);
      case "pebble":
        if (s.lost) return say("Ciit... ciit... Pebble tidak bisa melihat Lumi di kabut yang tebal.", 4);
        if (F.keyShown && !F.keyDug) return go(digKey);
        if (step === "door") return go(openDoor);
        return say(pick2("Pebble memeluk Lumi. Terima kasih sudah menemukanku!", "Pebble siap membantu! Ciit!"), 3);
      case "chimes":
        if (!fog.isClear("C")) return say("Kabutnya tebal sekali. Lumi tidak bisa melihat apa-apa.", 4);
        return say("Lonceng angin ini diam saja kalau disentuh. Dia butuh angin!", 4);
      case "wh1":
      case "wh2":
      case "wh3":
        if (!fog.isClear("C")) return say("Kabutnya tebal sekali. Lumi tidak bisa melihat apa-apa.", 4);
        return say("Baling-baling kayu. Dia suka angin kencang!", 3);
      case "door":
        if (step === "final") return say("Pintunya terbuka. Di dalam gelap dan bergema... Huuu!", 4);
        if (step === "door" && s.keyHeld) return go(openDoor);
        if (!F.spun && !s.keyHeld) return say("Pintunya terkunci. Ada baling-baling kecil di pintu yang diam saja, dan lubang kunci berwarna emas.", 6);
        if (!F.spun) return say("Kuncinya tidak bisa diputar. Baling-baling kecil di pintu masih diam. Pasti ada hubungannya dengan baling-baling lain.", 6);
        return say("Kunci anginnya berputar! Tapi masih ada lubang kunci emas.", 5);
      case "well":
        return say("Halo... halo... halo... Suara Lumi bergema di dalam sumur!", 4);
      case "log":
        return say(s.lost ? "Batang kayu berlubang. Di ujung sana kabutnya tebal sekali..." : "Pebble keluar lewat batang kayu ini. Pintar!", 4);
      case "toad":
        return say("Jamur raksasa! Topinya seperti payung merah berbintik.", 3);
    }
  }

  let flip = 0;
  function pick2(a, b) {
    return flip++ % 2 ? b : a;
  }

  function hint(step, tier) {
    if (step === "lamp1" && !fog.isClear("A")) return tier > 0 ? "Kabutnya kembali menutupi jamur. Tiup kabutnya dulu, lalu cepat tekan Cahaya di dekat jamur lentera." : "Kabutnya kembali lagi... jamur itu tidak bisa melihat apa-apa dari balik kabut.";
    if (step === "lamp2" && !fog.isClear("C")) return tier > 0 ? "Kabutnya kembali. Tiup kabut di sebelah kanan, lalu cepat tekan Cahaya di dekat jamur lentera." : "Kabutnya kembali lagi... jamur itu tidak bisa melihat apa-apa dari balik kabut.";
    if (step === "spin" && tier > 0 && prog > 0 && prog < 3) return `Bagus! Sekarang tiup baling-baling ${COLOR[ORDER[prog]]}.`;
    return undefined;
  }

  function goalPoint(goal) {
    switch (goal) {
      case "fogA":
        return { x: 74, y: 104 };
      case "fogC":
        return { x: 172, y: 96 };
      case "beacon":
        return { x: 92, y: 72 };
      case "whirl": {
        const w = P.WH[ORDER[Math.min(prog, 2)]];
        return { x: w[0], y: w[1] + 6 };
      }
      case "pebble":
        return { x: pebble.x, y: pebble.y };
    }
    const i = world.interact.find((o) => o.tag === goal);
    return i ? { x: i.x, y: i.y } : null;
  }

  function update(dt) {
    bumpCd -= dt;
    if (s.bump > 0 && bumpCd < 0 && !busy) {
      bumpCd = 12;
      say(s.lost ? "Brr! Kabut di sini terlalu tebal. Lumi tidak bisa masuk. Ciit... Pebble ada di dalam!" : "Kabut di sana tebal sekali. Pebble sudah aman bersama Lumi.", 5);
    }
    s.bump = 0;
    if (api.step === "done" || busy) return;
    if (wasA && !F.lamp1 && !fog.isClear("A")) {
      wasA = false;
      say("Oh, kabutnya kembali! Tiup lagi, lalu nyalakan jamurnya.", 5);
    }
    if (wasC && !F.lamp2 && !fog.isClear("C")) {
      wasC = false;
      for (const w of world.whirls) if (!F.spun) w.target = 0;
      if (!F.spun) prog = 0;
      say("Oh, kabutnya kembali menutupi baling-baling!", 4);
    }
    if (api.step === "gust1" && fog.isClear("A")) refresh();
    if (api.step === "gust2" && fog.isClear("C") && F.rescued) refresh();
    idleGlow -= dt;
    if (lumi.glowing && idleGlow < 0) {
      idleGlow = 0.5;
      if ((!F.lamp1 && dist(P.MUSH1) < 30 && fog.isClear("A")) || (!F.lamp2 && dist(P.MUSH2) < 30 && fog.isClear("C")) || (s.lost && dist(P.DEEP) < 64)) glowNear();
    }
  }

  return { first: "gust1", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
