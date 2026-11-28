import * as THREE from "three";
import { tween, wait, ease } from "../tween.js";

const STEPS = {
  look: {
    goal: "jar",
    hint: "Ada yang berkilau di dalam toples kaca di atas meja kerja. Terbang ke sana dan lihat!",
  },
  heavy: {
    goal: "pebble",
    hint: "Tutup toplesnya terlalu berat untuk Lumi. Pebble si tikus kuat sekali. Ketuk Pebble!",
  },
  block: {
    goal: "block",
    hint: "Pebble tidak bisa terbang. Ketuk balok huruf supaya Pebble mendorongnya ke dekat bangku.",
  },
  climb: {
    goal: "stool",
    hint: "Sekarang Pebble punya pijakan! Ketuk bangku supaya Pebble bisa memanjat ke toples.",
  },
  key: {
    goal: "key",
    hint: "Kuncinya keluar! Ketuk kuncinya supaya Lumi bisa membawanya.",
  },
  door: {
    goal: "door",
    hint: "Kunci ini untuk membuka apa, ya? Putar ruangan dan cari lubang kunci.",
  },
};

const BLOCK_SPOT = new THREE.Vector3(40, 0, -2);
const STOOL_SEAT = new THREE.Vector3(62, 46.5, -12);
const BENCH_EDGE = new THREE.Vector3(60, 79.2, -44);
const BY_JAR = new THREE.Vector3(34, 79.2, -55);

export default function jarMission({ props, room, lumi, pebble, vfx }, api) {
  const { say, shown, goTo, run, hint, celebrate } = api;
  const v = new THREE.Vector3();

  async function lookAtJar() {
    await lumi.flyTo(props.jar.localToWorld(new THREE.Vector3(18, 16, 8)));
    await lumi.act("bump");
    if (api.step === "look") goTo("heavy");
    else hint();
  }

  async function recruit() {
    pebble.scripted = true;
    await lumi.flyTo(v.copy(pebble.pos).add(new THREE.Vector3(14, 22, 6)));
    await pebble.go(pebble.pos.clone(), { hop: 9 });
    say("Pebble mau bantu! Dia tidak bisa terbang, tapi dia jago mendorong dan memanjat.");
    await wait(1.2);
    goTo("block");
  }

  async function pushBlock() {
    const b = props.block, from = b.position.clone();
    const dir = v.subVectors(BLOCK_SPOT, from).setY(0).normalize().clone();
    const behind = from.clone().addScaledVector(dir, -17).setY(0.5);
    lumi.flyTo(from.clone().add(new THREE.Vector3(-10, 30, 14)));
    await pebble.go(behind, { speed: 70 });
    b.visible = false;
    const end = BLOCK_SPOT.clone().addScaledVector(dir, -17).setY(0.5);
    await pebble.go(end, { speed: 42, anim: "push", carry: b, face: dir });
    b.position.copy(BLOCK_SPOT);
    b.rotation.y = 0;
    b.visible = true;
    vfx.spawn("poof", BLOCK_SPOT.clone().add(new THREE.Vector3(0, 2, 0)));
    goTo("climb");
  }

  async function climb() {
    lumi.flyTo(new THREE.Vector3(80, 110, -30));
    await pebble.go(props.block.position.clone().add(new THREE.Vector3(0, 14.5, 0)), { hop: 12 });
    await pebble.go(STOOL_SEAT, { hop: 16 });
    await pebble.go(BENCH_EDGE, { hop: 16 });
    await pebble.go(BY_JAR, { speed: 50 });
    const left = new THREE.Vector3(-1, 0, 0);
    for (let i = 0; i < 2; i++) {
      await pebble.go(BY_JAR.clone().add(new THREE.Vector3(-3, 0, 0)), { speed: 60, face: left });
      await pebble.go(BY_JAR.clone(), { speed: 40, face: left });
    }
    await tipJar();
    goTo("key");
  }

  async function tipJar() {
    const jar = props.jar, lid = props.lid, key = props.key;
    await tween(0.7, (k) => (jar.rotation.z = (Math.PI / 2) * k), ease.bounce);
    room.attach(lid);
    const lidFrom = lid.position.clone();
    vfx.spawn("poof", lidFrom.clone().add(new THREE.Vector3(-4, -6, 0)));
    tween(1.1, (k) => {
      lid.position.set(Math.max(-2, lidFrom.x - 16 * k), 79 + 7.6, lidFrom.z + 8 * k);
      lid.rotation.set(Math.PI / 2, 0, -k * 5);
    }, ease.out);
    room.attach(key);
    const kFrom = key.position.clone(), kRot = key.rotation.clone();
    await tween(0.8, (k) => {
      key.position.set(THREE.MathUtils.lerp(kFrom.x, -2, k), THREE.MathUtils.lerp(kFrom.y, 79.6, k), THREE.MathUtils.lerp(kFrom.z, -44, k));
      key.rotation.set(THREE.MathUtils.lerp(kRot.x, -Math.PI / 2, k), 0, THREE.MathUtils.lerp(kRot.z, 1.2, k));
      key.scale.setScalar(1 + 0.6 * k);
    }, ease.out);
    vfx.spawn("collect-burst", key.position.clone().add(new THREE.Vector3(0, -2, 0)));
  }

  async function takeKey() {
    await lumi.flyTo(props.key.position.clone().add(new THREE.Vector3(4, 14, 6)));
    vfx.spawn("collect-burst", props.key.position.clone());
    props.key.visible = false;
    lumi.carrying = "key";
    goTo("door");
    if (!shown(props.door)) api.hideMarker();
  }

  async function unlock() {
    const hole = props.door.localToWorld(new THREE.Vector3(56, 70, 14));
    await lumi.flyTo(hole);
    lumi.carrying = false;
    vfx.spawn("collect-burst", props.door.localToWorld(new THREE.Vector3(56, 60, 6)));
    await wait(0.4);
    await tween(1.4, (k) => (props.door.rotation.y = -1.25 * k), ease.inOut);
    await celebrate("Hore! Pintunya terbuka.");
  }

  async function lockedDoor() {
    await lumi.flyTo(props.door.localToWorld(new THREE.Vector3(56, 72, 16)));
    await lumi.act("bump");
    say("Pintunya terkunci. Kita butuh kunci!");
  }

  function onTap(tag) {
    const step = api.step;
    if (tag === "key" && step !== "key") tag = "jar";
    switch (tag) {
      case "jar":
        if (step === "look" || step === "heavy") run(lookAtJar);
        else if (step === "key") run(takeKey);
        else hint();
        return true;
      case "pebble":
        if (step === "look" || step === "heavy") run(recruit);
        else hint();
        return true;
      case "block":
        if (step === "block") run(pushBlock);
        else if (step === "look" || step === "heavy") {
          say("Balok itu terlalu berat untuk peri kecil. Siapa yang cukup kuat untuk mendorongnya?");
          lumi.flyTo(props.block.position.clone().add(new THREE.Vector3(0, 30, 10)));
        } else hint();
        return true;
      case "stool":
        if (step === "climb") run(climb);
        else if (step === "block") say("Pebble tidak bisa melompat setinggi itu dari lantai. Mungkin balok huruf bisa membantu.");
        else return false;
        return true;
      case "key":
        run(takeKey);
        return true;
      case "door":
        if (step === "door") run(unlock);
        else run(lockedDoor);
        return true;
      default:
        return false;
    }
  }

  function goalPoint(goal) {
    switch (goal) {
      case "jar": return props.jar.localToWorld(v.set(7, 12, 0));
      case "pebble": return v.copy(pebble.pos).add(new THREE.Vector3(0, 14, 0));
      case "block": return props.block.localToWorld(v.set(0, 18, 0));
      case "stool": return v.copy(STOOL_SEAT).add(new THREE.Vector3(0, 6, 0));
      case "key": return props.key.localToWorld(v.set(0, 4, 0));
      case "door": return shown(props.door) ? props.door.localToWorld(v.set(56, 70, 6)) : null;
      default: return null;
    }
  }

  return {
    first: "look",
    steps: STEPS,
    goalPoint,
    onTap,
    hint: (step) => (step === "door" && !shown(props.door) ? "Lumi sudah bawa kuncinya! Putar ruangan pakai tombol Kiri, Kanan, atau Belakang sampai pintunya kelihatan." : null),
  };
}
