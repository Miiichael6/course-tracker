import { useCallback, useEffect, useState } from "react";
import { loadPreferences, savePreferences, type PlayerPreferences } from "../utils/preferences";

/** Autoplay and playback speed, remembered across lectures and restarts. */
export function usePlayerPreferences() {
  const [preferences, setPreferences] = useState(loadPreferences);

  useEffect(() => savePreferences(preferences), [preferences]);

  const updatePreferences = useCallback((change: Partial<PlayerPreferences>) => {
    setPreferences((current) => {
      const next = { ...current, ...change };
      return next.autoplay === current.autoplay && next.playbackRate === current.playbackRate ? current : next;
    });
  }, []);

  return { preferences, updatePreferences };
}
