import type { Course, Lecture, Section } from "../types";
import { neighbors, type LectureEntry } from "./course.ts";

/**
 * Subjects of a "ciclo": a course whose sections are weeks ("Semana 1/", "Semana 2/"...) and
 * whose lectures belong to several subjects ("Comunicación semana 1", "Matemáticas semana 1"...).
 */

/** Id the scanner gives the loose lectures at the top of the course folder. */
const ROOT_SECTION_ID = "__root__";
/**
 * Share of the lectures whose detected subject recurs in two or more sections needed to trust
 * the detection. A normal course may repeat a title like "Introducción", but not in most lectures.
 */
const MIN_RECURRING_SHARE = 0.5;
const MIN_SECTIONS_PER_SUBJECT = 2;

const LETTER_OR_DIGIT = "[\\p{L}\\p{N}]";
/** "semana 1", "Sem. 2", "S03", "Clase 2", "sesión 4", "parte 1"... anywhere in the name. */
const NUMBERED_MARKER = new RegExp(
  `(?<!${LETTER_OR_DIGIT})(?:semana|sem|week|clase|class|sesi[oó]n|session|parte|part|unidad|unit|s)\\s*[.#°º-]?\\s*\\d+(?!${LETTER_OR_DIGIT})`,
  "giu",
);
/** A number on its own ("1", "03"), not part of a word like "2D". */
const LONE_NUMBER = new RegExp(`(?<!${LETTER_OR_DIGIT})\\d+(?!${LETTER_OR_DIGIT})`, "gu");
/** The length of a recording left in the name: "00m00s", "1h27m29s". One unit alone ("5S") is not one. */
const DURATION = new RegExp(`(?<!${LETTER_OR_DIGIT})(?:\\d+[hms]){2,}(?!${LETTER_OR_DIGIT})`, "giu");
/** Words that don't tell two subjects apart: "Técnicas para los Negocios" = "Técnicas para Negocios". */
const FILLER_WORDS = new Set(["de", "del", "el", "la", "las", "los", "en", "para", "por"]);
/** How many subject colors there are (.subject-dot in player.css). */
export const SUBJECT_COLORS = 8;
const SEPARATORS = /[\s_\-–—.,:;()[\]#]+/g;

export interface SubjectCount {
  name: string;
  lectures: number;
}

export interface CourseSubjects {
  /** Subject of each lecture that has one, by lecture id. */
  byLecture: Map<string, string>;
  /** Every subject in order of first appearance, with how many lectures it has. */
  list: SubjectCount[];
  /** Color slot of each subject, by name. */
  colors: Map<string, number>;
}

/** Manual subjects by lecture id: a name, or "" for a lecture with no subject. */
export type SubjectOverrides = Record<string, string>;

/**
 * Key to group names regardless of accents, case, spacing, filler words and a final "s":
 * "Sistema Gestion de datos" = "Sistemas de Gestión de Datos".
 */
export function normalizeSubject(name: string): string {
  const words = name.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim().split(/\s+/);
  const telling = words.filter((word) => !FILLER_WORDS.has(word));
  return (telling.length > 0 ? telling : words)
    .map((word) => (word.length > 3 ? word.replace(/s$/, "") : word))
    .join(" ");
}

/** "Comunicación semana 1" → "Comunicación"; null when nothing is left ("Semana 1"). */
export function subjectFromName(raw: string): string | null {
  const name = raw
    .replace(DURATION, " ")
    .replace(NUMBERED_MARKER, " ")
    .replace(LONE_NUMBER, " ")
    .replace(SEPARATORS, " ")
    .trim();
  return name === "" ? null : name.charAt(0).toUpperCase() + name.slice(1);
}

/** The folder between the section and the file ("Semana 1/Matemáticas/clase.mp4" → "Matemáticas"). */
function subjectFolder(lecture: Lecture, section: Section): string | null {
  const prefix = section.id === ROOT_SECTION_ID ? "" : `${section.id}/`;
  if (!lecture.id.startsWith(prefix)) return null;
  const parts = lecture.id.slice(prefix.length).split("/");
  return parts.length > 1 ? subjectFromName(parts[0]) : null;
}

/** The lecture's subject, from its subfolder inside the section or else from its title. */
export function detectSubject(lecture: Lecture, section: Section): string | null {
  return subjectFolder(lecture, section) ?? subjectFromName(lecture.title);
}

/** Whether most lectures have a subject that shows up in two or more sections. */
function detectionIsTrusted(course: Course, detected: Map<string, string>): boolean {
  const sectionsByKey = new Map<string, Set<string>>();
  for (const section of course.sections) {
    for (const lecture of section.lectures) {
      const subject = detected.get(lecture.id);
      if (!subject) continue;
      const key = normalizeSubject(subject);
      sectionsByKey.set(key, (sectionsByKey.get(key) ?? new Set()).add(section.id));
    }
  }
  const total = course.sections.reduce((sum, section) => sum + section.lectures.length, 0);
  const recurring = [...detected.values()].filter(
    (subject) => (sectionsByKey.get(normalizeSubject(subject))?.size ?? 0) >= MIN_SECTIONS_PER_SUBJECT,
  ).length;
  return total > 0 && recurring / total >= MIN_RECURRING_SHARE;
}

/** For each key, the spelling used most (the first one on a tie). */
function preferredSpellings(names: string[]): Map<string, string> {
  const counts = new Map<string, Map<string, number>>();
  for (const name of names) {
    const key = normalizeSubject(name);
    const spellings = counts.get(key) ?? new Map<string, number>();
    spellings.set(name, (spellings.get(name) ?? 0) + 1);
    counts.set(key, spellings);
  }
  const preferred = new Map<string, string>();
  for (const [key, spellings] of counts) {
    const [best] = [...spellings].reduce((top, entry) => (entry[1] > top[1] ? entry : top));
    preferred.set(key, best);
  }
  return preferred;
}

/**
 * Subject of every lecture: the manual one if set, else the detected one, but only when the
 * detection looks like a "ciclo". A normal course gets no subjects unless the user sets them.
 */
export function courseSubjects(course: Course, overrides: SubjectOverrides): CourseSubjects {
  const detected = new Map<string, string>();
  for (const section of course.sections) {
    for (const lecture of section.lectures) {
      const subject = detectSubject(lecture, section);
      if (subject) detected.set(lecture.id, subject);
    }
  }
  const trusted = detectionIsTrusted(course, detected);

  const chosen: [string, string][] = [];
  for (const section of course.sections) {
    for (const lecture of section.lectures) {
      const manual = overrides[lecture.id];
      const subject = manual !== undefined ? manual.trim() : trusted ? detected.get(lecture.id) : undefined;
      if (subject) chosen.push([lecture.id, subject]);
    }
  }

  const spellings = preferredSpellings(chosen.map(([, subject]) => subject));
  const byLecture = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const [lectureId, subject] of chosen) {
    const name = spellings.get(normalizeSubject(subject))!;
    byLecture.set(lectureId, name);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  return {
    byLecture,
    list: [...counts].map(([name, lectures]) => ({ name, lectures })),
    colors: subjectColors([...counts.keys()]),
  };
}

/**
 * A color slot per subject. The name picks it, so a subject keeps its color when others come and
 * go; if another subject already took it, the next free one. They only repeat past SUBJECT_COLORS.
 */
export function subjectColors(names: string[]): Map<string, number> {
  const colors = new Map<string, number>();
  let taken = new Set<number>();
  for (const name of names) {
    if (taken.size === SUBJECT_COLORS) taken = new Set();
    let slot = [...normalizeSubject(name)].reduce((hash, char) => (hash * 31 + char.codePointAt(0)!) >>> 0, 0) % SUBJECT_COLORS;
    while (taken.has(slot)) slot = (slot + 1) % SUBJECT_COLORS;
    taken.add(slot);
    colors.set(name, slot);
  }
  return colors;
}

/** Overrides with these lectures set to `subject` ("" = no subject), or back to the detection when null. */
export function withSubject(overrides: SubjectOverrides, lectureIds: string[], subject: string | null): SubjectOverrides {
  const next = { ...overrides };
  for (const id of lectureIds) {
    if (subject === null) delete next[id];
    else next[id] = subject.trim();
  }
  return next;
}

/** Keeps the lectures of the selected subjects and drops the sections left empty; no selection keeps all. */
export function filterBySubjects(sections: Section[], subjectOf: Map<string, string>, selected: string[]): Section[] {
  if (selected.length === 0) return sections;
  return sections
    .map((section) => ({
      ...section,
      lectures: section.lectures.filter((lecture) => isSelected(lecture, subjectOf, selected)),
    }))
    .filter((section) => section.lectures.length > 0);
}

function isSelected(lecture: Lecture, subjectOf: Map<string, string>, selected: string[]): boolean {
  const subject = subjectOf.get(lecture.id);
  return subject !== undefined && selected.includes(subject);
}

/**
 * Previous and next lecture within the selected subjects, across sections. The lecture itself may
 * belong to another subject: its place in the course decides what surrounds it.
 */
export function neighborsInSubjects(
  entries: LectureEntry[],
  lectureId: string,
  subjectOf: Map<string, string>,
  selected: string[],
) {
  if (selected.length === 0) return neighbors(entries, lectureId);
  const reachable = entries.filter(
    ({ lecture }) => lecture.id === lectureId || isSelected(lecture, subjectOf, selected),
  );
  return neighbors(reachable, lectureId);
}

/** How many lectures of each subject are completed, by subject name. */
export function completedBySubject(subjectOf: Map<string, string>, completed: Set<string>): Map<string, number> {
  const counts = new Map<string, number>();
  for (const [lectureId, subject] of subjectOf) {
    if (completed.has(lectureId)) counts.set(subject, (counts.get(subject) ?? 0) + 1);
  }
  return counts;
}

/** The saved names that are still subjects of the course, as it spells them now. */
export function knownSubjects(names: string[], list: SubjectCount[]): string[] {
  const keys = new Set(names.map(normalizeSubject));
  return list.map(({ name }) => name).filter((name) => keys.has(normalizeSubject(name)));
}
