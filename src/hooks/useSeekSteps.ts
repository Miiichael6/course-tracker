import { usePlayer } from "@videojs/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { addSeekStep, IDLE_SEEK, seekTarget, type SeekJump } from "../utils/playback";
import { SeekQueue } from "../utils/seekQueue";
import { isTypingTarget, seekSecondsFor } from "../utils/shortcuts";

/** How long the jump stays on screen after the last press. */
const VISIBLE_MS = 800;

/** Pace of a held key. Windows repeats it about 30 times a second, which would skip 150 s each second. */
const HELD_STEP_MS = 90;

const TIME_SLIDER = ".media-time-slider";

/** Controls that use the arrows or letters themselves: volume, menus, the sidebar's edge… */
const OWN_KEYS = '[role="slider"], [role="menu"], [role="listbox"], [role="separator"], [role="dialog"]';

/** Dialogs that cover the page, wherever the focus is. */
const OPEN_DIALOG = '[aria-modal="true"]';

/** Keeps the controls on screen until the returned function is called. */
type ControlsLock = () => () => void;
const selectControlsLock = (state: object) =>
  (state as { requestControlsLock?: ControlsLock }).requestControlsLock;

function belongsToVideo(target: EventTarget | null): boolean {
  // A checkbox (autoplay) keeps the focus after a click, but has no use for these keys.
  const typing = isTypingTarget(target) && !(target instanceof HTMLInputElement && target.type === "checkbox");
  if (typing || document.querySelector(OPEN_DIALOG)) return false;
  if (!(target instanceof Element)) return true;
  return target.closest(TIME_SLIDER) !== null || target.closest(OWN_KEYS) === null;
}

/** Paints the seek bar at `target` instead of at the video's time; null gives it back to the player. */
function showTarget(stage: HTMLElement, target: number | null, duration: number) {
  stage.toggleAttribute("data-seek-target", target !== null);
  if (target !== null) stage.style.setProperty("--seek-target", `${(target / duration) * 100}%`);
}

/**
 * Jumps back and forward by a few seconds, with the arrows and J / L from anywhere on the page, and the
 * running total of the jumps in a row. Call it inside the Video.js player.
 *
 * The bar and the total move with each press and stop with it; the video follows as fast as it can.
 */
export function useSeekSteps(stage: HTMLElement | null, media: HTMLMediaElement | null) {
  const [jump, setJump] = useState<SeekJump>(IDLE_SEEK);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef<SeekQueue>(null);
  const requestControlsLock = usePlayer(selectControlsLock);

  useEffect(() => {
    if (!stage || !media) return;
    let frame = 0;
    const created = new SeekQueue(media, (target) => {
      cancelAnimationFrame(frame);
      if (target !== null) showTarget(stage, target, media.duration);
      // The player paints its own time a moment after the video arrives.
      else frame = requestAnimationFrame(() => (frame = requestAnimationFrame(() => showTarget(stage, null, 0))));
    });
    queue.current = created;
    return () => {
      created.destroy();
      cancelAnimationFrame(frame);
      showTarget(stage, null, 0);
      queue.current = null;
    };
  }, [stage, media]);

  const step = useCallback(
    (seconds: number, held: boolean) => {
      if (!queue.current || !media || !Number.isFinite(media.duration)) return;
      const from = queue.current.position;
      const to = seekTarget(from, seconds, media.duration, held);
      if (to !== from) queue.current.goTo(to);
      setJump((current) => addSeekStep(current, to - from));
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setJump((current) => ({ ...current, visible: false })), VISIBLE_MS);
    },
    [media],
  );
  useEffect(() => () => clearTimeout(timer.current), []);

  // The bubble lives in the controls, which hide when the mouse is still: they stay while it shows.
  useEffect(() => {
    if (jump.visible) return requestControlsLock?.();
  }, [jump.visible, requestControlsLock]);

  // Window capture: hears the key before the skin, whose own jumps are different (10 s with the arrows,
  // and 1% of the video, 36 s in an hour, when the seek bar has the focus after a click).
  useEffect(() => {
    let steppedAt = 0;
    const onKeyDown = (event: KeyboardEvent) => {
      const seconds = seekSecondsFor(event);
      if (seconds === null || !belongsToVideo(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat && event.timeStamp - steppedAt < HELD_STEP_MS) return;
      steppedAt = event.timeStamp;
      step(seconds, event.repeat);
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [step]);

  const seekBy = useCallback((seconds: number) => step(seconds, false), [step]);
  return { jump, seekBy };
}
