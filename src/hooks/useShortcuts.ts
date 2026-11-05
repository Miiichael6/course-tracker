import { useEffect, useRef } from "react";
import { isTypingTarget, shortcutFor, type ShortcutAction } from "../utils/shortcuts";

type Handlers = Record<ShortcutAction, () => void>;

/** Player keyboard shortcuts; off while `enabled` is false (e.g. a preview is open). */
export function useShortcuts(enabled: boolean, handlers: Handlers) {
  // The latest handlers, so the listener is not re-attached on every render.
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isTypingTarget(event.target)) return;
      const action = shortcutFor(event);
      if (!action) return;
      event.preventDefault();
      handlersRef.current[action]();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [enabled]);
}
