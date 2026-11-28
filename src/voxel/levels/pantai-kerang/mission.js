import { tween, wait, ease } from "../../../game/tween.js";
import { chime, bloop } from "../../../audio/sfx.js";

const BASE = {
  cari: { goal: "next", hint: "Lampu mercusuar kecil padam, jadi perahu tidak bisa pulang. Cari tiga mutiara bercahaya dan bawa ke mercusuar!" },
  tebing: { goal: "stack", hint: "Ada mutiara di sarang burung camar, di atas batu karang tinggi di laut. Pebble tidak bisa ke sana, tapi Lumi bisa terbang! Terbang ke sana, lalu tekan Aksi." },
  gali: { goal: "pebble", hint: "Ada yang berkilau di bawah gundukan pasir bertanda X. Terbang ke Pebble, lalu tekan Aksi supaya dia menggali." },
  kerang: { goal: "clam", hint: "Kerang raksasa di kolam batu menutup rapat. Kerang itu suka cahaya! Terbang ke dekat kerang, lalu tekan Cahaya." },
  ambil: { goal: "free", hint: "Mutiaranya sudah keluar! Terbang ke sana, lalu tekan Aksi untuk mengambilnya." },
  bawa: { goal: "lighthouse", hint: "Lumi membawa mutiara! Bawa ke mercusuar, lalu tekan Aksi." },
};
const STEP_OF = { stack: "tebing", mound: "gali", clam: "kerang" };
const WAITING = ["nest", "buried", "shut"];

export default function pantaiMission({ world, lumi, pebble, vfx, ui }, api) {
  const { say, goTo, run, celebrate } = api;
  const s = world.state, P = world.points;
  let lead = "", acting = false;
  const steps = {};
  for (const [k, v] of Object.entries(BASE)) steps[k] = { goal: v.goal, get hint() { return lead + v.hint; } };

  const pearl = (id) => s.pearls.find((p) => p.id === id);
  const placed = () => s.pearls.filter((p) => p.mode === "placed").length;
  const near = (pt, d) => Math.hypot(lumi.x - pt.x, lumi.y - pt.y) < d;
  const spotOf = { stack: P.STACK_SPOT, mound: P.MOUND_SPOT, clam: P.CLAM_SPOT };
  const handX = () => s.hand.x, handY = () => s.hand.y, handZ = () => s.hand.z;

  function act(fn) {
    if (acting) return;
    acting = true;
    run(async () => {
      try {
        await fn();
      } finally {
        acting = false;
      }
    });
  }

  function advance(pre = "") {
    lead = pre;
    if (s.carry) goTo("bawa");
    else if (s.pearls.some((p) => p.mode === "free")) goTo("ambil");
    else {
      const todo = s.pearls.filter((p) => WAITING.includes(p.mode));
      if (todo.length) {
        todo.sort((a, b) => Math.hypot(lumi.x - spotOf[a.id].x, lumi.y - spotOf[a.id].y) - Math.hypot(lumi.x - spotOf[b.id].x, lumi.y - spotOf[b.id].y));
        goTo(STEP_OF[todo[0].id]);
      } else goTo("cari");
    }
    lead = "";
  }

  async function flyPearl(p, to, seconds, arc) {
    const from = p.pos.clone();
    p.mode = "anim";
    await tween(seconds, (k) => {
      const tx = typeof to.x === "function" ? to.x() : to.x, ty = typeof to.y === "function" ? to.y() : to.y, tz = typeof to.z === "function" ? to.z() : to.z;
      p.pos.set(from.x + (tx - from.x) * k, from.y + (ty - from.y) * k + Math.sin(k * Math.PI) * arc, from.z + (tz - from.z) * k);
    }, ease.inOut);
  }

  async function grab(p, pre) {
    await flyPearl(p, { x: handX, y: handY, z: handZ }, 0.8, 6);
    p.mode = "carried";
    s.carry = p;
    if (lumi.glowing) {
      lumi.glowing = false;
      ui.setGlow(false);
    }
    vfx.spawn("collect-burst", lumi.x, lumi.y, { height: 16 });
    chime();
    advance(pre ?? `Hore, dapat mutiara ${p.name}! `);
  }

  const busyHands = () => say("Lumi hanya bisa membawa satu mutiara. Bawa dulu yang ini ke mercusuar!");

  async function takeNest() {
    const p = pearl("stack");
    await lumi.flyTo(P.STACK_SPOT);
    s.gullGone = true;
    bloop();
    await wait(0.5);
    await flyPearl(p, { x: handX, y: handY, z: handZ }, 1.3, 10);
    p.mode = "carried";
    s.carry = p;
    vfx.spawn("collect-burst", lumi.x, lumi.y, { height: 16 });
    chime();
    advance("Burung camar terbang, dan Lumi dapat mutiara merah muda! ");
  }

  async function dig() {
    const p = pearl("mound"), M = P.MOUND;
    pebble.scripted = true;
    lumi.flyTo({ x: M.x + 4, y: M.y - 16 });
    say("Pebble, tolong gali gundukan pasir itu!", 4);
    await pebble.go({ x: M.x + 13, y: M.y + 2 }, { speed: 60 });
    s.digging = true;
    const dirt = tween(2.8, (k) => (s.dig = k), ease.linear);
    for (let i = 0; i < 4; i++) {
      await pebble.go({ x: M.x + 11, y: M.y + 2 }, { anim: "push", speed: 6, face: -1 });
      bloop();
      await pebble.go({ x: M.x + 13, y: M.y + 2 }, { anim: "push", speed: 6, face: -1 });
    }
    await dirt;
    s.dig = 1;
    s.digging = false;
    p.pos.set(M.x, 1, M.y);
    await flyPearl(p, { x: p.rest.x, y: p.rest.y, z: p.rest.z }, 0.9, 14);
    p.mode = "free";
    vfx.spawn("collect-burst", M.x, M.y, { height: 6 });
    chime();
    pebble.go({ x: 116, y: 104 }, { speed: 45 }).then(() => (pebble.scripted = false));
    advance("Pebble menemukan mutiara emas! ");
  }

  async function openClam() {
    const p = pearl("clam");
    await lumi.flyTo(P.CLAM_SPOT);
    await tween(0.7, (k) => (s.clam = Math.sin(k * Math.PI * 3) * 0.06 * (1 - k)), ease.linear);
    await tween(1.6, (k) => (s.clam = k), ease.out);
    p.mode = "free";
    vfx.spawn("collect-burst", P.CLAM.x, P.CLAM.y, { height: 6 });
    chime();
    advance("Kerangnya penasaran dengan cahaya Lumi dan terbuka! Ada mutiara biru di dalamnya. ");
  }

  async function pickUp(p) {
    await lumi.flyTo(spotOf[p.id]);
    await grab(p);
  }

  async function place() {
    const p = s.carry, slot = placed();
    await lumi.flyTo(P.LIGHT_SPOT);
    s.carry = null;
    p.slot = slot;
    const to = P.SOCKETS[slot];
    await flyPearl(p, { x: to.x, y: to.y, z: to.z }, 1.5, 12);
    p.mode = "placed";
    vfx.spawn("collect-burst", to.x, to.z, { height: to.y });
    chime();
    const n = placed();
    if (n === 3) return finale();
    advance(n === 1 ? "Satu mutiara bersinar di mercusuar! Tinggal dua lagi. " : "Dua mutiara bersinar! Tinggal satu lagi. ");
  }

  async function finale() {
    say("Tiga mutiara bersinar terang... Lampu mercusuar menyala!", 5);
    await wait(0.7);
    await tween(1.8, (k) => (s.lamp = k), ease.in);
    vfx.spawn("collect-burst", P.LAMP.x, P.LAMP.z, { height: P.LAMP.y });
    chime();
    s.beam = 1;
    await wait(1.2);
    say("Lihat! Perahu kecil melihat cahaya dan pulang ke dermaga.", 6);
    lumi.flyTo({ x: 96, y: 132 });
    await tween(5.5, (k) => (s.boat = k), ease.inOut);
    bloop();
    pebble.scripted = true;
    pebble.go({ x: pebble.x, y: pebble.y }, { hop: 0.5 }).then(() => pebble.go({ x: pebble.x, y: pebble.y }, { hop: 0.5 }));
    await celebrate("Hore! Mercusuar kecil menyala dan perahu pulang dengan selamat!");
  }

  function onAction(tag) {
    const step = api.step;
    if (step === "done") return;
    switch (tag) {
      case "stack": {
        const p = pearl("stack");
        if (p.mode !== "nest") say("Sarang burung camar sudah kosong. Mutiaranya sudah Lumi ambil.");
        else if (s.carry) busyHands();
        else act(takeNest);
        break;
      }
      case "mound": {
        const p = pearl("mound");
        if (p.mode === "buried") act(dig);
        else if (p.mode === "free") s.carry ? busyHands() : act(() => pickUp(p));
        else say("Pebble sudah menggali gundukan pasir ini.");
        break;
      }
      case "pebble":
        if (pearl("mound").mode === "buried") act(dig);
        else say("Pebble senang bermain pasir di pantai!");
        break;
      case "clam": {
        const p = pearl("clam");
        if (p.mode === "shut") {
          if (lumi.glowing) act(openClam);
          else {
            bloop();
            if (s.carry) say("Kerangnya tertutup rapat. Kerang itu suka cahaya. Coba tekan Cahaya di dekatnya!");
            else {
              lead = "Hmm, kerangnya tidak mau membuka. ";
              goTo("kerang");
              lead = "";
            }
          }
        } else if (p.mode === "free") s.carry ? busyHands() : act(() => pickUp(p));
        else say("Kerang raksasa membuka mulutnya, senang sekali.");
        break;
      }
      case "glow":
        if (lumi.glowing && pearl("clam").mode === "shut") {
          if (near(P.CLAM, 48)) act(openClam);
          else if (step === "kerang") say("Lumi sudah bersinar! Sekarang terbang ke kerang raksasa.");
        }
        break;
      case "lighthouse":
        if (s.carry) act(place);
        else say(`Lampu mercusuar butuh tiga mutiara bercahaya. Sudah terpasang ${placed()}. Ayo cari lagi!`);
        break;
      case "crab":
        s.crab.tickle = 1.6;
        bloop();
        say("Hihi! Kepitingnya geli dan menari.", 4);
        break;
      case "boat":
        say(s.lamp > 0 ? "Perahu kecil sudah pulang!" : "Perahu kecil tersesat. Dia menunggu lampu mercusuar menyala supaya bisa pulang ke dermaga.");
        break;
      case "castle":
        say("Istana pasir buatan Pebble. Bagus sekali!");
        break;
    }
  }

  function goalPoint(goal) {
    if (goal === "next") {
      const todo = s.pearls.filter((p) => WAITING.includes(p.mode));
      return todo.length ? spotOf[todo[0].id] : P.LIGHT_SPOT;
    }
    if (goal === "pebble") return { x: pebble.x, y: pebble.y };
    if (goal === "clam" && near(P.CLAM, 40) && !lumi.glowing) return ui.glowButton;
    if (goal === "free") {
      const p = s.pearls.find((q) => q.mode === "free");
      return p ? spotOf[p.id] : null;
    }
    if (goal === "stack") return P.STACK_SPOT;
    if (goal === "clam") return P.CLAM_SPOT;
    if (goal === "lighthouse") return P.LIGHT_SPOT;
    return null;
  }

  function update() {
    if (acting || api.step === "done" || !lumi.glowing || lumi.locked) return;
    if (pearl("clam").mode === "shut" && near(P.CLAM, 30)) act(openClam);
  }

  return { first: "cari", steps, onAction, goalPoint, update };
}
