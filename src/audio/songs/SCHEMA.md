# Song schema

Every level has its own background song. A song is plain data in `src/audio/songs/<level-id>.js` with an `export default { ... }`. The engine in `src/audio/music.js` (`createMusic(song)`) synthesizes it live with Web Audio. It uses no samples.

To add a song:

1. Create `src/audio/songs/<level-id>.js`. The level id is the `id` in `src/voxel/levels/index.js`.
2. Register it in `src/audio/songs/index.js`: `"<level-id>": () => import("./<level-id>.js"),`
3. Check it compiles cleanly: `compileSong(song).warnings` must be `[]` (see "Checking a song").

Rules:

- No comments in the JS files.
- Write only original melodies. Do not use folk tunes or existing songs.
- Keep it calm enough to puzzle to, and never shrill. Every sounding note must stay between 20 Hz and 5000 Hz. The engine drops overtones above 5 kHz by itself.
- One loop (the bars after the intro) should last 45-90 s. Loop seconds = `bars × beatsPerBar × 60 / bpm`.

---

## Top level

| field | type | default | meaning |
|---|---|---|---|
| `id` | string | – | Must equal the level id. |
| `title` | string | – | A human-readable name. The engine ignores it. |
| `bpm` | number | 84 | Tempo, clamped to 40-200. Use 60-132. |
| `beatsPerBar` | int | 4 | The meter: `3` for a waltz or lullaby, `4` for common time (2-7 allowed). |
| `swing` | number | 0 | 0-0.3. Pushes off-beat eighths late. `0.06` is a light lilt, `0.12` a clear shuffle, `0.17` nearly triplet. It applies to every part. |
| `transpose` | int | 0 | Semitones added to every pitch (chords, notes, jingle). |
| `key` | string | `"F"` | Tonic letter, such as `"D"`, `"F#"` or `"Bb"`. Only the default jingle uses it. |
| `scale` | string | `"major"` | `major`, `minor`, `dorian`, `mixolydian`, `lydian`, `phrygian`, `major-pentatonic`, `minor-pentatonic` and so on. The default jingle uses a minor third for `minor`, `aeolian`, `dorian`, `phrygian`, `locrian`, `minor-pentatonic`, `harmonic-minor` and `melodic-minor`, and a major third otherwise. |
| `level` | number | 1 | Master gain of the song (0-2). Use it to match loudness with the other songs (see "Mixing"). |
| `introBars` | int | 0 | The first N bars of `progression` play once. The loop then repeats bars N…end. |
| `chords` | object | – | Chord name → voicing (see "Chords"). |
| `progression` | array | – | One entry per bar. Its length sets the song length. |
| `voices` | object | – | Optional named custom voices that parts can reference by name. |
| `parts` | array | – | The instruments (see "Parts"). |
| `echo` | object | see "Effects" | A shared tempo-synced echo. |
| `reverb` | object | see "Effects" | A shared reverb. |
| `jingle` | object | auto | The win jingle (see "Jingle"). |

---

## Pitch and rhythm notation

**Pitch** is a note name such as `"C4"`, `"F#5"`, `"Bb3"` or `"Eb6"` (C4 = middle C = MIDI 60), or a MIDI number such as `72`.

**A bar** is a string of space-separated tokens, played one after another:

```
token = head[/beats][@velocity]
```

- `head` is a pitch (melody), a chord-tone index (pattern) or a drum name (hits). Join several heads with `+` to play them together: `C5+E5/1`, `kick+shaker/0.5`.
- `r` (or `-`) is a rest.
- `/beats` is the length in beats, and also where the next token starts. When it is omitted, the token reuses the previous length (1 at the start of a bar).
- `@velocity` is a loudness multiplier from 0 to 2 (default 1). Use it for accents and ghost notes.
- **The token lengths in a bar must add up to exactly `beatsPerBar`.** Otherwise the compiler warns.

Example 4/4 bar: `"A4/0.5 D5/0.5 E5 F#5 A5/1 F#5/1"` (0.5+0.5+0.5+0.5+1+1 = 4).

**Array form** is also accepted for any bar. It is a list of `[beatOffset, head, beats, velocity]`, for example `[[0, "C5", 1], [1.5, "E5", 0.5, 0.8]]`. Onsets must be inside the bar. Lengths are not checked.

The note `beats` value is how long the note is held before its release starts. Bell-like voices with `sustain: 0` ring out on their own, so the length matters little for them.

---

## Chords

```js
chords: {
  F: "F3 A3 C4",
  Gm7: "G3 Bb3 D4 F4",
  Cmaj7: [48, 55, 59, 64],
},
```

- **The first note is the chord root.** Bass patterns use tone `0` for the root, so put the root first even when the voicing is unusual (for a slash chord, put the bass note first).
- Keep the order of the other tones consistent, such as root, third, fifth, seventh, or root, fifth, octave, third. Pattern indices pick by position.
- Voice chords around E3-D4 (MIDI 52-62). A bass part with `octave: -1` then lands around E2-D3, which is a good bass range for laptop and tablet speakers.

## Progression

One entry per bar:

```js
progression: ["F", "Dm", "Bb/1.5 C/1.5", "F"],
```

- `"F"`: the whole bar is F.
- `"Am7 D"`: two chords that split the bar evenly.
- `"Bb/1.5 C/1.5"`: explicit lengths in beats, which must add up to `beatsPerBar`.
- `"_"`: no chord (pattern parts are silent in that bar).
- Array form: `[["Bb", 0, 1.5], ["C", 1.5, 1.5]]`.

You can reuse sections with spread: `progression: [...VERSE, ...VERSE, ...BRIDGE]` (declare `const VERSE = [...]` above the export).

---

## Parts

`parts` is an array. Each part is one instrument with its own bus (level, filter, pan, effect sends). The fields present decide the part's kind:

| kind | field | what it plays |
|---|---|---|
| melody | `notes` | Written pitches, one bar per entry. |
| chord pattern | `pattern` | A rhythm of chord-tone indices that follows the progression (bass, arpeggio, pad, strum). |
| drums | `hits` | Kit sounds (no voice). |

### Fields common to all parts

| field | default | meaning |
|---|---|---|
| `name` | – | A label. It appears in warnings. |
| `voice` | `"sine"` | A preset name, a name from `song.voices`, or a voice object `{ preset: "flute", attack: 0.2, ... }` (see "Voices"). Drums ignore it. |
| `level` | 0.1 | Bus gain for the part (0-1). See "Mixing" for typical values. |
| `octave` | 0 | Octave shift for every note of this part (added to the voice's own `octave`). |
| `gate` | 1 | Multiplies note lengths. `0.9` is slightly detached and `0.6` staccato. |
| `pan` | 0 | -1 is left, 1 is right. |
| `echo` | 0 | Send amount (0-1) to the song echo. |
| `reverb` | 0 | Send amount (0-1) to the song reverb. |
| `tone` | – | A shared filter on the part bus: `{ type: "lowpass", freq: 950, q: 0.5, sway: { rate: 0.08, depth: 220 } }`. `sway` is a slow LFO on the cutoff (Hz depth), which suits breathing pads. |
| `bars` | all | `[from, to)`: 0-based bar range where the part plays, such as `[16, 32]` for the second half only. |

### Melody: `notes`

```js
notes: ["C5/1 F5/1 A5/1", "F5/1.5 E5/0.5 D5/1", null, "r/3"],
```

- One entry per bar. `null` or `"r/<beatsPerBar>"` is a silent bar.
- **The list cycles.** Bar `b` of the part plays `notes[(b - from) % notes.length]`, where `from` is the first bar of `bars`. A 4-entry list is a 4-bar ostinato, and a 16-entry list over a 32-bar progression plays twice.

### Chord pattern: `pattern`

```js
pattern: "0/2 2/1",
pattern: "r/0.5 0/0.5 1/0.5 2/0.5 1/0.5 3/0.5",
pattern: "*/4", per: "chord",
pattern: ["0/1 r/2", "2/1 r/2"],
```

- Heads are **chord-tone indices** into the current chord's voicing: `0` = first note (the root), `1`, `2`, ... Indices past the end wrap up an octave: in a 3-note chord, `3` = root + 12 and `5` = third tone + 12. Negative indices wrap down: `-1` = last tone − 12.
- `*` plays the whole chord (pads, strums). Use `strum` (seconds between notes, at most 0.1, such as `0.014`) to roll it like a ukulele or harp.
- A single string or a single hit list repeats every bar. An array of bar strings cycles bar by bar, like `notes`.
- `per: "bar"` (default): offsets are measured from the start of the bar. Each hit uses the chord sounding at its onset.
- `per: "chord"`: the pattern restarts at each chord change, and hits that do not fit in the chord's length are dropped. Use it for pads (`"*/4", per: "chord"`) so split bars retrigger.
- Note lengths are always clipped at the end of their chord, so a held bass never smears into the next chord.

### Drums: `hits`

```js
hits: "shaker/0.5@0.5 shaker/0.5@0.9 shaker/0.5@0.5 shaker/0.5@0.9 shaker/0.5@0.5 shaker/0.5@0.9 shaker/0.5@0.5 shaker/0.5@0.9",
hits: ["wave/4", "r/4"],
hits: ["handLow/1 hand/0.5 hand/0.5 handLow/0.5 hand/0.5 hand/1", "...fill bar..."],
```

For drums, `/beats` only spaces the hits; each sound has its own fixed length.

| sound | character |
|---|---|
| `kick` | A soft, round thump (sine 110→48 Hz). |
| `tick` | A tiny clock tick (very quiet by design). |
| `shaker` | A soft high shaker. |
| `brush` | A brushed-snare swish. |
| `block`, `blockLow` | Woodblock, high and low. |
| `hand`, `handLow` | Hand drum, tabla-like, high and low (pitch drops slightly). |
| `sleigh` | A crisp double sleigh-bell jingle. |
| `wave` | A slow sea-wave swell lasting about 3 s. Use at most one per 1-2 bars. |
| `wind` | A slow breathy wind gust lasting about 3 s. |

Sounds have built-in relative loudness, so one drum part can mix them (see "Mixing" for part levels).

---

## Voices

A voice is a small synth patch. Use a preset name, or a preset plus overrides:

```js
voice: "celesta",
voice: { preset: "flute", attack: 0.25, noise: null },
voices: { softBell: { preset: "glassBell", decay: 1, fm: null } },
```

| field | default | meaning |
|---|---|---|
| `preset` | – | The base preset; the other fields override it. |
| `wave` | `"sine"` | Main oscillator shape: `sine`, `triangle`, `square` or `sawtooth`. Use `sawtooth` or `square` only with a `filter` (otherwise it is too buzzy). |
| `unison` | 1 | 1-3 detuned copies of the main oscillator (chorus). |
| `detune` | 0 | Unison spread in cents (±). |
| `partials` | – | Extra sine overtones `[[ratio, amount, decay, wave?], ...]`. `decay` is an exponential time constant in seconds; `0` means steady. Inharmonic ratios (2.76, 5.4) sound bell-like. |
| `fm` | – | Simple 2-operator FM `{ ratio, index, decay, sustain }`. The modulator frequency is `ratio × f`, the depth is `index × f` Hz, and the depth falls to `index × sustain` with time constant `decay`. Small indices (0.1-0.3) add glassy sparkle, 1 gives an e-piano or bell. |
| `filter` | – | A per-note filter `{ type, freq, to, time, q, track }`. The cutoff starts at `freq` and glides to `to` with time constant `time`. With `track: true`, `freq` and `to` are multiples of the note frequency, so plucks keep the same brightness on every note. |
| `vibrato` | – | `{ rate (Hz), depth (cents), delay (s) }`. It fades in after `delay`. |
| `bend` | – | `{ from (semitones), time }`. The pitch starts `from` semitones away and glides to the note: `-4`/`0.025` gives a water drip "plip". |
| `noise` | – | A breath or chiff burst at note start `{ amount, freq, q, decay, track }`. |
| `attack` | 0.005 | Seconds to peak (linear). |
| `decay` | 0.5 | Time constant toward `sustain`. |
| `sustain` | 0 | Level held while the note is on (0-1). `0` is percussive or bell-like: the note rings away with `decay`. |
| `release` | 0.2 | Time constant after note-off. |
| `gain` | 1 | Per-note normalisation (presets with unison use 0.4-0.6). |
| `octave` | 0 | Octave shift. |

### Presets

| preset | sound | good for |
|---|---|---|
| `sine` | A plain sine (all defaults). | Building your own voice. |
| `celesta` | A soft bright bell-piano. | Leads, sparkles. |
| `musicBox` | A tine music box with a long ring. | Lullaby leads. |
| `glassBell` | A glassy inharmonic bell with light FM and a long ring. | Caves, crystals, slow leads. |
| `fmBell` | A rounder FM bell. | Occasional accents. |
| `drip` | A short "plip" that rises in pitch. | Water drops (sparse, high notes). |
| `arp` | A short soft sine blip. | Quiet arpeggios. |
| `pluck` | A ukulele or nylon pluck (filtered saw). | Strums (`*` + `strum`). |
| `harp` | A warm harp pluck with a long ring. | Arpeggios. |
| `marimba` | A wooden mallet. | Bouncy leads and ostinatos (short notes: give it level 0.2+). |
| `rhodes` | A soft FM e-piano. | Off-beat chord stabs. |
| `flute` | A breathy flute with delayed vibrato (sustains). | Leads, counter-lines. |
| `choir` | An airy "ooh" (filtered triangles, vibrato). | Slow floaty leads. |
| `softPad` | Warm detuned triangles. | Default pad. |
| `warmPad` | A triangle pad with an octave partial. | Pads. |
| `airPad` | A dark filtered saw pad with a slow swell. | Misty or airy beds (add `tone` sway). |
| `glassPad` | Pure sines with a glassy shimmer. | Cave or ice pads. |
| `softBass` | A plucky triangle bass that decays away. | Lullaby, waltz. |
| `roundBass` | A sustained round sine bass. | Slow songs (`"0/4"`). |
| `pluckBass` | A rounder pluck with a short sustain. | Grooves. |

---

## Effects

```js
echo: { beats: 0.75, feedback: 0.3, tone: 2400, level: 1 },
reverb: { seconds: 2.5, decay: 3, tone: 3500, level: 1 },
```

- `echo.beats`: delay time in beats (it follows the tempo; capped at 1.9 s). `feedback` 0-0.85. `tone` is the lowpass on the repeats in Hz. `level` is the return gain.
- `reverb.seconds`: tail length (0.3-6). `decay` is the tail curve: higher is shorter and drier. `tone` is the lowpass on the return.
- Parts feed them through their `echo` and `reverb` send amounts. An effect is only built if some part sends to it.

## Jingle

`playJingle()` plays a short win fanfare (about 2.5 s) and ducks the loop under it. With no `jingle` field, the engine builds it from `key` and `scale`: a rising arpeggio of the tonic triad into a held chord, with a soft pad and bass under it. To customise it:

```js
jingle: {
  voice: "marimba",
  level: 0.24,
  chordVoice: { preset: "softPad", attack: 0.12 },
  chordLevel: 0.09,
  bassVoice: "softBass",
  bassLevel: 0.22,
  tonic: "F5",
  third: 4,
  notes: [[0, "C5", 0.16, 0.9], [0.1, "F5", 0.16], [0.45, "F6", 1.4, 1.1]],
  chord: ["F4", "A4", "C5", "F5"], chordAt: 0.45, chordSeconds: 1.1,
  bass: [[0, "C3", 0.4], [0.45, "F2", 1.6]],
}
```

Every field is optional. In `notes` and `bass`, times are **seconds** (not beats): `[startSeconds, pitch, lengthSeconds, strength]`. Usually setting `voice` (and `level` for quiet voices such as marimba or harp) is enough.

---

## Mixing

The music bus sits at 0.35 of the master. The reference loudness is the old single track, about **−33 dBFS RMS**. The seven existing songs land at −33 to −34 dBFS. Typical part levels:

| role | voice | level |
|---|---|---|
| lead (bell, celesta, music box) | celesta, musicBox, glassBell | 0.11-0.2 |
| lead (mallet) | marimba | 0.22-0.26 |
| lead (sustained) | flute, choir | 0.09-0.15 |
| pad (3-4 notes) | softPad, warmPad, airPad, glassPad | 0.03-0.075 |
| bass | softBass, pluckBass | 0.12-0.2 |
| bass (sustained) | roundBass | 0.065-0.11 |
| strum (4 notes) | pluck | 0.05-0.06 |
| arpeggio, ostinato | harp, musicBox, marimba | 0.03-0.08 |
| sparkles, drips | celesta, drip | 0.03-0.05 |
| stabs | rhodes | 0.02-0.035 |
| drums | hands, kick | 0.12-0.16 |
| drums | shaker | 0.13-0.18 |
| drums | sleigh | 0.25-0.3 |
| drums | woodblock, tick | 0.12-0.15 |
| drums | wave, wind | 0.04-0.05 |

Keep the lead clearly on top, with the pad and bass about 5-8 dB under it and percussion as a soft texture. Then trim the whole song with top-level `level` (1.0-1.35) so its loudness matches the others.

## Checking a song

```js
import { compileSong } from "../music.js";
import song from "./my-song.js";
const c = compileSong(song);
console.log(c.warnings, c.regionSeconds, c.loopFromSeconds);
```

`warnings` reports bars that do not add up, unknown chords, voices or drums, bad pitches, and notes outside 20-5000 Hz. It must be empty. `regionSeconds` is the loop length and should be 45-90. `compileSong` needs no AudioContext, so it also runs in plain Node (`node -e` with a dynamic import).

---

## Full example

```js
const MELODY = [
  "C5/1 F5/1 A5/1",
  "F5/1.5 E5/0.5 D5/1",
  "D5/1 F5/1 Bb5/1",
  "G5/2 E5/1",
];

export default {
  id: "example-level",
  title: "Example Waltz",
  bpm: 90,
  beatsPerBar: 3,
  swing: 0,
  key: "F",
  scale: "major",
  level: 1.05,
  introBars: 0,
  chords: {
    F: "F3 A3 C4",
    Dm: "D4 F4 A4",
    Bb: "Bb3 D4 F4",
    C: "C4 E4 G4",
  },
  progression: ["F", "Dm", "Bb", "C", "F", "Dm", "Bb/1.5 C/1.5", "F"],
  echo: { beats: 0.75, feedback: 0.3, tone: 2400 },
  reverb: { seconds: 2.4, decay: 3 },
  parts: [
    { name: "pad", voice: "softPad", pattern: "*/3", per: "chord", level: 0.06, reverb: 0.25, tone: { freq: 950, sway: { rate: 0.08, depth: 220 } } },
    { name: "bass", voice: "softBass", octave: -1, pattern: "0/2 2/1", gate: 0.9, level: 0.18 },
    { name: "lead", voice: "musicBox", notes: MELODY, level: 0.15, echo: 0.3, reverb: 0.2 },
    { name: "harp", voice: "harp", pattern: "r/0.5 0/0.5 1/0.5 2/0.5 1/0.5 3/0.5", bars: [4, 8], level: 0.045, echo: 0.35, pan: 0.25 },
    { name: "tick", hits: "tick/1@1 tick/1@0.6 tick/1@0.6", level: 0.13 },
  ],
  jingle: { voice: "celesta" },
};
```

## Existing songs (for reference)

| level | feel | meter / bpm | mode | lead | texture |
|---|---|---|---|---|---|
| `kebun-1` | night-garden lullaby | 3/4, 90 | F major | musicBox | softPad, softBass, harp arp, clock tick |
| `gua-kristal` | crystal cave | 4/4, 66 | D dorian | glassBell | glassPad, drips L/R, musicBox shimmer, heavy echo |
| `pantai-kerang` | sunset beach | 4/4, 100, swing 0.12 | G major pentatonic | marimba | ukulele strum, pluckBass, shaker, kick, sea waves |
| `bukit-salju` | snowy waltz | 3/4, 112 | D major | celesta | rhodes stabs, warmPad, flute hum, sleigh bells |
| `hutan-kabut` | misty dusk forest | 4/4, 76, 2-bar intro | G mixolydian | flute | airPad, harp, fmBell calls, woodblock, wind |
| `kuil-hutan` | jungle temple | 4/4, 108, swing 0.06 | D major pentatonic | marimba | marimba ostinato, hand drums, shaker, low flute |
| `istana-awan` | cloud-castle sunrise | 4/4, 64 | F lydian | choir | airPad, harp arpeggios, celesta twinkles |

Pick a different mood, tempo, meter, mode and lead voice from these (and from each other) so that each level sounds like its own place.
