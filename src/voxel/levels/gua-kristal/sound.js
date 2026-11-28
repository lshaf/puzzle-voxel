import { audio } from "../../../audio/context.js";
import { tine, NOTES } from "../../../audio/sfx.js";

export const TONE = { ...NOTES, high: 1046.5, top: 1567.98, low: 392.0 };

export function sing(color, when = 0, gain = 0.5) {
  tine(NOTES[color], when, gain);
  tine(NOTES[color] * 2, when + 0.01, gain * 0.12);
}

export function chord() {
  ["red", "green", "blue"].forEach((c, i) => tine(NOTES[c], i * 0.05, 0.32));
  tine(TONE.high, 0.2, 0.3);
  tine(TONE.top, 0.32, 0.2);
  tine(TONE.low, 0.0, 0.25);
}

export function plink(gain = 0.05) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = 1500 + Math.random() * 900;
  o.type = "sine";
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(f * 0.55, t + 0.09);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.2);
}

export function shimmer() {
  const base = [2093, 2349.3, 2637, 3136][Math.floor(Math.random() * 4)];
  tine(base, 0, 0.025);
  tine(base * 1.5, 0.12, 0.015);
}

function noise(seconds) {
  const { ctx } = audio(), n = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
    d[i] = last * 6;
  }
  return buf;
}

export function rumble(seconds = 3, gain = 0.5) {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime, src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = noise(seconds);
  f.type = "lowpass";
  f.frequency.value = 220;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.3);
  g.gain.setValueAtTime(gain, t + seconds - 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(t);
  src.stop(t + seconds);
}

export function clunk() {
  const { ctx, sfxBus } = audio();
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(150, t);
  o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
  g.gain.setValueAtTime(0.4, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.35);
  o.connect(g).connect(sfxBus);
  o.start(t);
  o.stop(t + 0.4);
}
