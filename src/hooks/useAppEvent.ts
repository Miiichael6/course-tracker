import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef } from "react";

/** Runs `handler` each time the Rust side sends `event` (tray, widget) while this is mounted. */
export function useAppEvent(event: string, handler: () => void) {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    listen(event, () => latest.current())
      .then((stop) => (active ? (unlisten = stop) : stop()))
      // Without the listener the event is just missed; the window keeps working.
      .catch(() => {});
    return () => {
      active = false;
      unlisten?.();
    };
  }, [event]);
}
