import { Sprite } from "../engine/sheet.js";

const BOUNDS = { x0: 12, x1: 468, y0: 22, y1: 244 };

function sprite(lib, map, start) {
  const anims = {};
  for (const [k, v] of Object.entries(map)) anims[k] = lib[v];
  return new Sprite(anims, start);
}

export class Lumi {
  constructor(lib) {
    this.view = sprite(lib, {
      hover: "fairy-hover", fly: "fairy-fly", glow: "fairy-glow", cheer: "fairy-cheer",
      carry: "fairy-carry", carryCrank: "fairy-carry-crank", bump: "fairy-bump",
    }, "hover");
    this.x = 250;
    this.y = 120;
    this.vx = 0;
    this.vy = 0;
    this.auto = null;
    this.glowing = false;
    this.carrying = false;
    this.oneShot = 0;
    this.oneShotDone = null;
    this.locked = false;
    this.bounds = BOUNDS;
    this.face = { x: 1, y: 0 };
  }

  flyTo(p, speed = 150) {
    if (this.auto) this.auto.done(false);
    return new Promise((done) => (this.auto = { x: p.x, y: p.y, speed, done }));
  }

  act(name, seconds) {
    this.view.play(name, true);
    this.oneShot = seconds ?? this.view.duration;
    return new Promise((r) => (this.oneShotDone = r));
  }

  cheer() {
    return this.act("cheer");
  }

  update(dt, input) {
    let moving = false;
    if (this.auto) {
      const dx = this.auto.x - this.x, dy = this.auto.y - this.y, d = Math.hypot(dx, dy);
      this.stuck = (this.stuck ?? 0) + (Math.abs(d - (this.lastD ?? Infinity)) < 0.01 ? dt : -this.stuck);
      this.lastD = d;
      if (d < 1.5 || this.stuck > 0.6) {
        this.stuck = 0;
        this.lastD = Infinity;
        const a = this.auto;
        this.auto = null;
        a.done(true);
      } else {
        const step = Math.min(d, this.auto.speed * dt);
        this.x += (dx / d) * step;
        this.y += (dy / d) * step;
        this.face = { x: dx / d, y: dy / d };
        if (Math.abs(dx) > 0.5) this.view.flip = dx < 0;
        moving = true;
      }
      this.vx = this.vy = 0;
    } else if (!this.locked) {
      const v = input.vector(), accel = 900, max = 95;
      this.vx += v.x * accel * dt;
      this.vy += v.y * accel * dt;
      const drag = v.x || v.y ? 0.86 : 0.8;
      this.vx *= Math.pow(drag, dt * 60);
      this.vy *= Math.pow(drag, dt * 60);
      const sp = Math.hypot(this.vx, this.vy);
      if (sp > max) { this.vx *= max / sp; this.vy *= max / sp; }
      const B = this.bounds;
      this.x = Math.min(B.x1, Math.max(B.x0, this.x + this.vx * dt));
      this.y = Math.min(B.y1, Math.max(B.y0, this.y + this.vy * dt));
      if (Math.abs(this.vx) > 8) this.view.flip = this.vx < 0;
      moving = sp > 20;
      if (sp > 20) this.face = { x: this.vx / sp, y: this.vy / sp };
    }
    if (this.collide) this.collide(this);
    if (this.oneShot > 0) {
      this.oneShot -= dt;
      if (this.oneShot <= 0 && this.oneShotDone) {
        const r = this.oneShotDone;
        this.oneShotDone = null;
        r();
      }
    } else if (this.carrying) this.view.play(this.carrying === "crank" ? "carryCrank" : "carry");
    else if (moving) this.view.play("fly");
    else this.view.play(this.glowing ? "glow" : "hover");
    this.view.update(dt);
  }
}

export class Pebble {
  constructor(lib) {
    this.view = sprite(lib, { idle: "mouse-idle", walk: "mouse-walk", push: "mouse-push" }, "idle");
    this.x = 390;
    this.y = 0;
    this.move = null;
    this.scripted = false;
    this.stops = [390, 330, 440, 300];
    this.i = 0;
    this.wait = 2;
  }

  go(p, { speed = 45, anim = "walk", hop = 0, carry = null, face = null } = {}) {
    if (this.move) this.move.done();
    const from = { x: this.x, y: this.y }, dist = Math.hypot(p.x - from.x, p.y - from.y) || 1;
    return new Promise((done) => {
      this.move = { from, to: { x: p.x, y: p.y }, t: 0, dur: hop ? 0.55 : dist / speed, anim, hop, carry, face, done };
    });
  }

  update(dt) {
    if (this.move) {
      const m = this.move;
      m.t = Math.min(1, m.t + dt / m.dur);
      this.x = m.from.x + (m.to.x - m.from.x) * m.t;
      this.y = m.from.y + (m.to.y - m.from.y) * m.t - (m.hop ? Math.sin(m.t * Math.PI) * m.hop : 0);
      m.carry?.(this.x, this.y);
      const dir = m.face ?? Math.sign(m.to.x - m.from.x);
      if (dir) this.view.flip = dir < 0;
      this.view.play(m.hop ? "idle" : m.anim);
      if (m.t >= 1) {
        this.move = null;
        this.view.play("idle");
        m.done();
      }
    } else if (!this.scripted) {
      if (this.wait > 0) {
        this.wait -= dt;
        this.view.play("idle");
        if (this.wait <= 0) this.i = (this.i + 1) % this.stops.length;
      } else {
        const tx = this.stops[this.i], d = tx - this.x;
        if (Math.abs(d) < 1) this.wait = 2 + (this.i % 2);
        else {
          this.x += Math.sign(d) * Math.min(Math.abs(d), 40 * dt);
          this.view.flip = d < 0;
          this.view.play("walk");
        }
      }
    }
    this.view.update(dt);
  }
}

export class Tock {
  constructor(lib) {
    this.view = sprite(lib, { idle: "owl-idle", hint: "owl-hint" }, "idle");
    this.x = 118;
    this.y = 30;
    this.left = 0;
  }

  hint() {
    this.view.play("hint", true);
    this.left = this.view.duration * 2;
  }

  update(dt) {
    if (this.left > 0) {
      this.left -= dt;
      if (this.left <= 0) this.view.play("idle");
    }
    this.view.update(dt);
  }
}

const CAT_ACTS = { swat: 0.9, pounce: 1.5, sit: 1.6, purr: 2.6, stretch: 1.9, hiss: 1.5, look: 1.6, stir: 1.4 };

export class Biscuit {
  constructor(lib) {
    this.view = sprite(lib, { sleep: "cat-sleep", stir: "cat-stir" }, "sleep");
    this.x = 346;
    this.y = 247;
    this.calm = 0;
    this.scripted = false;
    this.mode = "sleep";
    this.state = "sleep";
    this.stateT = 0;
    this.stateDur = 0;
    this.move = null;
    this.task = null;
    this.sitting = false;
    this.face = 1;
    this.height = 0;
    this.jumpY = 0;
    this.backHeight = 8.6;
    this.lookX = null;
    this.lookY = null;
  }

  setState(name, dur = 0) {
    if (name !== this.state) {
      this.state = name;
      this.stateT = 0;
    }
    this.stateDur = dur;
  }

  rest() {
    return this.mode === "sleep" ? "sleep" : this.sitting ? "sit" : "idle";
  }

  run(name, dur, end = null) {
    if (this.task) this.task.done();
    if (this.move) {
      const m = this.move;
      this.move = null;
      this.jumpY = 0;
      m.done();
    }
    this.state = "";
    this.setState(name, dur);
    return new Promise((done) => (this.task = { name, dur, t: 0, end, done }));
  }

  wake() {
    if (this.mode === "awake" && !this.task) return Promise.resolve();
    return this.run("wake", 2.4, () => (this.mode = "awake"));
  }

  sleep() {
    if (this.mode === "sleep" && !this.task) return Promise.resolve();
    return this.run("curl", 1.3, () => (this.mode = "sleep"));
  }

  act(name, seconds) {
    return this.run(name, seconds ?? CAT_ACTS[name] ?? 1);
  }

  go(p, { speed = 45, anim = "walk", hop = 0, carry = null, face = null } = {}) {
    if (this.move) this.move.done();
    if (this.task) {
      const k = this.task;
      this.task = null;
      k.end?.();
      k.done();
    }
    const from = { x: this.x, y: this.y }, dist = Math.hypot(p.x - from.x, p.y - from.y) || 1;
    return new Promise((done) => {
      this.move = { from, to: { x: p.x, y: p.y }, t: 0, dur: hop ? Math.max(0.6, dist / 120) : dist / speed, anim, hop, carry, face, done };
    });
  }

  update(dt, lumi) {
    if (lumi) {
      this.lookX = lumi.x;
      this.lookY = lumi.y;
    }
    this.stateT += dt;
    if (this.move) {
      const m = this.move;
      m.t = Math.min(1, m.t + dt / m.dur);
      this.x = m.from.x + (m.to.x - m.from.x) * m.t;
      this.y = m.from.y + (m.to.y - m.from.y) * m.t;
      this.jumpY = m.hop ? Math.sin(m.t * Math.PI) * m.hop : 0;
      m.carry?.(this.x, this.y);
      const dir = m.face ?? Math.sign(m.to.x - m.from.x);
      if (dir) this.face = dir;
      this.setState(m.hop ? "jump" : m.anim === "sneak" ? "sneak" : "walk", m.dur);
      if (m.t >= 1) {
        this.move = null;
        this.jumpY = 0;
        this.setState(this.rest());
        m.done();
      }
    } else if (this.task) {
      const k = this.task;
      k.t += dt;
      if (k.t >= k.dur) {
        this.task = null;
        k.end?.();
        this.setState(this.rest());
        k.done();
      }
    } else if (!this.scripted) {
      if (lumi && Math.hypot(lumi.x - this.x, lumi.y - this.y) < 34) this.calm = 1.2;
      else this.calm -= dt;
      this.view.play(this.calm > 0 ? "stir" : "sleep");
      this.setState(this.calm > 0 ? "stir" : "sleep");
    } else this.setState(this.rest());
    this.view.update(dt);
  }
}
