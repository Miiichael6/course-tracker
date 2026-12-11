import type { Progress, Section } from "../types";
import { formatLength } from "./format";

const SECONDS_PER_MINUTE = 60;

/** What is left of a section: lectures not completed and the time still to watch of those. */
export interface SectionRemaining {
  lectures: number;
  /** Only lectures with a known duration add up here (documents have none). */
  seconds: number;
}

export function sectionRemaining(section: Section, progress: Progress): SectionRemaining {
  const completed = new Set(progress.completed);
  return section.lectures.reduce<SectionRemaining>(
    (left, lecture) => {
      if (completed.has(lecture.id)) return left;
      const duration = progress.durations[lecture.id] ?? 0;
      const watched = Math.min(duration, progress.positions[lecture.id] ?? 0);
      return { lectures: left.lectures + 1, seconds: left.seconds + duration - watched };
    },
    { lectures: 0, seconds: 0 },
  );
}

/** "Te faltan 12 min para terminar la sección", in lectures when the time isn't known. */
export function remainingLabel({ lectures, seconds }: SectionRemaining): string {
  if (lectures === 0) return "Sección terminada";
  if (seconds >= SECONDS_PER_MINUTE) return `Te faltan ${formatLength(seconds)} para terminar la sección`;
  return lectures === 1
    ? "Te falta 1 clase para terminar la sección"
    : `Te faltan ${lectures} clases para terminar la sección`;
}
