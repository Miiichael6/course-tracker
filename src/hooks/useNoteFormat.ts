import { useSyncExternalStore } from "react";
import {
  loadNoteFormat,
  loadNoteView,
  saveNoteFormat,
  saveNoteView,
  type NoteFormat,
  type NoteView,
} from "../utils/preferences";

/**
 * Note format (txt/md) and markdown view (edit/preview), shared by every note editor on screen
 * (the Notes tab and the panel over the video) so switching one switches the other.
 */
let state = { format: loadNoteFormat(), view: loadNoteView() };
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function update(next: Partial<typeof state>) {
  state = { ...state, ...next };
  saveNoteFormat(state.format);
  saveNoteView(state.view);
  listeners.forEach((listener) => listener());
}

export function useNoteFormat() {
  const current = useSyncExternalStore(subscribe, () => state);
  return {
    format: current.format,
    view: current.view,
    setFormat: (format: NoteFormat) => update({ format }),
    setView: (view: NoteView) => update({ view }),
  };
}
