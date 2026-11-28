const THEME = [
  "D5/0.5 F5/0.5 Bb5/1 A5/0.5 Bb5/0.5 F5/1",
  "G5/0.5 F5/0.5 D5/1 Bb4/1 r/1",
  "C5/0.5 Eb5/0.5 G5/1 F#5/0.5 G5/0.5 Eb5/1",
  "F5/1.5 Eb5/0.5 C5/1 A4/1",
];

const ANSWER_A = [
  "Bb4/0.5 B4/0.5 C5/0.5 D5/0.5 F5/1 D5/1",
  "B4/1 D5/0.5 F5/0.5 G5/2",
  "Eb5/0.5 D5/0.5 C5/1 A4/0.5 C5/0.5 Eb5/1",
  "D5/1.5 C5/0.5 Bb4/2",
];

const ANSWER_B = [
  "F5/0.5 E5/0.5 F5/0.5 G5/0.5 A5/0.5 Bb5/0.5 C6/1",
  "B5/1 A5/0.5 G5/0.5 F5/1 D5/1",
  "Eb5/1 G5/0.5 Eb5/0.5 C5/0.5 D5/0.5 Eb5/1",
  "Bb4/1 F5/1 Bb5/2",
];

const BRIDGE = [
  "G5/1 Bb5/1 G5/0.5 F5/0.5 Eb5/1",
  "Gb5/1.5 F5/0.5 Eb5/1 Bb4/1",
  "D5/0.5 Eb5/0.5 F5/1 Bb5/1 F5/1",
  "F#5/1 A5/0.5 F#5/0.5 D5/1 C5/1",
  "Bb4/0.5 D5/0.5 G5/1 A5/0.5 Bb5/0.5 G5/1",
  "E5/1 G5/0.5 Bb5/0.5 A5/1 G5/1",
  "Eb5/1 D5/0.5 C#5/0.5 C5/1 A4/1",
  "C5/0.5 D5/0.5 Eb5/0.5 E5/0.5 F5/2",
];

const VERSE = ["Bb", "Gm", "Cm7", "F7", "Bb", "G7", "Cm7 F7", "Bb"];
const BRIDGE_CHORDS = ["Eb", "Ebm", "Bb", "D7", "Gm", "C7", "Cm7 F7", "F7"];

export default {
  id: "menara-jam",
  title: "Clockwork Tower at Golden Hour",
  bpm: 96,
  beatsPerBar: 4,
  level: 1.15,
  key: "Bb",
  scale: "major",
  voices: {
    pizz: { wave: "triangle", partials: [[2, 0.18, 0.03]], filter: { type: "lowpass", freq: 6, to: 2, time: 0.05, q: 0.6, track: true }, attack: 0.002, decay: 0.13, sustain: 0, release: 0.05 },
  },
  chords: {
    Bb: "Bb3 D4 F4",
    Gm: "G3 Bb3 D4",
    Cm7: "C3 G3 Bb3 Eb4",
    F7: "F3 A3 C4 Eb4",
    G7: "G3 B3 D4 F4",
    Eb: "Eb3 G3 Bb3",
    Ebm: "Eb3 Gb3 Bb3",
    D7: "D3 F#3 A3 C4",
    C7: "C3 E3 G3 Bb3",
  },
  progression: [...VERSE, ...VERSE, ...BRIDGE_CHORDS],
  echo: { beats: 0.5, feedback: 0.25, tone: 2600 },
  reverb: { seconds: 1.6, decay: 3.5, tone: 3600 },
  parts: [
    { name: "pad", voice: "softPad", pattern: "*/4", per: "chord", level: 0.032, reverb: 0.3, tone: { freq: 1000, q: 0.5 } },
    { name: "bass", voice: "softBass", octave: -1, pattern: "0/1 r/1 2/1 r/1", gate: 0.9, level: 0.17 },
    { name: "pizz", voice: "pizz", pattern: ["0/0.5 r/0.5 2/0.5 r/0.5 1/0.5 r/0.5 2/0.5 r/0.5", "0/0.5 r/0.5 2/0.5 r/0.5 3/0.5 r/0.5 2/0.5 1/0.5"], level: 0.08, reverb: 0.2, pan: -0.3 },
    { name: "lead", voice: "musicBox", notes: [...THEME, ...ANSWER_A, ...THEME, ...ANSWER_B, ...BRIDGE], level: 0.16, echo: 0.2, reverb: 0.25, pan: 0.15 },
    { name: "chime", voice: { preset: "glassBell", decay: 1.8 }, notes: ["r/4", "r/4", "r/4", "r/2 F5/1@0.7 Bb4/1@0.6"], level: 0.05, echo: 0.3, reverb: 0.4, pan: 0.35 },
    { name: "tick", hits: "tick/0.5@1 tick/0.5@0.45 tick/0.5@0.8 tick/0.5@0.45 tick/0.5@1 tick/0.5@0.45 tick/0.5@0.8 tick/0.5@0.45", level: 0.15, pan: 0.2 },
    { name: "tock", hits: ["block/1@0.55 blockLow/1@0.45 block/1@0.55 blockLow/1@0.45", "block/1@0.55 blockLow/1@0.45 block/1@0.55 blockLow/0.5@0.45 block/0.5@0.3"], bars: [8, 24], level: 0.12, pan: -0.15 },
  ],
  jingle: { voice: "musicBox", level: 0.22 },
};
