import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type {
  BackgroundSettings,
  Course,
  FolderApp,
  GoalSummary,
  LibraryItem,
  Progress,
  RecentItem,
  RecentLecture,
  StudyDay,
  WorkFolder,
} from "./types";
import type { Language } from "./i18n";
import type { DailyGoal } from "./utils/dailyGoal";
import type { CourseQuizzes } from "./utils/review/quiz";

/** Sent by the tray's "Continuar estudiando" (src-tauri/src/tray.rs). */
export const TRAY_CONTINUE_EVENT = "tray://continue-studying";
/** Sent when closing the window hides it in the tray. */
export const TRAY_HIDDEN_EVENT = "tray://hidden";
/** Sent to the desktop widget when study, progress or the goal change (src-tauri/src/widget.rs). */
export const WIDGET_REFRESH_EVENT = "widget://refresh";

export const api = {
  setLanguage: (language: Language) => invoke<void>("set_language", { language }),
  openCourse: (path: string) => invoke<Course>("open_course", { path }),
  scanCourse: (path: string) => invoke<Course>("scan_course", { path }),
  getLibrary: () => invoke<LibraryItem[]>("get_library"),
  removeCourse: (id: string) => invoke<void>("remove_course", { id }),
  setCourseCover: (id: string, image: string | null) => invoke<void>("set_course_cover", { id, image }),
  setReadingBackground: (source: string) => invoke<string>("set_reading_background", { source }),
  setCourseFavorite: (id: string, favorite: boolean) => invoke<void>("set_course_favorite", { id, favorite }),
  /** Null goes back to the folder's name. */
  setCourseTitle: (id: string, title: string | null) => invoke<void>("set_course_title", { id, title }),
  getWorkFolder: (id: string) => invoke<WorkFolder | null>("get_work_folder", { id }),
  /** Null forgets the link; the folder itself is never touched. */
  setWorkFolder: (id: string, folder: string | null) => invoke<void>("set_work_folder", { id, folder }),
  /** The code editors and the terminal installed on this computer, then the `added` programs that still exist. */
  getFolderApps: (added: string[]) => invoke<FolderApp[]>("get_folder_apps", { added }),
  openFolderWith: (app: string, folder: string) => invoke<void>("open_folder_with", { app, folder }),
  getProgress: (id: string) => invoke<Progress>("get_progress", { id }),
  saveProgress: (id: string, progress: Progress) => invoke<void>("save_progress", { id, progress }),
  getQuizzes: (id: string) => invoke<CourseQuizzes>("get_quizzes", { id }),
  saveQuizzes: (id: string, quizzes: CourseQuizzes) => invoke<void>("save_quizzes", { id, quizzes }),
  recordWatched: (lecture: RecentLecture) => invoke<void>("record_watched", { lecture }),
  getRecent: () => invoke<RecentItem[]>("get_recent"),
  recordStudy: (batch: StudyDay) => invoke<void>("record_study", { ...batch }),
  getStudyLog: () => invoke<StudyDay[]>("get_study_log"),
  setDailyGoal: (goal: DailyGoal) => invoke<void>("set_daily_goal", { goal }),
  getBackgroundSettings: () => invoke<BackgroundSettings>("get_background_settings"),
  setBackgroundSettings: (settings: BackgroundSettings) => invoke<void>("set_background_settings", { settings }),
  launchedMinimized: () => invoke<boolean>("launched_minimized"),
  getGoalSummary: () => invoke<GoalSummary>("get_goal_summary"),
  saveWidgetPosition: (x: number, y: number) => invoke<void>("save_widget_position", { x, y }),
  continueStudying: () => invoke<void>("continue_studying"),
  hideWidget: () => invoke<void>("hide_widget"),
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
  return ASSET_BASE + encodePath(path);
}

const MEDIA_BASE = convertFileSrc("", "media");
const MP4_FILE = /\.(mp4|m4v|mov|m4a)$/i;

/**
 * URL to play or capture a video or audio file. MP4 files go through the app's own protocol, which
 * makes slow-to-open ones load at once (src-tauri/src/media_protocol.rs).
 */
export function mediaUrl(path: string): string {
  return MP4_FILE.test(path) ? MEDIA_BASE + encodePath(path) : fileUrl(path);
}

function encodePath(path: string): string {
  return path.replace(/\\/g, "/").split("/").map(encodeURIComponent).join("/");
}
