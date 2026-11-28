import * as THREE from "three";
import { SheetSprite } from "../sprites/sheet.js";
import { ROOM } from "../room/workshop.js";

const LIFT = 4;
const a = new THREE.Vector3(), b = new THREE.Vector3(), tmp = new THREE.Vector3();

const DIRS = ["side", "front", "back"];
const FACE_ON = 0.6;
const flat = new THREE.Vector3();

class Actor {
  constructor(lib, anims, start, pos, { heading = new THREE.Vector3(1, 0, 0), facesRight = true } = {}) {
    const list = {};
    for (const [k, v] of Object.entries(anims)) for (const d of DIRS) list[`${k}:${d}`] = lib[`${v}-${d}`] ?? lib[v];
    this.dir = "side";
    this.logical = start;
    this.view = new SheetSprite(list, `${start}:side`);
    this.pos = pos.clone();
    this.heading = heading.clone().normalize();
    this.facesRight = facesRight;
    this.view.sprite.userData.actor = this;
  }

  play(name, restart = false) {
    this.logical = name;
    this.view.play(`${name}:${this.dir}`, restart);
  }

  get duration() {
    return this.view.duration;
  }

  face(dir) {
    if (dir.x * dir.x + dir.z * dir.z < 1e-6) return;
    this.heading.set(dir.x, 0, dir.z).normalize();
  }

  place(views) {
    const cam = views.camera, toCam = views.toCamera();
    flat.set(toCam.x, 0, toCam.z).normalize();
    const toward = this.heading.dot(flat);
    const dir = toward > FACE_ON ? "front" : toward < -FACE_ON ? "back" : "side";
    if (dir !== this.dir) {
      this.dir = dir;
      this.view.play(`${this.logical}:${dir}`, false, true);
    }
    if (dir === "side") {
      const dx = b.copy(this.pos).add(this.heading).project(cam).x - a.copy(this.pos).project(cam).x;
      if (Math.abs(dx) > 1e-5) this.view.setFlip(this.facesRight ? dx < 0 : dx > 0);
    } else this.view.setFlip(false);
    this.view.sprite.position.copy(this.pos).addScaledVector(toCam, LIFT);
  }
}

export class Lumi extends Actor {
  constructor(lib) {
    super(lib, {
      hover: "fairy-hover", fly: "fairy-fly", glow: "fairy-glow", cheer: "fairy-cheer",
      carry: "fairy-carry", carryCrank: "fairy-carry-crank", wet: "fairy-walk-wet", bump: "fairy-bump",
    }, "hover", new THREE.Vector3(30, 118, -36));
    this.target = null;
    this.arrive = null;
    this.speed = 150;
    this.glowing = false;
    this.carrying = false;
    this.oneShot = 0;
    this.oneShotDone = null;
  }

  flyTo(p) {
    this.target = new THREE.Vector3(
      THREE.MathUtils.clamp(p.x, -ROOM.w / 2 + 10, ROOM.w / 2 - 10),
      THREE.MathUtils.clamp(p.y, 10, ROOM.h - 8),
      THREE.MathUtils.clamp(p.z, -ROOM.d / 2 + 8, ROOM.d / 2 - 8),
    );
    this.oneShot = 0;
    if (this.arrive) this.arrive(false);
    return new Promise((res) => (this.arrive = res));
  }

  act(name, seconds) {
    this.target = null;
    this.play(name, true);
    this.oneShot = seconds ?? this.duration;
    return new Promise((res) => (this.oneShotDone = res));
  }

  cheer() {
    return this.act("cheer");
  }

  toggleGlow() {
    this.glowing = !this.glowing;
  }

  update(dt, views) {
    const s = this.view;
    if (this.target) {
      const d = tmp.subVectors(this.target, this.pos), len = d.length();
      if (len < 1.5) {
        this.target = null;
        const r = this.arrive;
        this.arrive = null;
        if (r) r(true);
      } else {
        this.pos.addScaledVector(d, Math.min(1, (this.speed * dt) / len));
        this.face(d);
      }
    }
    if (this.oneShot > 0) {
      this.oneShot -= dt;
      if (this.oneShot <= 0 && this.oneShotDone) {
        const r = this.oneShotDone;
        this.oneShotDone = null;
        r();
      }
    } else if (this.carrying) this.play(this.carrying === "crank" ? "carryCrank" : "carry");
    else if (this.target) this.play("fly");
    else this.play(this.glowing ? "glow" : "hover");
    s.update(dt);
    this.place(views);
  }
}

export class Tock extends Actor {
  constructor(lib) {
    super(lib, { idle: "owl-idle", hint: "owl-hint" }, "idle", new THREE.Vector3(-50, 163, -82));
    this.hintLeft = 0;
  }

  hint() {
    this.play("hint", true);
    this.hintLeft = this.duration * 2;
  }

  update(dt, views, lumi) {
    if (this.hintLeft > 0) {
      this.hintLeft -= dt;
      if (this.hintLeft <= 0) this.play("idle");
    }
    this.face(tmp.subVectors(lumi.pos, this.pos));
    this.view.sprite.visible = !this.wall || this.wall.visible;
    this.view.update(dt);
    this.place(views);
  }
}

export class Biscuit extends Actor {
  constructor(lib) {
    super(lib, { sleep: "cat-sleep", stir: "cat-stir" }, "sleep", new THREE.Vector3(4, 1.4, 30), {
      heading: new THREE.Vector3(-1, 0, 0),
      facesRight: false,
    });
    this.calm = 0;
  }

  update(dt, views, lumi) {
    const near = Math.hypot(lumi.pos.x - this.pos.x, lumi.pos.z - this.pos.z) < 48 && lumi.pos.y < 60;
    if (near) this.calm = 1.2;
    else this.calm -= dt;
    this.play(this.calm > 0 ? "stir" : "sleep");
    this.view.update(dt);
    this.place(views);
  }
}

export class Pebble extends Actor {
  constructor(lib) {
    super(lib, { idle: "mouse-idle", walk: "mouse-walk", push: "mouse-push" }, "idle", new THREE.Vector3(-146, 0.5, 30));
    this.stops = [new THREE.Vector3(-146, 0.5, 30), new THREE.Vector3(-128, 0.5, 40), new THREE.Vector3(-70, 0.5, 74), new THREE.Vector3(-128, 0.5, 64)];
    this.i = 0;
    this.wait = 2;
    this.scripted = false;
    this.move = null;
  }

  go(goal, { speed = 45, anim = "walk", hop = 0, carry = null, face = null } = {}) {
    if (this.move) this.move.done();
    const from = this.pos.clone(), dist = from.distanceTo(goal) || 1;
    return new Promise((done) => {
      this.move = { from, goal: goal.clone(), t: 0, dur: hop ? 0.55 : dist / speed, anim, hop, carry, face, done, offset: carry ? carry.position.clone().sub(from) : null };
    });
  }

  update(dt, views) {
    if (this.move) {
      const m = this.move;
      m.t = Math.min(1, m.t + dt / m.dur);
      this.pos.lerpVectors(m.from, m.goal, m.t);
      if (m.hop) this.pos.y += Math.sin(m.t * Math.PI) * m.hop;
      if (m.carry) m.carry.position.copy(this.pos).add(m.offset);
      this.face(m.face ?? tmp.subVectors(m.goal, m.from));
      this.play(m.hop ? "idle" : m.anim);
      if (m.t >= 1) {
        this.move = null;
        this.play("idle");
        m.done();
      }
    } else if (this.scripted) {
      this.play("idle");
    } else if (this.wait > 0) {
      this.wait -= dt;
      this.play("idle");
      if (this.wait <= 0) this.i = (this.i + 1) % this.stops.length;
    } else {
      const goal = this.stops[this.i], d = tmp.subVectors(goal, this.pos), len = d.length();
      if (len < 1) {
        this.wait = 2 + (this.i % 2);
      } else {
        this.pos.addScaledVector(d, Math.min(1, (45 * dt) / len));
        this.face(d);
        this.play("walk");
      }
    }
    this.view.update(dt);
    this.place(views);
  }
}
