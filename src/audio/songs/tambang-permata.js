const DIG = [
  "E5/0.5 A5/0.5 G5/0.5 E5/0.5 D5/1 E5/1",
  "F#5/0.5 E5/0.5 D5/0.5 A4/0.5 B4/2",
  "C5/0.5 D5/0.5 E5/1 G5/0.5 E5/0.5 C5/1",
  "D5/1.5 F#5/0.5 A5/2",
  "A5/0.5 G5/0.5 E5/0.5 C5/0.5 E5/1 A5/1",
  "G5/0.5 F#5/0.5 G5/0.5 B5/0.5 D5/2",
];

const DIG_END_A = ["B4/0.5 D5/0.5 E5/0.5 G5/0.5 F#5/1 D5/1", "E5/3 r/1"];
const DIG_END_B = ["G5/0.5 F#5/0.5 E5/0.5 D5/0.5 B4/1 D5/1", "E5/2 r/1 E4/0.5 A4/0.5"];

const SHINE = [
  "C5/0.5 F5/0.5 A5/1 G5/0.5 F5/0.5 C5/1",
  "D5/0.5 G5/0.5 B5/1 A5/0.5 G5/0.5 D5/1",
  "E5/0.5 G5/0.5 C6/1.5 B5/0.5 G5/1",
  "A5/1 E5/0.5 G5/0.5 A5/2",
  "F5/0.5 A5/0.5 C6/1 A5/0.5 F5/0.5 G5/1",
  "B5/1.5 A5/0.5 G5/1 D5/1",
  "E5/0.5 A5/0.5 D5/0.5 E5/0.5 A5/2",
  "C#6/2 A5/1 E5/1",
  "F#5/0.5 A5/0.5 D6/1 C#6/0.5 A5/0.5 F#5/1",
  "E5/1 C#5/0.5 E5/0.5 A5/2",
  "A5/0.5 G5/0.5 F5/0.5 E5/0.5 C5/1 A4/1",
  "B4/1 G#4/1 B4/1 E5/1",
];

const DIG_CHORDS_A = ["Am7", "D", "Am7", "D", "Fmaj7", "G", "Em7", "Am7"];
const DIG_CHORDS_B = ["Am7", "D", "Am7", "D", "Fmaj7", "G", "Em7", "Asus"];
const SHINE_CHORDS = ["F", "G", "C", "Am7", "F", "G", "Asus", "A", "D", "A", "Fmaj7", "E"];

export default {
  id: "tambang-permata",
  title: "Gem Mine Cart Ride",
  bpm: 116,
  beatsPerBar: 4,
  level: 1.22,
  key: "A",
  scale: "dorian",
  voices: {
    glassMallet: { preset: "marimba", partials: [[4, 0.2, 0.02], [2.76, 0.12, 0.12]], fm: { ratio: 3.5, index: 0.12, decay: 0.15 }, decay: 0.4, release: 0.12 },
    nylon: { preset: "pluck", decay: 0.6, filter: { type: "lowpass", freq: 6, to: 2, time: 0.15, q: 0.8, track: true } },
  },
  chords: {
    Am7: "A3 C4 E4 G4",
    D: "D3 F#3 A3",
    Fmaj7: "F3 A3 C4 E4",
    F: "F3 A3 C4",
    G: "G3 B3 D4",
    Em7: "E3 G3 B3 D4",
    Asus: "A3 D4 E4",
    A: "A3 C#4 E4",
    C: "C4 E4 G4",
    E: "E3 G#3 B3",
  },
  progression: [...DIG_CHORDS_A, ...DIG_CHORDS_B, ...SHINE_CHORDS],
  echo: { beats: 0.75, feedback: 0.25, tone: 2400 },
  reverb: { seconds: 2.2, decay: 3, tone: 3400 },
  parts: [
    { name: "pad", voice: "warmPad", pattern: "*/4", per: "chord", level: 0.028, reverb: 0.3, tone: { freq: 1000, q: 0.5 } },
    { name: "bass", voice: "pluckBass", octave: -1, pattern: "0/0.75 0/0.25@0.6 r/0.5 2/0.5 0/1 r/0.5 2/0.5", gate: 0.85, level: 0.12 },
    { name: "ostinato", voice: "glassMallet", octave: 1, pattern: "0/0.5 2/0.5 3/0.5 2/0.5 1/0.5 2/0.5 3/0.5 2/0.5@0.8", level: 0.05, echo: 0.25, reverb: 0.25, pan: -0.3 },
    { name: "lead", voice: "nylon", notes: [...DIG, ...DIG_END_A, ...DIG, ...DIG_END_B, ...SHINE], level: 0.28, echo: 0.2, reverb: 0.25, pan: 0.15 },
    { name: "sparkle", voice: "celesta", notes: ["r/3.5 E6/0.5", "r/4", "r/2.5 A6/0.5 r/1", "r/4"], bars: [16, 28], level: 0.03, echo: 0.5, reverb: 0.4, pan: 0.4 },
    { name: "rails", hits: "blockLow/0.75@0.5 blockLow/0.25@0.35 r/1 blockLow/0.75@0.5 blockLow/0.25@0.35 r/1", level: 0.12, pan: -0.1 },
    { name: "clicks", hits: "tick/0.5@1 tick/0.5@0.5 tick/0.5@0.8 tick/0.5@0.5 tick/0.5@1 tick/0.5@0.5 tick/0.5@0.8 tick/0.5@0.6", level: 0.14, pan: 0.25 },
    { name: "kick", hits: "kick/2@0.6 kick/2@0.45", bars: [16, 28], level: 0.1 },
  ],
  jingle: { voice: "glassMallet", level: 0.24 },
};
