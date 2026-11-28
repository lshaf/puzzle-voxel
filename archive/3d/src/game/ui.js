import { MISSIONS } from "./mission.js";

export function createUi(canvas) {
  const bubble = document.getElementById("say");
  const text = bubble.querySelector("p");
  const mark = document.getElementById("marker");
  const win = document.getElementById("win");
  const next = document.getElementById("next");
  const glowButton = document.getElementById("glow");
  const picker = document.getElementById("picker");
  let timer = 0;

  function say(msg, seconds = 7) {
    text.textContent = msg;
    bubble.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => (bubble.hidden = true), seconds * 1000);
  }

  function place(x, y) {
    mark.style.left = `${x}px`;
    mark.style.top = `${y}px`;
    mark.hidden = false;
  }

  function marker(x, y) {
    if (x === null || x < -1 || x > 1 || y < -1 || y > 1) {
      mark.hidden = true;
      return;
    }
    const r = canvas.getBoundingClientRect();
    place(r.left + ((x + 1) / 2) * r.width, r.top + ((1 - y) / 2) * r.height);
  }

  function markerOn(el) {
    const r = el.getBoundingClientRect();
    place(r.left + r.width / 2, r.top + r.height / 2);
  }

  function go(i) {
    location.hash = MISSIONS[i].id;
    location.reload();
  }

  document.getElementById("again").addEventListener("click", () => location.reload());
  document.getElementById("missions").addEventListener("click", () => (picker.hidden = !picker.hidden));
  picker.querySelector("ol").innerHTML = MISSIONS.map((m, i) => `<li><button data-i="${i}">Misi ${i + 1}: ${m.name}</button></li>`).join("");
  picker.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (b) go(+b.dataset.i);
    else if (e.target === picker) picker.hidden = true;
  });

  return {
    say,
    marker,
    markerOn,
    glowButton,
    setGlow: (on) => glowButton.setAttribute("aria-pressed", String(on)),
    win(meta) {
      bubble.hidden = true;
      win.querySelector("p").textContent = meta.winText;
      next.hidden = meta.index + 1 >= MISSIONS.length;
      next.onclick = () => go(meta.index + 1);
      win.hidden = false;
      (next.hidden ? document.getElementById("again") : next).focus();
    },
  };
}
