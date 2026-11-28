const MELODY = [
  "E5/1.5 C#5/0.5 E5/1 A4/1",
  "B4/0.5 C#5/0.5 E5/0.5 G5/0.5 F#5/1 E5/1",
  "F#5/1.5 E5/0.5 D5/1 A4/1",
  "C5/0.5 C#5/0.5 E5/1 D5/2",
  "E5/1 A5/1 G5/0.5 E5/0.5 C#5/1",
  "D5/1.5 B4/0.5 G4/2",
  "F#4/0.5 A4/0.5 B4/1 D5/1 B4/1",
  "A4/3 r/1",
  "A5/1.5 F#5/0.5 E5/1 D5/1",
  "B4/0.5 D5/0.5 G5/1 F#5/0.5 E5/0.5 D5/1",
  "C#5/1 E5/0.5 G5/0.5 E5/2",
  "C#5/1.5 A4/0.5 F#4/2",
  "D5/1 F#5/1 A5/1 F#5/1",
  "E5/1.5 D5/0.5 C5/0.5 C#5/0.5 A4/1",
  "B4/1 A4/1 G#4/1 B4/1",
  "A4/2 r/2",
];

const FIREFLY_LEFT = ["r/2.5 E5/0.5@0.6 r/1", "r/4", "r/1 B5/0.5@0.5 r/2.5", "r/4", "r/4"];
const FIREFLY_RIGHT = ["r/4", "r/3.5 A5/0.5@0.5", "r/4", "r/1.5 E5/0.5@0.5 r/2", "r/4", "r/4", "r/0.5 B5/0.5@0.4 r/3"];

const FROG = ["r/2 blockLow/0.25@0.5 blockLow/0.75@0.35 r/1", "r/4", "r/3 block/0.25@0.3 blockLow/0.75@0.4", "r/4"];

export default {
  id: "rawa-kunang",
  title: "Firefly Swamp Lullaby",
  bpm: 58,
  beatsPerBar: 4,
  swing: 0.17,
  level: 1.25,
  key: "A",
  scale: "mixolydian",
  voices: {
    keys: { preset: "rhodes", fm: { ratio: 1, index: 0.6, decay: 0.4, sustain: 0.1 }, decay: 1.4, sustain: 0.15, release: 0.35 },
    croak: { preset: "pluckBass", bend: { from: -3, time: 0.07 }, decay: 0.28, sustain: 0, release: 0.1 },
  },
  chords: {
    A7: "A3 C#4 E4 G4",
    D9: "D3 F#3 C4 E4",
    G: "G3 B3 D4",
    Bm7: "B2 F#3 A3 D4",
    Esus: "E3 A3 B3 D4",
    E7: "E3 G#3 B3 D4",
    "F#m7": "F#3 A3 C#4 E4",
  },
  progression: ["A7", "A7", "D9", "D9", "A7", "G", "Bm7 Esus", "A7", "D9", "G", "A7", "F#m7", "Bm7", "D9", "Esus E7", "A7"],
  echo: { beats: 1.5, feedback: 0.35, tone: 2000 },
  reverb: { seconds: 3.2, decay: 2.6, tone: 3000 },
  parts: [
    { name: "pad", voice: "softPad", pattern: "*/4", per: "chord", level: 0.05, reverb: 0.45, tone: { freq: 800, q: 0.5, sway: { rate: 0.06, depth: 250 } } },
    { name: "croak", voice: "croak", octave: -1, pattern: "0/2 r/1 2/0.5@0.7 0/0.5@0.5", gate: 0.9, level: 0.22 },
    { name: "lead", voice: "keys", notes: MELODY, level: 0.14, echo: 0.25, reverb: 0.35, pan: 0.1 },
    { name: "fireflies-left", voice: "glassBell", octave: 1, notes: FIREFLY_LEFT, level: 0.035, echo: 0.6, reverb: 0.5, pan: -0.45 },
    { name: "fireflies-right", voice: "glassBell", octave: 1, notes: FIREFLY_RIGHT, level: 0.032, echo: 0.6, reverb: 0.5, pan: 0.45 },
    { name: "frog", hits: FROG, level: 0.13, pan: -0.3, reverb: 0.2 },
  ],
  jingle: { voice: "glassBell" },
};
