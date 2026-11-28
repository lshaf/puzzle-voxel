import { audio } from "../../../audio/context.js";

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

function tone(freq, { when = 0, gain = 0.2, dur = 1, type = "sine", glide = 0, attack = 0.005 } = {}) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (glide) o.frequency.exponentialRampToValueAtTime(freq * glide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export function rustle() {
  for (let i = 0; i < 5; i++) burst({ type: "highpass", freq: 2500 + Math.random() * 2500, q: 0.7, gain: 0.035, attack: 0.01, dur: 0.09, when: i * 0.07 + Math.random() * 0.03 });
}

export function wrong() {
  tone(392, { gain: 0.08, dur: 0.18, type: "triangle", glide: 0.85 });
  tone(330, { when: 0.16, gain: 0.08, dur: 0.26, type: "triangle", glide: 0.85 });
}

export function click() {
  burst({ type: "bandpass", freq: 1500, q: 4, gain: 0.12, dur: 0.04 });
  tone(880, { when: 0.02, gain: 0.05, dur: 0.08, type: "square" });
}

export function creak() {
  for (let i = 0; i < 6; i++) burst({ type: "bandpass", freq: 300 + Math.random() * 200, q: 6, gain: 0.06, dur: 0.07, when: i * 0.09 });
}

export function rumble(dur = 1.2) {
  burst({ type: "lowpass", freq: 180, q: 0.8, gain: 0.18, attack: 0.1, dur, sweep: 0.6 });
  for (let i = 0; i < 5; i++) burst({ type: "bandpass", freq: 120 + Math.random() * 80, q: 2, gain: 0.08, dur: 0.2, when: i * dur * 0.18 });
}

export function roll() {
  for (let i = 0; i < 10; i++) burst({ type: "bandpass", freq: 200 + Math.random() * 120, q: 3, gain: 0.07, dur: 0.12, when: i * 0.12 });
}

export function blub() {
  tone(260, { gain: 0.1, dur: 0.35, glide: 2.6 });
  tone(390, { when: 0.08, gain: 0.07, dur: 0.3, glide: 2.2 });
}

export function pop() {
  tone(900, { gain: 0.12, dur: 0.09, glide: 2.2, type: "triangle" });
  burst({ type: "highpass", freq: 3000, q: 0.7, gain: 0.05, dur: 0.06 });
}

export function splash() {
  for (let i = 0; i < 8; i++) burst({ type: "highpass", freq: 2500 + Math.random() * 3000, q: 0.6, gain: 0.05, dur: 0.06, when: i * 0.05 });
  tone(520, { gain: 0.05, dur: 0.2, glide: 0.6 });
}

export function gush() {
  burst({ type: "bandpass", freq: 900, q: 0.5, gain: 0.12, attack: 0.05, dur: 1.4, sweep: 0.7 });
  splash();
}

export function sprout() {
  tone(220, { gain: 0.12, dur: 1.6, glide: 3.2, type: "triangle", attack: 0.05 });
  tone(330, { when: 0.2, gain: 0.08, dur: 1.4, glide: 3, attack: 0.05 });
}

export function whoosh() {
  burst({ type: "bandpass", freq: 500, q: 0.8, gain: 0.08, attack: 0.12, dur: 0.9, sweep: 3 });
}

export function purr() {
  for (let i = 0; i < 8; i++) tone(48 + (i % 2) * 6, { when: i * 0.12, gain: 0.06, dur: 0.14, type: "sawtooth" });
}

export function meow() {
  tone(620, { gain: 0.06, dur: 0.45, type: "triangle", glide: 1.5, attack: 0.04 });
  tone(930, { when: 0.25, gain: 0.04, dur: 0.3, type: "sine", glide: 0.7 });
}

export function squeak() {
  tone(2400, { gain: 0.04, dur: 0.08, glide: 1.3 });
  tone(2800, { when: 0.1, gain: 0.03, dur: 0.07, glide: 1.2 });
}

export function gnaw() {
  for (let i = 0; i < 6; i++) burst({ type: "bandpass", freq: 2600, q: 2, gain: 0.05, dur: 0.04, when: i * 0.1 });
}

export function twinkle(n = 3) {
  const notes = [1318.5, 1568, 1760, 2093, 2349.3];
  for (let i = 0; i < n; i++) tone(notes[Math.floor(Math.random() * notes.length)], { when: i * 0.09 + Math.random() * 0.04, gain: 0.025, dur: 0.7 });
}

export function crystalSing() {
  [659.25, 830.6, 987.8, 1318.5, 1661.2].forEach((f, i) => {
    tone(f, { when: i * 0.16, gain: 0.06, dur: 1.8, attack: 0.004 });
    tone(f * 2.01, { when: i * 0.16, gain: 0.015, dur: 1.2, attack: 0.004 });
  });
}

export function bell(low = false) {
  const b = low ? 196 : 392;
  [[1, 0.16], [2.4, 0.06], [3.01, 0.05], [4.2, 0.025]].forEach(([m, g]) => tone(b * m, { gain: g, dur: 3.2, attack: 0.003 }));
}

export function tick(hi) {
  burst({ type: "bandpass", freq: hi ? 3200 : 2400, q: 8, gain: 0.03, dur: 0.03 });
}

export function cuckoo() {
  tone(740, { gain: 0.07, dur: 0.22, type: "triangle", attack: 0.01 });
  tone(587, { when: 0.28, gain: 0.07, dur: 0.32, type: "triangle", attack: 0.01 });
}

export function buzz() {
  for (let i = 0; i < 3; i++) tone(170 + i * 12, { when: i * 0.05, gain: 0.02, dur: 0.6, type: "sawtooth", glide: 1.08 });
}

export function puff() {
  burst({ type: "lowpass", freq: 400, q: 0.7, gain: 0.14, attack: 0.01, dur: 0.5, sweep: 0.5 });
}

export function hiccup() {
  tone(500, { gain: 0.06, dur: 0.12, type: "triangle", glide: 1.8 });
}

export function hoot() {
  tone(420, { gain: 0.05, dur: 0.35, glide: 0.9, attack: 0.05 });
  tone(400, { when: 0.45, gain: 0.05, dur: 0.5, glide: 0.88, attack: 0.05 });
}

export const GLYPH_NOTE = { grow: 523.25, glow: 659.25, gust: 587.3, bubble: 783.99, shrink: 880, song: 1046.5 };

export function note(id, when = 0) {
  const f = GLYPH_NOTE[id] ?? 659.25;
  tone(f, { when, gain: 0.08, dur: 1.1, attack: 0.004 });
  tone(f * 2, { when, gain: 0.02, dur: 0.6, attack: 0.004 });
}

export function starSong() {
  [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(f, { when: i * 0.15, gain: 0.07, dur: 2.4, attack: 0.01 }));
  [261.6, 392, 523.25].forEach((f) => tone(f, { gain: 0.05, dur: 4, type: "triangle", attack: 0.4 }));
}

export function fanfare() {
  [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, { type: "triangle", gain: 0.07, dur: 0.4, when: i * 0.14 }));
}
