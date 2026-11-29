import { glyph } from "./glyphs.js";
import { SKILLS, SLOT_COUNT } from "./skills.js";

const DONE_KEY = "lumi.done";

function loadDone() {
  try {
    return new Set(JSON.parse(localStorage.getItem(DONE_KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

function saveDone(set) {
  try {
    localStorage.setItem(DONE_KEY, JSON.stringify([...set]));
  } catch {}
}

export function createUi(screen, levels, { current = 0, skills = ["glow"], onSkill, onAction, musicOn = true, onMusic, icons = {} } = {}) {
  const icon = (name, size) => (icons[name] ? `<img class="vox" src="${icons[name]}" width="${size}" height="${size}" alt="" draggable="false">` : glyph(name, size));
  const $ = (id) => document.getElementById(id);
  const bubble = $("say"), text = bubble.querySelector("p"), mark = $("marker");
  const menu = $("menu-dialog"), map = $("map-dialog"), winD = $("win-dialog"), logD = $("log-dialog");
  const history = [];
  const done = loadDone();
  const level = levels[current];
  let timer = 0;

  document.documentElement.style.setProperty("--accent", level.theme?.accent ?? "#7ff0e0");
  $("level-num").textContent = current + 1;
  $("level-name").textContent = level.name;
  $("level-glyph").innerHTML = icon(level.theme?.glyph ?? "mushroom", 32);
  $("say-face").innerHTML = icon("owl", 44);
  $("hint").innerHTML = icon("owl", 40) + `<span class="sr">Petunjuk dari Tock</span>`;
  $("menu").innerHTML = icon("menu", 30) + `<span class="sr">Menu</span>`;
  $("log").innerHTML = icon("scroll", 34) + `<span class="sr">Catatan percakapan</span>`;
  $("medal").innerHTML = icon("star", 84);
  setTimeout(() => $("tips").classList.add("fade"), 14000);

  const bar = $("skills"), slots = {};
  const wrap = (btn, key, extra = "") => {
    const w = document.createElement("div");
    w.className = `slot-wrap ${extra}`.trim();
    w.append(btn);
    if (key) w.insertAdjacentHTML("beforeend", `<kbd>${key}</kbd>`);
    return w;
  };
  const act = document.createElement("button");
  act.className = "slot cube act-slot";
  act.innerHTML = `${icon("hand", 40)}<span class="name">Aksi</span>`;
  act.addEventListener("click", () => onAction?.());
  bar.append(wrap(act, "Spasi", "act"), Object.assign(document.createElement("i"), { className: "bar-gap" }));
  for (let i = 0; i < SLOT_COUNT; i++) {
    const s = SKILLS[skills[i]];
    const b = document.createElement("button");
    if (s) {
      b.className = "slot cube";
      b.dataset.skill = s.id;
      b.setAttribute("aria-pressed", "false");
      b.title = s.about;
      b.innerHTML = `${icon(s.icon, 40)}<span class="name">${s.name}</span><i class="cd"></i>`;
      b.addEventListener("click", () => onSkill?.(s.id));
      slots[s.id] = b;
      bar.append(wrap(b, s.key ?? String(i + 1)));
    } else {
      b.className = "slot cube empty";
      b.disabled = true;
      b.title = "Keahlian baru akan terbuka di petualangan berikutnya";
      b.innerHTML = `${icon("lock", 26)}<span class="sr">Belum terbuka</span>`;
      bar.append(wrap(b));
    }
  }

  let mapBuilt = false;
  function renderMap() {
    if (mapBuilt) {
      map.querySelectorAll(".isle").forEach((b) => {
        const m = levels[+b.dataset.i];
        if (done.has(m.id) && !b.querySelector(".got")) b.querySelector(".label").insertAdjacentHTML("beforeend", `<span class="got">${icon("star", 24)}<span class="sr">Selesai</span></span>`);
      });
      return;
    }
    mapBuilt = true;
    map.querySelector("ol").innerHTML = levels.map((m, i) => {
      const th = m.theme ?? {};
      return `<li><button class="isle${i === current ? " here" : ""}" data-i="${i}" style="--sky1:${th.sky?.[0] ?? "#2a1f5c"};--sky2:${th.sky?.[1] ?? "#4a2f6e"};--ground:${th.ground ?? "#4f8a4a"}">
        <span class="scene">${icon(th.glyph ?? "mushroom", 76)}</span>
        <span class="label"><span class="n cube">${i + 1}</span><span class="t">${m.name}</span>${done.has(m.id) ? `<span class="got">${icon("star", 24)}<span class="sr">Selesai</span></span>` : ""}</span>
        ${i === current ? `<span class="you cube">Kamu di sini</span>` : ""}
      </button></li>`;
    }).join("");
  }

  function scrollToCurrent() {
    const list = map.querySelector("ol"), here = map.querySelector(".isle.here");
    if (!here) return;
    list.scrollTop = Math.max(0, here.offsetTop - list.offsetTop - (list.clientHeight - here.offsetHeight) / 2);
  }

  function go(i) {
    location.hash = levels[i].id;
    location.reload();
  }

  let byPointer = true;
  window.addEventListener("pointerdown", () => (byPointer = true), true);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Tab") byPointer = false;
  }, true);
  document.addEventListener("mousedown", (e) => {
    if (e.target.closest?.("button")) e.preventDefault();
  });

  function open(d) {
    for (const x of [menu, map, winD, logD]) if (x !== d && x.open) x.close();
    if (!d.open) d.showModal();
    if (byPointer) d.focus({ preventScroll: true });
  }

  const markerBtn = $("marker-toggle");
  let showMarker = false;
  try {
    showMarker = localStorage.getItem("lumi.marker") === "1";
  } catch {}
  const setMarkerLabel = () => {
    markerBtn.setAttribute("aria-pressed", String(showMarker));
    markerBtn.querySelector("b").textContent = showMarker ? "Nyala" : "Mati";
    if (!showMarker) mark.hidden = true;
  };
  setMarkerLabel();
  markerBtn.addEventListener("click", () => {
    showMarker = !showMarker;
    try {
      localStorage.setItem("lumi.marker", showMarker ? "1" : "0");
    } catch {}
    setMarkerLabel();
  });

  const musicBtn = $("music-toggle");
  const setMusicLabel = (on) => {
    musicBtn.setAttribute("aria-pressed", String(on));
    musicBtn.querySelector("b").textContent = on ? "Nyala" : "Mati";
  };
  setMusicLabel(musicOn);
  musicBtn.addEventListener("click", () => {
    musicOn = !musicOn;
    setMusicLabel(musicOn);
    onMusic?.(musicOn);
  });

  $("menu").addEventListener("click", () => open(menu));
  const logList = logD.querySelector(".log-list");
  function openLog() {
    logList.innerHTML = "";
    for (const line of history) {
      const li = document.createElement("li");
      li.innerHTML = `<span class="who">Tock</span><p></p>`;
      li.querySelector("p").textContent = line;
      logList.append(li);
    }
    logD.querySelector(".log-empty").hidden = history.length > 0;
    open(logD);
    logList.scrollTop = logList.scrollHeight;
  }
  $("log").addEventListener("click", openLog);
  $("open-log").addEventListener("click", openLog);
  logD.addEventListener("click", (e) => {
    if (e.target === logD || e.target.closest("[data-close]")) logD.close();
  });
  window.addEventListener("keydown", (e) => {
    if ((e.key === "l" || e.key === "L") && !e.repeat && !menu.open && !map.open && !winD.open) {
      e.preventDefault();
      if (logD.open) logD.close();
      else openLog();
    }
  });
  $("resume").addEventListener("click", () => menu.close());
  $("open-map").addEventListener("click", () => {
    renderMap();
    open(map);
    scrollToCurrent();
  });
  $("restart").addEventListener("click", () => location.reload());
  $("again").addEventListener("click", () => location.reload());
  map.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-i]");
    if (b) go(+b.dataset.i);
    else if (e.target === map || e.target.closest("[data-close]")) map.close();
  });
  menu.addEventListener("click", (e) => e.target === menu && menu.close());
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !menu.open && !map.open && !winD.open && !logD.open) {
      e.preventDefault();
      open(menu);
    }
  });


  function place(x, y) {
    if (!showMarker) return;
    mark.style.left = `${x}px`;
    mark.style.top = `${y}px`;
    mark.hidden = false;
  }

  function say(msg, seconds = 7) {
    if (history[history.length - 1] !== msg) {
      history.push(msg);
      if (history.length > 80) history.shift();
    }
    seconds = Math.max(seconds, 2.5 + msg.split(/\s+/).length * 0.42);
    text.textContent = msg;
    bubble.hidden = false;
    bubble.classList.remove("pop");
    void bubble.offsetWidth;
    bubble.classList.add("pop");
    clearTimeout(timer);
    timer = setTimeout(() => (bubble.hidden = true), seconds * 1000);
  }

  function setSkill(id, on) {
    slots[id]?.setAttribute("aria-pressed", String(on));
  }

  function cooldown(id, seconds) {
    const b = slots[id];
    if (!b) return;
    const cd = b.querySelector(".cd");
    cd.style.animation = "none";
    void cd.offsetWidth;
    cd.style.animation = `cool ${seconds}s steps(8, end) forwards`;
  }

  return {
    say,
    get paused() {
      return menu.open || map.open || winD.open || logD.open;
    },
    get glowButton() {
      return slots.glow ?? bar;
    },
    skillButton: (id) => slots[id] ?? null,
    setSkill,
    cooldown,
    setGlow: (on) => setSkill("glow", on),
    marker(x, y) {
      if (x === null || x === undefined) {
        mark.hidden = true;
        return;
      }
      const p = screen.toClient(x, y);
      place(p.x, p.y);
    },
    markerOn(el) {
      const r = el.getBoundingClientRect();
      place(r.left + r.width / 2, r.top + r.height / 2);
    },
    win(meta) {
      bubble.hidden = true;
      done.add(levels[meta.index].id);
      saveDone(done);
      winD.querySelector("p").textContent = meta.win;
      const next = $("next"), last = meta.index + 1 >= levels.length;
      next.textContent = last ? "Lihat peta" : "Misi berikutnya";
      next.onclick = () => {
        if (last) {
          renderMap();
          open(map);
          scrollToCurrent();
        } else go(meta.index + 1);
      };
      open(winD);
      if (!byPointer) next.focus();
    },
  };
}
