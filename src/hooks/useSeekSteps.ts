import { usePlayer } from "@videojs/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { selectControlsLock } from "../utils/controlsLock";
import { addSeekStep, heldAdvance, IDLE_SEEK, seekTarget, type SeekJump } from "../utils/playback";
import { SeekQueue } from "../utils/seekQueue";
import { isTypingTarget, seekSecondsFor } from "../utils/shortcuts";
import { formatPlayerTime } from "../utils/timestamps";

/** How long the jump stays on screen after the last press. */
const VISIBLE_MS = 800;

/** A frame longer than this (the app was busy) does not make a held key leap. */
const MAX_FRAME_MS = 50;

/** How long the bar waits for the player to paint the place it was sent to. */
const HANDOVER_MS = 500;
/** The player counts as there when it paints this close to the target: the video may be playing on. */
const HANDOVER_SECONDS = 1;

const TIME_SLIDER = ".media-time-slider";
const TIME_TEXTS = ".video-time-slider-group time";
/** The player's own place for the bar, in percent, which it writes on the slider's style. */
const PLAYER_FILL = "--media-slider-fill";

/** A seek key that is being held down. */
interface Hold {
  code: string;
  frame: number;
}

/** Controls that use the arrows or letters themselves: volume, menus, the sidebar's edge… */
const OWN_KEYS = '[role="slider"], [role="menu"], [role="listbox"], [role="separator"], [role="dialog"]';

/** Dialogs that cover the page, wherever the focus is. */
const OPEN_DIALOG = '[aria-modal="true"]';

function belongsToVideo(target: EventTarget | null): boolean {
  // A checkbox (autoplay) keeps the focus after a click, but has no use for these keys.
  const typing = isTypingTarget(target) && !(target instanceof HTMLInputElement && target.type === "checkbox");
  if (typing || document.querySelector(OPEN_DIALOG)) return false;
  if (!(target instanceof Element)) return true;
  return target.closest(TIME_SLIDER) !== null || target.closest(OWN_KEYS) === null;
}

/** Paints the seek bar and its times at `target` instead of at the video's; null gives them back to the player. */
function showTarget(stage: HTMLElement, target: number | null, duration: number) {
  stage.toggleAttribute("data-seek-target", target !== null);
  if (target === null) return;
  stage.style.setProperty("--seek-target", `${(target / duration) * 100}%`);
  for (const time of stage.querySelectorAll<HTMLElement>(TIME_TEXTS)) {
    const { type } = time.dataset;
    if (type === "current") time.dataset.seekText = formatPlayerTime(target, duration);
    else if (type === "remaining") time.dataset.seekText = `-${formatPlayerTime(duration - target, duration)}`;
    else delete time.dataset.seekText;
  }
}

/** Whether the player already paints the bar where the video is. */
function playerCaughtUp(stage: HTMLElement, media: HTMLMediaElement): boolean {
  const fill = stage.querySelector<HTMLElement>(TIME_SLIDER)?.style.getPropertyValue(PLAYER_FILL);
  if (!fill) return true;
  return Math.abs((parseFloat(fill) / 100) * media.duration - media.currentTime) < HANDOVER_SECONDS;
}

/**
 * Jumps back and forward by a few seconds, with the arrows and J / L from anywhere on the page, and the
 * running total of the jumps in a row. Call it inside the Video.js player.
 *
 * The bar and the total move with each press, or glide while the key is held, and stop with it; the video
 * follows as fast as it can.
 */
export function useSeekSteps(stage: HTMLElement | null, media: HTMLMediaElement | null) {
  const [jump, setJump] = useState<SeekJump>(IDLE_SEEK);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const queue = useRef<SeekQueue>(null);
  const hold = useRef<Hold>(null);
  const requestControlsLock = usePlayer(selectControlsLock);

  useEffect(() => {
    if (!stage || !media) return;
    let frame = 0;
    const created = new SeekQueue(media, (target) => {
      cancelAnimationFrame(frame);
      if (target !== null) showTarget(stage, target, media.duration);
      else {
        // The player paints its own time a moment after the video arrives: letting go before makes the bar jump back.
        const deadline = performance.now() + HANDOVER_MS;
        const handOver = () => {
          if (playerCaughtUp(stage, media) || performance.now() > deadline) showTarget(stage, null, 0);
          else frame = requestAnimationFrame(handOver);
        };
        frame = requestAnimationFrame(handOver);
      }
    });
    queue.current = created;
    return () => {
      created.destroy();
      cancelAnimationFrame(frame);
      showTarget(stage, null, 0);
      queue.current = null;
    };
  }, [stage, media]);

  const showJump = useCallback((moved: number) => {
    setJump((current) => addSeekStep(current, moved));
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setJump((current) => ({ ...current, visible: false })), VISIBLE_MS);
  }, []);

  const seekBy = useCallback(
    (seconds: number) => {
      if (!queue.current || !media || !Number.isFinite(media.duration)) return;
      const from = queue.current.position;
      const to = seekTarget(from, seconds, media.duration);
      if (to !== from) queue.current.goTo(to);
      showJump(to - from);
    },
    [media, showJump],
  );

  const endHold = useCallback(() => {
    if (!hold.current) return;
    cancelAnimationFrame(hold.current.frame);
    hold.current = null;
    stage?.removeAttribute("data-seek-held");
    queue.current?.release();
  }, [stage]);

  /** Glides at a steady pace, frame by frame: the keyboard's own repeats are uneven and too fast. */
  const startHold = useCallback(
    (code: string, seconds: number) => {
      endHold();
      const seeks = queue.current;
      if (!seeks || !stage || !media) return;
      const current: Hold = { code, frame: 0 };
      hold.current = current;
      seeks.hold();
      stage.setAttribute("data-seek-held", "");
      const startedAt = performance.now();
      let previous = startedAt;
      /** Moved, but not yet in the total, which counts in whole jumps. */
      let pending = 0;

      const glide = (now: number) => {
        const frameMs = Math.min(MAX_FRAME_MS, Math.max(0, now - previous));
        previous = now;
        const from = seeks.position;
        const wanted = heldAdvance(seconds, Math.max(0, now - startedAt), frameMs);
        const to = seekTarget(from, wanted, media.duration, true);
        if (to !== from) seeks.goTo(to);
        pending += to - from;
        const atLimit = Math.abs(to - from) < Math.abs(wanted) / 2 || !Number.isFinite(media.duration);
        if (atLimit || Math.abs(pending) >= Math.abs(seconds)) {
          const counted = atLimit ? pending : seconds;
          pending -= counted;
          showJump(counted);
        }
        if (!atLimit) {
          current.frame = requestAnimationFrame(glide);
          return;
        }
        // Nowhere left to go: the video plays on, and the key does nothing until it is pressed again.
        stage.removeAttribute("data-seek-held");
        seeks.release();
      };
      current.frame = requestAnimationFrame(glide);
    },
    [stage, media, endHold, showJump],
  );
  useEffect(() => endHold, [endHold]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // The bubble lives in the controls, which hide when the mouse is still: they stay while it shows.
  useEffect(() => {
    if (jump.visible) return requestControlsLock?.();
  }, [jump.visible, requestControlsLock]);

  // Window capture: hears the key before the skin, whose own jumps are different (10 s with the arrows,
  // and 1% of the video, 36 s in an hour, when the seek bar has the focus after a click).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const seconds = seekSecondsFor(event);
      if (seconds === null || !belongsToVideo(event.target)) return;
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        endHold();
        seekBy(seconds);
      } else if (hold.current?.code !== event.code) startHold(event.code, seconds);
    };
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === hold.current?.code) endHold();
    };
    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    // The key may be let go in another window.
    window.addEventListener("blur", endHold);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", endHold);
    };
  }, [seekBy, startHold, endHold]);

  return { jump, seekBy };
}
