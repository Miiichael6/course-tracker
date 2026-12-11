import { useEffect, useState } from "react";
import { accentVariables, findAccent, type AccentId } from "../utils/accentPalette";
import { loadAccent, saveAccent } from "../utils/preferences";

const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";

/** Paints the whole interface with the chosen accent color, following light/dark changes, and remembers it. */
export function useAccentColor() {
  const [accent, setAccent] = useState<AccentId>(loadAccent);

  useEffect(() => {
    saveAccent(accent);
    const scheme = window.matchMedia(DARK_SCHEME_QUERY);
    const paint = () => {
      const variables = accentVariables(findAccent(accent), scheme.matches);
      for (const [name, value] of Object.entries(variables)) {
        document.documentElement.style.setProperty(name, value);
      }
    };
    paint();
    scheme.addEventListener("change", paint);
    return () => scheme.removeEventListener("change", paint);
  }, [accent]);

  return [accent, setAccent] as const;
}
