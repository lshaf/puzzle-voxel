let ctx = null;
let master = null;
let musicBus = null;
let sfxBus = null;

export function audio() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    musicBus.gain.value = 0.35;
    musicBus.connect(master);
    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);
  }
  if (ctx.state === "suspended") ctx.resume();
  return { ctx, master, musicBus, sfxBus };
}

export function setMuted(muted) {
  const { ctx, master } = audio();
  master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
}
