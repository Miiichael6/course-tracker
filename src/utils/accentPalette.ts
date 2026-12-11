/** The three tones the interface takes from the accent color (see `--accent*` in tokens.css). */
export interface AccentTones {
  accent: string;
  hover: string;
  soft: string;
}

export interface AccentColor {
  id: string;
  label: string;
  light: AccentTones;
  dark: AccentTones;
}

/**
 * Accent colors the user can choose. White text sits on `accent` and `hover`, so every tone keeps
 * at least the contrast of the original dark-mode blue. The first one, blue, is the default and
 * repeats tokens.css, which applies before this script runs.
 */
export const ACCENT_COLORS = [
  {
    id: "blue",
    label: "Azul",
    light: { accent: "#2563eb", hover: "#1d4ed8", soft: "#e6eefe" },
    dark: { accent: "#5b8def", hover: "#7aa3f3", soft: "#1e2a42" },
  },
  {
    id: "violet",
    label: "Violeta",
    light: { accent: "#7c3aed", hover: "#6d28d9", soft: "#efe8fd" },
    dark: { accent: "#8b5cf6", hover: "#9d78f7", soft: "#2a2142" },
  },
  {
    id: "green",
    label: "Verde",
    light: { accent: "#15803d", hover: "#166534", soft: "#e3f4e9" },
    dark: { accent: "#23864d", hover: "#2b9558", soft: "#1a3325" },
  },
  {
    id: "orange",
    label: "Naranja",
    light: { accent: "#c2410c", hover: "#9a3412", soft: "#fdede4" },
    dark: { accent: "#c9581f", hover: "#d66a30", soft: "#3a261a" },
  },
  {
    id: "pink",
    label: "Rosa",
    light: { accent: "#be185d", hover: "#9d174d", soft: "#fce7f1" },
    dark: { accent: "#d23f7c", hover: "#dc5a90", soft: "#3b1e2d" },
  },
  {
    id: "red",
    label: "Rojo",
    light: { accent: "#dc2626", hover: "#b91c1c", soft: "#fdeaea" },
    dark: { accent: "#dd4b4b", hover: "#e36464", soft: "#3d2121" },
  },
] as const satisfies readonly AccentColor[];

type AccentOption = (typeof ACCENT_COLORS)[number];
export type AccentId = AccentOption["id"];

/** The accent with that id, or the default (blue) for an unknown or missing one. */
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
  };
}
