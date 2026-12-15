import { loadGameSounds, saveGameSounds } from "../utils/preferences";

/**
 * Glitchy "hacker terminal" sounds for the minigames. They are synthesized, so there are no audio
 * files: short bursts of jumping pitches and chopped noise, crushed to a few levels like an old chip.
 */
export type GameSound =
  | "select"
  | "deselect"
  | "grab"
  | "pass"
  | "drop"
  | "back"
  | "key"
  | "flip"
  | "next"
  | "right"
  | "almost"
  | "wrong";

const MASTER_VOLUME = 0.16;
/** Steps the wave is crushed to, on each side of zero. */
const CRUSH_LEVELS = 7;
/** Random detune of each sound, so repeating one doesn't tire. */
const PITCH_JITTER = 0.05;
const ATTACK = 0.002;

interface Tone {
  /** Seconds from the start of the sound. */
  at?: number;
  /** The pitch jumps from one to the next, without gliding. */
  pitches: number[];
  /** Seconds each pitch lasts. */
  step: number;
  wave?: OscillatorType;
  volume?: number;
}

interface Static {
  at?: number;
  /** Seconds. */
  length: number;
  /** Center of the band of noise that gets through, in Hz. */
  pitch: number;
  /** Bursts the noise is chopped into. */
  chops?: number;
  volume?: number;
}

interface Recipe {
  tones?: Tone[];
  statics?: Static[];
}

const RECIPES: Record<GameSound, Recipe> = {
  select: {
    tones: [{ pitches: [880, 1760, 1320], step: 0.022 }],
    statics: [{ length: 0.02, pitch: 5200, volume: 0.5 }],
  },
  deselect: { tones: [{ pitches: [1320, 660], step: 0.026, volume: 0.6 }] },
  grab: {
    tones: [{ pitches: [220, 440, 330, 880, 1175], step: 0.016, wave: "sawtooth", volume: 0.8 }],
    statics: [{ length: 0.07, pitch: 3000, chops: 3, volume: 0.6 }],
  },
  pass: { tones: [{ pitches: [1568, 2093], step: 0.012, volume: 0.45 }] },
  drop: {
    tones: [
      { pitches: [196, 98], step: 0.04 },
      { at: 0.05, pitches: [988, 1480], step: 0.026, volume: 0.7 },
    ],
    statics: [{ length: 0.045, pitch: 1400, chops: 2, volume: 0.9 }],
  },
  back: { tones: [{ pitches: [880, 587, 740, 392], step: 0.02, wave: "sawtooth", volume: 0.6 }] },
  key: {
    tones: [{ pitches: [1900], step: 0.01, volume: 0.35 }],
    statics: [{ length: 0.014, pitch: 4200, volume: 0.6 }],
  },
  flip: {
    tones: [{ pitches: [330, 494, 740, 1109], step: 0.024, wave: "sawtooth", volume: 0.6 }],
    statics: [{ length: 0.1, pitch: 2400, chops: 4, volume: 0.6 }],
  },
  next: {
    tones: [{ pitches: [440, 587, 880], step: 0.03, volume: 0.6 }],
    statics: [{ length: 0.06, pitch: 3600, chops: 2, volume: 0.4 }],
  },
  // Access granted: a burst of data and a rising arpeggio that ends in a trill.
  right: {
    tones: [
      { pitches: [523, 659, 784, 1047], step: 0.055 },
      { at: 0.22, pitches: [1568, 2093, 1568, 2093, 1568, 2093], step: 0.028, volume: 0.6 },
    ],
    statics: [{ length: 0.08, pitch: 4800, chops: 4, volume: 0.5 }],
  },
  almost: {
    tones: [{ pitches: [523, 659, 523, 587], step: 0.06, volume: 0.8 }],
    statics: [{ length: 0.06, pitch: 2600, chops: 3, volume: 0.5 }],
  },
  // Access denied: two low buzzes over a broken signal.
  wrong: {
    tones: [
      { pitches: [165, 156, 165, 147], step: 0.028, wave: "sawtooth" },
      { at: 0.15, pitches: [123, 117, 123, 110, 104], step: 0.034, wave: "sawtooth" },
    ],
    statics: [{ length: 0.28, pitch: 900, chops: 7, volume: 0.7 }],
  },
};

/** Opens and closes a gain around one burst, without clicks from a sudden cut. */
function burst(gain: AudioParam, start: number, length: number, volume: number) {
  gain.setValueAtTime(0, start);
  gain.linearRampToValueAtTime(volume, start + ATTACK);
  gain.setValueAtTime(volume, start + length * 0.6);
  gain.linearRampToValueAtTime(0, start + length);
}

function scheduleTone(context: BaseAudioContext, out: AudioNode, tone: Tone, start: number, detune: number) {
  const { at = 0, pitches, step, wave = "square", volume = 1 } = tone;
  const begin = start + at;
  const length = pitches.length * step;
  const oscillator = new OscillatorNode(context, { type: wave });
  pitches.forEach((pitch, index) => oscillator.frequency.setValueAtTime(pitch * detune, begin + index * step));
  const gain = new GainNode(context, { gain: 0 });
  burst(gain.gain, begin, length, volume);
  oscillator.connect(gain).connect(out);
  oscillator.start(begin);
  oscillator.stop(begin + length);
}

function scheduleStatic(context: BaseAudioContext, out: AudioNode, noise: Static, start: number) {
  const { at = 0, length, pitch, chops = 1, volume = 1 } = noise;
  const begin = start + at;
  const buffer = new AudioBuffer({ length: Math.ceil(length * context.sampleRate), sampleRate: context.sampleRate });
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  const source = new AudioBufferSourceNode(context, { buffer });
  const band = new BiquadFilterNode(context, { type: "bandpass", frequency: pitch, Q: 0.8 });
  const gain = new GainNode(context, { gain: 0 });
  const chop = length / chops;
  for (let i = 0; i < chops; i++) burst(gain.gain, begin + i * chop, chop * 0.7, volume);
  source.connect(band).connect(gain).connect(out);
  source.start(begin);
}

/** The way out for every sound: crushed → softened → turned down. */
function createOutput(context: BaseAudioContext): AudioNode {
  const curve = Float32Array.from({ length: 1025 }, (_, i) => Math.round((i / 512 - 1) * CRUSH_LEVELS) / CRUSH_LEVELS);
  const input = new GainNode(context, { gain: 0.6 });
  input
    .connect(new WaveShaperNode(context, { curve }))
    .connect(new BiquadFilterNode(context, { type: "lowpass", frequency: 7000 }))
    .connect(new GainNode(context, { gain: MASTER_VOLUME }))
    .connect(context.destination);
  return input;
}

function scheduleSound(context: BaseAudioContext, out: AudioNode, sound: GameSound) {
  const { tones = [], statics = [] } = RECIPES[sound];
  const start = context.currentTime;
  const detune = 1 + (Math.random() * 2 - 1) * PITCH_JITTER;
  tones.forEach((tone) => scheduleTone(context, out, tone, start, detune));
  statics.forEach((noise) => scheduleStatic(context, out, noise, start));
}

let enabled = loadGameSounds();
let output: { context: AudioContext; input: AudioNode } | null = null;

export function setGameSoundsEnabled(next: boolean): void {
  enabled = next;
  saveGameSounds(next);
}

/** Call it from the player's own action: the browser doesn't let a page sound before one. */
export function playSound(sound: GameSound): void {
  if (!enabled) return;
  try {
    if (!output) {
      const context = new AudioContext({ latencyHint: "interactive" });
      output = { context, input: createOutput(context) };
    }
    const { context, input } = output;
    if (context.state === "suspended") context.resume().catch(() => undefined);
    scheduleSound(context, input, sound);
  } catch {
    // No audio device: the games work the same in silence.
  }
}
