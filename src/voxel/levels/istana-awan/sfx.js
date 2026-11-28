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

export function bell(when = 0, pitch = 1) {
  const f = 392 * pitch;
  for (const [m, g, d] of [[0.5, 0.12, 4.5], [1, 0.22, 3.6], [1.19, 0.1, 2.6], [1.5, 0.08, 2.2], [2, 0.07, 1.8], [2.74, 0.04, 1.2], [4.07, 0.02, 0.8]]) tone(f * m, { when, gain: g, dur: d, attack: 0.004 });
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

export function baa() {
  for (let i = 0; i < 3; i++) tone(520 + i * 30, { when: i * 0.11, gain: 0.05, dur: 0.12, type: "triangle", glide: 1.12 });
}

export function giggle() {
  for (let i = 0; i < 5; i++) tone(880 + (i % 2) * 220, { when: i * 0.08, gain: 0.04, dur: 0.07, type: "sine" });
}

export function twinkle(n = 3) {
  const notes = [1318.5, 1568, 1760, 2093, 2349.3];
  for (let i = 0; i < n; i++) tone(notes[Math.floor(Math.random() * notes.length)], { when: i * 0.09 + Math.random() * 0.04, gain: 0.025, dur: 0.7 });
}

export function creak() {
  for (let i = 0; i < 6; i++) burst({ type: "bandpass", freq: 300 + Math.random() * 200, q: 6, gain: 0.06, dur: 0.07, when: i * 0.09 });
}

export function drizzle() {
  for (let i = 0; i < 10; i++) burst({ type: "highpass", freq: 4000 + Math.random() * 2000, q: 0.5, gain: 0.03, dur: 0.03, when: i * 0.12 + Math.random() * 0.08 });
}

export function sprout() {
  tone(220, { gain: 0.12, dur: 1.6, glide: 3.2, type: "triangle", attack: 0.05 });
  tone(330, { when: 0.2, gain: 0.08, dur: 1.4, glide: 3, attack: 0.05 });
}
