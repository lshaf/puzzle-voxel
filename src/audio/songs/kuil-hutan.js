const THEME = [
  "A4/0.5 D5/0.5 E5/0.5 F#5/0.5 A5/1 F#5/1",
  "E5/1 D5/0.5 B4/0.5 A4/2",
  "B4/0.5 D5/0.5 F#5/1 E5/0.5 D5/0.5 B4/1",
  "D5/1 E5/1 F#5/2",
  "B5/1 A5/0.5 F#5/0.5 E5/1 D5/1",
  "E5/0.5 F#5/0.5 A5/1 B5/1 A5/1",
  "D6/1.5 B5/0.5 A5/1 F#5/1",
  "A5/2 r/2",
];

const CLIMB = [
  "B4/0.5 D5/0.5 E5/1 D5/0.5 B4/0.5 D5/1",
  "E5/0.5 F#5/0.5 E5/0.5 D5/0.5 E5/2",
  "F#5/1 A5/1 F#5/0.5 E5/0.5 C#5/1",
  "D5/0.5 B4/0.5 D5/0.5 E5/0.5 F#5/2",
  "B5/1 A5/1 B5/0.5 A5/0.5 F#5/1",
  "E5/1 F#5/0.5 A5/0.5 B5/2",
  "D6/1 B5/0.5 A5/0.5 F#5/1 D5/1",
  "E5/3 r/1",
];

const THEME_CHORDS = ["D", "D", "Bm", "Bm", "G", "A", "D", "D"];
const CLIMB_CHORDS = ["G", "A", "F#m", "Bm", "G", "A", "Bm", "A"];

export default {
  id: "kuil-hutan",
  title: "Jungle Temple Trek",
  bpm: 108,
  beatsPerBar: 4,
  swing: 0.06,
  level: 1.2,
  key: "D",
  scale: "major-pentatonic",
  chords: {
    D: "D4 F#4 A4",
    Bm: "B3 D4 F#4",
    G: "G3 B3 D4",
    A: "A3 C#4 E4",
    "F#m": "F#3 A3 C#4",
  },
  progression: [...THEME_CHORDS, ...THEME_CHORDS, ...CLIMB_CHORDS],
  echo: { beats: 0.75, feedback: 0.2, tone: 2400 },
  reverb: { seconds: 1.8, decay: 3.5 },
  parts: [
    { name: "pad", voice: "warmPad", pattern: "*/4", per: "chord", level: 0.03, reverb: 0.3, tone: { freq: 1000, q: 0.5 } },
    { name: "bass", voice: "pluckBass", octave: -1, pattern: "0/1 r/0.5 0/0.5 2/0.5 r/0.5 0/1", gate: 0.85, level: 0.12 },
    { name: "ostinato", voice: "marimba", pattern: "0/0.5 2/0.5 1/0.5 2/0.5 0/0.5 2/0.5 1/0.5 2/0.5@0.8", bars: [8, 24], level: 0.08, pan: -0.3, reverb: 0.15 },
    { name: "lead", voice: "marimba", notes: [...THEME, ...THEME, ...CLIMB], level: 0.26, echo: 0.2, reverb: 0.2, pan: 0.15 },
    { name: "pipe", voice: { preset: "flute", octave: -1, vibrato: { rate: 5.2, depth: 8, delay: 0.2 } }, notes: CLIMB, bars: [16, 24], level: 0.05, echo: 0.25, reverb: 0.3, pan: 0.3 },
    { name: "hand-drums", hits: ["handLow/1@1 hand/0.5@0.6 hand/0.5@0.8 handLow/0.5@0.7 hand/0.5@0.5 hand/1@0.9", "handLow/1@1 hand/0.5@0.6 hand/0.5@0.8 handLow/0.5@0.7 hand/0.5@0.5 hand/1@0.9", "handLow/1@1 hand/0.5@0.6 hand/0.5@0.8 handLow/0.5@0.7 hand/0.5@0.5 hand/1@0.9", "handLow/1@1 hand/0.5@0.6 hand/0.5@0.8 hand/0.5@0.6 hand/0.5@0.7 hand/0.5@0.8 block/0.5@0.6"], level: 0.16, pan: -0.1 },
    { name: "shaker", hits: "shaker/0.5@0.5 shaker/0.5@0.8 shaker/0.5@0.5 shaker/0.5@0.8 shaker/0.5@0.5 shaker/0.5@0.8 shaker/0.5@0.5 shaker/0.5@0.8", bars: [8, 24], level: 0.16, pan: 0.35 },
  ],
  jingle: { voice: "marimba", level: 0.24 },
};
