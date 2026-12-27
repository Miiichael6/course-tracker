import { Fragment } from "react";
import { slotZone, useSlotGame } from "../../../hooks/useSlotGame";
import { t } from "../../../i18n";
import type { WordBankExercise } from "../../../utils/review/exercises";
import ChipBank from "./ChipBank";
import ChipSlot from "./ChipSlot";
import type { GameProps } from "./gameProps";

export default function WordBankGame({ exercise, checked, onOutcome }: GameProps<WordBankExercise>) {
  const { segments, answers, distractors } = exercise;
  const { chips, labelOf } = useSlotGame(answers, distractors, checked, onOutcome);

  return (
    <div ref={chips.boardRef}>
      <p className="review-hint">
        {t("Arrastra cada palabra, o haz clic en ella y luego en su hueco.")}
        {distractors.length > 0 && ` ${t("Sobran algunas.")}`}
      </p>
      <p className="review-cloze">
        {segments.map((segment, index) => (
          <Fragment key={index}>
            {segment}
            {index < answers.length && (
              <ChipSlot
                zone={slotZone(index)}
                name={t("Hueco {n}", { n: index + 1 })}
                answer={answers[index]}
                chips={chips}
                labelOf={labelOf}
                checked={checked}
              />
            )}
          </Fragment>
        ))}
      </p>
      {!checked && <ChipBank chips={chips} labelOf={labelOf} />}
    </div>
  );
}
