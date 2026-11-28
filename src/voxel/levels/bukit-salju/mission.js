import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop, chirp } from "../../../audio/sfx.js";
import { sizzle, crunch, thud } from "./sfx.js";
import { CREV, BRIDGE } from "./ground.js";

const EMBER_LIFE = 22;

const STEPS = {
  fire: { goal: "fire", hint: "Kincir angin membeku, jadi rumah di bukit tidak punya lampu. Terbang ke api unggun, lalu tekan Aksi untuk mengambil bara api." },
  gear: { goal: "gear", hint: "Bawa bara api ke roda kincir yang beku, lalu tekan Aksi. Cepat, sebelum baranya padam!" },
  refire: { goal: "fire", hint: "Bara apinya padam. Tidak apa-apa! Ambil bara baru di api unggun." },
  snowball: { goal: "snowball", hint: "Esnya meleleh! Tapi rem kincir masih terkunci di seberang celah es. Terbang ke bola salju kecil, lalu tekan Aksi supaya Pebble menggelindingkannya." },
  brake: { goal: "brake", hint: "Celah esnya tertutup bola salju! Terbang ke tuas rem di dekat kincir, lalu tekan Aksi supaya Pebble menariknya." },
  robin: { goal: "switch", hint: "Kincirnya berputar! Sekarang nyalakan lampu rumah. Terbang ke tombol lampu di depan rumah, lalu tekan Aksi." },
  glow: { goal: "glow", hint: "Ada burung kecil kedinginan di atas tombol lampu. Tekan tombol Cahaya supaya Lumi bersinar hangat!" },
  switch: { goal: "switch", hint: "Burungnya sudah hangat dan terbang! Tekan Aksi di tombol lampu untuk menyalakan rumah." },
};

export default function kincirBeku({ world, lumi, pebble, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points;
  s.actors = { pebble };
  let warned = false, melting = false, crossed = false;

  const arc = (o, a, b, k, lift) => {
    o.x = a.x + (b.x - a.x) * k;
    o.y = a.y + (b.y - a.y) * k + Math.sin(k * Math.PI) * lift;
    o.z = a.z + (b.z - a.z) * k;
  };

  async function takeEmber() {
    await lumi.flyTo({ x: P.FIRE[0] + 12, y: P.FIRE[1] + 4 });
    const from = { x: P.FIRE[0], y: 6, z: P.FIRE[1] };
    s.emberPos = { ...from };
    await tween(0.8, (k) => arc(s.emberPos, from, { x: lumi.x + 4, y: 21, z: lumi.y + 5 }, k, 9), ease.inOut);
    s.emberPos = null;
    s.ember = 1;
    warned = false;
    chime();
    goTo("gear");
  }

  async function meltGear() {
    if (s.ember <= 0) return;
    melting = true;
    await lumi.flyTo({ x: P.HUB[0] - 4, y: P.HUB[2] + 16 });
    const from = { x: lumi.x + 4, y: 21, z: lumi.y + 5 }, to = { x: P.HUB[0], y: P.HUB[1], z: P.HUB[2] + 8 };
    s.emberPos = { ...from };
    await tween(1.1, (k) => arc(s.emberPos, from, to, k, 6), ease.inOut);
    sizzle();
    s.wiggle = 1;
    await tween(3, (k) => {
      s.melt = k;
      s.emberPos.y = to.y + Math.sin(k * 24) * 0.7;
    }, ease.linear);
    s.emberPos = null;
    s.ember = 0;
    vfx.spawn("poof", P.HUB[0], P.HUB[2] + 6, { height: P.HUB[1] - 4 });
    chime();
    await tween(0.8, (k) => (s.wiggle = 1 - k), ease.out);
    melting = false;
    goTo("snowball");
  }

  async function rollBall() {
    pebble.scripted = true;
    const b = s.ball;
    lumi.flyTo({ x: b.x + 6, y: b.z + 20 });
    say("Ayo, Pebble! Gelindingkan bola salju ke celah es!");
    await pebble.go({ x: b.x - b.r - 4.5, y: b.z }, { speed: 55 });
    const x0 = pebble.x, x1 = CREV.x0 - 8;
    let last = x0;
    s.pushing = true;
    crunch();
    lumi.flyTo({ x: 132, y: b.z + 22 });
    await pebble.go({ x: x1, y: b.z }, {
      speed: 17, anim: "push", face: 1,
      carry: (x) => {
        const k = Math.min(1, Math.max(0, (x - x0) / (x1 - x0)));
        b.r = 3.4 + 3.6 * k;
        b.x = x + 4.5 + b.r;
        b.roll += (x - last) / b.r;
        last = x;
      },
    });
    s.pushing = false;
    const sx = b.x;
    bloop();
    await tween(0.9, (k) => {
      b.x = sx + (CREV.mid - sx) * Math.min(1, k * 1.5);
      b.y = 7 - 12.8 * k * k;
      b.roll += 0.04;
    }, ease.linear);
    thud();
    vfx.spawn("poof", CREV.mid, b.z, { height: 3 });
    for (let i = 0; i < 18; i++) world.fx.chunk.emit(CREV.mid + (Math.random() - 0.5) * 12, 2, b.z + (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 30, 20 + Math.random() * 25, (Math.random() - 0.5) * 30, 1 + Math.random() * 1.2, 1.2, 0xf2f6fb);
    await tween(0.35, (k) => (b.y = -5.8 + Math.sin(k * Math.PI) * 0.8), ease.out);
    b.y = -5.8;
    s.filled = true;
    pebble.stops = [126, 146, 134, 142];
    pebble.scripted = false;
    chime();
    goTo("brake");
  }

  async function pullBrake() {
    pebble.scripted = true;
    lumi.flyTo({ x: P.LEVER[0] - 6, y: P.LEVER[1] + 18 });
    say("Ayo, Pebble! Seberangi jembatan bola salju.");
    await pebble.go({ x: CREV.x0 - 8, y: BRIDGE.z }, { speed: 55 });
    await pebble.go({ x: CREV.x1 + 10, y: BRIDGE.z }, { speed: 40 });
    await pebble.go({ x: P.LEVER[0] + 6, y: P.LEVER[1] + 4 }, { speed: 50 });
    crossed = true;
    await pebble.go({ x: P.LEVER[0] + 12, y: P.LEVER[1] + 7 }, {
      speed: 7, anim: "push", face: -1,
      carry: (x) => (s.lever = Math.min(1, Math.max(0, (x - (P.LEVER[0] + 6)) / 6))),
    });
    s.lever = 1;
    thud();
    bloop();
    await tween(0.8, (k) => (s.brake = k), ease.out);
    chime();
    pebble.go({ x: 196, y: 92 }, { speed: 45 }).then(() => {
      if (api.step === "done") return;
      pebble.stops = [186, 214, 196, 222];
      pebble.scripted = false;
    });
    await tween(3.2, (k) => (s.spin = k), ease.inOut);
    goTo("robin");
  }

  async function lookRobin() {
    await lumi.flyTo({ x: P.SWITCH[0] - 2, y: P.SWITCH[1] + 10 });
    bloop();
    goTo("glow");
  }

  async function warmRobin() {
    await lumi.flyTo({ x: P.SWITCH[0] - 2, y: P.SWITCH[1] + 10 });
    chime();
    await tween(1.6, (k) => (s.warm = k), ease.inOut);
    chirp();
    vfx.spawn("collect-burst", P.SWITCH[0], P.SWITCH[1], { height: 17 });
    await tween(1.5, (k) => (s.fly = k), ease.inOut);
    s.fly = 1;
    chirp();
    lumi.glowing = false;
    ui.setGlow(false);
    goTo("switch");
  }

  async function lightUp() {
    await lumi.flyTo({ x: P.SWITCH[0] - 3, y: P.SWITCH[1] + 10 });
    await tween(0.35, (k) => (s.switch = k), ease.out);
    bloop();
    await tween(2.4, (k) => (s.lights = k), ease.inOut);
    chime();
    vfx.spawn("collect-burst", P.COTTAGE[0], P.COTTAGE[1] + 18, { height: 16 });
    tween(1.2, (k) => (s.sparkle = k), ease.out);
    await lumi.flyTo({ x: P.COTTAGE[0] + 24, y: P.COTTAGE[1] + 36 });
    await celebrate("Hore! Kincir berputar dan rumah di Bukit Salju jadi terang dan hangat!");
  }

  const nearSwitch = () => Math.hypot(lumi.x - P.SWITCH[0], lumi.y - P.SWITCH[1]) < 46;
  const before = (step) => ["fire", "gear", "refire"].includes(step);

  function onAction(tag) {
    const step = api.step;
    switch (tag) {
      case "fire":
        if (step === "fire" || step === "refire") run(takeEmber);
        else if (step === "gear") {
          s.ember = 1;
          warned = false;
          say("Baranya menyala terang lagi! Sekarang bawa ke roda kincir.");
        } else say("Api unggunnya hangat sekali. Biscuit suka tidur di dekat sini.");
        break;
      case "gear":
        if (step === "gear" && s.ember > 0) run(meltGear);
        else if (before(step)) say("Roda kincirnya beku tertutup es. Lumi butuh bara api untuk mencairkannya.");
        else if (s.spin > 0) say("Kincirnya berputar kencang! Wusss!");
        else say("Esnya sudah meleleh, tapi rem kincir masih terkunci.");
        break;
      case "snowball":
        if (step === "snowball") run(rollBall);
        else if (s.filled) say("Bola salju besar itu jadi jembatan untuk Pebble!");
        else say("Bola salju kecil. Nanti Pebble bisa menggelindingkannya!");
        break;
      case "brake":
        if (step === "brake") run(pullBrake);
        else if (step === "snowball") say("Tuas remnya berat sekali. Pebble bisa menariknya, tapi dia harus menyeberangi celah es dulu.");
        else if (before(step)) say("Ini tuas rem kincir. Cairkan dulu es di roda kincirnya, ya.");
        else say("Remnya sudah lepas. Hebat, Pebble!");
        break;
      case "switch":
        if (step === "robin") run(lumi.glowing ? warmRobin : lookRobin);
        else if (step === "glow") {
          if (lumi.glowing) run(warmRobin);
          else say("Burungnya masih kedinginan. Tekan tombol Cahaya supaya Lumi bersinar hangat!");
        } else if (step === "switch") run(lightUp);
        else say("Ini tombol lampu rumah. Ada burung kecil kedinginan di atasnya. Kincirnya harus berputar dulu supaya lampu bisa menyala.");
        break;
      case "glow":
        if (lumi.glowing && (step === "robin" || step === "glow")) {
          if (nearSwitch()) run(warmRobin);
          else if (step === "glow") say("Lumi sudah bersinar! Sekarang terbang ke burung kecil di tombol lampu.");
        }
        break;
      case "pebble":
        if (step === "snowball") run(rollBall);
        else if (step === "brake") run(pullBrake);
        else if (crossed) say("Terima kasih, Pebble! Kamu kuat sekali.");
        else say("Pebble siap membantu! Tapi roda kincirnya harus dicairkan dulu dengan bara api.");
        break;
      case "snowman":
        say(s.ember > 0 ? "Awas! Bara api bisa membuat manusia salju meleleh." : "Halo, manusia salju! Topimu lucu sekali.");
        break;
      case "sled":
        say("Kereta luncur merah! Nanti kita meluncur bersama dari bukit.");
        break;
      case "pond":
        say("Kolamnya membeku. Licin sekali, seperti arena luncur es!");
        break;
      case "burrow":
        say("Ssst! Ada kelinci kecil yang tinggal di lubang ini.");
        break;
    }
  }

  function goalPoint(goal) {
    if (goal === "glow") return ui.glowButton;
    if (goal === "pebble") return { x: pebble.x, y: pebble.y };
    const i = world.interact.find((o) => o.tag === goal);
    return i ? { x: i.x, y: i.y } : null;
  }

  function update(dt) {
    if (s.ember <= 0 || melting || s.emberPos) return;
    if (Math.hypot(lumi.x - P.FIRE[0], lumi.y - P.FIRE[1]) < 34) {
      s.ember = Math.min(1, s.ember + dt * 0.8);
      if (s.ember > 0.5) warned = false;
      return;
    }
    s.ember -= dt / EMBER_LIFE;
    if (s.ember < 0.35 && !warned && api.step === "gear") {
      warned = true;
      say("Baranya mulai redup! Cepat terbang ke kincir.");
    }
    if (s.ember <= 0) {
      s.ember = 0;
      s.fizzle = 1;
      if (api.step === "gear") goTo("refire");
    }
  }

  return { first: "fire", steps: STEPS, onAction, goalPoint, update };
}
