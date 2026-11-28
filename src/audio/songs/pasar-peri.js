const THEME = [
  "F4/1 Bb4/1 D5/1",
  "G5/2 F5/1",
  "Eb5/1 G5/0.5 F5/0.5 Eb5/1",
  "D5/1.5 C5/0.5 A4/1",
  "Bb4/1 D5/1 F5/1",
  "Bb5/2 A5/0.5 G5/0.5",
  "G5/1 Eb5/0.5 C5/0.5 A4/1",
  "Bb4/2 r/1",
];

const THEME_2 = [
  "F4/1 Bb4/1 D5/1",
  "G5/2 F5/1",
  "Eb5/1 G5/0.5 F5/0.5 Eb5/1",
  "D5/1.5 C5/0.5 A4/1",
  "A4/1 D5/1 F5/1",
  "D5/1.5 Bb4/0.5 G4/1",
  "C5/1 Eb5/0.5 D5/0.5 C5/1",
  "Bb4/2.5 r/0.5",
];

const SWIRL = [
  "Bb4/0.5 Eb5/0.5 G5/1 G5/1",
  "A5/1.5 G5/0.5 F5/1",
  "F5/0.5 G5/0.5 F5/1 D5/1",
  "Bb4/1.5 C5/0.5 D5/1",
  "Eb5/1 C5/0.5 D5/0.5 Eb5/1",
  "F5/1.5 Eb5/0.5 C5/1",
  "D5/1 Bb4/1 F4/1",
  "A4/0.5 Bb4/0.5 C5/1 Eb5/1",
];

const SWIRL_2 = [
  "Bb4/0.5 Eb5/0.5 G5/1 G5/1",
  "A5/1.5 G5/0.5 F5/1",
  "F5/0.5 G5/0.5 F5/1 D5/1",
  "Bb4/1.5 C5/0.5 D5/1",
  "G5/1.5 F5/0.5 Eb5/1",
  "Eb5/1 D5/1 C5/1",
  "A4/1 C5/1 Eb5/1",
  "F5/2 r/1",
];

const TWINKLE = ["r/1 Bb4/1 G4/1", "r/1 C5/1 A4/1", "r/1 A4/1 F4/1", "r/1 D5/1 Bb4/1", "r/1 G4/1 Eb4/1", "r/1 C5/1 Eb5/1", "r/1 F5/2", "r/1 A4/1 C5/1"];

const A_CHORDS = ["Bb", "Gm", "Eb", "F7", "Bb", "Gm", "Cm F7", "Bb"];
const A2_CHORDS = ["Bb", "Gm", "Eb", "F7", "Dm", "Gm", "Cm F7", "Bb"];
const B_CHORDS = ["Eb", "F", "Dm", "Gm", "Cm", "F7", "Bb", "F7"];
const B2_CHORDS = ["Eb", "F", "Dm", "Gm", "Eb", "Cm", "F7", "F7"];

export default {
  id: "pasar-peri",
  title: "Fairy Night Market",
  bpm: 132,
  beatsPerBar: 3,
  swing: 0,
  level: 1.35,
  key: "Bb",
  scale: "major",
  voices: {
    accordion: { wave: "sawtooth", unison: 2, detune: 9, filter: { type: "lowpass", freq: 3, q: 0.6, track: true }, attack: 0.02, decay: 0.4, sustain: 0.7, release: 0.1, gain: 0.45 },
    toot: { wave: "triangle", attack: 0.01, decay: 0.18, sustain: 0.3, release: 0.08 },
  },
  chords: {
    Bb: "Bb3 D4 F4",
    Gm: "G3 Bb3 D4",
    Eb: "Eb3 G3 Bb3",
    F7: "F3 A3 C4 Eb4",
    F: "F3 A3 C4",
    Cm: "C4 Eb4 G4",
    Dm: "D4 F4 A4",
  },
  progression: [...A_CHORDS, ...A2_CHORDS, ...B_CHORDS, ...B2_CHORDS, ...A_CHORDS],
  echo: { beats: 1.5, feedback: 0.25, tone: 2400 },
  reverb: { seconds: 2, decay: 3.2, tone: 3400 },
  parts: [
    { name: "pad", voice: "warmPad", pattern: "*/3", per: "chord", level: 0.025, reverb: 0.3, tone: { freq: 1000, q: 0.5 } },
    { name: "oom", voice: "softBass", octave: -1, pattern: ["0/1 r/2", "-1/1 r/2"], gate: 0.9, level: 0.18 },
    { name: "pah", voice: "toot", pattern: "r/1 1+2/1@0.8 1+2/1@0.6", gate: 0.5, level: 0.07, pan: -0.2, reverb: 0.15 },
    { name: "lead", voice: "accordion", notes: [...THEME, ...THEME_2, ...SWIRL, ...SWIRL_2, ...THEME], gate: 0.85, level: 0.25, echo: 0.15, reverb: 0.25, pan: 0.1 },
    { name: "music-box", voice: "musicBox", octave: 1, notes: TWINKLE, bars: [16, 32], level: 0.035, echo: 0.3, reverb: 0.3, pan: 0.35 },
    { name: "carousel", hits: "block/1@0.45 shaker/1@0.4 shaker/1@0.3", level: 0.13, pan: 0.25 },
  ],
  jingle: { voice: "musicBox" },
};
