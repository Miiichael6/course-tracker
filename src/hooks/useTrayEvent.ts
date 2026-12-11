import { listen } from "@tauri-apps/api/event";
import { useEffect, useRef } from "react";

/** Runs `handler` each time the tray sends `event` (src-tauri/src/tray.rs) while this is mounted. */
export function useTrayEvent(event: string, handler: () => void) {
  const latest = useRef(handler);
  latest.current = handler;

  useEffect(() => {
    let active = true;
    let unlisten: (() => void) | undefined;
    listen(event, () => latest.current())
      .then((stop) => (active ? (unlisten = stop) : stop()))
      // Without the listener the tray still shows and hides the window.
      .catch(() => {});
    return () => {
      active = false;
      unlisten?.();
    };
  }, [event]);
}
