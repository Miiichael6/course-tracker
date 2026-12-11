import { CHAIN_SAMPLE_RATE, VOICE_CHAIN, type VoiceChainSettings } from "../utils/voiceEnhancer";
import { crossfade } from "./fade";
import { createNoiseStage } from "./noiseStage";

/**
 * Routes a media element through "Quitar ruido" and then "Voz clara". The element can only ever
 * be connected to one source node, so switching off doesn't disconnect: each step fades over to a
 * path that leaves the sound untouched.
 */
export interface VoiceChain {
  setVoiceBoost(enabled: boolean): void;
  /** RNNoise loads the first time it's switched on; until it's ready the sound passes untouched. */
  setNoiseSuppression(enabled: boolean): void;
  /** WebView2 may start (or leave) the context suspended, which would play the media in silence. */
  resume(): void;
  dispose(): void;
}

/**
 * source → (untouched | RNNoise) → (bypass | high-pass → presence → compressor → makeup) → out.
 * The media must load with crossOrigin="anonymous" (the asset protocol answers with CORS):
 * otherwise the source node outputs silence.
 */
export function createVoiceChain(media: HTMLMediaElement, settings: VoiceChainSettings = VOICE_CHAIN): VoiceChain {
  const context = new AudioContext({ sampleRate: CHAIN_SAMPLE_RATE });
  let source: MediaElementAudioSourceNode;
  try {
    source = context.createMediaElementSource(media);
  } catch (error) {
    void context.close();
    throw error;
  }

  const noise = createNoiseStage(context);
  source.connect(noise.input);
  const voice = connectVoiceStage(context, noise.output, settings);

  const resume = () => {
    if (context.state === "suspended") context.resume().catch(() => undefined);
  };

  return {
    setVoiceBoost(enabled) {
      if (enabled) crossfade(voice.processed, voice.bypass);
      else crossfade(voice.bypass, voice.processed);
      resume();
    },
    setNoiseSuppression(enabled) {
      noise.setEnabled(enabled);
      resume();
    },
    resume,
    dispose() {
      noise.dispose();
      source.disconnect();
      void context.close();
    },
  };
}

/** "Voz clara": a high-pass, a presence boost and a compressor, or the untouched sound. */
function connectVoiceStage(context: AudioContext, input: AudioNode, settings: VoiceChainSettings) {
  const highpass = new BiquadFilterNode(context, { type: "highpass", frequency: settings.highpassHz });
  const presence = new BiquadFilterNode(context, {
    type: "peaking",
    frequency: settings.presenceHz,
    gain: settings.presenceGainDb,
    Q: settings.presenceQ,
  });
  const { compressor: dynamics } = settings;
  const compressor = new DynamicsCompressorNode(context, {
    threshold: dynamics.thresholdDb,
    knee: dynamics.kneeDb,
    ratio: dynamics.ratio,
    attack: dynamics.attackSeconds,
    release: dynamics.releaseSeconds,
  });
  const makeup = new GainNode(context, { gain: settings.makeupGain });
  const processed = new GainNode(context, { gain: 0 });
  const bypass = new GainNode(context, { gain: 1 });

  input.connect(bypass).connect(context.destination);
  input.connect(highpass).connect(presence).connect(compressor).connect(makeup).connect(processed);
  processed.connect(context.destination);
  return { processed, bypass };
}
