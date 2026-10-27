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
export function initialLectureId(entries: LectureEntry[], progress: Progress): string | null {
  const ids = entries.map((entry) => entry.lecture.id);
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
