const MELODY = [
  "A5/1.5 E5/0.5 F5/2",
  "G5/1.5 D5/0.5 B4/2",
  "C5/1 E5/1 A5/2",
  "G5/1 B5/2 A5/1",
  "F5/1 A5/1 D6/2",
  "C6/1.5 B5/0.5 A5/1 E5/1",
  "G5/2 E5/1 C5/1",
  "D5/3 r/1",
  "A5/1.5 E5/0.5 F5/2",
  "G5/1.5 B5/0.5 D6/2",
  "E6/2 C6/1 A5/1",
  "G5/2 E5/2",
  "D6/1.5 B5/0.5 G5/2",
  "E5/1 G5/1 B5/2",
  "A5/1.5 D5/0.5 E5/2",
  "D5/4",
];

const DRIPS_LEFT = ["r/1.5 A6/0.5 r/2", "r/4", "r/0.5 E6/0.5 r/2.5 D6/0.5", "r/3 G6/0.25 r/0.75"];
const DRIPS_RIGHT = ["r/2.5 D6/0.5 r/1", "r/1 B5/0.5 r/1 F6/0.5 r/1", "r/4"];

export default {
  id: "gua-kristal",
  title: "Crystal Cave Drips",
  bpm: 66,
  beatsPerBar: 4,
  level: 1.05,
  key: "D",
  scale: "dorian",
  chords: {
    Dm9: "D3 F3 A3 E4",
    Em7: "E3 G3 B3 D4",
    Fmaj7: "F3 A3 C4 E4",
    G6: "G3 B3 D4 E4",
    Am7: "A3 C4 E4 G4",
    C6: "C3 G3 A3 E4",
    GB: "B2 G3 D4",
    Asus: "A2 D3 E3 A3",
  },
  progression: ["Dm9", "Em7", "Fmaj7", "G6", "Dm9", "Am7", "C6", "GB", "Dm9", "Em7", "Fmaj7", "Am7", "G6", "Em7", "Asus", "Dm9"],
  echo: { beats: 0.75, feedback: 0.45, tone: 2200 },
  reverb: { seconds: 3.5, decay: 2.5 },
  parts: [
    { name: "pad", voice: "glassPad", pattern: "*/4", per: "chord", level: 0.05, reverb: 0.5, tone: { freq: 1200, q: 0.4, sway: { rate: 0.05, depth: 400 } } },
    { name: "bass", voice: "roundBass", octave: -1, pattern: "0/4", gate: 0.95, level: 0.11 },
    { name: "lead", voice: "glassBell", notes: MELODY, level: 0.11, echo: 0.6, reverb: 0.45 },
    { name: "drips-left", voice: "drip", notes: DRIPS_LEFT, level: 0.05, echo: 0.7, reverb: 0.4, pan: -0.45 },
    { name: "drips-right", voice: "drip", notes: DRIPS_RIGHT, level: 0.045, echo: 0.7, reverb: 0.4, pan: 0.45 },
    { name: "shimmer", voice: { preset: "musicBox", decay: 1.4 }, octave: 1, pattern: "r/1 3/1 2/1 1/1", bars: [8, 16], level: 0.03, echo: 0.6, reverb: 0.4, pan: 0.2 },
  ],
  jingle: { voice: "glassBell" },
};
