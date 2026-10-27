import type { Course, Lecture, Progress, Section } from "../types";

export interface LectureEntry {
  lecture: Lecture;
  section: Section;
}

export interface SectionStats {
  done: number;
  total: number;
  /** Sum of the durations known so far, in seconds. */
  seconds: number;
}

/** Every lecture of the course in study order. */
export function flattenLectures(course: Course): LectureEntry[] {
  return course.sections.flatMap((section) => section.lectures.map((lecture) => ({ lecture, section })));
}

export function neighbors(entries: LectureEntry[], lectureId: string) {
  const at = entries.findIndex((entry) => entry.lecture.id === lectureId);
  return {
    previous: at > 0 ? entries[at - 1] : null,
    next: at >= 0 && at < entries.length - 1 ? entries[at + 1] : null,
  };
}

/** Last opened lecture, else the first one not completed, else the first one. */
export function initialLectureId(entries: LectureEntry[], progress: Progress, requested?: string): string | null {
  const ids = entries.map((entry) => entry.lecture.id);
  if (requested && ids.includes(requested)) return requested;
  if (progress.lastLecture && ids.includes(progress.lastLecture)) return progress.lastLecture;
  const completed = new Set(progress.completed);
  return ids.find((id) => !completed.has(id)) ?? ids[0] ?? null;
}

export function sectionStats(section: Section, completed: Set<string>, durations: Record<string, number>): SectionStats {
  return section.lectures.reduce<SectionStats>(
    (stats, lecture) => ({
      done: stats.done + (completed.has(lecture.id) ? 1 : 0),
      total: stats.total + 1,
      seconds: stats.seconds + (durations[lecture.id] ?? 0),
    }),
    { done: 0, total: 0, seconds: 0 },
  );
}

function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
}

/** Keeps the lectures whose title matches the query; sections without matches are dropped. */
export function filterSections(sections: Section[], query: string): Section[] {
  const needle = normalize(query.trim());
  if (!needle) return sections;
  return sections
    .map((section) => ({
      ...section,
      lectures: section.lectures.filter((lecture) => normalize(lecture.title).includes(needle)),
    }))
    .filter((section) => section.lectures.length > 0);
}

export function isMediaLecture(lecture: Lecture): boolean {
  return lecture.kind === "video" || lecture.kind === "audio";
}

/** First media lecture whose duration is unknown and hasn't failed before. */
export function nextLectureWithoutDuration(
  entries: LectureEntry[],
  durations: Record<string, number>,
  failed: Set<string>,
): Lecture | null {
  const found = entries.find(
    ({ lecture }) => isMediaLecture(lecture) && durations[lecture.id] === undefined && !failed.has(lecture.id),
  );
  return found?.lecture ?? null;
}

export interface CourseStats {
  sections: number;
  lectures: number;
  done: number;
  /** Sum of the durations known so far, in seconds. */
  seconds: number;
  /** Media lectures whose duration hasn't been read yet. */
  unknownDurations: number;
}

export function courseStats(entries: LectureEntry[], progress: Progress): CourseStats {
  const completed = new Set(progress.completed);
  const sections = new Set(entries.map((entry) => entry.section.id));
  return entries.reduce<CourseStats>(
    (stats, { lecture }) => {
      const duration = progress.durations[lecture.id];
      return {
        ...stats,
        done: stats.done + (completed.has(lecture.id) ? 1 : 0),
        seconds: stats.seconds + (duration ?? 0),
        unknownDurations: stats.unknownDurations + (isMediaLecture(lecture) && duration === undefined ? 1 : 0),
      };
    },
    { sections: sections.size, lectures: entries.length, done: 0, seconds: 0, unknownDurations: 0 },
  );
}

export interface NoteEntry extends LectureEntry {
  note: string;
}

/** Lectures with a non-blank note, in study order. */
export function lecturesWithNotes(entries: LectureEntry[], notes: Record<string, string>): NoteEntry[] {
  return entries.flatMap((entry) => {
    const note = notes[entry.lecture.id];
    return note?.trim() ? [{ ...entry, note }] : [];
  });
}

/** Notes without the lecture's key once its text is erased, so empty notes aren't stored. */
export function withNote(notes: Record<string, string>, lectureId: string, text: string): Record<string, string> {
  if (text) return { ...notes, [lectureId]: text };
  const { [lectureId]: _removed, ...rest } = notes;
  return rest;
}

/** Share of a lecture already studied: 1 if completed, else the watched part of a media lecture. */
export function watchedFraction(lecture: Lecture, progress: Progress): number {
  if (progress.completed.includes(lecture.id)) return 1;
  const duration = progress.durations[lecture.id];
  const position = progress.positions[lecture.id];
  if (!isMediaLecture(lecture) || !duration || !position) return 0;
  return Math.min(1, position / duration);
}
