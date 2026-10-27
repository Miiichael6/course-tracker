/** A media lecture counts as completed once this share of it has been played. */
export const COMPLETION_RATIO = 0.9;

/** Positions this close to the end restart from the beginning instead of resuming. */
const RESTART_MARGIN_SECONDS = 5;

export function reachedCompletion(currentTime: number, duration: number): boolean {
  return duration > 0 && currentTime / duration >= COMPLETION_RATIO;
}

export function resumePosition(saved: number | undefined, duration: number): number {
  if (!saved || !Number.isFinite(duration)) return 0;
  return saved < duration - RESTART_MARGIN_SECONDS ? saved : 0;
}
