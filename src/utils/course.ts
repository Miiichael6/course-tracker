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

/**
 * Where to pick up after `lectureId`: that lecture if it isn't completed, else the next one not
 * completed after it, else that lecture again (the rest of the course is done).
 */
export function resumeEntry(entries: LectureEntry[], progress: Progress, lectureId: string): LectureEntry | null {
  const at = entries.findIndex((entry) => entry.lecture.id === lectureId);
  if (at < 0) return null;
  const completed = new Set(progress.completed);
  if (!completed.has(lectureId)) return entries[at];
  return entries.slice(at + 1).find((entry) => !completed.has(entry.lecture.id)) ?? entries[at];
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

/** Spanish words that name a lecture kind, so "texto" finds text lectures. */
const KIND_ALIASES: Record<string, string> = { texto: "text", documento: "pdf", pagina: "html", web: "html" };

/** Treats htm/html (and similar pairs) as one extension when filtering. */
function sameExtension(a: string, b: string): boolean {
  const canonical = (ext: string) => ({ htm: "html", jpeg: "jpg", markdown: "md" })[ext] ?? ext;
  return canonical(a) === canonical(b);
}

/**
 * Whether one search word matches the lecture: ".pdf" filters by extension only; any other
 * word matches the title, the extension ("pdf", "html", "mp4") or the kind ("video", "texto").
 */
function matchesTerm(lecture: Lecture, term: string): boolean {
  const ext = lecture.ext.toLowerCase();
  if (term.startsWith(".")) return sameExtension(ext, term.slice(1));
  return (
    normalize(lecture.title).includes(term) ||
    sameExtension(ext, term) ||
    lecture.kind === term ||
    lecture.kind === KIND_ALIASES[term]
  );
}

/**
 * Keeps the lectures matching every word of the query and, when given, the extension
 * filter; sections without matches are dropped.
 */
export function filterSections(sections: Section[], query: string, extension: string | null = null): Section[] {
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  if (terms.length === 0 && !extension) return sections;
  return sections
    .map((section) => ({
      ...section,
      lectures: section.lectures.filter(
        (lecture) =>
          (!extension || sameExtension(lecture.ext.toLowerCase(), extension)) &&
          terms.every((term) => matchesTerm(lecture, term)),
      ),
    }))
    .filter((section) => section.lectures.length > 0);
}

/** The course's lecture extensions (htm counted as html), most frequent first. */
export function lectureExtensions(sections: Section[]): string[] {
  const counts = new Map<string, number>();
  for (const section of sections) {
    for (const lecture of section.lectures) {
      const ext = lecture.ext.toLowerCase() === "htm" ? "html" : lecture.ext.toLowerCase();
      if (ext) counts.set(ext, (counts.get(ext) ?? 0) + 1);
    }
  }
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([ext]) => ext);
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
