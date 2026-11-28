import { tween, wait, ease } from "../../../game/tween.js";
import { chime } from "../../../audio/sfx.js";
import { happyBuzz, buzz, sneeze, whoosh, rustle, pop, plop, glug, creak, click, clunk, snap, squeak, purr, yawn, ribbit, note, fanfare, sparkle } from "./sfx.js";
import { SPOTS, SPOT_NAME, DANCE_ORDER, POLLEN } from "./layout.js";

const STEPS = {
  calm: {
    goal: "song:swarm",
    hint: "Bzzz! Lebah-lebah itu terbang berputar-putar, bingung dan ribut. Apa ya yang bisa membuat hati mereka tenang?",
    hint2: "Terbang dekat kawanan lebah di depan pohon sarang, lalu pakai Nyanyi.",
  },
  puff: {
    goal: "grow:dandy",
    hint: "Kincir itu butuh teman yang berat dan teman yang kecil. Si kucing masih tidur nyenyak... dan di sebelahnya ada kuncup kecil yang ingin cepat besar.",
    hint2: "Terbang ke kuncup kecil di sebelah Biscuit, lalu pakai Tumbuh.",
  },
  tickle: {
    goal: "gust:dandy",
    hint: "Bulu-bulu putih itu ringan sekali. Kalau terbang ke hidung yang sedang tidur... hihi, apa yang terjadi?",
    hint2: "Hadap ke bunga dandelion dan Biscuit, lalu pakai Tiup. Bulunya akan menggelitik hidung Biscuit!",
  },
  ride: {
    goal: "biscuit",
    hint: "Di seberang sungai ada pintu mungil di kaki kincir. Hanya teman yang paling kecil yang muat... tapi kakinya terlalu pendek untuk melompati batu sungai.",
    hint2: "Tekan Aksi di dekat Biscuit. Dia bisa menggendong Pebble melompati batu-batu sungai.",
  },
  plate: {
    goal: "plate",
    hint: "Pintu mungil itu tertutup rapat. Batu bundar di depannya seperti menunggu sesuatu yang berat dan berbulu...",
    hint2: "Terbang ke batu bundar di dekat kincir, lalu tekan Aksi supaya Biscuit duduk di atasnya.",
  },
  gnaw: {
    goal: "pebble",
    hint: "Pintunya terbuka! Di dalam kincir ada tali yang mengikat rem. Siapa yang giginya kecil tapi tajam?",
    hint2: "Tekan Aksi di dekat Pebble supaya dia masuk ke pintu mungil dan menggigit tali rem.",
  },
  spin: {
    goal: "gust:mill",
    hint: "Remnya lepas! Tapi baling-baling kincir masih diam. Dia ingin didorong sesuatu yang tidak kelihatan...",
    hint2: "Hadap ke baling-baling kincir, lalu pakai Tiup.",
  },
  pollen: {
    goal: "gust:puff",
    hint: "Gumpalan serbuk sari melayang di dekat sungai. Lihat warnanya... lalu cari bunga raksasa yang masih kuncup.",
    hint2: "Terbang ke belakang gumpalan serbuk sari, hadap ke bunga yang warnanya sama, lalu pakai Tiup.",
  },
  light: {
    goal: "glow:glory",
    hint: "Di tengah lantai sarang lebah ada bunga yang masih tidur. Bunga itu hanya mekar kalau hari sudah terang... tapi di sini teduh sekali.",
    hint2: "Terbang ke bunga ungu di tengah lantai dansa, lalu pakai Cahaya.",
  },
  watch: {
    goal: "song:glory",
    hint: "Lala si Lebah Penari sudah bangun. Kakinya bergoyang-goyang... dia menunggu sesuatu yang merdu!",
    hint2: "Terbang dekat Lala, lalu pakai Nyanyi supaya dia menari. Ingat ke mana saja dia terbang!",
  },
  dance: {
    goal: "grow:spot",
    hint: "Lala menari ke empat tempat, satu per satu. Tempat-tempat itu ingin berbunga... dengan urutan yang sama.",
    hint2: "Pakai Tumbuh di atas tanah bertanda warna, sesuai urutan tarian Lala. Lupa? Nyanyi lagi di dekat Lala.",
  },
  wax: {
    goal: "glow:tap",
    hint: "Madu sudah penuh di dalam sarang, tapi keran madunya tertutup sesuatu yang keras dan dingin. Benda itu takut hangat...",
    hint2: "Terbang ke keran madu di pohon sarang, lalu pakai Cahaya supaya lilinnya meleleh.",
  },
  lift: {
    goal: "bubble:pebble",
    hint: "Kerannya tinggi sekali di batang pohon. Ada teman kecil yang bisa memutarnya... kalau saja dia bisa melayang ke atas.",
    hint2: "Terbang ke dekat Pebble, hadap ke dia, lalu pakai Gelembung. Gelembungnya akan membawa Pebble ke keran madu.",
  },
  chute: {
    goal: "grow:gap",
    hint: "Talang kayu itu patah di tengah. Madu tidak boleh tumpah! Di bawah celahnya ada semak kecil yang hijau.",
    hint2: "Terbang ke celah talang madu, lalu pakai Tumbuh supaya daun besar menutup celahnya.",
  },
  pounce: {
    goal: "shed",
    hint: "Pot madu besar ada di rak paling tinggi di gudang. Terlalu tinggi untuk Pebble... tapi ada yang pintar melompat. Jangan sampai potnya pecah!",
    hint2: "Terbang ke rak gudang madu, lalu tekan Aksi. Pebble menyiapkan jerami, lalu Biscuit melompat dan menjatuhkan pot dengan pelan.",
  },
  roll: {
    goal: "pot",
    hint: "Potnya jatuh empuk di jerami. Sekarang pot itu harus pergi ke ujung talang madu.",
    hint2: "Tekan Aksi di dekat pot madu supaya Pebble mendorongnya ke bawah ujung talang.",
  },
  festival: {
    goal: "song:dance",
    hint: "Pot madu penuh! Semua lebah berkumpul untuk Pesta Musim Semi. Pesta butuh lagu yang paling meriah!",
    hint2: "Terbang ke lantai dansa sarang lebah, lalu pakai Nyanyi!",
  },
};

export default function tamanLebah({ world, lumi, pebble, biscuit, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points;
  s.actors = { pebble, biscuit };
  pebble.scripted = false;
  if (biscuit) {
    biscuit.scripted = true;
    biscuit.mode = "sleep";
  }
  const F = { calm: false, puff: false, awake: false, across: false, plate: false, gnaw: false, spun: false, pol: [false, false, false], lit: false, watched: false, danced: false, hive: false, wax: false, tap: false, leaf: false, pounce: false, rolled: false, filled: false };
  let busy = false, pref1 = "W", pref2 = "T", prog = 0, flip = 0, idleGlow = 0, gate = 0;

  const dist = (p) => Math.hypot(lumi.x - p[0], lumi.y - p[1]);
  const dxy = (x, y) => Math.hypot(lumi.x - x, lumi.y - y);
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
    ui.setGlow?.(false);
    ui.setSkill?.("glow", false);
  };
  const facing = (x, y, reach = 70) => {
    const dx = x - lumi.x, dz = y - lumi.y, d = Math.hypot(dx, dz);
    if (d > reach) return false;
    if (d < 12) return true;
    const f = face();
    return (dx * f.x + dz * f.y) / d > 0.2;
  };
  const wDone = () => F.pol[0] && F.pol[1] && F.pol[2];
  const dDone = () => F.danced;
  const polLeft = () => !wDone();
  const catPos = () => [biscuit.x, biscuit.y];
  const burst = (x, y, z, n, col, sp = 20) => {
    for (let i = 0; i < n; i++) world.fx.glint.emit(x, y, z, (Math.random() - 0.5) * sp, 6 + Math.random() * sp * 0.6, (Math.random() - 0.5) * sp, 0.8 + Math.random() * 0.6, 0.9 + Math.random() * 0.5, col);
  };
  const free = (x, y, stops) => {
    pebble.stops = stops ?? [x - 12, x + 10, x - 4, x + 14];
    pebble.scripted = false;
  };

  function next() {
    if (!F.calm) return "calm";
    const w = !F.puff ? "puff" : !F.awake ? "tickle" : !F.gnaw && !F.across ? "ride" : !F.gnaw && !F.plate ? "plate" : !F.gnaw ? "gnaw" : !F.spun ? "spin" : polLeft() ? "pollen" : null;
    const d = !F.lit ? "light" : !F.watched ? "watch" : !F.danced ? "dance" : null;
    if (w || d) return pref1 === "D" ? d ?? w : w ?? d;
    const t = !F.wax ? "wax" : !F.tap ? "lift" : !F.leaf ? "chute" : null;
    const p = !F.pounce ? "pounce" : !F.rolled ? "roll" : null;
    if (t || p) return pref2 === "P" ? p ?? t : t ?? p;
    return "festival";
  }

  function refresh() {
    const n = next();
    if (n !== api.step) goTo(n);
  }

  async function calmSwarm() {
    await lumi.flyTo({ x: P.SWARM[0] + 4, y: P.SWARM[1] + 22 });
    happyBuzz();
    say("Lagu Lumi lembut sekali... Lebah-lebahnya mulai tenang. Bzz... bzz...", 5);
    await tween(2, (k) => (s.calm = k), ease.inOut);
    sparkle();
    await tween(1.4, (k) => (s.queenOut = k), ease.out);
    burst(P.QUEEN[0], 24, P.QUEEN[1], 12, 0xffe070);
    chime();
    F.calm = true;
    say("Ratu Lebah: Terima kasih, Lumi! Pesta Musim Semi hampir tiba, tapi sarang kami kosong. Kincir serbuk sari macet, dan Lala si Lebah Penari belum bangun. Tanpa serbuk sari dan tarian, tidak ada madu!", 10);
    await wait(3.5);
    refresh();
  }

  async function growDandy() {
    await lumi.flyTo({ x: P.DANDY[0] + 10, y: P.DANDY[1] + 10 });
    rustle();
    await tween(0.5, (k) => (s.bud = 1 - k), ease.in);
    await tween(1.2, (k) => (s.dandy = k), ease.bounce);
    plop();
    burst(P.DANDY[0], 18, P.DANDY[1], 10, 0xffffff);
    F.puff = true;
    pref1 = "W";
    say("Kuncupnya tumbuh jadi bunga dandelion yang tinggi! Bulunya halus dan ringan sekali.", 5);
    await wait(1.2);
    refresh();
  }

  async function tickle() {
    const [bx, bz] = catPos(), sx = P.DANDY[0], sy = world.state.dandy * 17 + 2, sz = P.DANDY[1];
    whoosh();
    for (let i = 0; i < 16; i++) {
      const vx = (bx - sx) * (0.9 + Math.random() * 0.4), vz = (bz - sz) * (0.9 + Math.random() * 0.4);
      world.fx.glint.emit(sx + (Math.random() - 0.5) * 6, sy + (Math.random() - 0.5) * 6, sz + (Math.random() - 0.5) * 4, vx, -6 + Math.random() * 10, vz, 0.9, 1.1, 0xffffff);
    }
    await tween(0.8, (k) => (s.fluff = 1 - k), ease.out);
    await wait(0.5);
    sneeze();
    say("Hatchi! Biscuit bersin dan terbangun!", 4);
    await (biscuit.wake?.() ?? wait(1.2));
    biscuit.mode = "awake";
    yawn();
    F.awake = true;
    await biscuit.go({ x: P.BASKET[0] + 16, y: P.BASKET[1] - 8 }, { speed: 40 });
    biscuit.act?.("stretch");
    say("Meong! Biscuit meregangkan badannya. Dia siap membantu!", 5);
    await wait(1.4);
    refresh();
  }

  async function ride() {
    pebble.scripted = true;
    say("Ayo, Pebble! Naik ke punggung Biscuit!", 4);
    const B = P.NEAR_BANK;
    await Promise.all([biscuit.go({ x: B[0], y: B[1] }, { speed: 60 }), pebble.go({ x: B[0] - 8, y: B[1] + 4 }, { speed: 60 })]);
    await pebble.go({ x: B[0], y: B[1] }, { hop: 6 });
    pebble.riding = biscuit;
    squeak();
    purr();
    for (const [x, z] of P.STONES) {
      await biscuit.go({ x, y: z }, { hop: 7 });
      plop();
      world.fx.dust.emit(x, 1, z, 0, 10, 4, 0.8, 0.6, 0x9ae0f0);
    }
    await biscuit.go({ x: P.FAR_BANK[0], y: P.FAR_BANK[1] }, { hop: 6 });
    F.across = true;
    pref1 = "W";
    say("Hup, hup, hup! Biscuit melompati batu sungai sambil menggendong Pebble.", 5);
    await wait(1);
    refresh();
  }

  async function sitPlate() {
    const [px, pz] = P.PLATE;
    await lumi.flyTo({ x: px - 14, y: pz + 14 });
    await biscuit.go({ x: px, y: pz }, { speed: 40 });
    pebble.x = px;
    pebble.y = pz;
    pebble.riding = null;
    await pebble.go({ x: px + 9, y: pz - 5 }, { hop: 5 });
    biscuit.sitting = true;
    biscuit.act?.("sit");
    clunk();
    await tween(0.6, (k) => (s.plate = k), ease.out);
    creak();
    await tween(1.1, (k) => (s.hatch = k), ease.inOut);
    click();
    F.plate = true;
    say("Biscuit berat dan hangat. Dia duduk di batu bundar... klik! Pintu mungil di kaki kincir terbuka!", 6);
    await wait(1.4);
    refresh();
  }

  async function gnaw() {
    const [hx, hz] = P.HATCH;
    pebble.scripted = true;
    say("Pebble, masuk ke pintu mungil itu!", 3);
    await pebble.go({ x: hx, y: hz + 5 }, { speed: 45 });
    await pebble.go({ x: hx, y: hz - 2 }, { speed: 18 });
    for (let i = 0; i < 3; i++) {
      rustle();
      await wait(0.35);
    }
    snap();
    await tween(0.5, (k) => (s.rope = 1 - k), ease.in);
    clunk();
    await tween(0.8, (k) => (s.brake = k), ease.bounce);
    s.millKick = 1.2;
    F.gnaw = true;
    say("Krek-krek-krek... Tes! Pebble menggigit tali rem sampai putus. Remnya lepas!", 6);
    await pebble.go({ x: hx, y: hz + 6 }, { speed: 30 });
    squeak();
    biscuit.sitting = false;
    tween(0.6, (k) => (s.plate = 1 - k), ease.out);
    await biscuit.go({ x: hx - 2, y: hz + 9 }, { speed: 40 });
    await pebble.go({ x: biscuit.x, y: biscuit.y }, { hop: 6 });
    pebble.riding = biscuit;
    await biscuit.go({ x: P.FAR_BANK[0], y: P.FAR_BANK[1] }, { speed: 45 });
    for (let i = P.STONES.length - 1; i >= 0; i--) {
      await biscuit.go({ x: P.STONES[i][0], y: P.STONES[i][1] }, { hop: 7 });
      plop();
    }
    const B = P.NEAR_BANK;
    await biscuit.go({ x: B[0], y: B[1] }, { hop: 6 });
    pebble.x = B[0];
    pebble.y = B[1];
    pebble.riding = null;
    await pebble.go({ x: B[0] - 8, y: B[1] + 6 }, { hop: 5 });
    pebble.go({ x: 150, y: 100 }, { speed: 45 }).then(() => !busy && api.step !== "done" && !pebble.riding && free(150, 100));
    biscuit.go({ x: 164, y: 108 }, { speed: 40 }).then(() => biscuit.act?.("purr"));
    await wait(0.6);
    refresh();
  }

  async function spinMill() {
    const H = P.HUB;
    await lumi.flyTo({ x: H[0] - 20, y: H[2] + 26 });
    creak();
    whoosh(0.12);
    s.millTarget = 3.2;
    F.spun = true;
    say("Wusss! Kincir serbuk sari berputar lagi!", 4);
    await wait(1.4);
    sparkle();
    for (let i = 0; i < 3; i++) {
      const p = s.puffs[i], [hx, hz] = POLLEN[i].home, ox = H[0], oy = H[1], oz = H[2] + 2;
      pop();
      tween(1.8, (k) => {
        p.x = ox + (hx - ox) * k;
        p.z = oz + (hz - oz) * k;
        p.y = oy + (16 - oy) * k + Math.sin(k * Math.PI) * 14;
        p.s = Math.min(1, k * 2);
      }, ease.inOut);
      await wait(0.5);
    }
    await wait(1.4);
    say("Puff, puff, puff! Tiga gumpalan serbuk sari terbang keluar: merah muda, kuning, dan biru!", 6);
    await wait(1);
    refresh();
  }

  async function sendPuff(i) {
    const p = s.puffs[i], f = face();
    let best = -1, bd = 0.7;
    for (let j = 0; j < 3; j++) {
      if (F.pol[j]) continue;
      const fx = POLLEN[j].flower[0] - p.x, fz = POLLEN[j].flower[1] - p.z, d = Math.hypot(fx, fz) || 1;
      const dot = (fx * f.x + fz * f.y) / d;
      if (d < 190 && dot > bd) {
        bd = dot;
        best = j;
      }
    }
    whoosh();
    pref1 = "W";
    const ox = p.x, oy = p.y, oz = p.z;
    if (best < 0) {
      const tx = ox + f.x * 36, tz = oz + f.y * 36;
      await tween(1.1, (k) => {
        p.x = ox + (tx - ox) * k;
        p.z = oz + (tz - oz) * k;
      }, ease.out);
      say("Serbuk sarinya melayang... tapi tidak ada bunga di arah itu. Dia pulang lagi ke dekat sungai.", 5);
      const [hx, hz] = POLLEN[i].home, x1 = p.x, z1 = p.z;
      await tween(1.6, (k) => {
        p.x = x1 + (hx - x1) * k;
        p.z = z1 + (hz - z1) * k;
      }, ease.inOut);
      return;
    }
    const fl = POLLEN[best].flower, ty = world.flowerTop[best] + 6;
    await tween(1.5, (k) => {
      p.x = ox + (fl[0] - ox) * k;
      p.z = oz + (fl[1] - oz) * k;
      p.y = oy + (ty - oy) * k + Math.sin(k * Math.PI) * 10;
    }, ease.inOut);
    if (best === i) {
      p.done = true;
      p.s = 0;
      F.pol[i] = true;
      sparkle();
      burst(fl[0], ty, fl[1], 16, POLLEN[i].col, 30);
      await tween(1.2, (k) => (s.pf[i] = k), ease.bounce);
      chime();
      happyBuzz();
      world.refreshBees();
      const left = POLLEN.filter((q, j) => !F.pol[j]).map((q) => q.name);
      say(left.length ? `Bunga ${POLLEN[i].name} raksasa mekar! Lebah-lebah datang. Masih ada serbuk sari ${left.join(" dan ")}.` : `Bunga ${POLLEN[i].name} mekar! Ketiga bunga raksasa sudah mekar dan penuh sari bunga!`, 6);
      await wait(1.2);
      if (wDone()) {
        await tween(1, (k) => (s.honey = Math.max(s.honey, 0.12 + 0.35 * k)));
        if (dDone()) await hiveFull();
      }
      refresh();
      return;
    }
    s.shake[best] = 1;
    sneeze();
    say(`Hatchi! Bunga ${POLLEN[best].name} bersin. Dia tidak mau serbuk sari ${POLLEN[i].name}! Warnanya harus sama.`, 6);
    const [hx, hz] = POLLEN[i].home, x1 = p.x, y1 = p.y, z1 = p.z;
    await tween(1.6, (k) => {
      p.x = x1 + (hx - x1) * k;
      p.z = z1 + (hz - z1) * k;
      p.y = y1 + (16 - y1) * k + Math.sin(k * Math.PI) * 8;
    }, ease.inOut);
  }

  async function openGlory() {
    await lumi.flyTo({ x: P.DANCE[0] + 10, y: P.DANCE[1] + 12 });
    sparkle();
    await tween(1.4, (k) => (s.glory = k), ease.out);
    chime();
    const d = s.dancer, y0 = P.GLORY_Y + 4;
    d.x = P.DANCE[0];
    d.z = P.DANCE[1];
    await tween(1.2, (k) => {
      d.on = k;
      d.y = y0 + k * 8;
    }, ease.out);
    burst(P.DANCE[0], P.GLORY_Y + 10, P.DANCE[1], 12, 0xb88aff);
    yawn();
    glowOff();
    F.lit = true;
    pref1 = "D";
    say("Bunga pagi mekar kena cahaya Lumi! Lala si Lebah Penari bangun. Hoaam... selamat pagi!", 6);
    await wait(1.4);
    refresh();
  }

  async function danceShow() {
    const d = s.dancer, cx = P.DANCE[0], cz = P.DANCE[1], cy = P.GLORY_Y + 12;
    await lumi.flyTo({ x: cx, y: cz + 34 });
    say("Lala menari mengikuti lagu Lumi! Lihat baik-baik ke mana dia terbang...", 5);
    pref1 = "D";
    await wait(1);
    for (const i of DANCE_ORDER) {
      const [x, z] = SPOTS[i], x0 = d.x, y0 = d.y, z0 = d.z;
      d.yaw = Math.atan2(-(z - z0), x - x0);
      await tween(0.9, (k) => {
        d.x = x0 + (x - x0) * k;
        d.z = z0 + (z - z0) * k;
        d.y = y0 + (9 - y0) * k + Math.sin(k * Math.PI) * 6;
      }, ease.inOut);
      s.ring[i] = 1.4;
      note(i);
      burst(x, 4, z, 8, [0xff8ac0, 0xffd84a, 0xb88aff, 0xff9a4a, 0xfff6ea][i]);
      await tween(1.1, (k) => (d.waggle = Math.sin(k * Math.PI)), ease.linear);
    }
    const x0 = d.x, y0 = d.y, z0 = d.z;
    await tween(1, (k) => {
      d.x = x0 + (cx - x0) * k;
      d.z = z0 + (cz - z0) * k;
      d.y = y0 + (cy - y0) * k;
    }, ease.inOut);
    d.yaw = -Math.PI / 2;
    if (!F.watched) {
      F.watched = true;
      prog = 0;
      say("Bzz-bzz! Itu tarianku! Sekarang tumbuhkan bunga di tempat-tempat yang kukunjungi, dengan urutan yang sama!", 7);
      await wait(1.2);
      refresh();
    } else say("Bzz! Tarian Lala selesai. Ayo, tumbuhkan bunganya!", 4);
  }

  function danceGrow(i) {
    if (s.sprout[i] > 0.5) return say(`Bunga ${SPOT_NAME[i]} sudah tumbuh. Lala mengangguk.`, 3);
    pref1 = "D";
    if (DANCE_ORDER[prog] === i) {
      prog++;
      note(i);
      s.ring[i] = 1.2;
      tween(0.7, (k) => (s.sprout[i] = k), ease.bounce);
      burst(SPOTS[i][0], 6, SPOTS[i][1], 8, 0x9ade70);
      if (prog >= DANCE_ORDER.length) return go(danceWin);
      return say(alt(`Bunga ${SPOT_NAME[i]} tumbuh! Lala mengangguk senang.`, `Bagus! Bunga ${SPOT_NAME[i]} mekar. Bzz!`), 3);
    }
    prog = 0;
    buzz(0.04);
    tween(0.5, (k) => (s.sprout[i] = Math.sin(k * Math.PI) * 0.6), ease.linear);
    for (let j = 0; j < 5; j++) if (s.sprout[j] > 0.5) {
      const from = s.sprout[j];
      tween(0.8, (k) => (s.sprout[j] = from * (1 - k)), ease.in);
    }
    say("Bzz? Lala menggeleng. Urutannya belum sama dengan tariannya, jadi bunganya kuncup lagi. Coba lagi, atau nyanyi supaya Lala menari lagi!", 7);
  }

  async function danceWin() {
    await wait(0.8);
    const d = s.dancer;
    happyBuzz();
    for (let n = 0; n < 4; n++) {
      s.ring[DANCE_ORDER[n]] = 1.4;
      note(DANCE_ORDER[n]);
      await wait(0.25);
    }
    await tween(1.6, (k) => (d.waggle = Math.sin(k * Math.PI * 3) * 0.8), ease.linear);
    d.waggle = 0;
    chime();
    F.danced = true;
    world.refreshBees();
    say("Hore! Bunga-bunga mekar sama seperti tarian Lala! Lebah-lebah datang mengumpulkan sari bunga.", 6);
    await tween(1, (k) => (s.honey = Math.max(s.honey, 0.12 + 0.35 * k)));
    await wait(1);
    if (wDone()) await hiveFull();
    refresh();
  }

  async function hiveFull() {
    await lumi.flyTo({ x: P.QUEEN[0] + 12, y: P.QUEEN[1] + 22 });
    glug();
    await tween(2, (k) => (s.honey = 0.47 + 0.43 * k), ease.inOut);
    chime();
    burst(P.HIVE[0], 24, P.HIVE[1] + 4, 16, 0xffd060, 26);
    F.hive = true;
    say(F.wax ? "Ratu Lebah: Sarang kita penuh madu! Lilin di keran sudah meleleh, tapi kerannya tinggi sekali... Dan pot madu besar masih di rak gudang." : "Ratu Lebah: Sarang kita penuh madu! Tapi keran madunya macet, dan pot madu besar masih di rak paling atas di gudang.", 9);
    await wait(2.4);
  }

  async function meltWax() {
    await lumi.flyTo({ x: P.TAP[0] + 4, y: P.TAP[1] + 12 });
    for (let i = 0; i < 20; i++) {
      await wait(0.08);
      s.wax = 1 - i / 20;
      if (i % 3 === 0) world.fx.dust.emit(P.TAP[0], P.TAP_H, P.TAP[1] + 2, (Math.random() - 0.5) * 4, 0, 2, 0.7, 1.4, 0xfff0c0);
    }
    s.wax = 0;
    plop();
    glowOff();
    F.wax = true;
    pref2 = "T";
    say(F.hive ? "Lilinnya meleleh kena cahaya hangat Lumi! Kerannya bisa diputar sekarang... tapi tinggi sekali." : "Lilinnya meleleh kena cahaya hangat! Tapi sarangnya belum penuh madu.", 6);
    await wait(1.2);
    refresh();
  }

  async function liftPebble() {
    const c = s.carrier, b = s.bub;
    const ok = F.hive && !F.tap;
    pebble.scripted = true;
    c.x = pebble.x;
    c.y = pebble.y;
    c.height = 0;
    c.backHeight = 0;
    pebble.riding = c;
    b.x = c.x;
    b.z = c.y;
    b.y = 5;
    b.s = 7;
    pop();
    await tween(0.5, (k) => (b.on = k), ease.out);
    squeak();
    const follow = () => {
      b.x = c.x;
      b.y = c.height + 5;
      b.z = c.y;
    };
    if (!ok) {
      say(F.tap ? "Pebble melayang-layang di dalam gelembung. Wiii! Kerannya sudah terbuka." : "Pebble melayang-layang... wiii! Tapi sarangnya belum penuh madu. Nanti saja, ya!", 5);
      await tween(1.4, (k) => { c.height = Math.sin(k * Math.PI) * 14; follow(); }, ease.inOut);
      pop();
      b.on = 0;
      pebble.riding = null;
      free(pebble.x, pebble.y);
      return;
    }
    pref2 = "T";
    say("Pebble masuk ke dalam gelembung dan melayang ke keran madu!", 4);
    await lumi.flyTo({ x: P.TAP[0] + 12, y: P.TAP[1] + 18 });
    const x0 = c.x, y0 = c.y, lx = P.TAP[0] - 4, ly = P.TAP[1] + 1, lh = P.TAP_H - 1;
    await tween(2.6, (k) => {
      c.x = x0 + (lx - x0) * k;
      c.y = y0 + (ly - y0) * k;
      c.height = lh * ease.inOut(k) + Math.sin(k * Math.PI) * 6;
      follow();
    }, ease.linear);
    pop();
    await tween(0.25, (k) => (b.on = 1 - k), ease.in);
    if (F.wax) {
      click();
      await tween(1, (k) => (s.tap = k), ease.inOut);
      glug();
      s.flow = 1;
      F.tap = true;
      say(F.leaf ? "Pebble memutar keran madu! Madunya mengalir di talang... glug, glug!" : "Pebble memutar keran madu! Madunya mengalir... eh, madunya menetes di tengah talang!", 6);
    } else {
      clunk();
      say("Pebble mendorong kerannya kuat-kuat... macet! Kerannya tertutup lilin yang keras.", 5);
    }
    await wait(1.4);
    pop();
    await tween(0.4, (k) => (b.on = k), ease.out);
    const x1 = c.x, y1 = c.y, h1 = c.height, tx = P.TAP[0] - 6, ty = P.TAP[1] + 12;
    await tween(2, (k) => {
      c.x = x1 + (tx - x1) * k;
      c.y = y1 + (ty - y1) * k;
      c.height = h1 * (1 - k);
      follow();
    }, ease.inOut);
    pop();
    b.on = 0;
    pebble.x = c.x;
    pebble.y = c.y;
    pebble.riding = null;
    await pebble.go({ x: tx - 6, y: ty + 18 }, { speed: 40 });
    free(tx - 6, ty + 18);
    await checkFill();
    refresh();
  }

  async function growLeaf() {
    await lumi.flyTo({ x: P.GAP[0] + 8, y: P.GAP[1] + 14 });
    rustle();
    await tween(1.3, (k) => (s.leaf = k), ease.bounce);
    burst(P.GAP[0], 18, P.GAP[1], 10, 0x9ade70);
    chime();
    F.leaf = true;
    pref2 = "T";
    world.refreshBees();
    say(F.tap ? "Daun besar tumbuh dan menutup celah talang! Madunya mengalir terus sampai ujung." : "Daun besar tumbuh dan menutup celah talang. Talang madunya utuh lagi!", 6);
    await wait(1.2);
    await checkFill();
    refresh();
  }

  async function pounce() {
    pref2 = "P";
    pebble.scripted = true;
    biscuit.scripted = true;
    await lumi.flyTo({ x: P.SHELF[0] + 26, y: P.SHELF[1] + 34 });
    say("Pebble, siapkan jerami! Biscuit, ayo melompat!", 4);
    const [h0x, h0z] = P.HAY0, [h1x, h1z] = P.HAY1;
    await Promise.all([pebble.go({ x: h0x + 8, y: h0z }, { speed: 60 }), biscuit.go({ x: 56, y: 56 }, { speed: 55 })]);
    rustle();
    await pebble.go({ x: h1x + 8, y: h1z }, { speed: 16, anim: "push", face: -1, carry: (x, y) => { s.hay.x = x - 8; s.hay.z = y; } });
    squeak();
    const hop = async (x, y, h0, h1) => {
      await Promise.all([biscuit.go({ x, y }, { hop: 7 }), tween(0.55, (k) => (biscuit.height = h0 + (h1 - h0) * k), ease.inOut)]);
    };
    await hop(P.CRATE[0], P.CRATE[1] + 1, 0, 7);
    await hop(P.CRATE[0] - 7, P.CRATE[1] - 4, 7, 13);
    await hop(P.SHELF[0] + 5, P.SHELF[1] + 2, 13, P.SHELF_H + 1);
    biscuit.face = -1;
    await (biscuit.act?.("swat") ?? wait(0.6));
    const pt = s.pot, x0 = pt.x, y0 = pt.y, z0 = pt.z, tx = h1x, tz = h1z - 1, ty = 3.5;
    whoosh(0.05);
    await tween(0.9, (k) => {
      pt.x = x0 + (tx - x0) * k;
      pt.z = z0 + (tz - z0) * k;
      pt.y = y0 + (ty - y0) * k * k + Math.sin(k * Math.PI) * 4;
      pt.rz = Math.sin(k * Math.PI) * 0.5;
    }, ease.linear);
    pt.rz = 0;
    s.hay.squash = 1;
    s.potWhere = "hay";
    plop();
    burst(tx, 6, tz, 10, 0xf4d878);
    say("Biscuit menyenggol pot madu dengan pelan... pluk! Potnya jatuh empuk di jerami. Tidak pecah!", 6);
    await hop(P.CRATE[0] - 7, P.CRATE[1] - 4, P.SHELF_H + 1, 13);
    await hop(P.CRATE[0], P.CRATE[1] + 1, 13, 7);
    await hop(P.CRATE[0] + 8, P.CRATE[1] + 12, 7, 0);
    biscuit.height = 0;
    F.pounce = true;
    biscuit.go({ x: 76, y: 76 }, { speed: 40 }).then(() => biscuit.act?.("purr"));
    pebble.go({ x: h1x + 8, y: h1z + 6 }, { speed: 30 }).then(() => !busy && api.step !== "done" && !pebble.riding && free(h1x + 8, h1z + 6, [h1x + 4, h1x + 14, h1x + 8, h1x + 18]));
    await wait(1);
    refresh();
  }

  async function rollPot() {
    pref2 = "P";
    pebble.scripted = true;
    const pt = s.pot;
    await lumi.flyTo({ x: pt.x + 16, y: pt.z + 18 });
    say("Ayo, Pebble! Dorong potnya ke ujung talang!", 4);
    await pebble.go({ x: pt.x - 7, y: pt.z }, { speed: 55 });
    await tween(0.4, (k) => (pt.y = 3.5 * (1 - k)), ease.in);
    plop();
    const push = (x, y) => pebble.go({ x, y }, { speed: 16, anim: "push", face: 1, carry: (px, py) => { pt.x = px + 7; pt.z = py; } });
    await push(33, 57);
    await push(P.STAND[0] - 7, P.STAND[1]);
    pt.x = P.STAND[0];
    pt.z = P.STAND[1];
    pt.y = 1;
    s.potWhere = "stand";
    clunk();
    F.rolled = true;
    world.refreshBees();
    squeak();
    say("Pebble mendorong pot madu sampai ke bawah ujung talang. Hebat!", 5);
    await pebble.go({ x: P.STAND[0] - 10, y: P.STAND[1] + 10 }, { speed: 40 });
    free(P.STAND[0] - 10, P.STAND[1] + 10);
    await wait(0.8);
    await checkFill();
    refresh();
  }

  async function checkFill() {
    if (!(F.tap && F.leaf && F.rolled) || F.filled) return;
    await lumi.flyTo({ x: P.STAND[0] + 16, y: P.STAND[1] + 16 });
    say("Madu mengalir ke dalam pot... glug, glug, glug!", 5);
    s.flow = 1;
    s.front = Math.max(s.front, 60);
    glug();
    await tween(3.5, (k) => (s.fill = Math.max(s.fill, k)), ease.inOut);
    glug();
    chime();
    burst(P.STAND[0], 14, P.STAND[1], 14, 0xffc23a, 24);
    F.filled = true;
    world.refreshBees();
    say("Ratu Lebah: Pot madunya penuh! Sekarang... Pesta Musim Semi! Ayo semua berkumpul di lantai dansa!", 7);
    biscuit.go({ x: P.DANCE[0] - 40, y: P.DANCE[1] + 30 }, { speed: 45 });
    await wait(1.6);
  }

  async function finale() {
    await lumi.flyTo({ x: P.DANCE[0], y: P.DANCE[1] + 24 });
    fanfare();
    happyBuzz();
    pebble.scripted = true;
    pebble.go({ x: P.DANCE[0] + 30, y: P.DANCE[1] + 34 }, { speed: 50 });
    const d = s.dancer;
    s.millTarget = 5.5;
    await tween(3.4, (k) => {
      s.fest = k;
      d.waggle = 0.6 * Math.abs(Math.sin(k * 9));
      for (let i = 0; i < 5; i++) s.sprout[i] = Math.max(s.sprout[i], Math.min(1, k * 1.6 - i * 0.1));
      for (let i = 0; i < 3; i++) s.pf[i] = 1;
      if (Math.random() < 0.08) s.ring[Math.floor(Math.random() * 5)] = 1.3;
    }, ease.inOut);
    for (let i = 0; i < 5; i++) note(i, i * 0.12);
    biscuit.act?.("purr");
    pebble.go({ x: pebble.x, y: pebble.y }, { hop: 8 });
    await celebrate("Hore! Taman Lebah mekar penuh warna, pot madu penuh, dan semua lebah menari di Pesta Musim Semi!");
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
    return best;
  }

  function gustTargets() {
    const L = [
      { id: "dandy", x: P.DANDY[0], z: P.DANDY[1], reach: 55 },
      { id: "mill", x: P.HUB[0], z: P.HUB[2], reach: 85 },
      { id: "skeps", x: P.SKEPS[0], z: P.SKEPS[1], reach: 45 },
      { id: "sunflower", x: P.SUNFLOWER[0], z: P.SUNFLOWER[1], reach: 40 },
      { id: "tock", x: P.TOCK[0], z: P.TOCK[1], reach: 30 },
      { id: "glory", x: P.DANCE[0], z: P.DANCE[1], reach: 40 },
      { id: "frog", x: P.FROG[0], z: P.FROG[1], reach: 40 },
      { id: "tap", x: P.TAP[0], z: P.TAP[1], reach: 40 },
    ];
    if (!F.calm) L.push({ id: "swarm", x: P.SWARM[0], z: P.SWARM[1], reach: 70 });
    if (biscuit && !F.awake) L.push({ id: "biscuit", x: biscuit.x, z: biscuit.y, reach: 50 });
    if (pebble.x > -100) L.push({ id: "pebble", x: pebble.x, z: pebble.y, reach: 26 });
    for (let i = 0; i < 3; i++) {
      const p = s.puffs[i];
      if (p.s > 0.5 && !p.done) L.push({ id: "puff", i, x: p.x, z: p.z, reach: 60 });
      L.push({ id: "flower", i, x: POLLEN[i].flower[0], z: POLLEN[i].flower[1], reach: 40 });
    }
    return L;
  }

  function gust() {
    const t = aim(gustTargets());
    if (!t) return;
    if (!F.calm && t.id !== "swarm" && t.id !== "tock" && t.id !== "pebble") return gated();
    switch (t.id) {
      case "swarm":
        return say("Bzzz! Lebah-lebahnya makin pusing berputar-putar! Angin bukan yang mereka butuhkan.", 5);
      case "dandy":
      case "biscuit":
        if (F.puff && !F.awake && s.fluff > 0.5 && (t.id === "biscuit" || dxy(biscuit.x, biscuit.y) < 70)) return go(tickle);
        if (!F.awake) return say(t.id === "biscuit" ? "Bulu Biscuit berkibar... dia menggaruk telinga, lalu tidur lagi. Zzz." : "Kuncup kecil itu bergoyang... tapi dia masih terlalu kecil.", 4);
        return say(t.id === "biscuit" ? "Bulu Biscuit berkibar-kibar. Meong! Dia mengejar angin. Hihi." : "Tangkai dandelion bergoyang-goyang.", 3);
      case "mill":
        if (!F.gnaw) return say("Kincirnya berderit... krek! Tapi ada rem kayu yang menahan baling-balingnya.", 5);
        if (!F.spun) return go(spinMill);
        return say("Kincir serbuk sari berputar makin kencang. Wusss!", 3);
      case "puff":
        return go(() => sendPuff(t.i));
      case "flower":
        if (F.pol[t.i]) return say(`Bunga ${POLLEN[t.i].name} bergoyang riang. Lebah-lebah berpegangan erat!`, 3);
        return say(`Kuncup ${POLLEN[t.i].name} bergoyang... dia menunggu sesuatu yang warnanya sama.`, 4);
      case "skeps":
        return say("Bzz! Beberapa lebah keluar dari rumah jerami, melihat-lihat, lalu masuk lagi.", 4);
      case "sunflower":
        return say("Daun bunga matahari melambai-lambai. Halo!", 3);
      case "tock":
        return say("Hu-huu! Bulu Tock berantakan! Hihi.", 3);
      case "pebble":
        return say("Kumis Pebble bergoyang-goyang. Ciit! Geli!", 3);
      case "glory":
        if (!F.lit) return say("Bunga ungu bergoyang, tapi tetap kuncup. Dia butuh sesuatu yang lain.", 4);
        return say("Lala terbang berputar-putar kena angin. Wiii! Bzz!", 3);
      case "frog":
        ribbit();
        return say("Kwok! Daun teratai berputar pelan di sungai.", 3);
      case "tap":
        return say(F.wax ? "Wusss! Angin tidak bisa memutar keran." : "Lilin di keran tetap keras dan dingin. Brr!", 4);
    }
  }

  function song() {
    if (!F.calm) {
      if (dist(P.SWARM) < 75) return go(calmSwarm);
      return say("Lagunya merdu... tapi kawanan lebah yang bingung ada di depan pohon sarang.", 4);
    }
    if (api.step === "festival" && dist(P.DANCE) < 80) return go(finale);
    if (F.lit && !F.danced && (dist(P.DANCE) < 60 || dxy(s.dancer.x, s.dancer.z) < 40)) return go(danceShow);
    if (biscuit && !F.awake && dxy(biscuit.x, biscuit.y) < 45) {
      purr();
      return say("Lagu Lumi seperti lagu nina bobo... Biscuit tidur makin nyenyak. Purrr.", 4);
    }
    if (dist(P.FROG) < 60) {
      ribbit();
      return say("Kwok! Kwok! Katak ikut bernyanyi. Suaranya lucu sekali!", 4);
    }
    if (dist(P.SKEPS) < 45) {
      buzz();
      return say("Bzz-bzz! Lebah di rumah jerami ikut bersenandung.", 3);
    }
    if (!F.lit && dist(P.DANCE) < 55) return say("Bunga ungu bergoyang mendengar lagu... tapi masih kuncup. Di sini teduh sekali.", 5);
    if (F.danced && dist(P.DANCE) < 60 && api.step !== "festival") return say("Lala berputar senang. Pestanya nanti, kalau pot madu sudah penuh!", 4);
    if (dist(P.QUEEN) < 45) return say("Ratu Lebah ikut bersenandung. Hmmm-hmmm!", 3);
  }

  function glow() {
    if (!lumi.glowing) return;
    if (!F.calm) {
      if (dist(P.SWARM) < 60) return say("Lebah-lebahnya silau dan tambah bingung! Bzz-bzz!", 4);
      return gated();
    }
    if (!F.lit && dist(P.DANCE) < 38) return go(openGlory);
    if (!F.wax && dist(P.TAP) < 36) return go(meltWax);
    if (biscuit && !F.awake && dxy(biscuit.x, biscuit.y) < 36) return say("Cahayanya hangat... Biscuit malah tidur makin nyenyak. Purrr.", 4);
    if (dist(P.SUNFLOWER) < 40) return say("Bunga matahari menoleh mengikuti cahaya Lumi! Hihi, dia pikir Lumi matahari kecil.", 5);
    for (let i = 0; i < 3; i++) if (!F.pol[i] && dist(POLLEN[i].flower) < 30) return say("Kuncup raksasa itu berkilau, tapi tetap tertutup. Dia butuh serbuk sari.", 4);
    if (dist(P.HIVE) < 34) return say("Sarang madu berkilau keemasan kena cahaya Lumi.", 3);
  }

  function nearestSpot(max = 21) {
    let best = -1, bd = max;
    for (let i = 0; i < 5; i++) {
      const d = dist(SPOTS[i]);
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }

  function grow() {
    if (!F.calm) return gated();
    if (!F.puff && dist(P.DANDY) < 32) return go(growDandy);
    if (!F.leaf && dist(P.GAP) < 30) return go(growLeaf);
    const sp = nearestSpot();
    if (sp >= 0) {
      if (F.danced) return say("Bunga-bunga di lantai dansa sudah mekar semua.", 3);
      if (F.watched) return danceGrow(sp);
      tween(0.9, (k) => (s.sprout[sp] = Math.sin(k * Math.PI) * 0.7), ease.linear);
      return say("Bunga kecil muncul... lalu kuncup lagi. Sepertinya tanah ini menunggu sebuah tarian.", 5);
    }
    for (let i = 0; i < 3; i++) if (!F.pol[i] && dist(POLLEN[i].flower) < 32) {
      s.shake[i] = 0.6;
      return say("Batangnya tumbuh sedikit... tapi kuncupnya tetap tertutup. Bunga raksasa ini butuh serbuk sari!", 5);
    }
    if (dist(P.SUNFLOWER) < 30) return say("Bunga matahari sudah besar sekali! Dia tersenyum.", 3);
    if (dist(P.DANDY) < 32) return say("Dandelionnya sudah tinggi sekali.", 3);
  }

  function bubble() {
    if (!F.calm) return gated();
    if (pebble.x > -100 && dxy(pebble.x, pebble.y) < 38 && !pebble.riding) {
      if (F.across && !F.gnaw) return say("Pebble sedang sibuk membantu Biscuit di seberang sungai.", 4);
      return go(liftPebble);
    }
    if (biscuit && dxy(biscuit.x, biscuit.y) < 34) {
      pop();
      return say(F.awake ? "Biscuit melayang sebentar di dalam gelembung... Meong! Dia tidak suka. Pop!" : "Gelembungnya menyentuh hidung Biscuit... pop! Dia tetap tidur. Zzz.", 4);
    }
    if (s.potWhere !== "shelf" && dxy(s.pot.x, s.pot.z) < 30) return say("Gelembungnya terlalu kecil untuk pot madu yang berat. Pop!", 4);
    for (let i = 0; i < 3; i++) {
      const p = s.puffs[i];
      if (p.s > 0.5 && !p.done && dxy(p.x, p.z) < 30) return say("Serbuk sari masuk ke gelembung... pop! Serbuk sarinya keluar lagi.", 4);
    }
    if (dist(P.FROG) < 34) return say("Katak melompat ke atas gelembung. Pop! Kwok!", 3);
    if (dist(P.HIVE) < 40 || dist(P.SKEPS) < 34) return say("Seekor lebah masuk ke gelembung, lalu keluar sambil tertawa. Bzz-hihi!", 4);
    if (dist(P.TAP) < 34) return say("Gelembungnya melayang ke keran... tapi gelembung tidak bisa memutar keran. Butuh teman kecil di dalamnya!", 5);
  }

  function gated() {
    if (gate++ % 2) return say("Bzzz! Lebah-lebah yang bingung terbang ke sana kemari. Tenangkan mereka dulu, ya.", 4);
    return say("Lebah-lebah itu terlalu ribut. Lumi tidak bisa berpikir! Bzzz...", 4);
  }

  function biscuitAct() {
    if (!F.awake) return say(F.puff ? "Biscuit tidur pulas. Hidungnya kembang-kempis di dekat bunga dandelion..." : "Biscuit tidur pulas di keranjang. Zzz... Hidungnya bergerak-gerak.", 4);
    if (!F.gnaw && !F.across) return go(ride);
    if (!F.gnaw && !F.plate) return go(sitPlate);
    if (!F.gnaw) return say("Biscuit duduk manis di batu supaya pintu mungil tetap terbuka. Sekarang giliran Pebble!", 4);
    if (F.hive && !F.pounce) return go(pounce);
    purr();
    return say(alt("Biscuit mengusap kepalanya ke Lumi. Purrr.", "Meong! Biscuit senang sekali hari ini."), 3);
  }

  function onAction(tag) {
    if (tag === "gust") return gust();
    if (tag === "song") return song();
    if (tag === "glow") return glow();
    if (tag === "grow") return grow();
    if (tag === "bubble") return bubble();
    if (tag === "shrink") return;
    if (!F.calm && !["swarm", "sunflower", "frog", "skeps", "biscuit", "pebble"].includes(tag)) return gated();
    switch (tag) {
      case "swarm":
        return say("Bzzz! Lebah-lebahnya terbang berputar-putar tanpa henti. Mereka bingung!", 4);
      case "queen":
        if (!F.hive) return say(`Ratu Lebah: Kita butuh ${[polLeft() ? "serbuk sari dari kincir" : null, !F.danced ? "tarian Lala" : null].filter(Boolean).join(" dan ")}. Ayo, Lumi!`, 5);
        if (!F.filled) return say("Ratu Lebah: Madunya harus sampai ke pot besar. Keran, talang, dan pot... semuanya harus siap!", 5);
        return say("Ratu Lebah: Ayo berpesta di lantai dansa!", 4);
      case "dandy":
        if (!F.puff) return say("Kuncup kecil yang mengantuk. Dia ingin cepat besar.", 3);
        if (!F.awake) return say("Bunga dandelion! Bulunya halus dan ringan sekali... seperti bulu kucing.", 4);
        return say("Tangkai dandelion bergoyang.", 3);
      case "biscuit":
        return biscuitAct();
      case "pebble":
        if (api.step === "ride" || (F.awake && !F.gnaw && !F.across)) return F.awake ? go(ride) : say("Pebble ingin ke seberang sungai, tapi batu-batunya terlalu jauh.", 4);
        if (F.plate && !F.gnaw) return go(gnaw);
        if (F.pounce && !F.rolled) return go(rollPot);
        if (F.hive && !F.pounce) return go(pounce);
        if (F.hive && !F.tap) return say("Pebble siap memutar keran madu! Tapi dia tidak bisa terbang...", 4);
        return say(alt("Pebble melompat-lompat senang. Ciit!", "Pebble mencium bau madu. Hmm, harum!"), 3);
      case "stones":
        if (!F.awake) return say("Batu-batu sungai berjauhan. Pebble tidak bisa melompat sejauh itu.", 4);
        if (!F.gnaw && !F.across) return go(ride);
        return say("Batu-batu sungai yang licin dan berlumut.", 3);
      case "plate":
        if (F.across && !F.plate) return go(sitPlate);
        if (F.plate && !F.gnaw) return say("Biscuit duduk manis di batu. Pintu mungilnya tetap terbuka.", 4);
        if (F.gnaw) return say("Batu bundar yang berat. Tugasnya sudah selesai.", 3);
        return say(F.awake ? "Batu bundar yang besar. Pebble terlalu ringan untuk menekannya... dan Biscuit masih di seberang sungai." : "Batu bundar yang besar. Pebble terlalu ringan untuk menekannya.", 5);
      case "mill":
        if (F.plate && !F.gnaw) return go(gnaw);
        if (!F.plate) return say("Ada pintu mungil sekali di kaki kincir. Tertutup rapat.", 4);
        if (!F.spun) return say("Remnya sudah lepas. Baling-balingnya menunggu angin.", 4);
        return say("Kincir serbuk sari berputar riang!", 3);
      case "tap":
        if (!F.wax) return say("Keran madu tertutup lilin yang keras. Dingin sekali.", 4);
        if (!F.tap) return say(F.hive ? "Kerannya bisa diputar, tapi tinggi sekali. Butuh teman kecil yang kuat." : "Lilinnya sudah meleleh. Tapi sarangnya belum penuh madu.", 4);
        return say("Madu mengalir dari keran. Harum sekali!", 3);
      case "gap":
        return say(F.leaf ? "Daun besar menutup celah talang." : "Talang madu ini patah di tengah. Di bawahnya ada semak kecil yang hijau.", 4);
      case "shed":
        if (F.hive) return go(pounce);
        return say("Pot madu besar di rak paling atas. Nanti kita butuh pot itu!", 4);
      case "pot":
        if (!F.rolled) return go(rollPot);
        return say(F.filled ? "Pot madu penuh! Harum dan manis." : "Pot madu menunggu di bawah ujung talang.", 3);
      case "skeps":
        return say("Rumah lebah dari jerami. Bzz-bzz! Lebah di dalamnya sedang tidur siang.", 4);
      case "sunflower":
        return say("Bunga matahari yang tersenyum. Dia suka sekali cahaya.", 3);
      case "frog":
        ribbit();
        return say("Kwok! Katak hijau duduk di daun teratai. Dia suka lagu.", 3);
      case "glory":
        if (!F.lit) return say("Bunga ungu yang masih tidur. Di dalamnya ada yang mendengkur kecil... zzz.", 4);
        if (!F.watched) return say("Lala si Lebah Penari menggoyangkan kaki. Dia ingin menari, tapi tidak ada musik!", 4);
        if (!F.danced) return say("Lala menunggu bunga-bunga tumbuh sesuai tariannya. Lupa? Nyanyi lagi!", 4);
        return say("Lala menari kecil kegirangan! Bzz!", 3);
      case "flower0":
      case "flower1":
      case "flower2": {
        const i = +tag[6];
        if (F.pol[i]) return say("Bunganya mekar besar! Lebah-lebah senang sekali.", 3);
        return say(`Bunga ${POLLEN[i].name} raksasa masih kuncup. Dia menunggu sesuatu yang berwarna sama...`, 4);
      }
      case "puff0":
      case "puff1":
      case "puff2":
        return say(`Gumpalan serbuk sari ${POLLEN[+tag[4]].name}. Lembut dan ringan, bisa terbang kena angin!`, 4);
    }
  }

  function hint(step, tier) {
    if (tier < 1) return undefined;
    if (step === "pollen") {
      const left = POLLEN.map((p, i) => (F.pol[i] ? null : p.name)).filter(Boolean);
      return `Terbang ke belakang serbuk sari ${left[0]}, hadap ke bunga raksasa ${left[0]}, lalu pakai Tiup.${left.length > 1 ? ` Masih ada juga: ${left.slice(1).join(" dan ")}.` : ""}`;
    }
    if (step === "dance") {
      const i = DANCE_ORDER[Math.min(prog, DANCE_ORDER.length - 1)];
      return `Pakai Tumbuh di atas tanah bertanda ${SPOT_NAME[i]}${prog ? "" : " dulu"}. Urutan tarian Lala: ${DANCE_ORDER.map((j) => SPOT_NAME[j]).join(", ")}.`;
    }
    if (step === "lift" && pebble.riding) return "Pebble sedang melayang. Tunggu sebentar, ya!";
    return undefined;
  }

  function goalPoint(goal) {
    if (!goal) return null;
    const [skill, target] = goal.includes(":") ? goal.split(":") : [null, goal];
    let p = null;
    switch (target) {
      case "swarm": p = { x: P.SWARM[0], y: P.SWARM[1] + 6 }; break;
      case "dandy": p = { x: P.DANDY[0], y: P.DANDY[1] }; break;
      case "biscuit": p = { x: biscuit.x, y: biscuit.y }; break;
      case "plate": p = { x: P.PLATE[0], y: P.PLATE[1] }; break;
      case "pebble": p = { x: pebble.x, y: pebble.y }; break;
      case "mill": p = { x: P.HUB[0], y: P.HUB[2] + 6 }; break;
      case "puff": {
        const i = [0, 1, 2].find((j) => !F.pol[j]) ?? 0;
        p = { x: s.puffs[i].x, y: s.puffs[i].z };
        break;
      }
      case "glory":
      case "dance": p = { x: P.DANCE[0], y: P.DANCE[1] }; break;
      case "spot": {
        const sp = SPOTS[DANCE_ORDER[Math.min(prog, DANCE_ORDER.length - 1)]];
        p = { x: sp[0], y: sp[1] };
        break;
      }
      case "tap": p = { x: P.TAP[0], y: P.TAP[1] + 6 }; break;
      case "gap": p = { x: P.GAP[0], y: P.GAP[1] + 4 }; break;
      case "shed": p = { x: P.SHELF[0], y: P.SHELF[1] + 12 }; break;
      case "pot": p = { x: s.pot.x, y: s.pot.z + 4 }; break;
    }
    if (p && skill && dxy(p.x, p.y) < 32) return ui.skillButton?.(skill) ?? p;
    return p;
  }

  function update(dt) {
    if (api.step === "done" || busy) return;
    idleGlow -= dt;
    if (lumi.glowing && idleGlow < 0 && F.calm) {
      idleGlow = 0.5;
      if ((!F.lit && dist(P.DANCE) < 30) || (!F.wax && dist(P.TAP) < 28)) glow();
    }
  }

  return { first: "calm", steps: STEPS, vague: true, onAction, goalPoint, update, hint };
}
