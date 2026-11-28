import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { hiss, whoosh, splash, gulp, dor, gnaw, thud, creak, rumble, sprout, squeak, ook, lullaby, psst } from "./sfx.js";
import { P, ROUTES, ANCHOR, CONE } from "./layout.js";

const STEPS = {
  wake: {
    goal: "gust:grill",
    hint: "Hik! Gunung kecil itu cegukan terus. Kita butuh semua teman! Ada yang tidur nyenyak di batu hangat... dan ada bau enak tidak jauh darinya.",
    hint2: "Terbang ke panggangan ikan, hadap ke Biscuit, lalu pakai Tiup supaya bau ikan sampai ke hidungnya.",
  },
  monkey: {
    goal: "song:pool",
    hint: "Kolam hangat itu tertutup daun besar. Ada yang malu-malu bersembunyi di bawahnya... teman yang pemalu biasanya senang kalau dihibur.",
    hint2: "Terbang ke kolam air panas, lalu pakai Nyanyi untuk monyet kecil yang malu.",
  },
  water: {
    goal: "bubble:pool",
    hint: "Airnya jernih dan berkilau. Andai air itu bisa ikut terbang bersama Lumi...",
    hint2: "Terbang ke kolam air panas, lalu pakai Gelembung untuk mengambil air.",
  },
  cool: {
    goal: "gust:ford",
    hint: "Sungai menyala itu menghalangi jalan teman-teman. Apa jadinya kalau sesuatu yang panas bertemu sesuatu yang basah?",
    hint2: "Bawa gelembung air ke sungai lahar dekat tumpukan batu berbendera, hadap ke lahar, lalu pakai Tiup.",
  },
  ride: {
    goal: "biscuit",
    hint: "Batu loncatannya berjauhan. Kaki kecil tidak bisa melompat sejauh itu... tapi punggung yang besar bisa membawa teman.",
    hint2: "Tekan Aksi di dekat Biscuit. Pebble akan naik ke punggung Biscuit, lalu Biscuit melompati batu-batu.",
  },
  lever: {
    goal: "lever",
    hint: "Di seberang ada papan batu yang menunggu sesuatu yang berat... dan sebuah pasak kecil yang menahannya.",
    hint2: "Terbang ke tuas batu, lalu tekan Aksi. Biscuit duduk di tuas dan Pebble mencabut pasaknya.",
  },
  water2: {
    goal: "bubble:pool",
    hint: "Lubang besar di kaki gunung sekarang terbuka. Gunung yang cegukan butuh minum... dari mana airnya, ya?",
    hint2: "Terbang ke kolam air panas, lalu pakai Gelembung untuk mengambil air lagi.",
  },
  lift: {
    goal: "gust:geyser",
    hint: "Lubang besar itu kadang bersendawa tinggi sekali, sampai ke puncak. Kalau gelembung ikut naik... pas saatnya, ya!",
    hint2: "Bawa gelembung air ke lubang uap besar. Tunggu uapnya menyembur, lalu cepat pakai Tiup ke arah lubang.",
  },
  reveal: {
    goal: "glow:ash",
    hint: "Tumpukan abu di tepi sungai menyala itu gelap... tapi sepertinya ada yang berdenyut pelan di dalamnya.",
    hint2: "Terbang ke tumpukan abu abu-abu di sebelah kanan, lalu pakai Cahaya.",
  },
  steam: {
    goal: "gust:vent",
    hint: "Bijinya kedinginan dan haus. Lubang kecil di dekatnya kadang bersendawa awan hangat... Psss!",
    hint2: "Terbang ke lubang uap kecil. Tunggu sampai uapnya menyembur, lalu cepat pakai Tiup ke arah biji.",
  },
  bloom: {
    goal: "grow:ash",
    hint: "Bijinya bangun dan hangat! Bunga ini suka sekali tempat yang panas...",
    hint2: "Terbang ke biji bunga api di tumpukan abu, lalu pakai Tumbuh.",
  },
  hop: {
    goal: "pebble",
    hint: "Daun-daun mengapung di atas sungai menyala. Daunnya kecil... cocok untuk kaki yang kecil dan ringan.",
    hint2: "Tekan Aksi di dekat Pebble. Pebble akan melompat dari daun ke daun.",
  },
  bridge: {
    goal: "rope",
    hint: "Di seberang ada jembatan yang terikat tegak. Tali itu tebal... siapa yang punya gigi kecil yang tajam?",
    hint2: "Terbang ke tiang tali di seberang, lalu tekan Aksi supaya Pebble menggigit talinya.",
  },
  swat: {
    goal: "biscuit",
    hint: "Di bawah bunga raksasa tergantung sesuatu yang bulat. Tinggi sekali! Siapa yang paling pandai melompat dan menepuk?",
    hint2: "Tekan Aksi di dekat Biscuit. Biscuit akan menyeberang jembatan dan menepuk biji letup jatuh.",
  },
  roll: {
    goal: "pod",
    hint: "Biji bulat itu suka hangat. Di kaki gunung ada batu yang selalu hangat seperti kompor kecil...",
    hint2: "Terbang ke biji letup, lalu tekan Aksi supaya Pebble mendorongnya ke celah hangat.",
  },
  surprise: {
    goal: "pod",
    hint: "Bijinya bergetar dan menggembung di batu hangat. Sedikit lagi... kejutan butuh seseorang yang suka menerkam!",
    hint2: "Tekan Aksi di dekat biji letup. Biscuit akan menerkamnya. DOR!",
  },
  song: {
    goal: "song:volcano",
    hint: "Sudah minum, sudah kaget... gunung kecil sekarang mengantuk. Apa yang biasanya membuat kita tidur nyenyak?",
    hint2: "Terbang ke depan gunung kecil, lalu pakai Nyanyi.",
  },
};

const A = ["monkey", "water", "cool", "ride", "lever", "water2", "lift"];
const B = ["reveal", "steam", "bloom", "hop", "bridge", "swat", "roll", "surprise"];
const NEEDS_CAT = ["ride", "lever", "swat", "surprise"];
const SPOT = { grill: P.GRILL, pool: P.POOL, ford: P.FORD, geyser: P.GEYSER, ash: P.ASH, vent: P.VENT, volcano: [190, 156] };

export default function gunungApi({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, FX = world.FX;
  const F = { awake: false, monkey: false, cooled: false, rode: false, lever: false, drink: false, reveal: false, steam: false, bloom: false, hopped: false, bridge: false, swat: false, roll: false, surprise: false };
  const Z = { p: "F", c: "F" };
  let focus = "A", acting = false, flip = 0;
  biscuit.scripted = true;
  biscuit.mode = "sleep";
  pebble.scripted = false;

  const done = {
    monkey: () => F.monkey, water: () => F.cooled || s.carry === "water", cool: () => F.cooled, ride: () => F.rode || F.lever, lever: () => F.lever,
    water2: () => F.drink || s.carry === "water", lift: () => F.drink,
    reveal: () => F.reveal, steam: () => F.steam, bloom: () => F.bloom, hop: () => F.hopped || F.bridge, bridge: () => F.bridge, swat: () => F.swat, roll: () => F.roll, surprise: () => F.surprise,
  };

  const dist = (p) => Math.hypot(lumi.x - p[0], lumi.y - p[1]);
  const face = () => lumi.face ?? { x: lumi.view?.flip ? -1 : 1, y: 0 };
  const aimAt = (p, reach, slack = 0.2) => {
    const dx = p[0] - lumi.x, dz = p[1] - lumi.y, d = Math.hypot(dx, dz);
    if (d > reach) return false;
    if (d < 12) return true;
    const f = face();
    return (dx * f.x + dz * f.y) / d > slack;
  };
  const alt = (a, b) => (flip++ % 2 ? b : a);
  const awake = () => F.awake;

  function next() {
    const chains = focus === "B" ? [B, A] : [A, B];
    for (const ch of chains) for (const k of ch) if (!done[k]()) return NEEDS_CAT.includes(k) && !awake() ? "wake" : k;
    return "song";
  }

  function refresh(branch) {
    if (branch) focus = branch;
    if (api.step === "done") return;
    const n = next();
    if (n !== api.step) goTo(n);
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    run(fn).finally(() => (acting = false));
  }

  const pGo = (x, y, o = {}) => pebble.go({ x, y }, { speed: 58, ...o });
  const cGo = (x, y, o = {}) => (biscuit.go ? biscuit.go({ x, y }, { speed: 64, ...o }) : ((biscuit.x = x), (biscuit.y = y), Promise.resolve()));
  const cAct = (name, sec) => (biscuit.act ? biscuit.act(name, sec) : wait(sec ?? 0.6));

  async function traverse(goFn, route, out, hop) {
    const pts = out ? route : [...route].reverse();
    for (let i = 0; i < pts.length; i++) {
      const h = i === 0 ? 0 : Math.max(pts[i][2], pts[i - 1][2]);
      await goFn(pts[i][0], pts[i][1], h ? { hop } : {});
    }
  }

  async function catTo(z, ride = false) {
    if (Z.c === z) return;
    if (Z.c !== "F") {
      await traverse(cGo, Z.c === "L" ? ROUTES.stones : ROUTES.bridge, false, 6);
      Z.c = "F";
      if (ride) Z.p = "F";
    }
    if (z !== "F") {
      await traverse(cGo, z === "L" ? ROUTES.stones : ROUTES.bridge, true, 6);
      Z.c = z;
      if (ride) Z.p = z;
    }
    const a = ANCHOR[z].c;
    await cGo(a[0], a[1]);
  }

  async function mount() {
    pebble.scripted = true;
    await pGo(biscuit.x + 6, biscuit.y + 2, { speed: 55 });
    await pGo(biscuit.x, biscuit.y, { hop: 6 });
    pebble.riding = biscuit;
    squeak();
  }

  async function dismount(z) {
    const a = ANCHOR[z].p;
    pebble.riding = null;
    pebble.x = biscuit.x;
    pebble.y = biscuit.y;
    await pGo(biscuit.x + 6, biscuit.y + 3, { hop: 5 });
    await pGo(a[0], a[1]);
  }

  async function pebCross(out) {
    await traverse(pGo, F.bridge ? ROUTES.bridge : ROUTES.lilies, out, 5);
    Z.p = out ? "R" : "F";
  }

  async function pebTo(z) {
    pebble.scripted = true;
    if (Z.p === z) return;
    if (Z.p === "L") {
      await catTo("L");
      await mount();
      await catTo("F", true);
      await dismount("F");
    }
    if (Z.p === "R" && z !== "R") await pebCross(false);
    if (z === "L") {
      await catTo("F");
      await mount();
      await catTo("L", true);
      await dismount("L");
      return;
    }
    if (z === "R") await pebCross(true);
    const a = ANCHOR[z].p;
    await pGo(a[0], a[1]);
  }

  function idle() {
    if (api.step === "done") return;
    if (Z.p === "F" && !pebble.riding) {
      const a = ANCHOR.F.p;
      pebble.scripted = true;
      pGo(a[0], a[1]).then(() => {
        if (acting || api.step === "done" || Z.p !== "F") return;
        pebble.stops = [a[0] - 10, a[0] + 8, a[0] - 4, a[0] + 4];
        pebble.scripted = false;
      });
    } else pebble.scripted = true;
  }

  async function wakeCat() {
    F.awake = true;
    whoosh();
    FX.scent(P.GRILL, P.CAT);
    say("Wusss! Bau ikan bakar terbang ke hidung Biscuit... Sniff, sniff!", 4);
    await wait(1.4);
    if (biscuit.wake) await biscuit.wake();
    biscuit.mode = "awake";
    await cGo(P.GRILL[0] - 9, P.GRILL[1] + 6);
    biscuit.face = 1;
    await cAct("look", 0.8);
    await cAct("purr", 1);
    say("Mrrrow! Biscuit bangun dan mendapat satu ikan kecil. Nyam! Sekarang Biscuit siap membantu.", 5);
    chime();
    await cGo(ANCHOR.F.c[0], ANCHOR.F.c[1]);
    await wait(2.5);
    say("Kata Tock: cegukan bisa hilang dengan tiga hal. Seteguk air, sebuah kejutan, dan lagu yang lembut. Hu-huu!", 7);
    wait(6).then(() => refresh());
  }

  async function charmMonkey() {
    F.monkey = true;
    say("Monyet kecil mengintip dari balik daun... lalu bertepuk tangan mengikuti lagu Lumi!", 5);
    await wait(0.6);
    ook();
    await tween(1.6, (k) => (s.charm = k), ease.inOut);
    FX.sparkle(P.POOL[0], 8, P.POOL[1], 16, 0xffd0e0);
    chime();
    say("Monyet kecil menyingkirkan daun talasnya. Kolamnya terbuka! Airnya jernih dan hangat.", 5);
    await wait(1.4);
    refresh("A");
  }

  async function takeWater() {
    const B0 = s.bub;
    B0.mode = "anim";
    B0.x = P.POOL[0] + 4;
    B0.y = -1;
    B0.z = P.POOL[1];
    B0.s = 0.2;
    bloop();
    splash();
    FX.splash(P.POOL[0] + 4, 0, P.POOL[1]);
    const from = { x: B0.x, y: B0.y, z: B0.z };
    await tween(1.2, (k) => {
      B0.x = from.x + (lumi.x + 8 - from.x) * k;
      B0.y = from.y + (24 - from.y) * k + Math.sin(k * Math.PI) * 6;
      B0.z = from.z + (lumi.y + 3 - from.z) * k;
      B0.s = 0.2 + 0.8 * k;
    }, ease.out);
    s.carry = "water";
    B0.mode = "follow";
    chime();
    say(F.cooled ? "Satu gelembung air lagi! Gelembungnya ikut terbang bersama Lumi." : "Gelembung ajaib penuh air kolam! Gelembungnya ikut terbang bersama Lumi.", 5);
    await wait(1);
    refresh("A");
  }

  async function throwBubble(to, rise = 0) {
    const B0 = s.bub, from = { x: B0.x, y: B0.y, z: B0.z };
    B0.mode = "anim";
    whoosh();
    await tween(0.9, (k) => {
      B0.x = from.x + (to[0] - from.x) * k;
      B0.y = from.y + (to[1] - from.y) * k + Math.sin(k * Math.PI) * (8 + rise);
      B0.z = from.z + (to[2] - from.z) * k;
    }, ease.inOut);
  }

  async function coolLava() {
    s.carry = null;
    await throwBubble([P.FORD[0], 6, P.FORD[1]]);
    s.bub.mode = "off";
    splash();
    FX.splash(P.FORD[0], 2, P.FORD[1], 0x8ae8f4, 20);
    hiss(1.3);
    for (const z of [146, 133, 120]) FX.hiss(P.FORD[0], z, 20);
    await tween(1.8, (k) => (s.cool = k), ease.out);
    F.cooled = true;
    thud();
    say("Ssssss! Laharnya kena air dan menjadi batu hitam. Sekarang ada batu loncatan di sungai!", 5);
    await wait(1.4);
    refresh("A");
  }

  async function ride() {
    say("Ayo, Pebble! Naik ke punggung Biscuit!", 4);
    await pebTo("L");
    await catTo("L", true);
    F.rode = true;
    squeak();
    say("Hop, hop, hop! Biscuit melompati batu-batu dengan Pebble di punggungnya. Mereka sampai di seberang!", 5);
    await wait(1.2);
    refresh("A");
  }

  async function pullLever() {
    say("Ayo Biscuit, Pebble! Kita buka lubang uap besarnya!", 4);
    await pebTo("L");
    await catTo("L");
    await cGo(P.LEVER[0] - 12, P.LEVER[1] + 4);
    await cGo(P.LEVER[0] - 8, P.LEVER[1], { hop: 5 });
    biscuit.height = 2;
    biscuit.sitting = true;
    cAct("sit", 0.8);
    thud();
    creak();
    await tween(0.8, (k) => {
      s.lever = 0.22 * k;
      s.strain = k;
    }, ease.out);
    say("Biscuit duduk di tuas batu. Dia berat sekali! Tapi tuasnya masih tertahan pasak kecil.", 5);
    await wait(1.2);
    await pGo(P.PEG[0] + 3, P.PEG[1] - 1, { speed: 50 });
    squeak();
    await Promise.all([pGo(P.PEG[0] + 9, P.PEG[1] - 2, { speed: 6, anim: "push", face: -1 }), tween(1.1, (k) => (s.peg = k), ease.in)]);
    s.strain = 0;
    creak();
    await tween(0.35, (k) => (s.lever = 0.22 + 0.78 * k), ease.in);
    s.capOff = true;
    rumble();
    tween(1.4, (k) => (s.cap = k), ease.out).then(thud);
    FX.hiss(P.GEYSER[0], P.GEYSER[1], 30);
    say("Krak! Pebble mencabut pasaknya, tuasnya terayun, dan tutup batu terlempar dari lubang uap besar!", 6);
    s.gey.ph = 2.2;
    await wait(1.6);
    biscuit.sitting = false;
    biscuit.height = 0;
    await cGo(ANCHOR.L.c[0], ANCHOR.L.c[1], { hop: 4 });
    F.lever = true;
    chime();
    await wait(0.8);
    refresh("A");
  }

  async function lift() {
    s.carry = null;
    await throwBubble([P.GEYSER[0], 8, P.GEYSER[1]]);
    s.bub.mode = "anim";
    const B0 = s.bub, top = [CONE.x, CONE.floor + 26, CONE.z + 2];
    say("Psssh! Uap panas mendorong gelembung air naik... tinggi... tinggi sekali!", 5);
    psst(1.4);
    await tween(2.2, (k) => {
      const a = Math.min(1, k * 1.6), b = Math.max(0, k * 1.6 - 0.6);
      B0.x = P.GEYSER[0] + (top[0] - P.GEYSER[0]) * ease.inOut(Math.min(1, b));
      B0.y = 8 + (top[1] + 8 - 8) * ease.out(a) - 8 * ease.in(Math.min(1, b));
      B0.z = P.GEYSER[1] + (top[2] - P.GEYSER[1]) * ease.inOut(Math.min(1, b));
    }, ease.linear);
    await tween(0.5, (k) => {
      B0.y = top[1] - k * 12;
      B0.s = 1 - k;
    }, ease.in);
    B0.mode = "off";
    gulp();
    FX.crater();
    FX.splash(top[0], CONE.floor + 14, top[2], 0x8ae8f4, 20);
    s.face.open = 1;
    s.drink = 1;
    s.hic.every = F.surprise ? 18 : 11;
    s.hic.t = s.hic.every;
    F.drink = true;
    say("Glek, glek! Gunung kecil minum seteguk air. Cegukannya mulai pelan... tapi belum hilang.", 6);
    chime();
    await wait(1.6);
    refresh("A");
  }

  async function reveal() {
    F.reveal = true;
    bloop();
    await tween(1.4, (k) => (s.reveal = k), ease.out);
    chime();
    FX.sparkle(P.ASH[0], 5, P.ASH[1], 12, 0xffb050);
    say("Di dalam abu ada tiga biji kecil yang berdenyut seperti bara! Tapi bijinya menggigil... brr.", 5);
    await wait(1.2);
    refresh("B");
  }

  async function steamSeeds() {
    F.steam = true;
    whoosh();
    s.puffNow = 1;
    FX.steamTo(P.VENT, P.ASH, 40);
    say("Wusss! Uap hangatnya terbang menyelimuti biji-biji kecil...", 4);
    await wait(1.2);
    FX.steamTo(P.VENT, P.ASH, 20);
    await tween(1.5, (k) => (s.steam = k), ease.out);
    s.puffNow = 0;
    chime();
    say("Bijinya hangat dan basah. Mereka bangun dan mulai bertunas!", 5);
    await wait(1.2);
    refresh("B");
  }

  async function bloom() {
    F.bloom = true;
    sprout();
    FX.sparkle(P.ASH[0], 4, P.ASH[1], 24, 0xffa040);
    await tween(3.2, (k) => (s.bloom = k), ease.inOut);
    chime();
    say("Bunga api suka panas! Daun-daunnya mengapung di atas lahar, dan di seberang tumbuh bunga api raksasa.", 6);
    await wait(1.4);
    refresh("B");
  }

  async function hop() {
    say("Ayo Pebble! Lompat dari daun ke daun!", 4);
    await pebTo("R");
    F.hopped = true;
    squeak();
    say("Hop, hop, hop! Pebble yang ringan sampai di seberang. Daunnya cuma bergoyang sedikit.", 5);
    await wait(1);
    refresh("B");
  }

  async function gnawRope() {
    await pebTo("R");
    await pGo(P.POST[0] + 4, P.POST[1] + 3, { speed: 48 });
    for (let i = 0; i < 3; i++) {
      gnaw();
      await Promise.all([pGo(P.POST[0] + 3, P.POST[1] + 3, { speed: 8, anim: "push", face: -1 }), tween(0.5, (k) => (s.rope = 1 - (i + k) / 3 * 0.8))]);
      await pGo(P.POST[0] + 4, P.POST[1] + 3, { speed: 8 });
    }
    s.rope = 0;
    creak();
    await tween(1.3, (k) => (s.bridge = k), ease.bounce);
    thud();
    FX.sparkle(P.BRIDGE[0], 2, P.BRIDGE[1], 16, 0xffe0a0);
    F.bridge = true;
    say("Kriuk, kriuk! Pebble memutus talinya... Brak! Jembatan kayu turun di atas sungai lahar.", 5);
    await pGo(ANCHOR.R.p[0], ANCHOR.R.p[1]);
    await wait(0.8);
    refresh("B");
  }

  async function swat() {
    say("Biscuit, ayo menyeberang jembatan!", 3);
    await catTo("R");
    await cGo(P.FLOWER[0] - 4, P.FLOWER[1] + 6, { speed: 40, anim: "sneak" });
    biscuit.face = 1;
    await cAct("look", 0.8);
    await cAct("pounce", 0.6);
    await cAct("swat", 0.6);
    s.pod.hang = false;
    const from = { x: s.pod.x, y: s.pod.y, z: s.pod.z }, to = { x: P.FLOWER[0] + 6, y: 2.6, z: P.FLOWER[1] + 6 };
    await tween(0.9, (k) => {
      s.pod.x = from.x + (to.x - from.x) * k;
      s.pod.z = from.z + (to.z - from.z) * k;
      s.pod.y = from.y + (to.y - from.y) * k;
      s.pod.spin = k * 3;
    }, ease.bounce);
    thud();
    F.swat = true;
    say("Biscuit melompat dan menepuk! Plok! Biji letup jatuh ke tanah, bulat dan hangat.", 5);
    await cGo(ANCHOR.R.c[0], ANCHOR.R.c[1]);
    refresh("B");
  }

  async function roll() {
    await pebTo("R");
    await pGo(s.pod.x + 5, s.pod.z, { speed: 48 });
    squeak();
    const pz = s.pod.z;
    await pGo(P.WARM[0] + 5, P.WARM[1], {
      speed: 22, anim: "push", face: -1,
      carry: (x, y) => {
        s.pod.x = x - 5;
        s.pod.z = pz + (y - pz);
        s.pod.y = 2.6;
        s.pod.spin -= 0.05;
      },
    });
    s.pod.x = P.WARM[0];
    s.pod.z = P.WARM[1];
    s.pod.y = 3.4;
    s.pod.wob = 1;
    F.roll = true;
    bloop();
    say("Pebble mendorong biji letup ke celah hangat. Bijinya mulai bergetar dan menggembung!", 5);
    await pGo(P.WARM[0] + 14, P.WARM[1] + 4);
    await wait(0.6);
    refresh("B");
  }

  async function surprise() {
    await pebTo("R");
    await catTo("R");
    await cGo(P.WARM[0] + 14, P.WARM[1] - 6, { speed: 40 });
    say("Ssst... Biscuit mengendap-endap mendekati biji letup...", 4);
    await cGo(P.WARM[0] + 9, P.WARM[1] - 1, { speed: 14, anim: "sneak", face: -1 });
    await wait(0.6);
    cAct("pounce", 0.5);
    await cGo(P.WARM[0] + 3, P.WARM[1] + 1, { hop: 8, face: -1 });
    dor();
    FX.pop(s.pod.x, 6, s.pod.z);
    await tween(0.25, (k) => (s.pod.pop = k), ease.out);
    s.pod.pop = 1;
    s.face.open = 1;
    s.hic.every = F.drink ? 18 : 14;
    s.hic.t = s.hic.every;
    F.surprise = true;
    cAct("hiss", 1);
    squeak();
    say("DOR! Biji letup meletus jadi bunga api warna-warni! Gunung kecil kaget sekali... Hik?", 6);
    await wait(1.2);
    await cGo(P.WARM[0] + 16, P.WARM[1] + 2);
    await wait(0.8);
    refresh("B");
  }

  async function finale() {
    await lumi.flyTo({ x: 190, y: 160 });
    lullaby();
    FX.notes(lumi.x, lumi.y);
    say("Lumi menyanyikan lagu tidur... Gunung kecil menguap, haaa... dan cegukannya berhenti!", 6);
    s.hic.stop = true;
    await tween(1.6, (k) => (s.face.happy = k), ease.inOut);
    FX.heart();
    chime();
    tween(1.2, (k) => (s.charm = Math.max(s.charm, k)));
    await tween(4, (k) => (s.finale = k), ease.inOut);
    pebble.scripted = true;
    pGo(pebble.x, pebble.y, { hop: 8 });
    cAct("purr", 2);
    await celebrate("Hore! Gunung Api Mungil berhenti cegukan dan menyalakan pertunjukan cahaya senja untuk semua teman!");
  }

  function needWait(id) {
    const c = id === "vent" ? s.vent : s.gey;
    return c.rumble > 0 ? "Dengar... blub, blub... sebentar lagi! Tunggu uapnya menyembur." : "Wusss... belum ada uap yang keluar. Tunggu lubangnya bersendawa dulu, psss!";
  }

  function onGust() {
    if (!F.awake && dist(P.GRILL) < 44 && aimAt(P.CAT, 100, 0.1)) return act(wakeCat);
    if (s.carry === "water") {
      if (!F.cooled && aimAt(P.FORD, 70) && Math.abs(lumi.x - P.FORD[0]) < 40) return act(coolLava);
      if (dist(P.GEYSER) < 55) {
        if (!s.capOff) return say("Lubang uap besar tertutup batu berat. Uapnya cuma keluar sedikit, psst psst.", 5);
        if (world.venting("gey")) return act(lift);
        return say("Gelembung airnya bergoyang di atas lubang... " + needWait("gey"), 5);
      }
      if (!F.cooled && dist(P.FORD) < 80) return say("Gelembung airnya bergoyang tertiup angin. Hadap ke sungai lahar dekat tumpukan batu berbendera!", 4);
      if (dist(P.LILY) < 40 || dist(P.BRIDGE) < 40) return say("Sungai lahar di sini lebar sekali. Gelembungnya tetap ikut Lumi.", 4);
    }
    if (dist(P.VENT) < 50) {
      if (F.reveal && !F.steam) {
        if (world.venting("vent")) return act(steamSeeds);
        return say(needWait("vent"), 5);
      }
      if (world.venting("vent")) {
        s.puffNow = 1;
        wait(1.5).then(() => (s.puffNow = 0));
        return say(F.steam ? "Wusss! Uap hangatnya berputar seperti awan kecil." : "Wusss! Uap hangatnya terbang ke tumpukan abu... tapi di sana belum ada apa-apa yang kelihatan.", 4);
      }
    }
    if (!F.awake && dist(P.CAT) < 40) return say("Bulu Biscuit berkibar... dia menggeliat, lalu tidur lagi. Zzz.", 4);
    if (!F.monkey && dist(P.POOL) < 52) return say("Wusss! Monyet kecil memegang daunnya makin erat. Dia malu!", 4);
    if (F.reveal && !F.steam && dist(P.ASH) < 36) return say("Brr! Bijinya makin kedinginan kena angin. Dia butuh sesuatu yang hangat dan basah.", 5);
    if (!F.cooled && dist(P.FORD) < 40) return say("Wusss! Laharnya cuma beriak. Angin tidak bisa mendinginkan lahar.", 4);
    if (dist(P.GEYSER) < 45 && s.capOff && world.venting("gey")) return say("Wusss! Uapnya menari-nari ke atas. Tinggi sekali!", 3);
    if (dist(P.GRILL) < 30) return say("Wusss! Asap ikan bakarnya berputar. Baunya harum sekali!", 3);
    if (dist(P.TOCK) < 26) return say("Hu-huu! Bulu Tock jadi berantakan! Hihi.", 3);
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (!F.reveal && dist(P.ASH) < 38) return act(reveal);
    if (dist(P.SHINY) < 30) return say("Batu kaca hitam itu berkilau kena cahaya. Cantik! Tapi cuma batu biasa.", 4);
    if (!F.awake && dist(P.CAT) < 36) return say("Cahayanya hangat... Biscuit meringkuk makin nyaman. Zzz.", 4);
    if (!F.monkey && dist(P.POOL) < 50) return say("Monyetnya menutup mata. Silau! Dia makin bersembunyi.", 4);
    if (F.reveal && !F.steam && dist(P.ASH) < 38) return say("Cahaya Lumi hangat... tapi bijinya juga haus. Dia butuh yang hangat dan basah.", 5);
    if (dist(P.WARM) < 26) return say("Celah batu ini sudah hangat sendiri. Uapnya harum seperti roti panggang.", 4);
  }

  function onGrow() {
    if (dist(P.ASH) < 42) {
      if (F.steam && !F.bloom) return act(bloom);
      if (F.bloom) return say("Bunga apinya sudah mekar besar. Hangat!", 3);
      if (F.reveal) return say("Bijinya menggeliat... tapi masih terlalu dingin dan kering untuk tumbuh.", 4);
      return say("Abunya bergerak sedikit... tapi tidak ada yang tumbuh. Di sana gelap sekali.", 4);
    }
    if (!F.monkey && dist(P.POOL) < 52) {
      tween(0.6, (k) => (s.leaf = k)).then(() => wait(2)).then(() => tween(1, (k) => (s.leaf = 1 - k)));
      return say("Daun talasnya jadi makin besar! Monyetnya makin tersembunyi... hihi.", 4);
    }
    if (!F.cooled && dist(P.FORD) < 40) return say("Rumput di tepi lahar layu kepanasan. Di sini terlalu panas untuk tanaman biasa.", 4);
    if (dist(P.SHINY) < 30) return say("Batu tidak bisa tumbuh, hihi. Tapi rumput di sekitarnya jadi lebih hijau!", 3);
  }

  function onBubble() {
    if (dist(P.POOL) < 50) {
      if (!F.monkey) return say("Boing! Gelembungnya memantul dari daun besar. Monyet kecil tidak mau minggir.", 4);
      if (s.carry === "water") return say("Lumi sudah membawa satu gelembung air.", 3);
      return act(takeWater);
    }
    if (s.carry === "water") return say("Lumi sudah membawa gelembung air. Gelembungnya ikut terbang ke mana pun Lumi pergi.", 4);
    if (dist(P.FORD) < 40 || dist(P.LILY) < 40) return say("Pop! Gelembung kosong meletus kena udara panas di atas lahar.", 4);
    if (dist(P.GEYSER) < 40 && s.capOff) return say("Gelembung kosong terbang tinggi bersama angin... Pop! Isinya cuma udara.", 4);
    if (F.awake && dist([biscuit.x, biscuit.y]) < 30) return say("Biscuit menepuk gelembungnya. Pop! Hihi.", 3);
    if (dist([pebble.x, pebble.y]) < 26) return say("Pebble melayang sebentar dalam gelembung... lalu turun lagi. Ciit! Dia lebih suka berjalan.", 4);
    if (F.reveal && !F.steam && dist(P.ASH) < 36) return say("Gelembungnya kosong. Bijinya butuh yang hangat dan basah.", 4);
  }

  function onSong() {
    const nearV = Math.hypot(lumi.x - 190, lumi.y - 110) < 120;
    if (!F.monkey && dist(P.POOL) < 54) return act(charmMonkey);
    if (nearV) {
      if (F.drink && F.surprise) return act(finale);
      if (F.drink || F.surprise) return say("Gunung kecil sudah lebih tenang... matanya mulai mengantuk... Hik! Masih ada cegukan kecil.", 5);
      return say("Gunung kecil mendengarkan... matanya mulai mengantuk... Hik! Cegukannya membangunkannya lagi.", 5);
    }
    if (!F.awake && dist(P.CAT) < 40) return say("Lagu yang merdu... Biscuit malah tidur makin nyenyak. Purrr.", 4);
    if (F.monkey && dist(P.POOL) < 54) return say("Monyet kecil bertepuk tangan lagi. Ook ook!", 3);
    if (F.awake && dist([biscuit.x, biscuit.y]) < 30) return say("Biscuit mendengkur dan menggoyangkan ekornya. Purrr.", 3);
    if (dist([pebble.x, pebble.y]) < 26) return say("Pebble menari-nari kecil. Ciit ciit!", 3);
    if (F.bloom && dist(P.ASH) < 40) return say("Daun-daun bunga api bergoyang mengikuti lagu.", 3);
  }

  function onPebble() {
    if (F.bloom && !F.hopped && !F.bridge && Z.p !== "R") return act(hop);
    if (Z.p === "R" && !F.bridge && dist(P.POST) < 40) return act(gnawRope);
    if (F.swat && !F.roll && dist([s.pod.x, s.pod.z]) < 40) return act(roll);
    if (F.cooled && !F.rode && dist(P.FORD) < 50) return say("Pebble melihat batu-batunya. Terlalu jauh untuk kaki kecilnya! Ciit... Mungkin teman yang lebih besar bisa membantu.", 5);
    if (api.step === "swat" && dist(P.FLOWER) < 40) return say("Pebble melompat-lompat... tapi bijinya terlalu tinggi. Ciit!", 4);
    return say(alt("Pebble siap membantu! Ciit!", "Pebble mengibaskan ekornya. Ayo, Lumi!"), 3);
  }

  function onBiscuit() {
    if (!F.awake) return say(alt("Biscuit tidur pulas. Zzz... Dia tidak mau bangun kecuali ada sesuatu yang menarik.", "Biscuit mendengkur. Hidungnya bergerak-gerak... sepertinya dia suka bau-bauan."), 5);
    if (F.cooled && !F.rode && !F.lever) return act(ride);
    if (F.rode && !F.lever && (dist(P.LEVER) < 50 || api.step === "lever")) return act(pullLever);
    if (F.bridge && !F.swat) return act(swat);
    if (F.roll && !F.surprise) return act(surprise);
    if (F.bloom && !F.bridge && dist([P.LILY[0], 160]) < 44) return say("Biscuit menginjak daun pertama... daunnya tenggelam sedikit! Mrrow! Biscuit terlalu berat. Dia mundur lagi.", 5);
    if (!F.cooled && dist(P.FORD) < 50) return say("Biscuit melihat sungai lahar. Mrrow! Terlalu panas untuk kaki kucing.", 4);
    if (F.bloom && !F.bridge && Z.p === "R") return say("Biscuit ingin menyusul Pebble, tapi daunnya terlalu kecil untuk kucing. Andai ada jembatan...", 5);
    return say(alt("Biscuit mendengkur di dekat Lumi. Purrr.", "Biscuit menggosokkan kepalanya. Mrrow!"), 3);
  }

  function onAction(tag) {
    switch (tag) {
      case "gust":
        return onGust();
      case "glow":
        return onGlow();
      case "grow":
        return onGrow();
      case "bubble":
        return onBubble();
      case "song":
        return onSong();
      case "pebble":
        return onPebble();
      case "biscuit":
        return onBiscuit();
      case "monkey":
        if (!F.monkey) return say("Ada monyet kecil yang malu-malu berendam di kolam hangat. Dia bersembunyi di bawah daun besar.", 5);
        return say(s.carry ? "Monyet kecil melambai ke gelembung air Lumi. Ook!" : "Monyet kecil melambai. Airnya hangat dan jernih!", 3);
      case "grill":
        if (!F.awake) return say("Ikan bakar yang harum! Hmm... baunya enak sekali. Baunya bisa terbang kalau ada angin.", 4);
        return say("Masih ada satu ikan lagi. Biscuit sudah kenyang. Hihi.", 3);
      case "ford":
        if (!F.cooled) return say(s.carry === "water" ? "Lumi membawa air. Hadap ke sungai lahar, lalu tiup gelembungnya!" : "Sungai lahar yang hangat dan menyala. Lahar ini lembut, tapi teman-teman yang berjalan tidak bisa lewat.", 5);
        if (!F.rode && F.awake) return act(ride);
        if (!F.rode) return say("Batu-batunya berjauhan. Pebble terlalu kecil untuk melompat... teman yang besar masih tidur.", 4);
        return say("Batu loncatan hitam. Masih hangat!", 3);
      case "lever":
        if (F.lever) return say("Tuas batunya sudah terayun. Lubang uap besar terbuka!", 3);
        if (!F.cooled) return say("Tuas batu yang berat. Tali tuasnya terikat ke tutup lubang uap besar. Siapa yang cukup berat untuk mendudukinya?", 5);
        if (!F.awake) return say("Tuas ini butuh teman yang berat... tapi Biscuit masih tidur.", 4);
        return act(pullLever);
      case "geyser":
        if (!s.capOff) return say("Lubang uap besar... tertutup tutup batu yang berat. Ada tali yang menuju tuas batu.", 5);
        if (s.carry === "water" && world.venting("gey")) return act(lift);
        return say(F.drink ? "Lubang uap besar bersendawa ke langit. Psssh!" : "Lubang uap besar. Setiap sebentar dia menyembur tinggi sekali, sampai ke kawah!", 4);
      case "vent":
        return say("Lubang uap kecil. Blub, blub... lalu psss! Dia bersendawa awan hangat setiap sebentar.", 4);
      case "ash":
        if (!F.reveal) return say("Tumpukan abu abu-abu. Hangat... tapi gelap sekali di dalamnya.", 4);
        if (!F.steam) return say("Biji bara kecil menggigil di dalam abu. Dia butuh selimut hangat yang basah.", 4);
        if (!F.bloom) return say("Bijinya bertunas! Dia ingin tumbuh besar.", 3);
        return say("Akar bunga api menjalar ke dalam lahar. Bunga ini suka panas!", 3);
      case "shiny":
        return say("Batu obsidian mengkilap seperti cermin hitam. Lumi bisa melihat wajahnya sendiri! Hihi.", 4);
      case "lilies":
        if (!F.bloom) return;
        if (Z.p !== "R" && !F.hopped && !F.bridge) return act(hop);
        return say("Daun bunga api mengapung di atas lahar. Cuma kuat untuk yang ringan.", 4);
      case "rope":
        if (F.bridge) return say("Talinya sudah putus. Jembatannya kokoh!", 3);
        if (Z.p === "R" && F.bloom) return act(gnawRope);
        return say("Tali tebal mengikat jembatan kayu. Hanya gigi kecil yang tajam bisa memutusnya... tapi siapa yang bisa menyeberang ke sini?", 6);
      case "flower":
        if (!F.bloom) return;
        if (F.bridge && F.awake && !F.swat) return act(swat);
        return say(F.awake ? "Bunga api raksasa! Di bawah kelopaknya tergantung biji besar. Tinggi sekali..." : "Bijinya terlalu tinggi. Perlu teman yang pandai melompat... tapi dia masih tidur.", 5);
      case "pod":
        if (!F.swat) return;
        if (!F.roll) return act(roll);
        if (!F.surprise) return F.awake && (F.bridge || Z.c === "R") ? act(surprise) : say("Bijinya bergetar di batu hangat... butuh kejutan dari seseorang yang suka menerkam!", 4);
        return;
      case "warm":
        if (F.roll && !F.surprise && F.awake) return act(surprise);
        return say("Celah batu yang hangat. Uapnya harum seperti roti panggang. Apa pun yang diletakkan di sini jadi hangat.", 5);
      case "volcano":
        if (F.drink && F.surprise) return say("Gunung kecil menguap. Haaa... matanya berat sekali. Dia butuh lagu pengantar tidur.", 5);
        return say(alt("Hik! Gunung kecil cegukan. Setiap cegukan, kawahnya bersendawa asap. Kasihan!", "Gunung kecil tersenyum malu. Hik! Maaf, katanya."), 4);
    }
  }

  function hint(step, tier) {
    if (step === "wake" && F.awake) return "Biscuit sudah bangun! Ingat: seteguk air, sebuah kejutan, dan lagu yang lembut.";
    if (step === "lift" && s.carry !== "water") return tier > 0 ? "Ambil gelembung air dari kolam dulu, lalu bawa ke lubang uap besar." : undefined;
    if (step === "cool" && s.carry !== "water") return tier > 0 ? "Ambil gelembung air dari kolam dulu, lalu tiup ke sungai lahar dekat batu berbendera." : undefined;
    return undefined;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    if (goal === "biscuit") return { x: biscuit.x, y: biscuit.y };
    if (goal === "pebble") return { x: pebble.x, y: pebble.y };
    if (goal === "pod") return { x: s.pod.x, y: s.pod.z };
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    if (skill) {
      const sp = SPOT[target];
      if ((skill === "gust" && target === "ford" && s.carry !== "water") || (skill === "gust" && target === "geyser" && s.carry !== "water")) return { x: P.POOL[0], y: P.POOL[1] };
      if (dist(sp) < 30) return skill === "glow" ? ui.skillButton?.("glow") ?? ui.glowButton : ui.skillButton?.(skill) ?? { x: sp[0], y: sp[1] };
      return { x: sp[0], y: sp[1] + 4 };
    }
    const i = world.interact.find((o) => o.tag === goal);
    return i ? { x: i.x, y: i.y } : null;
  }

  function update(dt) {
    if (api.step === "done") return;
    if (!acting && pebble.scripted && Z.p === "F" && !pebble.riding && !pebble.move && api.step !== "wake") idle();
  }

  return { first: "wake", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
