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

export const NOTE = [659.25, 523.25, 783.99];

export function bell(i, when = 0) {
  tine(NOTE[i], when, 0.4);
  tine(NOTE[i] * 2.01, when + 0.01, 0.08);
}

export function squeak(far = 1) {
  const g = 0.05 * far;
  tone({ type: "triangle", freq: 1900, to: 2600, gain: g, dur: 0.12 });
  tone({ type: "triangle", freq: 2100, to: 2900, gain: g, dur: 0.14, when: 0.18 });
}

export function whoosh(gain = 0.09) {
  burst({ type: "bandpass", freq: 500, q: 0.6, gain, attack: 0.08, dur: 0.9, sweep: 3.5 });
  burst({ type: "lowpass", freq: 300, q: 0.5, gain: gain * 0.6, attack: 0.2, dur: 1.4, sweep: 1.8 });
}

export function breeze() {
  burst({ type: "lowpass", freq: 340, q: 0.6, gain: 0.025, attack: 1.4, dur: 3.4, sweep: 2 });
}

export function rustle() {
  for (let i = 0; i < 6; i++) burst({ type: "highpass", freq: 2200 + Math.random() * 1800, q: 0.8, gain: 0.05, dur: 0.05 + Math.random() * 0.06, when: i * 0.05 + Math.random() * 0.03 });
}

export function cricket() {
  for (let i = 0; i < 3; i++) tone({ type: "square", freq: 4300 + Math.random() * 200, gain: 0.006, attack: 0.004, dur: 0.035, when: i * 0.06 });
}

export function hoot() {
  tone({ type: "sine", freq: 410, to: 380, gain: 0.04, attack: 0.05, dur: 0.35 });
  tone({ type: "sine", freq: 400, to: 360, gain: 0.035, attack: 0.05, dur: 0.5, when: 0.45 });
}

export function dig() {
  for (let i = 0; i < 5; i++) burst({ type: "lowpass", freq: 700 + Math.random() * 400, q: 1.2, gain: 0.12, dur: 0.07, when: i * 0.11 });
}

export function creak() {
  tone({ type: "sawtooth", freq: 120, to: 90, gain: 0.03, attack: 0.1, dur: 1.2 });
  tone({ type: "sawtooth", freq: 180, to: 150, gain: 0.015, attack: 0.2, dur: 1.0, when: 0.15 });
}

export function click() {
  burst({ type: "bandpass", freq: 3200, q: 3, gain: 0.12, dur: 0.04 });
  burst({ type: "bandpass", freq: 1800, q: 3, gain: 0.1, dur: 0.05, when: 0.08 });
}

export function clunk() {
  burst({ type: "lowpass", freq: 300, q: 1, gain: 0.18, attack: 0.004, dur: 0.25, sweep: 0.5 });
}

export function flute() {
  tone({ type: "sine", freq: 196, gain: 0.09, attack: 0.5, dur: 3.2 });
  tone({ type: "sine", freq: 293.66, gain: 0.05, attack: 0.8, dur: 3.0, when: 0.4 });
  tone({ type: "triangle", freq: 392, gain: 0.03, attack: 0.9, dur: 2.6, when: 0.8 });
  burst({ type: "bandpass", freq: 700, q: 0.7, gain: 0.06, attack: 0.6, dur: 3, sweep: 2.5 });
}

export function yawn() {
  tone({ type: "triangle", freq: 520, to: 300, gain: 0.04, attack: 0.1, dur: 0.7 });
}
