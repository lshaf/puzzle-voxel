import { audio } from "../../../audio/context.js";
import { tine } from "../../../audio/sfx.js";
import { NOTE, TUNE } from "./palette.js";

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

const safe = (fn) => (...a) => {
  try {
    fn(...a);
  } catch (e) {}
};

export const organ = safe((freq, when = 0, gain = 0.05, dur = 0.34) => {
  tone({ type: "square", freq, gain: gain * 0.35, attack: 0.02, dur, when });
  tone({ type: "triangle", freq: freq * 2, gain: gain * 0.5, attack: 0.02, dur: dur * 0.9, when });
  tone({ type: "sine", freq: freq / 2, gain: gain * 0.6, attack: 0.03, dur, when });
});

export const bell = safe((i, when = 0, gain = 0.4) => {
  tine(NOTE[i], when, gain);
  tine(NOTE[i] * 2.01, when + 0.01, gain * 0.2);
});

export const tune = safe((when = 0, gap = 0.55) => TUNE.forEach((i, n) => organ(NOTE[i], when + n * gap, 0.07, 0.45)));

export const box = safe((when = 0) => {
  const mel = [1, 0, 3, 2, 1, 3, 0, 2, 1];
  mel.forEach((i, n) => tine(NOTE[i] * 2, when + n * 0.32, 0.22));
});

export const carouselLoop = safe((k = 1) => {
  const base = [261.63, 329.63, 392, 329.63];
  base.forEach((f, i) => organ(f, i * 0.32, 0.018 * k, 0.28));
});

export const whoosh = safe((gain = 0.09) => {
  burst({ type: "bandpass", freq: 500, q: 0.6, gain, attack: 0.08, dur: 0.9, sweep: 3.5 });
  burst({ type: "lowpass", freq: 300, q: 0.5, gain: gain * 0.6, attack: 0.2, dur: 1.4, sweep: 1.8 });
});

export const flutter = safe(() => {
  for (let i = 0; i < 8; i++) burst({ type: "bandpass", freq: 900 + Math.random() * 400, q: 2, gain: 0.03, dur: 0.04, when: i * 0.06 });
});

export const squeak = safe((g = 0.05) => {
  tone({ type: "triangle", freq: 1900, to: 2600, gain: g, dur: 0.12 });
  tone({ type: "triangle", freq: 2100, to: 2900, gain: g, dur: 0.14, when: 0.18 });
});

export const meow = safe(() => {
  tone({ type: "triangle", freq: 620, to: 880, gain: 0.05, attack: 0.05, dur: 0.25 });
  tone({ type: "triangle", freq: 880, to: 520, gain: 0.05, attack: 0.02, dur: 0.35, when: 0.22 });
});

export const purr = safe(() => {
  for (let i = 0; i < 14; i++) burst({ type: "lowpass", freq: 160, q: 2, gain: 0.05, attack: 0.02, dur: 0.07, when: i * 0.09 });
});

export const munch = safe(() => {
  for (let i = 0; i < 4; i++) burst({ type: "bandpass", freq: 1400 + Math.random() * 600, q: 1.5, gain: 0.08, dur: 0.06, when: i * 0.16 });
});

export const creak = safe(() => {
  tone({ type: "sawtooth", freq: 120, to: 90, gain: 0.03, attack: 0.1, dur: 1.2 });
  tone({ type: "sawtooth", freq: 180, to: 150, gain: 0.015, attack: 0.2, dur: 1.0, when: 0.15 });
});

export const clunk = safe(() => burst({ type: "lowpass", freq: 300, q: 1, gain: 0.18, attack: 0.004, dur: 0.25, sweep: 0.5 }));

export const click = safe((n = 1, gap = 0.12) => {
  for (let i = 0; i < n; i++) burst({ type: "bandpass", freq: 3000 + (i % 2) * 600, q: 3, gain: 0.09, dur: 0.035, when: i * gap });
});

export const sprout = safe(() => {
  for (let i = 0; i < 6; i++) tone({ type: "sine", freq: 300 + i * 90, to: 500 + i * 120, gain: 0.03, dur: 0.18, when: i * 0.08 });
});

export const pop = safe(() => {
  tone({ type: "sine", freq: 560, to: 1200, gain: 0.08, dur: 0.08 });
  burst({ type: "highpass", freq: 3000, gain: 0.05, dur: 0.04 });
});

export const plonk = safe(() => {
  tone({ type: "triangle", freq: 330, to: 196, gain: 0.08, dur: 0.4 });
});

export const firework = safe((when = 0) => {
  burst({ type: "lowpass", freq: 400, q: 0.8, gain: 0.14, attack: 0.005, dur: 0.5, sweep: 0.4, when });
  for (let i = 0; i < 6; i++) burst({ type: "highpass", freq: 4000, gain: 0.03, dur: 0.03, when: when + 0.15 + i * 0.07 + Math.random() * 0.04 });
});

export const cricket = safe(() => {
  for (let i = 0; i < 3; i++) tone({ type: "square", freq: 4300 + Math.random() * 200, gain: 0.005, attack: 0.004, dur: 0.035, when: i * 0.06 });
});

export const trickle = safe(() => {
  for (let i = 0; i < 4; i++) burst({ type: "bandpass", freq: 2400 + Math.random() * 2000, q: 4, gain: 0.012, dur: 0.05, when: i * 0.09 + Math.random() * 0.05 });
});

export const yawn = safe(() => tone({ type: "triangle", freq: 520, to: 300, gain: 0.04, attack: 0.1, dur: 0.7 }));
