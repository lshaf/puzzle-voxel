const BUZZ = [
  "E5+C5/0.5 G5+E5/0.5 E5+C5/1",
  "D5+B4/0.5 E5+C5/0.5 C5+G4/1",
  "A5+F5/0.5 G5+E5/0.5 F5+C5/0.5 A5+F5/0.5",
  "G5+E5/1.5 r/0.5",
  "F5+D5/0.5 A5+F5/0.5 F5+D5/1",
  "D5+B4/0.5 G5+D5/0.5 B4+G4/1",
  "C5+G4/0.5 E5+C5/0.5 G5+E5/0.5 C6+G5/0.5",
  "B5+G5/1 r/1",
  "E5+C5/0.5 G5+E5/0.5 E5+C5/1",
  "D5+B4/0.5 E5+C5/0.5 G5+E5/1",
  "A5+F5/0.5 C6+A5/0.5 A5+F5/1",
  "G5+E5/0.5 F5+C5/0.5 A5+F5/1",
  "E5+C5/0.5 A5+E5/0.5 C6+A5/1",
  "D6+A5/0.5 C6+A5/0.5 A5+F5/1",
  "B5+G5/0.5 A5+F5/0.5 G5+D5/0.5 D5+B4/0.5",
  "E5+C5/1.5 r/0.5",
];

const BUZZ_ANSWERS = [
  null, null, null, "r/1 E5+C5/0.5 G5+E5/0.5",
  null, null, null, "r/1 B4+G4/0.5 D5+B4/0.5",
  null, null, null, "r/1 G5+E5/0.5 B5+G5/0.5",
  null, null, null, "r/1 F5+D5/0.5 D5+B4/0.5",
];

const FLUTE = [
  "C5/1 F5/1",
  "A5/1.5 G5/0.5",
  "G5/1 E5/1",
  "C5/2",
  "D5/1 F5/1",
  "A5/1 G5/0.5 F5/0.5",
  "G5/2",
  "D5/1 r/1",
  "E5/1 A5/1",
  "C6/1.5 B5/0.5",
  "B5/1 G5/1",
  "E5/2",
  "F5/1 A5/1",
  "D6/1 A5/1",
  "B5/1 G5/0.5 F5/0.5",
  "D5/1.5 r/0.5",
];

const A_CHORDS = ["C", "C", "F", "C", "Dm", "G", "C", "G", "C", "C", "F", "F", "Am", "Dm", "G", "C"];
const B_CHORDS = ["F", "F", "C", "C", "Dm", "Dm", "G", "G", "Am", "Am", "Em", "Em", "F", "Dm", "G7", "G7"];

export default {
  id: "taman-lebah",
  title: "Bee Meadow Polka",
  bpm: 116,
  beatsPerBar: 2,
  swing: 0,
  level: 1.45,
  key: "C",
  scale: "major",
  voices: {
    buzz: { wave: "sawtooth", filter: { type: "lowpass", freq: 2.2, q: 0.8, track: true }, attack: 0.03, decay: 0.3, sustain: 0.55, release: 0.12, vibrato: { rate: 6.5, depth: 9, delay: 0.1 }, gain: 0.5 },
    pizz: { preset: "pluck", filter: { type: "lowpass", freq: 5, to: 1.2, time: 0.06, q: 0.7, track: true }, decay: 0.14, release: 0.05 },
  },
  chords: {
    C: "C4 E4 G4",
    F: "F3 A3 C4",
    G: "G3 B3 D4",
    G7: "G3 B3 D4 F4",
    Am: "A3 C4 E4",
    Dm: "D4 F4 A4",
    Em: "E3 G3 B3",
  },
  progression: [...A_CHORDS, ...B_CHORDS, ...A_CHORDS],
  echo: { beats: 0.75, feedback: 0.2, tone: 2600 },
  reverb: { seconds: 1.8, decay: 3.5, tone: 3600 },
  parts: [
    { name: "pad", voice: "softPad", pattern: "*/2", per: "chord", level: 0.03, reverb: 0.3, tone: { freq: 1100, q: 0.5 } },
    { name: "bass", voice: "pluckBass", octave: -1, pattern: "0/1 2/1@0.6", gate: 0.8, level: 0.13 },
    { name: "pizzicato", voice: "pizz", pattern: ["0/0.5 2/0.5 1/0.5 2/0.5", "3/0.5 2/0.5 1/0.5 2/0.5"], level: 0.08, pan: -0.3, reverb: 0.2 },
    { name: "buzz", voice: "buzz", notes: [...BUZZ, ...BUZZ_ANSWERS, ...BUZZ], level: 0.18, echo: 0.15, reverb: 0.2, pan: 0.15 },
    { name: "flute", voice: "flute", notes: FLUTE, bars: [16, 32], level: 0.13, echo: 0.2, reverb: 0.3, pan: 0.05 },
    { name: "shaker", hits: "shaker/0.5@0.4 shaker/0.5@0.7 shaker/0.5@0.4 shaker/0.5@0.7", level: 0.13, pan: 0.35 },
    { name: "brush", hits: "r/1 brush/1@0.45", bars: [0, 16], level: 0.12, pan: -0.15 },
  ],
  jingle: { voice: "celesta" },
};
