import * as THREE from "three";

const loader = new THREE.TextureLoader();

export function loadSheet(json, url) {
  const tex = loader.load(url);
  tex.colorSpace = THREE.NoColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  const m = json.meta.pixelfx;
  return {
    tex,
    fps: m.fps,
    loop: m.loop,
    frames: m.frames,
    fw: m.frameSize[0],
    fh: m.frameSize[1],
    pivot: m.pivot,
    columns: m.columns,
    w: json.meta.size.w,
    h: json.meta.size.h,
  };
}

export class SheetSprite {
  constructor(anims, start) {
    this.anims = anims;
    this.material = new THREE.SpriteMaterial({ transparent: true, depthWrite: false, alphaTest: 0.04 });
    this.sprite = new THREE.Sprite(this.material);
    this.sprite.renderOrder = 1;
    this.flip = false;
    this.time = 0;
    this.play(start);
  }

  play(name, restart = false, keepTime = false) {
    if (this.name === name && !restart) return;
    const a = this.anims[name];
    this.name = name;
    this.anim = a;
    if (!keepTime || restart) this.time = 0;
    const tex = a.tex.clone();
    tex.needsUpdate = true;
    if (this.material.map) this.material.map.dispose();
    this.material.map = tex;
    this.material.needsUpdate = true;
    this.sprite.scale.set(a.fw, a.fh, 1);
    this.applyFlip();
    this.setFrame(keepTime ? this.frameFor(this.time) : 0);
  }

  get duration() {
    return this.anim.frames / this.anim.fps;
  }

  applyFlip() {
    const a = this.anim, px = a.pivot[0] / a.fw;
    this.material.map.repeat.set(((this.flip ? -1 : 1) * a.fw) / a.w, a.fh / a.h);
    this.sprite.center.set(this.flip ? 1 - px : px, 1 - a.pivot[1] / a.fh);
  }

  setFlip(f) {
    if (f === this.flip) return;
    this.flip = f;
    this.applyFlip();
    this.setFrame(this.frame ?? 0);
  }

  frameFor(time) {
    const a = this.anim, n = Math.floor(time * a.fps);
    return a.loop ? n % a.frames : Math.min(n, a.frames - 1);
  }

  setFrame(i) {
    const a = this.anim, col = i % a.columns, row = Math.floor(i / a.columns);
    this.frame = i;
    this.material.map.offset.set(((col + (this.flip ? 1 : 0)) * a.fw) / a.w, 1 - ((row + 1) * a.fh) / a.h);
  }

  update(dt) {
    this.time += dt;
    this.setFrame(this.frameFor(this.time));
  }
}
