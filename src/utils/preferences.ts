import {
  clampSubtitlePosition,
  DEFAULT_SUBTITLE_POSITION,
  isSubtitlePosition,
  type SubtitlePosition,
} from "./subtitlePosition";
import { DEFAULT_SIDEBAR_WIDTH } from "./sidebarWidth";
import { findAccent, type AccentId } from "./accentPalette";
import { sanitizeDailyGoal, type DailyGoal } from "./dailyGoal";
import { findShadowStyle, type ShadowStyle } from "./shadowPattern";
import type { TourId } from "./tour";
import { findReadingFont, TEXT_THEMES, type ReadingFontId, type TextTheme } from "./readingStyle";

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

export const LECTURE_TABS = ["overview", "transcript", "resources", "notes"] as const;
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

export const LIBRARY_VIEWS = ["courses", "recent"] as const;
export type LibraryView = (typeof LIBRARY_VIEWS)[number];

const LIBRARY_VIEW_KEY = "pirate-course-tracker:library-view";
const DEFAULT_LIBRARY_VIEW: LibraryView = "courses";

/** Last library tab (courses or recent lectures), or the courses when none (or an unknown one) is stored. */
export function loadLibraryView(): LibraryView {
  try {
    const stored = localStorage.getItem(LIBRARY_VIEW_KEY);
    return LIBRARY_VIEWS.find((view) => view === stored) ?? DEFAULT_LIBRARY_VIEW;
  } catch {
    return DEFAULT_LIBRARY_VIEW;
  }
}

export function saveLibraryView(view: LibraryView): void {
  try {
    localStorage.setItem(LIBRARY_VIEW_KEY, view);
  } catch {
    // Storage unavailable: the tab only lasts this session.
  }
}

const FAVORITES_ONLY_KEY = "pirate-course-tracker:library-favorites-only";

/** Whether the library was left showing only favorite courses. */
export function loadFavoritesOnly(): boolean {
  try {
    return localStorage.getItem(FAVORITES_ONLY_KEY) === "true";
  } catch {
    return false;
  }
}

export function saveFavoritesOnly(favoritesOnly: boolean): void {
  try {
    localStorage.setItem(FAVORITES_ONLY_KEY, String(favoritesOnly));
  } catch {
    // Storage unavailable: the filter only lasts this session.
  }
}

const SIDEBAR_WIDTH_KEY = "pirate-course-tracker:sidebar-width";

/** Width the user gave "Contenido del curso"; the default when none (or garbage) is stored. */
export function loadSidebarWidth(): number {
  try {
    const stored = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    return stored > 0 ? stored : DEFAULT_SIDEBAR_WIDTH;
  } catch {
    return DEFAULT_SIDEBAR_WIDTH;
  }
}

export function saveSidebarWidth(width: number): void {
  try {
    localStorage.setItem(SIDEBAR_WIDTH_KEY, String(width));
  } catch {
    // Storage unavailable: the width only lasts this session.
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

const ACCENT_KEY = "pirate-course-tracker:accent-color";
/** Where it was kept while blue was the default, which got saved even if the user never chose it. */
const OLD_ACCENT_KEY = "pirate-course-tracker:accent";

/** Accent color the user chose; the default yellow when none (or an unknown one) is stored. */
export function loadAccent(): AccentId {
  try {
    const old = localStorage.getItem(OLD_ACCENT_KEY);
    return findAccent(localStorage.getItem(ACCENT_KEY) ?? (old === "blue" ? null : old)).id;
  } catch {
    return findAccent(null).id;
  }
}

export function saveAccent(accent: AccentId): void {
  try {
    localStorage.setItem(ACCENT_KEY, accent);
  } catch {
    // Storage unavailable: the color only lasts this session.
  }
}

const COLOR_SCHEME_KEY = "pirate-course-tracker:color-scheme";

/** Light or dark mode the user fixed for the app, or null to follow Windows. */
export type ColorScheme = "light" | "dark" | null;

export function loadColorScheme(): ColorScheme {
  try {
    const stored = localStorage.getItem(COLOR_SCHEME_KEY);
    return stored === "light" || stored === "dark" ? stored : null;
  } catch {
    return null;
  }
}

export function saveColorScheme(scheme: ColorScheme): void {
  try {
    if (scheme) localStorage.setItem(COLOR_SCHEME_KEY, scheme);
    else localStorage.removeItem(COLOR_SCHEME_KEY);
  } catch {
    // Storage unavailable: the mode only lasts this session.
  }
}

const SHADOW_KEY = "pirate-course-tracker:shadow";

export function loadShadowStyle(): ShadowStyle {
  try {
    return findShadowStyle(localStorage.getItem(SHADOW_KEY));
  } catch {
    return findShadowStyle(null);
  }
}

export function saveShadowStyle(style: ShadowStyle): void {
  try {
    localStorage.setItem(SHADOW_KEY, style);
  } catch {
    // Storage unavailable: the shadow only lasts this session.
  }
}

const TEXT_THEME_KEY = "pirate-course-tracker:text-theme";

/** Light or dark the reader chose for text lectures, or null if they never chose (follow the system). */
export function loadTextTheme(): TextTheme | null {
  try {
    const stored = localStorage.getItem(TEXT_THEME_KEY);
    return TEXT_THEMES.find((theme) => theme === stored) ?? null;
  } catch {
    return null;
  }
}

export function saveTextTheme(theme: TextTheme): void {
  try {
    localStorage.setItem(TEXT_THEME_KEY, theme);
  } catch {
    // Storage unavailable: the theme only lasts this session.
  }
}

const READING_FONT_KEY = "pirate-course-tracker:reading-font";

/** Font the reader chose for text lectures; Segoe UI when none (or an unknown one) is stored. */
export function loadReadingFont(): ReadingFontId {
  try {
    return findReadingFont(localStorage.getItem(READING_FONT_KEY)).id;
  } catch {
    return findReadingFont(null).id;
  }
}

export function saveReadingFont(font: ReadingFontId): void {
  try {
    localStorage.setItem(READING_FONT_KEY, font);
  } catch {
    // Storage unavailable: the font only lasts this session.
  }
}

const READING_BACKGROUND_KEY = "pirate-course-tracker:reading-background";

/** Path of the image the reader chose as background for text lectures, if any. */
export function loadReadingBackground(): string | null {
  try {
    return localStorage.getItem(READING_BACKGROUND_KEY);
  } catch {
    return null;
  }
}

export function saveReadingBackground(path: string): void {
  try {
    localStorage.setItem(READING_BACKGROUND_KEY, path);
  } catch {
    // Storage unavailable: the image only lasts this session.
  }
}

export interface VolumeSetting {
  /** 0 to 1, as HTMLMediaElement.volume. */
  volume: number;
  muted: boolean;
}

const VOLUME_KEY = "pirate-course-tracker:volume";
const DEFAULT_VOLUME: VolumeSetting = { volume: 1, muted: false };

/** Volume the user last left the player at, for every video and audio; full volume otherwise. */
export function loadVolume(): VolumeSetting {
  try {
    const stored = JSON.parse(localStorage.getItem(VOLUME_KEY) ?? "null");
    const volume = Number(stored?.volume);
    return {
      volume: Number.isFinite(volume) ? Math.min(1, Math.max(0, volume)) : DEFAULT_VOLUME.volume,
      muted: typeof stored?.muted === "boolean" ? stored.muted : DEFAULT_VOLUME.muted,
    };
  } catch {
    return DEFAULT_VOLUME;
  }
}

export function saveVolume(setting: VolumeSetting): void {
  try {
    localStorage.setItem(VOLUME_KEY, JSON.stringify(setting));
  } catch {
    // Storage unavailable: the volume only lasts this session.
  }
}

const DAILY_GOAL_KEY = "pirate-course-tracker:daily-goal";

/** The daily study goal and the courses it tracks; 3 lectures and no course when none is stored. */
export function loadDailyGoal(): DailyGoal {
  try {
    return sanitizeDailyGoal(JSON.parse(localStorage.getItem(DAILY_GOAL_KEY) ?? "null"));
  } catch {
    return sanitizeDailyGoal(null);
  }
}

export function saveDailyGoal(goal: DailyGoal): void {
  try {
    localStorage.setItem(DAILY_GOAL_KEY, JSON.stringify(goal));
  } catch {
    // Storage unavailable: the goal only lasts this session.
  }
}

const CELEBRATED_KEY = "pirate-course-tracker:celebrated";

/** Milestones already celebrated (utils/milestones.ts keys), so none is celebrated twice. */
export function loadCelebrated(): Set<string> {
  try {
    const stored = JSON.parse(localStorage.getItem(CELEBRATED_KEY) ?? "[]");
    return new Set(Array.isArray(stored) ? stored.filter((key) => typeof key === "string") : []);
  } catch {
    return new Set();
  }
}

export function saveCelebrated(keys: string[]): void {
  try {
    localStorage.setItem(CELEBRATED_KEY, JSON.stringify(keys));
  } catch {
    // Storage unavailable: a milestone may be celebrated again in another session.
  }
}

export const NOTE_FORMATS = ["txt", "md"] as const;
export type NoteFormat = (typeof NOTE_FORMATS)[number];

const NOTE_FORMAT_KEY = "pirate-course-tracker:note-format";

/** Whether notes are written as plain text or markdown; plain text when none (or an unknown one) is stored. */
export function loadNoteFormat(): NoteFormat {
  try {
    const stored = localStorage.getItem(NOTE_FORMAT_KEY);
    return NOTE_FORMATS.find((format) => format === stored) ?? "txt";
  } catch {
    return "txt";
  }
}

export function saveNoteFormat(format: NoteFormat): void {
  try {
    localStorage.setItem(NOTE_FORMAT_KEY, format);
  } catch {
    // Storage unavailable: the format only lasts this session.
  }
}

export const NOTE_VIEWS = ["edit", "preview", "moments"] as const;
export type NoteView = (typeof NOTE_VIEWS)[number];

const NOTE_VIEW_KEY = "pirate-course-tracker:note-view";

/** Whether the note was left being written, previewed (markdown) or as its list of time marks; writing when none is stored. */
export function loadNoteView(): NoteView {
  try {
    const stored = localStorage.getItem(NOTE_VIEW_KEY);
    return NOTE_VIEWS.find((view) => view === stored) ?? "edit";
  } catch {
    return "edit";
  }
}

export function saveNoteView(view: NoteView): void {
  try {
    localStorage.setItem(NOTE_VIEW_KEY, view);
  } catch {
    // Storage unavailable: the view only lasts this session.
  }
}

/** An on/off choice, or `fallback` when nothing valid is stored. */
function loadSwitch(key: string, fallback = false): boolean {
  try {
    const stored = localStorage.getItem(key);
    return stored === "true" || stored === "false" ? stored === "true" : fallback;
  } catch {
    return fallback;
  }
}

function saveSwitch(key: string, enabled: boolean): void {
  try {
    localStorage.setItem(key, String(enabled));
  } catch {
    // Storage unavailable: the choice only lasts this session.
  }
}

const TOUR_KEYS: Record<TourId, string> = {
  welcome: "pirate-course-tracker:tour-welcome-seen",
  library: "pirate-course-tracker:tour-library-seen",
};

/** Whether the user already completed or skipped a guided tour (utils/tour.ts). */
export function loadTourSeen(tour: TourId): boolean {
  return loadSwitch(TOUR_KEYS[tour]);
}

export function saveTourSeen(tour: TourId): void {
  saveSwitch(TOUR_KEYS[tour], true);
}

/** Leaves the tours as for a new user, to check them in development. */
export function forgetToursSeen(): void {
  Object.values(TOUR_KEYS).forEach((key) => saveSwitch(key, false));
}

const VOICE_BOOST_KEY = "pirate-course-tracker:voice-boost";

/** Whether "Voz clara" (utils/voiceEnhancer.ts) processes the lecture's audio. */
export function loadVoiceBoost(): boolean {
  return loadSwitch(VOICE_BOOST_KEY);
}

export function saveVoiceBoost(enabled: boolean): void {
  saveSwitch(VOICE_BOOST_KEY, enabled);
}

const NOISE_SUPPRESSION_KEY = "pirate-course-tracker:noise-suppression";

/** Whether "Quitar ruido" (audio/noiseStage.ts) removes the lecture's background noise. */
export function loadNoiseSuppression(): boolean {
  return loadSwitch(NOISE_SUPPRESSION_KEY);
}

export function saveNoiseSuppression(enabled: boolean): void {
  saveSwitch(NOISE_SUPPRESSION_KEY, enabled);
}

const GAME_SOUNDS_KEY = "pirate-course-tracker:game-sounds";

/** Whether the minigames make sounds (audio/gameSounds.ts); on until the player mutes them. */
export function loadGameSounds(): boolean {
  return loadSwitch(GAME_SOUNDS_KEY, true);
}

export function saveGameSounds(enabled: boolean): void {
  saveSwitch(GAME_SOUNDS_KEY, enabled);
}

const FULL_DIALOGS_KEY = "pirate-course-tracker:review-dialogs-full";

/** Whether the review dialogs fill the window, medium by default. */
export function loadFullDialogs(): boolean {
  return loadSwitch(FULL_DIALOGS_KEY);
}

export function saveFullDialogs(enabled: boolean): void {
  saveSwitch(FULL_DIALOGS_KEY, enabled);
}

const SUBJECT_FILTER_KEY = "pirate-course-tracker:subject-filter";

/** Subjects a course was left filtered by; none (every lecture shows) when nothing valid is stored. */
export function loadSubjectFilter(courseId: string): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(`${SUBJECT_FILTER_KEY}:${courseId}`) ?? "[]");
    return Array.isArray(stored) ? stored.filter((name) => typeof name === "string") : [];
  } catch {
    return [];
  }
}

export function saveSubjectFilter(courseId: string, subjects: string[]): void {
  try {
    const key = `${SUBJECT_FILTER_KEY}:${courseId}`;
    if (subjects.length > 0) localStorage.setItem(key, JSON.stringify(subjects));
    else localStorage.removeItem(key);
  } catch {
    // Storage unavailable: the filter only lasts this session.
  }
}

const FOLDER_APPS_KEY = "pirate-course-tracker:folder-apps";

/** Programs the user added to the work folder's "Abrir con", by path. */
export function loadFolderApps(): string[] {
  try {
    const stored = JSON.parse(localStorage.getItem(FOLDER_APPS_KEY) ?? "null");
    return Array.isArray(stored) ? stored.filter((path) => typeof path === "string") : [];
  } catch {
    return [];
  }
}

export function saveFolderApps(paths: string[]): void {
  try {
    localStorage.setItem(FOLDER_APPS_KEY, JSON.stringify(paths));
  } catch {
    // Storage unavailable: the program only opens the folder this time.
  }
}

const DEFAULT_FOLDER_APP_KEY = "pirate-course-tracker:default-folder-app";

/** The program that opens the work folder of every course, by path; null until the user chooses one. */
export function loadDefaultFolderApp(): string | null {
  try {
    return localStorage.getItem(DEFAULT_FOLDER_APP_KEY);
  } catch {
    return null;
  }
}

export function saveDefaultFolderApp(path: string | null): void {
  try {
    if (path === null) localStorage.removeItem(DEFAULT_FOLDER_APP_KEY);
    else localStorage.setItem(DEFAULT_FOLDER_APP_KEY, path);
  } catch {
    // Storage unavailable: it is only remembered while the course is open.
  }
}
