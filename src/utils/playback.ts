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

/** A held key stops this short of the end, so that it does not finish the lecture; a separate press can. */
const HELD_END_MARGIN_SECONDS = 5;

/** Where a jump of `seconds` lands, kept inside the media. */
export function seekTarget(position: number, seconds: number, duration: number, held = false): number {
  const end = Number.isFinite(duration) ? duration : Infinity;
  const limit = held && seconds > 0 ? Math.max(position, end - HELD_END_MARGIN_SECONDS) : end;
  return Math.min(Math.max(0, position + seconds), limit);
}

/** Seconds a held key moves in a second, for each second of its single jump: the arrows go at 50 s/s. */
const HELD_RATE = 10;
/** A held key takes this long to reach its full speed. */
const HELD_RAMP_MS = 300;

/** Seconds a key that jumps `step` moves in a frame of `frameMs`, `heldMs` after it started to move. */
export function heldAdvance(step: number, heldMs: number, frameMs: number): number {
  return step * HELD_RATE * Math.min(1, heldMs / HELD_RAMP_MS) * (frameMs / 1000);
}

/** The jump shown on the seek bar: jumps in a row the same way add up. */
export interface SeekJump {
  total: number;
  visible: boolean;
}

export const IDLE_SEEK: SeekJump = { total: 0, visible: false };

/** Moves shorter than this are the video playing on while the key pushes against one of its ends. */
const MIN_MOVE_SECONDS = 1;

/** Adds what the video really `moved`, so the total stops growing at both ends. */
export function addSeekStep(current: SeekJump, moved: number): SeekJump {
  const total = current.visible ? current.total : 0;
  if (Math.abs(moved) < MIN_MOVE_SECONDS) return { total, visible: true };
  return { total: Math.sign(total) === Math.sign(moved) ? total + moved : moved, visible: true };
}

export function seekLabel(total: number): string {
  const seconds = Math.round(Math.abs(total));
  if (seconds === 0) return "0";
  return `${total < 0 ? "−" : "+"}${seconds}`;
}

/** Clock time (ms) at which the media ends if it plays on from here; null when there is nothing left to play. */
export function endsAt(now: number, position: number, duration: number, rate: number): number | null {
  if (!Number.isFinite(duration) || position >= duration || rate <= 0) return null;
  return now + ((duration - position) / rate) * 1000;
}

/** Differences this small are the video clock's jitter, not a pause or a jump. */
const END_JITTER_MS = 1500;

/** Keeps the previous end time through the jitter, so the minute shown doesn't flicker back and forth. */
export function steadyEnd(previous: number | null, next: number | null): number | null {
  if (previous === null || next === null) return next;
  return Math.abs(next - previous) < END_JITTER_MS ? previous : next;
}
