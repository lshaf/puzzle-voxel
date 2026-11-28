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

export const NOTES5 = [523.25, 587.33, 659.25, 783.99, 880];

export function buzz(gain = 0.03) {
  const f = 190 + Math.random() * 40;
  tone({ type: "sawtooth", freq: f, to: f * 1.06, gain: gain * 0.5, attack: 0.08, dur: 0.6 });
  tone({ type: "triangle", freq: f * 1.013, to: f * 0.97, gain, attack: 0.1, dur: 0.55, when: 0.03 });
  tone({ type: "triangle", freq: f * 2.02, gain: gain * 0.25, attack: 0.12, dur: 0.4, when: 0.1 });
}

export function happyBuzz() {
  tone({ type: "sawtooth", freq: 210, to: 330, gain: 0.018, attack: 0.05, dur: 0.45 });
  tone({ type: "triangle", freq: 213, to: 340, gain: 0.035, attack: 0.05, dur: 0.45 });
  tone({ type: "triangle", freq: 330, to: 470, gain: 0.03, attack: 0.03, dur: 0.25, when: 0.4 });
}

export function sneeze() {
  tone({ type: "triangle", freq: 700, to: 1100, gain: 0.04, attack: 0.15, dur: 0.25 });
  burst({ type: "highpass", freq: 2600, q: 0.7, gain: 0.12, attack: 0.004, dur: 0.18, when: 0.28 });
  tone({ type: "square", freq: 1300, to: 600, gain: 0.025, attack: 0.004, dur: 0.12, when: 0.28 });
}

export function whoosh(gain = 0.09) {
  burst({ type: "bandpass", freq: 500, q: 0.6, gain, attack: 0.08, dur: 0.9, sweep: 3.5 });
  burst({ type: "lowpass", freq: 300, q: 0.5, gain: gain * 0.6, attack: 0.2, dur: 1.4, sweep: 1.8 });
}

export function rustle() {
  for (let i = 0; i < 6; i++) burst({ type: "highpass", freq: 2200 + Math.random() * 1800, q: 0.8, gain: 0.05, dur: 0.05 + Math.random() * 0.06, when: i * 0.05 + Math.random() * 0.03 });
}

export function pop() {
  tone({ type: "sine", freq: 520, to: 1300, gain: 0.12, attack: 0.003, dur: 0.07 });
  burst({ type: "bandpass", freq: 2400, q: 2, gain: 0.05, dur: 0.04 });
}

export function plop() {
  tone({ type: "sine", freq: 380, to: 160, gain: 0.12, attack: 0.004, dur: 0.16 });
}

export function glug() {
  for (let i = 0; i < 3; i++) tone({ type: "sine", freq: 220 - i * 25, to: 110 - i * 10, gain: 0.09, attack: 0.01, dur: 0.16, when: i * 0.2 });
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

export function snap() {
  burst({ type: "highpass", freq: 3000, q: 0.8, gain: 0.14, attack: 0.002, dur: 0.06 });
  tone({ type: "triangle", freq: 900, to: 300, gain: 0.04, attack: 0.002, dur: 0.15 });
}

export function squeak(far = 1) {
  const g = 0.05 * far;
  tone({ type: "triangle", freq: 1900, to: 2600, gain: g, dur: 0.12 });
  tone({ type: "triangle", freq: 2100, to: 2900, gain: g, dur: 0.14, when: 0.18 });
}

export function purr() {
  for (let i = 0; i < 4; i++) {
    tone({ type: "sawtooth", freq: 48, to: 44, gain: 0.035, attack: 0.08, dur: 0.22, when: i * 0.26 });
    burst({ type: "lowpass", freq: 220, q: 0.7, gain: 0.03, attack: 0.06, dur: 0.2, when: i * 0.26 });
  }
}

export function yawn() {
  tone({ type: "triangle", freq: 520, to: 300, gain: 0.04, attack: 0.1, dur: 0.7 });
}

export function ribbit() {
  for (let i = 0; i < 2; i++) {
    tone({ type: "square", freq: 160, to: 120, gain: 0.03, attack: 0.01, dur: 0.11, when: i * 0.16 });
    tone({ type: "triangle", freq: 320, to: 240, gain: 0.03, attack: 0.01, dur: 0.1, when: i * 0.16 });
  }
}

export function note(i, when = 0) {
  const f = NOTES5[Math.max(0, Math.min(4, i | 0))];
  tine(f, when, 0.35);
  tine(f * 2.01, when + 0.01, 0.06);
}

export function fanfare() {
  [0, 2, 3, 4].forEach((n, i) => note(n, i * 0.12));
  tine(NOTES5[0] * 2, 0.5, 0.3);
  tine(NOTES5[2] * 2, 0.52, 0.15);
}

export function birdsong() {
  const n = 2 + Math.floor(Math.random() * 3), base = 2600 + Math.random() * 800;
  for (let i = 0; i < n; i++) tone({ type: "sine", freq: base * (1 + (i % 2) * 0.18), to: base * (1.25 + (i % 2) * 0.1), gain: 0.012, attack: 0.01, dur: 0.09, when: i * 0.13 });
}

export function sparkle() {
  [1318.51, 1567.98, 1760, 2093, 2349.32].forEach((f, i) => tine(f, i * 0.04, 0.08));
}
