export function createInput() {
  const keys = new Set();
  const touch = { x: 0, y: 0 };
  const listeners = { action: [], skill: [] };
  const emit = (name, arg) => listeners[name].forEach((f) => f(arg));

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (document.querySelector("dialog[open]")) return;
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "w", "a", "s", "d"].includes(k)) {
      keys.add(k);
      e.preventDefault();
    } else if ((k === " " || k === "e" || k === "enter") && !e.repeat) {
      if (document.activeElement?.tagName === "BUTTON" && k !== "e") return;
      emit("action");
      e.preventDefault();
    } else if (/^[1-9]$/.test(k) && !e.repeat) emit("skill", +k - 1);
  });
  window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  window.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "touch" || document.documentElement.classList.contains("touch-ui")) return;
    document.documentElement.classList.add("touch-ui");
    window.dispatchEvent(new Event("resize"));
  }, true);

  const pad = document.getElementById("pad");
  const knob = pad?.querySelector("i");
  let padId = null;
  function padMove(e) {
    const r = pad.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    touch.x = Math.abs(dx) < 0.18 ? 0 : dx;
    touch.y = Math.abs(dy) < 0.18 ? 0 : dy;
    if (knob) knob.style.transform = `translate(${dx * 28}px, ${dy * 28}px)`;
  }
  function padEnd() {
    padId = null;
    touch.x = touch.y = 0;
    if (knob) knob.style.transform = "";
  }
  pad?.addEventListener("pointerdown", (e) => {
    padId = e.pointerId;
    pad.setPointerCapture(e.pointerId);
    padMove(e);
  });
  pad?.addEventListener("pointermove", (e) => e.pointerId === padId && padMove(e));
  pad?.addEventListener("pointerup", padEnd);
  pad?.addEventListener("pointercancel", padEnd);
  document.getElementById("act")?.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    emit("action");
  });

  return {
    on: (name, f) => listeners[name].push(f),
    vector() {
      let x = touch.x, y = touch.y;
      if (keys.has("arrowleft") || keys.has("a")) x -= 1;
      if (keys.has("arrowright") || keys.has("d")) x += 1;
      if (keys.has("arrowup") || keys.has("w")) y -= 1;
      if (keys.has("arrowdown") || keys.has("s")) y += 1;
      const len = Math.hypot(x, y);
      return len > 1 ? { x: x / len, y: y / len } : { x, y };
    },
  };
}
