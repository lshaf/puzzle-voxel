const MELODY = [
  "A5/2 F#5/1",
  "D5/1 F#5/1 B5/1",
  "B5/1.5 A5/0.5 G5/1",
  "A5/2 E5/1",
  "F#5/1 A5/1 D6/1",
  "C#6/1.5 B5/0.5 A5/1",
  "B5/1 G5/1 E5/1",
  "A5/2 G5/1",
  "F#5/1 B5/1 D6/1",
  "C#6/2 A5/1",
  "D6/1.5 B5/0.5 G5/1",
  "A5/2 F#5/1",
  "E5/1 G5/1 B5/1",
  "G5/1 A5/1 C#6/1",
  "D6/3",
  "r/1 F#5/1 E5/1",
];

const HUM = [
  "F#4/3", "F#4/3", "G4/3", "E4/3", "F#4/3", "A4/3", "B4/3", "A4/3",
  "B4/3", "C#5/3", "B4/3", "A4/3", "G4/3", "E4/3", "F#4/3", "r/3",
];

const CHORDS = ["D", "Bm", "G", "A", "D", "F#m", "G", "A7", "Bm", "F#m", "G", "D", "Em7", "A7", "D", "D"];

export default {
  id: "bukit-salju",
  title: "Snowy Hill Waltz",
  bpm: 112,
  beatsPerBar: 3,
  level: 1.2,
  key: "D",
  scale: "major",
  chords: {
    D: "D3 F#3 A3",
    Bm: "B2 D3 F#3",
    G: "G3 B3 D4",
    A: "A2 C#3 E3",
    "F#m": "F#3 A3 C#4",
    A7: "A2 C#3 E3 G3",
    Em7: "E3 G3 B3 D4",
  },
  progression: [...CHORDS, ...CHORDS],
  echo: { beats: 1, feedback: 0.25, tone: 3000 },
  reverb: { seconds: 2.2, decay: 3 },
  parts: [
    { name: "pad", voice: "warmPad", pattern: "*/3", per: "chord", level: 0.035, reverb: 0.3, tone: { freq: 1100, q: 0.5 } },
    { name: "bass", voice: "softBass", octave: -1, pattern: ["0/1 r/2", "2/1 r/2"], gate: 0.9, level: 0.2 },
    { name: "keys", voice: "rhodes", octave: 1, pattern: "r/1 */1@0.9 */1@0.7", gate: 0.6, level: 0.035, pan: -0.2 },
    { name: "lead", voice: "celesta", notes: MELODY, level: 0.2, echo: 0.25, reverb: 0.2, pan: 0.1 },
    { name: "hum", voice: { preset: "flute", attack: 0.25, noise: null }, notes: HUM, bars: [16, 32], level: 0.06, reverb: 0.35, pan: -0.15 },
    { name: "sleigh-a", hits: "sleigh/1@0.7 r/2", bars: [0, 16], level: 0.3, pan: 0.3 },
    { name: "sleigh-b", hits: "sleigh/1@0.8 sleigh/1@0.4 sleigh/1@0.5", bars: [16, 32], level: 0.28, pan: 0.3 },
  ],
  jingle: { voice: "celesta" },
};
