const MELODY = [
  "E4/1 F4/0.5 G#4/0.5 A4/1.5 G#4/0.5",
  "A4/0.5 C5/0.5 B4/0.5 A4/0.5 F4/2",
  "G#4/0.5 A4/0.5 B4/1 C5/0.5 B4/0.5 A4/0.5 G#4/0.5",
  "F4/1.5 E4/0.5 D4/2",
  "C5/1 E5/1 D5/0.5 C5/0.5 B4/0.5 C5/0.5",
  "A4/1.5 C5/0.5 F5/1 E5/1",
  "D5/0.5 C5/0.5 B4/1 A4/0.5 G#4/0.5 F4/1",
  "E4/3 r/1",
  "E5/1.5 D5/0.5 C5/1 B4/1",
  "A4/0.5 B4/0.5 C5/0.5 D5/0.5 F5/2",
  "E5/1 C5/0.5 A4/0.5 C5/1 A4/1",
  "G#4/1.5 F4/0.5 E4/2",
  "A4/0.5 C5/0.5 E5/1 F5/0.5 E5/0.5 D5/1",
  "D5/1.5 C5/0.5 A4/1 F4/1",
  "A4/0.5 G#4/0.5 F4/1 G#4/0.5 B4/0.5 A4/0.5 G#4/0.5",
  "E4/2.5 r/1.5",
];

const FLUTE = ["A4/4", "F4/4", "A4/2 C5/2", "B4/2 G#4/2", "E4/2 A4/2", "F4/2 A4/2", "C5/2 B4/2", "G#4/4"];

const MOON = ["r/3 B5/1@0.7", "r/4", "r/4", "r/1.5 E6/0.5@0.6 r/2"];

const FRAME = [
  "handLow/0.5@1 r/0.5 hand/0.5@0.35 handLow/0.5@0.75 r/0.5 hand/0.5@0.35 hand/0.5@0.6 hand/0.5@0.4",
  "handLow/0.5@1 r/0.5 hand/0.5@0.35 handLow/0.5@0.75 r/0.5 hand/0.5@0.35 hand/0.5@0.55 handLow/0.5@0.5",
];

const LOOP = ["E", "F", "E", "Dm", "Am", "F", "E F", "E", "Am", "Dm", "F", "E", "Am", "Dm", "F E", "E"];

export default {
  id: "oasis-bulan",
  title: "Moonlit Oasis",
  bpm: 70,
  beatsPerBar: 4,
  swing: 0,
  level: 1.2,
  key: "E",
  scale: "phrygian-dominant",
  introBars: 2,
  voices: {
    oud: { preset: "pluck", filter: { type: "lowpass", freq: 5, to: 1.7, time: 0.18, q: 1.1, track: true }, bend: { from: -0.6, time: 0.04 }, decay: 0.6, release: 0.25, gain: 0.7 },
  },
  chords: {
    E: "E3 G#3 B3",
    F: "F3 A3 C4",
    Dm: "D3 F3 A3",
    Am: "A2 E3 A3 C4",
  },
  progression: ["E", "E", ...LOOP],
  echo: { beats: 0.75, feedback: 0.3, tone: 2000 },
  reverb: { seconds: 3, decay: 2.8, tone: 3000 },
  parts: [
    { name: "pad", voice: "warmPad", pattern: "*/4", per: "chord", level: 0.04, reverb: 0.4, tone: { freq: 850, q: 0.5, sway: { rate: 0.05, depth: 200 } } },
    { name: "bass", voice: "roundBass", octave: -1, pattern: "0/3 2/1@0.6", gate: 0.95, level: 0.085 },
    { name: "lead", voice: "oud", notes: MELODY, bars: [2, 18], level: 0.32, echo: 0.3, reverb: 0.3, pan: 0.1 },
    { name: "flute", voice: { preset: "flute", attack: 0.3, vibrato: { rate: 4.2, depth: 12, delay: 0.5 } }, notes: FLUTE, bars: [10, 18], level: 0.07, echo: 0.2, reverb: 0.45, pan: -0.25 },
    { name: "moon", voice: "glassBell", notes: MOON, bars: [2, 18], level: 0.035, echo: 0.5, reverb: 0.5, pan: 0.4 },
    { name: "frame-drum", hits: FRAME, level: 0.14, pan: -0.1, reverb: 0.15 },
    { name: "shaker", hits: "r/0.5 shaker/0.5@0.4 r/0.5 shaker/0.5@0.5 r/0.5 shaker/0.5@0.4 r/0.5 shaker/0.5@0.55", bars: [10, 18], level: 0.12, pan: 0.35 },
  ],
  jingle: { voice: "oud", level: 0.2 },
};
