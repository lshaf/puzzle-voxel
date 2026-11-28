import { audio } from "../../../audio/context.js";

let noiseBuf = null, surf = null;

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
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + dur + 0.05);
}

export const NOTE = [523.25, 659.25, 783.99, 880];

export function shellNote(i, when = 0) {
  tone(NOTE[i], { type: "triangle", gain: 0.08, dur: 0.7, when });
  tone(NOTE[i] * 2, { gain: 0.025, dur: 0.5, when });
}

export function startSurf() {
  if (surf) return;
  const { ctx, sfxBus } = audio();
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx);
  src.loop = true;
  f.type = "lowpass";
  f.frequency.value = 520;
  g.gain.value = 0.0001;
  src.connect(f).connect(g).connect(sfxBus);
  src.start();
  surf = { f, g };
}

export function surfSwell(k) {
  if (!surf) return;
  const { ctx } = audio();
  surf.g.gain.setTargetAtTime(0.012 + 0.03 * k, ctx.currentTime, 0.8);
  surf.f.frequency.setTargetAtTime(380 + 420 * k, ctx.currentTime, 0.8);
}

export function gullCall() {
  const b = 1500 + Math.random() * 400;
  tone(b, { type: "sawtooth", gain: 0.018, dur: 0.16, to: b * 0.75 });
  tone(b * 1.05, { type: "sawtooth", gain: 0.016, dur: 0.2, when: 0.2, to: b * 0.7 });
}

export function click() {
  for (let i = 0; i < 3; i++) burst({ type: "highpass", freq: 4000, q: 1, gain: 0.03, dur: 0.02, when: i * 0.06 });
}

export function splash(big = false) {
  burst({ type: "bandpass", freq: big ? 900 : 1600, q: 0.6, gain: big ? 0.16 : 0.08, attack: 0.01, dur: big ? 0.7 : 0.35, sweep: 0.4 });
}

export function blub() {
  for (let i = 0; i < 3; i++) tone(300 + i * 140, { gain: 0.05, dur: 0.12, when: i * 0.08, to: 600 + i * 200 });
}

export function pop() {
  tone(900, { gain: 0.07, dur: 0.08, to: 1800 });
  burst({ type: "highpass", freq: 3000, q: 1, gain: 0.05, dur: 0.05 });
}

export function whoosh() {
  burst({ type: "bandpass", freq: 700, q: 0.7, gain: 0.12, attack: 0.08, dur: 0.9, sweep: 2.5 });
}

export function creak() {
  for (let i = 0; i < 4; i++) tone(200 + i * 30, { type: "sawtooth", gain: 0.02, dur: 0.14, when: i * 0.16, to: 150 });
}

export function sprout() {
  [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", gain: 0.06, dur: 0.4, when: i * 0.07 }));
}

export function sparkle() {
  [1318, 1568, 2093].forEach((f, i) => tone(f, { gain: 0.04, dur: 0.5, when: i * 0.05 }));
}

export function thunk() {
  burst({ type: "lowpass", freq: 300, q: 1, gain: 0.22, attack: 0.004, dur: 0.3, sweep: 0.4 });
  tone(520, { type: "triangle", gain: 0.04, dur: 0.5, when: 0.05 });
}

export function giggle() {
  [880, 990, 880, 1100].forEach((f, i) => tone(f, { type: "triangle", gain: 0.04, dur: 0.09, when: i * 0.08 }));
}

export function gnaw() {
  for (let i = 0; i < 6; i++) burst({ type: "bandpass", freq: 2600, q: 2, gain: 0.05, dur: 0.04, when: i * 0.1 });
}

export function rattle(dur = 1) {
  const n = Math.round(dur * 10);
  for (let i = 0; i < n; i++) burst({ type: "bandpass", freq: 1800 + Math.random() * 800, q: 3, gain: 0.04, dur: 0.05, when: i * 0.1 });
}

export function fanfare() {
  [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", gain: 0.07, dur: 0.35, when: i * 0.13 }));
}
