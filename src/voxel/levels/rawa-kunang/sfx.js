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

export const FROG_NOTE = [392, 523.25, 659.25, 783.99];

export function croak(i, when = 0, gain = 0.09) {
  const f = FROG_NOTE[i];
  tone({ type: "square", freq: f * 0.5, to: f * 0.42, gain: gain * 0.35, attack: 0.01, dur: 0.16, when });
  tone({ type: "triangle", freq: f, to: f * 0.92, gain, attack: 0.01, dur: 0.22, when: when + 0.02 });
  tine(f, when + 0.04, 0.12);
}

export function toadCroak(when = 0) {
  tone({ type: "sawtooth", freq: 130, to: 96, gain: 0.05, attack: 0.02, dur: 0.35, when });
  tone({ type: "triangle", freq: 196, to: 160, gain: 0.07, attack: 0.02, dur: 0.4, when });
}

export function ribbit(far = 1) {
  const f = 260 + Math.random() * 160;
  tone({ type: "square", freq: f, to: f * 0.7, gain: 0.012 * far, attack: 0.005, dur: 0.07 });
  tone({ type: "square", freq: f * 1.1, to: f * 0.75, gain: 0.012 * far, attack: 0.005, dur: 0.08, when: 0.12 });
}

export function blup(gain = 0.05) {
  const f = 160 + Math.random() * 120;
  tone({ type: "sine", freq: f, to: f * 2.2, gain, attack: 0.005, dur: 0.12 });
}

export function splash(gain = 0.08) {
  burst({ type: "highpass", freq: 1400, q: 0.7, gain, attack: 0.005, dur: 0.35, sweep: 0.4 });
  burst({ type: "lowpass", freq: 500, q: 0.6, gain: gain * 0.6, attack: 0.01, dur: 0.3 });
}

export function pop() {
  tone({ type: "sine", freq: 900, to: 1500, gain: 0.07, attack: 0.002, dur: 0.06 });
  burst({ type: "highpass", freq: 3000, q: 1, gain: 0.04, dur: 0.04 });
}

export function bubbling() {
  for (let i = 0; i < 9; i++) {
    const f = 220 + Math.random() * 380;
    tone({ type: "sine", freq: f, to: f * 1.9, gain: 0.04, attack: 0.004, dur: 0.1, when: i * 0.11 + Math.random() * 0.05 });
  }
}

export function whoosh(gain = 0.09) {
  burst({ type: "bandpass", freq: 500, q: 0.6, gain, attack: 0.08, dur: 0.9, sweep: 3.5 });
  burst({ type: "lowpass", freq: 300, q: 0.5, gain: gain * 0.6, attack: 0.2, dur: 1.4, sweep: 1.8 });
}

export function rustle() {
  for (let i = 0; i < 6; i++) burst({ type: "highpass", freq: 2200 + Math.random() * 1800, q: 0.8, gain: 0.04, dur: 0.05 + Math.random() * 0.06, when: i * 0.05 + Math.random() * 0.03 });
}

export function sneeze() {
  burst({ type: "bandpass", freq: 1200, q: 0.8, gain: 0.03, attack: 0.25, dur: 0.4, sweep: 1.6 });
  tone({ type: "triangle", freq: 700, to: 980, gain: 0.035, attack: 0.2, dur: 0.35 });
  burst({ type: "highpass", freq: 2400, q: 0.6, gain: 0.16, attack: 0.004, dur: 0.22, when: 0.42, sweep: 0.5 });
  tone({ type: "triangle", freq: 1100, to: 520, gain: 0.06, attack: 0.004, dur: 0.18, when: 0.42 });
}

export function meow() {
  tone({ type: "triangle", freq: 600, to: 900, gain: 0.05, attack: 0.04, dur: 0.18 });
  tone({ type: "triangle", freq: 900, to: 520, gain: 0.05, attack: 0.02, dur: 0.35, when: 0.17 });
}

export function purr() {
  for (let i = 0; i < 8; i++) tone({ type: "sawtooth", freq: 48, to: 44, gain: 0.025, attack: 0.05, dur: 0.18, when: i * 0.2 });
}

export function gnaw() {
  for (let i = 0; i < 10; i++) burst({ type: "bandpass", freq: 2600 + Math.random() * 1200, q: 2, gain: 0.07, dur: 0.035, when: i * 0.09 + Math.random() * 0.02 });
}

export function snap() {
  burst({ type: "bandpass", freq: 1600, q: 1.5, gain: 0.16, attack: 0.002, dur: 0.12, sweep: 0.5 });
  tone({ type: "triangle", freq: 300, to: 120, gain: 0.06, dur: 0.15 });
}

export function creak() {
  tone({ type: "sawtooth", freq: 120, to: 90, gain: 0.025, attack: 0.1, dur: 1.1 });
  tone({ type: "sawtooth", freq: 180, to: 150, gain: 0.012, attack: 0.2, dur: 0.9, when: 0.15 });
}

export function thud() {
  burst({ type: "lowpass", freq: 260, q: 1, gain: 0.16, attack: 0.004, dur: 0.22, sweep: 0.5 });
}

export function squeak() {
  tone({ type: "triangle", freq: 1900, to: 2600, gain: 0.04, dur: 0.12 });
  tone({ type: "triangle", freq: 2100, to: 2900, gain: 0.04, dur: 0.14, when: 0.18 });
}

export function cricket() {
  for (let i = 0; i < 3; i++) tone({ type: "square", freq: 4300 + Math.random() * 200, gain: 0.005, attack: 0.004, dur: 0.035, when: i * 0.06 });
}

export function hoot() {
  tone({ type: "sine", freq: 410, to: 380, gain: 0.035, attack: 0.05, dur: 0.35 });
  tone({ type: "sine", freq: 400, to: 360, gain: 0.03, attack: 0.05, dur: 0.5, when: 0.45 });
}

export function sparkle() {
  [1046.5, 1318.5, 1568, 2093].forEach((f, i) => tine(f, i * 0.06, 0.12));
}

export function hum(gain = 0.05) {
  tone({ type: "sine", freq: 196, gain, attack: 0.6, dur: 3 });
  tone({ type: "sine", freq: 293.66, gain: gain * 0.6, attack: 0.8, dur: 2.8, when: 0.3 });
  tone({ type: "triangle", freq: 392, gain: gain * 0.35, attack: 1, dur: 2.4, when: 0.6 });
}
