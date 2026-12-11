import { useEffect, useState } from "react";
import { api } from "../api";
import type { BackgroundSettings } from "../types";

/** Reminder, tray and startup settings; null while loading or if they couldn't be read. */
export function useBackgroundSettings() {
  const [settings, setSettings] = useState<BackgroundSettings | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    api
      .getBackgroundSettings()
      .then((loaded) => active && setSettings(loaded))
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, []);

  /** Shows the change at once and saves it; if saving fails, goes back and says why. */
  const update = (changes: Partial<BackgroundSettings>) => {
    if (!settings) return;
    const previous = settings;
    setSettings({ ...previous, ...changes });
    setError(null);
    api.setBackgroundSettings({ ...previous, ...changes }).catch((e) => {
      setError(String(e));
      setSettings(previous);
    });
  };

  return { settings, error, update };
}
