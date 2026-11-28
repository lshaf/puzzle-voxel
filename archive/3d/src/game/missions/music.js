import * as THREE from "three";
import { tween, wait, ease } from "../tween.js";
import { NOTES, tine, chime, bloop } from "../../audio/sfx.js";

const TUNE = ["red", "blue", "green"];
const COLOR_NAME = { red: "merah", blue: "biru", green: "hijau" };

const STEPS = {
  box: {
    goal: "musicbox",
    hint: "Kotak musik di meja kerja tidak mau berbunyi. Terbang ke sana dan lihat kenapa!",
  },
  hole: {
    goal: "hole",
    hint: "Lubang tikus ada di dinding kiri. Putar ruangan ke Kanan supaya kelihatan, lalu ketuk lubangnya.",
  },
  glow: {
    goal: "glow",
    hint: "Gelap sekali di dalam lubang! Lumi bisa bersinar. Ketuk tombol Cahaya!",
  },
  fetch: {
    goal: "pebble",
    hint: "Ada engkol di dalam! Lubangnya terlalu kecil untuk sayap Lumi. Ketuk Pebble supaya dia mengambilnya.",
  },
  carry: {
    goal: "crank",
    hint: "Pebble menemukan engkolnya! Ketuk engkol supaya Lumi membawanya.",
  },
  attach: {
    goal: "musicbox",
    hint: "Bawa engkolnya ke kotak musik. Ketuk kotak musiknya!",
  },
  repeat: {
    goal: "note",
    hint: "Dengar lagunya? Ketuk balok huruf dengan urutan yang sama! Ketuk kotak musik untuk mendengar lagi.",
  },
};

const HOLE_FRONT = new THREE.Vector3(-138, 16, 30);
const HOLE_DOOR = new THREE.Vector3(-150, 0.5, 30);
const HOLE_IN = new THREE.Vector3(-162, 0.5, 30);
const CRANK_DROP = new THREE.Vector3(-124, 2, 40);

export default function musicMission(ctx, api) {
  const { props, room, lumi, pebble, vfx, ui, music, views } = ctx;
  const holeInView = () => views.state.name === "right" && views.state.t >= 1;
  const { say, shown, goTo, run, celebrate } = api;
  const v = new THREE.Vector3();
  let progress = 0;
  let misses = 0;
  let crankSpin = false;

  props.mbCrank.visible = false;
  props.mbLid.rotation.x = -0.15;

  function flash(name, seconds = 0.45) {
    const m = props.notes[name].material;
    m.emissive.set(name === "red" ? "#ff6a6a" : name === "blue" ? "#6a8aff" : "#8aff6a");
    tween(seconds, (k) => m.emissiveIntensity = 1 - k, ease.in);
    tine(NOTES[name]);
  }

  async function playTune() {
    music?.duck(TUNE.length * 0.7 + 1.5);
    crankSpin = true;
    await wait(0.3);
    for (const n of TUNE) {
      flash(n, 0.6);
      await wait(0.7);
    }
    crankSpin = false;
    await wait(0.2);
  }

  async function inspectBox() {
    await lumi.flyTo(props.musicbox.localToWorld(new THREE.Vector3(16, 18, 10)));
    bloop();
    say("Engkolnya hilang! Tadi Pebble melihat sesuatu menggelinding ke lubang tikus.");
    await wait(2.5);
    goTo("hole");
  }

  async function lookInHole() {
    await lumi.flyTo(HOLE_FRONT);
    if (lumi.glowing) return reveal();
    goTo("glow");
  }

  async function reveal() {
    if (lumi.pos.distanceTo(HOLE_FRONT) > 4) await lumi.flyTo(HOLE_FRONT);
    props.holeLight.intensity = 900;
    props.hole.material.color.set("#3b2418");
    props.looseCrank.visible = true;
    vfx.spawn("collect-burst", props.looseCrank.position.clone().add(new THREE.Vector3(6, -4, 0)));
    chime();
    goTo("fetch");
  }

  async function fetch() {
    pebble.scripted = true;
    lumi.flyTo(HOLE_FRONT.clone().add(new THREE.Vector3(10, 10, 14)));
    await pebble.go(HOLE_DOOR, { speed: 70 });
    await pebble.go(HOLE_IN, { speed: 30 });
    pebble.view.sprite.visible = false;
    await wait(0.9);
    pebble.view.sprite.visible = true;
    const c = props.looseCrank;
    c.position.copy(pebble.pos).add(new THREE.Vector3(8, 3, 0));
    await pebble.go(HOLE_DOOR.clone().add(new THREE.Vector3(18, 0, 8)), { speed: 35, carry: c });
    await tween(0.3, (k) => c.position.lerp(CRANK_DROP, k));
    c.rotation.set(0, 0.6, 0);
    props.holeLight.intensity = 0;
    props.hole.material.color.set("#0c0910");
    lumi.glowing = false;
    ui.setGlow(false);
    vfx.spawn("poof", CRANK_DROP.clone());
    await pebble.go(HOLE_DOOR.clone().add(new THREE.Vector3(6, 0, -12)), { speed: 40 });
    goTo("carry");
  }

  async function takeCrank() {
    await lumi.flyTo(props.looseCrank.position.clone().add(new THREE.Vector3(4, 14, 6)));
    vfx.spawn("collect-burst", props.looseCrank.position.clone());
    props.looseCrank.visible = false;
    lumi.carrying = "crank";
    goTo("attach");
  }

  async function attach() {
    await lumi.flyTo(props.musicbox.localToWorld(new THREE.Vector3(22, 10, 6)));
    lumi.carrying = false;
    props.mbCrank.visible = true;
    vfx.spawn("poof", props.musicbox.localToWorld(new THREE.Vector3(14, 4, 0)));
    await tween(0.6, (k) => (props.mbLid.rotation.x = -0.15 - 0.75 * k), ease.out);
    await lumi.flyTo(new THREE.Vector3(70, 112, -30));
    await playTune();
    progress = 0;
    goTo("repeat");
  }

  async function wrong() {
    misses += 1;
    bloop();
    say(misses >= 2
      ? `Hampir! Urutannya: ${TUNE.map((n) => COLOR_NAME[n]).join(", ")}. Dengarkan sekali lagi, ya!`
      : "Hmm, belum tepat. Dengarkan lagunya sekali lagi, ya!");
    await wait(1.2);
    await playTune();
    progress = 0;
  }

  async function openDrawer() {
    await wait(0.4);
    chime();
    const d = props.drawer, z0 = d.position.z;
    await tween(0.9, (k) => (d.position.z = z0 + 18 * k), ease.out);
    vfx.spawn("collect-burst", props.star.getWorldPosition(new THREE.Vector3()));
    await lumi.flyTo(props.star.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(6, 16, 10)));
    await celebrate("Hore! Laci rahasia terbuka. Ada bintang ajaib di dalamnya!");
  }

  function tapNote(name) {
    if (api.step !== "repeat") {
      tine(NOTES[name], 0, 0.3);
      if (api.step === "box") say("Balok huruf ini bisa berbunyi? Coba lihat kotak musiknya dulu.");
      return true;
    }
    flash(name);
    if (name === TUNE[progress]) {
      progress += 1;
      if (progress === TUNE.length) run(openDrawer);
    } else run(wrong);
    return true;
  }

  function onTap(tag) {
    const step = api.step;
    if (tag?.startsWith("note-")) return tapNote(tag.slice(5));
    switch (tag) {
      case "musicbox":
        if (step === "box") run(inspectBox);
        else if (step === "attach") run(attach);
        else if (step === "repeat") run(async () => { await playTune(); progress = 0; });
        else api.hint();
        return true;
      case "hole":
        if (step === "hole" || step === "glow") run(lookInHole);
        else if (step === "box") say("Lubang tikus Pebble. Gelap sekali di dalamnya!");
        else api.hint();
        return true;
      case "glow":
        if (lumi.glowing && (step === "glow" || step === "hole")) run(reveal);
        return true;
      case "pebble":
        if (step === "fetch") run(fetch);
        else say("Pebble siap membantu kalau dibutuhkan!");
        return true;
      case "crank":
        if (step === "carry") run(takeCrank);
        return true;
      case "drawer":
      case "star":
        if (step !== "repeat") say("Lacinya terkunci rapat. Mungkin ada rahasianya...");
        return true;
      default:
        return false;
    }
  }

  function goalPoint(goal) {
    switch (goal) {
      case "musicbox": return props.musicbox.localToWorld(v.set(0, 14, 0));
      case "hole": return holeInView() ? props.hole.getWorldPosition(v).add(new THREE.Vector3(4, 6, 0)) : null;
      case "glow": return ui.glowButton;
      case "pebble": return v.copy(pebble.pos).add(new THREE.Vector3(0, 14, 0));
      case "crank": return props.looseCrank.getWorldPosition(v).add(new THREE.Vector3(0, 4, 0));
      case "note": return props.notes[TUNE[progress]].getWorldPosition(v).add(new THREE.Vector3(0, 6, 0));
      default: return null;
    }
  }

  function update(dt) {
    if (crankSpin) props.mbCrank.rotation.x += dt * 8;
    props.star.rotation.y += dt * 2;
  }

  return {
    first: "box",
    steps: STEPS,
    goalPoint,
    onTap,
    update,
    hint: (step) => (step === "hole" && !holeInView() ? "Lubang tikusnya tidak kelihatan dari sini. Ketuk tombol Kanan untuk memutar ruangan." : null),
  };
}
