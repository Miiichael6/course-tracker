import { useEffect } from "react";
import { prefersReducedMotion } from "../utils/motion";

/** Black kept at least this long, so the switch reads as a cut to black even when the resize is instant. */
const MIN_BLACK_MS = 160;
/** The window counts as settled once it has gone this long without resizing. */
const SETTLE_MS = 120;
/** Never stay black longer than this, whatever the window does. */
const MAX_BLACK_MS = 900;
const FADE_MS = 380;

/**
 * As on YouTube, switching fullscreen cuts to black and the video then fades in at its new size.
 *
 * In the app's webview, `fullscreenchange` fires before the window has finished resizing, so a fade
 * started right away would play during the resize and go unnoticed. The player is hidden at once
 * (the fullscreen backdrop and the viewer's background are black) and only fades in once the window
 * has stopped resizing.
 */
export function useFullscreenMotion(stage: HTMLElement | null): void {
  useEffect(() => {
    if (!stage) return;
    let inside = false;
    let hidden: HTMLElement | null = null;
    let cancelPending = () => {};

    const reveal = () => {
      if (!hidden) return;
      const target = hidden;
      hidden = null;
      target.style.removeProperty("opacity");
      target.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_MS, easing: "ease-out" });
    };

    const onChange = () => {
      const element = document.fullscreenElement;
      const nowInside = element instanceof HTMLElement && stage.contains(element);
      if (nowInside === inside) return;
      inside = nowInside;
      if (prefersReducedMotion()) return;

      // A change while still black (quick double toggle) restarts the wait on the new target.
      cancelPending();
      if (hidden) hidden.style.removeProperty("opacity");

      hidden = nowInside && element instanceof HTMLElement ? element : stage;
      hidden.style.opacity = "0";

      const start = performance.now();
      let lastResize = start;
      let frame = 0;
      const onResize = () => {
        lastResize = performance.now();
      };
      const tick = (now: number) => {
        const settled = now - start >= MIN_BLACK_MS && now - lastResize >= SETTLE_MS;
        if (settled || now - start >= MAX_BLACK_MS) {
          cancelPending();
          reveal();
        } else frame = requestAnimationFrame(tick);
      };
      window.addEventListener("resize", onResize);
      frame = requestAnimationFrame(tick);
      cancelPending = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("resize", onResize);
        cancelPending = () => {};
      };
    };

    document.addEventListener("fullscreenchange", onChange);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      cancelPending();
      hidden?.style.removeProperty("opacity");
    };
  }, [stage]);
}
