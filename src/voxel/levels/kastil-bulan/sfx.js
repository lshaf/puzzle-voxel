import { audio } from "../../../audio/context.js";
import { tine } from "../../../audio/sfx.js";
import { STARS } from "./layout.js";

let noiseBuf = null, night = null;

function noise(ctx) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}

function burst({ type = "bandpass", freq = 2000, q = 1, gain = 0.1, attack = 0.002, dur = 0.05, sweep = 0, when = 0 }) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime + when, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx);
  f.type = type;
  f.frequency.setValueAtTime(freq, t);
  if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur);
  f.Q.value = q;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(t, Math.random());
  src.stop(t + dur + 0.05);
}

function tone(freq, { type = "sine", gain = 0.1, dur = 0.3, when = 0, to = 0 } = {}) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function startNight() {
  if (night) return;
  const { ctx, sfxBus } = audio();
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx);
  src.loop = true;
  f.type = "bandpass";
  f.frequency.value = 520;
  f.Q.value = 0.4;
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.014, ctx.currentTime, 3);
  src.connect(f).connect(g).connect(sfxBus);
  src.start();
  night = { f, g };
}

export function note(i, when = 0, gain = 0.3) {
  tine(STARS[i].f, when, gain);
}

export function twinkle(when = 0) {
  [2093, 2637, 3136].forEach((f, i) => tone(f, { gain: 0.02, dur: 0.35, when: when + i * 0.06 }));
}

export function pop() {
  tone(900, { type: "sine", gain: 0.08, dur: 0.08, to: 300 });
  burst({ type: "highpass", freq: 3000, q: 0.7, gain: 0.05, dur: 0.06 });
}

export function cork() {
  tone(420, { type: "sine", gain: 0.12, dur: 0.12, to: 900 });
  burst({ type: "bandpass", freq: 1800, q: 1.2, gain: 0.08, dur: 0.08 });
}

export function swish() {
  burst({ type: "bandpass", freq: 700, q: 0.6, gain: 0.16, attack: 0.06, dur: 0.7, sweep: 0.4 });
}

export function dustPuff() {
  burst({ type: "lowpass", freq: 900, q: 0.5, gain: 0.18, attack: 0.04, dur: 0.9, sweep: 0.3 });
}

export function splash() {
  burst({ type: "lowpass", freq: 1400, q: 0.6, gain: 0.12, attack: 0.01, dur: 0.5, sweep: 0.3 });
  tone(500, { gain: 0.04, dur: 0.2, to: 900 });
}

export function buzz() {
  tone(220, { type: "triangle", gain: 0.06, dur: 0.18, to: 180 });
  tone(196, { type: "triangle", gain: 0.05, dur: 0.22, when: 0.16, to: 160 });
}

export function musicBox() {
  [784, 988, 1175, 988, 784, 1318, 1175, 988].forEach((f, i) => tine(f, i * 0.22, 0.18));
}

export function creak() {
  for (let i = 0; i < 3; i++) tone(240 + i * 30, { type: "sawtooth", gain: 0.018, dur: 0.14, when: i * 0.15, to: 180 });
}

export function clank() {
  tone(620, { type: "square", gain: 0.03, dur: 0.12, to: 400 });
  burst({ type: "bandpass", freq: 2400, q: 3, gain: 0.06, dur: 0.15 });
}

export function thunk() {
  burst({ type: "lowpass", freq: 260, q: 1, gain: 0.22, attack: 0.004, dur: 0.3, sweep: 0.4 });
  tone(560, { type: "triangle", gain: 0.04, dur: 0.5, when: 0.05 });
}

export function mew() {
  tone(700, { type: "triangle", gain: 0.05, dur: 0.35, to: 1100 });
  tone(1000, { type: "triangle", gain: 0.04, dur: 0.3, when: 0.3, to: 640 });
}

export function squeak() {
  tone(1800, { type: "triangle", gain: 0.04, dur: 0.1, to: 2400 });
  tone(2100, { type: "triangle", gain: 0.03, dur: 0.08, when: 0.12, to: 2600 });
}

export function sparkle() {
  [1318, 1568, 2093].forEach((f, i) => tone(f, { gain: 0.04, dur: 0.5, when: i * 0.05 }));
}

export function sprout() {
  [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", gain: 0.06, dur: 0.4, when: i * 0.07 }));
}

export function flutter() {
  for (let i = 0; i < 8; i++) burst({ type: "bandpass", freq: 1200 + (i % 3) * 300, q: 2, gain: 0.03, dur: 0.05, when: i * 0.05 });
}

export function giggle() {
  [880, 1046, 932, 1174, 988].forEach((f, i) => tone(f, { type: "triangle", gain: 0.04, dur: 0.09, when: i * 0.08, to: f * 1.1 }));
}

export function yawn() {
  tone(180, { type: "sine", gain: 0.08, dur: 1.6, to: 120 });
  tone(260, { type: "sine", gain: 0.04, dur: 1.4, when: 0.2, to: 170 });
}
