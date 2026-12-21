export type ShortcutAction = "next" | "previous" | "toggleSidebar" | "toggleTheater" | "toggleLights";

/** Shift + letter, so plain letters and arrows stay free for the media player. */
const SHORTCUT_KEYS: Record<string, ShortcutAction> = {
  KeyN: "next",
  KeyP: "previous",
  KeyT: "toggleSidebar",
  KeyC: "toggleTheater",
  KeyL: "toggleLights",
};

export const SHORTCUT_HINTS: Record<ShortcutAction, string> = {
  next: "Mayús+N",
  previous: "Mayús+P",
  toggleSidebar: "Mayús+T",
  toggleTheater: "Mayús+C",
  toggleLights: "Mayús+L",
};

interface KeyPress {
  code: string;
  shiftKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  metaKey: boolean;
}

export function shortcutFor(press: KeyPress): ShortcutAction | null {
  if (!press.shiftKey || press.ctrlKey || press.altKey || press.metaKey) return null;
  return SHORTCUT_KEYS[press.code] ?? null;
}

/** Typing in a note or any other field never triggers a shortcut. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}
