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

const safe = (fn) => (...a) => {
  try {
    fn(...a);
  } catch (e) {}
};

export const NOTE = [587.33, 739.99, 880];

export const bell = safe((i, when = 0) => {
  tine(NOTE[i], when, 0.38);
  tine(NOTE[i] * 1.5, when + 0.02, 0.07);
});

export const whoosh = safe((gain = 0.09) => {
  burst({ type: "bandpass", freq: 500, q: 0.6, gain, attack: 0.08, dur: 0.9, sweep: 3.5 });
  burst({ type: "lowpass", freq: 300, q: 0.5, gain: gain * 0.6, attack: 0.2, dur: 1.4, sweep: 1.8 });
});

export const sandHiss = safe(() => {
  burst({ type: "highpass", freq: 3200, q: 0.5, gain: 0.05, attack: 0.05, dur: 1.1, sweep: 0.6 });
  burst({ type: "bandpass", freq: 1200, q: 0.7, gain: 0.05, attack: 0.1, dur: 1.4, sweep: 0.5 });
});

export const splash = safe((gain = 0.12) => {
  burst({ type: "bandpass", freq: 900, q: 0.8, gain, attack: 0.005, dur: 0.35, sweep: 0.5 });
  for (let i = 0; i < 5; i++) tone({ type: "sine", freq: 900 + Math.random() * 900, to: 1800 + Math.random() * 600, gain: 0.03, dur: 0.08, when: 0.05 + i * 0.05 });
});

export const gulp = safe(() => {
  for (let i = 0; i < 3; i++) tone({ type: "sine", freq: 380 - i * 40, to: 220, gain: 0.08, dur: 0.12, when: i * 0.18 });
});

export const sprout = safe(() => {
  tone({ type: "triangle", freq: 330, to: 990, gain: 0.07, attack: 0.05, dur: 0.6 });
  [523.25, 659.25, 783.99].forEach((f, i) => tine(f, 0.25 + i * 0.1, 0.18));
});

export const gnaw = safe(() => {
  for (let i = 0; i < 9; i++) burst({ type: "bandpass", freq: 2600 + Math.random() * 1200, q: 2, gain: 0.07, dur: 0.04, when: i * 0.09 });
});

export const pop = safe(() => {
  tone({ type: "sine", freq: 520, to: 1300, gain: 0.12, dur: 0.08 });
});

export const meow = safe(() => {
  tone({ type: "triangle", freq: 560, to: 820, gain: 0.05, attack: 0.05, dur: 0.25 });
  tone({ type: "triangle", freq: 820, to: 480, gain: 0.05, attack: 0.02, dur: 0.4, when: 0.24 });
});

export const purr = safe(() => {
  for (let i = 0; i < 6; i++) burst({ type: "lowpass", freq: 160, q: 2, gain: 0.08, attack: 0.04, dur: 0.16, when: i * 0.2 });
});

export const yawn = safe(() => {
  tone({ type: "triangle", freq: 620, to: 300, gain: 0.05, attack: 0.15, dur: 0.9 });
});

export const squeak = safe(() => {
  tone({ type: "triangle", freq: 1900, to: 2600, gain: 0.05, dur: 0.12 });
  tone({ type: "triangle", freq: 2100, to: 2900, gain: 0.05, dur: 0.14, when: 0.18 });
});

export const grind = safe(() => {
  burst({ type: "lowpass", freq: 420, q: 1.5, gain: 0.14, attack: 0.1, dur: 1.2, sweep: 0.7 });
  tone({ type: "sawtooth", freq: 70, to: 55, gain: 0.03, attack: 0.1, dur: 1.1 });
});

export const thunk = safe(() => {
  burst({ type: "lowpass", freq: 300, q: 1, gain: 0.18, attack: 0.004, dur: 0.25, sweep: 0.5 });
});

export const click = safe(() => {
  burst({ type: "bandpass", freq: 3200, q: 3, gain: 0.1, dur: 0.04 });
  burst({ type: "bandpass", freq: 1800, q: 3, gain: 0.08, dur: 0.05, when: 0.08 });
});

export const gush = safe(() => {
  burst({ type: "lowpass", freq: 900, q: 0.6, gain: 0.12, attack: 0.3, dur: 2.6, sweep: 0.6 });
  burst({ type: "bandpass", freq: 2400, q: 0.4, gain: 0.05, attack: 0.4, dur: 2.2 });
});

export const trickle = safe(() => {
  for (let i = 0; i < 4; i++) tone({ type: "sine", freq: 1100 + Math.random() * 800, to: 1700 + Math.random() * 500, gain: 0.012, dur: 0.07, when: i * 0.12 + Math.random() * 0.05 });
});

export const cricket = safe(() => {
  for (let i = 0; i < 3; i++) tone({ type: "square", freq: 4600 + Math.random() * 200, gain: 0.005, attack: 0.004, dur: 0.03, when: i * 0.055 });
});

export const frog = safe(() => {
  tone({ type: "square", freq: 140, to: 110, gain: 0.02, attack: 0.01, dur: 0.12 });
  tone({ type: "square", freq: 150, to: 115, gain: 0.018, attack: 0.01, dur: 0.12, when: 0.2 });
});

export const hoot = safe(() => {
  tone({ type: "sine", freq: 410, to: 380, gain: 0.04, attack: 0.05, dur: 0.35 });
  tone({ type: "sine", freq: 400, to: 360, gain: 0.035, attack: 0.05, dur: 0.5, when: 0.45 });
});

export const breeze = safe(() => {
  burst({ type: "lowpass", freq: 340, q: 0.6, gain: 0.025, attack: 1.4, dur: 3.4, sweep: 2 });
});

export const harp = safe(() => {
  [293.66, 369.99, 440, 587.33, 739.99, 880, 1174.66].forEach((f, i) => tine(f, i * 0.11, 0.24));
  tone({ type: "sine", freq: 146.83, gain: 0.08, attack: 0.6, dur: 3.5 });
});
