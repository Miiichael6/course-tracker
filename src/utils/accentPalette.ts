import { t } from "../i18n";

/** The three tones the interface takes from the accent color (see `--accent*` in tokens.css). */
export interface AccentTones {
  accent: string;
  hover: string;
  soft: string;
  /** The color as text or a thin line on the page; `accent` when missing. */
  ink?: string;
  /** Text over `accent` and `hover`; white when missing. */
  on?: string;
}

export interface AccentColor {
  id: string;
  label: () => string;
  light: AccentTones;
  dark: AccentTones;
}

/**
 * Accent colors the user can choose. The bright ones carry dark text (`on`) and need a darker `ink`
 * to be read on a light page; the rest carry white text and need a lighter `ink` on a dark one. The
 * first one, yellow, is the default and repeats tokens.css, which applies before this script runs.
 */
export const ACCENT_COLORS = [
  {
    id: "yellow",
    label: () => t("Amarillo"),
    light: { accent: "#ffd300", hover: "#f0c400", soft: "#fff3b8", ink: "#7d5a00", on: "#111111" },
    dark: { accent: "#ffd300", hover: "#ffe04d", soft: "#2e2707", on: "#111111" },
  },
  {
    id: "neon",
    label: () => t("Verde neón"),
    light: { accent: "#03ef62", hover: "#02d958", soft: "#d3fbe2", ink: "#04713a", on: "#111111" },
    dark: { accent: "#03ef62", hover: "#4df592", soft: "#0c2e1a", on: "#111111" },
  },
  {
    id: "blue",
    label: () => t("Azul"),
    light: { accent: "#2563eb", hover: "#1d4ed8", soft: "#e6eefe" },
    dark: { accent: "#5b8def", hover: "#7aa3f3", soft: "#1e2a42", ink: "#7aa3f3" },
  },
  {
    id: "violet",
    label: () => t("Violeta"),
    light: { accent: "#7c3aed", hover: "#6d28d9", soft: "#efe8fd" },
    dark: { accent: "#8b5cf6", hover: "#9d78f7", soft: "#2a2142", ink: "#a884fa" },
  },
  {
    id: "green",
    label: () => t("Verde"),
    light: { accent: "#15803d", hover: "#166534", soft: "#e3f4e9" },
    dark: { accent: "#23864d", hover: "#2b9558", soft: "#1a3325", ink: "#45b275" },
  },
  {
    id: "orange",
    label: () => t("Naranja"),
    light: { accent: "#c2410c", hover: "#9a3412", soft: "#fdede4" },
    dark: { accent: "#c9581f", hover: "#d66a30", soft: "#3a261a", ink: "#e8834c" },
  },
  {
    id: "pink",
    label: () => t("Rosa"),
    light: { accent: "#be185d", hover: "#9d174d", soft: "#fce7f1" },
    dark: { accent: "#d23f7c", hover: "#dc5a90", soft: "#3b1e2d", ink: "#e8709f" },
  },
  {
    id: "red",
    label: () => t("Rojo"),
    light: { accent: "#dc2626", hover: "#b91c1c", soft: "#fdeaea" },
    dark: { accent: "#dd4b4b", hover: "#e36464", soft: "#3d2121", ink: "#ef7b7b" },
  },
] as const satisfies readonly AccentColor[];

type AccentOption = (typeof ACCENT_COLORS)[number];
export type AccentId = AccentOption["id"];

/** The accent with that id, or the default (yellow) for an unknown or missing one. */
export function findAccent(id: string | null): AccentOption {
  return ACCENT_COLORS.find((color) => color.id === id) ?? ACCENT_COLORS[0];
}

/** CSS custom properties that paint the interface with `color` in the given scheme. */
export function accentVariables(color: AccentColor, dark: boolean): Record<string, string> {
  const tones = dark ? color.dark : color.light;
  return {
    "--accent": tones.accent,
    "--accent-hover": tones.hover,
    "--accent-soft": tones.soft,
    "--accent-ink": tones.ink ?? tones.accent,
    "--on-accent": tones.on ?? "#ffffff",
  };
}
