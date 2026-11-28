import { SheetSprite } from "../sprites/sheet.js";

export function createVfx(lib, scene, views) {
  const live = new Set();
  function spawn(name, pos, lift = 0, { onTop = false } = {}) {
    const s = new SheetSprite({ [name]: lib[name] }, name);
    s.sprite.renderOrder = onTop ? 10 : 2;
    if (onTop) {
      s.material.depthTest = false;
      s.material.needsUpdate = true;
    }
    scene.add(s.sprite);
    const fx = { s, pos: pos.clone(), lift, left: s.duration };
    live.add(fx);
    return fx;
  }
  function update(dt) {
    const toCam = views.toCamera();
    for (const fx of live) {
      fx.left -= dt;
      fx.s.update(dt);
      fx.s.sprite.position.copy(fx.pos).addScaledVector(toCam, 8);
      fx.s.sprite.position.y += fx.lift;
      if (fx.left <= 0) {
        scene.remove(fx.s.sprite);
        fx.s.material.map?.dispose();
        fx.s.material.dispose();
        live.delete(fx);
      }
    }
  }
  return { spawn, update };
}
