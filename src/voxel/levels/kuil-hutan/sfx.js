import { audio } from "../../../audio/context.js";

let noiseBuf = null, falls = null;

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

export function startFalls() {
  if (falls) return;
  const { ctx, sfxBus } = audio();
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(ctx);
  src.loop = true;
  f.type = "lowpass";
  f.frequency.value = 900;
  g.gain.value = 0.0001;
  g.gain.setTargetAtTime(0.035, ctx.currentTime, 1.5);
  src.connect(f).connect(g).connect(sfxBus);
  src.start();
  falls = { f, g };
}

export function fallsNear(k) {
  if (!falls) return;
  const { ctx } = audio();
  falls.g.gain.setTargetAtTime(0.02 + 0.05 * k, ctx.currentTime, 0.4);
}

export function squawk() {
  tone(1400, { type: "sawtooth", gain: 0.035, dur: 0.18, to: 900 });
  tone(1700, { type: "square", gain: 0.02, dur: 0.14, when: 0.16, to: 1100 });
}

export function birdCall() {
  const b = 2200 + Math.random() * 900;
  tone(b, { gain: 0.025, dur: 0.12, to: b * 1.3 });
  tone(b * 1.2, { gain: 0.02, dur: 0.16, when: 0.15, to: b * 0.9 });
}

export function ribbit() {
  for (let i = 0; i < 2; i++) tone(180, { type: "square", gain: 0.03, dur: 0.07, when: i * 0.09, to: 120 });
}

export function rumble(dur = 1.2) {
  burst({ type: "lowpass", freq: 180, q: 0.8, gain: 0.22, attack: 0.05, dur, sweep: 0.6 });
}

export function creak() {
  for (let i = 0; i < 3; i++) tone(260 + i * 40, { type: "sawtooth", gain: 0.02, dur: 0.12, when: i * 0.14, to: 200 });
}

export function rustle() {
  burst({ type: "highpass", freq: 2400, q: 0.6, gain: 0.06, attack: 0.05, dur: 0.6, sweep: 0.5 });
}

export function sprout() {
  [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, { type: "triangle", gain: 0.07, dur: 0.4, when: i * 0.07 }));
}

export function sneeze() {
  tone(500, { type: "triangle", gain: 0.06, dur: 0.35, to: 900 });
  tone(700, { type: "triangle", gain: 0.06, dur: 0.3, when: 0.38, to: 1000 });
  burst({ type: "bandpass", freq: 2600, q: 0.7, gain: 0.2, attack: 0.01, dur: 0.4, when: 0.7, sweep: 0.3 });
}

export function sparkle() {
  [1318, 1568, 2093].forEach((f, i) => tone(f, { gain: 0.04, dur: 0.5, when: i * 0.05 }));
}

export function thunk() {
  burst({ type: "lowpass", freq: 300, q: 1, gain: 0.25, attack: 0.004, dur: 0.3, sweep: 0.4 });
  tone(660, { type: "triangle", gain: 0.05, dur: 0.6, when: 0.05 });
}
