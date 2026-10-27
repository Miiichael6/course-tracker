export interface PlayerPreferences {
  autoplay: boolean;
  playbackRate: number;
}

const STORAGE_KEY = "mi-udemy:player";
const DEFAULTS: PlayerPreferences = { autoplay: true, playbackRate: 1 };

/** Stored preferences, falling back to the defaults when storage is empty, invalid or blocked. */
export function loadPreferences(): PlayerPreferences {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    return {
      autoplay: typeof stored?.autoplay === "boolean" ? stored.autoplay : DEFAULTS.autoplay,
      playbackRate: Number.isFinite(stored?.playbackRate) && stored.playbackRate > 0 ? stored.playbackRate : DEFAULTS.playbackRate,
    };
  } catch {
    return DEFAULTS;
  }
}

export function savePreferences(preferences: PlayerPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
  } catch {
    // Storage unavailable: the preference only lasts this session.
  }
}
