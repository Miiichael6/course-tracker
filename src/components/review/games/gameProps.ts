import type { Outcome } from "../../../utils/review/grading";

/** What every minigame gets. It owns its answer and reports how it stands after each change. */
export interface GameProps<E> {
  exercise: E;
  /** The answer was checked: it can't change anymore and the solution shows. */
  checked: boolean;
  /** Must be stable between renders. */
  onOutcome: (outcome: Outcome) => void;
}

/** Class of a part of the answer once checked. */
export function markClass(checked: boolean, correct: boolean): string {
  if (!checked) return "";
  return correct ? "is-right" : "is-wrong";
}
