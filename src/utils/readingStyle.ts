/** How text and markdown lectures are shown, chosen apart from the app's own theme. */
export const TEXT_THEMES = ["light", "dark", "image"] as const;
/** `image` puts the user's own picture behind a translucent dark panel. */
export type TextTheme = (typeof TEXT_THEMES)[number];

/** Fonts that ship with Windows, so the choice works offline; each falls back to a similar family. */
export const READING_FONTS = [
  { id: "segoe", label: "Segoe UI", stack: '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif' },
  { id: "georgia", label: "Georgia", stack: "Georgia, Cambria, serif" },
  { id: "sitka", label: "Sitka Text", stack: '"Sitka Text", Cambria, Georgia, serif' },
  { id: "verdana", label: "Verdana", stack: "Verdana, Tahoma, sans-serif" },
  { id: "cascadia", label: "Cascadia Mono", stack: '"Cascadia Mono", Consolas, monospace' },
] as const;
export type ReadingFontId = (typeof READING_FONTS)[number]["id"];

export interface ReadingStyle {
  theme: TextTheme;
  font: ReadingFontId;
  /** Path of the user's background image (copied into the app data folder), if they chose one. */
  background: string | null;
}

/** The font with that id, or the first (Segoe UI) for an unknown or missing one. */
export function findReadingFont(id: string | null) {
  return READING_FONTS.find((font) => font.id === id) ?? READING_FONTS[0];
}
