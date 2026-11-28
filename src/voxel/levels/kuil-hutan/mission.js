import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { sprout, sneeze, sparkle, thunk, rumble, creak, rustle, squawk } from "./sfx.js";
import { P, PATHS, CH, BR, PIT, SHRINE, inShrine } from "./layout.js";

const STEPS = {
  intro: {
    goal: "grow:vine",
    hint: "Pintu kuil butuh tiga batu matahari. Lumi punya sihir baru: Tumbuh! Terbang dekat biji, akar, atau tunas kecil, lalu pakai Tumbuh. Tanamannya akan jadi besar sekali!",
    hint2: "Lihat akar kecil di ujung jembatan batu yang patah. Terbang ke sana, lalu pakai Tumbuh.",
  },
  vine: {
    goal: "grow:vine",
    hint: "Jembatan batu itu patah. Di ujungnya ada akar kecil yang mengantuk... kelihatannya ingin jadi besar.",
    hint2: "Terbang ke akar di ujung jembatan patah, lalu pakai Tumbuh.",
  },
  swing: {
    goal: "gust:vine",
    hint: "Sulurnya panjang, tapi cuma menggantung lesu ke jurang. Andai ada yang mengayunkannya...",
    hint2: "Hadap ke sulur yang menggantung, lalu pakai Tiup supaya sulurnya terayun ke seberang.",
  },
  stoneE: {
    goal: "stoneE",
    hint: "Jembatan daun sudah jadi! Di seberang ada batu yang bersinar seperti matahari kecil. Terlalu berat untuk sayap peri...",
    hint2: "Terbang ke batu matahari di seberang jurang, lalu tekan Aksi. Pebble akan mendorongnya ke altar.",
  },
  curtain: {
    goal: "gust:curtain",
    hint: "Kuil kecil itu tertutup tirai akar yang tebal. Tirai biasanya bisa tersibak, kan?",
    hint2: "Hadap ke tirai akar di pintu kuil kecil, lalu pakai Tiup.",
  },
  dark: {
    goal: "glow:carving",
    hint: "Di dalam kuil kecil gelap sekali. Ada gambar di dinding, tapi tidak kelihatan.",
    hint2: "Terbang masuk ke kuil kecil, lalu pakai Cahaya.",
  },
  seed: {
    goal: "grow:seed",
    hint: "Gambar di dinding bercerita: biji kecil, lalu bunga raksasa, lalu batu terangkat. Bijinya ada di dekat lubang...",
    hint2: "Terbang ke biji hijau yang bersinar di depan lubang, lalu pakai Tumbuh.",
  },
  wake: {
    goal: "grow:biscuit",
    hint: "Biscuit tidur pulas di rumput yang hangat. Kucing suka sekali bau daun tertentu...",
    hint2: "Terbang dekat Biscuit, lalu pakai Tumbuh. Daun kucing akan tumbuh dan membangunkannya.",
  },
  swat: {
    goal: "biscuit",
    hint: "Bunganya mengangkat batu tinggi sekali! Pebble tidak sampai... siapa yang suka menepuk benda yang tinggi?",
    hint2: "Tekan Aksi di dekat Biscuit. Biscuit akan melompat dan menepuk batunya jatuh.",
  },
  stoneS: {
    goal: "stoneS",
    hint: "Batunya jatuh di lantai kuil kecil! Batu yang berat butuh teman yang kuat.",
    hint2: "Tekan Aksi di batu matahari di dalam kuil kecil. Pebble akan mendorongnya.",
  },
  fan: {
    goal: "grow:fan",
    hint: "Kincir bambu di dekat air terjun tidak punya baling-baling. Cuma tongkat kosong yang bertunas...",
    hint2: "Terbang ke kincir bambu, lalu pakai Tumbuh supaya daunnya tumbuh.",
  },
  spin: {
    goal: "gust:fan",
    hint: "Daunnya lebar seperti layar perahu. Sekarang kincir itu cuma menunggu sesuatu...",
    hint2: "Hadap ke kincir daun, lalu pakai Tiup. Kincirnya akan menurunkan papan dari tebing.",
  },
  stoneW: {
    goal: "stoneW",
    hint: "Papan kayu turun membawa batu, tapi papannya memantul naik-turun! Butuh yang berat untuk menahan, dan yang kuat untuk mendorong...",
    hint2: "Tekan Aksi di batu di atas papan. Biscuit akan duduk menahan papan, lalu Pebble mendorong batunya.",
  },
  door: {
    goal: "glow:door",
    hint: "Tiga batu matahari sudah di tempatnya! Permata bulan di atas pintu masih tidur... dia suka sesuatu yang terang.",
    hint2: "Terbang ke pintu batu, lalu pakai Cahaya.",
  },
};

const BRANCH = { A: ["vine", "swing", "stoneE"], B: ["curtain", "dark", "seed", "swat", "stoneS"], C: ["fan", "spin", "stoneW"] };
const NEEDS_CAT = ["swat", "stoneW"];
const SOCKET = { W: 0, S: 1, E: 2 };

export default function pintuBatuMatahari({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, O = world.objects;
  const SW = world.byId("W"), SS = world.byId("S"), SE = world.byId("E");
  let focus = "A", acting = false, sneezing = false;
  biscuit.scripted = true;
  biscuit.mode = "sleep";
  const awake = () => s.catnip >= 1;

  const far = () => pebble.x > CH.x0 + 4;
  const dist = (x, z) => Math.hypot(lumi.x - x, lumi.y - z);
  const bridged = () => s.plank >= 1;
  const placed = () => s.stones.filter((st) => st.placed).length;
  const ready = (st) => !st.placed && (st === SW ? s.lower >= 1 && awake() : st === SS ? s.swat >= 1 : bridged());

  const done = {
    vine: () => s.vine >= 1, swing: () => s.swing >= 1, stoneE: () => SE.placed,
    curtain: () => s.part >= 1, dark: () => s.reveal >= 1, seed: () => s.flower >= 1, swat: () => s.swat >= 1, stoneS: () => SS.placed,
    fan: () => s.leaf >= 1, spin: () => s.lower >= 1, stoneW: () => SW.placed,
  };

  function next() {
    const order = [focus, ...["A", "B", "C"].filter((b) => b !== focus)];
    for (const b of order) for (const k of BRANCH[b]) if (!done[k]()) return NEEDS_CAT.includes(k) && !awake() ? "wake" : k;
    return "door";
  }

  function advance(branch, delay = 0) {
    focus = branch;
    if (delay > 0) wait(delay).then(() => api.step !== "done" && goTo(next()));
    else goTo(next());
  }

  function act(fn) {
    if (acting) return;
    acting = true;
    run(fn).finally(() => (acting = false));
  }

  function wander() {
    if (api.step === "done") return;
    const x = pebble.x;
    pebble.stops = far() ? [196, 226, 206, 220] : [x - 14, x + 14, x - 4, x + 10].map((v) => Math.min(150, Math.max(70, v)));
    pebble.scripted = false;
  }

  async function walk(x, y, speed = 52) {
    const there = x > CH.x0 + 4;
    if (there !== far()) {
      const a = far() ? [BR.f0 + 10, BR.z] : [BR.n0 + 2, BR.z], b = far() ? [BR.n0 + 2, BR.z] : [BR.f0 + 10, BR.z];
      await pebble.go({ x: a[0], y: a[1] }, { speed });
      await pebble.go({ x: b[0], y: b[1] }, { speed: 36 });
    }
    await pebble.go({ x, y }, { speed });
  }

  async function push(st, path) {
    pebble.scripted = true;
    const OFF = 7.5;
    if (st.y !== 0) {
      const y0 = st.y;
      await walk(st.x, st.z + OFF + 2);
      await tween(0.35, (k) => (st.y = y0 * (1 - k)), ease.in);
      st.y = 0;
      thunk();
    }
    for (const [tx, tz] of path) {
      const dx = tx - st.x, dz = tz - st.z, d = Math.hypot(dx, dz);
      if (d < 0.5) continue;
      const ux = dx / d, uz = dz / d, bx = st.x - ux * OFF, bz = st.z - uz * OFF;
      if (Math.hypot(pebble.x - bx, pebble.y - bz) > 1.5) await walk(bx, bz);
      let run = 0, lx = pebble.x, ly = pebble.y;
      await pebble.go({ x: tx - ux * OFF, y: tz - uz * OFF }, {
        speed: 17, anim: "push", face: Math.abs(ux) > 0.2 ? Math.sign(ux) : null,
        carry: (x, y) => {
          st.x = x + ux * OFF;
          st.z = y + uz * OFF;
          run += Math.hypot(x - lx, y - ly);
          lx = x;
          ly = y;
          st.roll = Math.sin(run * 0.9) * 0.06;
          st.yaw = Math.sin(run * 0.3) * 0.08;
        },
      });
    }
    st.roll = 0;
  }

  async function seat(st) {
    const i = SOCKET[st.id], [sx, sz] = P.SOCKETS[i], x0 = st.x, z0 = st.z;
    bloop();
    await tween(0.8, (k) => {
      st.x = x0 + (sx - x0) * k;
      st.z = z0 + (sz - z0) * k;
      st.y = 2 * k + Math.sin(k * Math.PI) * 7;
      st.yaw = k * Math.PI * 2;
    }, ease.inOut);
    st.y = 2;
    st.yaw = 0;
    st.placed = true;
    thunk();
    sparkle();
    vfx.spawn("collect-burst", sx, sz, { height: 10 });
    await tween(0.9, (k) => (s.socket[i] = k), ease.out);
  }

  async function deliver(st, path, branch) {
    lumi.flyTo({ x: Math.min(150, Math.max(70, st.x)), y: Math.max(64, st.z + 22) });
    if (st === SW) {
      say("Biscuit duduk di papan supaya tidak goyang. Pebble, dorong batunya!", 5);
      await biscuit.go({ x: 60, y: 62 }, { speed: 55 });
      await biscuit.go({ x: P.CAT_SIT[0], y: P.CAT_SIT[1] }, { speed: 40 });
      biscuit.sitting = true;
      biscuit.act?.("sit");
      await tween(0.5, (k) => (s.held = k), ease.out);
      s.wOnLift = false;
    } else say("Ayo, Pebble! Dorong batu mataharinya ke altar!", 5);
    await push(st, path);
    if (st === SW) {
      biscuit.sitting = false;
      s.held = 0;
      biscuit.go({ x: 60, y: 62 }, { speed: 45 }).then(() => api.step !== "done" && catRest());
    }
    await seat(st);
    chime();
    const n = placed();
    await walk(Math.min(150, Math.max(80, pebble.x)), 76);
    wander();
    if (n < 3) say(n === 1 ? "Satu batu matahari sudah di altar! Masih dua lagi." : "Dua batu matahari! Tinggal satu lagi.", 4);
    else say("Tiga batu matahari! Altar menyala terang!", 4);
    advance(branch, 2.6);
  }

  const growVine = () => act(async () => {
    sprout();
    await tween(0.5, (k) => (s.bulb = k), ease.out);
    await tween(2.2, (k) => (s.vine = k), ease.out);
    s.vine = 1;
    advance("A");
  });

  const swingVine = () => act(async () => {
    rustle();
    await tween(1.6, (k) => (s.swing = k), ease.inOut);
    s.swing = 1;
    thunk();
    sprout();
    await tween(1.3, (k) => (s.plank = k), ease.out);
    s.plank = 1;
    chime();
    advance("A");
  });

  const crossOnly = () => act(async () => {
    pebble.scripted = true;
    lumi.flyTo({ x: 172, y: 130 });
    say("Pebble menyeberang jembatan daun. Hati-hati, Pebble!", 4);
    await walk(BR.f0 + 14, BR.z + 8);
    wander();
  });

  const catRest = async () => {
    await biscuit.go({ x: P.CAT_REST[0], y: P.CAT_REST[1] }, { speed: 45 });
    biscuit.act?.("purr");
  };

  const wakeCat = () => act(async () => {
    sprout();
    await tween(1.4, (k) => (s.catnip = k), ease.out);
    s.catnip = 1;
    say("Hmm? Biscuit mencium bau daun kucing... dia bangun!", 4);
    await biscuit.wake?.();
    biscuit.mode = "awake";
    bloop();
    await catRest();
    advance(focus);
  });

  const swat = () => act(async () => {
    lumi.flyTo({ x: 76, y: 132 });
    say("Ayo, Biscuit! Tepuk batunya!", 4);
    await biscuit.go({ x: 60, y: 136 }, { speed: 55 });
    await biscuit.go({ x: 60, y: 118 }, { speed: 45 });
    await biscuit.go({ x: P.CAT_SWAT[0], y: P.CAT_SWAT[1] }, { speed: 40 });
    biscuit.face = -1;
    await biscuit.act?.("pounce");
    await biscuit.act?.("swat");
    const x0 = SS.x, y0 = SS.y, z0 = SS.z, [tx, tz] = P.STONE_S1;
    await tween(0.7, (k) => {
      SS.x = x0 + (tx - x0) * k;
      SS.z = z0 + (tz - z0) * k;
      SS.y = y0 * (1 - k) + Math.sin(k * Math.PI) * 5;
      SS.roll = k * 1.2;
    }, ease.in);
    SS.y = 0;
    SS.roll = 0;
    s.swat = 1;
    thunk();
    vfx.spawn("poof", tx, tz, { height: 2 });
    tween(1, (k) => (s.tilt = k * 0.25), ease.out);
    await biscuit.go({ x: 60, y: 118 }, { speed: 45 });
    await biscuit.go({ x: 60, y: 136 }, { speed: 45 });
    catRest();
    advance("B");
  });

  const partCurtain = () => act(async () => {
    rustle();
    await tween(0.5, (k) => (s.billow = k), ease.out);
    await tween(1.3, (k) => {
      s.part = k;
      s.billow = 1 - k;
    }, ease.inOut);
    s.part = 1;
    s.billow = 0;
    world.curtainBlock.off = true;
    bloop();
    advance("B");
  });

  const reveal = () => act(async () => {
    sparkle();
    await tween(1.8, (k) => (s.reveal = k), ease.inOut);
    s.reveal = 1;
    chime();
    advance("B");
  });

  const growSeed = () => act(async () => {
    sprout();
    await tween(2.8, (k) => {
      s.flower = k;
      s.petal = Math.min(1, k * 1.4);
      const h = world.flowerHead(s.flower, 0);
      SS.x = h.x;
      SS.z = h.z;
      SS.y = Math.max(-PIT.d, h.y - 0.5);
    }, ease.out);
    s.flower = 1;
    s.petal = 1;
    sparkle();
    advance("B");
  });

  const growFan = () => act(async () => {
    sprout();
    await tween(2, (k) => (s.leaf = k), ease.out);
    s.leaf = 1;
    advance("C");
  });

  const spinFan = () => act(async () => {
    rustle();
    await tween(1, (k) => (s.spin = k), ease.in);
    creak();
    await tween(3.2, (k) => (s.lower = k), ease.inOut);
    s.lower = 1;
    thunk();
    tween(2.5, (k) => (s.spin = 1 - 0.75 * k), ease.out);
    advance("C");
  });

  const finale = () => act(async () => {
    pebble.scripted = true;
    await lumi.flyTo({ x: 120, y: 62 });
    sparkle();
    await tween(1.2, (k) => (s.gem = k), ease.inOut);
    rumble(2.4);
    tween(1.2, (k) => (s.beam = k), ease.out);
    await tween(2.6, (k) => (s.door = k), ease.inOut);
    lumi.glowing = false;
    ui.setGlow(false);
    chime();
    walk(128, 72);
    await tween(3, (k) => (s.bloom = k), ease.out);
    await lumi.flyTo({ x: 112, y: 76 });
    await celebrate("Hore! Pintu Batu Matahari terbuka, dan bunga mekar di seluruh hutan!");
  });

  const doSneeze = () => {
    if (sneezing) return;
    sneezing = true;
    sneeze();
    tween(0.7, (k) => (s.sneeze = k), ease.out)
      .then(() => tween(0.12, (k) => (s.recoil = k), ease.out))
      .then(() => {
        for (let i = 0; i < 30; i++) world.fx.spark.emit(P.SNEEZE[0] + (Math.random() - 0.5) * 3, 10, P.SNEEZE[1] + 3, (Math.random() - 0.5) * 30, 6 + Math.random() * 14, 10 + Math.random() * 30, 0.5 + Math.random() * 0.4, 1.3, Math.random() < 0.7 ? 0xffd23a : 0xfff2a0);
        return tween(0.9, (k) => {
          s.sneeze = 1 - k;
          s.recoil = 1 - k;
        }, ease.inOut);
      })
      .then(() => (sneezing = false));
    say("Bunganya membesar... Ha... ha... HACHIII! Wah, serbuk sarinya beterbangan. Bunga ini cuma bersin!", 5);
  };

  const facing = (x, z, range = 72) => {
    const d = dist(x, z);
    if (d > range) return false;
    if (d < 24) return true;
    const f = lumi.face ?? { x: 1, y: 0 }, fl = Math.hypot(f.x, f.y) || 1;
    return ((x - lumi.x) * f.x + (z - lumi.y) * f.y) / (d * fl) > 0.2;
  };

  function onGust() {
    if (s.vine >= 1 && s.swing <= 0 && facing(BR.n1 + 3, BR.z)) return swingVine();
    if (s.part <= 0 && facing(60, SHRINE.z1)) return partCurtain();
    if (s.leaf >= 1 && s.lower <= 0 && facing(P.FAN[0], P.FAN[1])) return spinFan();
    if (!awake() && facing(biscuit.x, biscuit.y, 30)) return say("Bulu Biscuit berkibar... dia menggeliat, lalu tidur lagi. Zzz.");
    if (s.leaf <= 0 && facing(P.FAN[0], P.FAN[1], 50)) return say("Angin lewat di antara tongkat bambu... wiiing. Tidak ada yang bisa ditiup.");
    if (s.vine <= 0 && dist(P.VINE[0], P.VINE[1]) < 50) return say("Debu di jembatan beterbangan. Akar kecilnya masih terlalu pendek untuk ditiup.");
    if (dist(P.PARROT[0], P.PARROT[2]) < 80 && facing(P.PARROT[0], P.PARROT[2], 80)) {
      world.objects.parrot && squawk();
      return say("Kraak! Bulu burung beo jadi berantakan. Dia cemberut lucu sekali.");
    }
    if (facing(P.FALL[0], P.FALL[1] + 6, 60)) return say("Percikan air terjun terbang ke mana-mana. Pelanginya berkilau!");
    if (facing(P.SNEEZE[0], P.SNEEZE[1], 30)) return say("Bunga kuncup itu bergoyang... tapi tetap tertutup rapat.");
    if (s.part >= 1 && facing(60, SHRINE.z1, 30)) return say("Tirainya sudah tersibak. Wusss!");
  }

  function onGrow() {
    const c = [];
    if (s.vine <= 0) c.push([dist(P.VINE[0], P.VINE[1]), 46, growVine]);
    if (s.leaf <= 0) c.push([dist(P.FAN[0], P.FAN[1] + 6), 44, growFan]);
    if (s.flower <= 0) c.push([dist(P.SEED[0], P.SEED[1] + 6), 34, () => (s.reveal >= 1 ? growSeed() : say(s.part >= 1 ? "Lumi merasa ada yang ingin tumbuh di sini... tapi terlalu gelap untuk melihatnya." : "Sihir Tumbuh tidak bisa menembus tirai akar yang tebal."))]);
    c.push([dist(P.SNEEZE[0], P.SNEEZE[1]), 30, doSneeze]);
    if (!awake()) c.push([dist(biscuit.x, biscuit.y), 36, wakeCat]);
    let best = null;
    for (const e of c) if (e[0] < e[1] && (!best || e[0] < best[0])) best = e;
    if (best) return best[2]();
    if (s.vine >= 1 && dist(P.VINE[0], P.VINE[1]) < 46) return say(s.swing >= 1 ? "Daun-daun di jembatan berkilau hijau segar." : "Sulurnya sudah panjang sekali. Sekarang dia perlu diayun...");
    if (s.leaf >= 1 && dist(P.FAN[0], P.FAN[1]) < 44) return say("Daun kincirnya sudah besar dan lebar.");
    if (s.flower >= 1 && dist(P.SEED[0], P.SEED[1]) < 34) return say("Bunga raksasa itu tersenyum. Harum sekali!");
    if (dist(P.STONE_E[0], P.STONE_E[1]) < 30) return say("Rumput di sekitar batu matahari jadi tebal dan lembut.");
    say("Rumput kecil bergoyang dan tumbuh sedikit... tapi tidak terjadi apa-apa.");
  }

  function onGlow() {
    if (!lumi.glowing) return;
    if (!awake() && dist(biscuit.x, biscuit.y) < 34) return say("Cahayanya hangat sekali... Biscuit malah tidur makin nyenyak. Purrr.");
    if (placed() === 3 && dist(120, 50) < 56) return finale();
    if (s.part >= 1 && s.reveal <= 0 && inShrine(lumi.x, lumi.y)) return reveal();
    if (s.part <= 0 && dist(60, SHRINE.z1) < 40) return say("Cahayanya tidak bisa menembus tirai akar yang tebal.");
    if (dist(120, 50) < 56) return say("Permata bulan berkilau sebentar... tapi batu mataharinya belum lengkap.");
    if (s.part >= 1 && s.reveal <= 0 && dist(61, 100) < 50) return say("Terbang masuk ke dalam kuil kecil supaya cahayanya sampai ke dinding.");
  }

  function pushOrSay(st, line) {
    if (ready(st)) {
      const branch = st === SE ? "A" : st === SS ? "B" : "C";
      return act(() => deliver(st, PATHS[st.id], branch));
    }
    say(line);
  }

  function onAction(tag) {
    switch (tag) {
      case "gust": return onGust();
      case "grow": return onGrow();
      case "glow": return onGlow();
      case "vine":
        if (s.vine <= 0) return say("Akar kecil ini mengantuk. Kelihatannya dia ingin tumbuh besar.");
        if (s.swing <= 0) return say("Sulurnya menggantung ke jurang, bergoyang-goyang tertiup angin sepoi.");
        if (!far() && !SE.placed) return crossOnly();
        return say("Jembatan daunnya kuat dan empuk!");
      case "biscuit":
        if (!awake()) return say("Biscuit tidur pulas. Zzz... Hidungnya bergerak-gerak mencium bau rumput.");
        if (s.flower >= 1 && s.swat <= 0) return swat();
        if (s.lower >= 1 && !SW.placed) return pushOrSay(SW, "");
        biscuit.act?.("purr");
        return say(placed() === 3 ? "Biscuit mendengkur bangga. Purrr!" : "Biscuit mendengkur. Dia siap membantu kalau ada yang perlu ditepuk atau ditahan.");
      case "pebble": {
        const list = [SW, SS, SE].filter(ready).sort((a, b) => dist(a.x, a.z) - dist(b.x, b.z));
        if (list.length) return pushOrSay(list[0], "");
        return say(placed() === 3 ? "Pebble melompat senang! Batunya sudah lengkap." : "Pebble siap membantu! Tapi belum ada batu yang bisa didorong.");
      }
      case "stoneE":
        if (SE.placed) return say("Batu mataharinya sudah di altar. Hangat sekali!");
        return pushOrSay(SE, "Batu matahari di seberang jurang. Pebble tidak bisa terbang... dia butuh jembatan.");
      case "stoneS":
        if (SS.placed) return say("Batu mataharinya sudah di altar. Hangat sekali!");
        if (s.flower >= 1 && s.swat <= 0) return awake() ? swat() : say("Batunya di atas bunga, tinggi sekali! Pebble tidak sampai. Mungkin si kucing bisa...");
        return pushOrSay(SS, s.reveal >= 1 ? "Batunya di dasar lubang. Gambar di dinding mungkin memberi petunjuk." : "Ada sesuatu di dasar lubang... terlalu gelap dan terlalu dalam.");
      case "stoneW":
        if (SW.placed) return say("Batu mataharinya sudah di altar. Hangat sekali!");
        if (s.lower >= 1 && !awake()) return say("Papannya memantul naik-turun! Pebble tidak bisa mendorong batu di papan yang goyang. Butuh teman yang berat...");
        return pushOrSay(SW, "Batu matahari di atas papan yang tinggi. Pebble tidak bisa memanjat setinggi itu.");
      case "curtain":
        return say(s.part >= 1 ? "Tirai akarnya sudah tersibak. Ayo masuk!" : "Tirai akarnya tebal sekali. Lumi tidak bisa lewat.");
      case "carving":
        return say(s.reveal >= 1 ? "Ukirannya bercerita: biji kecil, bunga raksasa, lalu batu terangkat!" : "Gelap sekali... ada ukiran di dinding, tapi tidak kelihatan.");
      case "seed":
        if (s.flower >= 1) return say("Bunga raksasa! Kelopaknya lembut seperti bantal.");
        return say(s.reveal >= 1 ? "Biji kecil bersinar hijau. Dia ingin tumbuh!" : "Terlalu gelap untuk melihat apa pun di sini.");
      case "fan":
        if (s.leaf <= 0) return say("Kincir bambu tanpa baling-baling. Cuma tongkat kosong dengan tunas kecil.");
        if (s.lower <= 0) return say("Daunnya lebar sekali. Kincirnya diam, menunggu angin.");
        return say("Kincirnya berputar pelan. Wusss...");
      case "lift":
        return say(s.lower >= 1 ? "Papan kayunya sudah turun." : "Papan kayu tergantung tinggi di tebing. Talinya tersambung ke kincir bambu.");
      case "door": {
        const n = placed();
        if (n < 3) return say(`Pintu batu ini butuh tiga batu matahari di altar. Sekarang baru ada ${n}.`);
        if (lumi.glowing) return finale();
        return say("Permata bulannya masih redup... dia suka sesuatu yang terang.");
      }
      case "sneeze":
        return say("Bunga kuncup yang lucu. Kelihatannya hidungnya gatal.");
      case "falls":
        return say("Air terjunnya dingin dan segar! Ada pelangi di bawah tebing.");
      case "parrot":
        squawk();
        return say("Burung beo berteriak: Kraak! Batu matahari! Tiga! Kraak!");
    }
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    if (target === "pebble") return { x: pebble.x, y: pebble.y };
    if (target === "biscuit") {
      if (skill && dist(biscuit.x, biscuit.y) < 30) return ui.skillButton?.(skill) ?? { x: biscuit.x, y: biscuit.y };
      return { x: biscuit.x, y: biscuit.y };
    }
    const spot = target === "carving" ? { x: 61, y: SHRINE.z0 + 14 } : world.interact.find((o) => o.tag === target);
    if (!spot) return null;
    const near = Math.hypot(lumi.x - spot.x, lumi.y - spot.y) < 26 && (target !== "carving" || inShrine(lumi.x, lumi.y));
    if (skill && near) return ui.skillButton?.(skill) ?? ui.glowButton ?? { x: spot.x, y: spot.y };
    return { x: spot.x, y: spot.y };
  }

  function update() {
    if (acting || api.step === "done" || !lumi.glowing) return;
    if (s.part >= 1 && s.reveal <= 0 && inShrine(lumi.x, lumi.y)) reveal();
    else if (placed() === 3 && dist(120, 50) < 30) finale();
  }

  return { first: "intro", steps: STEPS, vague: true, onAction, goalPoint, update };
}
