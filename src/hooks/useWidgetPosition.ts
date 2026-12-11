import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect } from "react";
import { api } from "../api";
import { throttleTask } from "../utils/throttle";

/** While dragging, the place is saved at most this often (and always once the drag ends). */
const SAVE_INTERVAL_MS = 1000;

/** Remembers where the user drags the desktop widget, for the next start. */
export function useWidgetPosition() {
  useEffect(() => {
    let latest: { x: number; y: number } | null = null;
    const save = throttleTask(() => {
      // Best effort: if it can't be saved, the widget starts in its last saved place.
      if (latest) api.saveWidgetPosition(latest.x, latest.y).catch(() => {});
    }, SAVE_INTERVAL_MS);

    let active = true;
    let unlisten: (() => void) | undefined;
    getCurrentWindow()
      .onMoved(({ payload }) => {
        latest = { x: payload.x, y: payload.y };
        save.schedule();
      })
      .then((stop) => (active ? (unlisten = stop) : stop()))
      .catch(() => {});
    return () => {
      active = false;
      unlisten?.();
      save.flush();
    };
  }, []);
}
