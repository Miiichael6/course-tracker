import { prefersReducedMotion } from "./motion";

const GLIDE_MS = 700;
/** With reduced motion the list jumps, but still follows the target while its section unfolds. */
const SETTLE_MS = 100;
/** How long to wait for a target that isn't on the page yet. */
const WAIT_MS = 500;

/**
 * Scrolls a container smoothly to `target`, which is measured again on every frame: unlike the native
 * smooth scroll, it arrives even if the content is still growing. The user scrolling takes over.
 * `target` receives the scroll position at the start, and returns null while there is nothing to go to.
 * Returns how to cancel it.
 */
export function glideScroll(container: HTMLElement, target: (from: number) => number | null): () => void {
  const reduced = prefersReducedMotion();
  const duration = reduced ? SETTLE_MS : GLIDE_MS;
  const from = container.scrollTop;
  const requested = performance.now();
  let started: number | null = null;
  let frame = requestAnimationFrame(step);

  function step() {
    const now = performance.now();
    const to = target(from);
    if (to === null) {
      if (started === null && now - requested < WAIT_MS) frame = requestAnimationFrame(step);
      else cancel();
      return;
    }
    started ??= now;
    const elapsed = Math.min(1, (now - started) / duration);
    const eased = reduced ? 1 : 1 - (1 - elapsed) ** 3;
    if (to !== from) container.scrollTop = from + (to - from) * eased;
    if (elapsed < 1) frame = requestAnimationFrame(step);
    else cancel();
  }

  function cancel() {
    cancelAnimationFrame(frame);
    for (const type of ["wheel", "pointerdown", "keydown"]) container.removeEventListener(type, cancel);
  }
  for (const type of ["wheel", "pointerdown", "keydown"]) container.addEventListener(type, cancel, { passive: true });

  return cancel;
}
