const DEEP = [
  "D4/2 F4/1 A4/2 D5/1",
  "C5/2 A4/1 F4/3",
  "G4/2 Bb4/1 D5/2 C5/1",
  "A4/3 F4/2 E4/1",
  "D4/2 F4/1 Bb4/2 A4/1",
  "G4/2 C5/1 E5/2 D5/1",
  "C#5/2 E5/1 A4/2 G4/1",
  "F4/1 E4/1 F4/1 D4/3",
];

const DRIFT = [
  "A4/2 D5/1 F5/2 E5/1",
  "D5/2 Bb4/1 G4/3",
  "E4/2 G4/1 C5/2 Bb4/1",
  "A4/3 C5/3",
  "D5/2 C5/1 Bb4/2 F4/1",
  "G4/2 A4/1 Bb4/2 D5/1",
  "E5/3 C#5/2 A4/1",
  "G4/2 E4/1 A4/3",
];

const LANTERN = [
  "C5/2 F5/1 A5/2 G5/1",
  "G5/2 E5/1 C5/3",
  "D5/2 F5/1 A5/2 F5/1",
  "F5/3 D5/2 Bb4/1",
  "A4/2 C5/1 F5/2 E5/1",
  "G5/2 F5/1 E5/2 C5/1",
  "D5/2 Bb4/1 C5/2 E5/1",
  "F5/4 r/2",
];

const HUM = ["A4/6", "G4/6", "F4/6", "F4/6", "A4/6", "G4/6", "F4/3 G4/3", "A4/6"];

export default {
  id: "teluk-karam",
  title: "Shipwreck Cove Shanty",
  bpm: 132,
  beatsPerBar: 6,
  swing: 0,
  level: 1.2,
  key: "D",
  scale: "minor",
  voices: {
    concertina: { wave: "square", unison: 2, detune: 5, filter: { type: "lowpass", freq: 2.6, to: 1.8, time: 0.2, q: 0.6, track: true }, attack: 0.05, decay: 0.5, sustain: 0.75, release: 0.15, vibrato: { rate: 5, depth: 5, delay: 0.3 }, gain: 0.35 },
  },
  chords: {
    Dm: "D3 F3 A3",
    Gm: "G3 Bb3 D4",
    Bb: "Bb3 D4 F4",
    C: "C4 E4 G4",
    A7: "A3 C#4 E4 G4",
    F: "F3 A3 C4",
  },
  progression: [
    "Dm", "Dm", "Gm", "Dm", "Bb", "C", "A7", "Dm",
    "Dm", "Gm", "C", "F", "Bb", "Gm", "A7", "A7",
    "F", "C", "Dm", "Bb", "F", "C", "Bb C", "F",
  ],
  echo: { beats: 3, feedback: 0.25, tone: 2000 },
  reverb: { seconds: 3, decay: 2.8, tone: 3000 },
  parts: [
    { name: "pad", voice: "softPad", pattern: "*/6", per: "chord", level: 0.04, reverb: 0.4, tone: { freq: 850, q: 0.5, sway: { rate: 0.05, depth: 250 } } },
    { name: "bass", voice: "softBass", octave: -1, pattern: "0/3 -1/3@0.7", gate: 0.95, level: 0.2 },
    { name: "harp", voice: "harp", pattern: "0/1 1/1 2/1 3/1 2/1 1/1", bars: [8, 24], level: 0.04, echo: 0.25, reverb: 0.35, pan: -0.3 },
    { name: "lead", voice: "concertina", notes: [...DEEP, ...DRIFT, ...LANTERN], gate: 0.92, level: 0.19, echo: 0.2, reverb: 0.35, pan: 0.1 },
    { name: "hum", voice: "choir", notes: HUM, bars: [16, 24], level: 0.06, reverb: 0.5, pan: 0.3 },
    { name: "deck", hits: "handLow/3@0.6 brush/2@0.35 brush/1@0.25", level: 0.13, pan: -0.1 },
    { name: "waves", hits: ["wave/6@1", "r/6"], level: 0.05, reverb: 0.3 },
  ],
  jingle: { voice: "harp", level: 0.22 },
};
