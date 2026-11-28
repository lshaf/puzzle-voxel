import { audio } from "./context.js";
import KEBUN from "./songs/kebun-1.js";

const SCHEDULER_INTERVAL_MS = 25;
const LOOKAHEAD_VISIBLE = 0.15;
const LOOKAHEAD_HIDDEN = 1.5;
const LATE_TOLERANCE = 0.02;
const FADE_OUT_SECONDS = 0.5;
const FADE_IN_SECONDS = 1.2;
const DUCK_LEVEL = 0.3;
const MIN_HZ = 20;
const MAX_HZ = 5000;
const EPS = 1e-6;

const NOTE_INDEX = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const MINOR_SCALES = new Set(["minor", "aeolian", "dorian", "phrygian", "locrian", "minor-pentatonic", "harmonic-minor", "melodic-minor"]);

const DEFAULT_VOICE = {
  wave: "sine",
  unison: 1,
  detune: 0,
  partials: null,
  fm: null,
  filter: null,
  vibrato: null,
  bend: null,
  noise: null,
  attack: 0.005,
  decay: 0.5,
  sustain: 0,
  release: 0.2,
  gain: 1,
  octave: 0,
};

export const PRESETS = {
  sine: {},
  celesta: { partials: [[2, 0.16, 0.35], [4, 0.07, 0.07]], attack: 0.004, decay: 0.7, sustain: 0, release: 0.18 },
  musicBox: { partials: [[3, 0.1, 0.18], [5.4, 0.035, 0.05]], attack: 0.002, decay: 0.9, sustain: 0, release: 0.6 },
  glassBell: { partials: [[2.76, 0.22, 0.6], [5.4, 0.07, 0.2]], fm: { ratio: 3.5, index: 0.15, decay: 0.3 }, attack: 0.003, decay: 1.6, sustain: 0, release: 0.9 },
  fmBell: { fm: { ratio: 3.5, index: 1.1, decay: 0.5 }, attack: 0.003, decay: 1.2, sustain: 0, release: 0.5 },
  drip: { partials: [[2, 0.12, 0.04]], bend: { from: -4, time: 0.025 }, attack: 0.002, decay: 0.09, sustain: 0, release: 0.08 },
  arp: { attack: 0.006, decay: 0.22, sustain: 0, release: 0.1 },
  pluck: { wave: "sawtooth", filter: { type: "lowpass", freq: 7, to: 1.6, time: 0.12, q: 0.8, track: true }, attack: 0.003, decay: 0.35, sustain: 0, release: 0.1, gain: 0.7 },
  harp: { wave: "triangle", filter: { type: "lowpass", freq: 8, to: 2.5, time: 0.25, q: 0.5, track: true }, attack: 0.002, decay: 1.1, sustain: 0, release: 0.7 },
  marimba: { partials: [[4, 0.28, 0.02], [10, 0.05, 0.008]], attack: 0.002, decay: 0.28, sustain: 0, release: 0.08 },
  rhodes: { fm: { ratio: 1, index: 0.9, decay: 0.35, sustain: 0.1 }, attack: 0.004, decay: 1.2, sustain: 0.25, release: 0.25 },
  flute: {
    partials: [[2, 0.1, 0], [3, 0.04, 0]],
    attack: 0.08,
    decay: 0.6,
    sustain: 0.8,
    release: 0.14,
    vibrato: { rate: 4.8, depth: 10, delay: 0.25 },
    noise: { amount: 0.12, freq: 2, q: 1.5, decay: 0.05, track: true },
  },
  choir: {
    wave: "triangle",
    unison: 2,
    detune: 6,
    filter: { type: "lowpass", freq: 1400, q: 0.7 },
    attack: 0.3,
    decay: 1,
    sustain: 0.85,
    release: 0.5,
    vibrato: { rate: 4.5, depth: 7, delay: 0.35 },
    gain: 0.6,
  },
  softPad: { wave: "triangle", unison: 2, detune: 7, attack: 0.9, decay: 1, sustain: 1, release: 0.45, gain: 0.5 },
  warmPad: { wave: "triangle", unison: 2, detune: 5, partials: [[2, 0.15, 0]], attack: 0.6, decay: 1, sustain: 1, release: 0.6, gain: 0.5 },
  airPad: { wave: "sawtooth", unison: 2, detune: 9, filter: { type: "lowpass", freq: 650, q: 0.4 }, attack: 1.6, decay: 1, sustain: 1, release: 1.2, gain: 0.4 },
  glassPad: { unison: 2, detune: 4, partials: [[2, 0.25, 0], [3, 0.08, 0]], attack: 1.2, decay: 1, sustain: 1, release: 1.2, gain: 0.5 },
  softBass: { wave: "triangle", filter: { type: "lowpass", freq: 1500, to: 420, time: 0.08, q: 0.7 }, attack: 0.008, decay: 0.4, sustain: 0, release: 0.08 },
  roundBass: { partials: [[2, 0.2, 0]], attack: 0.02, decay: 0.9, sustain: 0.55, release: 0.15 },
  pluckBass: { wave: "triangle", filter: { type: "lowpass", freq: 900, to: 300, time: 0.1, q: 1 }, attack: 0.005, decay: 0.3, sustain: 0.2, release: 0.08 },
};

export const KIT = ["kick", "tick", "shaker", "brush", "block", "blockLow", "hand", "handLow", "sleigh", "wave", "wind"];
const KIT_SET = new Set(KIT);

const noiseCache = new WeakMap();
const impulseCache = new WeakMap();

/**
 * @typedef {Object} Voice
 * @property {string} [preset]
 * @property {OscillatorType} [wave]
 * @property {number} [unison]
 * @property {number} [detune]
 * @property {Array<Array<number>>} [partials]
 * @property {{ratio: number, index: number, decay?: number, sustain?: number}} [fm]
 * @property {{type?: BiquadFilterType, freq: number, to?: number, time?: number, q?: number, track?: boolean}} [filter]
 * @property {{rate: number, depth: number, delay?: number}} [vibrato]
 * @property {{from: number, time: number}} [bend]
 * @property {{amount: number, freq: number, q?: number, decay?: number, track?: boolean}} [noise]
 * @property {number} [attack]
 * @property {number} [decay]
 * @property {number} [sustain]
 * @property {number} [release]
 * @property {number} [gain]
 * @property {number} [octave]
 */

/**
 * @typedef {Object} Part
 * @property {string} [name]
 * @property {string|Voice} [voice]
 * @property {Array<string|Array|null>} [notes]
 * @property {string|Array} [pattern]
 * @property {string|Array} [hits]
 * @property {"bar"|"chord"} [per]
 * @property {number} [level]
 * @property {number} [octave]
 * @property {number} [gate]
 * @property {number} [strum]
 * @property {number} [pan]
 * @property {number} [echo]
 * @property {number} [reverb]
 * @property {{type?: BiquadFilterType, freq: number, q?: number, sway?: {rate: number, depth: number}}} [tone]
 * @property {Array<number>} [bars]
 */

/**
 * @typedef {Object} Song
 * @property {string} id
 * @property {string} [title]
 * @property {number} bpm
 * @property {number} [beatsPerBar]
 * @property {number} [swing]
 * @property {number} [transpose]
 * @property {string} [key]
 * @property {string} [scale]
 * @property {number} [level]
 * @property {number} [introBars]
 * @property {Object<string, string|Array<number|string>>} chords
 * @property {Array<string|Array>} progression
 * @property {Object<string, Voice>} [voices]
 * @property {Array<Part>} parts
 * @property {{beats?: number, feedback?: number, tone?: number, level?: number}} [echo]
 * @property {{seconds?: number, decay?: number, tone?: number, level?: number}} [reverb]
 * @property {Object} [jingle]
 */

/**
 * @typedef {Object} Music
 * @property {() => void} start
 * @property {() => void} stop
 * @property {(v: number) => void} setVolume
 * @property {(seconds?: number) => void} duck
 * @property {() => void} playJingle
 * @property {boolean} playing
 */

/**
 * @param {number} midi
 * @returns {number}
 */
function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * @param {*} value
 * @param {number} fallback
 * @returns {number}
 */
function num(value, fallback) {
  const n = Number(value);
  return value === undefined || value === null || !Number.isFinite(n) ? fallback : n;
}

/**
 * @param {number} v
 * @param {number} lo
 * @param {number} hi
 * @returns {number}
 */
function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

/**
 * @param {string} name
 * @returns {number|null}
 */
function pitchClass(name) {
  const m = /^([A-Ga-g])([#b]*)$/.exec(String(name || "").trim());
  if (!m) return null;
  let pc = NOTE_INDEX[m[1].toUpperCase()];
  for (const c of m[2]) pc += c === "#" ? 1 : -1;
  return ((pc % 12) + 12) % 12;
}

/**
 * @param {number|string} value
 * @returns {number}
 */
export function parsePitch(value) {
  if (typeof value === "number") return value;
  const text = String(value).trim();
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  const m = /^([A-Ga-g])([#b]*)(-?\d)$/.exec(text);
  if (!m) return NaN;
  let pc = NOTE_INDEX[m[1].toUpperCase()];
  for (const c of m[2]) pc += c === "#" ? 1 : -1;
  return (Number(m[3]) + 1) * 12 + pc;
}

/**
 * @param {string} text
 * @param {string[]} warnings
 * @param {string} where
 * @returns {{items: Array<{beat: number, heads: string[], beats: number, vel: number}>, length: number}}
 */
function parseSequence(text, warnings, where) {
  const items = [];
  let beat = 0;
  let beats = 1;
  for (const token of String(text).trim().split(/\s+/)) {
    if (!token) continue;
    const m = /^([^/@]+)(?:\/([\d.]+))?(?:@([\d.]+))?$/.exec(token);
    if (!m) {
      warnings.push(`${where}: bad token "${token}"`);
      continue;
    }
    if (m[2] !== undefined) beats = Number(m[2]);
    if (!(beats > 0)) {
      warnings.push(`${where}: bad length in "${token}"`);
      beats = 1;
    }
    const vel = m[3] !== undefined ? Number(m[3]) : 1;
    if (m[1] !== "r" && m[1] !== "-") items.push({ beat, heads: m[1].split("+"), beats, vel });
    beat += beats;
  }
  return { items, length: beat };
}

/**
 * @param {string|Array|null} bar
 * @param {number} beatsPerBar
 * @param {string[]} warnings
 * @param {string} where
 * @returns {Array<{beat: number, heads: Array<string|number>, beats: number, vel: number}>}
 */
function parseBar(bar, beatsPerBar, warnings, where) {
  if (bar === null || bar === undefined) return [];
  if (typeof bar === "string") {
    const { items, length } = parseSequence(bar, warnings, where);
    if (Math.abs(length - beatsPerBar) > EPS) warnings.push(`${where}: lasts ${length} beats, bar has ${beatsPerBar}`);
    return items;
  }
  if (!Array.isArray(bar)) {
    warnings.push(`${where}: bar must be a string or an array`);
    return [];
  }
  const items = [];
  bar.forEach((hit) => {
    if (!Array.isArray(hit)) return;
    const [beat, head, beats = 1, vel = 1] = hit;
    if (!(beat >= 0) || beat >= beatsPerBar - EPS) {
      warnings.push(`${where}: onset ${beat} outside bar`);
      return;
    }
    const heads = Array.isArray(head) ? head : String(head).split("+");
    items.push({ beat: Number(beat), heads, beats: Number(beats) > 0 ? Number(beats) : 1, vel: num(vel, 1) });
  });
  return items;
}

/**
 * @param {*} pattern
 * @returns {Array}
 */
function asBarCycle(pattern) {
  if (pattern === null || pattern === undefined) return [];
  if (typeof pattern === "string") return [pattern];
  if (!Array.isArray(pattern) || pattern.length === 0) return [];
  const first = pattern[0];
  if (Array.isArray(first) && typeof first[0] === "number") return [pattern];
  return pattern;
}

/**
 * @param {*} spec
 * @param {Object} songVoices
 * @param {string[]} warnings
 * @param {string} where
 * @returns {Object}
 */
function resolveVoice(spec, songVoices, warnings, where) {
  let base = {};
  let over = {};
  let name = null;
  if (typeof spec === "string") name = spec;
  else if (spec && typeof spec === "object") {
    name = spec.preset || null;
    over = spec;
  }
  if (name) {
    if (songVoices && songVoices[name] && songVoices[name] !== spec) base = resolveVoice(songVoices[name], null, warnings, where);
    else if (PRESETS[name]) base = PRESETS[name];
    else warnings.push(`${where}: unknown voice "${name}"`);
  }
  const voice = { ...DEFAULT_VOICE, ...base, ...over };
  delete voice.preset;
  return voice;
}

/**
 * @param {number} f
 * @param {number} swing
 * @returns {number}
 */
function swingWarp(f, swing) {
  if (swing <= 0) return f;
  const whole = Math.floor(f + EPS);
  const frac = Math.max(0, f - whole);
  const warped = frac < 0.5 ? (frac * (0.5 + swing)) / 0.5 : 0.5 + swing + ((frac - 0.5) * (0.5 - swing)) / 0.5;
  return whole + warped;
}

/**
 * @param {number[]} chord
 * @param {string} head
 * @returns {number[]|null}
 */
function chordTones(chord, head) {
  if (!chord || chord.length === 0) return null;
  if (head === "*") return chord.slice();
  const index = Number(head);
  if (!Number.isInteger(index)) return null;
  const n = chord.length;
  const octave = Math.floor(index / n);
  return [chord[index - octave * n] + 12 * octave];
}

/**
 * @param {Song} input
 * @returns {Object}
 */
export function compileSong(input) {
  const song = input && input.default ? input.default : input;
  const warnings = [];
  if (!song || typeof song !== "object") throw new Error("song must be an object");
  const id = String(song.id || "song");
  const bpm = clamp(num(song.bpm, 84), 40, 200);
  const beatsPerBar = clamp(Math.round(num(song.beatsPerBar, 4)), 2, 7);
  const spb = 60 / bpm;
  const swing = clamp(num(song.swing, 0), 0, 0.3);
  const transpose = Math.round(num(song.transpose, 0));

  const chords = {};
  Object.entries(song.chords || {}).forEach(([name, value]) => {
    const list = typeof value === "string" ? value.trim().split(/\s+/) : Array.isArray(value) ? value : [];
    const midis = list.map(parsePitch);
    if (midis.length === 0 || midis.some((m) => !Number.isFinite(m))) {
      warnings.push(`chord ${name}: bad notes`);
      return;
    }
    chords[name] = midis.map((m) => m + transpose);
  });

  const progression = Array.isArray(song.progression) && song.progression.length ? song.progression : null;
  if (!progression) warnings.push("progression missing");
  const barCount = progression ? progression.length : Math.max(1, Math.round(num(song.bars, 4)));
  const barSegments = [];
  for (let b = 0; b < barCount; b++) {
    const raw = progression ? progression[b] : null;
    const where = `progression bar ${b + 1}`;
    let segments = [];
    if (typeof raw === "string") {
      const tokens = raw.trim().split(/\s+/).filter(Boolean);
      const timed = tokens.some((t) => t.includes("/"));
      if (!timed) {
        const share = beatsPerBar / Math.max(1, tokens.length);
        segments = tokens.map((name, i) => ({ start: i * share, beats: share, name }));
      } else {
        const { items, length } = parseSequence(raw, warnings, where);
        if (Math.abs(length - beatsPerBar) > EPS) warnings.push(`${where}: lasts ${length} beats, bar has ${beatsPerBar}`);
        segments = items.map((it) => ({ start: it.beat, beats: it.beats, name: it.heads[0] }));
      }
    } else if (Array.isArray(raw)) {
      segments = raw.map(([name, start = 0, beats = beatsPerBar]) => ({ start, beats, name }));
    }
    segments = segments.map((s) => {
      if (s.name && s.name !== "_" && !chords[s.name]) warnings.push(`${where}: unknown chord "${s.name}"`);
      return { start: s.start, beats: s.beats, chord: chords[s.name] || null };
    });
    if (segments.length === 0) segments = [{ start: 0, beats: beatsPerBar, chord: null }];
    barSegments.push(segments);
  }

  const totalBeats = barCount * beatsPerBar;
  const introBars = clamp(Math.round(num(song.introBars, 0)), 0, barCount - 1);
  const loopFromBeat = introBars * beatsPerBar;

  const parts = [];
  const events = [];
  (song.parts || []).forEach((rawPart, partIndex) => {
    const where = `part ${rawPart.name || partIndex}`;
    const kind = rawPart.hits ? "drums" : rawPart.pattern ? "chords" : rawPart.notes ? "melody" : null;
    if (!kind) {
      warnings.push(`${where}: needs notes, pattern or hits`);
      return;
    }
    const voice = kind === "drums" ? null : resolveVoice(rawPart.voice || "sine", song.voices, warnings, where);
    if (voice) voice.octave = num(voice.octave, 0) + Math.round(num(rawPart.octave, 0));
    const index = parts.length;
    parts.push({
      kind,
      voice,
      level: clamp(num(rawPart.level, 0.1), 0, 1),
      pan: clamp(num(rawPart.pan, 0), -1, 1),
      echo: clamp(num(rawPart.echo, 0), 0, 1),
      reverb: clamp(num(rawPart.reverb, 0), 0, 1),
      strum: clamp(num(rawPart.strum, 0), 0, 0.1),
      tone: rawPart.tone && num(rawPart.tone.freq, 0) > 0 ? rawPart.tone : null,
    });
    const gate = clamp(num(rawPart.gate, 1), 0.05, 4);
    const window = Array.isArray(rawPart.bars) ? rawPart.bars : [0, barCount];
    const from = clamp(Math.round(num(window[0], 0)), 0, barCount);
    const to = clamp(Math.round(num(window[1], barCount)), from, barCount);
    const cycle = kind === "melody" ? (Array.isArray(rawPart.notes) ? rawPart.notes : []) : asBarCycle(kind === "drums" ? rawPart.hits : rawPart.pattern);
    if (cycle.length === 0) {
      warnings.push(`${where}: empty`);
      return;
    }
    const parsed = cycle.map((bar, i) => parseBar(bar, beatsPerBar, warnings, `${where} bar ${i + 1}`));
    const per = rawPart.per === "chord" ? "chord" : "bar";
    const octaveShift = voice ? 12 * voice.octave : 0;

    /**
     * @param {number} beatInBar
     * @param {number} barIndex
     * @param {number} seconds
     * @param {number} vel
     * @param {Object} extra
     */
    const push = (beatInBar, barIndex, seconds, vel, extra) => {
      const beat = barIndex * beatsPerBar + swingWarp(beatInBar, swing);
      if (beat >= totalBeats - EPS) return;
      events.push({ beat, at: beat * spb, part: index, seconds, vel: clamp(vel, 0, 2), midi: 0, midis: null, sound: null, ...extra });
    };

    /**
     * @param {number} midi
     */
    const checkRange = (midi) => {
      const f = midiToFrequency(midi + octaveShift);
      if (!(f >= MIN_HZ && f <= MAX_HZ)) warnings.push(`${where}: note ${midi} sounds at ${f.toFixed(1)} Hz`);
    };

    for (let b = from; b < to; b++) {
      const items = parsed[(b - from) % parsed.length];
      if (kind === "melody") {
        items.forEach((it) => {
          it.heads.forEach((head) => {
            const midi = parsePitch(head) + transpose;
            if (!Number.isFinite(midi)) {
              warnings.push(`${where}: bad pitch "${head}"`);
              return;
            }
            checkRange(midi);
            push(it.beat, b, it.beats * gate * spb, it.vel, { midi });
          });
        });
      } else if (kind === "drums") {
        items.forEach((it) => {
          it.heads.forEach((head) => {
            if (!KIT_SET.has(head)) {
              warnings.push(`${where}: unknown drum "${head}"`);
              return;
            }
            push(it.beat, b, it.beats * spb, it.vel, { sound: head });
          });
        });
      } else {
        const segments = barSegments[b];
        const place = (beatInBar, seg, it) => {
          if (!seg.chord) return;
          const room = seg.start + seg.beats - beatInBar;
          const length = Math.min(it.beats, room) * gate;
          it.heads.forEach((head) => {
            const midis = chordTones(seg.chord, String(head));
            if (!midis) {
              warnings.push(`${where}: bad chord tone "${head}"`);
              return;
            }
            midis.forEach(checkRange);
            if (midis.length === 1) push(beatInBar, b, length * spb, it.vel, { midi: midis[0] });
            else push(beatInBar, b, length * spb, it.vel, { midis });
          });
        };
        if (per === "chord") {
          segments.forEach((seg) => {
            items.forEach((it) => {
              if (it.beat < seg.beats - EPS) place(seg.start + it.beat, seg, it);
            });
          });
        } else {
          items.forEach((it) => {
            const seg = segments.find((s) => it.beat >= s.start - EPS && it.beat < s.start + s.beats - EPS) || segments[segments.length - 1];
            place(it.beat, seg, it);
          });
        }
      }
    }
  });

  events.sort((a, b) => a.beat - b.beat || a.part - b.part);
  let loopFromIndex = events.findIndex((e) => e.beat >= loopFromBeat - EPS);
  if (loopFromIndex < 0) loopFromIndex = events.length;

  const echoSpec = song.echo || {};
  const reverbSpec = song.reverb || {};
  const keyPc = pitchClass(song.key);
  const scale = String(song.scale || "major").toLowerCase();

  return {
    id,
    bpm,
    spb,
    beatsPerBar,
    events,
    parts,
    level: clamp(num(song.level, 1), 0, 2),
    totalSeconds: totalBeats * spb,
    loopFromSeconds: loopFromBeat * spb,
    regionSeconds: (totalBeats - loopFromBeat) * spb,
    loopFromIndex,
    echo: {
      time: clamp(num(echoSpec.beats, 0.75) * spb, 0.05, 1.9),
      feedback: clamp(num(echoSpec.feedback, 0.3), 0, 0.85),
      tone: clamp(num(echoSpec.tone, 2400), 200, 12000),
      level: clamp(num(echoSpec.level, 1), 0, 2),
    },
    reverb: {
      seconds: clamp(num(reverbSpec.seconds, 2.5), 0.3, 6),
      decay: clamp(num(reverbSpec.decay, 3), 0.5, 10),
      tone: clamp(num(reverbSpec.tone, 3500), 200, 12000),
      level: clamp(num(reverbSpec.level, 1), 0, 2),
    },
    jingle: buildJingle(song, keyPc === null ? 5 : keyPc, MINOR_SCALES.has(scale) ? 3 : 4, transpose, warnings),
    warnings,
  };
}

/**
 * @param {Song} song
 * @param {number} keyPc
 * @param {number} third
 * @param {number} transpose
 * @param {string[]} warnings
 * @returns {Object}
 */
function buildJingle(song, keyPc, third, transpose, warnings) {
  const spec = song.jingle || {};
  const t = num(spec.third, third);
  const tonic = spec.tonic !== undefined ? parsePitch(spec.tonic) + transpose : 70 + ((keyPc - 10 + 12) % 12) + transpose;
  const R = Number.isFinite(tonic) ? tonic : 77;
  const pitches = (list) => (list || []).map((n) => [num(n[0], 0), parsePitch(n[1]) + transpose,Math.max(0.05, num(n[2], 0.3)), num(n[3], 1)]);
  const notes = spec.notes
    ? pitches(spec.notes)
    : [
        [0.0, R - 5, 0.16, 0.9],
        [0.1, R, 0.16, 0.95],
        [0.2, R + t, 0.16, 1.0],
        [0.3, R + 7, 0.2, 1.05],
        [0.45, R + 12, 1.4, 1.15],
        [0.45, R + 7, 1.4, 0.7],
        [0.45, R + t, 1.4, 0.6],
        [0.75, R + 12 + t, 0.5, 0.45],
        [0.9, R + 19, 0.9, 0.4],
      ];
  const chord = spec.chord ? spec.chord.map((p) => parsePitch(p) + transpose) : [R - 12, R - 12 + t, R - 5, R];
  const bass = spec.bass ? pitches(spec.bass) : [[0.0, R - 29, 0.4, 1], [0.45, R - 36, 1.6, 1]];
  const all = [...notes, ...bass];
  if (all.some((n) => !Number.isFinite(n[1])) || chord.some((m) => !Number.isFinite(m))) warnings.push("jingle: bad pitch");
  const chordAt = num(spec.chordAt, 0.45);
  const chordSeconds = num(spec.chordSeconds, 1.1);
  const end = Math.max(chordAt + chordSeconds, ...all.map((n) => n[0] + n[2]));
  return {
    voice: resolveVoice(spec.voice || "celesta", song.voices, warnings, "jingle"),
    chordVoice: resolveVoice(spec.chordVoice || { preset: "softPad", attack: 0.12 }, song.voices, warnings, "jingle chord"),
    bassVoice: resolveVoice(spec.bassVoice || "softBass", song.voices, warnings, "jingle bass"),
    level: num(spec.level, 0.2),
    chordLevel: num(spec.chordLevel, 0.09),
    bassLevel: num(spec.bassLevel, 0.22),
    notes: notes.filter((n) => Number.isFinite(n[1])),
    chord: chord.filter(Number.isFinite),
    bass: bass.filter((n) => Number.isFinite(n[1])),
    chordAt,
    chordSeconds,
    seconds: end + 0.8,
  };
}

/**
 * @param {AudioParam} param
 * @param {number} time
 */
function holdParam(param, time) {
  if (typeof param.cancelAndHoldAtTime === "function") {
    param.cancelAndHoldAtTime(time);
  } else {
    const current = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(current, time);
  }
}

/**
 * @param {AudioBuffer} buffer
 * @param {Float32Array} data
 * @param {number} channel
 */
function writeChannel(buffer, data, channel) {
  if (typeof buffer.copyToChannel === "function") buffer.copyToChannel(data, channel);
  else buffer.getChannelData(channel).set(data);
}

/**
 * @param {BaseAudioContext} ctx
 * @returns {AudioBuffer}
 */
function noiseFor(ctx) {
  let buffer = noiseCache.get(ctx);
  if (buffer) return buffer;
  const length = Math.floor(ctx.sampleRate);
  buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = new Float32Array(length);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  writeChannel(buffer, data, 0);
  noiseCache.set(ctx, buffer);
  return buffer;
}

/**
 * @param {BaseAudioContext} ctx
 * @param {number} seconds
 * @param {number} decay
 * @returns {AudioBuffer}
 */
function impulseFor(ctx, seconds, decay) {
  let byKey = impulseCache.get(ctx);
  if (!byKey) {
    byKey = new Map();
    impulseCache.set(ctx, byKey);
  }
  const key = `${seconds.toFixed(2)}:${decay.toFixed(2)}`;
  let buffer = byKey.get(key);
  if (buffer) return buffer;
  const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
  buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      const p = i / length;
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - p, decay) * Math.min(1, i / (ctx.sampleRate * 0.01));
    }
    writeChannel(buffer, data, channel);
  }
  byKey.set(key, buffer);
  return buffer;
}

/**
 * @param {Song} [song]
 * @returns {Music}
 */
export function createMusic(song) {
  let compiled = null;

  let ctx = null;
  let output = null;
  let duckGain = null;
  let fadeGain = null;
  let jingleMix = null;
  let noiseBuffer = null;
  let loop = null;

  let volume = 0.7;
  let isPlaying = false;
  let schedulerTimer = null;
  let teardownTimer = null;
  let loopStartTime = 0;
  let nextEventIndex = 0;
  let duckReleaseTime = 0;
  const activeLoopSources = new Map();

  function ensureCompiled() {
    if (compiled) return;
    try {
      compiled = compileSong(song || KEBUN);
      if (compiled.events.length === 0) throw new Error("song has no notes");
    } catch {
      compiled = compileSong(KEBUN);
    }
  }

  function ensureGraph() {
    ensureCompiled();
    if (ctx) return;
    const shared = audio();
    ctx = shared.ctx;

    output = ctx.createGain();
    output.gain.value = volume;
    output.connect(shared.musicBus);

    duckGain = ctx.createGain();
    duckGain.gain.value = 1;
    duckGain.connect(output);

    fadeGain = ctx.createGain();
    fadeGain.gain.value = 0;
    fadeGain.connect(duckGain);

    jingleMix = ctx.createGain();
    jingleMix.gain.value = 1;
    jingleMix.connect(output);

    noiseBuffer = noiseFor(ctx);
  }

  function buildLoopGraph() {
    if (loop) return;
    const nodes = [];
    const lfos = [];
    const mix = ctx.createGain();
    mix.gain.value = compiled.level;
    mix.connect(fadeGain);
    nodes.push(mix);

    let echoIn = null;
    let reverbIn = null;
    if (compiled.parts.some((p) => p.echo > 0)) {
      const e = compiled.echo;
      echoIn = ctx.createGain();
      echoIn.gain.value = 1;
      const delay = ctx.createDelay(2);
      delay.delayTime.value = e.time;
      const feedback = ctx.createGain();
      feedback.gain.value = e.feedback;
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = e.tone;
      const ret = ctx.createGain();
      ret.gain.value = e.level;
      echoIn.connect(delay);
      delay.connect(tone);
      tone.connect(feedback);
      feedback.connect(delay);
      tone.connect(ret);
      ret.connect(mix);
      nodes.push(echoIn, delay, feedback, tone, ret);
    }
    if (compiled.parts.some((p) => p.reverb > 0) && typeof ctx.createConvolver === "function") {
      const r = compiled.reverb;
      reverbIn = ctx.createGain();
      reverbIn.gain.value = 1;
      const convolver = ctx.createConvolver();
      convolver.buffer = impulseFor(ctx, r.seconds, r.decay);
      const tone = ctx.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.value = r.tone;
      const ret = ctx.createGain();
      ret.gain.value = r.level;
      reverbIn.connect(convolver);
      convolver.connect(tone);
      tone.connect(ret);
      ret.connect(mix);
      nodes.push(reverbIn, convolver, tone, ret);
    }

    const buses = compiled.parts.map((part) => {
      const input = ctx.createGain();
      input.gain.value = part.level;
      nodes.push(input);
      let tail = input;
      if (part.tone) {
        const filter = ctx.createBiquadFilter();
        filter.type = part.tone.type || "lowpass";
        filter.frequency.value = clamp(num(part.tone.freq, 1000), 30, 16000);
        filter.Q.value = num(part.tone.q, 0.5);
        tail.connect(filter);
        tail = filter;
        nodes.push(filter);
        const sway = part.tone.sway;
        if (sway && num(sway.rate, 0) > 0 && num(sway.depth, 0) > 0) {
          const lfo = ctx.createOscillator();
          lfo.frequency.value = num(sway.rate, 0.08);
          const depth = ctx.createGain();
          depth.gain.value = Math.min(num(sway.depth, 200), filter.frequency.value * 0.8);
          lfo.connect(depth);
          depth.connect(filter.frequency);
          lfo.start();
          lfos.push(lfo);
          nodes.push(depth);
        }
      }
      if (part.pan !== 0 && typeof ctx.createStereoPanner === "function") {
        const panner = ctx.createStereoPanner();
        panner.pan.value = part.pan;
        tail.connect(panner);
        tail = panner;
        nodes.push(panner);
      }
      tail.connect(mix);
      if (echoIn && part.echo > 0) {
        const send = ctx.createGain();
        send.gain.value = part.echo;
        tail.connect(send);
        send.connect(echoIn);
        nodes.push(send);
      }
      if (reverbIn && part.reverb > 0) {
        const send = ctx.createGain();
        send.gain.value = part.reverb;
        tail.connect(send);
        send.connect(reverbIn);
        nodes.push(send);
      }
      return input;
    });

    loop = { nodes, lfos, buses };
  }

  function teardownLoopGraph() {
    if (!loop) return;
    loop.lfos.forEach((lfo) => {
      try {
        lfo.stop();
      } catch {
        lfo.disconnect();
      }
      lfo.disconnect();
    });
    loop.nodes.forEach((node) => node.disconnect());
    loop = null;
  }

  /**
   * @param {AudioScheduledSourceNode} source
   * @param {AudioNode[]} chain
   * @param {number} stopTime
   * @param {boolean} trackForLoop
   */
  function launch(source, chain, stopTime, trackForLoop) {
    if (trackForLoop) activeLoopSources.set(source, stopTime);
    source.onended = () => {
      source.disconnect();
      chain.forEach((node) => node.disconnect());
      activeLoopSources.delete(source);
    };
    source.stop(stopTime);
  }

  /**
   * @param {Object} v
   * @param {AudioNode} destination
   * @param {number} time
   * @param {number} midi
   * @param {number} seconds
   * @param {number} level
   * @param {boolean} track
   */
  function playVoice(v, destination, time, midi, seconds, level, track) {
    const f0 = midiToFrequency(midi + 12 * v.octave);
    const peak = level * v.gain;
    if (!(f0 >= MIN_HZ && f0 <= MAX_HZ) || !(peak > 0)) return;
    const attack = Math.max(0.001, v.attack);
    const attackEnd = time + attack;
    const off = Math.max(attackEnd, time + Math.max(0, seconds));
    const release = Math.max(0.01, v.release);
    const decay = Math.max(0.01, v.decay);
    const sustain = clamp(v.sustain, 0, 1);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0, time);
    env.gain.linearRampToValueAtTime(peak, attackEnd);
    if (sustain < 1) env.gain.setTargetAtTime(peak * sustain, attackEnd, decay);
    else if (off > attackEnd) env.gain.setValueAtTime(peak, off);
    env.gain.setTargetAtTime(0, off, release);
    env.connect(destination);
    const chain = [env];
    const stopTime = Math.min(off + release * 6, sustain === 0 ? attackEnd + decay * 6 + 0.05 : Infinity) + 0.02;

    let head = env;
    if (v.filter) {
      const filter = ctx.createBiquadFilter();
      filter.type = v.filter.type || "lowpass";
      filter.Q.value = num(v.filter.q, 0.7);
      const scale = v.filter.track ? f0 : 1;
      const limit = Math.min(16000, ctx.sampleRate * 0.45);
      const startFreq = clamp(num(v.filter.freq, 2000) * scale, 30, limit);
      if (v.filter.to !== undefined) {
        filter.frequency.setValueAtTime(startFreq, time);
        filter.frequency.setTargetAtTime(clamp(num(v.filter.to, 500) * scale, 30, limit), time, Math.max(0.005, num(v.filter.time, 0.1)));
      } else {
        filter.frequency.value = startFreq;
      }
      filter.connect(env);
      head = filter;
      chain.push(filter);
    }

    const sources = [];
    const carriers = [];
    const unison = clamp(Math.round(v.unison), 1, 3);
    const bendCents = v.bend ? num(v.bend.from, 0) * 100 : 0;
    const bendTime = v.bend ? Math.max(0.003, num(v.bend.time, 0.03)) : 0;

    /**
     * @param {OscillatorNode} osc
     * @param {number} cents
     */
    const setDetune = (osc, cents) => {
      if (bendCents) {
        osc.detune.setValueAtTime(cents + bendCents, time);
        osc.detune.setTargetAtTime(cents, time, bendTime);
      } else if (cents) {
        osc.detune.value = cents;
      }
    };

    for (let u = 0; u < unison; u++) {
      const osc = ctx.createOscillator();
      osc.type = v.wave;
      osc.frequency.value = f0;
      setDetune(osc, unison > 1 ? ((u / (unison - 1)) * 2 - 1) * v.detune : 0);
      osc.connect(head);
      carriers.push(osc);
      sources.push(osc);
    }

    if (Array.isArray(v.partials)) {
      v.partials.forEach((partial) => {
        const ratio = num(partial[0], 2);
        const amount = num(partial[1], 0.1);
        const partialDecay = num(partial[2], 0);
        if (f0 * ratio > MAX_HZ || amount <= 0) return;
        const osc = ctx.createOscillator();
        osc.type = partial[3] || "sine";
        osc.frequency.value = f0 * ratio;
        setDetune(osc, 0);
        const g = ctx.createGain();
        if (partialDecay > 0) {
          g.gain.setValueAtTime(amount, time);
          g.gain.setTargetAtTime(0, time, partialDecay);
        } else {
          g.gain.value = amount;
        }
        osc.connect(g);
        g.connect(head);
        chain.push(g);
        sources.push(osc);
      });
    }

    if (v.fm && f0 * num(v.fm.ratio, 1) <= MAX_HZ && num(v.fm.index, 0) > 0) {
      const mod = ctx.createOscillator();
      mod.frequency.value = f0 * num(v.fm.ratio, 1);
      const depth = ctx.createGain();
      const amount = num(v.fm.index, 0) * f0;
      const fmDecay = num(v.fm.decay, 0);
      if (fmDecay > 0) {
        depth.gain.setValueAtTime(amount, time);
        depth.gain.setTargetAtTime(amount * clamp(num(v.fm.sustain, 0), 0, 1), time, fmDecay);
      } else {
        depth.gain.value = amount;
      }
      mod.connect(depth);
      carriers.forEach((c) => depth.connect(c.frequency));
      chain.push(depth);
      sources.push(mod);
    }

    if (v.vibrato && num(v.vibrato.depth, 0) > 0 && off - time > num(v.vibrato.delay, 0)) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = num(v.vibrato.rate, 5);
      const depth = ctx.createGain();
      const startAt = time + Math.max(0, num(v.vibrato.delay, 0));
      depth.gain.setValueAtTime(0, time);
      depth.gain.setValueAtTime(0, startAt);
      depth.gain.linearRampToValueAtTime(num(v.vibrato.depth, 8), startAt + 0.3);
      lfo.connect(depth);
      carriers.forEach((c) => depth.connect(c.detune));
      chain.push(depth);
      sources.push(lfo);
    }

    sources.forEach((osc, i) => {
      osc.start(time);
      launch(osc, i === 0 ? chain : [], stopTime, track);
    });

    if (v.noise && num(v.noise.amount, 0) > 0) {
      const noiseDecay = Math.max(0.005, num(v.noise.decay, 0.05));
      const source = ctx.createBufferSource();
      source.buffer = noiseBuffer;
      source.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = clamp(num(v.noise.freq, 2000) * (v.noise.track ? f0 : 1), 60, 12000);
      band.Q.value = num(v.noise.q, 1);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, time);
      g.gain.linearRampToValueAtTime(peak * num(v.noise.amount, 0.1), time + 0.005);
      g.gain.setTargetAtTime(0, time + 0.005, noiseDecay);
      source.connect(band);
      band.connect(g);
      g.connect(destination);
      source.start(time, Math.random() * 0.9);
      launch(source, [band, g], time + 0.005 + noiseDecay * 6, track);
    }
  }

  /**
   * @param {AudioNode} destination
   * @param {number} time
   * @param {number} peak
   * @param {{type: BiquadFilterType, freq: number, q: number, attack: number, decay: number, to?: number, sweep?: number, long?: boolean}} shape
   * @param {boolean} track
   */
  function playNoise(destination, time, peak, shape, track) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = shape.type;
    filter.Q.value = shape.q;
    if (shape.to) {
      filter.frequency.setValueAtTime(shape.freq, time);
      filter.frequency.linearRampToValueAtTime(shape.to, time + shape.sweep);
    } else {
      filter.frequency.value = shape.freq;
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + shape.attack);
    g.gain.setTargetAtTime(0, time + shape.attack, shape.decay);
    source.connect(filter);
    filter.connect(g);
    g.connect(destination);
    source.start(time, Math.random() * 0.9);
    launch(source, [filter, g], time + shape.attack + shape.decay * 6 + 0.02, track);
  }

  /**
   * @param {AudioNode} destination
   * @param {number} time
   * @param {number} peak
   * @param {number} from
   * @param {number} toFreq
   * @param {number} drop
   * @param {number} decay
   * @param {number} overtone
   * @param {boolean} track
   */
  function playThump(destination, time, peak, from, toFreq, drop, decay, overtone, track) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(peak, time + 0.003);
    g.gain.setTargetAtTime(0, time + 0.003, decay);
    g.connect(destination);
    const stopTime = time + 0.003 + decay * 6 + 0.02;
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(from, time);
    osc.frequency.setTargetAtTime(toFreq, time, drop);
    osc.connect(g);
    osc.start(time);
    launch(osc, [g], stopTime, track);
    if (overtone > 0 && toFreq * 2.7 <= MAX_HZ) {
      const over = ctx.createOscillator();
      over.frequency.value = toFreq * 2.7;
      const og = ctx.createGain();
      og.gain.setValueAtTime(overtone, time);
      og.gain.setTargetAtTime(0, time, decay * 0.35);
      over.connect(og);
      og.connect(g);
      over.start(time);
      launch(over, [og], stopTime, track);
    }
  }

  /**
   * @param {string} sound
   * @param {AudioNode} destination
   * @param {number} time
   * @param {number} vel
   * @param {boolean} track
   */
  function playDrum(sound, destination, time, vel, track) {
    if (sound === "kick") playThump(destination, time, vel, 110, 48, 0.04, 0.09, 0, track);
    else if (sound === "hand") playThump(destination, time, 0.6 * vel, 460, 380, 0.02, 0.12, 0.25, track);
    else if (sound === "handLow") playThump(destination, time, 0.8 * vel, 200, 150, 0.05, 0.2, 0.15, track);
    else if (sound === "block") playThump(destination, time, 0.35 * vel, 1150, 1100, 0.01, 0.035, 0.3, track);
    else if (sound === "blockLow") playThump(destination, time, 0.4 * vel, 800, 760, 0.01, 0.045, 0.3, track);
    else if (sound === "tick") playNoise(destination, time, 0.12 * vel, { type: "bandpass", freq: 3400, q: 9, attack: 0.002, decay: 0.012 }, track);
    else if (sound === "shaker") playNoise(destination, time, 0.6 * vel, { type: "bandpass", freq: 5200, q: 1.2, attack: 0.012, decay: 0.03 }, track);
    else if (sound === "brush") playNoise(destination, time, 0.45 * vel, { type: "bandpass", freq: 2200, q: 0.8, attack: 0.02, decay: 0.08 }, track);
    else if (sound === "sleigh") {
      playNoise(destination, time, 0.8 * vel, { type: "bandpass", freq: 5000, q: 2.5, attack: 0.003, decay: 0.025 }, track);
      playNoise(destination, time + 0.04, 0.55 * vel, { type: "bandpass", freq: 4600, q: 2.5, attack: 0.003, decay: 0.04 }, track);
    } else if (sound === "wave") playNoise(destination, time, 0.5 * vel, { type: "lowpass", freq: 400, to: 900, sweep: 1.6, q: 0.5, attack: 1.5, decay: 0.8 }, track);
    else if (sound === "wind") playNoise(destination, time, 0.5 * vel, { type: "bandpass", freq: 500, to: 1100, sweep: 2.2, q: 3, attack: 1.2, decay: 0.9 }, track);
  }

  /**
   * @param {Object} event
   * @param {number} time
   */
  function playLoopEvent(event, time) {
    if (!loop) return;
    const part = compiled.parts[event.part];
    const bus = loop.buses[event.part];
    if (part.kind === "drums") {
      playDrum(event.sound, bus, time, event.vel, true);
    } else if (event.midis) {
      event.midis.forEach((midi, i) => {
        playVoice(part.voice, bus, time + i * part.strum, midi, event.seconds - i * part.strum, event.vel, true);
      });
    } else {
      playVoice(part.voice, bus, time, event.midi, event.seconds, event.vel, true);
    }
  }

  /**
   * @param {number} now
   */
  function catchUp(now) {
    if (nextEventIndex < compiled.loopFromIndex) return;
    const region = compiled.regionSeconds;
    const regionStart = loopStartTime + compiled.loopFromSeconds;
    if (now - regionStart > region * 2) {
      loopStartTime += Math.floor((now - regionStart) / region - 1) * region;
    }
  }

  function advanceEvent() {
    nextEventIndex++;
    if (nextEventIndex >= compiled.events.length) {
      nextEventIndex = compiled.loopFromIndex;
      loopStartTime += compiled.regionSeconds;
    }
  }

  function pumpScheduler() {
    if (!isPlaying) return;
    const events = compiled.events;
    if (compiled.loopFromIndex >= events.length) return;
    const now = ctx.currentTime;
    const hidden = typeof document !== "undefined" && document.hidden;
    const horizon = now + (hidden ? LOOKAHEAD_HIDDEN : LOOKAHEAD_VISIBLE);
    catchUp(now);
    for (let guard = events.length * 3 + 16; guard > 0; guard--) {
      const event = events[nextEventIndex];
      const eventTime = loopStartTime + event.at;
      if (eventTime >= horizon) break;
      if (eventTime >= now - LATE_TOLERANCE) playLoopEvent(event, Math.max(eventTime, now));
      const before = nextEventIndex;
      advanceEvent();
      if (nextEventIndex <= before) catchUp(now);
    }
  }

  function start() {
    if (isPlaying) return;
    ensureGraph();
    audio();
    if (teardownTimer !== null) {
      clearTimeout(teardownTimer);
      teardownTimer = null;
    }
    buildLoopGraph();
    isPlaying = true;
    const now = ctx.currentTime;
    holdParam(fadeGain.gain, now);
    fadeGain.gain.linearRampToValueAtTime(1, now + FADE_IN_SECONDS);
    loopStartTime = now + 0.1;
    nextEventIndex = 0;
    pumpScheduler();
    schedulerTimer = setInterval(pumpScheduler, SCHEDULER_INTERVAL_MS);
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    const now = ctx.currentTime;
    holdParam(fadeGain.gain, now);
    fadeGain.gain.linearRampToValueAtTime(0, now + FADE_OUT_SECONDS);
    const silenceTime = now + FADE_OUT_SECONDS + 0.05;
    activeLoopSources.forEach((stopTime, source) => {
      if (stopTime <= silenceTime) return;
      try {
        source.stop(silenceTime);
        activeLoopSources.set(source, silenceTime);
      } catch {
        activeLoopSources.delete(source);
      }
    });
    teardownTimer = setTimeout(() => {
      teardownTimer = null;
      if (!isPlaying) teardownLoopGraph();
    }, (FADE_OUT_SECONDS + 0.4) * 1000);
  }

  /**
   * @param {number} v
   */
  function setVolume(v) {
    const clamped = Math.min(1, Math.max(0, Number(v) || 0));
    volume = clamped;
    if (!output) return;
    output.gain.setTargetAtTime(clamped, ctx.currentTime, 0.05);
  }

  /**
   * @param {number} [seconds]
   */
  function duck(seconds = 0.6) {
    ensureGraph();
    const now = ctx.currentTime;
    const releaseTime = Math.max(duckReleaseTime, now + Math.max(0, seconds));
    holdParam(duckGain.gain, now);
    duckGain.gain.setTargetAtTime(DUCK_LEVEL, now, 0.05);
    duckGain.gain.setTargetAtTime(1, releaseTime, 0.3);
    duckReleaseTime = releaseTime;
  }

  function playJingle() {
    ensureGraph();
    audio();
    const j = compiled.jingle;
    duck(j.seconds);
    const startTime = ctx.currentTime + 0.05;
    j.notes.forEach(([offset, midi, seconds, strength]) => {
      playVoice(j.voice, jingleMix, startTime + offset, midi, seconds, j.level * strength, false);
    });
    j.chord.forEach((midi) => {
      playVoice(j.chordVoice, jingleMix, startTime + j.chordAt, midi, j.chordSeconds, j.chordLevel, false);
    });
    j.bass.forEach(([offset, midi, seconds, strength]) => {
      playVoice(j.bassVoice, jingleMix, startTime + offset, midi, seconds, j.bassLevel * strength, false);
    });
  }

  return {
    start,
    stop,
    setVolume,
    duck,
    playJingle,
    get playing() {
      return isPlaying;
    },
  };
}
