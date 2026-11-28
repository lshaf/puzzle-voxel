import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { croak, toadCroak, whoosh, rustle, sneeze, meow, purr, gnaw, snap, creak, thud, squeak, pop, bubbling, splash, sparkle, hum } from "./sfx.js";

const ORDER = [1, 3, 0, 2];
const COLOR = ["hijau", "kuning", "biru", "merah muda"];
const LNAME = ["lentera di ujung dermaga", "lentera di tepi kiri rawa"];

const STEPS = {
  herd1: {
    goal: "reeds",
    hint: "Senja turun di rawa. Ada titik-titik kecil yang bersembunyi di rumput tinggi... Mereka suka mengikuti sesuatu yang terang.",
    hint2: "Terbang ke rumput tinggi di kiri depan, lalu pakai Cahaya. Kunang-kunang akan mengikuti Lumi!",
  },
  lantern1: {
    goal: "lantern",
    hint: "Kunang-kunang terbang di belakang Lumi! Mereka butuh rumah kecil dari kaca untuk bermalam.",
    hint2: "Biarkan Cahaya tetap menyala, bawa kunang-kunang ke lentera di ujung dermaga, lalu tekan Aksi di lentera.",
  },
  bloom: {
    goal: "lotusA",
    hint: "Di kolam ada dua kuncup besar yang tertutup rapat. Salah satunya berkedip-kedip dari dalam...",
    hint2: "Terbang ke kuncup teratai merah muda yang berkedip di tengah kolam, lalu pakai Tumbuh supaya mekar.",
  },
  herd2: {
    goal: "lotusA",
    hint: "Bunganya mekar! Kunang-kunang di dalamnya masih malu-malu... mereka menunggu teman yang bersinar.",
    hint2: "Terbang ke bunga teratai yang mekar, lalu pakai Cahaya supaya kunang-kunang mengikuti Lumi.",
  },
  lantern2: {
    goal: "lantern",
    hint: "Masih ada satu rumah kaca yang gelap dan sepi...",
    hint2: "Biarkan Cahaya tetap menyala, bawa kunang-kunang ke lentera di tepi kiri rawa, lalu tekan Aksi di lentera.",
  },
  ripen: {
    goal: "cattail",
    hint: "Biscuit tidur pulas sekali. Hidung kucing gampang geli... apalagi kalau ada sesuatu yang lembut dan berbulu.",
    hint2: "Terbang ke tanaman ekor kucing di dekat Biscuit, lalu pakai Tumbuh supaya ujungnya jadi berbulu.",
  },
  tickle: {
    goal: "cattail",
    hint: "Ujung tanaman itu sekarang lembut seperti kapas. Kapas yang ringan bisa terbang ke mana-mana...",
    hint2: "Dari dekat tanaman berbulu, hadap ke Biscuit, lalu pakai Tiup. Kapasnya akan menggelitik hidung Biscuit!",
  },
  raise: {
    goal: "boat",
    hint: "Di pojok kanan ada sesuatu yang tenggelam di air dangkal. Kalau diisi udara, benda itu bisa mengapung lagi...",
    hint2: "Terbang ke perahu yang tenggelam di kanan, hadap ke sana, lalu pakai Gelembung supaya perahunya mengapung.",
  },
  float: {
    goal: "biscuit",
    hint: "Biscuit dan Pebble ingin ke seberang, tapi lumpurnya lengket dan basah. Kaki kucing tidak suka basah...",
    hint2: "Terbang ke Biscuit di tepi lumpur, hadap ke dia, lalu pakai Gelembung. Biscuit dan Pebble akan melayang!",
  },
  blow: {
    goal: "bubble",
    hint: "Mereka melayang! Tapi benda bulat itu tidak punya sayap... siapa yang bisa mendorongnya?",
    hint2: "Terbang ke sebelah kiri gelembung, hadap ke kanan, lalu pakai Tiup sampai gelembungnya tiba di seberang lumpur.",
  },
  gnaw: {
    goal: "post",
    hint: "Perahunya terikat erat ke tiang. Simpul talinya tinggi sekali untuk gigi kecil... kecuali ada yang menggendong.",
    hint2: "Tekan Aksi di tiang tali. Biscuit akan berdiri tinggi, dan Pebble menggigit talinya.",
  },
  sail: {
    goal: "boat",
    hint: "Perahu kecil tanpa dayung, tapi punya layar daun... Pulau pohon dedalu menunggu di seberang kolam.",
    hint2: "Terbang ke belakang perahu, hadap ke pulau pohon besar, lalu pakai Tiup untuk mendorong perahunya.",
  },
  rope: {
    goal: "ledge",
    hint: "Rumah kaca yang paling besar tergantung tinggi di pohon. Ujung talinya tersangkut di akar yang tinggi... Siapa yang pandai melompat?",
    hint2: "Tekan Aksi di gulungan tali di atas akar tinggi. Biscuit melompat, lalu Biscuit dan Pebble menarik talinya bersama.",
  },
  listen: {
    goal: "kodok",
    hint: "Di pojok kiri belakang ada yang mendengkur di bawah payung hijau. Dia tahu lagu rawa...",
    hint2: "Terbang ke daun teratai besar di pojok kiri belakang, hadap ke sana, lalu pakai Tiup supaya Kodok Tua bangun.",
  },
  choir: {
    goal: "frog",
    hint: "Krok, krok! Empat penyanyi menunggu giliran. Ingat siapa yang bernyanyi duluan?",
    hint2: "Tekan Aksi pada kodok sesuai urutan: kuning, merah muda, hijau, lalu biru. Lupa? Tekan Aksi pada Kodok Tua.",
  },
  final: {
    goal: "great",
    hint: "Kodok sudah bernyanyi, pintu rumah kaca besar terbuka... Kunang-kunang pulang mengikuti cahaya yang paling terang.",
    hint2: "Terbang ke Lentera Besar di pohon dedalu, lalu pakai Cahaya!",
  },
};

export default function rawaKunang({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points, sw = world.flies.swarms;
  s.actors = { pebble, biscuit };
  pebble.scripted = false;
  biscuit.scripted = true;
  biscuit.mode = "sleep";
  biscuit.sitting = false;
  biscuit.height = 0;
  const F = { lantern: [false, false], bloomA: false, bloomB: false, ripe: false, awake: false, boatUp: false, across: false, freed: false, docked: false, lowered: false, toad: false, sung: false };
  let chain = "A", busy = false, prog = 0, flip = 0, glowCd = 0, pushing = false, peeking = false, playing = false;

  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const dp = (p) => dist(p[0], p[1]);
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const alt = (a, b) => (flip++ % 2 ? b : a);
  const lit = () => F.lantern.filter(Boolean).length;
  const following = () => sw.findIndex((w) => w.mode === "follow");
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
    ui.setGlow?.(false);
  };
  const catAct = async (name, sec) => {
    if (biscuit.act) await biscuit.act(name, sec);
    else await wait(sec ?? 1);
  };
  const hopTo = (x, y, h0, h1, hop = 8) => {
    const d = Math.hypot(x - biscuit.x, y - biscuit.y), dur = Math.max(0.6, d / 120);
    return Promise.all([biscuit.go({ x, y }, { hop }), tween(dur, (k) => (biscuit.height = h0 + (h1 - h0) * k), ease.linear)]);
  };

  function next() {
    if (!lit()) return sw[0].mode === "follow" ? "lantern1" : "herd1";
    const a = !F.bloomA ? "bloom" : lit() < 2 ? (following() >= 0 ? "lantern2" : "herd2") : null;
    const b = !F.ripe ? "ripen" : !F.awake ? "tickle" : null;
    if (a || b) return chain === "B" ? b ?? a : a ?? b;
    if (!F.boatUp) return "raise";
    if (!F.across) return s.cat === "bubble" ? "blow" : "float";
    if (!F.freed) return "gnaw";
    if (!F.docked) return "sail";
    if (!F.lowered) return "rope";
    if (!F.toad) return "listen";
    if (!F.sung) return "choir";
    return "final";
  }

  function refresh() {
    const n = next();
    if (n !== api.step) goTo(n);
  }

  function later(sec = 1.4) {
    wait(sec).then(() => {
      if (!busy && api.step !== "done") refresh();
    });
  }

  function follow(k) {
    sw[k].mode = "follow";
    chime();
    world.fx.glint.emit(lumi.x, 18, lumi.y, 0, 6, 0, 1.4, 0.8, 0xe8ff9a);
    say(k === 0 ? "Wah! Kunang-kunang keluar dari rumput dan terbang mengikuti cahaya Lumi!" : "Kunang-kunang dari bunga teratai ikut terbang di belakang Lumi!", 5);
    later(1.6);
  }

  function emptyLanternNear(range) {
    let best = -1, bd = range;
    for (let i = 0; i < 2; i++) {
      if (F.lantern[i]) continue;
      const d = dist(world.lanternAt[i].x, world.lanternAt[i].z);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  async function deliver(k, li) {
    const L = world.lanternAt[li];
    await lumi.flyTo({ x: L.x + 8, y: L.z + 8 });
    sw[k].mode = "lantern";
    sw[k].lantern = li;
    bloop();
    await wait(0.9);
    await tween(1.2, (q) => (s.lit[li] = q), ease.out);
    chime();
    vfx.spawn("collect-burst", L.x, L.z, { height: 12 });
    F.lantern[li] = true;
    if (k === 1) chain = "A";
    if (following() < 0) glowOff();
    if (lit() === 1) {
      s.blinkA = 1;
      say("Lenteranya menyala! Cahayanya memantul di kolam... Lihat, ada kuncup besar yang berkedip di tengah kolam.", 6);
    } else say("Dua lentera menyala! Rawa jadi lebih terang dan hangat.", 5);
    await wait(1.8);
    refresh();
  }

  function glowChange() {
    const k = following();
    if (!lumi.glowing) {
      if (k < 0) return false;
      const li = emptyLanternNear(30);
      if (li >= 0) {
        go(() => deliver(k, li));
        return true;
      }
      for (const w of sw) if (w.mode === "follow") w.mode = "home";
      say("Oh! Cahayanya padam, jadi kunang-kunang terbang pulang ke rumahnya. Mereka hanya mengikuti cahaya.", 6);
      later(1.5);
      return true;
    }
    return glowNear();
  }

  function glowNear() {
    if (!lumi.glowing || busy) return false;
    if (sw[0].mode === "home" && dp(P.REEDS) < 34) {
      follow(0);
      return true;
    }
    if (sw[1].mode === "home" && F.bloomA && dp(P.LOTUS_A) < 34) {
      follow(1);
      return true;
    }
    if (dist(P.GREAT[0], P.GREAT[1]) < 40 && F.docked) {
      if (F.lowered && F.sung) {
        go(finale);
        return true;
      }
    }
    return false;
  }

  function glowAction() {
    if (glowChange()) return;
    if (!lumi.glowing) return;
    if (biscuit.mode === "sleep" && dist(biscuit.x, biscuit.y) < 34) return say("Cahayanya hangat sekali... Biscuit malah tidur makin nyenyak. Purrr.", 4);
    if (!F.bloomA && dp(P.LOTUS_A) < 34) return say(lit() ? "Kuncup itu berkedip membalas cahaya Lumi! Ada sesuatu yang hidup di dalamnya." : "Kuncupnya diam saja. Rawa masih terlalu gelap.", 4);
    if (!F.bloomB && dp(P.LOTUS_B) < 34) return say("Kuncup putih itu tidak berkedip. Hmm...", 3);
    if (dp(P.SHROOM) < 30) return say("Jamur biru dan cahaya Lumi bersinar bersama. Cantik!", 3);
    if (dp(P.KODOK) < 34 && !F.toad) return say("Dengkuran di bawah daun makin keras. Krrr... krrr...", 3);
    if (dist(P.GREAT[0], P.GREAT[1]) < 40) {
      if (!F.docked || !F.lowered) return say("Lentera Besar tergantung tinggi dan pintunya tertutup. Cahaya Lumi belum bisa masuk.", 4);
      if (!F.sung) return say("Pintu Lentera Besar terbuka... tapi kunang-kunang belum mau pulang. Rawa masih sepi tanpa lagu.", 5);
    }
  }

  async function tickle() {
    F.awake = true;
    chain = "B";
    whoosh();
    say("Wusss! Kapas halus terbang ke hidung Biscuit...", 4);
    const [cx, cz] = P.CATTAIL, dx = biscuit.x - cx, dz = biscuit.y - cz;
    for (let i = 0; i < 26; i++) world.fx.puff.emit(cx + (Math.random() - 0.5) * 6, 10 + Math.random() * 6, cz + (Math.random() - 0.5) * 4, dx * (0.8 + Math.random() * 0.5), -4 + Math.random() * 6, dz * (0.8 + Math.random() * 0.5), 0.9 + Math.random() * 0.8, 1.4, 0xf6efe2);
    tween(1.2, (k) => (s.fluffGone = k), ease.out);
    await wait(1.3);
    sneeze();
    await wait(0.45);
    vfx.spawn("poof", biscuit.x, biscuit.y, { height: 6 });
    say("Haaa... HATCHI! Biscuit bangun!", 4);
    if (biscuit.wake) await biscuit.wake();
    biscuit.mode = "awake";
    meow();
    pebble.scripted = true;
    say("Biscuit menggeliat dan menguap. Pebble langsung naik ke punggungnya. Ciit!", 5);
    await pebble.go({ x: biscuit.x - 9, y: biscuit.y + 3 }, { speed: 70 });
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 6 });
    pebble.riding = biscuit;
    squeak();
    await biscuit.go({ x: P.BOG_W[0], y: P.BOG_W[1] }, { speed: 40 });
    s.cat = "bog";
    biscuit.face = 1;
    biscuit.sitting = true;
    await catAct("look", 1.2);
    say("Biscuit ingin ke seberang lumpur... tapi dia tidak suka kakinya basah. Iiih!", 5);
    await wait(1.6);
    refresh();
  }

  async function raiseBoat() {
    F.boatUp = true;
    world.bubbleUp(s.boat.x, s.boat.z);
    bubbling();
    say("Blub, blub, blub! Gelembung ajaib masuk ke bawah perahu...", 4);
    await tween(2.4, (k) => (s.boatUp = k), ease.inOut);
    splash(0.08);
    for (let i = 0; i < 10; i++) world.fx.puff.emit(s.boat.x + (Math.random() - 0.5) * 18, -2, s.boat.z + (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 12, 10 + Math.random() * 10, (Math.random() - 0.5) * 8, 0.8, 0.7, 0xbfe8f0);
    chime();
    say(F.across ? "Perahunya mengapung! Tapi talinya masih terikat erat ke tiang." : "Perahunya mengapung! Tapi talinya terikat erat ke tiang di seberang lumpur.", 5);
    await wait(1.6);
    refresh();
  }

  async function floatCat() {
    s.cat = "bubble";
    biscuit.sitting = false;
    const b = s.bub;
    b.x = biscuit.x;
    b.z = biscuit.y;
    b.y = 6;
    bubbling();
    await tween(1.2, (k) => {
      b.on = k;
      b.y = 6 + 6 * k;
    }, ease.out);
    meow();
    say("Plop! Biscuit dan Pebble melayang di dalam gelembung! Meong?!", 5);
    await wait(1.4);
    refresh();
  }

  function pushBubble() {
    if (pushing) return;
    const b = s.bub, f = face(), ax = b.x - lumi.x, az = b.z - lumi.y, ad = Math.hypot(ax, az) || 1;
    let dx = f.x * 0.55 + (ax / ad) * 0.45, dz = f.y * 0.55 + (az / ad) * 0.45;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const fx = b.x, fz = b.z;
    const tx = Math.max(P.BOG_W[0], Math.min(P.BOG_E[0], fx + dx * 26)), tz = Math.max(120, Math.min(154, fz + dz * 26));
    whoosh(0.07);
    pushing = true;
    tween(1.1, (k) => {
      b.x = fx + (tx - fx) * k;
      b.z = fz + (tz - fz) * k;
    }, ease.out).then(() => {
      pushing = false;
      if (b.x >= P.BOG_E[0] - 14) go(landCat);
      else if (tx > fx + 4) say(alt("Wusss! Gelembungnya melayang di atas lumpur!", "Hampir sampai! Tiup lagi!"), 3);
      else say("Ups, gelembungnya melayang ke arah lain. Tiup dari sebelah kiri gelembung!", 4);
    });
  }

  async function landCat() {
    const b = s.bub, fx = b.x, fz = b.z;
    await tween(1.1, (k) => {
      b.x = fx + (P.BOG_E[0] - fx) * k;
      b.z = fz + (P.BOG_E[1] - fz) * k;
      b.y = 12 - 4 * k;
    }, ease.inOut);
    pop();
    vfx.spawn("poof", b.x, b.z, { height: 8 });
    b.on = 0;
    s.cat = "far";
    await tween(0.4, (k) => (biscuit.height = 4 * (1 - k)), ease.in);
    biscuit.height = 0;
    thud();
    F.across = true;
    meow();
    say("Pop! Biscuit mendarat di seberang lumpur. Kakinya tetap kering! Meong!", 5);
    await biscuit.go({ x: P.CAT_POST[0], y: P.CAT_POST[1] }, { speed: 40 });
    biscuit.sitting = true;
    await wait(1.2);
    refresh();
  }

  async function gnawRope() {
    biscuit.sitting = false;
    if (Math.hypot(biscuit.x - P.CAT_POST[0], biscuit.y - P.CAT_POST[1]) > 2) await biscuit.go({ x: P.CAT_POST[0], y: P.CAT_POST[1] }, { speed: 40 });
    biscuit.face = 1;
    say("Biscuit berdiri tinggi-tinggi, dan Pebble meraih simpul tali di tiang!", 4);
    const stretch = catAct("stretch", 2.4);
    await wait(0.6);
    gnaw();
    for (let i = 0; i < 10; i++) world.fx.puff.emit(P.POST[0] + 0.5, 9.5, P.POST[1] + 1.5, (Math.random() - 0.5) * 10, 4 + Math.random() * 6, 4 + Math.random() * 4, 0.6, 0.7, 0xc8a878);
    await stretch;
    snap();
    s.tied = false;
    F.freed = true;
    const b = s.boat, fx = b.x, fz = b.z;
    say("Krek! Talinya putus. Perahunya bebas!", 4);
    await tween(1.4, (k) => {
      b.x = fx + (P.BOAT_FREE[0] - fx) * k;
      b.z = fz + (P.BOAT_FREE[1] - fz) * k;
    }, ease.inOut);
    await hopTo(b.x, b.z, 0, b.y + 1.4, 10);
    s.cat = "boat";
    meow();
    say("Hup! Biscuit melompat ke perahu bersama Pebble. Biscuit tidak suka air... tapi perahu ini kering.", 6);
    await wait(1.6);
    refresh();
  }

  function pushBoat() {
    if (pushing) return;
    const b = s.boat, f = face(), ax = b.x - lumi.x, az = b.z - lumi.y, ad = Math.hypot(ax, az) || 1;
    let dx = f.x * 0.55 + (ax / ad) * 0.45, dz = f.y * 0.55 + (az / ad) * 0.45;
    const dl = Math.hypot(dx, dz) || 1;
    dx /= dl;
    dz /= dl;
    const a0 = b.a, a1 = Math.atan2(-dz, dx);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    let moved = 0, lx = b.x, lz = b.z;
    whoosh(0.07);
    splash(0.03);
    pushing = true;
    tween(1.3, (k) => {
      b.a = a0 + da * Math.min(1, k * 1.6);
      const nx = lx + dx * 24 * k, nz = lz + dz * 24 * k;
      if (world.isWater(nx, nz) && world.isWater(nx + dx * 9, nz + dz * 9)) {
        b.x = nx;
        b.z = nz;
        moved = k;
      }
    }, ease.out).then(() => {
      pushing = false;
      if (Math.hypot(b.x - P.DOCK_I[0], b.z - P.DOCK_I[1]) < 24) return go(dock);
      if (moved < 0.15) return say("Perahunya menabrak tepi. Tiup dari arah lain!", 4);
      say(alt("Wusss! Layar daunnya mengembang dan perahu meluncur!", "Biscuit memegang pinggir perahu erat-erat. Meong! Tiup lagi!"), 4);
    });
  }

  async function dock() {
    const b = s.boat, fx = b.x, fz = b.z, a0 = b.a;
    let da = Math.PI - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    await tween(1.4, (k) => {
      b.x = fx + (P.DOCK_I[0] - fx) * k;
      b.z = fz + (P.DOCK_I[1] - fz) * k;
      b.a = a0 + da * k;
    }, ease.inOut);
    thud();
    s.cat = "islet";
    await hopTo(P.LAND_I[0], P.LAND_I[1], biscuit.height, 0, 8);
    biscuit.height = 0;
    F.docked = true;
    meow();
    say("Perahunya sampai di pulau pohon dedalu! Biscuit melompat ke darat. Meong!", 5);
    await wait(1.6);
    refresh();
  }

  async function ropeScene() {
    biscuit.sitting = false;
    await biscuit.go({ x: P.LEDGE[0] - 3, y: P.LEDGE[1] + 12 }, { speed: 45 });
    say("Biscuit siap melompat ke akar yang tinggi. Hup!", 4);
    await hopTo(P.CAT_LEDGE[0], P.CAT_LEDGE[1], 0, 10, 12);
    biscuit.face = 1;
    await catAct("swat", 0.9);
    thud();
    const e = s.ropeEnd, ex = e.x, ey = e.y, ez = e.z;
    s.ropeDown = 1;
    await tween(0.8, (k) => {
      e.x = ex + (P.ROPE_END[0] - ex) * k;
      e.z = ez + (P.ROPE_END[1] - ez) * k;
      e.y = ey + (1.5 - ey) * k + Math.sin(k * Math.PI) * 4;
    }, ease.in);
    say("Biscuit menepuk gulungan tali. Talinya jatuh ke bawah!", 4);
    await hopTo(P.PULL_A[0] + 5, P.PULL_A[1] - 1, 10, 0, 8);
    biscuit.height = 0;
    pebble.x = biscuit.x - 3;
    pebble.y = biscuit.y + 2;
    pebble.riding = null;
    await pebble.go({ x: P.ROPE_END[0], y: P.ROPE_END[1] }, { speed: 50 });
    squeak();
    say("Ayo tarik bersama! Satu, dua, tiga!", 4);
    creak();
    const pull = (x, y) => {
      e.x = x;
      e.z = y;
    };
    await Promise.all([
      pebble.go({ x: P.PULL_B[0] - 4, y: P.PULL_B[1] - 2 }, { speed: 6, anim: "push", face: 1, carry: pull }),
      biscuit.go({ x: P.PULL_B[0] + 4, y: P.PULL_B[1] + 1 }, { speed: 6, anim: "sneak", face: 1 }),
      tween(2.2, (k) => (s.lower = k), ease.inOut),
    ]);
    thud();
    creak();
    await tween(1, (k) => (s.door = k), ease.out);
    chime();
    vfx.spawn("collect-burst", P.GREAT[0], P.GREAT[1], { height: 20 });
    F.lowered = true;
    biscuit.sitting = true;
    say("Lentera Besar turun, dan pintunya terbuka! Tapi di dalamnya masih gelap dan sepi...", 6);
    await wait(1.8);
    refresh();
  }

  async function sing() {
    playing = true;
    s.toadSing = 1;
    toadCroak();
    await wait(0.9);
    for (const i of ORDER) {
      const f = world.frogs[i];
      f.pulse = 1;
      f.hop = 1;
      croak(i);
      world.fx.glint.emit(P.FROGS[i][0], 4, P.FROGS[i][1] + 2, 0, 6, 0, 1.3, 0.8, 0xfff0c0);
      await wait(0.9);
    }
    prog = 0;
    playing = false;
  }

  async function wakeToad() {
    whoosh();
    await tween(1.5, (k) => (s.leafOff = k), ease.inOut);
    splash(0.05);
    F.toad = true;
    say("Wusss! Daun besar terbang... Ada Kodok Tua di bawahnya! Dia membetulkan kacamatanya. Dengarkan lagunya!", 6);
    await wait(1.4);
    await sing();
    say("Krok! Itu lagu rawa. Ingat urutannya, ya!", 4);
    await wait(1.2);
    refresh();
  }

  function peekToad() {
    if (peeking) return;
    peeking = true;
    whoosh(0.06);
    toadCroak(0.3);
    tween(2.6, (k) => (s.peek = Math.sin(k * Math.PI)), ease.linear).then(() => (peeking = false));
    say("Krok? Kodok Tua mengintip dari bawah daun. \"Kami bernyanyi untuk Lentera Besar... tapi lenteranya masih tergantung tinggi.\" Dia tidur lagi.", 7);
  }

  async function replay() {
    await lumi.flyTo({ x: P.KODOK[0] + 14, y: P.KODOK[1] + 14 });
    say("Kodok Tua bernyanyi lagi. Dengarkan baik-baik!", 4);
    await sing();
  }

  function pressFrog(i) {
    const f = world.frogs[i];
    f.pulse = 1;
    f.hop = 1;
    croak(i);
    if (F.sung) return say("Krok! Kodok itu masih bernyanyi dengan gembira.", 3);
    if (!F.toad) return say(F.lowered ? `Krok! Kodok ${COLOR[i]} bernyanyi sendirian. Kodok Tua pasti tahu lagunya.` : `Krok! Kodok ${COLOR[i]} bernyanyi sendirian. Kodok-kodok sedang menunggu sesuatu.`, 4);
    if (playing) return;
    if (ORDER[prog] === i) {
      prog++;
      if (prog >= 4) return go(choirDone);
      return say(prog === 1 ? `Krok! Kodok ${COLOR[i]} mulai bernyanyi!` : `Krok! Kodok ${COLOR[i]} ikut bernyanyi!`, 3);
    }
    prog = 0;
    for (let j = 0; j < 4; j++) {
      world.frogs[j].pulse = 0.6;
      croak(j, j * 0.08, 0.04);
    }
    say("Krok-krok-krok! Lagunya jadi lucu, hihi. Urutannya belum pas. Tekan Aksi pada Kodok Tua untuk mendengar lagunya lagi.", 6);
  }

  async function choirDone() {
    F.sung = true;
    for (let r = 0; r < 2; r++)
      for (let j = 0; j < 4; j++) {
        world.frogs[ORDER[j]].pulse = 1;
        croak(ORDER[j], r * 1.2 + j * 0.25, 0.08);
      }
    hum(0.05);
    await tween(2.4, (k) => (s.choir = k), ease.inOut);
    sparkle();
    say("Paduan suara kodok bernyanyi bersama! Lagu rawa terdengar ke seluruh kolam. Kunang-kunang di lentera ikut berkedip.", 6);
    await wait(2);
    refresh();
  }

  async function finale() {
    await lumi.flyTo({ x: P.GREAT[0] + 12, y: P.GREAT[1] + 14 });
    say("Kunang-kunang melihat cahaya Lumi dan mendengar lagu kodok... Mereka pulang!", 5);
    sw[0].mode = "stream";
    sw[1].mode = "stream";
    hum(0.08);
    await wait(2.6);
    sparkle();
    chime();
    await tween(3, (k) => (s.finale = k), ease.inOut);
    vfx.spawn("collect-burst", P.GREAT[0], P.GREAT[1], { height: 22 });
    if (biscuit.act) biscuit.act("purr", 2.6);
    purr();
    pebble.go({ x: pebble.x, y: pebble.y }, { hop: 8 });
    await celebrate("Hore! Kunang-kunang pulang ke Lentera Besar, dan Rawa Kunang-Kunang bersinar terang sepanjang malam!");
  }

  function aim(list) {
    const f = face();
    let best = null, bs = Infinity;
    for (const t of list) {
      if (!t) continue;
      const dx = t.x - lumi.x, dz = t.z - lumi.y, d = Math.hypot(dx, dz);
      if (d > t.reach) continue;
      const dot = d < 12 ? 1 : (dx * f.x + dz * f.y) / d;
      if (dot < 0.2) continue;
      const sc = d * (1.4 - dot * 0.4) - (t.pri ?? 0);
      if (sc < bs) {
        bs = sc;
        best = t;
      }
    }
    return best;
  }

  function near(list, range) {
    let best = null, bd = range;
    for (const t of list) {
      if (!t) continue;
      const d = dist(t.x, t.z) - (t.pri ?? 0);
      if (d < bd) {
        bd = d;
        best = t;
      }
    }
    return best;
  }

  const T = (id, p, reach, pri) => ({ id, x: p[0], z: p[1], reach, pri });

  function gust() {
    const L = [
      T("cattail", P.CATTAIL, 50, F.ripe && !F.awake ? 6 : 0),
      !F.awake ? { id: "biscuit", x: biscuit.x, z: biscuit.y, reach: 50, pri: F.ripe ? 6 : 0 } : null,
      s.cat === "bubble" ? { id: "catbub", x: s.bub.x, z: s.bub.z, reach: 64, pri: 20 } : null,
      { id: "boat", x: s.boat.x, z: s.boat.z, reach: F.freed ? 70 : 50, pri: F.freed && !F.docked ? 14 : 0 },
      T("leaf", P.KODOK, 60, 4),
      T("turtle", P.TURTLE, 40),
      T("reeds", P.REEDS, 44),
      T("lotusA", P.LOTUS_A, 40), T("lotusB", P.LOTUS_B, 40),
      T("lantern0", P.L1, 36), T("lantern1", P.L2, 36),
      T("great", P.GREAT, 40),
      T("tock", P.TOCK, 30),
      ...P.FROGS.map((p, i) => T(`frog${i}`, p, 32)),
      F.awake ? { id: "pets", x: biscuit.x, z: biscuit.y, reach: 30 } : { id: "pebble", x: pebble.x, z: pebble.y, reach: 26 },
    ];
    const t = aim(L);
    if (!t) return;
    switch (t.id) {
      case "cattail":
      case "biscuit":
        if (F.ripe && !F.awake) return go(tickle);
        if (t.id === "cattail") {
          rustle();
          return say("Tanamannya bergoyang-goyang. Ujungnya masih keras dan cokelat.", 4);
        }
        return say("Bulu Biscuit berkibar... dia menggeliat, lalu tidur lagi. Zzz.", 4);
      case "catbub":
        return pushBubble();
      case "boat":
        if (!F.boatUp) return say("Air beriak di atas perahu yang tenggelam. Layar daunnya bergoyang, tapi perahunya tetap di dasar.", 5);
        if (!F.freed) return say("Perahunya bergoyang, tapi talinya menahan erat.", 4);
        if (F.docked) return say("Perahunya sudah sampai di pulau.", 3);
        return pushBoat();
      case "leaf":
        if (F.toad) return say("Kodok Tua tersenyum. Krok! Kacamatanya hampir jatuh.", 3);
        if (!F.lowered) return peekToad();
        return go(wakeToad);
      case "turtle":
        world.turtle.hide = 1;
        return say("Kura-kura menyembunyikan kepalanya. Hihi, dia kaget!", 3);
      case "reeds":
        rustle();
        return say(sw[0].mode === "home" ? "Kunang-kunang beterbangan sebentar, lalu bersembunyi lagi di rumput." : "Rumput tinggi bergoyang. Kresek-kresek!", 4);
      case "lotusA":
      case "lotusB":
        return say("Kuncupnya bergoyang di atas air... tapi tetap tertutup.", 3);
      case "lantern0":
      case "lantern1":
        return say("Lenteranya berayun pelan. Ting...", 3);
      case "great":
        return say("Lentera Besar berayun pelan... angin tidak bisa menyalakannya.", 3);
      case "tock":
        return say("Hu-huu! Bulu Tock jadi berantakan! Hihi.", 3);
      case "pebble":
        return say("Kumis Pebble bergoyang-goyang. Ciit! Geli!", 3);
      case "pets":
        return say("Wusss! Bulu Biscuit mengembang seperti bola. Meong!", 3);
      default:
        if (t.id.startsWith("frog")) return say("Kodok itu menutup matanya kena angin. Krok!", 3);
    }
  }

  function grow() {
    const L = [
      T("lotusA", P.LOTUS_A, 0, 4), T("lotusB", P.LOTUS_B, 0), T("cattail", P.CATTAIL, 0, 6),
      !F.awake ? { id: "biscuit", x: biscuit.x, z: biscuit.y } : null,
      T("reeds", P.REEDS, 0), T("shroom", P.SHROOM, 0), { id: "boat", x: s.boat.x, z: s.boat.z }, T("leaf", P.KODOK, 0),
    ];
    const t = near(L, 38);
    if (!t) {
      world.fx.glint.emit(lumi.x, 4, lumi.y, 0, 8, 0, 1.2, 0.8, 0xe8ff9a);
      return say(alt("Bunga-bunga kecil bermunculan di sekitar Lumi. Cantik!", "Lumut dan rumput tumbuh sedikit. Rawa terasa makin hijau."), 3);
    }
    switch (t.id) {
      case "lotusA":
        if (F.bloomA) return say("Bunga teratainya sudah mekar lebar.", 3);
        if (!lit()) return say("Kuncupnya tumbuh sedikit, lalu menutup lagi. Sepertinya dia malu kalau rawa masih gelap.", 5);
        F.bloomA = true;
        chain = "A";
        sparkle();
        tween(1.6, (k) => (s.bloom[0] = k), ease.out).then(() => {
          sw[1].mode = "home";
          sw[1].c.set(P.LOTUS_A[0], 6, P.LOTUS_A[1]);
          vfx.spawn("collect-burst", P.LOTUS_A[0], P.LOTUS_A[1], { height: 6 });
          say("Bunga teratai mekar! Di dalamnya ada kunang-kunang yang sedang tidur. Mereka bangun dan berkedip-kedip!", 6);
          later(2);
        });
        return;
      case "lotusB":
        if (F.bloomB) return say("Bunga teratai putih itu sudah mekar.", 3);
        F.bloomB = true;
        sparkle();
        tween(1.6, (k) => (s.bloom[1] = k), ease.out);
        return say("Bunga teratai putih mekar! Cantik sekali... tapi di dalamnya tidak ada kunang-kunang.", 5);
      case "cattail":
      case "biscuit":
        if (F.ripe) return say(F.awake ? "Tanamannya sudah tidak berbulu lagi." : "Ujung tanaman itu sudah lembut seperti kapas.", 3);
        F.ripe = true;
        chain = "B";
        rustle();
        sparkle();
        tween(1.4, (k) => (s.ripe = k), ease.out).then(() => {
          say("Ujung tanaman ekor kucing jadi lembut dan berbulu seperti kapas!", 5);
          later(1.8);
        });
        return;
      case "reeds":
        return say("Rumput tinggi jadi makin lebat. Tempat sembunyi yang nyaman!", 3);
      case "shroom":
        return say("Jamur biru bertambah satu. Pop!", 3);
      case "boat":
        return say("Lumut kecil tumbuh di pinggir perahu. Hihi.", 3);
      case "leaf":
        return say("Daun besar itu makin lebar... dengkuran di bawahnya makin pelan.", 3);
    }
  }

  function bubble() {
    const L = [
      !F.boatUp ? { id: "boat", x: s.boat.x, z: s.boat.z, reach: 60, pri: 6 } : null,
      s.cat === "bog" ? { id: "cat", x: biscuit.x, z: biscuit.y, reach: 54, pri: 8 } : { id: "catx", x: biscuit.x, z: biscuit.y, reach: 34 },
      s.cat === "dock" && !pebble.riding ? { id: "pebble", x: pebble.x, z: pebble.y, reach: 30 } : null,
      ...P.FROGS.map((p, i) => T(`frog${i}`, p, 30)),
      T("lotusA", P.LOTUS_A, 34), T("lotusB", P.LOTUS_B, 34), T("shroom", P.SHROOM, 34), T("tock", P.TOCK, 28), T("lantern0", P.L1, 30), T("lantern1", P.L2, 30),
    ];
    const t = aim(L);
    if (!t) return;
    switch (t.id) {
      case "boat":
        return go(raiseBoat);
      case "cat":
        return go(floatCat);
      case "catx":
        if (biscuit.mode === "sleep") return say("Plop! Gelembungnya pecah di hidung Biscuit. Dia cuma mengibaskan ekor.", 4);
        if (s.cat === "bubble") return say("Biscuit sudah di dalam gelembung.", 3);
        return say("Plop! Biscuit menepuk gelembungnya sampai pecah. Hihi.", 3);
      case "pebble":
        pop();
        return say("Pebble melayang sebentar... Ciit! Dia takut terbang sendirian tanpa Biscuit. Gelembungnya turun pelan-pelan.", 5);
      case "lotusA":
      case "lotusB":
        return say("Gelembungnya hinggap di atas kuncup, lalu pop!", 3);
      case "shroom":
        return say("Jamur biru di dalam gelembung... seperti lampu kecil. Pop!", 3);
      case "tock":
        return say("Tock melayang sebentar. Hu-huu! Aku bisa terbang sendiri, Lumi!", 3);
      case "lantern0":
      case "lantern1":
        return say("Gelembungnya pecah di kaca lentera. Ting!", 3);
      default:
        if (t.id.startsWith("frog")) return say("Kodok itu melompat ke dalam gelembung... plop! Gelembungnya pecah. Krok!", 3);
    }
  }

  function lanternAct(i) {
    if (F.lantern[i]) return say("Lentera ini sudah menyala. Kunang-kunang di dalamnya berkedip-kedip senang.", 4);
    const k = following();
    if (k >= 0) return go(() => deliver(k, i));
    return say(alt("Lentera kaca ini kosong dan gelap. Siapa yang mau tinggal di sini, ya?", "Lenteranya dingin dan gelap. Lentera ini butuh teman-teman kecil yang bercahaya."), 4);
  }

  function catAction() {
    if (biscuit.mode === "sleep") return say("Biscuit tidur pulas. Zzz... Dia tidak mau bangun kalau cuma dipanggil.", 4);
    switch (s.cat) {
      case "bog":
        return say("Biscuit menyentuh lumpur dengan kakinya... Iiih, basah! Dia tidak mau lewat.", 4);
      case "bubble":
        return say("Biscuit memeluk Pebble di dalam gelembung. Meong!", 3);
      case "far":
        if (!F.freed && F.boatUp) return go(gnawRope);
        if (!F.boatUp) return say("Biscuit menatap perahu yang tenggelam. Kalau talinya digigit sekarang, perahunya tetap di dasar air.", 5);
        return say("Biscuit siap berlayar!", 3);
      case "boat":
        return say("Biscuit memegang pinggir perahu erat-erat. Meong!", 3);
      case "islet":
        if (!F.lowered) return go(ropeScene);
        purr();
        biscuit.act?.("purr", 2.6);
        return say("Biscuit mendengkur senang. Purrr...", 3);
    }
  }

  function onAction(tag) {
    switch (tag) {
      case "glow":
        return glowAction();
      case "gust":
        return gust();
      case "grow":
        return grow();
      case "bubble":
        return bubble();
      case "reeds":
        return say(sw[0].mode === "home" ? "Ada titik-titik kecil berkedip di dalam rumput. Mereka malu-malu di tempat gelap." : "Rumput tinggi yang lebat. Kresek-kresek!", 4);
      case "lantern1":
        return lanternAct(0);
      case "lantern2":
        return lanternAct(1);
      case "lotusA":
        if (F.bloomA) return say(sw[1].mode === "home" ? "Kunang-kunang berkedip di dalam bunga. Mereka menunggu cahaya." : "Bunga teratai yang mekar lebar.", 4);
        return say(lit() ? "Kuncup teratai merah muda. Ada sesuatu yang berkedip di dalamnya!" : "Kuncup teratai besar yang tertutup rapat.", 4);
      case "lotusB":
        return say(F.bloomB ? "Bunga teratai putih. Harum!" : "Kuncup teratai putih. Diam dan tenang.", 3);
      case "shroom":
        if (following() >= 0) return say("Kunang-kunang berputar-putar di sekitar jamur... lalu kembali ke Lumi. Jamur ini sudah bercahaya sendiri!", 5);
        return say("Jamur biru yang bercahaya. Cantik, tapi bukan rumah kunang-kunang.", 4);
      case "cattail":
        return say(F.awake ? "Tanaman ekor kucing. Kapasnya sudah terbang semua." : F.ripe ? "Ujungnya lembut sekali, seperti kapas yang siap terbang." : "Tanaman ekor kucing. Ujungnya cokelat dan keras.", 4);
      case "boat":
        if (!F.boatUp) return say("Ada perahu kecil yang tenggelam di air dangkal. Hanya layar daunnya yang kelihatan.", 4);
        if (!F.freed) return say("Perahunya mengapung, tapi talinya terikat ke tiang.", 3);
        if (!F.docked) return say("Perahu kecil dengan layar daun. Dia butuh angin!", 3);
        return say("Perahu kecil yang sudah berlabuh di pulau.", 3);
      case "post":
        if (F.freed) return say("Tiang kayu tua. Talinya sudah putus.", 3);
        if (!F.across) return say("Simpul tali di tiang ini keras sekali. Gigi kecil bisa menggigitnya... tapi teman-teman masih di seberang lumpur.", 5);
        if (!F.boatUp) return say("Perahunya masih tenggelam. Kalau talinya digigit sekarang, perahunya tetap di dasar air.", 5);
        return go(gnawRope);
      case "great":
        if (!F.lowered) return say("Lentera Besar tergantung tinggi di dahan. Pintunya tertutup, dan talinya menggulung di akar yang tinggi.", 5);
        if (!F.sung) return say("Pintu Lentera Besar terbuka. Tapi rawa masih sepi... kodok-kodok belum bernyanyi.", 4);
        return say("Lentera Besar menunggu cahaya yang paling terang.", 4);
      case "ledge":
        if (F.lowered) return say("Akar tua yang tinggi. Biscuit suka duduk di sana.", 3);
        if (!F.docked) return say("Gulungan tali di atas akar yang tinggi. Lumi terlalu kecil untuk menariknya.", 4);
        return go(ropeScene);
      case "kodok":
        if (!F.toad) return say("Ada yang mendengkur di bawah daun besar. Krrr... krrr...", 4);
        if (F.sung) return say("Kodok Tua mengangguk senang. Krok!", 3);
        return go(replay);
      case "frog0":
      case "frog1":
      case "frog2":
      case "frog3":
        return pressFrog(+tag[4]);
      case "biscuit":
        return catAction();
      case "pebble":
        if (pebble.riding) return catAction();
        return say(alt("Pebble ingin bermain dengan Biscuit, tapi Biscuit masih tidur.", "Ciit! Pebble siap membantu!"), 3);
    }
  }

  function hint(step, tier) {
    if (tier < 1) return undefined;
    if (step === "lantern1" || step === "lantern2") {
      const i = F.lantern[0] ? 1 : 0;
      return `Biarkan Cahaya tetap menyala, bawa kunang-kunang ke ${LNAME[i]}, lalu tekan Aksi di lentera.`;
    }
    if (step === "choir" && prog > 0 && prog < 4) return `Bagus! Sekarang tekan Aksi pada kodok ${COLOR[ORDER[prog]]}.`;
    if (step === "blow" && s.bub.x > P.BOG_W[0] + 10) return "Hampir sampai! Terbang ke sebelah kiri gelembung, hadap ke kanan, lalu pakai Tiup lagi.";
    return undefined;
  }

  function goalPoint(goal) {
    switch (goal) {
      case "lantern": {
        const i = F.lantern[0] ? 1 : 0;
        return { x: world.lanternAt[i].x, y: world.lanternAt[i].z + 5 };
      }
      case "biscuit":
        return { x: biscuit.x, y: biscuit.y };
      case "bubble":
        return { x: s.bub.x - 16, y: s.bub.z };
      case "boat": {
        if (!F.freed) return { x: s.boat.x, y: s.boat.z + 6 };
        const dx = P.DOCK_I[0] - s.boat.x, dz = P.DOCK_I[1] - s.boat.z, d = Math.hypot(dx, dz) || 1;
        return { x: s.boat.x - (dx / d) * 16, y: s.boat.z - (dz / d) * 16 };
      }
      case "frog": {
        const p = P.FROGS[ORDER[Math.min(prog, 3)]];
        return { x: p[0], y: p[1] + 4 };
      }
    }
    const i = world.interact.find((o) => o.tag === goal);
    return i ? { x: i.x, y: i.y } : null;
  }

  function update(dt) {
    if (s.cat === "bubble") {
      biscuit.x = s.bub.x;
      biscuit.y = s.bub.z;
      biscuit.height = Math.max(0, s.bub.y - 7);
    } else if (s.cat === "boat") {
      const b = s.boat;
      biscuit.x = b.x - Math.cos(b.a) * 3;
      biscuit.y = b.z + Math.sin(b.a) * 3;
      biscuit.height = (b.y ?? -3.6) + 1.4;
      biscuit.face = Math.cos(b.a) >= 0 ? 1 : -1;
    }
    if (pebble.riding) {
      pebble.x = biscuit.x;
      pebble.y = biscuit.y;
    }
    if (api.step === "done" || busy) return;
    glowCd -= dt;
    if (glowCd < 0) {
      glowCd = 0.3;
      if (lumi.glowing) glowNear();
      else if (following() >= 0) glowChange();
    }
  }

  return { first: "herd1", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
