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
