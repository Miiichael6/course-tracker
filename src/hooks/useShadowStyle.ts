import { useEffect, useState } from "react";
import type { AccentId } from "../utils/accentPalette";
import { loadShadowStyle, saveShadowStyle } from "../utils/preferences";
import { shadowVariables, type ShadowStyle } from "../utils/shadowPattern";
import { useDarkScheme } from "./useDarkScheme";

/** Draws the chosen shadow in the tones of the accent, following light/dark changes, and remembers it. */
export function useShadowStyle(accent: AccentId) {
  const [shadow, setShadow] = useState<ShadowStyle>(loadShadowStyle);
  const dark = useDarkScheme();

  useEffect(() => saveShadowStyle(shadow), [shadow]);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.shadow = shadow;
    for (const [name, value] of Object.entries(shadowVariables(shadow, accent, dark))) {
      root.style.setProperty(name, value);
    }
  }, [shadow, accent, dark]);

  return [shadow, setShadow] as const;
}
