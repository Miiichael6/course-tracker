import { useEffect, useState } from "react";
import { playSound } from "../../../audio/gameSounds";
import { t } from "../../../i18n";
import type { ChoiceExercise } from "../../../utils/review/exercises";
import { gradeChoice } from "../../../utils/review/grading";
import { shuffledIndexes } from "../../../utils/review/shuffle";
import Icon from "../../Icon";
import type { GameProps } from "./gameProps";

export default function ChoiceGame({ exercise, checked, onOutcome }: GameProps<ChoiceExercise>) {
  const many = exercise.correct.length > 1;
  const [order] = useState(() => shuffledIndexes(exercise.options.length));
  const [selected, setSelected] = useState<number[]>([]);

  useEffect(() => onOutcome(gradeChoice(selected, exercise.correct)), [selected, exercise, onOutcome]);

  const press = (index: number) => {
    playSound(many && selected.includes(index) ? "deselect" : "select");
    if (!many) setSelected([index]);
    else setSelected((current) => (current.includes(index) ? current.filter((i) => i !== index) : [...current, index]));
  };

  const optionClass = (index: number) => {
    const picked = selected.includes(index);
    if (!checked) return picked ? "is-selected" : "";
    if (exercise.correct.includes(index)) return picked ? "is-right" : "is-missed";
    return picked ? "is-wrong" : "";
  };

  return (
    <>
      {many && <p className="review-hint">{t("Marca todas las que correspondan.")}</p>}
      <div className="review-options" role="group" aria-label={exercise.prompt}>
        {order.map((index) => {
          const state = optionClass(index);
          return (
            <button
              key={index}
              aria-pressed={selected.includes(index)}
              className={`review-option ${many ? "review-option--many" : ""} ${state}`}
              disabled={checked}
              onClick={() => press(index)}
            >
              <span className="review-option__mark">
                {state !== "" && <Icon name={state === "is-wrong" ? "close" : "check"} size={13} />}
              </span>
              <span>{exercise.options[index]}</span>
              {state === "is-missed" && <span className="review-solution">{t("Era correcta")}</span>}
            </button>
          );
        })}
      </div>
    </>
  );
}
