import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import * as sfx from "./sfx.js";
import { P, HOUSE, SLOT, LADDER, RAK, TABLE, CHAIR, TALL, SPINE_COLORS, ORDER, inHouse, inSlot } from "./layout.js";

const STEPS = {
  tiny: {
    goal: "|shrink",
    hint: "Selamat datang di perpustakaan Tock! Tiga pembatas buku ajaib hilang, jadi Buku Besar tidak bisa dibuka. Lumi punya sihir baru: Mengecil! Lumi jadi mungil sekali dan bisa masuk ke celah kecil. Pakai Mengecil lagi untuk jadi besar. Ayo, coba sekarang!",
    hint2: "Pakai Mengecil sekarang. Lumi akan jadi kecil sekali!",
    hint3: "Tekan tombol Mengecil. Nanti tekan lagi untuk jadi besar.",
  },
  enter: {
    goal: "house",
    hint: "Di sebelah kiri ada rumah mungil dari buku. Pintunya kecil sekali... cuma muat untuk yang mungil.",
    hint2: "Rumah buku punya pintu kecil. Kalau Lumi sangat kecil, dia bisa masuk.",
    hint3: "Pakai Mengecil, lalu terbang lewat pintu kecil di depan rumah buku.",
  },
  read: {
    goal: "riddle|glow",
    hint: "Di dalam rumah buku gelap gulita. Ada buku di atas meja kecil... tulisannya bersembunyi dalam gelap.",
    hint2: "Buku teka-teki di dalam rumah buku hanya bisa dibaca kalau ada sinar...",
    hint3: "Masuk ke rumah buku dengan Mengecil, lalu pakai Cahaya.",
  },
  spines: {
    goal: "spine",
    hint: "Empat buku berwarna berdiri di rak kayu. Buku teka-teki berbisik: langit, matahari, apel, daun...",
    hint2: "Tarik buku-buku di rak warna satu per satu. Mulai dari warna langit, lalu warna matahari...",
    hint3: "Tekan Aksi di buku biru, lalu kuning, lalu merah, lalu hijau.",
  },
  drawer: {
    goal: "drawer|bubble",
    hint: "Laci rahasia terbuka tinggi di atas rak. Pebble ingin membantu... andai dia bisa melayang.",
    hint2: "Pembatas merah ada di laci yang tinggi. Pebble bisa mengambilnya kalau ada yang membuatnya ringan...",
    hint3: "Terbang dekat rak warna, lalu pakai Gelembung. Pebble akan melayang ke laci.",
  },
  wake: {
    goal: "biscuit|song",
    hint: "Biscuit tidur di kursi empuk. Telinganya bergerak-gerak setiap ada musik...",
    hint2: "Biscuit di kursi ungu masih tidur. Dia suka bunyi yang merdu...",
    hint3: "Terbang dekat Biscuit, lalu pakai Nyanyi.",
  },
  ladder: {
    goal: "ladder",
    hint: "Tangga beroda di rak tinggi berdiri di tempat yang salah. Tangga itu berat... butuh dua teman.",
    hint2: "Tangga beroda harus digeser ke dekat buku merah di rak paling atas. Pebble terlalu kecil kalau sendirian...",
    hint3: "Terbang ke tangga beroda, lalu tekan Aksi. Pebble dan Biscuit akan mendorongnya bersama.",
  },
  climb: {
    goal: "ladder",
    hint: "Ada buku merah yang miring di rak paling atas. Kadang buku bisa jadi tuas rahasia...",
    hint2: "Seseorang harus memanjat tangga ke buku merah di atas. Tapi tangganya goyang... siapa yang bisa memeganginya?",
    hint3: "Tekan Aksi di tangga. Biscuit menahan tangga, lalu Pebble memanjat dan menarik buku tuas.",
  },
  musicbox: {
    goal: "musicbox|song",
    hint: "Di balik rak ada kotak kecil yang berdenting. Kotak itu ingin mendengar sesuatu yang indah.",
    hint2: "Kotak musik di rak tinggi terkunci. Kuncinya bukan kunci besi... tapi suara yang merdu.",
    hint3: "Terbang ke depan kotak musik di rak tinggi, lalu pakai Nyanyi.",
  },
  chandelier: {
    goal: "chandelier|gust",
    hint: "Pembatas biru tersangkut di lampu gantung. Lampunya berat... tapi pembatasnya ringan sekali.",
    hint2: "Pembatas biru bisa jatuh kalau lampu gantung digoyang... oleh sesuatu yang tidak kelihatan.",
    hint3: "Terbang ke bawah lampu gantung, lalu pakai Tiup. Biscuit akan menangkap pembatasnya.",
  },
  water: {
    goal: "jug|bubble",
    hint: "Ada pot tanah liat yang kering di dekat jam besar. Di meja peta ada kendi penuh air...",
    hint2: "Air di kendi biru perlu pindah ke pot. Sesuatu yang bulat dan ringan bisa membawa air...",
    hint3: "Terbang ke kendi biru di meja peta, lalu pakai Gelembung.",
  },
  sprout: {
    goal: "pot|grow",
    hint: "Tanah di pot sudah basah. Tunas kecil di dalamnya ingin jadi besar...",
    hint2: "Tunas di pot tanah liat menunggu sihir alam...",
    hint3: "Terbang ke pot tanah liat, lalu pakai Tumbuh.",
  },
  shake: {
    goal: "pot|gust",
    hint: "Di puncak pohon kertas ada daun yang lain sendiri... hijau dan berkilau. Ringan sekali.",
    hint2: "Pembatas hijau di puncak pohon akan jatuh kalau pohonnya digoyang... oleh angin.",
    hint3: "Terbang dekat pohon kertas, menghadap ke pohon, lalu pakai Tiup.",
  },
  slot: {
    goal: "slot|shrink",
    hint: "Pembatas hijau jatuh ke celah gelap di samping jam besar. Celahnya sempit sekali...",
    hint2: "Celah di antara jam besar dan rak tinggi hanya muat untuk yang mungil.",
    hint3: "Pakai Mengecil, lalu terbang masuk ke celah di samping jam besar.",
  },
  place: {
    goal: "book",
    hint: "Pembatas hijau ada di tangan Lumi. Dia rindu bukunya...",
    hint2: "Bawa pembatas hijau ke Buku Besar di meja baca.",
    hint3: "Terbang ke Buku Besar di depan jendela, lalu tekan Aksi.",
  },
  cover: {
    goal: "book",
    hint: "Tiga pembatas sudah pulang. Tapi sampul Buku Besar berat sekali... butuh dua teman.",
    hint2: "Sampul Buku Besar perlu didorong bersama. Siapa yang besar, siapa yang kuat?",
    hint3: "Tekan Aksi di Buku Besar. Biscuit dan Pebble akan membuka sampulnya bersama.",
  },
  pages: {
    goal: "book|gust",
    hint: "Halaman-halaman Buku Besar menempel semua. Butuh sesuatu yang bisa membalik halaman tanpa tangan...",
    hint2: "Halaman Buku Besar perlu dibalik oleh sesuatu yang berhembus...",
    hint3: "Terbang ke Buku Besar, menghadap ke buku, lalu pakai Tiup.",
  },
  story: {
    goal: "book|song",
    hint: "Halaman bintang sudah terbuka. Cerita di dalamnya masih tidur... cerita suka didengarkan, dan suka dinyanyikan.",
    hint2: "Cerita di halaman bintang ingin bangun. Dia menunggu suara yang merdu...",
    hint3: "Terbang ke Buku Besar, lalu pakai Nyanyi.",
  },
};

const BRANCH = { A: ["tiny", "enter", "read", "spines", "drawer"], B: ["wake", "ladder", "climb", "musicbox", "chandelier"], C: ["water", "sprout", "shake", "slot", "place"] };
const FINAL = ["cover", "pages", "story"];
const SLOTS = { red: 0, blue: 1, green: 2 };
const HUB = { x: 124, y: 86 }, EAST = { x: 178, y: 78 }, SOUTH = { x: 166, y: 100 }, REST = { x: 172, y: 142 };
const HOME = { x: 112, y: 90 };
const MARK_COL = { red: [0xff8a8a, 0xffd06a, 0xffffff], blue: [0x8ac8ff, 0xffd06a, 0xffffff], green: [0x9aff9a, 0xffd06a, 0xffffff] };

export default function perpustakaan({ world, lumi, pebble, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, fx = world.fx, M = s.mark;
  const flags = { tiny: false, entered: false, ladder: false, pages: false, cat: false };
  const at = { red: "hidden", blue: "box", green: "hidden" };
  let pTok = 0, cTok = 0;
  let focus = "A", acting = false, pending = false, seq = 0, catH = CHAIR.seat, lastFlavour = -99, clock = 0, pebbleBusy = false;

  Object.assign(biscuit, { x: P.BISCUIT[0], y: P.BISCUIT[1], scripted: true, sitting: false, height: CHAIR.seat });
  biscuit.mode = "sleep";
  biscuit.face = -1;
  pebble.lift = 0;
  pebble.riding = null;

  const dist = (x, y) => Math.hypot(lumi.x - x, lumi.y - y);
  const lerp = (a, b, k) => a + (b - a) * k;
  const placed = () => ["red", "blue", "green"].filter((c) => at[c] === "book").length;

  const done = {
    tiny: () => flags.tiny, enter: () => flags.entered, read: () => s.read >= 1, spines: () => s.drawer >= 1, drawer: () => at.red === "book",
    wake: () => flags.cat, ladder: () => flags.ladder, climb: () => s.panel >= 1, musicbox: () => at.blue !== "box", chandelier: () => at.blue === "book",
    water: () => s.wet >= 1, sprout: () => s.tree >= 1, shake: () => at.green !== "hidden" && at.green !== "tree", slot: () => at.green === "lumi" || at.green === "book", place: () => at.green === "book",
    cover: () => s.cover >= 1, pages: () => flags.pages, story: () => false,
  };

  function next() {
    const order = [focus, ...["A", "B", "C"].filter((b) => b !== focus)];
    for (const b of order) for (const k of BRANCH[b]) if (!done[k]()) return k;
    for (const k of FINAL) if (!done[k]()) return k;
    return "story";
  }

  function step() {
    if (api.step === "done") return;
    if (acting) {
      pending = true;
      return;
    }
    const n = next();
    if (n !== api.step) goTo(n);
  }

  function advance(branch, delay = 0) {
    if (branch) focus = branch;
    if (delay > 0) wait(delay).then(step);
    else step();
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    run(fn).finally(() => {
      acting = false;
      if (pending) {
        pending = false;
        wait(0.8).then(step);
      }
    });
  }

  function flavour(line) {
    if (clock - lastFlavour < 1) return;
    lastFlavour = clock;
    say(line, 5);
  }

  function sparkle(x, y, z, n = 14, colors = [0xfff2a0, 0xffd06a, 0xffffff]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 20, 6 + Math.random() * 14, (Math.random() - 0.5) * 20, 0.6 + Math.random() * 0.5, 0.9 + Math.random() * 0.5, colors[i % colors.length]);
  }

  function facing(x, y, range = 75) {
    const d = dist(x, y);
    if (d > range) return false;
    if (d < 26) return true;
    const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (y - lumi.y) * f.y) / (d * fl) > 0.2;
  }

  const zone = (p) => (p.x > 165 && p.y < 92 ? EAST : p.x > 152 && p.y > 96 ? SOUTH : null);
  async function route(actor, to, opts = {}) {
    const tok = actor === pebble ? pTok : cTok, cur = () => (actor === pebble ? pTok : cTok);
    const from = { x: actor.x, y: actor.y }, a = zone(from), b = zone(to);
    const pts = [];
    if (a !== b) {
      if (a) pts.push(a);
      if (!a && b && Math.hypot(from.x - b.x, from.y - b.y) > 30) pts.push(HUB);
      if (a && !b && Math.hypot(to.x - a.x, to.y - a.y) > 60) pts.push(HUB);
      if (b) pts.push(b);
    }
    pts.push(to);
    for (const p of pts) {
      if (cur() !== tok) return false;
      if (Math.hypot(actor.x - p.x, actor.y - p.y) > 1) await actor.go(p, opts);
    }
    return cur() === tok;
  }

  function wander() {
    if (api.step === "done") return;
    pebble.lift = 0;
    pebble.stops = [96, 132, 108, 140];
    pebble.i = 0;
    pebble.wait = 1.5;
    pebble.scripted = false;
  }

  async function pebbleHome() {
    pTok++;
    if (!(await route(pebble, HOME, { speed: 52 }))) return;
    pebble.y = HOME.y;
    wander();
  }

  async function catRest() {
    cTok++;
    if (!(await route(biscuit, REST, { speed: 45 }))) return;
    biscuit.face = -1;
    biscuit.act?.("purr");
  }

  function slotPos(c) {
    const [x, z] = world.book.slots[SLOTS[c]];
    return { x, y: world.book.top - 10, z: z + 1.7 };
  }

  async function placeMark(c, from) {
    const m = M[c], p = slotPos(c), x0 = from?.x ?? m.x, y0 = from?.y ?? m.y, z0 = from?.z ?? m.z;
    if (s.follow === c) s.follow = null;
    at[c] = "fly";
    sfx.twinkle(3);
    await tween(1.1, (k) => {
      m.x = lerp(x0, p.x, k);
      m.z = lerp(z0, p.z, k);
      m.y = lerp(y0, p.y, k) + Math.sin(k * Math.PI) * 14;
      m.rx = lerp(m.rx, 0, k);
      m.ry = (1 - k) * 6;
      m.rz = 0;
      m.s = lerp(m.s, 1, k);
    }, ease.inOut);
    Object.assign(m, p, { rx: 0, ry: 0, rz: 0, s: 1 });
    at[c] = "book";
    chime();
    sparkle(p.x, p.y + 8, p.z, 16, MARK_COL[c]);
    const n = placed();
    say(n === 1 ? "Satu pembatas buku sudah pulang ke Buku Besar! Masih dua lagi." : n === 2 ? "Dua pembatas buku! Tinggal satu lagi." : "Tiga pembatas buku sudah lengkap! Buku Besar bersinar...", 4);
  }

  const complete = (branch, delay = 1.6) => advance(branch, delay);

  function onShrink() {
    if (!lumi.small) {
      if (inHouse(lumi.x, lumi.y)) flavour("Lumi jadi besar lagi di dalam rumah buku. Wah, sempit! Untuk keluar, jadi kecil dulu ya.");
      return;
    }
    if (!flags.tiny) {
      flags.tiny = true;
      say("Wah, Lumi jadi mungil sekali! Sekarang dia bisa masuk ke tempat yang kecil-kecil.", 4);
      complete("A", 2.2);
      return;
    }
    if (flags.cat && dist(biscuit.x, biscuit.y) < 34) return flavour("Biscuit menatap Lumi yang mungil dengan mata bulat besar. 'Meong?' Dia cuma ingin bermain!");
    if (dist(pebble.x, pebble.y) < 30) return flavour("Sekarang Lumi hampir sebesar Pebble! Pebble tertawa, 'Hai, teman kecil!'");
    if (at.green === "slot" && dist((SLOT.x0 + SLOT.x1) / 2, SLOT.z1) < 36) return flavour("Lumi mungil sekali. Celah di samping jam sekarang terasa luas!");
  }

  async function readRiddle() {
    sfx.twinkle(4);
    await tween(1.6, (k) => (s.read = Math.max(s.read, k)), ease.inOut);
    s.read = 1;
    chime();
    say("Buku teka-teki bersinar! Tulisannya: 'Mulai dari langit, lalu matahari, lalu apel, dan terakhir daun.' Ada empat kotak warna juga!", 9);
    await wait(1.5);
    complete("A", 6);
  }

  function pullSpine(c) {
    const i = SPINE_COLORS.indexOf(c);
    if (s.drawer > 0) return flavour("Buku-buku warna sudah keluar semua. Lacinya sudah terbuka!");
    if (s.pull[i] > 0.5) return flavour("Buku itu sudah ditarik.");
    sfx.pull();
    tween(0.3, (k) => (s.pull[i] = k), ease.out);
    if (c === ORDER[seq]) {
      seq++;
      sparkle(P.SPINES[i][0], 22, RAK.z1 + 5, 8, [0xffffff, 0xffd06a, 0xfff2a0]);
      if (seq === 4) act(openDrawer);
      else if (seq > 1) flavour(seq === 2 ? "Klik... bukunya berbunyi pelan." : "Klik... klik... ada yang bergerak di dalam rak!");
      return;
    }
    sfx.wrong();
    const keep = c === ORDER[0];
    act(async () => {
      await wait(0.45);
      await tween(0.4, (k) => {
        for (let j = 0; j < 4; j++) if (!(keep && j === i)) s.pull[j] = Math.min(s.pull[j], 1 - k);
      }, ease.inOut);
      for (let j = 0; j < 4; j++) if (!(keep && j === i)) s.pull[j] = 0;
    });
    seq = keep ? 1 : 0;
    say(s.read >= 1 ? "Buku-bukunya masuk lagi. Hmm, urutannya belum pas. Ingat bisikan buku teka-teki?" : "Buku-bukunya masuk lagi. Sepertinya ada urutan rahasia... mungkin tertulis di suatu tempat yang gelap.", 6);
  }

  async function openDrawer() {
    await wait(0.4);
    sfx.click();
    await wait(0.3);
    sfx.slide();
    M.red.vis = true;
    at.red = "drawer";
    await tween(1, (k) => {
      s.drawer = k;
      M.red.z = RAK.z1 - 4 + k * 8;
    }, ease.out);
    s.drawer = 1;
    sparkle(P.DRAWER[0], 32, RAK.z1 + 6, 16, MARK_COL.red);
    chime();
    say("Klik! Laci rahasia di atas rak terbuka. Ada pembatas buku merah! Tapi lacinya tinggi sekali...", 5);
    complete("A", 2.4);
  }

  async function bubblePebble() {
    pTok++;
    pebble.scripted = true;
    pebbleBusy = true;
    const foot = { x: P.DRAWER[0], y: RAK.z1 + 9 };
    say("Ayo, Pebble! Masuk ke gelembung!", 3);
    lumi.flyTo({ x: P.DRAWER[0] + 18, y: RAK.z1 + 22 });
    await route(pebble, foot, { speed: 58 });
    const B = s.bub.pebble;
    B.x = pebble.x;
    B.z = pebble.y;
    B.y = 6;
    sfx.blub();
    await tween(0.6, (k) => (B.on = k), ease.out);
    chirp();
    await tween(2.2, (k) => {
      pebble.lift = 24 * k;
      pebble.y = lerp(foot.y, RAK.z1 + 6, k);
      B.y = pebble.lift + 6;
      B.z = pebble.y;
    }, ease.inOut);
    sfx.squeak();
    const m = M.red, rx0 = m.rx;
    at.red = "pebble";
    await tween(0.6, (k) => {
      m.x = lerp(P.DRAWER[0], pebble.x + 2, k);
      m.y = lerp(29.5, pebble.lift + 6, k);
      m.z = lerp(RAK.z1 + 4, pebble.y + 1, k);
      m.rx = lerp(rx0, 0, k);
    }, ease.out);
    await tween(1.8, (k) => {
      pebble.lift = 24 * (1 - k);
      pebble.y = lerp(RAK.z1 + 6, foot.y + 2, k);
      B.y = pebble.lift + 6;
      B.z = pebble.y;
      m.y = pebble.lift + 6;
      m.z = pebble.y + 1;
    }, ease.inOut);
    sfx.pop();
    sparkle(pebble.x, 8, pebble.y, 12, [0xffffff, 0xd8f0ff]);
    B.on = 0;
    pebble.lift = 0;
    say("Pebble mengambil pembatas merah! 'Aku antar ke Buku Besar!'", 4);
    const carry = (x, y) => {
      m.x = x + 2;
      m.y = 7;
      m.z = y + 1;
    };
    await pebble.go({ x: 64, y: 50 }, { speed: 50, carry });
    await pebble.go({ x: 112, y: 50 }, { speed: 50, carry });
    await placeMark("red");
    pebbleBusy = false;
    pebbleHome();
    complete("A", 2);
  }

  async function wakeCat() {
    cTok++;
    sfx.purr();
    say("Biscuit mendengar lagu Lumi... telinganya bergerak... dia bangun!", 4);
    await wait(0.6);
    await biscuit.wake?.();
    biscuit.mode = "awake";
    sfx.meow();
    const fy = biscuit.y, ty = CHAIR.z1 + 8;
    await biscuit.go({ x: biscuit.x, y: ty }, {
      hop: 6,
      carry: (x, y) => (catH = CHAIR.seat * (1 - Math.min(1, (y - fy) / (ty - fy)))),
    });
    catH = 0;
    flags.cat = true;
    await catRest();
    say("Biscuit meregangkan badan. 'Meong!' Dia siap membantu!", 4);
    complete("B", 2);
  }

  async function pebbleTryLadder() {
    pTok++;
    pebble.scripted = true;
    pebbleBusy = true;
    await route(pebble, { x: s.ladderX - 7, y: LADDER.z0 + 1 }, { speed: 55 });
    await pebble.go({ x: s.ladderX - 6.5, y: LADDER.z0 + 1 }, { speed: 4, anim: "push", face: 1 });
    sfx.creak();
    await tween(0.8, (k) => (s.ladderX = LADDER.from + Math.sin(k * Math.PI * 3) * 0.6), ease.linear);
    s.ladderX = LADDER.from;
    say("Ugh! Pebble mendorong sekuat tenaga... tangganya berat sekali. Pebble butuh teman yang besar.", 5);
    pebbleBusy = false;
    await pebbleHome();
  }

  async function pushLadder() {
    pTok++;
    cTok++;
    pebble.scripted = true;
    pebbleBusy = true;
    say("Pebble dan Biscuit, dorong bersama!", 3);
    lumi.flyTo({ x: 190, y: 62 });
    await Promise.all([
      route(pebble, { x: s.ladderX - 7, y: LADDER.z0 + 1 }, { speed: 55 }),
      route(biscuit, { x: s.ladderX - 10, y: LADDER.z0 + 7 }, { speed: 50 }),
    ]);
    biscuit.face = 1;
    await biscuit.act?.("look", 0.5);
    sfx.roll();
    const x0 = s.ladderX, px = pebble.x, bx = biscuit.x;
    pebble.go({ x: px + (LADDER.to - x0), y: pebble.y }, { speed: (LADDER.to - x0) / 2.4, anim: "push", face: 1 });
    biscuit.go({ x: bx + (LADDER.to - x0), y: biscuit.y }, { speed: (LADDER.to - x0) / 2.4, anim: "sneak", face: 1 });
    await tween(2.4, (k) => (s.ladderX = lerp(x0, LADDER.to, k)), ease.linear);
    s.ladderX = LADDER.to;
    flags.ladder = true;
    sfx.click();
    sparkle(LADDER.to, 64, LADDER.z1 + 1, 10);
    say("Kriiit! Tangganya meluncur sampai ke bawah buku merah!", 4);
    pebbleBusy = false;
    await wait(0.4);
    complete("B", 1.6);
  }

  async function climbLadder() {
    pTok++;
    cTok++;
    pebble.scripted = true;
    pebbleBusy = true;
    const lx = s.ladderX;
    say("Biscuit, pegang tangganya! Pebble, ayo memanjat!", 4);
    lumi.flyTo({ x: lx - 6, y: 64 });
    await Promise.all([
      route(biscuit, { x: lx + 9, y: LADDER.z0 + 4 }, { speed: 50 }),
      route(pebble, { x: lx, y: LADDER.z0 + 1 }, { speed: 55 }),
    ]);
    biscuit.face = -1;
    biscuit.sitting = true;
    biscuit.act?.("sit");
    s.catHold = 1;
    await wait(0.5);
    sfx.squeak();
    const z0 = pebble.y;
    pebble.view?.play?.("walk");
    await tween(3.2, (k) => {
      pebble.lift = LADDER.top * k;
      pebble.y = lerp(z0, LADDER.z1 + 1, k);
      pebble.x = lx + Math.sin(k * 40) * 0.3;
    }, ease.linear);
    pebble.lift = 60;
    await pebble.go({ x: P.LEVER[0] + 4, y: TALL.z1 - 3 }, { speed: 30 });
    await pebble.go({ x: P.LEVER[0] + 3.5, y: TALL.z1 - 3 }, { speed: 2, anim: "push", face: -1 });
    sfx.click();
    await tween(0.6, (k) => (s.lever = k), ease.out);
    sfx.creak();
    await tween(1.6, (k) => (s.panel = k), ease.inOut);
    s.panel = 1;
    sfx.twinkle(4);
    sparkle(P.NICHE[0], 50, TALL.z1 + 2, 18, [0xffd0f0, 0xfff2a0, 0xffffff]);
    say("Klek! Buku merah itu ternyata tuas. Pintu rahasia di rak terbuka... ada kotak musik kecil!", 5);
    await pebble.go({ x: lx, y: LADDER.z1 + 1 }, { speed: 30 });
    const z1 = pebble.y;
    pebble.view?.play?.("walk");
    await tween(2.4, (k) => {
      pebble.lift = 60 * (1 - k);
      pebble.y = lerp(z1, LADDER.z0 + 1, k);
    }, ease.linear);
    pebble.lift = 0;
    biscuit.sitting = false;
    s.catHold = 0;
    chirp();
    pebbleBusy = false;
    pebbleHome();
    await biscuit.go({ x: lx - 12, y: 50 }, { speed: 40 });
    complete("B", 1.4);
  }

  async function playBox() {
    sfx.musicBox();
    lumi.flyTo({ x: P.NICHE[0] - 6, y: TALL.z1 + 22 });
    await tween(1, (k) => (s.lid = k), ease.out);
    await tween(0.8, (k) => (s.dance = k), ease.out);
    const m = M.blue;
    m.vis = true;
    at.blue = "air";
    await tween(1.2, (k) => (m.y = 42 + k * 12), ease.out);
    say("Kotak musik bernyanyi! Pembatas biru terbang keluar seperti kupu-kupu...", 4);
    const x0 = m.x, y0 = m.y, z0 = m.z, tx = P.CHAND[0] + 10, ty = P.CHAND_Y - 9, tz = P.CHAND[1] + 3;
    sfx.flutter();
    await tween(3, (k) => {
      m.x = lerp(x0, tx, k) + Math.sin(k * 9) * 4 * (1 - k);
      m.y = lerp(y0, ty, k) + Math.sin(k * Math.PI) * 14;
      m.z = lerp(z0, tz, k);
      m.ry = k * 10;
      m.rz = Math.sin(k * 12) * 0.5;
    }, ease.inOut);
    Object.assign(m, { x: tx, y: ty, z: tz, ry: 0.4, rz: 0.2 });
    at.blue = "chand";
    s.chandKick = 0.6;
    say("Eh! Pembatas biru tersangkut di lampu gantung!", 4);
    tween(1.2, (k) => (s.dance = 1 - k), ease.in);
    complete("B", 2);
  }

  async function dropBlue() {
    cTok++;
    s.chandKick = 1.4;
    sfx.whoosh();
    const m = M.blue, x0 = m.x, y0 = m.y, z0 = m.z, tx = P.CHAND[0] + 4, tz = P.CHAND[1] + 14;
    at.blue = "fall";
    say("Lampu gantung bergoyang... pembatas biru jatuh melayang!", 3);
    const catGo = route(biscuit, { x: tx - 6, y: tz + 2 }, { speed: 60 });
    sfx.flutter();
    await tween(2.6, (k) => {
      m.x = lerp(x0, tx, k) + Math.sin(k * 10) * 5;
      m.y = lerp(y0, 10, k);
      m.z = lerp(z0, tz, k);
      m.rz = Math.sin(k * 14) * 0.7;
    }, ease.linear);
    await catGo;
    biscuit.face = 1;
    await biscuit.act?.("pounce", 0.6);
    sfx.meow();
    at.blue = "cat";
    const carry = () => {
      m.x = biscuit.x + (biscuit.face ?? 1) * 6;
      m.y = 5 + (biscuit.height ?? 0);
      m.z = biscuit.y + 1;
      m.rz = 1.3 * (biscuit.face ?? 1);
    };
    carry();
    say("Hap! Biscuit menangkapnya dengan mulut!", 3);
    await biscuit.go({ x: 126, y: 52 }, { speed: 42, carry });
    biscuit.face = -1;
    await biscuit.act?.("stretch", 0.8);
    await placeMark("blue", { x: m.x, y: m.y, z: m.z });
    m.rz = 0;
    await catRest();
    complete("B", 1.6);
  }

  async function waterPot() {
    const B = s.bub.water;
    B.x = P.JUG[0];
    B.y = TABLE.h + 14;
    B.z = P.JUG[1];
    sfx.blub();
    await tween(0.7, (k) => (B.on = k), ease.out);
    sfx.splash();
    say("Gelembung mengisap air dari kendi... blub!", 3);
    const x0 = B.x, y0 = B.y, z0 = B.z, tx = P.POT[0], ty = 18, tz = P.POT[1];
    await tween(2.6, (k) => {
      B.x = lerp(x0, tx, k);
      B.z = lerp(z0, tz, k);
      B.y = lerp(y0, ty, k) + Math.sin(k * Math.PI) * 22;
    }, ease.inOut);
    sfx.pop();
    sfx.splash();
    B.on = 0;
    for (let i = 0; i < 26; i++) fx.drop.emit(tx + (Math.random() - 0.5) * 6, ty, tz + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 16, Math.random() * 10, (Math.random() - 0.5) * 16, 0.7 + Math.random() * 0.5, 0.9, 0x9ad8ff);
    await tween(1, (k) => (s.wet = Math.max(s.wet, k)), ease.out);
    s.wet = 1;
    say("Pop! Air jatuh ke pot. Tanahnya basah dan segar!", 4);
    complete("C", 1.8);
  }

  async function growTree() {
    sfx.sprout();
    await tween(3.6, (k) => (s.tree = k), ease.out);
    s.tree = 1;
    const m = M.green, top = world.tree.top;
    Object.assign(m, { x: P.POT[0] + top.x, y: 9 + top.y, z: P.POT[1] + top.z, rx: 0, ry: 0, rz: 0.2, s: 1, vis: true });
    at.green = "tree";
    chime();
    sparkle(m.x, m.y + 6, m.z, 18, MARK_COL.green);
    say("Pohon kertas tumbuh tinggi! Daunnya dari kertas... dan di puncaknya ada pembatas buku hijau!", 5);
    complete("C", 2.2);
  }

  async function shakeTree() {
    sfx.rustle();
    sfx.whoosh();
    await tween(0.3, (k) => (s.shake = k), ease.out);
    for (let i = 0; i < 16; i++) fx.paper.emit(P.POT[0] + (Math.random() - 0.5) * 22, 26 + Math.random() * 22, P.POT[1] + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 14, 2, (Math.random() - 0.5) * 8, 1 + Math.random(), 2.2, Math.random() < 0.5 ? 0xf8f0d8 : 0xd8ecb8);
    const m = M.green, x0 = m.x, y0 = m.y, z0 = m.z, tx = (SLOT.x0 + SLOT.x1) / 2, tz = P.SLOT_IN[1];
    at.green = "fall";
    tween(1.6, (k) => (s.shake = 1 - k), ease.out);
    sfx.flutter();
    await tween(2.8, (k) => {
      m.x = lerp(x0, tx, k) + Math.sin(k * 9) * 4 * (1 - k);
      m.y = lerp(y0, 3, k);
      m.z = lerp(z0, tz, ease.inOut(k));
      m.rz = Math.sin(k * 11) * 0.8;
      m.ry = k * 5;
    }, ease.linear);
    Object.assign(m, { x: tx, y: 3, z: tz, rz: 0.12, ry: 0, rx: 0 });
    at.green = "slot";
    sfx.click();
    say("Pembatas hijau jatuh melayang... dan masuk ke celah sempit di samping jam besar!", 5);
    complete("C", 2.2);
  }

  function grabGreen() {
    at.green = "lumi";
    s.follow = "green";
    chime();
    sparkle(lumi.x, 16, lumi.y, 14, MARK_COL.green);
    say("Lumi mengambil pembatas hijau! Sekarang bawa ke Buku Besar.", 5);
    complete("C", 2);
  }

  async function deliverGreen() {
    await placeMark("green");
    complete("C", 1.8);
  }

  async function openCover() {
    pTok++;
    cTok++;
    pebble.scripted = true;
    pebbleBusy = true;
    say("Biscuit, Pebble, ayo buka sampulnya bersama!", 4);
    lumi.flyTo({ x: 104, y: 62 });
    await Promise.all([route(biscuit, { x: 140, y: 52 }, { speed: 50 }), route(pebble, { x: 134, y: 52 }, { speed: 55 })]);
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { speed: 40 });
    pebble.riding = biscuit;
    chirp();
    await biscuit.go({ x: 140, y: 47 }, { speed: 20 });
    biscuit.face = -1;
    biscuit.act?.("stretch", 2.6);
    sfx.creak();
    await tween(2.6, (k) => (s.cover = k), ease.inOut);
    s.cover = 1;
    sfx.click();
    for (let i = 0; i < 10; i++) fx.puff.emit(110 + (Math.random() - 0.5) * 30, 22, 34 + (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 10, 4, (Math.random() - 0.5) * 6, 2, 1.6, 0xe8d8c0);
    pebble.riding = null;
    pebble.x = 132;
    pebble.y = 54;
    await pebble.go({ x: 130, y: 57 }, { speed: 30 });
    say("Sampul Buku Besar terbuka! Tapi halaman-halamannya menempel jadi satu...", 5);
    pebbleBusy = false;
    pebble.stops = [124, 136, 128, 140];
    pebble.y = 56;
    pebble.scripted = false;
    await biscuit.go({ x: 150, y: 60 }, { speed: 40 });
    biscuit.act?.("purr");
    advance(null, 1.6);
  }

  async function flipPages() {
    sfx.whoosh();
    for (let i = 0; i < 6; i++) {
      sfx.rustle();
      for (let j = 0; j < 3; j++) fx.paper.emit(118 + Math.random() * 20, 24, 34 + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 20, 10 + Math.random() * 10, (Math.random() - 0.5) * 10, 0.9, 1.4, 0xfff2d8);
      await tween(0.34 - i * 0.02, (k) => (s.flip = k), ease.inOut);
    }
    s.flip = -1;
    sfx.twinkle(5);
    await tween(1.4, (k) => (s.stars = k), ease.inOut);
    s.stars = 1;
    flags.pages = true;
    chime();
    say("Halaman-halaman berputar... dan berhenti di halaman bintang! Gambarnya... burung hantu dari bintang. Itu Tock!", 6);
    advance(null, 2.2);
  }

  async function finale() {
    pTok++;
    cTok++;
    pebble.scripted = true;
    await lumi.flyTo({ x: 120, y: 60 });
    sfx.story();
    sparkle(120, 26, 36, 24, [0xfff2a0, 0xd8e8ff, 0xffd06a, 0xffffff]);
    tween(5, (k) => (s.story = k), ease.inOut);
    await wait(1.2);
    sfx.hoot();
    say("Cerita-cerita di halaman bintang terbangun! Burung kertas terbang ke seluruh perpustakaan...", 5);
    await tween(3, (k) => (s.glowAll = k), ease.inOut);
    biscuit.act?.("purr", 2);
    sfx.purr();
    for (let i = 0; i < 3; i++) {
      sfx.twinkle(4);
      sparkle(60 + i * 60, 40, 60, 16, [0xfff2a0, 0xd8e8ff, 0xffd06a]);
      await wait(0.5);
    }
    pebble.go({ x: 118, y: 66 }, { speed: 40 });
    lumi.glowing = false;
    ui.setGlow?.(false);
    await lumi.flyTo({ x: 108, y: 74 });
    await celebrate("Hore! Buku Besar Tock terbuka, dan cerita-ceritanya terbang menerangi seluruh perpustakaan!");
  }

  const nearBook = (r = 42) => dist(P.BOOK[0], P.LECTERN[3] + 6) < r;
  const nearCat = (r) => dist(biscuit.x, biscuit.y) < r;
  const nearRak = (r = 46) => dist(P.DRAWER[0], RAK.z1 + 8) < r;
  const nearNiche = (r = 56) => dist(P.NICHE[0], TALL.z1 + 10) < r;
  const nearPot = (r = 38) => dist(P.POT[0], P.POT[1] + 6) < r;
  const nearJug = (r = 34) => dist(P.JUG[0], P.JUG[1] + 8) < r;
  const nearGlobe = (r = 26) => dist(P.GLOBE[0], P.GLOBE[1] + 10) < r;
  const nearChand = (r = 40) => dist(P.CHAND[0], P.CHAND[1]) < r;
  const nearLadder = (r = 40) => dist(s.ladderX, LADDER.z0 + 6) < r;
  const nearPebble = (r = 30) => dist(pebble.x, pebble.y) < r;
  const ready3 = () => placed() === 3;

  function onGlow() {
    if (!lumi.glowing) return;
    if (inHouse(lumi.x, lumi.y)) {
      if (s.read <= 0) return act(readRiddle);
      return flavour("Buku teka-teki bersinar lagi: 'Langit, matahari, apel, lalu daun.'");
    }
    if (!flags.cat && nearCat(36)) return flavour("Cahaya Lumi hangat sekali... Biscuit malah tidur makin nyenyak. Purrr.");
    if (dist(HOUSE.door0 + 3, HOUSE.z1 + 6) < 40) return flavour("Cahaya Lumi menerangi atap buku. Di dalam rumah kecil itu pasti gelap sekali...");
    if (nearRak(36) && s.drawer <= 0) return flavour("Buku-buku di rak kayu berkilau: merah, hijau, biru, kuning.");
    if (nearBook()) return flavour(ready3() ? "Huruf emas di sampul Buku Besar berkilau hangat." : "Huruf emas di sampul Buku Besar berkilau. Ada tiga tempat kosong untuk pembatas buku.");
    if (at.green === "slot" && dist((SLOT.x0 + SLOT.x1) / 2, SLOT.z1) < 36) return flavour("Cahaya masuk ke celah sempit... pembatas hijau berkilau di dalamnya!");
    if (dist(P.TOCK[0], P.TOCK[1] + 6) < 30) return flavour("Mata Tock berkilau seperti dua bulan kecil. 'Huu-huu!'");
  }

  function onGust() {
    if (at.blue === "chand" && (nearChand(46) || facing(P.CHAND[0], P.CHAND[1], 80))) return act(dropBlue);
    if (at.green === "tree" && facing(P.POT[0], P.POT[1], 70)) return act(shakeTree);
    if (s.cover >= 1 && !flags.pages && (nearBook(40) || facing(P.BOOK[0], P.BOOK[1], 78))) return act(flipPages);
    if (!flags.cat && facing(biscuit.x, biscuit.y, 40)) return flavour("Bulu Biscuit berkibar. Dia menggaruk telinganya... lalu tidur lagi. Zzz.");
    if (s.cover <= 0 && nearBook(40)) return flavour(ready3() ? "Angin meniup sampul Buku Besar... tapi sampulnya terlalu berat untuk angin." : "Debu di atas Buku Besar beterbangan. Sampulnya masih terkunci.");
    if (facing(P.GLOBE[0], P.GLOBE[1], 50)) {
      s.globeSpin = 1;
      return flavour("Wuuush! Bola dunia berputar cepat sekali. Dunia jadi pusing! Lucu, tapi tidak ada yang terbuka.");
    }
    if (nearChand(40)) {
      s.chandKick = 0.8;
      return flavour("Lampu gantung bergoyang pelan. Lilin-lilinnya berkelip... wuuush.");
    }
    if (s.tree <= 0 && nearPot(36)) return flavour("Angin meniup tanah di pot. Tunasnya masih terlalu kecil.");
    if (s.tree >= 1 && nearPot(40)) return flavour("Daun-daun kertas berdesir. Srek srek srek...");
    if (inHouse(lumi.x, lumi.y)) return flavour("Angin berputar di dalam rumah buku. Halaman-halaman kecil beterbangan!");
    if (dist(HOUSE.door0 + 3, HOUSE.z1 + 6) < 40) return flavour("Asap kecil dari cerobong rumah buku menari kena angin.");
  }

  function onGrow() {
    if (nearPot(40)) {
      if (s.tree >= 1) return flavour("Pohon kertas sudah tinggi sekali. Daunnya berkilau!");
      if (s.wet >= 1) return act(growTree);
      return flavour("Tunas kecil di pot bergerak sedikit... tapi tanahnya kering sekali.");
    }
    if (!flags.cat && nearCat(36)) return flavour("Rumput kecil tumbuh di karpet dekat kursi. Biscuit tetap tidur. Zzz...");
    if (dist(P.WORM[0], P.WORM[1] - 4) < 26) {
      s.worm = 1;
      tween(1.2, (k) => (s.worm = 1 - k), ease.out);
      return flavour("Ulat buku mengendus bunga kecil... 'Hmm, aku lebih suka makan huruf!'");
    }
    if (dist(HOUSE.door0 + 3, HOUSE.z1 + 6) < 34) return flavour("Bunga-bunga kecil mekar di depan pintu rumah buku. Cantik!");
    flavour("Lumut kecil tumbuh di sela papan lantai... cantik, tapi tidak terjadi apa-apa.");
  }

  function onBubble() {
    if (at.red === "drawer" && (nearRak(52) || (nearPebble(34) && !pebbleBusy))) return act(bubblePebble);
    if (s.wet <= 0 && nearJug(36)) return act(waterPot);
    if (s.wet >= 1 && nearJug(36)) return flavour("Gelembung mengisap sedikit air... tapi pot sudah basah. Pop!");
    if (nearPot(30) && s.wet <= 0) return flavour("Gelembung kosong memantul di pot... pop! Gelembung bisa membawa air, kalau ada airnya.");
    if (nearGlobe()) {
      s.globeSpin = 0.6;
      return flavour("Bola dunia melayang sebentar dalam gelembung... lalu turun lagi. Pop!");
    }
    if (nearCat(30)) return flavour(flags.cat ? "Biscuit menepuk gelembung dengan cakarnya. Pop! Kucing tidak suka melayang." : "Gelembung memantul di hidung Biscuit... pop! Dia mendengkur lagi.");
    if (nearPebble(30) && !pebbleBusy) return flavour("Pebble melayang sebentar dalam gelembung, tertawa, lalu pop! 'Lagi, lagi!'");
    if (nearRak(52) && s.drawer <= 0) return flavour("Gelembung memantul di rak kayu... pop! Rak itu masih tertutup rapat.");
    if (nearBook()) return flavour("Gelembung menempel di Buku Besar, lalu meletus. Buku sebesar itu tidak bisa melayang!");
  }

  function onSong() {
    if (!flags.cat && nearCat(52)) return act(wakeCat);
    if (at.blue === "box" && s.panel >= 1 && nearNiche(64)) return act(playBox);
    if (flags.pages && nearBook(56)) return act(finale);
    if (at.blue === "box" && s.panel <= 0 && nearNiche(56)) return flavour("Lagu Lumi bergema di rak tinggi... ada yang berdenting pelan di balik buku-buku!");
    if (s.cover >= 1 && !flags.pages && nearBook(56)) return flavour("Buku Besar ikut bersenandung... tapi halamannya masih menempel.");
    if (nearBook(50)) return flavour("Buku Besar bergetar pelan mendengar lagu Lumi. Dia ingin dibuka dulu.");
    if (dist(P.TOCK[0], P.TOCK[1] + 6) < 34) {
      sfx.hoot();
      return flavour("Tock ikut bernyanyi. 'Huu-huu! Huu-huu!' Suaranya merdu juga.");
    }
    if (dist((156 + 168) / 2, 24) < 30) return flavour("Jam besar berdentang mengikuti lagu. Dong... dong...");
    if (flags.cat && nearCat(40)) {
      biscuit.act?.("purr");
      return flavour("Biscuit mendengkur mengikuti irama. Purrr, purrr...");
    }
    flavour("Buku-buku terbang menari mengikuti lagu Lumi!");
  }

  function onLadder() {
    if (!flags.ladder) {
      if (!flags.cat) return act(pebbleTryLadder);
      return act(pushLadder);
    }
    if (s.panel <= 0) return act(climbLadder);
    return flavour("Tangga beroda sudah di bawah pintu rahasia. Kokoh dan siap!");
  }

  function onBook() {
    if (at.green === "lumi") return act(deliverGreen);
    if (!ready3()) return flavour(`Buku Besar Tock terkunci. Ada tiga tempat untuk pembatas buku... baru ada ${placed()}.`);
    if (s.cover <= 0) {
      if (!flags.cat) return flavour("Sampulnya berat sekali! Lumi butuh teman yang besar dan teman yang kuat.");
      return act(openCover);
    }
    if (!flags.pages) return flavour("Halaman-halamannya menempel jadi satu. Lumi tidak bisa membaliknya dengan tangan.");
    return flavour("Halaman bintang berkilau. Cerita di dalamnya menunggu sesuatu yang merdu...");
  }

  function onAction(tag) {
    if (acting) return;
    switch (tag) {
      case "glow": return onGlow();
      case "gust": return onGust();
      case "grow": return onGrow();
      case "bubble": return onBubble();
      case "song": return onSong();
      case "shrink": return onShrink();
      case "house":
        if (lumi.small) return flavour("Pintunya pas sekali untuk Lumi yang mungil. Terbang masuk!");
        return flavour("Rumah mungil dari buku. Pintunya kecil sekali... Lumi terlalu besar untuk masuk.");
      case "riddle":
        if (s.read >= 1) return flavour("Buku teka-teki berbisik: 'Langit, matahari, apel, lalu daun.'");
        return flavour("Gelap sekali... ada tulisan di buku ini, tapi tidak kelihatan.");
      case "drawer":
        if (at.red === "drawer") return flavour("Lacinya tinggi sekali. Pebble bisa mengambil pembatasnya kalau dia bisa melayang...");
        return flavour("Lacinya kosong sekarang.");
      case "pebble":
        if (pebbleBusy) return;
        if (at.red === "drawer") return flavour("Pebble melompat-lompat. 'Lacinya terlalu tinggi! Andai aku bisa melayang seperti gelembung...'");
        if (!flags.ladder && nearLadder(50)) return onLadder();
        if (flags.ladder && s.panel <= 0 && nearLadder(50)) return onLadder();
        if (ready3() && s.cover <= 0 && nearBook(56)) return onBook();
        chirp();
        return flavour("Pebble mencicit senang. 'Aku siap membantu, Lumi!'");
      case "biscuit":
        if (!flags.cat) return flavour("Biscuit tidur pulas di kursi. Telinganya bergerak-gerak... seperti sedang mendengarkan sesuatu.");
        if (s.panel <= 0 && nearLadder(56)) return onLadder();
        if (ready3() && s.cover <= 0 && nearBook(60)) return onBook();
        biscuit.act?.("purr");
        sfx.purr();
        return flavour("Biscuit menggosokkan kepalanya ke Lumi. Purrr... Dia siap membantu.");
      case "ladder": return onLadder();
      case "musicbox":
        if (at.blue === "box") return flavour("Kotak musik kecil terkunci. Di tutupnya ada gambar not lagu...");
        return flavour("Kotak musik masih berdenting pelan. Ting... ting...");
      case "chandelier":
        if (at.blue === "chand") return flavour("Pembatas biru tersangkut tinggi di lampu gantung. Lumi tidak sampai!");
        return flavour("Lampu gantung dengan enam lilin. Cahayanya hangat.");
      case "pot":
        if (s.tree >= 1) return flavour(at.green === "tree" ? "Pohon kertas yang tinggi. Pembatas hijau bergoyang di puncaknya." : "Pohon kertas yang cantik. Daunnya berdesir.");
        return flavour(s.wet >= 1 ? "Tanahnya basah. Ada tunas kecil yang menunggu." : "Pot tanah liat. Tanahnya kering sekali, dan ada tunas kecil yang haus.");
      case "jug":
        return flavour(s.wet >= 1 ? "Kendi biru. Airnya tinggal sedikit." : "Kendi biru penuh air. Terlalu berat untuk diangkat Lumi.");
      case "globe":
        s.globeSpin = 0.5;
        return flavour("Bola dunia berputar pelan. Ada laut biru dan pulau hijau. Lumi ingin keliling dunia!");
      case "slot":
        if (at.green === "slot") return flavour(lumi.small ? "Celahnya cukup untuk Lumi yang mungil. Terbang masuk!" : "Pembatas hijau ada di dalam celah. Celahnya terlalu sempit untuk Lumi yang besar.");
        return flavour("Celah gelap di antara jam dan rak. Ada debu dan satu kancing kecil.");
      case "clock":
        sfx.tick(true);
        return flavour("Tik... tok... Jam besar Tock. Katanya jam ini tidak pernah terlambat.");
      case "book": return onBook();
      case "worm":
        s.worm = 1;
        tween(1, (k) => (s.worm = 1 - k), ease.out);
        return flavour("Ulat buku berkacamata menyapa. 'Halo! Aku sedang membaca... eh, makan huruf.'");
      default:
        if (tag.startsWith("spine_")) return pullSpine(tag.slice(6));
    }
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [target, skill] = goal.split("|");
    let p = null;
    if (!target) return ui.skillButton?.(skill) ?? null;
    if (target === "house") p = { x: (HOUSE.door0 + HOUSE.door1) / 2, y: HOUSE.z1 + 6 };
    else if (target === "riddle") p = inHouse(lumi.x, lumi.y) ? { x: P.RIDDLE[0], y: P.RIDDLE[1] + 4 } : { x: (HOUSE.door0 + HOUSE.door1) / 2, y: HOUSE.z1 + 6 };
    else if (target === "spine") {
      const i = SPINE_COLORS.indexOf(ORDER[Math.min(3, seq)]);
      p = { x: P.SPINES[i][0], y: RAK.z1 + 6 };
    } else if (target === "drawer") p = { x: P.DRAWER[0], y: RAK.z1 + 10 };
    else if (target === "biscuit") p = { x: biscuit.x, y: biscuit.y + 6 };
    else if (target === "ladder") p = { x: s.ladderX, y: LADDER.z0 + 6 };
    else if (target === "musicbox") p = { x: P.NICHE[0], y: TALL.z1 + 10 };
    else if (target === "chandelier") p = { x: P.CHAND[0], y: P.CHAND[1] };
    else if (target === "jug") p = { x: P.JUG[0], y: TABLE.z1 + 6 };
    else if (target === "pot") p = { x: P.POT[0], y: P.POT[1] + 10 };
    else if (target === "slot") p = lumi.small ? { x: (SLOT.x0 + SLOT.x1) / 2, y: SLOT.z0 + 6 } : { x: (SLOT.x0 + SLOT.x1) / 2, y: SLOT.z1 + 4 };
    else if (target === "book") p = { x: P.BOOK[0], y: P.LECTERN[3] + 7 };
    if (!p) return null;
    if (skill === "shrink" && lumi.small) return p;
    if (skill && dist(p.x, p.y) < 26) {
      if (target === "riddle" && !inHouse(lumi.x, lumi.y)) return p;
      const btn = ui.skillButton?.(skill) ?? (skill === "glow" ? ui.glowButton : null);
      if (btn) return btn;
    }
    return p;
  }

  function hint() {
    if (inHouse(lumi.x, lumi.y) && !lumi.small && s.read >= 1) return "Lumi terlalu besar untuk keluar lewat pintu kecil. Pakai Mengecil dulu, ya!";
    return undefined;
  }

  function update(dt) {
    clock += dt;
    biscuit.height = catH;
    if (lumi.small && !flags.tiny && !acting) {
      flags.tiny = true;
      complete("A", 1.4);
    }
    if (api.step === "done" || acting) return;
    if (!flags.entered && lumi.small && inHouse(lumi.x, lumi.y)) {
      flags.entered = true;
      sfx.creak();
      say(lumi.glowing ? "Lumi masuk ke rumah buku! Atapnya terbuka seperti buku..." : "Lumi masuk ke rumah buku! Atapnya terbuka seperti buku... tapi di dalam gelap sekali.", 5);
      if (lumi.glowing && s.read <= 0) return act(readRiddle);
      complete("A", 2);
      return;
    }
    if (lumi.glowing && s.read <= 0 && inHouse(lumi.x, lumi.y)) return act(readRiddle);
    if (at.green === "slot" && lumi.small && inSlot(lumi.x, lumi.y) && lumi.y < SLOT.z1 - 2) return grabGreen();
    if (at.green === "lumi" && dist(P.BOOK[0], P.LECTERN[3] + 6) < 16) return act(deliverGreen);
  }

  return { first: "tiny", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
