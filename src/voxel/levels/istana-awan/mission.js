import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import { bell, pop, blub, whoosh, baa, giggle, twinkle, creak, drizzle, sprout } from "./sfx.js";
import { CLOUDS } from "./layout.js";

const ORDER = ["pebbleUp", "pebbleOver", "wakeCat", "drift", "ride", "plate", "well", "plant", "rain", "grow", "bloom", "birds", "clapperUp", "clapperOver", "climb", "ring"];

const STEPS = {
  pebbleUp: {
    goal: "pebble|bubble",
    hint: "Sihir baru: Gelembung! Gelembung ajaib bisa mengangkat benda, bahkan teman kecil, tinggi ke udara. Hmm... ada yang memanggil dari awan paling bawah.",
    hint2: "Pebble terjebak di awan bawah. Terbang ke dekatnya, lalu pakai Gelembung!",
  },
  pebbleOver: {
    goal: "pebbleBubble|gust",
    hint: "Gelembung itu ringan sekali... ia pergi ke mana pun angin bertiup.",
    hint2: "Terbang ke belakang gelembung Pebble, menghadap ke awan besar, lalu pakai Tiup!",
  },
  wakeCat: {
    goal: "cat|gust",
    hint: "Ada teman yang mendengkur di atas bantal empuk. Kumisnya panjang... dan sangat geli.",
    hint2: "Terbang ke dekat Biscuit, menghadap dia, lalu pakai Tiup untuk menggelitik kumisnya.",
  },
  drift: {
    goal: "drift|gust",
    hint: "Istana ada di seberang celah. Ada awan kecil yang suka berkelana... mungkin ia mau mengisi celah itu?",
    hint2: "Awan kecil melayang di sebelah kanan. Terbang ke sisi kanannya, menghadap ke kiri, lalu pakai Tiup. Dua kali!",
  },
  ride: {
    goal: "cat",
    hint: "Celahnya masih lebar untuk kaki kecil. Siapa yang paling pandai melompat... dan punggungnya empuk?",
    hint2: "Terbang ke Biscuit, lalu tekan Aksi. Pebble naik ke punggungnya, dan Biscuit melompat ke istana.",
  },
  plate: {
    goal: "plate",
    hint: "Gerbang emas tertutup. Ada bintang di lantai depannya... bintang itu suka sesuatu yang berat.",
    hint2: "Terbang ke lempeng bintang di depan gerbang, lalu tekan Aksi. Biscuit duduk di sana, dan Pebble masuk.",
  },
  well: {
    goal: "well|bubble",
    hint: "Ada kilau kecil di dasar sumur yang dalam. Yang ringan suka naik ke atas, kan?",
    hint2: "Terbang ke sumur, lalu pakai Gelembung untuk mengangkat biji ajaib dari dasarnya.",
  },
  plant: {
    goal: "pot",
    hint: "Biji kecil rindu tanah yang lembut... di dekat menara, ada yang masih kosong.",
    hint2: "Bawa biji ajaib ke pot biru di dekat menara lonceng, lalu tekan Aksi.",
  },
  rain: {
    goal: "raincloud|gust",
    hint: "Biji itu haus. Ada awan mengantuk di dekat istana... awan itu ringan, ya?",
    hint2: "Terbang ke sisi kanan awan hujan, menghadap ke pot, lalu pakai Tiup.",
  },
  grow: {
    goal: "pot|grow",
    hint: "Biji ajaib sudah minum. Sekarang ia bermimpi menjadi sangat, sangat tinggi...",
    hint2: "Terbang ke pot biru, lalu pakai Tumbuh!",
  },
  bloom: {
    goal: "stalk|glow",
    hint: "Bunga-bunga bintang di batang itu masih tidur. Mereka rindu matahari kecil...",
    hint2: "Terbang ke dekat batang kacang, lalu nyalakan Cahaya supaya bunga bintangnya bangun.",
  },
  birds: {
    goal: "cat",
    hint: "Tangga bunga sudah bersinar, tapi ada tamu kecil yang tertidur di atasnya... siapa yang bisa membangunkan mereka dengan lembut?",
    hint2: "Terbang ke Biscuit di taman istana, lalu tekan Aksi. Biscuit akan mengusir burung awan dengan lembut.",
  },
  clapperUp: {
    goal: "clapper|bubble",
    hint: "Lonceng tanpa bandul tidak bisa bernyanyi. Ada yang berkilau emas di awan yang jauh...",
    hint2: "Bandul lonceng ada di awan kiri belakang. Terbang ke dekatnya, lalu pakai Gelembung.",
  },
  clapperOver: {
    goal: "clapperBubble|gust",
    hint: "Bandul itu sekarang melayang. Ke mana angin membawanya, ke sana ia pergi.",
    hint2: "Terbang ke sisi kiri gelembung bandul, menghadap ke istana, lalu pakai Tiup. Dua kali!",
  },
  climb: {
    goal: "pebble",
    hint: "Bunga bintang jadi tangga, bandul sudah di taman. Siapa yang kecil, kuat, dan pandai memanjat?",
    hint2: "Terbang ke Pebble di taman istana, lalu tekan Aksi. Dia akan memanjat dan memasang bandulnya.",
  },
  ring: {
    goal: "bell",
    hint: "Semua sudah siap. Tali lonceng berayun pelan... cakar siapa yang paling suka bermain tali?",
    hint2: "Terbang ke tali lonceng, lalu tekan Aksi. Biscuit akan menarik talinya!",
  },
};

const DONE_LINE = {
  wakeCat: "Biscuit sudah bangun dan siap membantu!",
  drift: "Awan kecil sudah mengisi celah di depan istana.",
  well: "Biji ajaib melayang naik, dan Lumi menangkapnya!",
  plant: "Biji ajaib sudah ditanam di pot biru.",
  rain: "Pot biru sudah basah.",
  grow: "Batang kacang tumbuh tinggi sampai ke menara!",
  clapperUp: "Bandul lonceng melayang di dalam gelembung!",
  clapperOver: "Bandul lonceng mendarat di taman istana!",
};

const SPOTS = {
  low: { y: 128, stops: [22, 36, 28, 40] },
  main: { y: 126, stops: [92, 112, 100, 118] },
  front: { y: 63, stops: [136, 146, 140, 132] },
  terrace: { y: 51, stops: [150, 168, 158, 164] },
};
const CAT = { cushion: [158, 108], main: [142, 114], front: [150, 66], terrace: [196, 51], wall: [182, 59] };

export default function lonceng({ world, lumi, biscuit, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points, mouse = world.mouse, B = s.bub, fx = world.fx;
  const done = {};
  let where = "low", running = false, clock = 0, sheepBusy = false;
  let pebbleFloat = false, clapperFloat = false;
  let catAt = "cushion", catLift = 3, ride = null, lastFlavour = -99;

  const d2 = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  const near = (x, y, r) => d2(lumi.x, lumi.y, x, y) < r;
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const lerp = (a, b, k) => a + (b - a) * k;

  Object.assign(biscuit, { x: CAT.cushion[0], y: CAT.cushion[1], scripted: true, height: 3, sitting: false });
  biscuit.sleep?.();
  if (!biscuit.sleep) biscuit.mode = "sleep";

  const cat = {
    go(p, o = {}) {
      if (typeof biscuit.go === "function") return biscuit.go(p, o);
      const fx0 = biscuit.x, fy0 = biscuit.y, dd = d2(fx0, fy0, p.x, p.y);
      return tween(o.hop ? 0.6 : Math.max(0.2, dd / (o.speed ?? 45)), (k) => {
        biscuit.x = lerp(fx0, p.x, k);
        biscuit.y = lerp(fy0, p.y, k);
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

  async function hopCat(to, h, lift0, lift1) {
    const fx0 = biscuit.x, fy0 = biscuit.y, dd = d2(fx0, fy0, to.x, to.y) || 1;
    await cat.go(to, {
      hop: h, speed: 60,
      carry: (x, y) => {
        const k = Math.min(1, d2(fx0, fy0, x, y) / dd);
        if (lift0 !== undefined) catLift = lerp(lift0, lift1, k);
        if (ride) ride.arc = Math.sin(k * Math.PI) * h;
      },
    });
    if (ride) ride.arc = 0;
    if (lift1 !== undefined) catLift = lift1;
  }

  function settle(spot) {
    where = spot;
    const S = SPOTS[spot];
    mouse.stops = S.stops;
    mouse.y = S.y;
    mouse.i = 0;
    mouse.wait = 1.5;
    s.lift = null;
    mouse.scripted = false;
  }
  settle("low");
  mouse.x = 30;

  const next = () => ORDER.find((k) => !done[k]);
  function complete(key) {
    done[key] = true;
    const n = next();
    if (n && n !== api.step) goTo(n);
    else if (DONE_LINE[key]) say(DONE_LINE[key], 4);
  }

  function inFront(x, y, range = 75) {
    const dx = x - lumi.x, dy = y - lumi.y, d = Math.hypot(dx, dy);
    if (d > range) return false;
    if (d < 14) return true;
    const f = face();
    return (f.x * dx + f.y * dy) / d > 0.2;
  }

  function along(track, i) {
    const f = face(), dot = (a, b) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1;
      return (f.x * dx + f.y * dy) / d;
    };
    if (i < track.length - 1 && dot(track[i], track[i + 1]) > 0.3) return i + 1;
    if (i > 0 && dot(track[i], track[i - 1]) > 0.3) return i - 1;
    return i;
  }

  function sparkle(x, y, z, n = 14, colors = [0xfff2a0, 0xffd0ec, 0xd8f0ff]) {
    for (let i = 0; i < n; i++) fx.spark.emit(x + (Math.random() - 0.5) * 6, y + (Math.random() - 0.5) * 4, z + (Math.random() - 0.5) * 6, (Math.random() - 0.5) * 20, 6 + Math.random() * 14, (Math.random() - 0.5) * 20, 0.6 + Math.random() * 0.5, 0.9 + Math.random() * 0.5, colors[i % colors.length]);
  }

  function flavour(line) {
    if (clock - lastFlavour < 1.2) return;
    lastFlavour = clock;
    say(line, 5);
  }

  async function lockRun(fn) {
    running = true;
    try {
      await run(fn);
    } finally {
      running = false;
    }
  }

  async function bubblePebble() {
    mouse.scripted = true;
    mouse.move?.done();
    mouse.move = null;
    where = "bubble";
    const base = CLOUDS.low.top;
    s.lift = base;
    B.pebble.x = mouse.x;
    B.pebble.z = mouse.y;
    B.pebble.y = base + 6;
    blub();
    await tween(0.6, (k) => (B.pebble.on = k), ease.out);
    chirp();
    await tween(1.8, (k) => {
      s.lift = lerp(base, 5, k);
      B.pebble.y = s.lift + 6;
    }, ease.inOut);
    pebbleFloat = true;
    complete("pebbleUp");
  }

  async function blowPebble() {
    pebbleFloat = false;
    whoosh();
    const [ax, az] = P.PEBBLE_TRACK[0], [bx, bz] = P.PEBBLE_TRACK[1], y0 = s.lift;
    await tween(2.4, (k) => {
      mouse.x = lerp(ax, bx, k);
      mouse.y = lerp(az, bz, k);
      s.lift = y0 + Math.sin(k * Math.PI) * 6;
      B.pebble.x = mouse.x;
      B.pebble.z = mouse.y;
      B.pebble.y = s.lift + 6;
    }, ease.inOut);
    const y1 = s.lift;
    await tween(1, (k) => {
      s.lift = lerp(y1, CLOUDS.main.top, k);
      B.pebble.y = s.lift + 6;
    }, ease.out);
    pop();
    sparkle(mouse.x, 10, mouse.y, 16);
    B.pebble.on = 0;
    s.lift = null;
    await mouse.go({ x: mouse.x + 2, y: mouse.y }, { hop: 0.01 });
    chirp();
    settle("main");
    say("Pebble mendarat di awan besar! 'Terima kasih, Lumi!'", 4);
    await wait(1.2);
    complete("pebbleOver");
  }

  async function wakeBiscuit() {
    giggle();
    sparkle(biscuit.x, catLift + 8, biscuit.y, 8, [0xffffff, 0xffd0ec]);
    say("Angin menggelitik kumis Biscuit... hachi!", 3);
    await cat.wake();
    catAt = "moving";
    await cat.go({ x: biscuit.x - 6, y: biscuit.y + 2 }, { hop: 3, carry: (x, y) => (catLift = 3 * (1 - Math.min(1, d2(x, y, CAT.cushion[0], CAT.cushion[1]) / 6))) });
    catLift = null;
    await cat.go({ x: CAT.main[0], y: CAT.main[1] }, { speed: 40 });
    catAt = "main";
    await cat.act("purr", 1);
    complete("wakeCat");
  }

  async function blowDrift(to) {
    whoosh();
    const d = s.drift, [x0, z0] = [d.x, d.z], [x1, z1] = P.DRIFT_TRACK[to];
    await tween(1.6, (k) => {
      d.x = lerp(x0, x1, k);
      d.z = lerp(z0, z1, k);
    }, ease.inOut);
    d.i = to;
    if (to === P.DRIFT_TRACK.length - 1) {
      d.docked = true;
      bloop();
      sparkle(d.x, 2, d.z, 12);
      say("Awan kecil masuk ke celah! Tapi celahnya masih lebar untuk Pebble...", 4);
      await wait(1);
      complete("drift");
    } else say("Wuss! Awan kecil bergeser. Sedikit lagi!", 4);
  }

  async function rideAcross() {
    mouse.scripted = true;
    where = "moving";
    catAt = "moving";
    say("Ayo, Pebble! Naik ke punggung Biscuit!", 4);
    lumi.flyTo({ x: 150, y: 104 });
    await cat.go({ x: 128, y: 100 }, { speed: 45 });
    await mouse.go({ x: 122, y: 102 }, { speed: 55 });
    await mouse.go({ x: biscuit.x, y: biscuit.y }, { hop: 0.01 });
    ride = { arc: 0 };
    chirp();
    await cat.act("look", 0.5);
    const d = s.drift;
    lumi.flyTo({ x: 150, y: 86 });
    await hopCat({ x: d.x, y: d.z }, 9);
    bloop();
    await hopCat({ x: 132, y: 64 }, 10);
    bloop();
    await cat.go({ x: 140, y: 63 }, { speed: 40 });
    ride = null;
    s.lift = null;
    mouse.x = 136;
    mouse.y = SPOTS.front.y;
    await mouse.go({ x: 134, y: SPOTS.front.y }, { hop: 0.01 });
    settle("front");
    await cat.go({ x: CAT.front[0], y: CAT.front[1] }, { speed: 40 });
    catAt = "front";
    chirp();
    say("Hop, hop! Biscuit melompat lewat awan kecil sambil menggendong Pebble.", 4);
    await wait(1.2);
    complete("ride");
  }

  async function sitPlate() {
    mouse.scripted = true;
    where = "moving";
    catAt = "moving";
    lumi.flyTo({ x: P.PLATE[0] + 16, y: P.PLATE[1] + 16 });
    await cat.go({ x: P.PLATE[0], y: P.PLATE[1] }, { speed: 40 });
    biscuit.sitting = true;
    cat.act("sit", 0.6);
    await tween(0.5, (k) => (s.plate = k), ease.out);
    creak();
    await tween(1.6, (k) => (s.gate = k), ease.inOut);
    chime();
    sparkle(P.GATE[0], 10, P.GATE[1] + 2, 14);
    await mouse.go({ x: P.GATE[0], y: P.GATE[1] + 5 }, { speed: 50 });
    await mouse.go({ x: P.GATE[0], y: SPOTS.terrace.y }, { speed: 45 });
    settle("terrace");
    biscuit.sitting = false;
    await tween(0.4, (k) => (s.plate = 1 - k), ease.out);
    creak();
    tween(1.4, (k) => (s.gate = 1 - k), ease.inOut);
    await cat.go({ x: CAT.wall[0], y: P.PLATE[1] }, { speed: 40 });
    await hopCat({ x: CAT.wall[0], y: CAT.wall[1] }, 6, 2, 10);
    await cat.act("look", 0.4);
    await hopCat({ x: CAT.wall[0] + 2, y: 52 }, 5, 10, 2);
    catLift = null;
    await cat.go({ x: CAT.terrace[0], y: CAT.terrace[1] }, { speed: 40 });
    catAt = "terrace";
    say("Biscuit duduk di bintang, gerbang terbuka, dan Pebble masuk! Lalu Biscuit melompati pagar.", 5);
    await wait(1.2);
    complete("plate");
  }

  async function bubbleWell() {
    blub();
    B.bean.x = P.WELL[0];
    B.bean.z = P.WELL[1];
    B.bean.y = -6;
    s.bean.where = "bubble";
    s.bean.x = P.WELL[0];
    s.bean.z = P.WELL[1];
    await tween(0.5, (k) => (B.bean.on = k), ease.out);
    await tween(2, (k) => {
      B.bean.y = lerp(-6, 22, k);
      s.bean.y = B.bean.y;
    }, ease.inOut);
    twinkle(3);
    const from = { x: B.bean.x, z: B.bean.z, y: B.bean.y };
    await tween(0.8, (k) => {
      B.bean.x = lerp(from.x, lumi.x + 4, k);
      B.bean.z = lerp(from.z, lumi.y + 5, k);
      B.bean.y = lerp(from.y, 20, k);
      s.bean.x = B.bean.x;
      s.bean.z = B.bean.z;
      s.bean.y = B.bean.y;
    }, ease.inOut);
    pop();
    sparkle(B.bean.x, B.bean.y, B.bean.z, 12, [0xb4ffd8, 0xfff2a0, 0xffd0ec]);
    B.bean.on = 0;
    s.bean.where = "lumi";
    chime();
    complete("well");
  }

  async function plantBean() {
    await lumi.flyTo({ x: P.POT[0] + 4, y: P.POT[1] + 10 });
    s.bean.where = "fly";
    const from = { x: lumi.x + 4, y: 20, z: lumi.y + 5 };
    await tween(0.9, (k) => {
      s.bean.x = lerp(from.x, P.POT[0], k);
      s.bean.z = lerp(from.z, P.POT[1], k);
      s.bean.y = lerp(from.y, 8, k) + Math.sin(k * Math.PI) * 6;
    }, ease.inOut);
    s.bean.where = "pot";
    bloop();
    sparkle(P.POT[0], 9, P.POT[1], 10, [0xb4ffd8, 0xd6c8f0]);
    if (s.wet > 0) await tween(0.8, (k) => (s.grow = 0.045 * k), ease.out);
    complete("plant");
  }

  async function blowRain(to) {
    whoosh();
    const rc = s.rain, [x0, z0] = [rc.x, rc.z], [x1, z1] = P.RAIN_TRACK[to];
    await tween(1.6, (k) => {
      rc.x = lerp(x0, x1, k);
      rc.z = lerp(z0, z1, k);
    }, ease.inOut);
    rc.i = to;
    if (to !== P.RAIN_TRACK.length - 1) {
      say("Wuss! Awan hujan terbang menjauh, lalu menguap mengantuk.", 4);
      return;
    }
    drizzle();
    rc.raining = 1;
    await wait(1.4);
    drizzle();
    await tween(1.2, (k) => (s.wet = Math.max(s.wet, k)), ease.out);
    rc.raining = 0;
    if (s.bean.where === "pot") {
      await tween(0.8, (k) => (s.grow = Math.max(s.grow, 0.045 * k)), ease.out);
      sprout();
      say("Tanahnya basah, dan muncul tunas kecil!", 4);
    } else say("Hujan kecil membasahi pot. Tanahnya basah... tapi belum ada yang ditanam.", 5);
    const [hx, hz] = P.RAIN_TRACK[0];
    rc.i = 0;
    await tween(2.4, (k) => {
      rc.x = lerp(x1, hx, k);
      rc.z = lerp(z1, hz, k);
    }, ease.inOut);
    complete("rain");
  }

  async function growStalk() {
    await lumi.flyTo({ x: P.POT[0] + 16, y: P.POT[1] + 16 });
    sprout();
    const g0 = s.grow;
    await tween(4.2, (k) => (s.grow = lerp(g0, 1, k)), ease.inOut);
    chime();
    sparkle(P.TOWER[0] + 9, 52, P.TOWER[1] + 9, 16, [0x9be88a, 0xfff2a0]);
    complete("grow");
  }

  async function bloomFlowers() {
    twinkle(4);
    await tween(2.6, (k) => (s.bloom = k), ease.inOut);
    chime();
    twinkle(5);
    say("Bunga bintang terbangun dan bersinar seperti anak tangga!", 3);
    await wait(1.4);
    chirp();
    await tween(2.6, (k) => (s.birds.land = k), ease.out);
    chirp();
    say("Eh? Burung-burung awan hinggap di tangga bunga... dan langsung tertidur. Zzz...", 4);
    await wait(1.4);
    complete("bloom");
  }

  async function shooBirds() {
    catAt = "moving";
    lumi.flyTo({ x: P.POT[0] + 18, y: P.POT[1] + 14 });
    await cat.go({ x: P.POT[0] + 7, y: P.POT[1] + 6 }, { speed: 40, anim: "sneak" });
    await cat.act("look", 0.6);
    await cat.act("pounce", 0.7);
    baa();
    chirp();
    await tween(2.4, (k) => (s.birds.flee = k), ease.in);
    chirp();
    await cat.act("purr", 0.8);
    await cat.go({ x: CAT.terrace[0], y: CAT.terrace[1] }, { speed: 40 });
    catAt = "terrace";
    say("Burung-burung awan terbang sambil berkicau. Tangga bunga bebas sekarang!", 4);
    await wait(1.2);
    complete("birds");
  }

  async function bubbleClapper() {
    const c = s.clapper;
    blub();
    B.clapper.x = c.x;
    B.clapper.z = c.z;
    B.clapper.y = c.y;
    await tween(0.6, (k) => (B.clapper.on = k), ease.out);
    c.where = "bubble";
    const y0 = c.y, r0 = c.rot;
    await tween(1.8, (k) => {
      c.y = lerp(y0, 16, k);
      c.rot = lerp(r0, 0, k);
      B.clapper.y = c.y - 1;
    }, ease.inOut);
    clapperFloat = true;
    complete("clapperUp");
  }

  async function blowClapper(to) {
    whoosh();
    const c = s.clapper, [x0, z0] = [c.x, c.z], [x1, z1] = P.CLAPPER_TRACK[to], y0 = c.y;
    clapperFloat = false;
    await tween(1.8, (k) => {
      c.x = lerp(x0, x1, k);
      c.z = lerp(z0, z1, k);
      c.y = y0 + Math.sin(k * Math.PI) * 4;
      B.clapper.x = c.x;
      B.clapper.z = c.z;
      B.clapper.y = c.y - 1;
    }, ease.inOut);
    c.i = to;
    if (to < P.CLAPPER_TRACK.length - 1) {
      clapperFloat = true;
      say("Wuss! Gelembung bandul melayang lebih dekat ke istana.", 4);
      return;
    }
    const top = (world.groundAt(c.x, c.z) ?? 2) + 5, y1 = c.y;
    await tween(1, (k) => {
      c.y = lerp(y1, top, k);
      B.clapper.y = c.y - 1;
    }, ease.out);
    pop();
    sparkle(c.x, top, c.z, 14, [0xffd466, 0xfff2a0, 0xffffff]);
    B.clapper.on = 0;
    c.where = "terrace";
    await tween(0.4, (k) => (c.rot = k * 1.2), ease.bounce);
    bloop();
    await wait(0.6);
    complete("clapperOver");
  }

  async function climbStalk() {
    mouse.scripted = true;
    where = "moving";
    const c = s.clapper;
    say("Ayo, Pebble! Bawa bandulnya ke atas!", 4);
    lumi.flyTo({ x: c.x + 12, y: c.z + 14 });
    await mouse.go({ x: c.x + 5, y: c.z + 1 }, { speed: 50 });
    await mouse.go({ x: c.x + 4.5, y: c.z + 1 }, { speed: 1, anim: "push", face: -1 });
    c.where = "pebble";
    bloop();
    await mouse.go({ x: P.POT[0] - 1, y: P.POT[1] + 7 }, { speed: 38 });
    lumi.flyTo({ x: P.POT[0] + 14, y: P.POT[1] + 10 });
    let prev = 2;
    const pts = [{ x: P.POT[0], y: 9, z: P.POT[1] + 3 }, ...world.stalk.steps.map((S) => ({ x: S.p.x, y: S.p.y, z: S.p.z }))];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], a = prev, b = p.y;
      await mouse.go({ x: p.x, y: p.z }, {
        hop: 0.01,
        carry: () => {
          const k = mouse.move?.t ?? 1;
          s.lift = lerp(a, b, k) + Math.sin(k * Math.PI) * 3;
        },
      });
      s.lift = b;
      prev = b;
      if (i % 2 === 1) twinkle(1);
      if (i === 3) lumi.flyTo({ x: P.TOWER[0] + 18, y: P.TOWER[1] + 22 });
    }
    chirp();
    await wait(0.4);
    c.where = "bell";
    bell(0, 2);
    sparkle(P.BELL[0], P.BELL_Y, P.BELL[1], 18, [0xffd466, 0xfff2a0, 0xffffff]);
    where = "belfry";
    say("Pebble memasang bandul di dalam lonceng. Ting!", 4);
    await wait(1.4);
    complete("climb");
  }

  async function ringBell() {
    catAt = "moving";
    lumi.flyTo({ x: P.ROPE[0] + 14, y: P.ROPE[1] + 14 });
    await cat.go({ x: 172, y: 54 }, { speed: 45 });
    await cat.go({ x: P.ROPE[0] + 4, y: P.ROPE[1] - 1 }, { speed: 45 });
    biscuit.face = -1;
    await cat.act("look", 0.5);
    for (let i = 0; i < 3; i++) {
      cat.act(i === 1 ? "pounce" : "swat", 0.5);
      await tween(0.35, (k) => (s.tug = Math.sin(k * Math.PI)), ease.inOut);
      if (i === 0) tween(1.2, (k) => (s.swing = k), ease.out);
      bell(0, 1);
      s.ring = 1;
      tween(1.2, (k) => (s.ring = Math.max(0.35, 1 - k * 0.6)), ease.out);
      sparkle(P.BELL[0], P.BELL_Y, P.BELL[1] + 4, 16, [0xffd466, 0xfff2a0, 0xffffff, 0xff9ec0]);
      await wait(0.5);
    }
    bell(0.1, 0.75);
    tween(6, (k) => (s.rise = k), ease.inOut);
    tween(1.5, (k) => (s.lantern = k), ease.out);
    for (const sh of s.sheep) sh.hop = 1;
    cat.act("purr", 2);
    await tween(4, (k) => (s.rainbow = k), ease.inOut);
    chime();
    tween(1.5, (k) => (s.celebrate = k), ease.out);
    for (const sh of s.sheep) {
      sh.giggle = 1;
      baa();
    }
    await lumi.flyTo({ x: 120, y: 96 });
    await celebrate("Hore! Biscuit menarik tali, lonceng pelangi berbunyi, pelangi tersambung, dan matahari terbit di Istana Awan!");
  }

  async function bubbleSheep(sh) {
    sheepBusy = true;
    blub();
    const b = B.sheep;
    b.x = sh.x;
    b.z = sh.z;
    b.y = sh.base + 5;
    await tween(0.5, (k) => (b.on = k), ease.out);
    giggle();
    sh.giggle = 1;
    say("Embeee! Domba awan melayang sambil tertawa geli...", 4);
    await tween(2.2, (k) => {
      sh.lift = 20 * k;
      b.y = sh.base + 5 + sh.lift;
    }, ease.inOut);
    await wait(1.2);
    pop();
    sparkle(sh.x, sh.base + 25, sh.z, 10, [0xffffff, 0xffd0ec]);
    b.on = 0;
    baa();
    await tween(2.4, (k) => (sh.lift = 20 * (1 - k)), ease.out);
    sh.lift = 0;
    sh.hop = 0;
    flavour("Domba itu turun pelan-pelan seperti bulu, lalu makan awan lagi. Lucu, tapi tidak membantu lonceng.");
    sheepBusy = false;
  }

  const asleep = () => catAt === "cushion";
  const climbReady = () => done.plate && done.birds && done.clapperOver;
  const nearSheep = (r) => s.sheep.find((sh) => near(sh.x, sh.z, r) && sh.lift === 0);
  const nearLantern = (r) => P.LANTERNS.some(([x, z]) => near(x, z, r));
  const nearCat = (r) => near(biscuit.x, biscuit.y, r);
  const stalkNear = () => near(P.POT[0] - 4, P.POT[1] + 2, 52) || near(P.TOWER[0] + 9, P.TOWER[1] + 16, 34);

  function onBubble() {
    if (where === "low" && near(mouse.x, mouse.y, 46)) return lockRun(bubblePebble);
    if (s.bean.where === "well" && near(P.WELL[0], P.WELL[1], 40)) return lockRun(bubbleWell);
    if (s.clapper.where === "far" && near(s.clapper.x, s.clapper.z, 44)) return lockRun(bubbleClapper);
    if (where === "bubble" && near(mouse.x, mouse.y, 40)) return flavour("Pebble sudah di dalam gelembung. Dia melambai dan menunggu angin!");
    if (nearCat(30)) return flavour(asleep() ? "Gelembung memantul di hidung Biscuit... pop! Dia mendengkur lagi." : "Biscuit menepuk gelembung dengan cakarnya. Pop! Dia tidak mau melayang, kucing suka melompat.");
    const sh = nearSheep(36);
    if (sh && !sheepBusy) return bubbleSheep(sh);
    if (s.clapper.where === "terrace" && near(s.clapper.x, s.clapper.z, 30)) return flavour("Bandulnya sudah sampai di taman. Tidak perlu terbang lagi.");
    if (near(mouse.x, mouse.y, 30) && where !== "belfry") return flavour("Pebble tertawa, gelembungnya meletus. 'Sekarang aku mau jalan kaki saja!'");
    if (near(P.POT[0], P.POT[1], 28)) return flavour("Gelembung memantul di atas pot... pop! Pot itu terlalu berat dan tidak mau terbang.");
    if (near(s.rain.x, s.rain.z, 26)) return flavour("Awan hujan masuk ke gelembung, lalu bersin. Pop! Dia lebih suka ditiup.");
    if (near(s.drift.x, s.drift.z, 30) && !s.drift.docked) return flavour("Gelembung menempel di awan kecil, lalu meletus. Awan itu sudah bisa melayang sendiri!");
  }

  function onGust() {
    if (pebbleFloat && inFront(mouse.x, mouse.y)) {
      const to = along(P.PEBBLE_TRACK, 0);
      if (to === 1) return lockRun(blowPebble);
      return flavour("Wuss! Gelembung Pebble bergoyang di tempat. Angin harus mendorong dari belakang, ke arah awan besar.");
    }
    if (clapperFloat && inFront(s.clapper.x, s.clapper.z)) {
      const to = along(P.CLAPPER_TRACK, s.clapper.i);
      if (to !== s.clapper.i) return lockRun(() => blowClapper(to));
      return flavour("Wuss! Gelembung bandul berputar pelan. Coba tiup dari sisi lain.");
    }
    if (asleep() && inFront(biscuit.x, biscuit.y, 48)) return lockRun(wakeBiscuit);
    if (!s.drift.docked && inFront(s.drift.x, s.drift.z)) {
      const to = along(P.DRIFT_TRACK, s.drift.i);
      if (to !== s.drift.i) return lockRun(() => blowDrift(to));
      s.drift.wob = 1;
      return flavour("Wuss! Awan kecil bergoyang, tapi tidak berpindah. Coba tiup dari sisi lain.");
    }
    if (inFront(s.rain.x, s.rain.z, 60)) {
      const to = along(P.RAIN_TRACK, s.rain.i);
      if (to !== s.rain.i) return lockRun(() => blowRain(to));
      s.rain.wob = 1;
      return flavour("Awan hujan menggeliat dan menguap. Hoaam... dia belum pindah.");
    }
    if (s.drift.docked && inFront(s.drift.x, s.drift.z, 40)) {
      s.drift.wob = 0.6;
      return flavour("Awan kecil sudah pas di celah. Ia hanya bergoyang sedikit.");
    }
    if (s.birds.land > 0 && s.birds.flee < 1 && stalkNear()) return flavour("Burung-burung awan menggembungkan bulunya... lalu tidur lagi. Angin tidak membuat mereka pindah.");
    if (!asleep() && inFront(biscuit.x, biscuit.y, 40)) return flavour("Bulu Biscuit berdiri semua! Dia bersin, lalu menjilati kakinya.");
    if (s.sheep.some((sh) => inFront(sh.x, sh.z, 55))) return flavour("Bulu domba awan mengembang... hachi! Domba itu bersin kecil.");
    if (s.grow >= 1 && stalkNear()) return flavour("Daun-daun batang kacang menari kena angin. Tapi batangnya tetap kokoh.");
  }

  function onGrow() {
    if (near(P.POT[0], P.POT[1], 46)) {
      if (s.grow >= 1) return flavour("Batang kacang sudah tinggi sekali, sampai ke menara!");
      if (s.bean.where === "pot" && s.wet >= 1) return lockRun(growStalk);
      if (s.bean.where === "pot") return flavour("Biji ajaib bergerak sedikit... tapi tanahnya kering sekali.");
      return flavour("Tanah di pot bergetar dan berkilau... tapi potnya masih kosong.");
    }
    if (s.bean.where === "lumi") return flavour("Biji ajaib di tangan Lumi bergetar. Dia butuh tanah dulu!");
    if (nearCat(34)) return flavour("Bunga kecil tumbuh di sekitar Biscuit. Dia mengendusnya... hachi!");
    flavour("Bunga-bunga awan kecil mekar sebentar di sekitar Lumi. Cantik!");
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (stalkNear() && s.grow >= 1 && !done.bloom) return lockRun(bloomFlowers);
    if (stalkNear() && s.grow > 0 && s.grow < 1) return flavour("Tunas kecil itu berkilau hangat... tapi ia masih terlalu kecil.");
    if (s.bean.where === "well" && near(P.WELL[0], P.WELL[1], 36)) return flavour("Cahaya Lumi masuk ke sumur. Ada sesuatu yang hijau berkilau jauh di dasarnya!");
    if (nearCat(34)) return flavour(asleep() ? "Biscuit menggeliat hangat... purrr. Tapi dia malah tidur makin nyenyak!" : "Biscuit berjemur di cahaya Lumi. Purrr...");
    if (nearLantern(30)) return flavour("Lentera bintang ikut berkelip menyapa Lumi. Halo, bintang!");
  }

  function onPebble() {
    if (where === "low") return flavour("Pebble melambai dari awan bawah. 'Tolong, Lumi! Aku tidak bisa terbang!'");
    if (where === "bubble") return flavour("Pebble mengetuk gelembungnya. Tok tok! Dia menunggu angin.");
    if (where === "main") {
      if (s.drift.docked && done.wakeCat) return lockRun(rideAcross);
      if (!s.drift.docked) return flavour("Pebble menatap celah di depan istana. 'Terlalu lebar untuk dilompati!'");
      return flavour("Pebble melihat awan kecil di celah. 'Masih terlalu jauh untuk kakiku. Siapa yang pandai melompat?'");
    }
    if (where === "front") return onPlate();
    if (where === "terrace") {
      if (climbReady()) return lockRun(climbStalk);
      if (!done.clapperOver && !(s.grow >= 1)) return flavour("Pebble siap membantu. 'Kalau ada jalan ke atas menara, aku bisa memanjat!'");
      if (!done.clapperOver) return flavour("Pebble melihat ke lonceng. 'Loncengnya tidak punya bandul. Di mana ya bandulnya?'");
      if (s.grow < 1) return flavour("Pebble memegang bandul. 'Berat! Tapi bagaimana aku naik ke menara?'");
      if (!done.bloom) return flavour("Pebble menatap batang kacang. 'Gelap sekali di atas. Aku tidak bisa melihat pijakannya.'");
      return flavour("Pebble berbisik, 'Ada burung tidur di tangga bunga. Aku tidak berani membangunkan mereka...'");
    }
    if (where === "belfry") return flavour("Pebble melambai dari menara lonceng. 'Sekarang loncengnya tinggal ditarik!'");
  }

  function onCat() {
    if (asleep()) return flavour("Biscuit tidur nyenyak di bantal awan. Dengkurnya lembut sekali... Kumisnya bergerak-gerak.");
    if (catAt === "main") {
      if (s.drift.docked && where === "main") return lockRun(rideAcross);
      if (where === "low" || where === "bubble") return flavour("Biscuit melihat Pebble di bawah. 'Meong!' Dia tidak bisa terbang untuk menolongnya.");
      return flavour("Biscuit menatap celah ke istana. Terlalu jauh untuk satu lompatan kucing.");
    }
    if (catAt === "front") return onPlate();
    if (catAt === "terrace") {
      if (s.birds.land >= 1 && !done.birds) return lockRun(shooBirds);
      if (api.step === "ring") return lockRun(ringBell);
      if (s.clapper.where === "bell") return flavour("Biscuit mengibaskan ekornya ke arah tali lonceng.");
      return flavour("Biscuit menggosokkan kepalanya ke kaki Lumi. Purrr...");
    }
  }

  function onPlate() {
    if (catAt === "front" && where === "front") return lockRun(sitPlate);
    if (s.gate <= 0 && done.plate) return flavour("Lempeng bintang turun kalau ada yang berat duduk di atasnya.");
    if (catAt === "front") return flavour("Biscuit mengendus lempeng bintang. Tapi Pebble ada di mana?");
    return flavour("Lempeng bintang emas. Kalau ada yang berat duduk di sini, gerbangnya terbuka. Lumi terlalu ringan!");
  }

  function onAction(tag) {
    if (running) return;
    switch (tag) {
      case "bubble": return onBubble();
      case "gust": return onGust();
      case "grow": return onGrow();
      case "glow": return onGlow();
      case "pebble": return onPebble();
      case "biscuit": return onCat();
      case "drift":
        if (s.drift.docked && where === "main" && catAt === "main") return lockRun(rideAcross);
        return flavour(s.drift.docked ? "Awan kecil bergoyang di celah. Untuk kaki kecil, masih terlalu jauh." : "Awan kecil yang empuk. Ia suka melayang ke mana-mana.");
      case "plate":
      case "gate":
        if (tag === "gate" && done.plate) return flavour("Gerbang emas menutup lagi, tapi teman-teman sudah di dalam.");
        return onPlate();
      case "well":
        if (s.bean.where === "well") return flavour("Sumurnya dalam sekali. Ada sesuatu berkilau di dasarnya, tapi Lumi tidak bisa meraihnya.");
        return flavour("Sumur awan. Kalau berbisik ke dalamnya, ada gema yang lucu... halooo!");
      case "pot":
        if (s.bean.where === "lumi") return lockRun(plantBean);
        if (where === "terrace" && climbReady()) return lockRun(climbStalk);
        if (s.birds.land >= 1 && !done.birds) return catAt === "terrace" ? lockRun(shooBirds) : flavour("Burung-burung awan tidur di tangga bunga. Zzz...");
        if (s.bean.where === "pot") return flavour(s.grow >= 1 ? "Batang kacang tumbuh dari pot ini sampai ke menara." : s.wet >= 1 ? "Ada tunas kecil di tanah yang basah." : "Biji ajaib sudah ditanam. Tanahnya kering sekali...");
        return flavour("Pot biru berisi tanah awan yang lembut. Tapi kosong.");
      case "birds":
        if (catAt === "terrace" && !done.birds) return lockRun(shooBirds);
        return flavour("Burung-burung awan tidur di tangga bunga. Zzz...");
      case "raincloud":
        return flavour("Awan hujan kecil sedang mengantuk. Zzz... Dia tidak mau bangun kalau hanya disentuh.");
      case "clapper":
        if (s.clapper.where === "terrace") {
          if (where === "terrace" && climbReady()) return lockRun(climbStalk);
          return flavour("Bandul lonceng yang berat. Pebble yang kuat bisa membawanya.");
        }
        if (s.clapper.where === "far") return flavour("Bandul lonceng emas! Berat sekali, Lumi tidak bisa mengangkatnya.");
        return flavour("Bandul itu melayang di dalam gelembung.");
      case "bell":
        if (api.step === "ring" && catAt === "terrace") return lockRun(ringBell);
        if (s.clapper.where === "bell") return flavour("Lumi menarik talinya... berat sekali! Cakar yang kuat pasti bisa.");
        return flavour("Lumi menarik talinya... tapi loncengnya diam saja. Tidak ada bandulnya!");
      case "castle":
        return flavour("Pintu istana terkunci. Katanya, pintu ini terbuka kalau lonceng pelangi berbunyi.");
      case "kite":
        return flavour("Layang-layang menari di angin pagi. Talinya terikat kuat.");
      default:
        if (tag.startsWith("sheep")) {
          const sh = s.sheep[Number(tag.slice(5))];
          if (sh) {
            sh.giggle = 1;
            baa();
          }
          return flavour("Embee! Domba awan ini empuk seperti bantal.");
        }
    }
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [at, skill] = goal.split("|");
    let p = null;
    if (at === "pebble") p = { x: mouse.x, y: mouse.y };
    else if (at === "cat") p = { x: biscuit.x, y: biscuit.y + 6 };
    else if (at === "pebbleBubble") p = { x: mouse.x - 16, y: mouse.y + 4 };
    else if (at === "drift") p = { x: Math.min(228, s.drift.x + 22), y: s.drift.z };
    else if (at === "raincloud") p = { x: Math.min(230, s.rain.x + 16), y: s.rain.z + 2 };
    else if (at === "clapper") p = { x: s.clapper.x, y: s.clapper.z + 4 };
    else if (at === "clapperBubble") p = { x: s.clapper.x - 20, y: s.clapper.z + 2 };
    else if (at === "stalk") p = { x: P.POT[0] - 4, y: P.POT[1] + 6 };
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
    if (pebbleFloat) {
      s.lift = 5 + Math.sin(clock * 1.6) * 0.9;
      B.pebble.y = s.lift + 6;
    }
    if (clapperFloat) B.clapper.y = s.clapper.y - 1 + Math.sin(clock * 1.4) * 0.7;
    const ch = catLift ?? (world.groundAt(biscuit.x, biscuit.y) ?? CLOUDS.main.top);
    biscuit.height = ch;
    if (ride) {
      mouse.x = biscuit.x - (biscuit.face ?? 1) * 0.5;
      mouse.y = biscuit.y;
      s.lift = ch + (biscuit.backHeight ?? 7) - 1.5 + ride.arc;
    }
    if (where === "belfry") {
      mouse.scripted = true;
      s.lift = P.BELFRY;
    }
    if (!running && api.step !== "done" && lumi.glowing && s.grow >= 1 && !done.bloom && stalkNear()) lockRun(bloomFlowers);
  }

  return { first: "pebbleUp", steps: STEPS, vague: true, onAction, goalPoint, update };
}
