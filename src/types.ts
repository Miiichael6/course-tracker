import type { GoalUnit } from "./utils/dailyGoal";
// Mirrors the serde structs in src-tauri/src/scanner.rs and store.rs.

export type LectureKind = "video" | "audio" | "html" | "pdf" | "text";

export interface Resource {
  name: string;
  path: string;
  ext: string;
  size: number;
}

export interface Subtitle {
  label: string;
  path: string;
}

export interface Lecture {
  id: string;
  index: number;
  title: string;
  kind: LectureKind;
  path: string;
  ext: string;
  subtitles: Subtitle[];
  /** Path of a ".txt" named like this video or audio. */
  transcript: string | null;
  resources: Resource[];
}

export interface Section {
  id: string;
  index: number;
  title: string;
  lectures: Lecture[];
  resources: Resource[];
}

export interface Course {
  id: string;
  title: string;
  root: string;
  sections: Section[];
  totalLectures: number;
}

/** The folder where the user practices and takes notes for a course. */
export interface WorkFolder {
  path: string;
  exists: boolean;
}

/** A program that can open the work folder. */
export interface FolderApp {
  name: string;
  path: string;
  /** Its own icon, as a data URL. */
  icon: string | null;
}

export interface Progress {
  completed: string[];
  positions: Record<string, number>;
  durations: Record<string, number>;
  notes: Record<string, string>;
  lastLecture: string | null;
  /** Subjects set by hand, by lecture id ("" = no subject); the others are detected (utils/subjects.ts). */
  subjects: Record<string, string>;
}

export interface LibraryItem {
  id: string;
  /** Name to show: the user's own, or the folder's. */
  title: string;
  /** The user's own name for the course, if it was renamed. */
  customTitle: string | null;
  root: string;
  totalLectures: number;
  addedAt: number;
  lastOpened: number;
  /** Video the automatic cover frame is taken from. */
  coverVideo: string | null;
  /** The user's own cover, copied into the app data folder. */
  coverImage: string | null;
  favorite: boolean;
  completed: number;
  exists: boolean;
}

/** A lecture as the history records it. */
export interface RecentLecture {
  courseId: string;
  lectureId: string;
  title: string;
  section: string;
  kind: LectureKind;
}

/** A "Últimos vistos" entry, with where the user left the lecture. */
export interface RecentItem extends RecentLecture {
  /** Unix seconds. */
  watchedAt: number;
  courseTitle: string;
  root: string;
  exists: boolean;
  position: number;
  duration: number;
  completed: boolean;
}

/** What was studied of one course on one local day. */
export interface StudyDay {
  /** Local day, "AAAA-MM-DD". */
  date: string;
  courseId: string;
  /** Real study time: playing media or a document on screen, with the window focused. */
  seconds: number;
  lecturesCompleted: number;
}

/** How the player opens a course. */
export interface OpenOptions {
  /** Lecture to open with instead of the last one. */
  lectureId?: string;
  /** Starts playing right away instead of waiting for a click. */
  autoPlay?: boolean;
  /** "Solo 5 minutos": after this many minutes of study the player asks, without pausing, whether to go on. */
  checkInMinutes?: number;
}

/** Reminder, tray, widget and startup settings (src-tauri/src/background.rs). */
export interface BackgroundSettings {
  enabled: boolean;
  /** Local time of the daily reminder, "HH:MM". */
  time: string;
  /** Closing the window hides it in the tray instead of quitting. */
  closeToTray: boolean;
  startWithWindows: boolean;
  /** The desktop widget is shown. */
  showWidget: boolean;
}

/** Today's goal at a glance, as the desktop widget shows it (src-tauri/src/daily_goal.rs). */
export interface GoalSummary {
  unit: GoalUnit;
  /** In the goal's unit: lectures, or whole minutes. */
  done: number;
  goal: number;
  streak: number;
  /** Whether any course counts toward the goal. */
  hasCourses: boolean;
}
