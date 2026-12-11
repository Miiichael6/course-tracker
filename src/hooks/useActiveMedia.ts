import { useSyncExternalStore } from "react";

/**
 * The video or audio element of the lecture playing now (the app has one player at a time), so
 * note editors anywhere on screen can read its time for a mark and jump to a mark's time.
 */
let active: HTMLMediaElement | null = null;
const listeners = new Set<() => void>();

export function setActiveMedia(media: HTMLMediaElement | null): void {
  if (active === media) return;
  active = media;
  listeners.forEach((listener) => listener());
}

/** Unregisters only if `media` is still the active one (a newer player may have taken over). */
export function clearActiveMedia(media: HTMLMediaElement): void {
  if (active === media) setActiveMedia(null);
}

/** Jumps the playing lecture to `seconds`; false when nothing is playing. */
export function seekActiveMedia(seconds: number): boolean {
  if (!active) return false;
  const end = Number.isFinite(active.duration) ? active.duration : seconds;
  active.currentTime = Math.min(seconds, end);
  return true;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useActiveMedia(): HTMLMediaElement | null {
  return useSyncExternalStore(subscribe, () => active);
}
