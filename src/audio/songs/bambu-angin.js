const MELODY = [
  "B4/3 A4/1 G4/1",
  "A4/4 r/1",
  "E5/2 D5/1 B4/2",
  "E4/4 r/1",
  "D5/1 E5/1 G5/3",
  "E5/1.5 D5/0.5 B4/3",
  "A4/2 B4/1 D5/2",
  "B4/4 r/1",
  "G5/2 E5/1 D5/2",
  "E5/1 D5/1 B4/1 A4/2",
  "B4/1.5 A4/0.5 G4/1 A4/2",
  "B4/1 G4/1 E4/3",
];

const CHIMES = ["r/2 E6/0.5 r/2.5", "r/5", "r/3.5 B5/0.5 r/0.5 D6/0.5", "r/1 A5/0.5 r/3.5", "r/5", "r/4 G6/0.5 r/0.5"];

export default {
  id: "bambu-angin",
  title: "Misty Bamboo Morning",
  bpm: 66,
  beatsPerBar: 5,
  level: 1.2,
  key: "E",
  scale: "minor-pentatonic",
  introBars: 2,
  voices: {
    bamboo: { preset: "flute", bend: { from: -1, time: 0.09 }, vibrato: { rate: 4.2, depth: 14, delay: 0.45 }, noise: { amount: 0.18, freq: 2, q: 1.2, decay: 0.08, track: true }, attack: 0.12 },
    zither: { preset: "pluck", wave: "sawtooth", filter: { type: "lowpass", freq: 6, to: 2.2, time: 0.3, q: 0.7, track: true }, decay: 0.9, release: 0.4, gain: 0.6 },
    chime: { preset: "glassBell", fm: null, decay: 2.4, release: 1.2 },
  },
  chords: {
    Em7: "E3 B3 D4 G4",
    D6: "D3 A3 B3 E4",
    Asus2: "A2 E3 B3 E4",
    G6: "G3 B3 D4 E4",
    Bm11: "B2 A3 D4 E4",
  },
  progression: ["Em7", "Em7", "Em7", "D6", "Asus2", "Em7", "G6", "D6", "Bm11", "Asus2", "Em7", "G6", "D6", "Em7"],
  echo: { beats: 1, feedback: 0.35, tone: 2000 },
  reverb: { seconds: 3.5, decay: 2.6, tone: 3000 },
  parts: [
    { name: "pad", voice: "airPad", pattern: "*/5", per: "chord", level: 0.06, reverb: 0.5, tone: { freq: 750, q: 0.5, sway: { rate: 0.045, depth: 300 } } },
    { name: "bass", voice: "roundBass", octave: -1, pattern: "0/5", gate: 0.95, level: 0.07, bars: [2, 14] },
    { name: "zither", voice: "zither", octave: 1, pattern: ["0/0.5 2/0.5 3/0.5 1/0.5 4/1 3/0.5 2/0.5 r/1", "0/1 3/0.5 4/0.5 5/1 4/0.5 r/1.5"], level: 0.045, echo: 0.35, reverb: 0.35, pan: -0.3 },
    { name: "lead", voice: "bamboo", notes: MELODY, bars: [2, 14], level: 0.13, echo: 0.3, reverb: 0.45, pan: 0.1 },
    { name: "chimes", voice: "chime", notes: CHIMES, level: 0.028, echo: 0.5, reverb: 0.6, pan: 0.45 },
    { name: "bamboo-tok", hits: ["r/4 blockLow/1@0.35", "r/5", "r/3 blockLow/1@0.3 blockLow/1@0.22", "r/5"], bars: [2, 14], level: 0.12, pan: -0.2 },
    { name: "wind", hits: ["wind/5@0.9", "r/5", "r/5"], level: 0.045, reverb: 0.4 },
  ],
  jingle: { voice: "zither", level: 0.24 },
};
