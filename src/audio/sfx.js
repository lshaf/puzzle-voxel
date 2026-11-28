import { audio } from "./context.js";

export const NOTES = { red: 523.25, green: 659.25, blue: 783.99 };

export function tine(freq, when = 0, gain = 0.5) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime + when;
  const out = ctx.createGain();
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
  out.connect(sfxBus);
  for (const [mult, level] of [[1, 1], [3.01, 0.22], [5.98, 0.08]]) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq * mult;
    g.gain.value = level;
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 1.7);
  }
}

export function chime() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tine(f, i * 0.09, 0.35));
}

export function bloop() {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(330, t);
  o.frequency.exponentialRampToValueAtTime(220, t + 0.18);
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.3);
}

export function chirp() {
  const { ctx, sfxBus } = audio();
  const t0 = ctx.currentTime, base = 4200 + Math.random() * 600, count = 2 + Math.floor(Math.random() * 3);
  for (let i = 0; i < count; i++) {
    const t = t0 + i * 0.07, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = base;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.025, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g).connect(sfxBus);
    o.start(t);
    o.stop(t + 0.06);
  }
}
