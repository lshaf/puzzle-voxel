import { audio } from "./context.js";

const BPM = 84;
const BEATS_PER_BAR = 4;
const SECONDS_PER_BEAT = 60 / BPM;
const SCHEDULER_INTERVAL_MS = 25;
const LOOKAHEAD_VISIBLE = 0.15;
const LOOKAHEAD_HIDDEN = 1.5;
const LATE_TOLERANCE = 0.02;
const FADE_OUT_SECONDS = 0.5;
const FADE_IN_SECONDS = 1.2;
const DUCK_LEVEL = 0.3;
const JINGLE_SECONDS = 2.6;

const LEAD_LEVEL = 0.16;
const PAD_LEVEL = 0.032;
const BASS_LEVEL = 0.2;
const ARP_LEVEL = 0.045;
const TICK_LEVEL = 0.018;

const CHORDS = {
  F: { pad: [53, 57, 60], bass: [[0, 41, 2], [2, 48, 2]] },
  Dm: { pad: [53, 57, 62], bass: [[0, 50, 2], [2, 45, 2]] },
  Bb: { pad: [53, 58, 62], bass: [[0, 46, 2], [2, 41, 2]] },
  C: { pad: [52, 55, 60], bass: [[0, 48, 2], [2, 43, 2]] },
  Am: { pad: [52, 57, 60], bass: [[0, 45, 2], [2, 40, 2]] },
  Gm7: { pad: [55, 58, 62, 65], bass: [[0, 43, 2], [2, 50, 2]] },
  C7: { pad: [52, 55, 58], bass: [[0, 48, 2], [2, 43, 1], [3, 40, 1]] },
  BbHalf: { pad: [53, 58, 62], bass: [[0, 46, 2]] },
  CHalf: { pad: [52, 55, 60], bass: [[0, 48, 2]] },
};

const PROGRESSION = [
  [["F", 0, 4]],
  [["Dm", 0, 4]],
  [["Bb", 0, 4]],
  [["C", 0, 4]],
  [["F", 0, 4]],
  [["Am", 0, 4]],
  [["BbHalf", 0, 2], ["CHalf", 2, 2]],
  [["F", 0, 4]],
  [["Dm", 0, 4]],
  [["Bb", 0, 4]],
  [["F", 0, 4]],
  [["C", 0, 4]],
  [["Bb", 0, 4]],
  [["Am", 0, 4]],
  [["Gm7", 0, 4]],
  [["C7", 0, 4]],
];

const MELODY = [
  [[0, 72, 1], [1, 77, 1], [2, 81, 1.5], [3.5, 79, 0.5]],
  [[0, 77, 1.5], [1.5, 76, 0.5], [2, 74, 2]],
  [[0, 74, 1], [1, 77, 1], [2, 82, 1], [3, 81, 1]],
  [[0, 79, 2], [2, 76, 1], [3, 72, 1]],
  [[0, 72, 1], [1, 77, 1], [2, 81, 1], [3, 84, 1]],
  [[0, 81, 1.5], [1.5, 79, 0.5], [2, 76, 2]],
  [[0, 74, 1], [1, 77, 1], [2, 76, 1], [3, 79, 1]],
  [[0, 77, 2], [2.5, 72, 0.5], [3, 76, 0.5], [3.5, 79, 0.5]],
  [[0, 81, 1.5], [1.5, 79, 0.5], [2, 77, 1], [3, 74, 1]],
  [[0, 77, 1], [1, 74, 1], [2, 77, 1], [3, 82, 1]],
  [[0, 81, 2], [2, 84, 1], [3, 81, 1]],
  [[0, 79, 1.5], [1.5, 77, 0.5], [2, 76, 1], [3, 79, 1]],
  [[0, 74, 1], [1, 77, 1], [2, 82, 1.5], [3.5, 81, 0.5]],
  [[0, 84, 1], [1, 81, 1], [2, 76, 1], [3, 81, 1]],
  [[0, 82, 1.5], [1.5, 81, 0.5], [2, 79, 1], [3, 77, 1]],
  [[0, 79, 1.5], [1.5, 77, 0.5], [2, 76, 2]],
];

const ARP_FIRST_BAR = 8;
const ARP_PATTERN = [[0.5, 0], [1.5, 1], [2.5, 2], [3.5, 1]];

const LOOP_BEATS = PROGRESSION.length * BEATS_PER_BAR;
const LOOP_SECONDS = LOOP_BEATS * SECONDS_PER_BEAT;

const JINGLE_NOTES = [
  [0.0, 72, 0.16, 0.9],
  [0.1, 77, 0.16, 0.95],
  [0.2, 81, 0.16, 1.0],
  [0.3, 84, 0.2, 1.05],
  [0.45, 89, 1.4, 1.15],
  [0.45, 84, 1.4, 0.7],
  [0.45, 81, 1.4, 0.6],
  [0.75, 93, 0.5, 0.45],
  [0.9, 96, 0.9, 0.4],
];
const JINGLE_CHORD = [65, 69, 72, 77];
const JINGLE_BASS = [[0.0, 48, 0.4], [0.45, 41, 1.6]];

/**
 * @param {number} midi
 * @returns {number}
 */
function midiToFrequency(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * @returns {Array<{beat: number, kind: string, midi?: number, midis?: number[], beats: number, index?: number}>}
 */
function buildLoopEvents() {
  const events = [];
  PROGRESSION.forEach((bar, barIndex) => {
    const barBeat = barIndex * BEATS_PER_BAR;
    bar.forEach(([chordName, startBeat, beats]) => {
      const chord = CHORDS[chordName];
      events.push({ beat: barBeat + startBeat, kind: "pad", midis: chord.pad, beats });
      chord.bass.forEach(([offset, midi, length]) => {
        events.push({ beat: barBeat + startBeat + offset, kind: "bass", midi, beats: length });
      });
      if (barIndex >= ARP_FIRST_BAR) {
        ARP_PATTERN.forEach(([offset, toneIndex]) => {
          if (offset >= beats) return;
          events.push({ beat: barBeat + startBeat + offset, kind: "arp", midi: chord.pad[toneIndex] + 12, beats: 0.5 });
        });
      }
    });
    MELODY[barIndex].forEach(([offset, midi, beats]) => {
      events.push({ beat: barBeat + offset, kind: "lead", midi, beats, index: offset === 0 ? 1 : 0 });
    });
    for (let beat = 0; beat < BEATS_PER_BAR; beat++) {
      events.push({ beat: barBeat + beat, kind: "tick", beats: 0, index: beat % 2 });
    }
  });
  const kindOrder = { pad: 0, bass: 1, arp: 2, lead: 3, tick: 4 };
  events.sort((a, b) => a.beat - b.beat || kindOrder[a.kind] - kindOrder[b.kind]);
  return events;
}

const LOOP_EVENTS = buildLoopEvents();

/**
 * @param {AudioParam} param
 * @param {number} time
 */
function holdParam(param, time) {
  if (typeof param.cancelAndHoldAtTime === "function") {
    param.cancelAndHoldAtTime(time);
  } else {
    const current = param.value;
    param.cancelScheduledValues(time);
    param.setValueAtTime(current, time);
  }
}

/**
 * @typedef {Object} Music
 * @property {() => void} start
 * @property {() => void} stop
 * @property {(v: number) => void} setVolume
 * @property {(seconds?: number) => void} duck
 * @property {() => void} playJingle
 * @property {boolean} playing
 */

/**
 * @returns {Music}
 */
export function createMusic() {
  let ctx = null;
  let output = null;
  let duckGain = null;
  let fadeGain = null;
  let loopMix = null;
  let padFilter = null;
  let echoSend = null;
  let jingleMix = null;
  let noiseBuffer = null;

  let volume = 0.7;
  let isPlaying = false;
  let schedulerTimer = null;
  let loopStartTime = 0;
  let nextEventIndex = 0;
  let duckReleaseTime = 0;
  const activeLoopSources = new Set();

  function ensureGraph() {
    if (ctx) return;
    const shared = audio();
    ctx = shared.ctx;

    output = ctx.createGain();
    output.gain.value = volume;
    output.connect(shared.musicBus);

    duckGain = ctx.createGain();
    duckGain.gain.value = 1;
    duckGain.connect(output);

    fadeGain = ctx.createGain();
    fadeGain.gain.value = 0;
    fadeGain.connect(duckGain);

    loopMix = ctx.createGain();
    loopMix.gain.value = 1;
    loopMix.connect(fadeGain);

    padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 950;
    padFilter.Q.value = 0.5;
    padFilter.connect(loopMix);

    const padSway = ctx.createOscillator();
    padSway.frequency.value = 0.08;
    const padSwayDepth = ctx.createGain();
    padSwayDepth.gain.value = 220;
    padSway.connect(padSwayDepth);
    padSwayDepth.connect(padFilter.frequency);
    padSway.start();

    echoSend = ctx.createGain();
    echoSend.gain.value = 0.3;
    const echoDelay = ctx.createDelay(2);
    echoDelay.delayTime.value = SECONDS_PER_BEAT * 0.75;
    const echoFeedback = ctx.createGain();
    echoFeedback.gain.value = 0.3;
    const echoTone = ctx.createBiquadFilter();
    echoTone.type = "lowpass";
    echoTone.frequency.value = 2400;
    echoSend.connect(echoDelay);
    echoDelay.connect(echoTone);
    echoTone.connect(echoFeedback);
    echoFeedback.connect(echoDelay);
    echoTone.connect(loopMix);

    jingleMix = ctx.createGain();
    jingleMix.gain.value = 1;
    jingleMix.connect(output);

    const noiseLength = Math.floor(ctx.sampleRate * 0.05);
    noiseBuffer = ctx.createBuffer(1, noiseLength, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseLength; i++) noiseData[i] = Math.random() * 2 - 1;
  }

  /**
   * @param {AudioScheduledSourceNode} source
   * @param {AudioNode[]} chain
   * @param {number} stopTime
   * @param {boolean} trackForLoop
   */
  function launch(source, chain, stopTime, trackForLoop) {
    if (trackForLoop) activeLoopSources.add(source);
    source.onended = () => {
      source.disconnect();
      chain.forEach((node) => node.disconnect());
      activeLoopSources.delete(source);
    };
    source.stop(stopTime);
  }

  /**
   * @param {AudioNode} destination
   * @param {AudioNode|null} send
   * @param {number} time
   * @param {number} midi
   * @param {number} seconds
   * @param {number} level
   * @param {boolean} trackForLoop
   */
  function playCelesta(destination, send, time, midi, seconds, level, trackForLoop) {
    const frequency = midiToFrequency(midi);
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0, time);
    voice.gain.linearRampToValueAtTime(level, time + 0.004);
    voice.gain.setTargetAtTime(0, time + 0.004, 0.45 + seconds * 0.25);
    voice.gain.setTargetAtTime(0, time + seconds, 0.18);
    voice.connect(destination);
    if (send) voice.connect(send);
    const stopTime = time + seconds + 1.2;

    const partials = [
      [1, 1, 0],
      [2, 0.16, 0.35],
      [4, 0.07, 0.07],
    ];
    partials.forEach(([ratio, amount, decay], partialIndex) => {
      const oscillator = ctx.createOscillator();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency * ratio;
      const partialGain = ctx.createGain();
      if (decay > 0) {
        partialGain.gain.setValueAtTime(amount, time);
        partialGain.gain.setTargetAtTime(0, time, decay);
      } else {
        partialGain.gain.value = amount;
      }
      oscillator.connect(partialGain);
      partialGain.connect(voice);
      oscillator.start(time);
      launch(oscillator, partialIndex === 0 ? [partialGain, voice] : [partialGain], stopTime, trackForLoop);
    });
  }

  /**
   * @param {AudioNode} destination
   * @param {number} time
   * @param {number[]} midis
   * @param {number} seconds
   * @param {number} level
   * @param {number} attack
   * @param {boolean} trackForLoop
   */
  function playPad(destination, time, midis, seconds, level, attack, trackForLoop) {
    const releaseTime = time + seconds;
    const stopTime = releaseTime + 2.5;
    midis.forEach((midi) => {
      const frequency = midiToFrequency(midi);
      const voice = ctx.createGain();
      voice.gain.setValueAtTime(0, time);
      voice.gain.linearRampToValueAtTime(level, time + attack);
      voice.gain.setValueAtTime(level, releaseTime);
      voice.gain.setTargetAtTime(0, releaseTime, 0.45);
      voice.connect(destination);
      [-7, 7].forEach((cents, oscillatorIndex) => {
        const oscillator = ctx.createOscillator();
        oscillator.type = "triangle";
        oscillator.frequency.value = frequency;
        oscillator.detune.value = cents;
        oscillator.connect(voice);
        oscillator.start(time);
        launch(oscillator, oscillatorIndex === 0 ? [voice] : [], stopTime, trackForLoop);
      });
    });
  }

  /**
   * @param {AudioNode} destination
   * @param {number} time
   * @param {number} midi
   * @param {number} seconds
   * @param {number} level
   * @param {boolean} trackForLoop
   */
  function playBass(destination, time, midi, seconds, level, trackForLoop) {
    const oscillator = ctx.createOscillator();
    oscillator.type = "triangle";
    oscillator.frequency.value = midiToFrequency(midi);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.Q.value = 0.7;
    tone.frequency.setValueAtTime(1500, time);
    tone.frequency.setTargetAtTime(420, time, 0.08);
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0, time);
    voice.gain.linearRampToValueAtTime(level, time + 0.008);
    voice.gain.setTargetAtTime(0, time + 0.008, 0.4);
    voice.gain.setTargetAtTime(0, time + seconds * 0.9, 0.08);
    oscillator.connect(tone);
    tone.connect(voice);
    voice.connect(destination);
    oscillator.start(time);
    launch(oscillator, [tone, voice], time + seconds + 0.6, trackForLoop);
  }

  /**
   * @param {number} time
   * @param {number} midi
   */
  function playArp(time, midi) {
    const oscillator = ctx.createOscillator();
    oscillator.type = "sine";
    oscillator.frequency.value = midiToFrequency(midi);
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0, time);
    voice.gain.linearRampToValueAtTime(ARP_LEVEL, time + 0.006);
    voice.gain.setTargetAtTime(0, time + 0.006, 0.22);
    oscillator.connect(voice);
    voice.connect(loopMix);
    voice.connect(echoSend);
    oscillator.start(time);
    launch(oscillator, [voice], time + 1.2, true);
  }

  /**
   * @param {number} time
   * @param {number} which
   */
  function playTick(time, which) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.value = which === 0 ? 3400 : 2600;
    band.Q.value = 9;
    const voice = ctx.createGain();
    voice.gain.setValueAtTime(0, time);
    voice.gain.linearRampToValueAtTime(which === 0 ? TICK_LEVEL : TICK_LEVEL * 0.75, time + 0.002);
    voice.gain.setTargetAtTime(0, time + 0.002, 0.012);
    source.connect(band);
    band.connect(voice);
    voice.connect(loopMix);
    source.start(time);
    launch(source, [band, voice], time + 0.05, true);
  }

  /**
   * @param {{kind: string, midi?: number, midis?: number[], beats: number, index?: number}} event
   * @param {number} time
   */
  function playLoopEvent(event, time) {
    const seconds = event.beats * SECONDS_PER_BEAT;
    if (event.kind === "lead") {
      const level = event.index === 1 ? LEAD_LEVEL * 1.1 : LEAD_LEVEL;
      playCelesta(loopMix, echoSend, time, event.midi, seconds, level, true);
    } else if (event.kind === "pad") {
      playPad(padFilter, time, event.midis, seconds, PAD_LEVEL, 0.9, true);
    } else if (event.kind === "bass") {
      playBass(loopMix, time, event.midi, seconds, BASS_LEVEL, true);
    } else if (event.kind === "arp") {
      playArp(time, event.midi);
    } else if (event.kind === "tick") {
      playTick(time, event.index);
    }
  }

  function advanceEvent() {
    nextEventIndex++;
    if (nextEventIndex >= LOOP_EVENTS.length) {
      nextEventIndex = 0;
      loopStartTime += LOOP_SECONDS;
    }
  }

  function pumpScheduler() {
    if (!isPlaying) return;
    const now = ctx.currentTime;
    const hidden = typeof document !== "undefined" && document.hidden;
    const horizon = now + (hidden ? LOOKAHEAD_HIDDEN : LOOKAHEAD_VISIBLE);
    if (now - loopStartTime > LOOP_SECONDS * 2) {
      loopStartTime += Math.floor((now - loopStartTime) / LOOP_SECONDS - 1) * LOOP_SECONDS;
    }
    for (;;) {
      const event = LOOP_EVENTS[nextEventIndex];
      const eventTime = loopStartTime + event.beat * SECONDS_PER_BEAT;
      if (eventTime >= horizon) break;
      if (eventTime >= now - LATE_TOLERANCE) playLoopEvent(event, Math.max(eventTime, now));
      advanceEvent();
    }
  }

  function start() {
    if (isPlaying) return;
    ensureGraph();
    audio();
    isPlaying = true;
    const now = ctx.currentTime;
    holdParam(fadeGain.gain, now);
    fadeGain.gain.linearRampToValueAtTime(1, now + FADE_IN_SECONDS);
    loopStartTime = now + 0.1;
    nextEventIndex = 0;
    pumpScheduler();
    schedulerTimer = setInterval(pumpScheduler, SCHEDULER_INTERVAL_MS);
  }

  function stop() {
    if (!isPlaying) return;
    isPlaying = false;
    clearInterval(schedulerTimer);
    schedulerTimer = null;
    const now = ctx.currentTime;
    holdParam(fadeGain.gain, now);
    fadeGain.gain.linearRampToValueAtTime(0, now + FADE_OUT_SECONDS);
    const silenceTime = now + FADE_OUT_SECONDS + 0.05;
    activeLoopSources.forEach((source) => {
      try {
        source.stop(silenceTime);
      } catch {
        activeLoopSources.delete(source);
      }
    });
  }

  /**
   * @param {number} v
   */
  function setVolume(v) {
    const clamped = Math.min(1, Math.max(0, Number(v) || 0));
    volume = clamped;
    if (!output) return;
    output.gain.setTargetAtTime(clamped, ctx.currentTime, 0.05);
  }

  /**
   * @param {number} [seconds]
   */
  function duck(seconds = 0.6) {
    ensureGraph();
    const now = ctx.currentTime;
    const releaseTime = Math.max(duckReleaseTime, now + Math.max(0, seconds));
    holdParam(duckGain.gain, now);
    duckGain.gain.setTargetAtTime(DUCK_LEVEL, now, 0.05);
    duckGain.gain.setTargetAtTime(1, releaseTime, 0.3);
    duckReleaseTime = releaseTime;
  }

  function playJingle() {
    ensureGraph();
    audio();
    duck(JINGLE_SECONDS);
    const startTime = ctx.currentTime + 0.05;
    JINGLE_NOTES.forEach(([offset, midi, seconds, strength]) => {
      playCelesta(jingleMix, null, startTime + offset, midi, seconds, 0.2 * strength, false);
    });
    playPad(jingleMix, startTime + 0.45, JINGLE_CHORD, 1.1, 0.045, 0.12, false);
    JINGLE_BASS.forEach(([offset, midi, seconds]) => {
      playBass(jingleMix, startTime + offset, midi, seconds, 0.22, false);
    });
  }

  return {
    start,
    stop,
    setVolume,
    duck,
    playJingle,
    get playing() {
      return isPlaying;
    },
  };
}
