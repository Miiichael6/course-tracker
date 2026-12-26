import { usePlayer } from "@videojs/react";
import { useEffect, useState } from "react";
import { selectControlsLock } from "../utils/controlsLock";

/** Speed while the video is held down. */
export const HOLD_SPEED = 2;

/** Longer than Video.js's tap (250 ms), so letting go of a hold never counts as a play/pause click. */
const HOLD_MS = 400;

/** Set on the stage during a hold: that speed is temporary, so it must not be remembered. */
const HOLD_ATTRIBUTE = "data-hold-speed";

/** Controls and overlays over the video, which use the press themselves. */
const INTERACTIVE =
  'button, a, input, textarea, select, [contenteditable], [role="slider"], [role^="menu"], [role="dialog"], [data-interactive], .video-controls-content';

export function isHoldingSpeed(stage: HTMLElement | null): boolean {
  return stage?.hasAttribute(HOLD_ATTRIBUTE) ?? false;
}

/**
 * As on YouTube: holding the mouse down on the video plays it at 2x, and letting go brings back the
 * speed (and the pause) it had. Call it inside the Video.js player. Returns whether it is being held.
 */
export function useHoldSpeed(stage: HTMLElement | null, media: HTMLMediaElement | null): boolean {
  const [holding, setHolding] = useState(false);
  const requestControlsLock = usePlayer(selectControlsLock);

  useEffect(() => {
    if (!stage || !media) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let before: { rate: number; paused: boolean } | null = null;

    const start = () => {
      if (media.ended || media.readyState === 0) return;
      before = { rate: media.playbackRate, paused: media.paused };
      stage.setAttribute(HOLD_ATTRIBUTE, "");
      media.playbackRate = HOLD_SPEED;
      if (before.paused) media.play().catch(() => {});
      setHolding(true);
    };

    const stop = () => {
      clearTimeout(timer);
      if (!before) return;
      media.playbackRate = before.rate;
      if (before.paused) media.pause();
      before = null;
      stage.removeAttribute(HOLD_ATTRIBUTE);
      setHolding(false);
    };

    const onPointerDown = (event: PointerEvent) => {
      stop();
      if (event.button !== 0 || !(event.target instanceof Element) || event.target.closest(INTERACTIVE)) return;
      timer = setTimeout(start, HOLD_MS);
    };

    stage.addEventListener("pointerdown", onPointerDown);
    // On the window: the button may be let go outside the video.
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => {
      stop();
      stage.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
    };
  }, [stage, media]);

  // The bubble lives in the controls, which hide when the mouse is still: they stay while it shows.
  useEffect(() => {
    if (holding) return requestControlsLock?.();
  }, [holding, requestControlsLock]);

  return holding;
}
