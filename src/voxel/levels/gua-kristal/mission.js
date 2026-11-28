import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";
import { rumble, clunk, plink } from "./sound.js";
import { SEQ, PEBBLE_PATH } from "./layout.js";

const NAME = { red: "merah", blue: "biru", green: "hijau" };
const ORDER = SEQ.map((c) => NAME[c]).join(", ");

const STEPS = {
  mural: { goal: "mural", hint: "Gua Kristal gelap sekali! Ada lukisan tua tersembunyi di pojok gelap. Terbang ke sana, lalu tekan Aksi." },
  glow: { goal: "glow", hint: "Terlalu gelap untuk melihat lukisannya. Terbang dekat lukisan, lalu tekan tombol Cahaya!" },
  sing: { goal: "crystal", hint: "Lukisan itu menyimpan lagu kristal! Ketuk kristal sesuai urutan warna dengan tombol Aksi. Lupa lagunya? Tekan Aksi di lukisan." },
  pebble: { goal: "pebble", hint: "Kunci gerbang bersinar! Tapi gerbang batunya berat sekali. Terbang ke Pebble di dekat sarang lumutnya, lalu tekan Aksi." },
  boulder: { goal: "boulder", hint: "Batu bulat bisa menekan tombol lantai di dekat gerbang. Terbang ke batu bulat, lalu tekan Aksi supaya Pebble mendorongnya." },
  gate: { goal: "gate", hint: "Gerbangnya terbuka dan cahaya matahari masuk! Terbang ke gerbang, lalu tekan Aksi." },
};

const OOPS = [
  "Ups, nadanya belum pas. Kristalnya tidur lagi. Coba lagi dari awal, ya!",
  "Hampir! Dengarkan lagi lagunya di lukisan tua, lalu coba lagi.",
  `Tidak apa-apa! Urutannya: ${ORDER}. Kamu pasti bisa!`,
];

export default function crystalMission({ world, lumi, pebble, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points;
  let fails = 0, teased = false, asked = false, pushed = false, splashed = false;
  const dir = (() => {
    const dx = P.PLATE[0] - P.BOULDER[0], dz = P.PLATE[1] - P.BOULDER[1], d = Math.hypot(dx, dz);
    return { x: dx / d, y: dz / d };
  })();
  const behind = () => ({ x: s.boulder.x - dir.x * 12, y: s.boulder.z - dir.y * 12 });
  const muralSpot = { x: P.MURAL[0], y: 24 };
  const reveal = () => s.mural >= 1;

  function dim(seconds = 0.6) {
    const from = { ...s.lit };
    return tween(seconds, (k) => {
      for (const c in s.lit) s.lit[c] = from[c] * (1 - k);
    });
  }

  async function playTune() {
    for (let i = 0; i < SEQ.length; i++) {
      s.muralFlash[i] = 1;
      world.sing(SEQ[i]);
      await wait(0.65);
    }
    await wait(0.3);
  }

  async function lookMural() {
    await lumi.flyTo(muralSpot);
    if (lumi.glowing) return showMural();
    bloop();
    goTo("glow");
  }

  async function showMural() {
    await lumi.flyTo(muralSpot);
    chime();
    await tween(1.4, (k) => (s.mural = k), ease.out);
    vfx.spawn("collect-burst", P.MURAL[0], 12, { height: 24 });
    await wait(0.4);
    await playTune();
    goTo("sing");
  }

  async function replay() {
    await lumi.flyTo(muralSpot);
    if (api.step === "sing") {
      s.input = 0;
      await dim(0.3);
    }
    await playTune();
    if (api.step === "sing") say("Dengarkan baik-baik, lalu ketuk kristalnya sesuai urutan!");
  }

  async function wrong() {
    await wait(0.35);
    bloop();
    s.input = 0;
    await dim();
    say(OOPS[Math.min(fails, OOPS.length - 1)]);
    fails++;
  }

  async function solved() {
    await wait(0.55);
    world.chord();
    await tween(1.2, (k) => (s.lock = k), ease.out);
    vfx.spawn("collect-burst", P.GATE[0], 24, { height: 24 });
    chime();
    goTo("pebble");
  }

  function tap(color) {
    world.sing(color);
    if (api.step === "sing") {
      if (SEQ[s.input] === color) {
        s.input++;
        s.lit[color] = 1;
        if (s.input === SEQ.length) run(solved);
      } else run(wrong);
      return;
    }
    if (!reveal() && !teased) {
      teased = true;
      say("Kristalnya bisa bernyanyi! Tapi lagunya apa, ya? Cari lukisan tua di pojok gelap.");
    }
  }

  async function askPebble() {
    asked = true;
    pebble.scripted = true;
    await lumi.flyTo({ x: pebble.x + 10, y: pebble.y - 10 });
    chime();
    say("Pebble, tolong bantu kami! Gerbang batunya berat sekali.");
    lumi.flyTo({ x: P.BOULDER[0] - 14, y: P.BOULDER[1] + 26 });
    for (const [x, y] of PEBBLE_PATH) await pebble.go({ x, y }, { speed: 58 });
    await pebble.go(behind(), { speed: 40 });
    goTo("boulder");
  }

  async function pushBoulder() {
    pushed = true;
    await lumi.flyTo({ x: s.boulder.x - 8, y: s.boulder.z + 24 });
    await pebble.go(behind(), { speed: 40 });
    await pebble.go({ x: P.PLATE[0] - dir.x * 12, y: P.PLATE[1] - dir.y * 12 }, {
      speed: 15, anim: "push", face: -1,
      carry: (x, y) => {
        s.boulder.x = x + dir.x * 12;
        s.boulder.z = y + dir.y * 12;
      },
    });
    clunk();
    await tween(0.3, (k) => (s.plate = k));
    vfx.spawn("poof", P.PLATE[0], P.PLATE[1], { height: 3 });
    rumble(3.2);
    await tween(3.2, (k) => {
      s.gate = k;
      s.chain = k;
      s.sun = k * 0.65;
    }, ease.inOut);
    vfx.spawn("poof", P.GATE[0], 16, { height: 4 });
    chime();
    goTo("gate");
  }

  async function finale() {
    await lumi.flyTo({ x: P.GATE[0], y: 34 });
    world.chord();
    pebble.go({ x: P.GATE[0] + 12, y: 30 }, { speed: 40 });
    await tween(1.4, (k) => {
      s.chord = k;
      s.sun = 0.65 + 0.35 * k;
      for (const c in s.lit) s.lit[c] = Math.max(s.lit[c], k);
    }, ease.out);
    world.chord();
    await lumi.flyTo({ x: P.GATE[0], y: 22 });
    await celebrate("Hore! Lagu kristal membuka gerbang, dan cahaya matahari menyambut Lumi dan Pebble!");
  }

  function onAction(tag) {
    const step = api.step;
    switch (tag) {
      case "mural":
        if (!reveal()) run(lookMural);
        else run(replay);
        break;
      case "glow":
        if (!lumi.glowing || reveal()) break;
        if (Math.hypot(lumi.x - P.MURAL[0], lumi.y - 24) < 50) run(showMural);
        else if (step === "glow") say("Lumi sudah bersinar! Sekarang terbang ke lukisan tua di pojok gelap.");
        break;
      case "red":
      case "blue":
      case "green":
        tap(tag);
        break;
      case "pebble":
      case "nest":
        if (step === "pebble") run(askPebble);
        else if (asked) say("Pebble sudah siap membantu!");
        else if (tag === "nest") say("Ini sarang lumut Pebble. Empuk dan hangat!");
        else say("Pebble sedang bermain di dekat sarangnya. Nanti dia pasti mau membantu!");
        break;
      case "boulder":
        if (step === "boulder") run(pushBoulder);
        else if (pushed) say("Batu bulat menekan tombol lantai. Kerja bagus, Pebble!");
        else say("Batu bulat ini berat sekali. Peri kecil tidak bisa mendorongnya, tapi Pebble bisa!");
        break;
      case "gate":
        if (step === "gate") run(finale);
        else if (s.lock >= 1) say("Kuncinya sudah terbuka, tapi gerbangnya terlalu berat. Minta bantuan Pebble!");
        else say("Gerbang batu ini terkunci. Lihat lubang permata di kuncinya? Lagu kristal bisa membukanya.");
        break;
      case "pool":
        world.splash(lumi.x, lumi.y + 6, 1.2);
        plink(0.08);
        if (!splashed) {
          splashed = true;
          say("Airnya tenang dan berkilau. Lihat, ada pantulan kristal!");
        }
        break;
    }
  }

  function hint(step) {
    if (step === "sing" && fails >= 2) return `Urutan lagunya: ${ORDER}. Ketuk kristalnya satu per satu dengan Aksi!`;
    return STEPS[step]?.hint ?? "Hore! Lumi dan Pebble sudah keluar dari Gua Kristal!";
  }

  function goalPoint(goal) {
    if (goal === "glow") return ui.glowButton;
    if (goal === "pebble") return { x: pebble.x, y: pebble.y };
    if (goal === "crystal") {
      if (!fails) return muralSpot;
      const p = P.SINGERS[SEQ[Math.min(s.input, SEQ.length - 1)]];
      return { x: p[0], y: p[1] };
    }
    const i = world.interact.find((o) => o.tag === goal);
    return i ? { x: i.x, y: i.y } : null;
  }

  return { first: "mural", steps: STEPS, onAction, goalPoint, hint };
}
