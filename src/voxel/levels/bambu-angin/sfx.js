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

export function twinkle(n = 3) {
  const notes = [1318.5, 1568, 1760, 2093, 2349.3];
  for (let i = 0; i < n; i++) tone(notes[Math.floor(Math.random() * notes.length)], { when: i * 0.09 + Math.random() * 0.04, gain: 0.025, dur: 0.7 });
}

export function creak() {
  for (let i = 0; i < 6; i++) burst({ type: "bandpass", freq: 300 + Math.random() * 200, q: 6, gain: 0.06, dur: 0.07, when: i * 0.09 });
}

export function sprout() {
  tone(220, { gain: 0.12, dur: 1.6, glide: 3.2, type: "triangle", attack: 0.05 });
  tone(330, { when: 0.2, gain: 0.08, dur: 1.4, glide: 3, attack: 0.05 });
}

export const FLUTE_NOTES = [523.25, 659.25, 783.99, 880, 1046.5];

export function flute(i, good = true, when = 0) {
  const f = FLUTE_NOTES[i] * (good ? 1 : 0.5);
  if (!good) {
    burst({ type: "bandpass", freq: 900, q: 1.2, gain: 0.08, attack: 0.04, dur: 0.6, sweep: 0.5, when });
    tone(f, { when, gain: 0.03, dur: 0.4, type: "triangle", glide: 0.8 });
    return;
  }
  burst({ type: "bandpass", freq: f * 2, q: 3, gain: 0.03, attack: 0.05, dur: 1.1, when });
  tone(f, { when, gain: 0.16, dur: 1.3, type: "sine", attack: 0.06 });
  tone(f * 2, { when, gain: 0.025, dur: 1.0, type: "sine", attack: 0.08 });
  tone(f * 1.003, { when: when + 0.02, gain: 0.05, dur: 1.2, type: "triangle", attack: 0.08 });
}

export function windBell(i = 0, when = 0) {
  const f = [1174.7, 1396.9, 1568][i % 3];
  for (const [m, g, d] of [[1, 0.12, 2.6], [2.76, 0.04, 1.4], [5.4, 0.02, 0.8]]) tone(f * m, { when, gain: g, dur: d, attack: 0.003 });
}

export function chimes() {
  for (let i = 0; i < 5; i++) {
    const f = [392, 440, 523.25, 587.3, 659.25][Math.floor(Math.random() * 5)];
    tone(f, { when: i * 0.13 + Math.random() * 0.05, gain: 0.05, dur: 1.4, type: "triangle" });
  }
}

export function birdSong(n = 5, when = 0, pitch = 1) {
  for (let i = 0; i < n; i++) {
    const f = (2200 + Math.sin(i * 2.3) * 500 + (i % 2) * 300) * pitch;
    tone(f, { when: when + i * 0.16, gain: 0.05, dur: 0.14, glide: i % 2 ? 1.3 : 0.75 });
  }
}

export function cricket(when = 0) {
  for (let i = 0; i < 4; i++) tone(4200, { when: when + i * 0.05, gain: 0.025, dur: 0.035, type: "square" });
}

export function splash() {
  burst({ type: "lowpass", freq: 1200, q: 0.8, gain: 0.08, attack: 0.01, dur: 0.35, sweep: 0.4 });
  tone(300, { gain: 0.04, dur: 0.2, glide: 2 });
}

export function gnaw() {
  for (let i = 0; i < 8; i++) burst({ type: "bandpass", freq: 2400 + Math.random() * 800, q: 4, gain: 0.05, dur: 0.04, when: i * 0.08 });
}

export function thunk() {
  tone(140, { gain: 0.15, dur: 0.25, glide: 0.6, type: "triangle" });
  burst({ type: "lowpass", freq: 600, q: 0.7, gain: 0.06, dur: 0.12 });
}

export function trickle() {
  for (let i = 0; i < 4; i++) tone(1400 + Math.random() * 900, { when: i * 0.07, gain: 0.02, dur: 0.06, glide: 1.4 });
}
