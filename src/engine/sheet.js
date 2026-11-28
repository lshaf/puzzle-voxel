const images = new Map();

function image(url) {
  if (!images.has(url)) {
    const img = new Image();
    img.src = url;
    images.set(url, img);
  }
  return images.get(url);
}

export function loadSheet(json, url) {
  const m = json.meta.pixelfx;
  return {
    url,
    get img() { return image(url); },
    fps: m.fps,
    loop: m.loop,
    frames: m.frames,
    fw: m.frameSize[0],
    fh: m.frameSize[1],
    pivot: m.pivot,
    columns: m.columns,
  };
}

export class Sprite {
  constructor(anims, start) {
    this.anims = anims;
    this.flip = false;
    this.time = 0;
    this.visible = true;
    this.play(start);
  }

  play(name, restart = false) {
    if (this.name === name && !restart) return;
    this.name = name;
    this.anim = this.anims[name];
    this.time = 0;
  }

  get duration() {
    return this.anim.frames / this.anim.fps;
  }

  get done() {
    return !this.anim.loop && this.time >= this.duration;
  }

  frame() {
    const a = this.anim, n = Math.floor(this.time * a.fps);
    return a.loop ? n % a.frames : Math.min(n, a.frames - 1);
  }

  update(dt) {
    this.time += dt;
  }

  draw(ctx, x, y, alpha = 1) {
    if (!this.visible) return;
    const a = this.anim, img = a.img;
    if (!img.complete || !img.naturalWidth) return;
    const i = this.frame(), sx = (i % a.columns) * a.fw, sy = Math.floor(i / a.columns) * a.fh;
    const px = Math.round(x), py = Math.round(y);
    ctx.save();
    ctx.globalAlpha = alpha;
    if (this.flip) {
      ctx.translate(px, py);
      ctx.scale(-1, 1);
      ctx.drawImage(img, sx, sy, a.fw, a.fh, -a.pivot[0], -a.pivot[1], a.fw, a.fh);
    } else {
      ctx.drawImage(img, sx, sy, a.fw, a.fh, px - a.pivot[0], py - a.pivot[1], a.fw, a.fh);
    }
    ctx.restore();
  }

  bounds(x, y) {
    const a = this.anim, left = this.flip ? x - (a.fw - a.pivot[0]) : x - a.pivot[0];
    return { x: left, y: y - a.pivot[1], w: a.fw, h: a.fh };
  }
}
