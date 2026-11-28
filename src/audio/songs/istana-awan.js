const MELODY = [
  "C5/1 E5/1 A5/2",
  "B5/2 A5/1 G5/1",
  "A5/1.5 G5/0.5 E5/2",
  "D5/1 G5/1 B5/2",
  "C6/2 B5/1 A5/1",
  "G5/3 E5/1",
  "F5/1 A5/1 E6/2",
  "D6/2 B5/2",
  "E6/2 C6/1 A5/1",
  "B5/1.5 D6/0.5 B5/1 G5/1",
  "A5/2 E5/1 G5/1",
  "B5/2 G5/1 E5/1",
  "F5/1 E5/1 D5/1 A5/1",
  "B5/2 G5/2",
  "A5/3 C6/1",
  "B5/4",
];

const HARP = [
  "0/0.5 1/0.5 2/0.5 3/0.5 4/0.5 5/0.5 6/0.5 7/0.5",
  "7/0.5 6/0.5 5/0.5 4/0.5 3/0.5 2/0.5 1/0.5 2/0.5",
];

const TWINKLE = ["r/2.5 B6/0.5 r/1", "r/4", "r/1 E6/0.5 r/2.5", "r/3 A6/0.5 G6/0.5"];

export default {
  id: "istana-awan",
  title: "Cloud Castle Sunrise",
  bpm: 64,
  beatsPerBar: 4,
  level: 1.35,
  key: "F",
  scale: "lydian",
  chords: {
    Fmaj7: "F3 A3 C4 E4",
    GF: "F3 G3 B3 D4",
    Am7: "A3 C4 E4 G4",
    Em7: "E3 G3 B3 D4",
    Dm9: "D3 F3 A3 E4",
    G6: "G3 B3 D4 E4",
    Cmaj7: "C3 G3 B3 E4",
  },
  progression: ["Fmaj7", "GF", "Fmaj7", "GF", "Am7", "Em7", "Dm9", "G6", "Fmaj7", "GF", "Am7", "Cmaj7", "Dm9", "Em7", "Fmaj7", "GF"],
  echo: { beats: 1, feedback: 0.35, tone: 2600 },
  reverb: { seconds: 4, decay: 2.4, tone: 4000 },
  parts: [
    { name: "pad", voice: "airPad", pattern: "*/4", per: "chord", level: 0.06, reverb: 0.6, tone: { freq: 900, q: 0.5, sway: { rate: 0.06, depth: 400 } } },
    { name: "bass", voice: "roundBass", octave: -1, pattern: "0/4", gate: 0.95, level: 0.065 },
    { name: "harp", voice: "harp", pattern: HARP, level: 0.045, echo: 0.3, reverb: 0.5, pan: -0.25 },
    { name: "lead", voice: "choir", notes: MELODY, level: 0.12, echo: 0.3, reverb: 0.55, pan: 0.1 },
    { name: "twinkle", voice: "celesta", notes: TWINKLE, bars: [8, 16], level: 0.035, echo: 0.7, reverb: 0.5, pan: 0.4 },
  ],
  jingle: { voice: "harp", level: 0.22 },
};
