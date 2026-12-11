import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { BackgroundSettings, Course, LibraryItem, Progress, RecentItem, RecentLecture, StudyDay } from "./types";
import type { DailyGoal } from "./utils/dailyGoal";

/** Sent by the tray's "Continuar estudiando" (src-tauri/src/tray.rs). */
export const TRAY_CONTINUE_EVENT = "tray://continue-studying";
/** Sent when closing the window hides it in the tray. */
export const TRAY_HIDDEN_EVENT = "tray://hidden";

export const api = {
  openCourse: (path: string) => invoke<Course>("open_course", { path }),
  scanCourse: (path: string) => invoke<Course>("scan_course", { path }),
  getLibrary: () => invoke<LibraryItem[]>("get_library"),
  removeCourse: (id: string) => invoke<void>("remove_course", { id }),
  setCourseCover: (id: string, image: string | null) => invoke<void>("set_course_cover", { id, image }),
  setReadingBackground: (source: string) => invoke<string>("set_reading_background", { source }),
  setCourseFavorite: (id: string, favorite: boolean) => invoke<void>("set_course_favorite", { id, favorite }),
  getProgress: (id: string) => invoke<Progress>("get_progress", { id }),
  saveProgress: (id: string, progress: Progress) => invoke<void>("save_progress", { id, progress }),
  recordWatched: (lecture: RecentLecture) => invoke<void>("record_watched", { lecture }),
  getRecent: () => invoke<RecentItem[]>("get_recent"),
  recordStudy: (batch: StudyDay) => invoke<void>("record_study", { ...batch }),
  getStudyLog: () => invoke<StudyDay[]>("get_study_log"),
  setDailyGoal: (goal: DailyGoal) => invoke<void>("set_daily_goal", { goal }),
  getBackgroundSettings: () => invoke<BackgroundSettings>("get_background_settings"),
  setBackgroundSettings: (settings: BackgroundSettings) => invoke<void>("set_background_settings", { settings }),
  launchedMinimized: () => invoke<boolean>("launched_minimized"),
  readTextFile: (path: string) => invoke<string>("read_text_file", { path }),
  readSubtitle: (path: string) => invoke<string>("read_subtitle", { path }),
  openExternal: (path: string) => invoke<void>("open_external", { path }),
  revealInFolder: (path: string) => invoke<void>("reveal_in_folder", { path }),
};

const ASSET_BASE = convertFileSrc("");

/**
 * Asset-protocol URL for a local file. Unlike convertFileSrc, each path segment is
 * encoded separately so relative links inside local html files keep resolving.
 */
export function fileUrl(path: string): string {
  return ASSET_BASE + path.replace(/\\/g, "/").split("/").map(encodeURIComponent).join("/");
}
