import { audio } from "../../../audio/context.js";
import { tine } from "../../../audio/sfx.js";
import { NOTE_FREQ } from "./palette.js";

let noiseBuf = null, cave = null;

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

export function startCave() {
  if (cave) return;
  const { ctx, sfxBus } = audio();
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx);
  src.loop = true;
  f.type = "lowpass";
  f.frequency.value = 220;
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.025, ctx.currentTime, 2);
  src.connect(f).connect(g).connect(sfxBus);
  src.start();
  cave = { f, g };
}

export function clack(gain = 0.08) {
  burst({ type: "bandpass", freq: 1800, q: 3, gain, dur: 0.04 });
  burst({ type: "bandpass", freq: 900, q: 2, gain: gain * 0.7, dur: 0.05, when: 0.07 });
}

export function rumble(dur = 1) {
  burst({ type: "lowpass", freq: 180, q: 0.7, gain: 0.12, attack: 0.1, dur });
}

export function thunk() {
  burst({ type: "lowpass", freq: 260, q: 1, gain: 0.24, attack: 0.004, dur: 0.3, sweep: 0.4 });
  tone(140, { type: "triangle", gain: 0.06, dur: 0.3, to: 90 });
}

export function ding(gain = 0.22) {
  tine(880, 0, gain);
  tine(1320, 0.02, gain * 0.4);
}

export function creak() {
  for (let i = 0; i < 3; i++) tone(240 + i * 30, { type: "sawtooth", gain: 0.02, dur: 0.14, when: i * 0.15, to: 180 });
}

export function clunk() {
  burst({ type: "bandpass", freq: 600, q: 2, gain: 0.2, dur: 0.12 });
  tone(300, { type: "square", gain: 0.03, dur: 0.1, to: 200 });
}

export function squeak(n = 3) {
  for (let i = 0; i < n; i++) tone(2400 + Math.random() * 900, { type: "sine", gain: 0.025, dur: 0.07, when: i * 0.11 + Math.random() * 0.05, to: 3200 });
}

export function pop() {
  tone(900, { type: "sine", gain: 0.08, dur: 0.08, to: 300 });
  burst({ type: "highpass", freq: 3000, q: 0.7, gain: 0.05, dur: 0.06 });
}

export function blub(n = 3) {
  for (let i = 0; i < n; i++) {
    const f = 300 + Math.random() * 400;
    tone(f, { gain: 0.05, dur: 0.12, when: i * 0.09, to: f * 2 });
  }
}

export function swish() {
  burst({ type: "bandpass", freq: 700, q: 0.6, gain: 0.16, attack: 0.06, dur: 0.7, sweep: 0.4 });
}

export function sparkle() {
  [1318, 1568, 2093].forEach((f, i) => tone(f, { gain: 0.04, dur: 0.5, when: i * 0.05 }));
}

export function sprout() {
  [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", gain: 0.06, dur: 0.4, when: i * 0.07 }));
}

export function sneeze() {
  burst({ type: "bandpass", freq: 1400, q: 0.8, gain: 0.12, attack: 0.1, dur: 0.25, when: 0.3 });
  burst({ type: "highpass", freq: 2500, q: 0.6, gain: 0.2, dur: 0.18, when: 0.6 });
}

export function mew() {
  tone(700, { type: "triangle", gain: 0.05, dur: 0.35, to: 1100 });
  tone(1000, { type: "triangle", gain: 0.04, dur: 0.3, when: 0.3, to: 640 });
}

export function note(mask, when = 0, gain = 0.3) {
  tine(NOTE_FREQ[mask] ?? 600, when, gain);
}

export function buzz() {
  tone(220, { type: "triangle", gain: 0.06, dur: 0.18, to: 180 });
  tone(196, { type: "triangle", gain: 0.05, dur: 0.22, when: 0.16, to: 160 });
}

export function echo() {
  for (let i = 0; i < 4; i++) tone(660, { type: "sine", gain: 0.06 / (i + 1), dur: 0.4, when: i * 0.35, to: 640 });
}

export function drip() {
  const f = 1200 + Math.random() * 900;
  tone(f, { type: "sine", gain: 0.03, dur: 0.12, to: f * 1.8 });
}

export function tink() {
  const f = 2200 + Math.random() * 1400;
  tone(f, { type: "sine", gain: 0.015, dur: 0.6 });
}

export function hum() {
  tone(220, { type: "sine", gain: 0.08, dur: 1.6, to: 330 });
  tone(330, { type: "sine", gain: 0.05, dur: 1.4, when: 0.3, to: 440 });
}
