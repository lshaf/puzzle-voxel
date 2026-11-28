import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import { flute, windBell, chimes, birdSong, cricket, splash, whoosh, gnaw, thunk, trickle, pop, blub, twinkle, creak, sprout } from "./sfx.js";
import { FLUTES, MELODY, SLOTS, GATE, P, POND, zone, groundAt, inPond } from "./layout.js";

const MEL = MELODY.map((i) => FLUTES[i].color).join(", ");

const STEPS = {
  wake: {
    goal: "cat|glow",
    hint: "Ada teman berbulu jingga yang meringkuk di batu yang basah embun. Brrr... dia butuh sesuatu yang hangat.",
    hint2: "Biscuit kedinginan di batu dekat kolam. Mungkin sinar hangat dari Lumi bisa membuatnya nyaman.",
    hint3: "Terbang ke dekat Biscuit, lalu nyalakan Cahaya.",
  },
  mist: {
    goal: "mist|gust",
    hint: "Kabut pagi menutup tangga batu seperti selimut tebal. Selimut bisa tersingkap, kan?",
    hint2: "Kabut tebal menutupi tangga batu. Coba buat sesuatu yang kencang bertiup ke arahnya.",
    hint3: "Terbang ke depan tangga batu, menghadap ke atas ke arah kabut, lalu pakai Tiup.",
  },
  calm: {
    goal: "koi|song",
    hint: "Ikan-ikan berkejaran dan membuat ombak kecil. Daun-daun bundar jadi berlarian ke mana-mana...",
    hint2: "Ikan koi di kolam terlalu riang. Mereka suka sesuatu yang lembut dan merdu.",
    hint3: "Terbang ke atas kolam koi, lalu pakai Nyanyi.",
  },
  bud: {
    goal: "bud|grow",
    hint: "Di tepi kolam ada kuncup kecil yang masih tidur. Dia bermimpi menjadi sangat lebar.",
    hint2: "Kuncup teratai di tepi kiri kolam ingin jadi besar. Sihir alam bisa membantunya.",
    hint3: "Terbang ke kuncup teratai di tepi kolam, lalu pakai Tumbuh.",
  },
  pads: {
    goal: "pad|gust",
    hint: "Pebble menunggu di pulau kecil. Lihat lingkaran riak di air... seperti tempat untuk sesuatu yang bundar dan mengapung.",
    hint2: "Daun teratai bisa jadi batu loncatan. Daunnya ringan... ia pergi ke mana angin mendorong.",
    hint3: "Terbang di belakang daun teratai, menghadap ke lingkaran riak, lalu pakai Tiup. Ulangi sampai tiga daun berjajar.",
  },
  cross: {
    goal: "pebble",
    hint: "Jembatan daun sudah siap. Siapa yang suka melompat dan sedang menunggu di pulau?",
    hint2: "Pebble bisa melompat lewat daun teratai. Dia hanya perlu diajak.",
    hint3: "Terbang ke dekat Pebble di pulau, lalu tekan Aksi.",
  },
  cricket: {
    goal: "flute1|shrink",
    hint: "Ada seruling yang bunyinya 'krik-krik'. Sepertinya ada tamu mungil di dalamnya... pintunya kecil sekali.",
    hint2: "Seruling jingga tersumbat. Lubangnya terlalu kecil untuk Lumi yang sekarang.",
    hint3: "Pakai Mengecil, terbang ke seruling jingga (kedua dari kiri), lalu tekan Aksi.",
  },
  water: {
    goal: "spout|bubble",
    hint: "Air menetes dari pipa bambu ke kolam batu. Air itu ingin jalan-jalan...",
    hint2: "Ada air jernih di kolam batu kecil. Lumi bisa membawanya kalau air itu dibungkus sesuatu yang bulat dan bening.",
    hint3: "Terbang ke kolam batu di bawah pipa bambu, lalu pakai Gelembung.",
  },
  pour: {
    goal: "flute4",
    hint: "Di ujung rak seruling ada tunas kecil. Tanahnya kering... dia haus sekali.",
    hint2: "Bawa air ke tunas bambu di ujung kanan rak seruling.",
    hint3: "Terbang ke tunas bambu sambil membawa gelembung air, lalu tekan Aksi.",
  },
  shoot: {
    goal: "flute4|grow",
    hint: "Tunas bambu sudah minum. Sekarang dia ingin setinggi teman-temannya...",
    hint2: "Tunas bambu di ujung rak bisa jadi seruling kelima. Dia menunggu sihir alam.",
    hint3: "Terbang ke tunas bambu, lalu pakai Tumbuh.",
  },
  segment: {
    goal: "flute2",
    hint: "Seruling kuning patah di atas. Potongannya dibawa teman kecil kita... tapi raknya terlalu tinggi untuk kaki mungil.",
    hint2: "Pebble membawa potongan seruling kuning. Dia butuh teman yang pandai melompat untuk naik ke rak.",
    hint3: "Terbang ke seruling kuning di tengah rak, lalu tekan Aksi. Biscuit akan menggendong Pebble ke rak.",
  },
  bell: {
    goal: "glint|bubble",
    hint: "Ada kilau kecil di dasar kolam. Benda yang tenggelam ingin naik ke permukaan...",
    hint2: "Lonceng angin hijau jatuh ke dasar kolam. Sesuatu yang bulat dan ringan bisa mengangkatnya.",
    hint3: "Terbang ke kilau emas di kolam dekat pulau, lalu pakai Gelembung.",
  },
  hang: {
    goal: "gate",
    hint: "Di gerbang bundar ada tiga kait. Satu kait di tengah masih kosong.",
    hint2: "Bawa lonceng hijau ke Gerbang Angin di teras paling atas.",
    hint3: "Terbang ke Gerbang Angin sambil membawa lonceng dalam gelembung, lalu tekan Aksi.",
  },
  ride: {
    goal: "cat",
    hint: "Teras paling atas tinggi sekali. Kaki kecil tidak bisa naik... tapi ada punggung berbulu yang pandai melompat.",
    hint2: "Pebble perlu naik ke teras atas dekat gerbang. Biscuit bisa membantu.",
    hint3: "Terbang ke Biscuit, lalu tekan Aksi. Pebble naik ke punggungnya dan Biscuit melompat ke teras atas.",
  },
  vine: {
    goal: "gate",
    hint: "Satu lonceng terikat sulur bunga. Dia ingin berayun bebas... siapa yang punya gigi kecil yang tajam?",
    hint2: "Sulur melilit lonceng kiri di gerbang. Pebble bisa memanjat dan menggigitnya.",
    hint3: "Terbang ke Gerbang Angin, lalu tekan Aksi. Pebble akan memanjat dan menggigit sulurnya.",
  },
  latch: {
    goal: "pedal",
    hint: "Palang kayu mengunci pintu gerbang, dan pasaknya terjepit. Di sampingnya ada batu yang menunggu sesuatu yang berat...",
    hint2: "Batu injakan di kanan gerbang butuh yang berat. Pasaknya butuh yang kecil dan kuat.",
    hint3: "Terbang ke batu injakan di kanan gerbang, lalu tekan Aksi. Biscuit duduk di sana, lalu Pebble mencabut pasaknya.",
  },
  lanterns: {
    goal: "lantern|glow",
    hint: "Semak bambu di kanan gelap dan berkabut. Ada yang bersembunyi di sana... dia takut gelap.",
    hint2: "Dua lentera batu di dekat semak bambu masih padam. Mereka suka sinar Lumi.",
    hint3: "Terbang ke setiap lentera batu di dekat semak bambu kanan, lalu nyalakan Cahaya.",
  },
  duet: {
    goal: "bird|song",
    hint: "Burung kecil mengintip dari semak. Dia bernyanyi... lalu diam, seperti menunggu jawaban.",
    hint2: "Burung bulbul ingin bernyanyi bersama. Tunggu dia selesai, lalu balas dengan suara Lumi.",
    hint3: "Terbang ke dekat bulbul. Setiap kali dia selesai bernyanyi, pakai Nyanyi. Lakukan tiga kali.",
  },
  perch: {
    goal: "perch|grow",
    hint: "Bulbul ingin duduk dekat seruling, tapi tiang bambu itu gundul. Tidak ada tempat untuk kakinya.",
    hint2: "Tiang bambu di samping rak seruling butuh ranting berdaun.",
    hint3: "Terbang ke tiang bambu di dekat kolam batu, lalu pakai Tumbuh.",
  },
  melody: {
    goal: "flute|gust",
    hint: "Bulbul menyanyikan lagu pagi. Seruling juga bisa bernyanyi... kalau angin masuk ke dalamnya, satu per satu.",
    hint2: "Mainkan lagu bulbul di seruling dengan angin. Ingat warna yang menyala. Tekan Aksi di bulbul untuk mendengar lagi.",
    hint3: `Terbang di depan seruling, lalu pakai Tiup ke arah seruling dengan urutan: ${MEL}.`,
  },
};

const BR = { O: ["wake", "mist"], A: ["calm", "bud", "pads", "cross"], B: ["cricket", "water", "pour", "shoot", "segment"], C: ["bell", "hang", "ride", "vine", "latch"], D: ["lanterns", "duet", "perch"] };
const NEED = {
  pads: ["calm", "bud"], cross: ["pads"], cricket: ["mist"], water: ["mist"], pour: ["water"], shoot: ["pour"], segment: ["cross", "wake", "mist"],
  hang: ["bell", "mist"], ride: ["cross", "wake", "mist"], vine: ["ride"], latch: ["ride"], lanterns: ["mist"], duet: ["lanterns"], perch: ["duet"],
};
const SPOT_P = { low: [[36, 52, 44, 60], 124], mid: [[82, 104, 90, 110], 94], top: [[110, 132, 118, 128], 50] };
const SPOT_C = { 0: [166, 116], 1: [118, 90], 2: [170, 52] };
const ST_LO = { x: 120, y: 117 }, ST_HI = { x: 120, y: 99 }, HOP_LO = { x: 158, y: 68 }, HOP_HI = { x: 158, y: 54 };

export default function hutanBambuAngin({ world, lumi, pebble, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx;
  const F = { cat: false, crossed: false, rode: false, duet: false, perched: false, finale: false };
  let focus = "O", running = false, clock = 0, lastFlavour = -99, carry = null, mel = 0;
  let pLift = 2, cLift = 2, catAt = "stone";
  const duet = { phase: "off", t: 0, n: 0 };

  const d2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const near = (x, y, r) => d2(lumi.x, lumi.y, x, y) < r;
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const lerp = (a, b, k) => a + (b - a) * k;
  const placed = () => s.pads.reduce((n, p) => n + (p.slot >= 0 ? 1 : 0), 0);

  Object.assign(biscuit, { x: P.CAT_STONE[0], y: P.CAT_STONE[1], scripted: true, sitting: false, height: 2 });
  if (typeof biscuit.sleep === "function") biscuit.sleep();
  else biscuit.mode = "sleep";
  pebble.lift = 2;

  const cat = {
    go(p, o = {}) {
      if (typeof biscuit.go === "function") return biscuit.go(p, o);
      const x0 = biscuit.x, y0 = biscuit.y, dd = d2(x0, y0, p.x, p.y);
      return tween(o.hop ? 0.6 : Math.max(0.2, dd / (o.speed ?? 45)), (k) => {
        biscuit.x = lerp(x0, p.x, k);
        biscuit.y = lerp(y0, p.y, k);
        o.carry?.(biscuit.x, biscuit.y);
      }, ease.linear);
    },
    act(name, sec) {
      return typeof biscuit.act === "function" ? biscuit.act(name, sec) : wait(sec ?? 0.7);
    },
    wake() {
      if (typeof biscuit.wake === "function") return biscuit.wake();
      biscuit.mode = "awake";
      return wait(1.2);
    },
  };

  const DONE = {
    wake: () => F.cat, mist: () => s.mist >= 1, calm: () => s.calm >= 1, bud: () => s.bud >= 1, pads: () => placed() === 3, cross: () => F.crossed,
    cricket: () => s.cricket.where !== "flute", water: () => s.water !== "spout", pour: () => s.wet >= 1, shoot: () => s.shoot >= 1, segment: () => s.seg.where === "flute",
    bell: () => s.bell.where !== "pond", hang: () => s.bell.where === "hung", ride: () => F.rode, vine: () => s.vine >= 1, latch: () => s.bar >= 1,
    lanterns: () => s.lit[0] >= 1 && s.lit[1] >= 1, duet: () => F.duet, perch: () => F.perched,
  };

  function firstOpen(k) {
    if (DONE[k]()) return null;
    for (const q of NEED[k] ?? []) {
      const f = firstOpen(q);
      if (f) return f;
    }
    return k;
  }

  function next() {
    if (carry === "bell" && s.mist >= 1) return "hang";
    if (carry === "water") return "pour";
    const order = ["O", focus, "A", "B", "C", "D"];
    for (const b of order) for (const k of BR[b]) {
      const f = firstOpen(k);
      if (f) return f;
    }
    return "melody";
  }
  const ready = () => next() === "melody";

  function complete(branch, line) {
    if (branch) focus = branch;
    const n = next();
    if (n !== api.step) goTo(n);
    else if (line) say(line, 4);
  }

  function flavour(line) {
    if (clock - lastFlavour < 1.2) return;
    lastFlavour = clock;
    say(line, 5);
  }

  async function lockRun(fn) {
    if (running) return;
    running = true;
    try {
      await run(fn);
    } finally {
      running = false;
    }
  }

  function sparkle(x, y, z, n = 14, colors = [0xfff2a0, 0xd8ffd0, 0xffd0ec]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 20, 6 + Math.random() * 14, (Math.random() - 0.5) * 20, 0.6 + Math.random() * 0.5, 0.9 + Math.random() * 0.5, colors[i % colors.length]);
  }

  function inFront(x, y, range = 70) {
    const dx = x - lumi.x, dy = y - lumi.y, d = Math.hypot(dx, dy);
    if (d > range) return false;
    if (d < 14) return true;
    const f = face();
    return (f.x * dx + f.y * dy) / d > 0.2;
  }

  const pZone = () => (pebble.riding ? zone(biscuit.x, biscuit.y) : zone(pebble.x, pebble.y));
  const catAwake = () => F.cat && catAt !== "stone";

  function crosses(ax, ay, bx, by) {
    for (let i = 1; i < 12; i++) {
      const k = i / 12, x = lerp(ax, bx, k), y = lerp(ay, by, k);
      if (((x - POND.x) / (POND.rx + 8)) ** 2 + ((y - POND.z) / (POND.rz + 6)) ** 2 < 1) return true;
    }
    return false;
  }

  async function walkLow(actor, mover, x, y, speed) {
    if (zone(actor.x, actor.y) === 0 && crosses(actor.x, actor.y, x, y)) {
      await mover({ x: actor.x < POND.x ? Math.min(actor.x, 66) : Math.max(actor.x, 160), y: Math.min(actor.y, 114) }, { speed });
      await mover({ x, y: Math.min(y, 114) }, { speed });
    }
    await mover({ x, y }, { speed });
  }

  async function hopCat(to, h, l0, l1) {
    const x0 = biscuit.x, y0 = biscuit.y, dd = d2(x0, y0, to.x, to.y) || 1;
    cLift = l0;
    await cat.go(to, { hop: h, speed: 60, carry: (x, y) => (cLift = lerp(l0, l1, Math.min(1, d2(x0, y0, x, y) / dd))) });
    cLift = l1;
  }

  const catGo = (p, o) => cat.go(p, { speed: 45, ...o });
  async function catTo(x, y) {
    catAt = "moving";
    let zc = zone(biscuit.x, biscuit.y);
    const zt = zone(x, y);
    while (zc !== zt) {
      if (zc === 0) {
        await walkLow(biscuit, catGo, ST_LO.x, ST_LO.y);
        await catGo(ST_HI, { speed: 38 });
        zc = 1;
      } else if (zc === 1 && zt === 2) {
        await catGo(HOP_LO);
        await hopCat(HOP_HI, 10, 4, 8);
        cLift = null;
        zc = 2;
      } else if (zc === 1) {
        await catGo(ST_HI);
        await catGo(ST_LO, { speed: 38 });
        zc = 0;
      } else {
        await catGo(HOP_HI);
        await hopCat(HOP_LO, 8, 8, 4);
        cLift = null;
        zc = 1;
      }
    }
    if (zt === 0) await walkLow(biscuit, catGo, x, y);
    else await catGo({ x, y });
    catAt = "free";
  }

  const pebGo = (p, o) => pebble.go(p, { speed: 50, ...o });
  async function pebbleTo(x, y) {
    pebble.scripted = true;
    let zc = zone(pebble.x, pebble.y);
    const zt = zone(x, y);
    while (zc !== zt) {
      if (zc === 0) {
        await walkLow(pebble, pebGo, ST_LO.x, ST_LO.y);
        await pebGo(ST_HI, { speed: 40 });
        zc = 1;
      } else {
        await pebGo(ST_HI);
        await pebGo(ST_LO, { speed: 40 });
        zc = 0;
      }
    }
    if (zt === 0) await walkLow(pebble, pebGo, x, y);
    else await pebGo({ x, y });
  }

  function settleP() {
    const zn = zone(pebble.x, pebble.y), [stops, y] = SPOT_P[["low", "mid", "top"][zn]];
    pebble.stops = stops;
    pebble.y = y;
    pebble.i = 0;
    pebble.wait = 1.5;
    pebble.scripted = false;
  }

  async function homeP() {
    const zn = zone(pebble.x, pebble.y), [stops, y] = SPOT_P[["low", "mid", "top"][zn]];
    await pebbleTo(stops[0], y);
    settleP();
  }

  async function homeC() {
    const zn = zone(biscuit.x, biscuit.y), [x, y] = SPOT_C[zn];
    await catTo(x, y);
    biscuit.face = -1;
  }

  async function mount() {
    pebble.scripted = true;
    await catTo(pebble.x + 7, pebble.y + 1);
    biscuit.face = -1;
    await pebGo({ x: biscuit.x, y: biscuit.y }, { hop: 0.01 });
    pebble.riding = biscuit;
    chirp();
    await cat.act("look", 0.4);
  }

  async function dismount(x, y, lift) {
    pebble.riding = null;
    pebble.x = biscuit.x;
    pebble.y = biscuit.y;
    pLift = biscuit.height + 6;
    const l0 = pLift;
    await pebGo({ x, y }, { hop: 0.01, carry: () => (pLift = lerp(l0, lift, pebble.move?.t ?? 1)) });
    pLift = null;
  }

  async function bring(zt, cx, cy, px, py) {
    if (pZone() !== zt) {
      await mount();
      await catTo(cx, cy);
      if (zt === 2) F.rode = true;
      await dismount(px, py, groundAt(px, py));
    } else {
      await Promise.all([catTo(cx, cy), pebbleTo(px, py)]);
    }
    pebble.scripted = true;
  }

  async function wakeCat() {
    F.cat = true;
    sparkle(biscuit.x, 10, biscuit.y, 10, [0xfff2a0, 0xffd08a]);
    say("Cahaya Lumi hangat sekali... Biscuit menggeliat dan membuka mata. Meong!", 4);
    await cat.wake();
    await hopCat({ x: 188, y: 130 }, 4, 2, 0);
    cLift = null;
    await catGo({ x: SPOT_C[0][0], y: SPOT_C[0][1] }, { speed: 40 });
    catAt = "free";
    biscuit.face = -1;
    await cat.act("purr", 1);
    complete("O", "Biscuit sudah bangun dan siap membantu!");
  }

  async function clearMist() {
    whoosh();
    sparkle(120, 16, 100, 10, [0xffffff, 0xe8f4ff]);
    await tween(2.6, (k) => (s.mist = k), ease.inOut);
    chime();
    say("Wuss! Kabutnya tersingkap. Ada rak seruling bambu, semak gelap, dan Gerbang Angin di atas!", 5);
    await wait(1);
    complete("O");
  }

  async function calmKoi() {
    twinkle(3);
    await tween(2.4, (k) => (s.calm = Math.max(s.calm, k)), ease.out);
    bloop();
    say("Ikan-ikan koi mendengar lagu Lumi. Mereka berenang pelan dan tenang sekarang.", 4);
    await wait(0.8);
    complete("A");
  }

  async function growBud() {
    sprout();
    const p = s.pads[2];
    p.x = P.BUD[0];
    p.z = P.BUD[1];
    await tween(1.8, (k) => {
      s.bud = k;
      p.on = k;
    }, ease.out);
    chime();
    sparkle(P.BUD[0], 3, P.BUD[1], 12, [0xffb4cc, 0xd8ffd0, 0xfff2a0]);
    say("Kuncupnya mekar jadi daun teratai lebar dengan bunga merah muda!", 4);
    await wait(0.6);
    complete("A");
  }

  async function blowPad(i, slot) {
    const p = s.pads[i], x0 = p.x, z0 = p.z, [x1, z1] = SLOTS[slot];
    whoosh();
    p.slot = slot;
    await tween(1.4, (k) => {
      p.x = lerp(x0, x1, k);
      p.z = lerp(z0, z1, k);
    }, ease.inOut);
    bloop();
    if (s.calm < 1) {
      await wait(0.5);
      splash();
      p.wob = 1;
      const away = [[96 + i * 8, 126], [128 - i * 6, 150], [100, 148]][i];
      p.slot = -1;
      await tween(1.2, (k) => {
        p.x = lerp(x1, away[0], k);
        p.z = lerp(z1, away[1], k);
      }, ease.out);
      say("Ups! Ikan koi yang riang menyundul daunnya pergi. Mereka terlalu bersemangat...", 5);
      return;
    }
    sparkle(x1, 1, z1, 8, [0xd8ffd0, 0xffffff]);
    if (placed() === 3) {
      chime();
      say("Tiga daun teratai berjajar dari pulau ke tepi kolam!", 4);
      await wait(0.8);
      complete("A");
    } else say("Daunnya masuk ke lingkaran riak. Masih ada lingkaran yang kosong.", 4);
  }

  async function crossPond() {
    pebble.scripted = true;
    pebble.move?.done();
    pebble.move = null;
    say("Ayo, Pebble! Lompat lewat daun teratai!", 3);
    await pebGo({ x: 136, y: 137 });
    s.seg.where = "pebble";
    bloop();
    const pts = [...SLOTS.map(([x, z]) => ({ x, y: z, l: 0 })), { x: P.BANK[0], y: P.BANK[1], l: 0 }];
    let l0 = 2;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = l0;
      await pebGo({ x: p.x, y: p.y }, { hop: 0.01, carry: () => (pLift = lerp(a, p.l, pebble.move?.t ?? 1) + Math.sin((pebble.move?.t ?? 1) * Math.PI) * 4) });
      pLift = p.l;
      l0 = p.l;
      if (i < 3) {
        s.pads[s.pads.findIndex((q) => q.slot === i)].wob = 0.5;
        splash();
      }
    }
    pLift = null;
    F.crossed = true;
    chirp();
    say("Hop, hop, hop! Pebble sampai di tepi kolam. Dia membawa potongan seruling kuning!", 5);
    await pebbleTo(SPOT_P.low[0][0], SPOT_P.low[1]);
    settleP();
    complete("A");
  }

  async function freeCricket() {
    const f = FLUTES[1];
    await lumi.flyTo({ x: f.x + 4, y: 86 });
    cricket();
    await wait(0.4);
    const c = s.cricket;
    c.where = "out";
    c.x = f.x;
    c.y = world.points.LEDGE_H + 5;
    c.z = 79;
    for (const [x, y, z] of [[f.x - 4, 9, 84], [f.x - 10, 4.5, 90], [f.x - 16, 4.5, 96]]) {
      const x0 = c.x, y0 = c.y, z0 = c.z;
      c.yaw = Math.atan2(-(z - z0), x - x0);
      await tween(0.45, (k) => {
        c.x = lerp(x0, x, k);
        c.y = lerp(y0, y, k) + Math.sin(k * Math.PI) * 4;
        c.z = lerp(z0, z, k);
      }, ease.linear);
      cricket();
    }
    c.where = "grass";
    flute(1, true);
    s.notes[1] = 1;
    say("Krik! Jangkrik kecil keluar dari seruling dan melompat ke rumput. Seruling jingga bisa berbunyi lagi!", 5);
    await wait(1);
    complete("B");
  }

  async function catchWater() {
    blub();
    trickle();
    carry = "water";
    const W = s.bub.water;
    W.x = P.SPOUT[0];
    W.y = 8;
    W.z = P.SPOUT[1];
    await tween(0.5, (k) => (W.on = k), ease.out);
    await tween(0.9, (k) => (W.y = lerp(8, 18, k)), ease.inOut);
    s.water = "lumi";
    say("Lumi menangkap air jernih di dalam gelembung!", 4);
    complete("B");
  }

  async function pourWater() {
    const f = FLUTES[4], W = s.bub.water;
    await lumi.flyTo({ x: f.x + 4, y: 88 });
    s.water = "pour";
    const x0 = W.x, y0 = W.y, z0 = W.z;
    await tween(0.8, (k) => {
      W.x = lerp(x0, f.x, k);
      W.y = lerp(y0, 18, k);
      W.z = lerp(z0, 78, k);
    }, ease.inOut);
    pop();
    W.on = 0;
    carry = null;
    s.water = "shoot";
    for (let i = 0; i < 20; i++) fx.drop.emit(f.x + (Math.random() - 0.5) * 4, 17, 78 + (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 6, -4, (Math.random() - 0.5) * 4, 0.5, 0.5, 0xbfeaff);
    trickle();
    await tween(1, (k) => (s.wet = k), ease.out);
    sprout();
    say("Byur! Tunas bambu minum dengan gembira.", 4);
    complete("B");
  }

  async function growShoot() {
    sprout();
    twinkle(3);
    await tween(2.8, (k) => (s.shoot = k), ease.bounce);
    chime();
    s.notes[4] = 1;
    flute(4, true);
    sparkle(FLUTES[4].x, 24, 78, 14, [0xd8ffd0, 0x9ad0ff, 0xfff2a0]);
    say("Tunas bambu tumbuh tinggi jadi seruling biru yang baru!", 4);
    await wait(0.6);
    complete("B");
  }

  async function fixSegment() {
    const f = FLUTES[2], LH = world.points.LEDGE_H;
    say("Biscuit, tolong gendong Pebble ke rak seruling!", 4);
    lumi.flyTo({ x: f.x + 16, y: 100 });
    await mount();
    await catTo(f.x - 4, 92);
    await hopCat({ x: f.x - 4, y: 83 }, 8, 4, LH);
    await dismount(f.x, 80, LH);
    pebble.scripted = true;
    const top = LH + 1 + 13;
    await tween(1.2, (k) => (pLift = lerp(LH, top - 6, k)), ease.inOut);
    const sg = s.seg, x0 = sg.x, y0 = sg.y, z0 = sg.z, rz0 = sg.rz;
    sg.where = "fly";
    await tween(0.9, (k) => {
      sg.x = lerp(x0, f.x, k);
      sg.y = lerp(y0, top, k) + Math.sin(k * Math.PI) * 5;
      sg.z = lerp(z0, 77, k);
      sg.rz = lerp(rz0, 0, k);
      sg.rx = lerp(sg.rx, 0, k);
    }, ease.inOut);
    sg.x = f.x;
    sg.y = top;
    sg.z = 77;
    sg.rx = sg.rz = 0;
    sg.where = "flute";
    thunk();
    chime();
    s.notes[2] = 1;
    flute(2, true);
    sparkle(f.x, top, 78, 14, [0xffd23a, 0xfff2a0, 0xffffff]);
    await tween(0.9, (k) => (pLift = lerp(top - 6, LH, k)), ease.inOut);
    pLift = null;
    await pebGo({ x: f.x - 4, y: 82 }, { hop: 0.01 });
    biscuit.x = f.x - 4;
    biscuit.y = 83;
    pebble.riding = biscuit;
    await hopCat({ x: f.x - 4, y: 93 }, 7, LH, 4);
    cLift = null;
    await dismount(f.x + 6, 94, 4);
    say("Pebble memasang potongan seruling kuning. Klik! Biscuit melompat turun dengan Pebble di punggungnya.", 5);
    await Promise.all([homeP(), homeC()]);
    complete("B");
  }

  async function fishBell() {
    blub();
    carry = "bell";
    const bl = s.bell, B = s.bub.bell;
    bl.where = "bubble";
    bl.x = P.BELL_GLINT[0];
    bl.z = P.BELL_GLINT[1];
    bl.y = -3;
    B.x = bl.x;
    B.z = bl.z;
    B.y = -8;
    await tween(0.6, (k) => (B.on = k), ease.out);
    splash();
    await tween(1.6, (k) => (bl.y = lerp(-3, 22, k)), ease.inOut);
    windBell(1);
    sparkle(bl.x, 18, bl.z, 12, [0x6ad0b0, 0xfff2a0, 0xffffff]);
    bl.where = "lumi";
    say("Lonceng angin hijau naik dari dasar kolam di dalam gelembung!", 4);
    complete("C");
  }

  async function hangBell() {
    await lumi.flyTo({ x: GATE.x + 6, y: 52 });
    const bl = s.bell, B = s.bub.bell, x0 = bl.x, y0 = bl.y, z0 = bl.z, y1 = GATE.beam - 1, z1 = GATE.z + 4;
    bl.where = "bubble";
    await tween(1.2, (k) => {
      bl.x = lerp(x0, GATE.bells[1], k);
      bl.y = lerp(y0, y1, k);
      bl.z = lerp(z0, z1, k);
    }, ease.inOut);
    pop();
    B.on = 0;
    bl.where = "hung";
    carry = null;
    windBell(1);
    s.ring[1] = 1;
    sparkle(GATE.bells[1], y1 - 4, z1, 14, [0x6ad0b0, 0xfff2a0, 0xffffff]);
    say("Lonceng hijau tergantung di kaitnya. Ting!", 4);
    await wait(0.6);
    complete("C");
  }

  async function rideUp() {
    say("Naik, Pebble! Biscuit akan melompat ke teras atas.", 4);
    lumi.flyTo({ x: 170, y: 70 });
    await bring(2, SPOT_C[2][0], SPOT_C[2][1], SPOT_P.top[0][1], SPOT_P.top[1]);
    F.rode = true;
    biscuit.face = -1;
    settleP();
    say("Hup! Biscuit melompat ke teras atas dengan Pebble di punggungnya.", 4);
    await wait(0.6);
    complete("C");
  }

  async function chewVine() {
    say("Pebble, tolong gigit sulur di lonceng kiri!", 4);
    lumi.flyTo({ x: 100, y: 58 });
    await bring(2, SPOT_C[2][0], SPOT_C[2][1], 104, 44);
    pebble.scripted = true;
    await pebGo({ x: 98, y: 41 });
    await tween(1.4, (k) => (pLift = lerp(8, GATE.beam, k)), ease.inOut);
    await pebGo({ x: GATE.bells[0] - 2, y: 39 }, { speed: 30 });
    for (let i = 0; i < 3; i++) {
      gnaw();
      await pebGo({ x: GATE.bells[0] - 2 + (i % 2 ? -0.6 : 0.6), y: 39 }, { speed: 4, anim: "push", face: 1 });
    }
    creak();
    await tween(1.2, (k) => (s.vine = k), ease.in);
    windBell(0);
    s.ring[0] = 1;
    sparkle(GATE.bells[0], 30, 40, 12, [0xb48ae8, 0xfff2a0, 0xffffff]);
    await pebGo({ x: 98, y: 41 }, { speed: 30 });
    await tween(1.2, (k) => (pLift = lerp(GATE.beam, 8, k)), ease.inOut);
    pLift = null;
    say("Kres kres! Sulurnya putus, dan lonceng kiri berayun bebas!", 4);
    await homeP();
    complete("C");
  }

  async function openLatch() {
    say("Biscuit duduk di batu injakan, Pebble mencabut pasak!", 4);
    lumi.flyTo({ x: 160, y: 66 });
    await bring(2, P.PEDAL[0], P.PEDAL[1], 132, 46);
    cLift = 10;
    biscuit.sitting = true;
    cat.act("sit", 0.8);
    creak();
    await tween(0.6, (k) => {
      s.pedal = k;
      cLift = 10 - k * 1.3;
    }, ease.out);
    pebble.scripted = true;
    await pebGo({ x: GATE.x + 16, y: 41 });
    await tween(0.8, (k) => (pLift = lerp(8, 12, k)), ease.inOut);
    for (let i = 0; i < 2; i++) await pebGo({ x: GATE.x + 16 + (i ? 0 : 1.2), y: 41 }, { speed: 3, anim: "push", face: -1 });
    thunk();
    await tween(0.7, (k) => (s.peg = k), ease.out);
    bloop();
    creak();
    await tween(1.2, (k) => (s.bar = k), ease.inOut);
    chime();
    sparkle(GATE.x, 24, GATE.z + 4, 16);
    await tween(0.6, (k) => (pLift = lerp(12, 8, k)), ease.inOut);
    pLift = null;
    biscuit.sitting = false;
    await tween(0.4, (k) => (s.pedal = 1 - k), ease.out);
    cLift = null;
    say("Pasaknya lepas dan palang kayu terangkat! Pintu gerbang tidak terkunci lagi.", 5);
    await Promise.all([homeP(), homeC()]);
    complete("C");
  }

  function lightLantern(i) {
    if (s.lit[i] >= 1) return false;
    s.lit[i] = 1;
    chime();
    const [x, z] = i < 2 ? P.LANTERNS[i] : P.LANTERN_C;
    sparkle(x, 10, z, 10, [0xffd88a, 0xfff2a0]);
    if (i === 2) {
      flavour("Lentera batu di dekat tangga menyala hangat. Cantik... tapi di sini tidak ada yang bersembunyi.");
      return true;
    }
    if (s.lit[0] >= 1 && s.lit[1] >= 1) lockRun(birdPeek);
    else say("Satu lentera menyala! Semak bambu sedikit lebih terang.", 4);
    return true;
  }

  async function birdPeek() {
    await tween(1.6, (k) => (s.thicket = Math.max(s.thicket, k * 0.6)), ease.inOut);
    const b = s.bird;
    b.x = P.BIRD_HOME[0];
    b.z = P.BIRD_HOME[1];
    b.y = P.BIRD_HOME[2];
    await tween(0.8, (k) => (b.show = k), ease.out);
    b.sing = 1;
    birdSong(5);
    await wait(1.2);
    b.sing = 0;
    say("Tiit-tiuuu! Burung bulbul mengintip dari semak. Dia bernyanyi... lalu menunggu.", 5);
    duet.phase = "wait";
    duet.t = 9;
    complete("D");
  }

  function birdSings() {
    duet.phase = "sing";
    duet.t = 2.2;
    s.bird.sing = 1;
    s.bird.hop = 1;
    birdSong(4 + duet.n, 0, 1 + duet.n * 0.08);
  }

  function answer() {
    const b = s.bird;
    if (duet.phase !== "wait") return flavour("Ssst... bulbul belum selesai bernyanyi. Tunggu dia diam dulu, lalu jawab.");
    duet.n++;
    b.hop = 1;
    sparkle(b.x, b.y + 6, b.z, 10, [0xfff2a0, 0xffd0ec, 0xc8f0ff]);
    if (duet.n >= 3) {
      duet.phase = "off";
      return lockRun(duetDone);
    }
    say(["Bulbul memiringkan kepalanya dan tersenyum. Dia bernyanyi lagi!", "Wah, suara Lumi dan bulbul cocok sekali! Sekali lagi!"][duet.n - 1], 4);
    duet.phase = "pause";
    duet.t = 1.2;
  }

  async function duetDone() {
    F.duet = true;
    const b = s.bird;
    b.sing = 1;
    birdSong(8, 0, 1.1);
    twinkle(4);
    await wait(1.4);
    b.sing = 0;
    await tween(1.4, (k) => (s.thicket = Math.max(s.thicket, 0.6 + k * 0.4)), ease.inOut);
    say("Bulbul senang sekali punya teman bernyanyi! Dia ingin dekat seruling...", 4);
    if (s.branch >= 1) {
      await perchBird();
      return;
    }
    await flyBird(P.PERCH[0] + 6, 30, P.PERCH[1] + 2);
    await wait(0.6);
    say("Tapi tiang bambu itu gundul. Bulbul tidak punya tempat duduk... dia terbang kembali ke semak.", 5);
    await flyBird(P.BIRD_HOME[0], P.BIRD_HOME[2], P.BIRD_HOME[1]);
    complete("D");
  }

  async function flyBird(x, y, z) {
    const b = s.bird, x0 = b.x, y0 = b.y, z0 = b.z;
    b.fly = 1;
    b.yaw = Math.atan2(-(z - z0), x - x0);
    chirp();
    await tween(Math.max(0.8, d2(x0, z0, x, z) / 50), (k) => {
      b.x = lerp(x0, x, k);
      b.z = lerp(z0, z, k);
      b.y = lerp(y0, y, k) + Math.sin(k * Math.PI) * 10;
    }, ease.inOut);
    b.fly = 0;
    b.yaw = -0.6;
  }

  async function growBranch() {
    sprout();
    await tween(1.6, (k) => (s.branch = k), ease.bounce);
    sparkle(P.PERCH[0] + 5, 27, P.PERCH[1], 12, [0xd8ffd0, 0xffc4d6]);
    if (F.duet && !F.perched) return perchBird();
    flavour("Ranting berdaun tumbuh di atas tiang bambu. Cantik! Mungkin ada yang suka duduk di sini...");
  }

  async function perchBird() {
    await flyBird(P.PERCH[0] + 5, 28.5, P.PERCH[1] + 1);
    F.perched = true;
    chirp();
    say("Bulbul duduk di ranting. Dengar! Dia menyanyikan lagu pagi... perhatikan seruling yang menyala!", 5);
    await wait(1.6);
    await playMelody();
    complete("D", "Tekan Aksi di bulbul untuk mendengar lagunya lagi.");
  }

  async function playMelody() {
    const b = s.bird;
    for (const i of MELODY) {
      b.sing = 1;
      b.hop = 1;
      flute(i, true);
      s.notes[i] = 1;
      sparkle(FLUTES[i].x, world.points.LEDGE_H + FLUTES[i].h + 2, 78, 6, [0xffffff, 0xfff2a0]);
      await wait(0.75);
    }
    b.sing = 0;
    mel = 0;
  }

  async function finale() {
    F.finale = true;
    const b = s.bird;
    b.sing = 1;
    birdSong(10, 0, 1.15);
    lumi.flyTo({ x: 120, y: 92 });
    for (let k = 0; k < 18; k++) {
      const f = FLUTES[k % 5];
      fx.spark.emit(f.x, 30, 78, (120 - f.x) * 0.5, 14 + Math.random() * 6, -12, 2.4, 1.2, [0xffffff, 0xd8f4ff, 0xfff2a0][k % 3]);
    }
    whoosh();
    await wait(1.4);
    for (let i = 0; i < 3; i++) {
      windBell(i);
      s.ring[i] = 1;
      sparkle(GATE.bells[i], GATE.beam - 6, GATE.z + 5, 10, [0x6ad0b0, 0xfff2a0, 0xffffff]);
      await wait(0.45);
    }
    creak();
    tween(3, (k) => (s.doors = k), ease.inOut);
    tween(5, (k) => (s.dawn = k), ease.inOut);
    tween(3, (k) => (s.thicket = 1), ease.out);
    s.koiJoy = 1;
    for (let i = 0; i < 3; i++) windBell(i, 0.6 + i * 0.2);
    tween(1.6, (k) => (s.celebrate = k), ease.out);
    await wait(1);
    chime();
    if (catAt !== "stone") cat.act("purr", 2);
    await wait(1.2);
    b.sing = 0;
    await celebrate("Hore! Seruling bambu memainkan lagu pagi, lonceng angin berdenting, Gerbang Angin terbuka, dan kabut pagi menghilang!");
  }

  function playFlute(i) {
    const f = FLUTES[i];
    const ok = i === 1 ? s.cricket.where !== "flute" : i === 2 ? s.seg.where === "flute" : i === 4 ? s.shoot >= 1 : true;
    if (i === 4 && s.shoot < 1) {
      s.notes[4] = 0.3;
      return flavour(s.wet >= 1 ? "Tunas bambu bergoyang kena angin. Dia masih kecil sekali." : "Angin menggelitik tunas kecil yang kering. Dia haus...");
    }
    if (!ok) {
      flute(i, false);
      s.notes[i] = 0.4;
      if (i === 1) {
        cricket(0.3);
        return flavour("Pfff... krik-krik! Seruling jingga tersumbat. Ada yang bernyanyi kecil di dalamnya.");
      }
      return flavour("Fuuu... seruling kuning hanya mendesis. Bagian atasnya patah!");
    }
    flute(i, true);
    s.notes[i] = 1;
    fx.spark.emit(f.x, world.points.LEDGE_H + f.h + 2, 78, 0, 8, 2, 0.8, 1.2, 0xffffff);
    if (!F.perched) {
      if (clock - lastFlavour > 6) flavour(`Seruling ${f.color} bernyanyi merdu. Tapi lagu apa yang harus dimainkan?`);
      return;
    }
    if (MELODY[mel] === i) {
      mel++;
      s.bird.hop = 1;
      sparkle(f.x, world.points.LEDGE_H + f.h + 3, 78, 6, [0xffffff, 0xfff2a0]);
      if (mel >= MELODY.length) {
        mel = 0;
        if (ready()) return lockRun(finale);
        const n = next();
        return say(`Lagunya benar! Bulbul bertepuk sayap. Tapi gerbang belum siap... ${STEPS[n].hint}`, 7);
      }
      if (mel === 3) say("Bagus! Bulbul mengangguk-angguk. Terus!", 3);
      return;
    }
    mel = 0;
    flavour("Hmm, nadanya berbeda. Bulbul menyanyikannya lagi... dengar baik-baik.");
    lockRun(async () => {
      await wait(1.2);
      await playMelody();
    });
  }

  function pickFlute() {
    const f = face();
    let best = -1, bp = Infinity;
    for (let i = 0; i < FLUTES.length; i++) {
      const dx = FLUTES[i].x - lumi.x, dy = 78 - lumi.y, d = Math.hypot(dx, dy);
      if (d > 60) continue;
      const along = dx * f.x + dy * f.y, perp = Math.abs(dx * f.y - dy * f.x);
      if (d > 12 && along <= 0) continue;
      const sc = d < 12 ? 0 : perp + along * 0.05;
      if (sc < bp && perp < 12) {
        bp = sc;
        best = i;
      }
    }
    return best;
  }

  const freePad = () => {
    let best = -1, bd = Infinity;
    s.pads.forEach((p, i) => {
      if (p.slot >= 0 || p.on < 1 || !inFront(p.x, p.z, 70)) return;
      const d = d2(lumi.x, lumi.y, p.x, p.z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    });
    return best;
  };

  function slotFor(i) {
    const p = s.pads[i], f = face(), tx = p.x + f.x * 30, tz = p.z + f.y * 30;
    let best = -1, bd = Infinity;
    for (let k = 0; k < 3; k++) {
      if (s.pads.some((q) => q.slot === k)) continue;
      const d = d2(SLOTS[k][0], SLOTS[k][1], tx, tz);
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return best;
  }

  const overPond = () => inPond(lumi.x, lumi.y) || near(POND.x, POND.z, 40);
  const nearCat = (r = 30) => near(biscuit.x, biscuit.y, r);
  const onMid = () => zone(lumi.x, lumi.y) === 1;

  function onGust() {
    const pi = freePad();
    const padFirst = pi >= 0 && lumi.y > 116;
    if (!padFirst && s.mist < 1 && lumi.y > 92 && face().y < -0.25) return lockRun(clearMist);
    if (!padFirst && s.mist < 1 && near(120, 104, 40)) return flavour("Wuss! Kabutnya bergoyang... tapi angin harus bertiup ke atas, ke arah tangga.");
    if (pi >= 0) {
      const k = slotFor(pi);
      if (k >= 0) return lockRun(() => blowPad(pi, k));
    }
    if (s.mist >= 1 && lumi.y < 112) {
      const fi = pickFlute();
      if (fi >= 0) return playFlute(fi);
    }
    if (near(P.CHIMES[0], P.CHIMES[1], 60)) {
      s.chime = 1;
      chimes();
      return flavour("Ting-ting-ting! Lonceng bambu di dekat jalan berdenting merdu. Indah... tapi tidak ada yang terbuka.");
    }
    if (s.bird.show > 0.5 && inFront(s.bird.x, s.bird.z, 50)) return flavour("Bulu bulbul mengembang kena angin. Dia bersin kecil... hacih!");
    if (!catAwake() && inFront(biscuit.x, biscuit.y, 40)) return flavour("Angin dingin! Biscuit meringkuk makin rapat. Brrr... dia butuh yang hangat, bukan angin.");
    if (catAwake() && inFront(biscuit.x, biscuit.y, 40)) return flavour("Bulu Biscuit berdiri semua! Dia menjilati kakinya dengan kesal.");
    if (overPond() && placed() === 3) return flavour("Daun teratai sudah berjajar rapi. Angin hanya membuat riak kecil.");
    if (s.lit[0] + s.lit[1] < 2 && near(206, 90, 50)) return flavour("Daun-daun semak bergoyang... tapi kabutnya tetap gelap di dalam.");
  }

  function onSong() {
    if (s.mist < 1 && lumi.y < 110) return flavour("Lagu Lumi tertelan kabut tebal...");
    if (s.bird.show > 0.5 && !F.duet && near(s.bird.x, s.bird.z, 80)) return answer();
    if (overPond() && s.calm < 1) return lockRun(calmKoi);
    if (overPond()) {
      s.koiJoy = 0.6;
      tween(2, (k) => (s.koiJoy = 0.6 * (1 - k)), ease.out);
      return flavour("Ikan koi menari pelan mengikuti lagu Lumi. Satu ikan melompat kecil!");
    }
    if (near(206, 86, 60) && !F.duet) return flavour(s.lit[0] + s.lit[1] < 2 ? "Ada yang mendengar dari semak gelap... 'tiit?' Tapi dia takut keluar dalam gelap." : "Bulbul sedang mengintip. Tunggu dia bernyanyi dulu, ya.");
    if (nearCat(34)) {
      cat.act?.("purr", 1.2);
      return flavour(catAwake() ? "Biscuit mendengkur mendengar lagu Lumi. Purrr..." : "Biscuit tersenyum dalam tidurnya... tapi masih menggigil kedinginan.");
    }
    if (onMid() && lumi.x < 116) return flavour("Seruling-seruling bergumam pelan mengikuti lagu. Mereka ingin ditiup angin!");
    if (F.perched && near(s.bird.x, s.bird.z, 50)) return flavour("Bulbul ikut bernyanyi sebentar. Sekarang giliran seruling!");
  }

  function onGrow() {
    if (near(P.BUD[0], P.BUD[1], 34) && s.bud < 1) return lockRun(growBud);
    if (s.mist >= 1 && near(FLUTES[4].x, 84, 34) && s.shoot < 1) {
      if (s.wet >= 1) return lockRun(growShoot);
      return flavour("Tunas bambu bergerak sedikit... tapi tanahnya kering sekali.");
    }
    if (s.mist >= 1 && near(P.PERCH[0], P.PERCH[1] + 4, 32) && s.branch < 1) return lockRun(growBranch);
    if (overPond()) return flavour("Bunga-bunga kecil mekar di tepi kolam. Ikan koi mengintip dari air!");
    if (nearCat(32)) return flavour(catAwake() ? "Rumput tumbuh di sekitar Biscuit. Dia berguling-guling senang!" : "Rumput lembut tumbuh di sekitar batu... tapi batunya tetap dingin.");
    if (near(s.cricket.x, s.cricket.z, 26) && s.cricket.where === "grass") return flavour("Jangkrik kecil melompat-lompat di rumput yang baru tumbuh. Krik!");
    flavour("Daun-daun kecil bertunas di sekitar Lumi. Hutan bambu terasa segar!");
  }

  function onBubble() {
    if (carry) return flavour(carry === "water" ? "Lumi sudah membawa gelembung air. Satu gelembung saja dulu, ya." : "Lumi sedang membawa lonceng dalam gelembung. Satu-satu dulu, ya.");
    if (s.bell.where === "pond" && near(P.BELL_GLINT[0], P.BELL_GLINT[1], 36)) return lockRun(fishBell);
    if (s.mist >= 1 && s.water === "spout" && near(P.SPOUT[0], P.SPOUT[1] + 4, 30)) return lockRun(catchWater);
    if (overPond()) return flavour("Gelembung memantul di air. Seekor koi menyundulnya... pop! Ikan itu tertawa.");
    if (near(pebble.x, pebble.y, 30)) return flavour("Pebble menepuk gelembung dengan ekornya. Pop! 'Aku lebih suka melompat!'");
    if (nearCat(30)) return flavour("Gelembung mendarat di hidung Biscuit... pop! Dia bersin.");
    if (near(P.LANTERNS[0][0], P.LANTERNS[0][1], 26) || near(P.LANTERNS[1][0], P.LANTERNS[1][1], 26)) return flavour("Lentera batu terlalu berat untuk gelembung. Pop!");
    if (s.mist >= 1 && pickFlute() >= 0 && onMid()) return flavour("Gelembung menempel di seruling, lalu meletus. Seruling butuh angin, bukan gelembung.");
  }

  function onShrink() {
    if (!lumi.small) return flavour("Lumi kembali ke ukuran biasa.");
    if (s.mist >= 1 && s.cricket.where === "flute" && near(FLUTES[1].x, 88, 30)) return flavour("Sekarang Lumi mungil sekali! Lubang seruling jingga terlihat seperti pintu kecil...");
    if (s.mist >= 1 && pickFlute() >= 0 && onMid()) return flavour("Lumi mengintip ke lubang seruling. Di dalamnya kosong dan bergema... halooo!");
    if (nearCat(30)) return flavour("Wah, Biscuit terlihat seperti raksasa berbulu sekarang!");
    if (overPond()) return flavour("Dari dekat, ikan koi terlihat besar sekali! Mereka menyapa Lumi.");
    flavour("Lumi jadi mungil sekali! Semua terlihat besar.");
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (!F.cat && nearCat(36)) return lockRun(wakeCat);
    for (let i = 0; i < 3; i++) {
      const [x, z] = i < 2 ? P.LANTERNS[i] : P.LANTERN_C;
      if (near(x, z, 30) && (i === 2 || s.mist >= 1) && lightLantern(i)) return;
    }
    if (near(206, 86, 40) && s.lit[0] + s.lit[1] < 2) return flavour("Cahaya Lumi masuk sedikit ke semak bambu. Ada mata kecil berkedip di dalamnya!");
    if (catAwake() && nearCat(34)) return flavour("Biscuit berjemur di cahaya Lumi. Purrr...");
    if (overPond() && s.bell.where === "pond") return flavour("Cahaya Lumi memantul di kolam. Ada kilau hijau keemasan di dasar air!");
    if (s.mist < 1 && near(120, 104, 40)) return flavour("Cahaya Lumi memantul di kabut. Kabutnya terlalu tebal untuk diterangi.");
  }

  function partner(kind) {
    if (!F.crossed) return false;
    if (!F.cat) {
      flavour("Pebble ingin naik, tapi dia butuh teman yang pandai melompat. Biscuit masih tidur kedinginan.");
      return true;
    }
    if (s.mist < 1) {
      flavour("Kabutnya terlalu tebal. Pebble dan Biscuit tidak bisa melihat tangga.");
      return true;
    }
    return false;
  }

  function onCat() {
    if (!F.cat) return flavour("Biscuit meringkuk di batu yang dingin. Brrr... Dia menggigil dalam tidurnya.");
    if (catAt !== "free") return;
    if (carry === "water") {
      cat.act("hiss", 1);
      return flavour("Biscuit melompat menjauh dari gelembung air! Kucing tidak suka basah. Air ini untuk yang haus.");
    }
    if (!F.crossed) return flavour(s.mist < 1 ? "Biscuit menatap Pebble di pulau. Dia tidak suka air... meong." : "Biscuit melihat Pebble di pulau. Dia tidak suka basah! Pebble harus menyeberang sendiri.");
    if (partner("cat")) return;
    const st = api.step;
    if (st === "segment" && s.seg.where === "pebble") return lockRun(fixSegment);
    if (st === "latch" || (st !== "ride" && s.vine >= 1 && s.bar < 1)) return lockRun(openLatch);
    if (st === "vine") return lockRun(chewVine);
    if (st === "ride" || (!F.rode && s.seg.where === "flute")) return lockRun(rideUp);
    if (s.seg.where === "pebble") return lockRun(fixSegment);
    if (!F.rode) return lockRun(rideUp);
    cat.act("purr", 1.2);
    flavour("Biscuit menggosokkan kepalanya ke Lumi. Purrr...");
  }

  function onPebble() {
    if (!F.crossed) {
      if (placed() === 3) return lockRun(crossPond);
      return flavour(placed() > 0 ? "Pebble melihat daun teratai. 'Daunnya belum cukup untuk melompat sampai ke tepi!'" : "Pebble melambai dari pulau kecil. 'Aku tidak bisa berenang! Airnya dingin...'");
    }
    if (partner("pebble")) return;
    const st = api.step;
    if (st === "vine") return lockRun(chewVine);
    if (st === "latch") return lockRun(openLatch);
    if (st === "segment" || st === "ride") return onCat();
    if (s.seg.where === "pebble") return flavour("Pebble memeluk potongan seruling kuning. 'Ini milik rak seruling di atas!'");
    flavour("Pebble mencicit senang dan memutar ekornya.");
  }

  function onGate() {
    if (carry === "bell") return lockRun(hangBell);
    if (s.bell.where === "pond") return flavour("Gerbang Angin punya tiga kait lonceng. Kait tengah kosong... lonceng hijaunya hilang.");
    if (s.bell.where !== "hung") return flavour("Bawa lonceng hijau ke sini dulu.");
    if (s.vine < 1) {
      if (!F.crossed) return flavour("Sulur bunga melilit lonceng kiri. Lumi tidak bisa memutusnya... butuh gigi kecil yang tajam.");
      if (partner("gate")) return;
      return lockRun(chewVine);
    }
    if (s.bar < 1) {
      if (partner("gate")) return;
      return lockRun(openLatch);
    }
    flavour(ready() ? "Gerbang Angin siap. Gerbang ini terbuka kalau lagu pagi dimainkan di seruling." : "Gerbang Angin tidak terkunci lagi. Tapi gerbang ini hanya terbuka dengan lagu pagi.");
  }

  function onLatch() {
    if (s.bar >= 1) return flavour("Palang kayu sudah terangkat.");
    if (!F.crossed || !F.cat) return flavour("Batu injakan ini butuh yang berat. Lumi terlalu ringan! Pasaknya juga terjepit kuat.");
    if (partner("pedal")) return;
    lockRun(openLatch);
  }

  function onAction(tag) {
    if (running || F.finale) return;
    switch (tag) {
      case "gust": return onGust();
      case "song": return onSong();
      case "grow": return onGrow();
      case "bubble": return onBubble();
      case "shrink": return onShrink();
      case "glow": return onGlow();
      case "pebble": return onPebble();
      case "biscuit": return onCat();
      case "gate": return onGate();
      case "peg":
      case "pedal": return onLatch();
      case "bird":
        if (F.perched) return lockRun(playMelody);
        if (!F.duet) return flavour("Bulbul memiringkan kepalanya. Dia suka bernyanyi bersama...");
        return flavour("Bulbul melihat ke arah seruling dan tiang bambu.");
      case "thicket": return flavour(s.lit[0] + s.lit[1] < 2 ? "Semak bambu gelap dan berkabut. Ada bunyi 'tiit' kecil dari dalam." : "Semak bambu terang sekarang.");
      case "chimes":
        s.chime = 1;
        chimes();
        return flavour("Lumi menyentuh lonceng bambu. Ting-ting! Suaranya indah, tapi tidak ada yang berubah.");
      case "lanternA":
      case "lanternB":
      case "lanternC": {
        const i = { lanternA: 0, lanternB: 1, lanternC: 2 }[tag];
        return flavour(s.lit[i] >= 1 ? "Lentera batu menyala hangat." : "Lentera batu ini padam. Di dalamnya ada sumbu kecil yang menunggu sinar.");
      }
      case "spout":
        if (s.water === "spout") return flavour("Air jernih menetes dari pipa bambu. Lumi tidak bisa membawa air dengan tangan.");
        return flavour("Pipa bambu terus meneteskan air. Tik, tik, tik.");
      case "perch": return flavour(s.branch >= 1 ? "Ranting berdaun di atas tiang bambu. Tempat duduk yang nyaman!" : "Tiang bambu tua, gundul tanpa ranting.");
      case "bud": return flavour(s.bud >= 1 ? "Daun teratai dengan bunga merah muda." : "Kuncup teratai yang masih tidur. Dia bergoyang pelan.");
      case "glint": return flavour("Ada sesuatu berkilau di dasar kolam! Terlalu dalam untuk Lumi.");
      case "koi": return flavour(s.calm < 1 ? "Ikan koi berkejaran dengan riang. Cipratannya membasahi daun!" : "Ikan koi berenang pelan dan tenang. Mereka suka lagu Lumi.");
      default:
        if (tag.startsWith("flute")) return onFlute(Number(tag.slice(5)));
    }
  }

  function onFlute(i) {
    if (s.mist < 1) return;
    if (i === 1 && s.cricket.where === "flute") {
      if (lumi.small) return lockRun(freeCricket);
      cricket();
      return flavour("Krik-krik... ada suara dari dalam seruling jingga. Lubangnya terlalu kecil untuk Lumi.");
    }
    if (i === 4) {
      if (s.shoot >= 1) return flavour("Seruling biru yang baru. Masih bau bambu segar!");
      if (carry === "water") return lockRun(pourWater);
      if (carry === "bell") return flavour("Lonceng ini bukan untuk tunas. Lonceng ini milik Gerbang Angin.");
      return flavour(s.wet >= 1 ? "Tanah tunas sudah basah. Dia menunggu sihir alam." : "Tunas bambu kecil yang kering. Dia haus sekali...");
    }
    if (i === 2 && s.seg.where !== "flute") {
      if (!F.crossed) return flavour("Seruling kuning patah di atas. Potongannya hilang... mungkin di dekat kolam?");
      if (partner("flute")) return;
      return lockRun(fixSegment);
    }
    if (carry === "water") return flavour("Seruling tidak perlu air. Air ini untuk yang haus.");
    flavour(`Seruling ${FLUTES[i].color}. Kalau angin masuk ke dalamnya, dia bernyanyi.`);
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [at, skill] = goal.split("|");
    let p = null;
    if (at === "cat") p = { x: biscuit.x, y: biscuit.y + 6 };
    else if (at === "pebble") p = { x: pebble.x, y: pebble.y + 4 };
    else if (at === "mist") p = { x: 120, y: 116 };
    else if (at === "koi") p = { x: POND.x, y: POND.z - 4 };
    else if (at === "pad") {
      const i = s.pads.findIndex((q) => q.slot < 0 && q.on >= 1);
      if (i >= 0) {
        const q = s.pads[i];
        let k = -1, bd = Infinity;
        for (let j = 0; j < 3; j++) if (!s.pads.some((o) => o.slot === j) && d2(q.x, q.z, ...SLOTS[j]) < bd) {
          bd = d2(q.x, q.z, ...SLOTS[j]);
          k = j;
        }
        if (k >= 0) {
          const dx = SLOTS[k][0] - q.x, dz = SLOTS[k][1] - q.z, d = Math.hypot(dx, dz) || 1;
          p = { x: q.x - (dx / d) * 14, y: q.z - (dz / d) * 14 };
        }
      }
    } else if (at === "lantern") {
      const i = s.lit[0] < 1 ? 0 : 1;
      p = { x: P.LANTERNS[i][0], y: P.LANTERNS[i][1] + 8 };
    } else if (at === "bird") p = { x: s.bird.x - 10, y: s.bird.z + 16 };
    else if (at === "flute") p = { x: FLUTES[MELODY[mel]].x, y: 92 };
    else {
      const i = world.interact.find((o) => o.tag === at);
      if (i) p = { x: i.x, y: i.y };
    }
    if (skill && p && near(p.x, p.y, 26)) {
      const btn = skill === "glow" ? ui.skillButton?.("glow") ?? ui.glowButton : ui.skillButton?.(skill);
      if (btn) return btn;
    }
    return p;
  }

  function update(dt) {
    clock += dt;
    if (pebble.riding) {
      pebble.x = biscuit.x;
      pebble.y = biscuit.y;
    }
    const pg = pLift ?? groundAt(pebble.x, pebble.y);
    pebble.lift = pLift !== null ? pLift : (pebble.lift ?? 0) + (pg - (pebble.lift ?? 0)) * Math.min(1, dt * 10);
    const cg = cLift ?? groundAt(biscuit.x, biscuit.y);
    biscuit.height = cLift !== null ? cLift : (biscuit.height ?? 0) + (cg - (biscuit.height ?? 0)) * Math.min(1, dt * 10);
    const sg = s.seg;
    if (sg.where === "pebble") {
      const h = pebble.riding ? biscuit.height + (biscuit.backHeight ?? 7) : pebble.lift;
      sg.x = pebble.x - 6;
      sg.y = h + 7.5;
      sg.z = pebble.y - 1;
      sg.rz = -Math.PI / 2;
      sg.rx = 0;
    }
    if (!running && api.step !== "done" && lumi.glowing) {
      if (!F.cat && nearCat(36)) lockRun(wakeCat);
      else if (s.mist >= 1) for (let i = 0; i < 2; i++) if (s.lit[i] < 1 && near(P.LANTERNS[i][0], P.LANTERNS[i][1], 26)) lightLantern(i);
    }
    if (s.bird.show > 0.5 && !F.duet && !running) {
      const b = s.bird, close = near(b.x, b.z, 95);
      duet.t -= dt;
      if (duet.phase === "sing" && duet.t <= 0) {
        b.sing = 0;
        duet.phase = "wait";
        duet.t = 9;
        if (duet.n === 0 && close) flavour("Bulbul berhenti bernyanyi dan melihat Lumi... dia menunggu jawaban.");
      } else if (duet.phase === "pause" && duet.t <= 0) birdSings();
      else if (duet.phase === "wait") {
        if (Math.floor(clock * 2) !== Math.floor((clock - dt) * 2)) fx.spark.emit(b.x, b.y + 8, b.z, 0, 3, 0, 0.7, 0.6, 0xfff2a0);
        if (duet.t <= 0 && close) birdSings();
        else if (duet.t <= 0) duet.t = 2;
      }
    }
  }

  return { first: "wake", steps: STEPS, vague: true, onAction, goalPoint, update };
}
