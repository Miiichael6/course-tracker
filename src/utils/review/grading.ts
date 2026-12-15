/** Result of an answer so far. */
export interface Outcome {
  /** There is enough of an answer to check it. */
  ready: boolean;
  hits: number;
  total: number;
}

export const NOT_ANSWERED: Outcome = { ready: false, hits: 0, total: 0 };

export function isPerfect(outcome: Outcome): boolean {
  return outcome.total > 0 && outcome.hits === outcome.total;
}

export type Verdict = "right" | "partial" | "wrong";

export function verdictOf(outcome: Outcome): Verdict {
  if (isPerfect(outcome)) return "right";
  return outcome.hits > 0 ? "partial" : "wrong";
}

/** One mark per part (gap, pair, line…); `ready` once every part has an answer. */
export function gradeParts(marks: boolean[], ready: boolean): Outcome {
  return { ready, hits: marks.filter(Boolean).length, total: marks.length };
}

/** Wrong picks cancel right ones, so marking everything doesn't score. */
export function gradeChoice(selected: number[], correct: number[]): Outcome {
  const right = selected.filter((index) => correct.includes(index)).length;
  const wrong = selected.length - right;
  return { ready: selected.length > 0, hits: Math.max(0, right - wrong), total: correct.length };
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase();
}

/** Case, accents and extra spaces don't count as mistakes. */
export function matchesTyped(typed: string, accepted: string[]): boolean {
  const answer = normalize(typed);
  return accepted.some((option) => normalize(option) === answer);
}
