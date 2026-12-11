import { loadRnnoise, RnnoiseWorkletNode } from "@sapphi-red/web-noise-suppressor";
import workletUrl from "@sapphi-red/web-noise-suppressor/rnnoiseWorklet.js?url";
import wasmUrl from "@sapphi-red/web-noise-suppressor/rnnoise.wasm?url";
import simdWasmUrl from "@sapphi-red/web-noise-suppressor/rnnoise_simd.wasm?url";
import { SUPPRESSOR_MAX_CHANNELS } from "../utils/voiceEnhancer";

/**
 * RNNoise (xiph, BSD) built to WebAssembly, run in an AudioWorklet that groups the render's
 * 128-sample blocks into its 480-sample frames, per channel. Expects a 48 kHz context.
 */
let binary: Promise<ArrayBuffer> | null = null;

/** Fetched once for the whole app (the SIMD build when the WebView supports it). */
function loadBinary(): Promise<ArrayBuffer> {
  binary ??= loadRnnoise({ url: wasmUrl, simdUrl: simdWasmUrl }).then((bytes) => {
    // A missing file still answers (with a page), so the bytes themselves are checked.
    if (!WebAssembly.validate(bytes)) throw new Error("El archivo de RNNoise no es WebAssembly válido");
    return bytes;
  });
  return binary;
}

/** Whether "Quitar ruido" can run here: AudioWorklet exists and the network loads. */
export async function isNoiseSuppressionSupported(): Promise<boolean> {
  if (typeof AudioWorkletNode === "undefined" || typeof WebAssembly === "undefined") return false;
  try {
    await loadBinary();
    return true;
  } catch (error) {
    console.error("Quitar ruido no está disponible:", error);
    return false;
  }
}

export async function createRnnoiseNode(context: AudioContext): Promise<RnnoiseWorkletNode> {
  const wasmBinary = await loadBinary();
  await context.audioWorklet.addModule(workletUrl);
  return new RnnoiseWorkletNode(context, { maxChannels: SUPPRESSOR_MAX_CHANNELS, wasmBinary });
}
