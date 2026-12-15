import { setTheme } from "@tauri-apps/api/app";
import { useState } from "react";
import { loadColorScheme, saveColorScheme, type ColorScheme } from "../utils/preferences";

/**
 * Light or dark mode of the app (null follows Windows), remembered. It is set on the windows
 * themselves, so `prefers-color-scheme` changes everywhere at once, the desktop widget included.
 */
export function useColorScheme() {
  const [scheme, setScheme] = useState<ColorScheme>(loadColorScheme);

  const choose = (next: ColorScheme) => {
    setScheme(next);
    saveColorScheme(next);
    setTheme(next).catch(() => {});
  };

  return [scheme, choose] as const;
}
