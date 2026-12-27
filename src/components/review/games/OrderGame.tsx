import { useEffect, useState } from "react";
import { playSound } from "../../../audio/gameSounds";
import { useRowDrag } from "../../../hooks/useRowDrag";
import { t } from "../../../i18n";
import type { OrderExercise } from "../../../utils/review/exercises";
import { gradeParts } from "../../../utils/review/grading";
import { moveItem, shuffledIndexes } from "../../../utils/review/shuffle";
import Icon from "../../Icon";
import CodeLine from "../CodeLine";
import { markClass, type GameProps } from "./gameProps";

/** Steps or lines of code to put in order. Rows are named by their right position. */
export default function OrderGame({ exercise, checked, onOutcome }: GameProps<OrderExercise>) {
  const { items, language } = exercise;
  const [order, setOrder] = useState(() => shuffledIndexes(items.length));

  const move = (from: number, to: number) => setOrder((current) => moveItem(current, from, to));
  const { rowProps, positionOf, dragging } = useRowDrag(move, checked, playSound);

  const step = (from: number, to: number) => {
    playSound("drop");
    move(from, to);
  };

  useEffect(
    () => onOutcome(gradeParts(order.map((item, position) => item === position), true)),
    [order, onOutcome],
  );

  return (
    <>
      <p className="review-hint">{t("Arrastra las filas o usa las flechas.")}</p>
      <ol className={`review-order ${dragging ? "is-sorting" : ""}`}>
        {order.map((item, position) => (
          <li key={item}>
            <div {...rowProps(position)} className={`review-row ${markClass(checked, item === position)}`}>
              <span className="review-row__number">{positionOf(position) + 1}</span>
              <span className="review-row__text">
                {language ? <CodeLine source={items[item]} language={language} /> : items[item]}
              </span>
              {checked && item !== position && <span className="review-solution">{t("Va en el {n}", { n: item + 1 })}</span>}
              {!checked && (
                <span className="review-row__arrows">
                  <button
                    className="icon-button review-row__up"
                    aria-label={t('Subir "{item}"', { item: items[item] })}
                    disabled={position === 0}
                    onClick={() => step(position, position - 1)}
                  >
                    <Icon name="chevronDown" size={16} />
                  </button>
                  <button
                    className="icon-button"
                    aria-label={t('Bajar "{item}"', { item: items[item] })}
                    disabled={position === order.length - 1}
                    onClick={() => step(position, position + 1)}
                  >
                    <Icon name="chevronDown" size={16} />
                  </button>
                </span>
              )}
            </div>
          </li>
        ))}
      </ol>
    </>
  );
}
