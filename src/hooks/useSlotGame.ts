import { useEffect, useState } from "react";
import { gradeParts, type Outcome } from "../utils/review/grading";
import { chipsIn } from "../utils/review/placement";
import { shuffled } from "../utils/review/shuffle";
import { useChipPlacement } from "./useChipPlacement";

export const slotZone = (index: number) => `slot-${index}`;

/**
 * A game of filling slots with one chip each: `answers[i]` goes in slot i, and `extras` are chips
 * that go nowhere. Chips have their own ids, since the same text can appear twice.
 */
export function useSlotGame(answers: string[], extras: string[], checked: boolean, onOutcome: (outcome: Outcome) => void) {
  const [labels] = useState(
    () => new Map(shuffled([...answers, ...extras].map((label, index): [string, string] => [`chip-${index}`, label]))),
  );
  const labelOf = (id: string) => labels.get(id) ?? "";
  const chips = useChipPlacement([...labels.keys()], { onePerZone: true, disabled: checked });
  const { placement } = chips;

  useEffect(() => {
    const placed = answers.map((_, index): string | undefined => chipsIn(placement, slotZone(index))[0]);
    const marks = placed.map((id, index) => id !== undefined && labels.get(id) === answers[index]);
    onOutcome(gradeParts(marks, placed.every((id) => id !== undefined)));
    // The exercise doesn't change while it's mounted, so its answers don't need to be watched.
  }, [placement, labels, onOutcome]);

  return { chips, labelOf };
}
