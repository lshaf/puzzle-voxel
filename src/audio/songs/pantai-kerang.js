const VERSE = [
  "B4/0.5 D5/0.5 E5/0.5 D5/0.5 G5/1.5 r/0.5",
  "E5/0.5 G5/0.5 B5/1 A5/0.5 G5/0.5 E5/1",
  "G5/1 E5/0.5 D5/0.5 E5/1 r/1",
  "A5/1 D5/0.5 E5/0.5 A4/1 r/1",
  "B4/0.5 D5/0.5 E5/0.5 G5/0.5 A5/1 B5/1",
  "D6/1 B5/0.5 A5/0.5 G5/1 E5/1",
  "E5/0.5 G5/0.5 A5/1 A5/0.5 B5/0.5 A5/1",
  "G5/2 r/2",
];

const BRIDGE = [
  "E5/1 G5/1 B5/1.5 A5/0.5",
  "G5/1 D5/0.5 E5/0.5 D5/2",
  "C6/1 A5/0.5 G5/0.5 E5/1 G5/1",
  "B5/2 G5/1 E5/1",
  "E5/0.5 G5/0.5 A5/0.5 B5/0.5 D6/1 B5/1",
  "A5/1.5 F#5/0.5 D5/2",
  "E5/0.5 G5/0.5 A5/1 C6/1 B5/1",
  "A5/2 D5/1 r/1",
];

const VERSE_CHORDS = ["G", "Em7", "Cmaj7", "D", "G", "Em7", "Am7/2 D/2", "G"];
const BRIDGE_CHORDS = ["Cmaj7", "G", "Am7", "Em7", "Cmaj7", "Bm7", "Am7", "D"];

export default {
  id: "pantai-kerang",
  title: "Sunset Shell Beach",
  bpm: 100,
  beatsPerBar: 4,
  swing: 0.12,
  level: 1.3,
  key: "G",
  scale: "major-pentatonic",
  chords: {
    G: "G3 D4 G4 B4",
    Em7: "E3 B3 D4 G4",
    Cmaj7: "C3 G3 B3 E4",
    D: "D3 A3 D4 F#4",
    Am7: "A3 E4 G4 C5",
    Bm7: "B2 F#3 A3 D4",
  },
  progression: [...VERSE_CHORDS, ...VERSE_CHORDS, ...BRIDGE_CHORDS],
  echo: { beats: 0.5, feedback: 0.25, tone: 2600 },
  reverb: { seconds: 2, decay: 3.5 },
  parts: [
    { name: "uke", voice: "pluck", pattern: "*/1 */0.5 */1 */0.5 */1", strum: 0.014, gate: 0.9, level: 0.06, pan: -0.25, reverb: 0.2 },
    { name: "bass", voice: "pluckBass", octave: -1, pattern: "0/1.5 1/0.5 r/1 0/0.5 1/0.5", gate: 0.85, level: 0.13 },
    { name: "lead", voice: "marimba", notes: [...VERSE, ...VERSE, ...BRIDGE], level: 0.24, echo: 0.2, reverb: 0.25, pan: 0.15 },
    { name: "sparkle", voice: "celesta", octave: 1, notes: VERSE, bars: [8, 16], level: 0.035, echo: 0.3, pan: 0.3 },
    { name: "shaker", hits: "shaker/0.5@0.5 shaker/0.5@0.9 shaker/0.5@0.5 shaker/0.5@0.9 shaker/0.5@0.5 shaker/0.5@0.9 shaker/0.5@0.5 shaker/0.5@0.9", level: 0.18, pan: 0.35 },
    { name: "kick", hits: "kick/2@0.8 kick/2@0.5", bars: [8, 24], level: 0.12 },
    { name: "waves", hits: ["wave/4@1", "r/4"], level: 0.05, reverb: 0.3 },
  ],
  jingle: { voice: "marimba", level: 0.24 },
};
