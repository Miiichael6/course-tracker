import { useSyncExternalStore } from "react";
import { loadVoiceBoost, saveVoiceBoost } from "../utils/preferences";

/** "Voz clara" on or off, shared by every player and remembered across lectures and restarts. */
let enabled = loadVoiceBoost();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function setEnabled(next: boolean) {
  enabled = next;
  saveVoiceBoost(next);
  listeners.forEach((listener) => listener());
}

export function useVoiceBoost() {
  const current = useSyncExternalStore(subscribe, () => enabled);
  return { enabled: current, toggle: () => setEnabled(!current) };
}
