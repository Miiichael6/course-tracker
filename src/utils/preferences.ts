import {
  clampSubtitlePosition,
  DEFAULT_SUBTITLE_POSITION,
  isSubtitlePosition,
  type SubtitlePosition,
} from "./subtitlePosition";

export interface PlayerPreferences {
  autoplay: boolean;
  playbackRate: number;
}

const STORAGE_KEY = "pirate-course-tracker:player";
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

export const LECTURE_TABS = ["overview", "resources", "notes"] as const;
export type LectureTab = (typeof LECTURE_TABS)[number];

const TAB_STORAGE_KEY = "pirate-course-tracker:lecture-tab";
const DEFAULT_TAB: LectureTab = "overview";

/** Last tab chosen under the viewer, or the overview when none (or an unknown one) is stored. */
export function loadLectureTab(): LectureTab {
  try {
    const stored = localStorage.getItem(TAB_STORAGE_KEY);
    return LECTURE_TABS.find((tab) => tab === stored) ?? DEFAULT_TAB;
  } catch {
    return DEFAULT_TAB;
  }
}

export function saveLectureTab(tab: LectureTab): void {
  try {
    localStorage.setItem(TAB_STORAGE_KEY, tab);
  } catch {
    // Storage unavailable: the tab only lasts this session.
  }
}

const SUBTITLE_POSITION_KEY = "pirate-course-tracker:subtitle-position";

/** Where the user left the subtitles, for every video; the default (bottom center) otherwise. */
export function loadSubtitlePosition(): SubtitlePosition {
  try {
    const stored = JSON.parse(localStorage.getItem(SUBTITLE_POSITION_KEY) ?? "null");
    return isSubtitlePosition(stored) ? clampSubtitlePosition(stored) : DEFAULT_SUBTITLE_POSITION;
  } catch {
    return DEFAULT_SUBTITLE_POSITION;
  }
}

export function saveSubtitlePosition(position: SubtitlePosition): void {
  try {
    localStorage.setItem(SUBTITLE_POSITION_KEY, JSON.stringify(position));
  } catch {
    // Storage unavailable: the position only lasts this session.
  }
}
