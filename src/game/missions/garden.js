import { tween, wait, ease } from "../tween.js";
import { chime, bloop } from "../../audio/sfx.js";

const STEPS = {
  flower: { goal: "flower", hint: "Rumah Lumi ada di seberang sungai, tapi Pebble tidak bisa menyeberang. Terbang ke bunga bulan yang masih kuncup, lalu tekan Aksi." },
  glow: { goal: "glow", hint: "Bunganya tidur karena gelap. Terbang dekat bunga, lalu tekan tombol Cahaya!" },
  pollen: { goal: "flower", hint: "Bunganya mekar! Tekan Aksi di dekat bunga untuk mengambil serbuk ajaibnya." },
  sprout: { goal: "sprout", hint: "Bawa serbuk ajaib ke tunas kecil di tepi sungai, lalu tekan Aksi." },
  pebble: { goal: "pebble", hint: "Jembatan daun sudah tumbuh! Terbang ke Pebble dan ajak dia menyeberang." },
  pinecone: { goal: "pinecone", hint: "Ada buah pinus besar menghalangi pintu rumah. Terbang ke sana, lalu tekan Aksi supaya Pebble mendorongnya." },
  door: { goal: "door", hint: "Jalannya sudah bebas! Terbang ke pintu rumah jamur, lalu tekan Aksi." },
};

export default function gardenMission({ world, lumi, pebble, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points;
  let crossed = false;

  async function lookFlower() {
    await lumi.flyTo({ x: P.FLOWER[0] + 10, y: P.FLOWER[1] + 8 });
    if (lumi.glowing) return bloomFlower();
    bloop();
    goTo("glow");
  }

  async function bloomFlower() {
    await lumi.flyTo({ x: P.FLOWER[0] + 10, y: P.FLOWER[1] + 8 });
    s.bloom = 0.5;
    await tween(1.2, (k) => (s.bloom = 0.5 + 0.5 * k), ease.out);
    vfx.spawn("collect-burst", P.FLOWER[0], P.FLOWER[1], { height: 28 });
    chime();
    goTo("pollen");
  }

  async function takePollen() {
    await lumi.flyTo({ x: P.FLOWER[0] + 6, y: P.FLOWER[1] + 4 });
    s.pollen = true;
    lumi.glowing = false;
    ui.setGlow(false);
    chime();
    goTo("sprout");
  }

  async function growBridge() {
    await lumi.flyTo({ x: P.SPROUT[0] - 4, y: P.SPROUT[1] + 6 });
    s.pollen = false;
    vfx.spawn("collect-burst", P.SPROUT[0], P.SPROUT[1], { height: 6 });
    chime();
    await tween(2.2, (k) => (s.bridge = k), ease.inOut);
    vfx.spawn("poof", 132, P.SPROUT[1], { height: 4 });
    goTo("pebble");
  }

  async function crossBridge() {
    pebble.scripted = true;
    await lumi.flyTo({ x: pebble.x + 8, y: pebble.y - 10 });
    chime();
    say("Ayo, Pebble! Kita menyeberang bersama.");
    lumi.flyTo({ x: 150, y: 86 });
    await pebble.go({ x: 108, y: 100 }, { speed: 55 });
    await pebble.go({ x: 152, y: 100 }, { speed: 40 });
    await pebble.go({ x: 182, y: 78 }, { speed: 50 });
    crossed = true;
    goTo("pinecone");
  }

  async function pushPine() {
    await lumi.flyTo({ x: 176, y: 62 });
    await pebble.go({ x: s.pine.x - 12, y: s.pine.z + 2 }, { speed: 50 });
    const start = { ...s.pine };
    await pebble.go({ x: start.x + 18, y: start.z + 14 }, {
      speed: 22, anim: "walk", face: 1,
      carry: (x, y) => { s.pine.x = x + 12; s.pine.z = y - 2; },
    });
    bloop();
    vfx.spawn("poof", s.pine.x, s.pine.z, { height: 4 });
    goTo("door");
  }

  async function openDoor() {
    await lumi.flyTo({ x: P.HOUSE[0] + 2, y: P.HOUSE[1] + 30 });
    chime();
    await tween(1.2, (k) => (s.door = k), ease.inOut);
    await lumi.flyTo({ x: P.HOUSE[0], y: P.HOUSE[1] + 22 });
    await celebrate("Hore! Lumi sampai di rumah jamurnya!");
  }

  function onAction(tag) {
    const step = api.step;
    switch (tag) {
      case "flower":
        if (step === "flower" || step === "glow") run(lookFlower);
        else if (step === "pollen") run(takePollen);
        else say("Bunga bulan bersinar indah malam ini.");
        break;
      case "glow":
        if (lumi.glowing && (step === "glow" || step === "flower")) {
          if (Math.hypot(lumi.x - P.FLOWER[0], lumi.y - P.FLOWER[1]) < 50) run(bloomFlower);
          else say("Lumi sudah bersinar! Sekarang terbang ke bunga bulan.");
        }
        break;
      case "sprout":
        if (step === "sprout") run(growBridge);
        else if (step === "flower" || step === "glow" || step === "pollen") say("Tunas kecil ini butuh serbuk ajaib untuk tumbuh.");
        break;
      case "pebble":
        if (step === "pebble") run(crossBridge);
        else if (!crossed) say("Pebble mau ikut ke rumah Lumi, tapi dia tidak bisa berenang.");
        break;
      case "pinecone":
        if (step === "pinecone") run(pushPine);
        else if (!crossed) say("Buah pinus ini terlalu berat untuk peri kecil. Pebble bisa mendorongnya, tapi dia harus menyeberang dulu.");
        break;
      case "door":
        if (step === "door") run(openDoor);
        else say("Pintunya terhalang buah pinus besar.");
        break;
      case "log":
        say("Ini rumah batang kayu Pebble. Nyaman sekali!");
        break;
    }
  }

  function goalPoint(goal) {
    if (goal === "glow") return ui.glowButton;
    if (goal === "pebble") return { x: pebble.x, y: pebble.y };
    const i = world.interact.find((o) => o.tag === goal);
    return i ? { x: i.x, y: i.y } : null;
  }

  return { first: "flower", steps: STEPS, onAction, goalPoint };
}
