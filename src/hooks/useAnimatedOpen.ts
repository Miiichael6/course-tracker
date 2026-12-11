import { useCallback, useState, type AnimationEvent } from "react";

type Phase = "closed" | "open" | "closing";

/**
 * Open/closed state for a popover that plays an exit animation: on close it stays mounted with
 * `closing` until its own animation ends (CSS gives `.is-closing` the animation).
 */
export function useAnimatedOpen() {
  const [phase, setPhase] = useState<Phase>("closed");

  const close = useCallback(() => setPhase((current) => (current === "open" ? "closing" : current)), []);
  const toggle = useCallback(() => setPhase((current) => (current === "open" ? "closing" : "open")), []);

  /** Unmounts once the exit animation ends; the children's own animations bubble here and are ignored. */
  const onAnimationEnd = useCallback((event: AnimationEvent<HTMLElement>) => {
    if (event.target !== event.currentTarget) return;
    setPhase((current) => (current === "closing" ? "closed" : current));
  }, []);

  return {
    /** Mounted: open or playing its exit. */
    mounted: phase !== "closed",
    open: phase === "open",
    closing: phase === "closing",
    close,
    toggle,
    onAnimationEnd,
  };
}
