import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { bell, whoosh, sandHiss, splash, gulp, sprout, gnaw, pop, meow, purr, yawn, squeak, grind, thunk, click, gush, harp } from "./sfx.js";
import { groundY } from "./ground.js";
import { P, POND, FOUNT, DUNE, inEllipse } from "./layout.js";
import { SPOUT_PHASE } from "./ruins.js";

const ORDER = [0, 1, 2].map((ph) => SPOUT_PHASE.indexOf(ph));
const PHASE = ["bulan sabit", "bulan separuh", "bulan purnama"];
const SIDE = ["kiri", "belakang", "kanan"];

const SCOOP2 = "Terbang ke kolam oasis, lalu pakai Gelembung untuk mengambil air.";

const STEPS = {
  intro: {
    goal: "bubble:pond",
    hint: "Oasis Bulan sedang tidur, dan Air Mancur Bulan hilang di bawah pasir. Di kaki bukit pasir ada yang kehausan... tapi airnya jauh, dan Lumi tidak punya ember.",
    hint2: SCOOP2,
  },
  scoop: {
    goal: "bubble:pond",
    hint: "Ada yang kehausan di kaki bukit pasir. Apa yang bulat, ringan, dan bisa menampung air?",
    hint2: SCOOP2,
  },
  pour: {
    goal: "palm",
    hint: "Airnya ikut terbang bersama Lumi! Sekarang cari yang daunnya kuning dan kering.",
    hint2: "Bawa gelembung air ke pohon kurma kecil di kaki bukit pasir, lalu tekan Aksi.",
  },
  palm: {
    goal: "grow:palm",
    hint: "Glek, glek! Si kecil sudah tidak haus. Sekarang dia bermimpi jadi tinggi sekali, lebih tinggi dari bukit pasir...",
    hint2: "Terbang dekat pohon kurma kecil, lalu pakai Tumbuh.",
  },
  warm: {
    goal: "glow:biscuit",
    hint: "Malam di gurun dingin sekali. Ada yang meringkuk kecil di atas karpet, menggigil dalam tidurnya... brr.",
    hint2: "Terbang dekat Biscuit, lalu pakai Cahaya supaya dia hangat dan bangun.",
  },
  ridge: {
    goal: "biscuit",
    hint: "Di balik bukit pasir ada yang bersinar. Kaki kecil tergelincir di pasir, jalan lainnya basah... Siapa yang pandai melompat, dan siapa yang suka menumpang?",
    hint2: "Tekan Aksi di dekat Biscuit. Pebble naik ke punggung Biscuit, lalu Biscuit melompat lewat pohon kurma ke balik bukit pasir.",
  },
  arch: {
    goal: "arch",
    hint: "Ada cahaya bulan terkunci di balik jeruji. Pintunya berat, lubangnya kecil sekali... Satu teman yang berat, satu teman yang mungil.",
    hint2: "Tekan Aksi di rumah batu kecil. Biscuit duduk di batu bergambar tapak kaki, lalu Pebble masuk lewat lubang kecil.",
  },
  float: {
    goal: "bubble:stone",
    hint: "Batu bulan sudah keluar! Tapi batunya berat, dan bukit pasirnya tinggi. Andai batunya bisa melayang...",
    hint2: "Terbang ke batu bulan, lalu pakai Gelembung supaya batunya melayang dan ikut Lumi.",
  },
  lilies: {
    goal: "grow:lily",
    hint: "Di tengah oasis ada pulau kecil. Pebble ingin ke sana, tapi dia tidak bisa berenang... Lihat, ada kuncup-kuncup kecil yang tidur di atas air.",
    hint2: "Terbang ke kuncup teratai di kolam, lalu pakai Tumbuh. Daunnya akan jadi jalan untuk Pebble.",
  },
  gnaw: {
    goal: "spring",
    hint: "Ada jalan daun ke pulau kecil! Di sana ada tutup kayu yang diikat tali kencang... gigi siapa yang paling tajam?",
    hint2: "Terbang ke mata air di pulau kecil, lalu tekan Aksi. Pebble akan menggigit talinya.",
  },
  channel: {
    goal: "gust:drift",
    hint: "Ada parit batu tua dari kolam ke reruntuhan... tapi tengahnya tertimbun. Pasir itu ringan sekali, ya?",
    hint2: "Hadap ke gundukan pasir di parit batu, lalu pakai Tiup.",
  },
  dune: {
    goal: "gust:dune",
    hint: "Ujung tiang batu mencuat dari bukit pasir besar di belakang. Ada sesuatu yang besar tertidur di bawahnya...",
    hint2: "Hadap ke bukit pasir besar di reruntuhan, lalu pakai Tiup. Pasirnya banyak, tiup lagi kalau perlu!",
  },
  place: {
    goal: "fountain",
    hint: "Batu bulan melayang bersama Lumi. Di puncak tiang air mancur ada tempat kosong berbentuk bulan...",
    hint2: "Bawa batu bulan ke Air Mancur Bulan, lalu tekan Aksi.",
  },
  read: {
    goal: "glow:carving",
    hint: "Batu bertulis di dekat air mancur penuh gambar, tapi semuanya tertutup bayangan malam.",
    hint2: "Terbang ke batu bertulis, lalu pakai Cahaya. Lihat urutan gambar bulannya!",
  },
  spouts: {
    goal: "gust:spout",
    hint: "Bulan tumbuh setiap malam: mula-mula tipis, lalu separuh, lalu bulat penuh. Tiga bunga batu di air mancur menunggu angin dengan urutan yang sama...",
    hint2: "Tiup bunga batu sesuai urutan bulan: bulan sabit (kanan), bulan separuh (kiri), lalu bulan purnama (belakang). Lupa? Pakai Cahaya di batu bertulis.",
  },
  moon: {
    goal: "glow:fountain",
    hint: "Air menari, bunga batu terbuka, batu bulan menunggu... Bulan di langit ingin melihat cahaya dari bawah.",
    hint2: "Terbang ke Air Mancur Bulan, lalu pakai Cahaya!",
  },
};

export default function oasisBulan({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx, SP = world.spoutW;
  s.actors = { pebble, biscuit };
  pebble.scripted = false;
  if (biscuit) {
    biscuit.scripted = true;
    biscuit.mode = "sleep";
    biscuit.height = 0;
    biscuit.sitting = false;
  }
  const F = { watered: false, palm: false, awake: false, over: false, stoneOut: false, placed: false, lilies: false, spring: false, drift: false, dune: false, read: false, spouts: false, full: false };
  let chain = "B", busy = false, prog = 0, flip = 0, glowCd = 0, home = null, said = { dam: false, full: false }, spoutWarn = 0;

  const dist = (x, y) => Math.hypot(lumi.x - x, lumi.y - y);
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const alt = (a, b) => (flip++ % 2 ? b : a);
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
  const nearPond = () => inEllipse(POND, lumi.x, lumi.y, 10);
  const asleep = () => !F.awake;

  const slide = (a, p, speed) => {
    const fx0 = a.x, fy0 = a.y, d = Math.hypot(p.x - fx0, p.y - fy0) || 1;
    return tween(d / speed, (k) => {
      a.x = fx0 + (p.x - fx0) * k;
      a.y = fy0 + (p.y - fy0) * k;
    }, ease.linear);
  };
  const catGo = (p, speed = 45) => {
    biscuit.face = Math.sign(p.x - biscuit.x) || biscuit.face;
    return biscuit.go ? biscuit.go(p, { speed }) : slide(biscuit, p, speed);
  };
  const catJump = (p, h1, peak = 6, dur = 0.6) => {
    const x0 = biscuit.x, y0 = biscuit.y, h0 = biscuit.height ?? 0;
    biscuit.face = Math.sign(p.x - x0) || biscuit.face;
    biscuit.act?.("pounce", dur);
    return tween(dur, (k) => {
      biscuit.x = x0 + (p.x - x0) * k;
      biscuit.y = y0 + (p.y - y0) * k;
      biscuit.height = h0 + (h1 - h0) * k + Math.sin(k * Math.PI) * peak;
    }, ease.linear);
  };
  const pebGo = (x, y, o = {}) => pebble.go({ x, y }, { speed: 50, ...o });
  const pebFree = (stops, y) => {
    pebble.y = y;
    pebble.stops = stops;
    pebble.scripted = false;
  };

  function next() {
    const a = !F.lilies ? "lilies" : !F.spring ? "gnaw" : !F.drift ? "channel" : !F.dune ? "dune" : null;
    let b = null;
    if (!F.placed) {
      if (!F.watered) b = s.carry === "water" ? "pour" : "scoop";
      else if (!F.palm) b = "palm";
      else if (!F.awake) b = "warm";
      else if (!F.over) b = "ridge";
      else if (!F.stoneOut) b = "arch";
      else if (s.carry !== "stone") b = "float";
      else if (F.dune) b = "place";
    }
    if (a || b) return chain === "A" ? a ?? b : b ?? a;
    if (!F.read) return "read";
    if (!F.spouts) return "spouts";
    return "moon";
  }

  function refresh() {
    const n = next();
    if (n === "scoop" && api.step === "intro") return;
    if (n !== api.step) goTo(n);
  }

  async function pour() {
    chain = "B";
    await lumi.flyTo({ x: P.SAPLING[0] - 8, y: P.SAPLING[1] + 10 });
    const ca = s.carryAt, from = { x: ca.x, y: ca.y, z: ca.z };
    s.carry = "pour";
    await tween(0.6, (k) => {
      ca.x = from.x + (P.SAPLING[0] + 0.5 - from.x) * k;
      ca.y = from.y + (12 - from.y) * k;
      ca.z = from.z + (P.SAPLING[1] + 0.5 - from.z) * k;
    }, ease.inOut);
    s.carry = null;
    s.blob = 0;
    pop();
    splash();
    for (let i = 0; i < 18; i++) fx.splash.emit(P.SAPLING[0] + (Math.random() - 0.5) * 4, 11, P.SAPLING[1] + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 14, Math.random() * 6, (Math.random() - 0.5) * 14, 0.7 + Math.random() * 0.5, 0.8, 0x8ff0ff);
    await wait(0.4);
    gulp();
    await tween(1, (k) => (s.sap = k), ease.out);
    F.watered = true;
    say("Glek, glek, glek! Pohon kurma kecil minum airnya. Daunnya jadi hijau segar!", 5);
    await wait(1.4);
    refresh();
  }

  async function growPalm() {
    chain = "B";
    sprout();
    lumi.flyTo({ x: P.SAPLING[0] - 14, y: P.SAPLING[1] + 14 });
    await tween(2.4, (k) => {
      s.palm = k;
      if (Math.random() < 0.3) fx.glint.emit(P.SAPLING[0] + k * 12 + (Math.random() - 0.5) * 6, k * 22, P.SAPLING[1] + (Math.random() - 0.5) * 6, 0, 4, 0, 0.9, 0.8, 0xb8ff8a);
    }, ease.out);
    s.palm = 1;
    chime();
    vfx.spawn("collect-burst", P.SAPLING[0] + 14, P.SAPLING[1], { height: 24 });
    F.palm = true;
    say("Wah! Pohon kurmanya tinggi sekali! Batangnya melengkung sampai ke puncak bukit pasir.", 5);
    await wait(1.6);
    refresh();
  }

  async function wakeCat() {
    chain = "B";
    F.awake = true;
    say("Cahaya Lumi hangat sekali... Biscuit menggeliat. Hoaam!", 4);
    yawn();
    await (biscuit.wake?.() ?? wait(1.2));
    biscuit.mode = "awake";
    meow();
    glowOff();
    vfx.spawn("collect-burst", biscuit.x, biscuit.y, { height: 10 });
    say("Biscuit bangun! Meong! Badannya hangat lagi, dan dia siap membantu.", 5);
    await wait(1.4);
    refresh();
  }

  async function overRidge() {
    chain = "B";
    say("Ayo Pebble, naik ke punggung Biscuit!", 4);
    pebble.scripted = true;
    lumi.flyTo({ x: 150, y: 104 });
    await pebGo(biscuit.x - 4, biscuit.y + 2, { speed: 60 });
    squeak();
    await pebGo(biscuit.x, biscuit.y, { hop: 0, speed: 30 });
    pebble.riding = biscuit;
    await wait(0.4);
    await catGo({ x: P.HOP[0][0], y: P.HOP[0][1] }, 50);
    lumi.flyTo({ x: 186, y: 104 });
    await catJump({ x: P.HOP[1][0], y: P.HOP[1][1] }, 10, 5);
    await wait(0.25);
    await catJump({ x: P.HOP[2][0], y: P.HOP[2][1] }, groundY(P.HOP[2][0], P.HOP[2][1]) + 1, 5);
    sandHiss();
    await wait(0.2);
    await catJump({ x: P.HOP[3][0], y: P.HOP[3][1] }, 0, 6, 0.75);
    thunk();
    for (let i = 0; i < 10; i++) fx.sand.emit(P.HOP[3][0] + (Math.random() - 0.5) * 6, 1, P.HOP[3][1] + (Math.random() - 0.5) * 4, (Math.random() - 0.5) * 16, 6 + Math.random() * 8, (Math.random() - 0.5) * 10, 0.8, 0.8, 0xe6cc9c);
    pebble.riding = null;
    pebble.x = P.HOP[3][0] - 6;
    pebble.y = P.HOP[3][1] + 4;
    F.over = true;
    squeak();
    say("Hup! Biscuit melompat dari pohon kurma ke balik bukit pasir. Pebble tidak basah sama sekali!", 5);
    await wait(1.2);
    refresh();
  }

  async function openArch() {
    chain = "B";
    const A = P.ARCH;
    lumi.flyTo({ x: A[0] - 18, y: A[1] + 26 });
    say("Biscuit, duduk di batu tapak kaki. Pebble, masuk lewat lubang kecil!", 5);
    await catGo({ x: P.PLATE[0], y: P.PLATE[1] }, 45);
    biscuit.sitting = true;
    biscuit.act?.("sit");
    grind();
    await Promise.all([tween(0.8, (k) => (s.plate = k), ease.out), tween(1.4, (k) => (s.grate = k), ease.inOut)]);
    await pebGo(A[0] + 7, A[1] + 9, { speed: 55 });
    squeak();
    await pebGo(A[0] + 7, A[1] + 5, { speed: 20 });
    pebble.x = A[0] + 1;
    pebble.y = A[1] - 6;
    await wait(0.5);
    const from = { ...s.stoneAt }, to = { x: P.STONE_OUT[0], y: groundY(P.STONE_OUT[0], P.STONE_OUT[1]) + 3.6, z: P.STONE_OUT[1] };
    grind();
    await Promise.all([
      pebble.go({ x: A[0] + 1, y: A[1] + 9 }, { speed: 9, anim: "push", face: 1 }),
      tween(1.6, (k) => {
        s.stoneAt.x = from.x + (to.x - from.x) * k;
        s.stoneAt.y = from.y + (to.y - from.y) * k;
        s.stoneAt.z = from.z + (to.z - from.z) * k;
      }, ease.inOut),
    ]);
    s.stoneMode = "out";
    F.stoneOut = true;
    chime();
    vfx.spawn("collect-burst", to.x, to.z, { height: 6 });
    biscuit.sitting = false;
    tween(0.8, (k) => (s.plate = 1 - k), ease.out);
    tween(1.2, (k) => (s.grate = 1 - k), ease.inOut).then(thunk);
    say("Batu bulan keluar! Biscuit yang berat dan Pebble yang mungil bekerja sama. Hebat!", 5);
    home = goHome();
    await wait(1.4);
    refresh();
  }

  async function goHome() {
    await wait(1.2);
    await pebGo(P.HOP[3][0], P.HOP[3][1] + 4, { speed: 50 });
    await catGo({ x: P.HOP[3][0], y: P.HOP[3][1] }, 50);
    pebble.riding = biscuit;
    await catJump({ x: P.HOP[2][0], y: P.HOP[2][1] }, groundY(P.HOP[2][0], P.HOP[2][1]) + 1, 6, 0.75);
    await catJump({ x: P.HOP[1][0], y: P.HOP[1][1] }, 10, 4);
    await catJump({ x: P.HOP[0][0], y: P.HOP[0][1] }, 0, 5);
    pebble.riding = null;
    pebble.x = P.HOP[0][0] - 5;
    pebble.y = P.HOP[0][1] + 3;
    await Promise.all([catGo({ x: P.CAT_REST[0], y: P.CAT_REST[1] }, 45), pebGo(P.PEB_REST[0], P.PEB_REST[1], { speed: 45 })]);
    biscuit.act?.("purr");
    if (api.step !== "done") pebFree([130, 146, 136, 150], P.PEB_REST[1]);
    home = null;
  }

  async function floatStone() {
    chain = "B";
    s.carryAt.x = s.stoneAt.x;
    s.carryAt.y = s.stoneAt.y;
    s.carryAt.z = s.stoneAt.z;
    s.carry = "stone";
    s.stoneMode = "float";
    pop();
    bloop();
    say("Batu bulan masuk ke gelembung dan melayang! Sekarang batunya ikut ke mana Lumi terbang.", 5);
    await wait(1.2);
    refresh();
  }

  async function place() {
    chain = "B";
    await lumi.flyTo({ x: FOUNT.x, y: FOUNT.z + 20 });
    const from = { ...s.stoneAt }, to = { x: FOUNT.x + 0.5, y: world.PILLAR_TOP + 4.5, z: FOUNT.z + 0.5 };
    s.carry = null;
    s.stoneMode = "tween";
    await tween(1.1, (k) => {
      s.stoneAt.x = from.x + (to.x - from.x) * k;
      s.stoneAt.y = from.y + (to.y - from.y) * k + Math.sin(k * Math.PI) * 5;
      s.stoneAt.z = from.z + (to.z - from.z) * k;
    }, ease.inOut);
    s.stoneMode = "placed";
    pop();
    click();
    await tween(1.2, (k) => (s.stoneGlow = k), ease.out);
    chime();
    vfx.spawn("collect-burst", to.x, to.z, { height: to.y });
    F.placed = true;
    say("Klik! Batu bulan duduk di puncak air mancur dan bersinar lembut.", 5);
    await wait(1.4);
    refresh();
  }

  async function gnawRope() {
    chain = "A";
    say("Pebble, ayo lewat jalan daun!", 4);
    pebble.scripted = true;
    lumi.flyTo({ x: 74, y: 128 });
    await pebGo(P.SHORE[0], P.SHORE[1], { speed: 60 });
    for (const [x, z] of P.LILY) await pebGo(x, z, { speed: 40 });
    await pebGo(P.SPRING[0] + 6, P.SPRING[1] + 4, { speed: 40 });
    gnaw();
    await pebGo(P.SPRING[0] + 5, P.SPRING[1] + 3, { speed: 1.5, anim: "push", face: -1 });
    s.rope = false;
    squeak();
    s.plugAt = { x: -0.5, y: 0, z: -0.5, rz: 0 };
    gush();
    s.spring = 0.6;
    await tween(0.9, (k) => {
      s.plugAt.x = -0.5 - k * 9;
      s.plugAt.y = Math.sin(k * Math.PI) * 14 - k * 4;
      s.plugAt.rz = k * 6;
    }, ease.linear);
    splash();
    s.plugAt.y = -3;
    tween(3, (k) => (s.pondRise = k), ease.inOut);
    await wait(1.2);
    s.spring = 1;
    F.spring = true;
    say("Byur! Mata airnya menyembur! Kolam oasis jadi penuh, dan airnya masuk ke parit batu.", 6);
    const back = [...P.LILY].reverse();
    (async () => {
      for (const [x, z] of back) await pebGo(x, z, { speed: 40 });
      await pebGo(P.SHORE[0], P.SHORE[1], { speed: 45 });
      if (!pebble.riding && api.step !== "done" && !busy) pebFree([96, 116, 104, 120], 132);
    })();
    await wait(2);
    refresh();
  }

  async function growLilies() {
    chain = "A";
    sprout();
    await tween(2, (k) => (s.lily = k), ease.out);
    s.lily = 1;
    chime();
    for (const [x, z] of P.LILY) vfx.spawn("poof", x, z, { height: 1 });
    F.lilies = true;
    say("Kuncupnya mekar! Daun teratai besar membentuk jalan ke pulau kecil.", 5);
    await wait(1.4);
    refresh();
  }

  function blowDrift() {
    chain = "A";
    whoosh();
    sandHiss();
    const f = face();
    for (let i = 0; i < 26; i++) fx.sand.emit(P.DRIFT[0] + (Math.random() - 0.5) * 16, 1 + Math.random() * 4, P.DRIFT[1] + (Math.random() - 0.5) * 12, f.x * (30 + Math.random() * 40), 6 + Math.random() * 10, f.y * (30 + Math.random() * 40), 1 + Math.random(), 1.2, 0xe6cc9c);
    F.drift = true;
    tween(0.9, (k) => (s.drift = 1 - k), ease.out).then(() => {
      say(F.spring ? "Wusss! Parit batunya bersih. Airnya mengalir lagi!" : "Wusss! Parit batu tua kelihatan lagi... tapi masih kering.", 5);
      wait(1.2).then(() => api.step !== "done" && !busy && refresh());
    });
  }

  function blowDune() {
    chain = "A";
    whoosh(0.12);
    sandHiss();
    const f = face(), half = s.dune > 0.6;
    for (let i = 0; i < 40; i++) fx.sand.emit(DUNE.x + (Math.random() - 0.5) * 36, 2 + Math.random() * 10, DUNE.z + (Math.random() - 0.5) * 30, f.x * (30 + Math.random() * 40), 8 + Math.random() * 14, f.y * (30 + Math.random() * 40) - 10, 1.2 + Math.random() * 1.2, 1.4, Math.random() < 0.5 ? 0xe6cc9c : 0xf2dcb0);
    const from = s.dune, to = half ? 0.5 : 0;
    if (!half) F.dune = true;
    tween(1.1, (k) => (s.dune = from + (to - from) * k), ease.out).then(() => {
      if (half) return say("Wusss! Separuh pasirnya terbang... ada tiang batu di bawahnya! Pasirnya masih banyak.", 5);
      chime();
      vfx.spawn("collect-burst", FOUNT.x, FOUNT.z + 10, { height: 8 });
      say("Wusss! Bukit pasirnya hilang. Lihat! Air Mancur Bulan yang tua dan cantik!", 5);
      wait(1.4).then(() => api.step !== "done" && !busy && refresh());
    });
  }

  async function readCarving() {
    await lumi.flyTo({ x: P.CARVING[0] + 4, y: P.CARVING[1] + 14 });
    tween(1, (k) => (s.read = Math.max(s.read, k)), ease.out);
    await wait(0.6);
    for (let ph = 0; ph < 3; ph++) {
      s.glyph[ph] = 1;
      if (F.dune) s.spoutFlash[ORDER[ph]] = 1;
      bell(ph);
      fx.glint.emit(P.CARVING[0], 16 - ph * 5, P.CARVING[1] + 3, 0, 5, 2, 1.2, 0.9, 0xbfe8ff);
      await wait(0.95);
    }
    glowOff();
    if (!F.dune) return say("Gambarnya bercerita: bulan sabit, bulan separuh, lalu bulan purnama... dan semuanya menunjuk ke bukit pasir besar.", 6);
    const first = !F.read;
    F.read = true;
    prog = 0;
    say("Bulan sabit, bulan separuh, bulan purnama! Gambar yang sama ada di tiga bunga batu air mancur.", 6);
    await wait(1.2);
    if (first) refresh();
  }

  function openSpout(i) {
    if (!F.dune) return;
    if (F.spouts) return say("Bunga batunya sudah terbuka semua. Wusss!", 3);
    const ph = SPOUT_PHASE[i];
    if (ORDER.indexOf(i) < prog) return say(`Bunga batu ${PHASE[ph]} sudah terbuka!`, 3);
    if (ORDER[prog] === i) {
      tween(0.7, (k) => (s.spout[i] = Math.max(s.spout[i], k)), ease.out);
      s.spoutFlash[i] = 1;
      bell(ph);
      prog++;
      if (prog >= 3) {
        F.spouts = true;
        go(async () => {
          await wait(0.8);
          chime();
          click();
          say("Ketiga bunga batu terbuka! Klik, klik, klik!", 5);
          await wait(1.4);
          refresh();
        });
      } else say(prog === 1 ? `Bunga batu ${PHASE[ph]} terbuka! Ting!` : `Ting! Bunga batu ${PHASE[ph]} juga terbuka!`, 3);
      return;
    }
    for (let j = 0; j < 3; j++) {
      const v = s.spout[j];
      if (v > 0) tween(0.5, (k) => (s.spout[j] = v * (1 - k)), ease.out);
    }
    s.spoutFlash[i] = 1;
    prog = 0;
    thunk();
    say(spoutWarn++ % 2 ? "Klik... bunga batunya menutup lagi. Ingat, bulan tumbuh dari yang paling tipis." : "Klik... semua bunga batu menutup lagi. Urutannya belum pas. Lihat lagi gambar di batu bertulis.", 6);
  }

  async function finale() {
    await lumi.flyTo({ x: FOUNT.x, y: FOUNT.z + 22 });
    harp();
    say("Bulan melihat cahaya Lumi... dan membalas dengan sinarnya!", 5);
    s.beam = 0.01;
    await tween(1.4, (k) => (s.beam = k), ease.out);
    glowOff();
    if (home) await home;
    pebble.scripted = true;
    pebGo(FOUNT.x - 14, FOUNT.z + 26, { speed: 55 });
    catGo({ x: FOUNT.x + 16, y: FOUNT.z + 26 }, 55);
    gush();
    await tween(3.4, (k) => {
      s.finale = k;
      s.bloom = Math.min(1, k * 1.3);
    }, ease.inOut);
    biscuit.act?.("purr");
    purr();
    await celebrate("Hore! Air Mancur Bulan menari lagi, dan Oasis Bulan bersinar di bawah cahaya bulan purnama!");
  }

  function ready() {
    return F.placed && F.spouts && s.fill >= 1;
  }

  function fountainGlow() {
    if (!F.dune) return say("Pasir di bukit itu berkilau sedikit... ada ujung tiang batu yang mencuat.", 4);
    if (ready()) return go(finale);
    if (!F.placed) return say("Air mancurnya terang sebentar... tapi tempat di puncak tiangnya masih kosong.", 4);
    if (s.fill < 1) return say(F.spring && F.drift ? "Airnya masih mengisi kolam air mancur. Tunggu sebentar..." : "Batu bulan bersinar... tapi kolam air mancurnya masih kering.", 4);
    return say("Batu bulan berkedip... tiga bunga batu masih kuncup.", 4);
  }

  function aim(list) {
    const f = face();
    let best = null, bs = Infinity;
    for (const t of list) {
      if (t.skip) continue;
      const dx = t.x - lumi.x, dz = t.z - lumi.y, d = Math.hypot(dx, dz);
      if (d > t.reach) continue;
      const dot = d < (t.sharp ? 4 : 9) ? 1 : (dx * f.x + dz * f.y) / d;
      if (dot < 0.2) continue;
      const sc = (d - (t.pad ?? 0)) * (t.sharp ? 1 + 6 * (1 - dot) : 2 - dot);
      if (sc < bs) {
        bs = sc;
        best = t;
      }
    }
    return best;
  }

  const GT = [
    { id: "drift", x: P.DRIFT[0], z: P.DRIFT[1], reach: 60, pad: 6 },
    { id: "dune", x: DUNE.x, z: DUNE.z + 8, reach: 78, pad: 16 },
    { id: "sp0", i: 0, x: SP[0][0], z: SP[0][1], reach: 46, sharp: true, pad: 10 },
    { id: "sp1", i: 1, x: SP[1][0], z: SP[1][1], reach: 46, sharp: true, pad: 10 },
    { id: "sp2", i: 2, x: SP[2][0], z: SP[2][1], reach: 46, sharp: true, pad: 10 },
    { id: "scarab", x: 0, z: 0, reach: 50 },
    { id: "biscuit", x: 0, z: 0, reach: 40 },
    { id: "pebble", x: 0, z: 0, reach: 28 },
    { id: "tock", x: P.TOCK[0], z: P.TOCK[1], reach: 30 },
    { id: "palm", x: P.SAPLING[0], z: P.SAPLING[1], reach: 36 },
    { id: "pond", x: 76, z: 112, reach: 46, pad: 10 },
    { id: "carving", x: P.CARVING[0], z: P.CARVING[1], reach: 36 },
    { id: "camel", x: P.CAMEL[0], z: P.CAMEL[1], reach: 42 },
    { id: "statue", x: P.STATUE[0], z: P.STATUE[1], reach: 42 },
    { id: "cactus", x: P.CACTUS[0], z: P.CACTUS[1], reach: 32 },
    { id: "stone", x: 0, z: 0, reach: 36 },
    { id: "arch", x: P.ARCH[0], z: P.ARCH[1], reach: 40 },
  ];
  const G = {};
  for (const t of GT) G[t.id] = t;

  function gust() {
    G.drift.skip = s.drift < 0.1;
    G.dune.skip = s.dune < 0.1;
    for (let i = 0; i < 3; i++) G[`sp${i}`].skip = !F.dune || (!F.spouts && s.spout[i] > 0.5 && ORDER.indexOf(i) < prog);
    G.scarab.x = world.scarab.x;
    G.scarab.z = world.scarab.z;
    G.biscuit.x = biscuit.x;
    G.biscuit.z = biscuit.y;
    G.pebble.x = pebble.x;
    G.pebble.z = pebble.y;
    G.stone.skip = s.stoneMode !== "out";
    G.stone.x = s.stoneAt.x;
    G.stone.z = s.stoneAt.z;
    const t = aim(GT);
    if (!t) return;
    switch (t.id) {
      case "drift":
        return blowDrift();
      case "dune":
        return blowDune();
      case "sp0":
      case "sp1":
      case "sp2":
        return openSpout(t.i);
      case "scarab":
        return say(alt("Wusss! Bola pasir kumbang menggelinding jauh! Kumbangnya berlari mengejar. Hihi.", "Kumbang kecil itu menggerutu dan mendorong bolanya lagi. Dorong, dorong!"), 4);
      case "biscuit":
        if (asleep()) return say("Bulu Biscuit berkibar... dia meringkuk makin kecil. Brr, anginnya dingin!", 4);
        return say("Kumis Biscuit bergoyang. Dia bersin kecil. Hacih!", 3);
      case "pebble":
        return say("Telinga Pebble berkibar-kibar. Ciit! Geli!", 3);
      case "tock":
        return say("Hu-huu! Bulu Tock jadi berantakan! Hihi.", 3);
      case "palm":
        return say(F.palm ? "Daun pohon kurma berdesir. Srrr..." : F.watered ? "Daun kecilnya bergoyang. Dia ingin jadi besar!" : "Daun keringnya bergoyang lemas. Pohon kecil itu haus sekali.", 4);
      case "pond":
        return say("Air kolam berkerut-kerut kena angin. Bayangan bulan ikut menari!", 4);
      case "carving":
        return say("Debu terbang dari batu bertulis... tapi gambarnya masih gelap.", 4);
      case "camel":
        return say("Wuuu! Angin bersiul di antara punuk batu unta.", 3);
      case "statue":
        return say("Pasir terbang dari kepala patung kucing. Matanya biru berkilau!", 3);
      case "cactus":
        return say("Kaktusnya tidak bergerak sedikit pun. Dia kuat sekali!", 3);
      case "stone":
        return say("Batu bulan terlalu berat untuk ditiup angin.", 3);
      case "arch":
        return say("Angin masuk ke celah jeruji... huuu! Batu bulan di dalam bersinar.", 3);
    }
  }

  function grow() {
    if (!F.lilies && (dist(73, 114) < 38 || P.LILY.some(([x, z]) => dist(x, z) < 26))) return go(growLilies);
    if (dist(P.SAPLING[0], P.SAPLING[1]) < 34) {
      if (F.palm) return say("Pohon kurmanya sudah tinggi sekali!", 3);
      if (F.watered) return go(growPalm);
      return say(s.carry === "water" ? "Pohon kecil itu terlalu haus untuk tumbuh. Beri dia minum dulu!" : "Tanahnya kering sekali. Pohon kecil itu terlalu haus untuk tumbuh.", 4);
    }
    if (dist(P.CACTUS[0], P.CACTUS[1]) < 30) {
      if (s.cactus < 1) tween(1, (k) => (s.cactus = Math.max(s.cactus, k)), ease.out);
      return say("Kaktusnya berbunga merah muda! Cantik... tapi aduh, durinya!", 4);
    }
    if (biscuit && dist(biscuit.x, biscuit.y) < 30) return say(asleep() ? "Rumput kecil tumbuh di sekitar Biscuit. Dia tetap tidur meringkuk." : "Rumput kecil menggelitik hidung Biscuit. Hacih!", 4);
    if (dist(FOUNT.x, FOUNT.z + 14) < 36 && s.finale < 0.5) return say("Kuncup bunga bulan mengintip dari pasir... mereka ingin minum air mancur dulu.", 4);
    if (nearPond()) return say("Ilalang di tepi kolam jadi lebih tinggi sebentar. Srrr...", 3);
    if (dist(P.CAMEL[0], P.CAMEL[1]) < 32) return say("Batu tidak bisa tumbuh, hihi. Untanya tetap kecil.", 3);
  }

  function bubble() {
    if (s.carry === "stone") return say("Batu bulan sudah ada di dalam gelembung.", 3);
    if (s.carry === "water") {
      if (!F.watered && dist(P.SAPLING[0], P.SAPLING[1]) < 30) return go(pour);
      s.carry = null;
      pop();
      splash(0.08);
      const ca = s.carryAt;
      for (let i = 0; i < 12; i++) fx.splash.emit(ca.x, ca.y, ca.z, (Math.random() - 0.5) * 16, Math.random() * 8, (Math.random() - 0.5) * 16, 0.6, 0.8, 0x8ff0ff);
      if (api.step === "pour") wait(1.2).then(() => api.step !== "done" && !busy && refresh());
      if (F.dune && dist(FOUNT.x, FOUNT.z) < 30 && s.fill < 1) return say("Plop! Airnya sedikit sekali untuk air mancur sebesar ini. Air mancur butuh banyak air...", 5);
      return say("Plop! Gelembung airnya pecah dan membasahi pasir.", 4);
    }
    if (s.stoneMode === "out" && dist(s.stoneAt.x, s.stoneAt.z) < 30) return go(floatStone);
    if (nearPond()) {
      s.carryAt.x = lumi.x + 4;
      s.carryAt.y = 4;
      s.carryAt.z = lumi.y + 5;
      s.carry = "water";
      bloop();
      for (let i = 0; i < 10; i++) fx.splash.emit(lumi.x + (Math.random() - 0.5) * 6, -0.5, lumi.y + 5 + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 8, 10 + Math.random() * 10, (Math.random() - 0.5) * 8, 0.6, 0.7, 0x9ff0ff);
      if (!F.watered) {
        chain = "B";
        say("Blup! Gelembung ajaib penuh air oasis. Airnya ikut terbang bersama Lumi!", 4);
        wait(0.8).then(() => api.step !== "done" && !busy && refresh());
      } else say("Blup! Lumi membawa gelembung air. Semua tanaman sudah minum, sih.", 4);
      return;
    }
    if (s.stoneMode === "inside" && dist(P.ARCH[0], P.ARCH[1]) < 34) return say("Batu bulan ada di balik jeruji. Gelembungnya tidak bisa masuk.", 4);
    if (biscuit && dist(biscuit.x, biscuit.y) < 28) return say(asleep() ? "Gelembung kecil mendarat di hidung Biscuit... pop! Dia tetap mendengkur." : "Biscuit menepuk gelembungnya. Pop! Hihi.", 4);
    if (dist(pebble.x, pebble.y) < 24) return say("Pebble melayang sebentar di dalam gelembung. Ciit! Lalu turun pelan-pelan.", 4);
    if (dist(world.scarab.x, world.scarab.z) < 26) return say("Bola pasir kumbang melayang sebentar! Kumbangnya bingung. Hihi.", 4);
  }

  function glow() {
    if (!lumi.glowing) return;
    if (biscuit && asleep() && dist(biscuit.x, biscuit.y) < 36) return go(wakeCat);
    if (dist(P.CARVING[0], P.CARVING[1]) < 30) return go(readCarving);
    if (dist(FOUNT.x, FOUNT.z) < 38) return fountainGlow();
    if (s.stoneMode === "inside" && dist(P.ARCH[0], P.ARCH[1]) < 34) return say("Cahaya masuk ke celah jeruji... ada batu bulan bersinar di dalam!", 4);
    if (nearPond()) return say("Air kolam berkilau seperti langit penuh bintang.", 3);
    if (dist(P.STATUE[0], P.STATUE[1]) < 32) return say("Mata patung kucing berkilau biru... cantik, tapi diam saja.", 4);
    if (dist(P.CAMEL[0], P.CAMEL[1]) < 32) return say("Bayangan batunya jadi seperti unta sungguhan! Hihi.", 3);
    if (dist(world.scarab.x, world.scarab.z) < 26) return say("Punggung kumbang berkilau hijau seperti permata!", 3);
    if (!F.watered && dist(P.SAPLING[0], P.SAPLING[1]) < 30) return say("Pohon kecil itu tidak butuh cahaya. Dia butuh sesuatu yang basah...", 4);
  }

  function catAct() {
    if (!biscuit) return;
    if (asleep()) return say(s.carry === "water" ? "Ssst, Biscuit tidur. Hati-hati, Biscuit tidak suka air!" : "Biscuit tidur meringkuk. Badannya dingin sekali... brr.", 4);
    if (s.carry === "water") return say("Biscuit mundur pelan-pelan. Dia tidak suka air! Hihi.", 4);
    if (home) return say("Biscuit dan Pebble sedang pulang dari balik bukit pasir.", 3);
    if (!F.palm) return say("Biscuit menatap bukit pasir... terlalu tinggi untuk dilompati. Jalan di dekat kolam kecil basah. Iih, Biscuit tidak suka air!", 6);
    if (!F.over) return go(overRidge);
    if (!F.stoneOut) return go(openArch);
    biscuit.act?.("purr");
    purr();
    return say(alt("Purrr... Biscuit menggosokkan kepalanya ke Lumi.", "Biscuit mengeong pelan. Meong!"), 3);
  }

  function onAction(tag) {
    switch (tag) {
      case "gust":
        return gust();
      case "grow":
        return grow();
      case "bubble":
        return bubble();
      case "glow":
        return glow();
      case "biscuit":
        return catAct();
      case "pebble":
        if (F.lilies && !F.spring) return go(gnawRope);
        if (F.awake && F.palm && !F.over && !home) return go(overRidge);
        if (F.over && !F.stoneOut) return go(openArch);
        return say(alt("Pebble siap membantu! Ciit!", "Pebble mengendus pasir. Hmm, bau air!"), 3);
      case "pond":
        if (s.carry === "water") {
          s.carry = null;
          splash(0.08);
          if (api.step === "pour") wait(1.2).then(() => api.step !== "done" && !busy && refresh());
          return say("Plung! Lumi menuang airnya kembali ke kolam.", 3);
        }
        return say("Airnya dingin dan jernih. Tangan peri terlalu kecil untuk membawa air...", 4);
      case "spring":
        if (F.spring) return say("Mata airnya menyembur gembira. Blub, blub!", 3);
        if (!F.lilies) return say("Ada tutup kayu diikat tali di mata air. Talinya kencang sekali untuk tangan peri. Gigi Pebble tajam... tapi Pebble tidak bisa berenang.", 6);
        return go(gnawRope);
      case "palm":
        if (s.carry === "water" && !F.watered) return go(pour);
        if (!F.watered) return say("Pohon kurma kecil ini layu dan haus. Daunnya kuning kering.", 4);
        if (!F.palm) return say("Pohon kecil itu sudah minum. Daunnya hijau segar!", 3);
        if (F.awake && !F.over && !home) return go(overRidge);
        return say("Pohon kurmanya tinggi dan melengkung seperti jembatan ke bukit pasir.", 4);
      case "drift":
        return say("Pasir menimbun parit batu tua. Pasirnya halus dan ringan sekali.", 4);
      case "fountain":
        if (s.carry === "stone") return F.dune ? go(place) : say("Air mancurnya masih tertimbun pasir. Batu bulan belum punya tempat.", 4);
        if (!F.dune) return say("Bukit pasir besar. Ada ujung tiang batu yang mencuat dari atasnya...", 4);
        if (!F.placed) return say("Air Mancur Bulan! Di puncak tiangnya ada tempat kosong berbentuk bulan.", 4);
        if (s.fill < 1) return say("Kolam air mancurnya masih kering.", 3);
        if (!F.spouts) return say("Ada tiga bunga batu yang masih kuncup di tepi air mancur.", 4);
        return say("Air mancurnya menunggu cahaya...", 3);
      case "carving":
        if (lumi.glowing) return go(readCarving);
        return say("Batu bertulis. Gambarnya tertutup bayangan malam, tidak kelihatan.", 4);
      case "arch":
      case "plate":
        if (F.stoneOut) return say("Rumah batunya kosong sekarang. Batu bulan sudah keluar!", 3);
        if (F.over) return go(openArch);
        return say(tag === "plate" ? "Batu bergambar tapak kaki kucing. Lumi terlalu ringan untuk menekannya." : "Di dalam rumah batu ada batu bulan bersinar. Jerujinya berat, dan ada lubang kecil seukuran tikus.", 5);
      case "stone":
        return say("Batu bulan berat sekali. Lumi tidak bisa mengangkatnya dengan tangan.", 4);
      case "camel":
        return say("Batu ini mirip unta yang sedang duduk! Hihi.", 3);
      case "statue":
        return say(F.awake ? "Patung kucing raksasa! Biscuit menatapnya... lalu menjilat kakinya. Hihi." : "Patung kucing raksasa! Mirip Biscuit, ya?", 4);
      case "cactus":
        return say("Kaktus berduri. Aduh, jangan terlalu dekat!", 3);
      case "scarab":
        return say("Kumbang kecil mendorong bola pasir. Dorong, dorong!", 3);
    }
  }

  function hint(step, tier) {
    if (step === "spouts" && tier > 0 && prog > 0 && prog < 3) {
      const i = ORDER[prog];
      return `Bagus! Sekarang tiup bunga batu ${PHASE[SPOUT_PHASE[i]]} di ${SIDE[i]}.`;
    }
    if (step === "moon" && s.fill < 1) return "Airnya masih mengisi air mancur. Tunggu sebentar, lalu pakai Cahaya di Air Mancur Bulan.";
    if (step === "pour" && s.carry !== "water") return tier > 0 ? SCOOP2 : STEPS.scoop.hint;
    return undefined;
  }

  const SPLIT = {};
  for (const k in STEPS) {
    const g = STEPS[k].goal, i = g.indexOf(":");
    SPLIT[g] = i < 0 ? [null, g] : [g.slice(0, i), g.slice(i + 1)];
  }
  const gp = { x: 0, y: 0 };
  function pointOf(t) {
    switch (t) {
      case "pond": return gp.x = 80, gp.y = 116, gp;
      case "palm": return gp.x = P.SAPLING[0], gp.y = P.SAPLING[1] + 5, gp;
      case "biscuit": return gp.x = biscuit.x, gp.y = biscuit.y, gp;
      case "lily": return gp.x = 74, gp.y = 116, gp;
      case "drift": return gp.x = P.DRIFT[0], gp.y = P.DRIFT[1] + 6, gp;
      case "dune": return gp.x = DUNE.x, gp.y = DUNE.z + 24, gp;
      case "spout": {
        const i = ORDER[Math.min(prog, 2)];
        return gp.x = SP[i][0], gp.y = SP[i][1] + 6, gp;
      }
      case "carving": return gp.x = P.CARVING[0], gp.y = P.CARVING[1] + 6, gp;
      case "fountain": return gp.x = FOUNT.x, gp.y = FOUNT.z + 18, gp;
      case "stone": return gp.x = s.stoneAt.x, gp.y = s.stoneAt.z + 4, gp;
      case "arch": return gp.x = P.ARCH[0], gp.y = P.ARCH[1] + 12, gp;
      case "spring": return gp.x = P.SPRING[0], gp.y = P.SPRING[1] + 4, gp;
    }
    return null;
  }
  function goalPoint(goal) {
    const sp = SPLIT[goal];
    if (!sp) return null;
    const p = pointOf(sp[1]);
    if (sp[0] && p && Math.hypot(lumi.x - p.x, lumi.y - p.y) < 28) return ui.skillButton?.(sp[0]) ?? p;
    return p;
  }

  function update(dt) {
    if (api.step === "done") return;
    if (!F.full && s.fill >= 1) {
      F.full = true;
      if (!busy) {
        say("Byur! Air mengalir dari parit dan mengisi kolam Air Mancur Bulan!", 5);
        if (api.step === "moon") refresh();
      }
    }
    if (!said.dam && F.spring && F.drift && !F.dune && s.flow > 0.85) {
      said.dam = true;
      if (!busy) say("Airnya mengalir sampai ke bukit pasir besar... lalu tertahan di sana.", 5);
    }
    if (busy) return;
    glowCd -= dt;
    if (lumi.glowing && glowCd < 0) {
      glowCd = 0.5;
      if (biscuit && asleep() && dist(biscuit.x, biscuit.y) < 30) go(wakeCat);
      else if (api.step === "moon" && ready() && dist(FOUNT.x, FOUNT.z) < 32) go(finale);
    }
  }

  return { first: "intro", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
