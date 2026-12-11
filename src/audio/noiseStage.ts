import type { RnnoiseWorkletNode } from "@sapphi-red/web-noise-suppressor";
import { SUPPRESSOR_WARMUP_SECONDS, SWITCH_SETTLED_SECONDS } from "../utils/voiceEnhancer";
import { crossfade } from "./fade";
import { createRnnoiseNode } from "./rnnoise";

/**
 * "Quitar ruido" step at the head of the "Voz clara" chain. Like the chain, it never cuts the
 * sound: it crossfades between the untouched input and the RNNoise output.
 */
export interface NoiseStage {
  input: AudioNode;
  output: AudioNode;
  setEnabled(enabled: boolean): void;
  dispose(): void;
}

/**
 * RNNoise is loaded the first time it's switched on. While it's off its worklet is left without
 * input, so it doesn't spend CPU on lectures that don't use it.
 */
export function createNoiseStage(context: AudioContext): NoiseStage {
  const input = new GainNode(context);
  const output = new GainNode(context);
  const untouched = new GainNode(context, { gain: 1 });
  const denoised = new GainNode(context, { gain: 0 });
  input.connect(untouched).connect(output);
  denoised.connect(output);

  let wanted = false;
  let disposed = false;
  let loading: Promise<void> | null = null;
  let suppressor: RnnoiseWorkletNode | null = null;
  let hearing = false;
  let stopHearing: ReturnType<typeof setTimeout> | undefined;

  const switchOn = (node: RnnoiseWorkletNode) => {
    const warmup = hearing ? 0 : SUPPRESSOR_WARMUP_SECONDS;
    if (!hearing) input.connect(node);
    hearing = true;
    crossfade(denoised, untouched, warmup);
  };

  const switchOff = (node: RnnoiseWorkletNode) => {
    crossfade(untouched, denoised);
    stopHearing = setTimeout(() => {
      input.disconnect(node);
      hearing = false;
    }, SWITCH_SETTLED_SECONDS * 1000);
  };

  const apply = () => {
    if (!suppressor) return;
    clearTimeout(stopHearing);
    if (wanted) switchOn(suppressor);
    else if (hearing) switchOff(suppressor);
  };

  const load = () => {
    loading ??= createRnnoiseNode(context).then(
      (node) => {
        if (disposed) return node.destroy();
        node.connect(denoised);
        suppressor = node;
        apply();
      },
      // Without RNNoise the sound simply stays untouched.
      (error) => console.error("Quitar ruido no está disponible:", error),
    );
  };

  return {
    input,
    output,
    setEnabled(enabled) {
      wanted = enabled;
      if (enabled) load();
      apply();
    },
    dispose() {
      disposed = true;
      clearTimeout(stopHearing);
      suppressor?.destroy();
    },
  };
}
