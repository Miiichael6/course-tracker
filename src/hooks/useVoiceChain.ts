import { useEffect } from "react";
import { createVoiceChain, type VoiceChain } from "../audio/voiceChain";

/**
 * A media element accepts a single source node for its whole life, so its chain outlives effect
 * re-runs (StrictMode mounts twice) and is only closed once the element has left the page.
 */
const chains = new WeakMap<HTMLMediaElement, VoiceChain>();

function attachChain(media: HTMLMediaElement): VoiceChain | null {
  try {
    const chain = createVoiceChain(media);
    chains.set(media, chain);
    return chain;
  } catch (error) {
    // Without Web Audio the lecture still plays, just untouched.
    console.error("Voz clara no está disponible:", error);
    return null;
  }
}

function releaseWhenDetached(media: HTMLMediaElement) {
  setTimeout(() => {
    if (media.isConnected) return;
    chains.get(media)?.dispose();
    chains.delete(media);
  });
}

/**
 * Applies "Voz clara" to the player's media. The chain is built the first time it's switched on,
 * so audio of someone who never uses it doesn't go through Web Audio at all.
 */
export function useVoiceChain(media: HTMLMediaElement | null, enabled: boolean) {
  useEffect(() => {
    if (!media) return;
    const chain = chains.get(media) ?? (enabled ? attachChain(media) : null);
    chain?.setEnabled(enabled);
  }, [media, enabled]);

  useEffect(() => {
    if (!media) return;
    const resume = () => chains.get(media)?.resume();
    media.addEventListener("play", resume);
    return () => {
      media.removeEventListener("play", resume);
      releaseWhenDetached(media);
    };
  }, [media]);
}
