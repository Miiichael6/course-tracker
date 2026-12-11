import { useSyncExternalStore } from "react";

/**
 * An on/off choice shared by every player and remembered across lectures and restarts. Returns
 * the hook that reads and toggles it.
 */
export function createSwitchStore(load: () => boolean, save: (enabled: boolean) => void) {
  let enabled = load();
  const listeners = new Set<() => void>();

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const setEnabled = (next: boolean) => {
    enabled = next;
    save(next);
    listeners.forEach((listener) => listener());
  };

  return function useSwitch() {
    const current = useSyncExternalStore(subscribe, () => enabled);
    return { enabled: current, toggle: () => setEnabled(!current) };
  };
}
