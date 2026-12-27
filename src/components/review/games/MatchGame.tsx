import { slotZone, useSlotGame } from "../../../hooks/useSlotGame";
import { t } from "../../../i18n";
import type { MatchExercise } from "../../../utils/review/exercises";
import ChipBank from "./ChipBank";
import ChipSlot from "./ChipSlot";
import type { GameProps } from "./gameProps";

export default function MatchGame({ exercise, checked, onOutcome }: GameProps<MatchExercise>) {
  const { pairs } = exercise;
  const definitions = pairs.map((pair) => pair.definition);
  const { chips, labelOf } = useSlotGame(definitions, [], checked, onOutcome);

  return (
    <div ref={chips.boardRef}>
      <p className="review-hint">{t("Arrastra cada definición a su concepto, o haz clic en ella y luego en el espacio.")}</p>
      <dl className="review-pairs">
        {pairs.map((pair, index) => (
          <div className="review-pair" key={pair.term}>
            <dt>{pair.term}</dt>
            <dd>
              <ChipSlot
                zone={slotZone(index)}
                name={t("Definición de {term}", { term: pair.term })}
                placeholder={t("Suelta aquí su definición")}
                answer={pair.definition}
                chips={chips}
                labelOf={labelOf}
                checked={checked}
              />
            </dd>
          </div>
        ))}
      </dl>
      {!checked && <ChipBank chips={chips} labelOf={labelOf} />}
    </div>
  );
}
