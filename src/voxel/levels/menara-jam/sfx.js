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

export const BELL_FREQ = [523.25, 659.25, 783.99, 1046.5];

export function bellNote(i, when = 0, gain = 1) {
  const f = BELL_FREQ[i];
  for (const [m, g, d] of [[1, 0.2, 2.4], [2, 0.07, 1.4], [2.76, 0.05, 1], [4.07, 0.025, 0.6], [0.5, 0.06, 2.8]]) tone(f * m, { when, gain: g * gain, dur: d, attack: 0.003 });
}

export function bigBell(when = 0) {
  for (const [m, g, d] of [[0.5, 0.14, 5], [1, 0.2, 4], [1.19, 0.08, 3], [1.5, 0.07, 2.4], [2, 0.06, 2], [2.74, 0.03, 1.2]]) tone(196 * m, { when, gain: g, dur: d, attack: 0.004 });
}

export function tick(hi = true, gain = 1) {
  burst({ type: "bandpass", freq: hi ? 3200 : 2300, q: 8, gain: 0.05 * gain, attack: 0.001, dur: 0.035 });
  tone(hi ? 1900 : 1500, { gain: 0.018 * gain, dur: 0.04, type: "square" });
}

export function clunk() {
  tone(140, { gain: 0.2, dur: 0.25, glide: 0.6, type: "triangle" });
  burst({ type: "lowpass", freq: 700, q: 1, gain: 0.12, dur: 0.14 });
  burst({ type: "bandpass", freq: 2600, q: 5, gain: 0.05, dur: 0.05, when: 0.04 });
}

export function ratchet(n = 6, step = 0.06) {
  for (let i = 0; i < n; i++) burst({ type: "bandpass", freq: 2200 + (i % 2) * 500, q: 7, gain: 0.05, dur: 0.03, when: i * step });
}

export function creak() {
  for (let i = 0; i < 6; i++) burst({ type: "bandpass", freq: 300 + Math.random() * 200, q: 6, gain: 0.06, dur: 0.07, when: i * 0.09 });
}

export function coo() {
  tone(330, { gain: 0.06, dur: 0.22, glide: 0.8, attack: 0.04 });
  tone(300, { when: 0.26, gain: 0.07, dur: 0.34, glide: 0.75, attack: 0.05 });
}

export function flutter() {
  for (let i = 0; i < 10; i++) burst({ type: "bandpass", freq: 900 + Math.random() * 600, q: 1.5, gain: 0.05, dur: 0.04, when: i * 0.045 });
}

export function kukuk(when = 0) {
  tone(784, { when, gain: 0.16, dur: 0.28, glide: 0.98, type: "triangle", attack: 0.01 });
  tone(622, { when: when + 0.32, gain: 0.16, dur: 0.42, glide: 0.98, type: "triangle", attack: 0.01 });
}

export function pop() {
  tone(900, { gain: 0.12, dur: 0.09, glide: 2.2, type: "triangle" });
  burst({ type: "highpass", freq: 3000, q: 0.7, gain: 0.05, dur: 0.06 });
}

export function blub() {
  tone(260, { gain: 0.1, dur: 0.35, glide: 2.6 });
  tone(390, { when: 0.08, gain: 0.07, dur: 0.3, glide: 2.2 });
}

export function whoosh() {
  burst({ type: "bandpass", freq: 500, q: 0.8, gain: 0.08, attack: 0.12, dur: 0.9, sweep: 3 });
}

export function sprout() {
  tone(220, { gain: 0.12, dur: 1.6, glide: 3.2, type: "triangle", attack: 0.05 });
  tone(330, { when: 0.2, gain: 0.08, dur: 1.4, glide: 3, attack: 0.05 });
}

export function boing() {
  tone(180, { gain: 0.12, dur: 0.3, glide: 2.4, type: "sine" });
}

export function sparkle(n = 4) {
  const notes = [1318.5, 1568, 1760, 2093, 2349.3];
  for (let i = 0; i < n; i++) tone(notes[Math.floor(Math.random() * notes.length)], { when: i * 0.08 + Math.random() * 0.03, gain: 0.03, dur: 0.7 });
}

export function windup() {
  for (let i = 0; i < 8; i++) burst({ type: "bandpass", freq: 3000 + i * 80, q: 9, gain: 0.03, dur: 0.02, when: i * 0.05 });
}
