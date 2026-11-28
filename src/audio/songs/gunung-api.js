const ISLAND = [
  "G5/0.5 Bb5/0.5 G5/0.5 F5/0.5 Eb5/1.5 Eb6/0.5@0.5",
  "r/0.5 F5/0.5 G5/0.5 Bb5/0.5 C6/1 Bb5/1",
  "C6/1.5 Bb5/0.5 C6/0.5 Eb6/0.5 C6/1",
  "Bb5/1 F5/0.5 G5/0.5 F5/1.5 F6/0.5@0.5",
  "G5/0.5 Bb5/0.5 G5/0.5 F5/0.5 Eb5/1 G5/1",
  "C6/1 G5/0.5 Bb5/0.5 G5/1.5 G6/0.5@0.5",
  "C5/0.5 Eb5/0.5 C5/1 F5/0.5 Bb5/0.5 D6/1",
  "Eb6/1.5 Bb5/0.5 Eb5/1 r/0.5 Eb6/0.5@0.45",
];

const ISLAND_2 = [
  "G5/0.5 Bb5/0.5 G5/0.5 F5/0.5 Eb5/1.5 Eb6/0.5@0.5",
  "r/0.5 F5/0.5 G5/0.5 Bb5/0.5 C6/1 Bb5/1",
  "C6/1.5 Bb5/0.5 C6/0.5 Eb6/0.5 C6/1",
  "Bb5/1 F5/0.5 G5/0.5 F5/2",
  "G5/0.5 Bb5/0.5 G5/0.5 F5/0.5 Eb5/1 G5/1",
  "C6/1 G5/0.5 Bb5/0.5 G5/1.5 G6/0.5@0.5",
  "C5/0.5 Eb5/0.5 C5/1 F5/0.5 Bb5/0.5 D6/1",
  "Eb6/2 r/2",
];

const GLOW = [
  "Eb5/1 C5/0.5 Eb5/0.5 Ab5/2",
  "F5/1.5 D5/0.5 Bb4/2",
  "G5/1 Bb5/0.5 G5/0.5 D5/2",
  "Eb5/1 G5/1 C6/1.5 r/0.5",
  "C6/1 Bb5/0.5 Ab5/0.5 Eb5/2",
  "D5/1 F5/1 Bb5/1.5 Bb6/0.5@0.5",
  "Ab5/1 F5/1 Eb5/1 F5/1",
  "D5/0.5 Eb5/0.5 F5/1 Bb4/1 r/1",
];

const BUBBLES = ["r/4", "r/2.5 Bb4/0.5@0.7 r/1", "r/4", "r/1 Eb5/0.5@0.6 G5/0.5@0.5 r/2"];

const ISLAND_CHORDS = ["Eb", "Eb", "Ab", "Bb", "Eb", "Cm", "Ab Bb", "Eb"];
const GLOW_CHORDS = ["Ab", "Bb", "Gm", "Cm", "Ab", "Bb", "Fm7 Bbsus", "Bb"];

export default {
  id: "gunung-api",
  title: "Hiccuping Volcano Isle",
  bpm: 92,
  beatsPerBar: 4,
  swing: 0,
  level: 1.2,
  key: "Eb",
  scale: "major-pentatonic",
  voices: {
    bloop: { preset: "drip", bend: { from: -7, time: 0.06 }, decay: 0.18, release: 0.1 },
  },
  chords: {
    Eb: "Eb3 G3 Bb3",
    Ab: "Ab3 C4 Eb4",
    Bb: "Bb3 D4 F4",
    Cm: "C4 Eb4 G4",
    Gm: "G3 Bb3 D4",
    Fm7: "F3 Ab3 C4 Eb4",
    Bbsus: "Bb3 Eb4 F4",
  },
  progression: [...ISLAND_CHORDS, ...ISLAND_CHORDS, ...GLOW_CHORDS],
  echo: { beats: 0.75, feedback: 0.22, tone: 2400 },
  reverb: { seconds: 1.8, decay: 3.4, tone: 3200 },
  parts: [
    { name: "pad", voice: "warmPad", pattern: "*/4", per: "chord", level: 0.035, reverb: 0.3, tone: { freq: 1000, q: 0.5, sway: { rate: 0.07, depth: 200 } } },
    { name: "rumble", voice: "pluckBass", octave: -1, pattern: "0/0.5 r/0.5 0/0.5@0.5 r/0.5 2/0.5@0.8 r/0.5 0/0.5@0.6 r/0.5", gate: 0.8, level: 0.16 },
    { name: "lead", voice: "marimba", notes: [...ISLAND, ...ISLAND_2, ...GLOW], level: 0.24, echo: 0.2, reverb: 0.2, pan: 0.15 },
    { name: "bloops", voice: "bloop", notes: BUBBLES, level: 0.05, echo: 0.4, reverb: 0.3, pan: -0.35 },
    { name: "hand-drum", hits: "handLow/1@0.9 hand/1@0.6 handLow/0.5@0.7 handLow/0.5@0.5 hand/1@0.6", level: 0.14, pan: -0.1 },
    { name: "brush", hits: "r/1 brush/1@0.5 r/1 brush/1@0.45", bars: [16, 24], level: 0.13, pan: 0.3 },
  ],
  jingle: { voice: "marimba", level: 0.24 },
};
