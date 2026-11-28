const NIGHT = [
  "G5/2 Eb5/1",
  "C6/1.5 Bb5/0.5 G5/1",
  "Ab5/2 F5/1",
  "D5/1.5 B4/1.5",
  "C5/1 Eb5/1 G5/1",
  "Bb5/1.5 G5/0.5 Eb5/1",
  "F5/1 Ab5/1 C6/1",
  "D6/1.5 B5/0.5 G5/1",
];

const LIFT = [
  "G5/1 Bb5/1 Eb6/1",
  "D6/2 C6/0.5 Bb5/0.5",
  "C6/1.5 Bb5/0.5 Ab5/1",
  "G5/3",
  "Ab5/1 C6/1 Eb6/1",
  "D6/1.5 C6/0.5 Bb5/1",
  "Bb5/1 G5/1 D6/1",
  "C6/1.5 B5/1.5",
];

const DAWN = [
  "G5/2 Eb5/1",
  "C6/1.5 Bb5/0.5 G5/1",
  "Ab5/1 G5/1 F5/1",
  "G5/1 B5/1 D6/1",
  "Eb6/2 C6/1",
  "D6/1.5 F5/0.5 Bb5/1",
  "C6/1.5 B5/1.5",
  "G5/1 C6/1 E6/1",
];

export default {
  id: "kastil-bulan",
  title: "Moon Castle Midnight",
  bpm: 72,
  beatsPerBar: 3,
  level: 1.2,
  key: "C",
  scale: "minor",
  chords: {
    Cm9: "C3 G3 Bb3 D4",
    Abmaj7: "Ab2 Eb3 G3 C4",
    Fm7: "F3 Ab3 C4 Eb4",
    G: "G2 D3 G3 B3",
    Gsus: "G2 D3 G3 C4",
    Eb: "Eb3 G3 Bb3 Eb4",
    Bb: "Bb2 F3 Bb3 D4",
    Ebmaj7: "Eb3 G3 Bb3 D4",
    C: "C3 G3 C4 E4",
  },
  progression: [
    "Cm9", "Abmaj7", "Fm7", "Gsus G", "Cm9", "Abmaj7", "Fm7", "G",
    "Eb", "Bb", "Abmaj7", "Eb", "Fm7", "Bb", "Ebmaj7", "Gsus G",
    "Cm9", "Abmaj7", "Fm7", "G", "Abmaj7", "Bb", "Gsus G", "C",
  ],
  echo: { beats: 1, feedback: 0.35, tone: 2200 },
  reverb: { seconds: 4.5, decay: 2.2, tone: 3400 },
  parts: [
    { name: "choir", voice: { preset: "choir", attack: 0.6, release: 0.8 }, pattern: "*/3", per: "chord", level: 0.042, reverb: 0.6, tone: { freq: 1100, q: 0.5, sway: { rate: 0.05, depth: 300 } } },
    { name: "bass", voice: "roundBass", octave: -1, pattern: "0/3", gate: 0.95, level: 0.08 },
    { name: "harp", voice: "harp", pattern: ["0/1 2/0.5 3/0.5 5/1", "1/1 3/0.5 4/0.5 6/1"], level: 0.055, echo: 0.25, reverb: 0.5, pan: -0.3 },
    { name: "lead", voice: "celesta", notes: [...NIGHT, ...LIFT, ...DAWN], level: 0.17, echo: 0.3, reverb: 0.45, pan: 0.15 },
    { name: "bell", voice: { preset: "fmBell", fm: { ratio: 3.5, index: 0.7, decay: 0.6 }, decay: 2 }, notes: ["G3/3@0.8", "r/3", "r/3", "r/3", "r/3", "r/3", "r/3", "r/3"], level: 0.04, reverb: 0.6, pan: 0.35 },
    { name: "timpani", hits: "kick/1@0.6 r/2", bars: [8, 24], level: 0.11 },
  ],
  jingle: { voice: "celesta", third: 4, level: 0.22 },
};
