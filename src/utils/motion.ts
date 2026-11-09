import { flushSync } from "react-dom";

/** True when the user asked the system for less motion. */
export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Applies a React state change inside a View Transition, so a layout change (theater mode, the sidebar)
 * morphs instead of cutting. Falls back to a plain update without the API or with reduced motion.
 */
export function withViewTransition(update: () => void): void {
  if (!document.startViewTransition || prefersReducedMotion()) {
    update();
    return;
  }
  document.startViewTransition(() => flushSync(update));
}
