import { useEffect, useState } from "react";
import { playSound } from "../../../audio/gameSounds";
import { t } from "../../../i18n";
import type { FlashcardsExercise } from "../../../utils/review/exercises";
import { gradeParts } from "../../../utils/review/grading";
import Icon from "../../Icon";
import type { GameProps } from "./gameProps";

/** One card at a time: think, flip it, and say honestly whether you knew it. */
export default function FlashcardsGame({ exercise, onOutcome }: GameProps<FlashcardsExercise>) {
  const { cards } = exercise;
  /** One answer per card seen. */
  const [known, setKnown] = useState<boolean[]>([]);
  const [flipped, setFlipped] = useState(false);
  const finished = known.length === cards.length;

  useEffect(() => onOutcome(gradeParts(known, finished)), [known, finished, onOutcome]);

  const flip = () => {
    playSound("flip");
    setFlipped(!flipped);
  };

  const answer = (knewIt: boolean) => {
    playSound(knewIt ? "drop" : "back");
    setKnown([...known, knewIt]);
    setFlipped(false);
  };

  if (finished) {
    return (
      <ul className="review-recap">
        {cards.map((card, index) => (
          <li key={card.front} className={known[index] ? "is-right" : "is-wrong"}>
            <Icon name={known[index] ? "check" : "close"} size={16} />
            <span>
              <strong>{card.front}</strong>
              {card.back}
            </span>
          </li>
        ))}
      </ul>
    );
  }

  const card = cards[known.length];
  return (
    <div className="review-flashcards">
      <p className="review-hint">
        {t("Tarjeta {n} de {total}", { n: known.length + 1, total: cards.length })}
      </p>
      {/* Keyed so the next card comes in on its front instead of flipping back with its answer in view. */}
      <button
        key={known.length}
        className={`review-flashcard ${flipped ? "is-flipped" : ""}`}
        onClick={flip}
      >
        <span className="review-flashcard__inner">
          <span className="review-flashcard__face" aria-hidden={flipped}>
            {card.front}
            <small>{t("Haz clic para voltearla")}</small>
          </span>
          <span className="review-flashcard__face review-flashcard__face--back" aria-hidden={!flipped}>
            {card.back}
          </span>
        </span>
      </button>
      <div className={`review-flashcards__actions ${flipped ? "" : "is-hidden"}`}>
        <button className="button button--ghost" onClick={() => answer(false)}>
          {t("No la recordaba")}
        </button>
        <button className="button" onClick={() => answer(true)}>
          {t("La sabía")}
        </button>
      </div>
    </div>
  );
}
