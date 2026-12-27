import { useEffect, useState } from "react";
import { useChipPlacement } from "../../../hooks/useChipPlacement";
import { t } from "../../../i18n";
import type { CategorizeExercise } from "../../../utils/review/exercises";
import { gradeParts } from "../../../utils/review/grading";
import { chipsIn } from "../../../utils/review/placement";
import { shuffled } from "../../../utils/review/shuffle";
import Chip from "./Chip";
import ChipBank from "./ChipBank";
import { markClass, type GameProps } from "./gameProps";

/** Chips are named by their own text and groups by theirs. */
export default function CategorizeGame({ exercise, checked, onOutcome }: GameProps<CategorizeExercise>) {
  const { groups } = exercise;
  const [groupOf] = useState(() => new Map(groups.flatMap(({ name, items }) => items.map((item): [string, string] => [item, name]))));
  const [items] = useState(() => shuffled([...groupOf.keys()]));
  const chips = useChipPlacement(items, { onePerZone: false, disabled: checked });
  const { placement } = chips;

  useEffect(() => {
    const marks = items.map((item) => placement[item] === groupOf.get(item));
    onOutcome(gradeParts(marks, chipsIn(placement, null).length === 0));
  }, [placement, items, groupOf, onOutcome]);

  return (
    <div ref={chips.boardRef}>
      <p className="review-hint">{t("Arrastra cada ficha a su grupo, o haz clic en ella y luego en el grupo.")}</p>
      <div className="review-groups">
        {groups.map(({ name }) => (
          <section
            key={name}
            className={`review-group ${chips.over === name ? "is-over" : ""} ${chips.selected !== null ? "is-waiting" : ""}`}
            data-drop-zone={name}
            data-flip-box={name}
            onClick={() => chips.pressZone(name)}
          >
            {/* Its click reaches the group; being a button lets the keyboard choose it too. */}
            <button className="review-group__name" disabled={checked}>
              {name}
            </button>
            {chipsIn(placement, name).map((item) => {
              const correct = groupOf.get(item) === name;
              return (
                <span className="review-group__item" key={item}>
                  <Chip id={item} label={item} chips={chips} disabled={checked} className={markClass(checked, correct)} />
                  {checked && !correct && <span className="review-solution">{t("Va en {place}", { place: groupOf.get(item) ?? "" })}</span>}
                </span>
              );
            })}
          </section>
        ))}
      </div>
      {!checked && <ChipBank chips={chips} labelOf={(item) => item} />}
    </div>
  );
}
