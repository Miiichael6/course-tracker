import { SWITCH_FADE_SECONDS, VOICE_CHAIN, type VoiceChainSettings } from "../utils/voiceEnhancer";

/**
 * Routes a media element through the "Voz clara" chain. The element can only ever be connected to
 * one source node, so switching off doesn't disconnect: it fades over to a bypass path that
 * leaves the sound untouched.
 */
export interface VoiceChain {
  setEnabled(enabled: boolean): void;
  /** WebView2 may start (or leave) the context suspended, which would play the media in silence. */
  resume(): void;
  dispose(): void;
}

/**
 * The media must load with crossOrigin="anonymous" (the asset protocol answers with CORS):
 * otherwise the source node outputs silence.
 */
export function createVoiceChain(media: HTMLMediaElement, settings: VoiceChainSettings = VOICE_CHAIN): VoiceChain {
  const context = new AudioContext();
  let source: MediaElementAudioSourceNode;
  try {
    source = context.createMediaElementSource(media);
  } catch (error) {
    void context.close();
    throw error;
  }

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

  source.connect(bypass).connect(context.destination);
  source.connect(highpass).connect(presence).connect(compressor).connect(makeup).connect(processed);
  processed.connect(context.destination);

  const fadeTo = (node: GainNode, value: number) => {
    node.gain.cancelScheduledValues(context.currentTime);
    node.gain.setTargetAtTime(value, context.currentTime, SWITCH_FADE_SECONDS);
  };

  const resume = () => {
    if (context.state === "suspended") context.resume().catch(() => undefined);
  };

  return {
    setEnabled(enabled) {
      fadeTo(processed, enabled ? 1 : 0);
      fadeTo(bypass, enabled ? 0 : 1);
      resume();
    },
    resume,
    dispose() {
      source.disconnect();
      void context.close();
    },
  };
}
