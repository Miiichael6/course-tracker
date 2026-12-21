import { useEffect, useState } from "react";

const INPUT_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
const LISTENER_OPTIONS = { capture: true, passive: true };

/** Whether the user has gone `delayMs` without moving the pointer, clicking, scrolling or typing. */
export function useIdle(delayMs: number): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let pointerAt = "";

    const restart = () => {
      clearTimeout(timer);
      setIdle(false);
      timer = setTimeout(() => setIdle(true), delayMs);
    };
    // The browser may repeat a move with the pointer still, when what is under it changes.
    const onPointerMove = ({ screenX, screenY }: PointerEvent) => {
      const position = `${screenX},${screenY}`;
      if (position === pointerAt) return;
      pointerAt = position;
      restart();
    };

    restart();
    // Capture: hears the input even if a control stops the event.
    window.addEventListener("pointermove", onPointerMove, LISTENER_OPTIONS);
    INPUT_EVENTS.forEach((name) => window.addEventListener(name, restart, LISTENER_OPTIONS));
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", onPointerMove, LISTENER_OPTIONS);
      INPUT_EVENTS.forEach((name) => window.removeEventListener(name, restart, LISTENER_OPTIONS));
    };
  }, [delayMs]);

  return idle;
}
