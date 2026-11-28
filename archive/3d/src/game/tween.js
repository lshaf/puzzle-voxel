const active = new Set();

export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  in: (t) => t * t * t,
  bounce: (t) => {
    const n = 7.5625, d = 2.75;
    if (t < 1 / d) return n * t * t;
    if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
    if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
    return n * (t -= 2.625 / d) * t + 0.984375;
  },
};

export function tween(seconds, fn, e = ease.inOut) {
  return new Promise((done) => active.add({ t: 0, seconds, fn, e, done }));
}

export const wait = (seconds) => tween(seconds, () => {});

export function updateTweens(dt) {
  for (const tw of active) {
    tw.t = Math.min(1, tw.t + dt / tw.seconds);
    tw.fn(tw.e(tw.t), tw.t);
    if (tw.t >= 1) {
      active.delete(tw);
      tw.done();
    }
  }
}
