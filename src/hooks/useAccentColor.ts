import { useEffect, useState } from "react";
import { accentVariables, findAccent, type AccentId } from "../utils/accentPalette";
import { loadAccent, saveAccent } from "../utils/preferences";
import { useDarkScheme } from "./useDarkScheme";

/** Paints the whole interface with the chosen accent color, following light/dark changes, and remembers it. */
export function useAccentColor() {
  const [accent, setAccent] = useState<AccentId>(loadAccent);
  const dark = useDarkScheme();

  useEffect(() => saveAccent(accent), [accent]);

  useEffect(() => {
    for (const [name, value] of Object.entries(accentVariables(findAccent(accent), dark))) {
      document.documentElement.style.setProperty(name, value);
    }
  }, [accent, dark]);

  return [accent, setAccent] as const;
}
