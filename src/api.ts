import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { Course, LibraryItem, Progress, RecentItem, RecentLecture, StudyDay } from "./types";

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
