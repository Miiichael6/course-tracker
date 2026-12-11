import type { DateKey } from "./localDate";
import type { LectureEntry } from "./course";

/** Shares of the course that are celebrated when reached; 100 is the course finished. */
export const COURSE_THRESHOLDS = [25, 50, 75, 100] as const;
export type CourseThreshold = (typeof COURSE_THRESHOLDS)[number];

export type Milestone =
  | { kind: "course"; key: string; percent: CourseThreshold }
  | { kind: "section"; key: string; title: string }
  | { kind: "goal"; key: string };

/** What a milestone is measured against: the course's completed lectures and today's goal. */
export interface MilestoneSnapshot {
  completed: ReadonlySet<string>;
  goalMet: boolean;
}

const GOAL_KEY_PREFIX = "goal:";
const goalKey = (date: DateKey) => `${GOAL_KEY_PREFIX}${date}`;

function completedShare(entries: LectureEntry[], completed: ReadonlySet<string>): number {
  if (entries.length === 0) return 0;
  return (entries.filter((entry) => completed.has(entry.lecture.id)).length / entries.length) * 100;
}

/** Sections in study order, each with its lectures. */
function sectionsOf(entries: LectureEntry[]): Map<string, LectureEntry[]> {
  const sections = new Map<string, LectureEntry[]>();
  for (const entry of entries) sections.set(entry.section.id, [...(sections.get(entry.section.id) ?? []), entry]);
  return sections;
}

const isSectionDone = (lectures: LectureEntry[], completed: ReadonlySet<string>) =>
  lectures.every((entry) => completed.has(entry.lecture.id));

function courseMilestones(courseId: string, before: number, after: number): Milestone[] {
  return COURSE_THRESHOLDS.filter((threshold) => before < threshold && after >= threshold)
    .reverse()
    .map((percent) => ({ kind: "course", key: `course:${courseId}:${percent}`, percent }));
}

function sectionMilestones(courseId: string, entries: LectureEntry[], before: MilestoneSnapshot, after: MilestoneSnapshot) {
  return [...sectionsOf(entries).values()]
    .filter((lectures) => isSectionDone(lectures, after.completed) && !isSectionDone(lectures, before.completed))
    .map<Milestone>(([first]) => ({
      kind: "section",
      key: `section:${courseId}:${first.section.id}`,
      title: first.section.title,
    }));
}

/**
 * Milestones reached going from `before` to `after` that weren't celebrated yet, the most important
 * first: the course finished, a section completed, 75/50/25 % of the course, today's goal met.
 * Only crossings count, so progress the course already had celebrates nothing.
 */
export function detectMilestones(
  courseId: string,
  entries: LectureEntry[],
  before: MilestoneSnapshot,
  after: MilestoneSnapshot,
  celebrated: ReadonlySet<string>,
  today: DateKey,
): Milestone[] {
  const course = courseMilestones(
    courseId,
    completedShare(entries, before.completed),
    completedShare(entries, after.completed),
  );
  const finished = course.filter((milestone) => milestone.kind === "course" && milestone.percent === 100);
  const partial = course.filter((milestone) => !finished.includes(milestone));
  const goal: Milestone[] = !before.goalMet && after.goalMet ? [{ kind: "goal", key: goalKey(today) }] : [];
  return [...finished, ...sectionMilestones(courseId, entries, before, after), ...partial, ...goal].filter(
    (milestone) => !celebrated.has(milestone.key),
  );
}

/** Celebrated keys plus `added`, dropping the goal of past days (each day's goal is celebrated once). */
export function withCelebrated(celebrated: Iterable<string>, added: Milestone[], today: DateKey): string[] {
  const keys = new Set([...celebrated, ...added.map((milestone) => milestone.key)]);
  return [...keys].filter((key) => !key.startsWith(GOAL_KEY_PREFIX) || key === goalKey(today));
}
