/**
 * Settings of the "Voz clara" chain (audio/voiceChain.ts): a high-pass cuts rumble and mic
 * handling noise, a presence boost lifts the consonants that make speech intelligible, and a
 * gentle compressor plus makeup gain evens out loud and quiet passages across lectures.
 */
export interface VoiceChainSettings {
  highpassHz: number;
  presenceHz: number;
  presenceGainDb: number;
  presenceQ: number;
  compressor: {
    thresholdDb: number;
    kneeDb: number;
    ratio: number;
    attackSeconds: number;
    releaseSeconds: number;
  };
  /** Linear gain after the compressor, which only ever lowers the level. */
  makeupGain: number;
}

export const HIGHPASS_HZ = 90;
export const PRESENCE_HZ = 3000;
export const PRESENCE_GAIN_DB = 4;
export const PRESENCE_Q = 1;
export const COMPRESSOR_THRESHOLD_DB = -24;
export const COMPRESSOR_KNEE_DB = 12;
export const COMPRESSOR_RATIO = 3.5;
export const COMPRESSOR_ATTACK_SECONDS = 0.005;
export const COMPRESSOR_RELEASE_SECONDS = 0.25;
/** +6 dB: a full-scale peak leaves the compressor near −17 dB, so it can't clip. */
export const MAKEUP_GAIN_DB = 6;

/** Time constant of the switch between the chain and the untouched sound, short enough to feel instant. */
export const SWITCH_FADE_SECONDS = 0.03;

export function decibelsToGain(decibels: number): number {
  return 10 ** (decibels / 20);
}

export const VOICE_CHAIN: VoiceChainSettings = {
  highpassHz: HIGHPASS_HZ,
  presenceHz: PRESENCE_HZ,
  presenceGainDb: PRESENCE_GAIN_DB,
  presenceQ: PRESENCE_Q,
  compressor: {
    thresholdDb: COMPRESSOR_THRESHOLD_DB,
    kneeDb: COMPRESSOR_KNEE_DB,
    ratio: COMPRESSOR_RATIO,
    attackSeconds: COMPRESSOR_ATTACK_SECONDS,
    releaseSeconds: COMPRESSOR_RELEASE_SECONDS,
  },
  makeupGain: decibelsToGain(MAKEUP_GAIN_DB),
};
