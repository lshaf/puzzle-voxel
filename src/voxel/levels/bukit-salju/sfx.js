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

export function crackle(level = 1) {
  const n = 1 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) burst({ freq: 1800 + Math.random() * 2600, q: 2.5, gain: 0.05 * level, dur: 0.02 + Math.random() * 0.03, when: i * (0.02 + Math.random() * 0.05) });
}

export function gust() {
  burst({ type: "lowpass", freq: 380, q: 0.7, gain: 0.03, attack: 1.2, dur: 3.2, sweep: 2.2 });
}

export function sizzle() {
  burst({ type: "highpass", freq: 3200, q: 0.5, gain: 0.07, attack: 0.05, dur: 1.6, sweep: 0.6 });
}

export function crunch() {
  for (let i = 0; i < 4; i++) burst({ type: "lowpass", freq: 900 + Math.random() * 500, q: 1.2, gain: 0.12, dur: 0.08, when: i * 0.06 });
}

export function thud() {
  burst({ type: "lowpass", freq: 260, q: 1, gain: 0.25, attack: 0.004, dur: 0.35, sweep: 0.4 });
}
