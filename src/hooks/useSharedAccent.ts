import { useEffect } from "react";
import { loadAccent } from "../utils/preferences";
import { useAccentColor } from "./useAccentColor";

/** Paints a second window (the desktop widget) with the accent color the library picks, following its changes. */
export function useSharedAccent() {
  const [, setAccent] = useAccentColor();

  useEffect(() => {
    // Another window saving the accent fires "storage" here; this window's own saves don't.
    const follow = () => setAccent(loadAccent());
    window.addEventListener("storage", follow);
    return () => window.removeEventListener("storage", follow);
  }, [setAccent]);
}
