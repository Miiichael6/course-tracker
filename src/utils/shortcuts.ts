import { t } from "../i18n";

export type ShortcutAction = "next" | "previous" | "toggleSidebar" | "toggleTheater" | "toggleLights";

/** Shift + letter, so plain letters and arrows stay free for the media player. */
const SHORTCUT_KEYS: Record<string, ShortcutAction> = {
  KeyN: "next",
  KeyP: "previous",
  KeyT: "toggleSidebar",
  KeyC: "toggleTheater",
  KeyL: "toggleLights",
};

export const SHORTCUT_HINTS: Record<ShortcutAction, () => string> = {
  next: () => t("Mayús+N"),
  previous: () => t("Mayús+P"),
  toggleSidebar: () => t("Mayús+T"),
  toggleTheater: () => t("Mayús+C"),
  toggleLights: () => t("Mayús+L"),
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

/** The arrows jump 5 s and J / L 10 s, as on YouTube. */
export const ARROW_SECONDS = 5;
export const LETTER_SECONDS = 10;

const SEEK_KEYS: Record<string, number> = {
  arrowleft: -ARROW_SECONDS,
  arrowright: ARROW_SECONDS,
  j: -LETTER_SECONDS,
  l: LETTER_SECONDS,
};

/** Seconds a key jumps in the video, or null if it is not one of the seek keys. */
export function seekSecondsFor(press: Omit<KeyPress, "code"> & { key: string }): number | null {
  if (press.shiftKey || press.ctrlKey || press.altKey || press.metaKey) return null;
  return SEEK_KEYS[press.key.toLowerCase()] ?? null;
}
