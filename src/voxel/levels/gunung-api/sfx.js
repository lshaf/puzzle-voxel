import { audio } from "../../../audio/context.js";
import { tine } from "../../../audio/sfx.js";

let noiseBuf = null;

function noise(ctx) {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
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
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.05);
}

function tone({ type = "sine", freq = 440, to = 0, gain = 0.1, attack = 0.01, dur = 0.3, when = 0 }) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function hik() {
  tone({ type: "triangle", freq: 420, to: 900, gain: 0.12, dur: 0.12 });
  burst({ type: "lowpass", freq: 300, q: 1, gain: 0.12, dur: 0.25, sweep: 0.5, when: 0.04 });
}

export function hiss(level = 1) {
  burst({ type: "highpass", freq: 3600, q: 0.5, gain: 0.08 * level, attack: 0.04, dur: 1.6, sweep: 0.5 });
}

export function psst(level = 1) {
  burst({ type: "bandpass", freq: 1800, q: 0.6, gain: 0.05 * level, attack: 0.15, dur: 1.4, sweep: 0.7 });
}

export function blub() {
  for (let i = 0; i < 3; i++) tone({ type: "sine", freq: 180 + Math.random() * 80, to: 320, gain: 0.05, dur: 0.08, when: i * 0.13 });
}

export function whoosh() {
  burst({ type: "bandpass", freq: 700, q: 0.8, gain: 0.08, attack: 0.08, dur: 0.6, sweep: 2.4 });
}

export function splash() {
  burst({ type: "bandpass", freq: 1400, q: 0.7, gain: 0.12, attack: 0.005, dur: 0.5, sweep: 0.4 });
  for (let i = 0; i < 4; i++) tone({ freq: 700 + Math.random() * 500, to: 1400, gain: 0.03, dur: 0.07, when: 0.05 + i * 0.06 });
}

export function gulp() {
  for (let i = 0; i < 2; i++) tone({ type: "sine", freq: 260, to: 140, gain: 0.16, dur: 0.18, when: i * 0.32 });
}

export function dor() {
  burst({ type: "lowpass", freq: 900, q: 0.8, gain: 0.3, attack: 0.002, dur: 0.6, sweep: 0.2 });
  for (let i = 0; i < 6; i++) tone({ type: "triangle", freq: 900 + i * 220, gain: 0.04, dur: 0.12, when: 0.08 + i * 0.05 });
}

export function gnaw() {
  for (let i = 0; i < 5; i++) burst({ freq: 2600 + Math.random() * 1200, q: 3, gain: 0.07, dur: 0.03, when: i * 0.09 });
}

export function thud() {
  burst({ type: "lowpass", freq: 240, q: 1, gain: 0.24, attack: 0.004, dur: 0.35, sweep: 0.4 });
}

export function creak() {
  tone({ type: "sawtooth", freq: 140, to: 90, gain: 0.04, attack: 0.05, dur: 0.6 });
}

export function rumble() {
  burst({ type: "lowpass", freq: 120, q: 0.8, gain: 0.18, attack: 0.2, dur: 1.4, sweep: 0.6 });
}

export function sprout() {
  [392, 494, 587, 784].forEach((f, i) => tone({ type: "triangle", freq: f, gain: 0.07, dur: 0.22, when: i * 0.08 }));
}

export function squeak() {
  tone({ freq: 1900, to: 2600, gain: 0.05, dur: 0.09 });
  tone({ freq: 2100, to: 2900, gain: 0.04, dur: 0.08, when: 0.12 });
}

export function ook() {
  tone({ type: "triangle", freq: 520, to: 760, gain: 0.07, dur: 0.14 });
  tone({ type: "triangle", freq: 640, to: 420, gain: 0.07, dur: 0.18, when: 0.18 });
}

export function gull() {
  tone({ type: "triangle", freq: 1300, to: 900, gain: 0.025, dur: 0.22 });
  tone({ type: "triangle", freq: 1250, to: 820, gain: 0.02, dur: 0.24, when: 0.26 });
}

export function wave() {
  burst({ type: "lowpass", freq: 520, q: 0.5, gain: 0.025, attack: 0.9, dur: 2.6, sweep: 0.6 });
}

export function bubble() {
  tone({ freq: 300 + Math.random() * 200, to: 600, gain: 0.03, dur: 0.06 });
}

export function lullaby() {
  [523.25, 659.25, 587.33, 523.25, 392, 440, 523.25].forEach((f, i) => tine(f, i * 0.32, 0.3));
}
