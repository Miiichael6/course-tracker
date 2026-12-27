import { useEffect, useState } from "react";
import { playSound, type GameSound } from "../../audio/gameSounds";
import { t } from "../../i18n";
import type { Exercise } from "../../utils/review/exercises";
import { isPerfect, NOT_ANSWERED, verdictOf, type Outcome, type Verdict } from "../../utils/review/grading";
import Icon from "../Icon";
import CodeLine from "./CodeLine";
import GameBoard from "./GameBoard";

interface Props {
  exercise: Exercise;
  /** Called once checked, and again if the player's own grading changes it. Must be stable. */
  onResult: (id: string, outcome: Outcome) => void;
  onRetry: () => void;
  /** Left out on the last exercise. */
  onNext?: () => void;
  nextLabel?: string;
}

const CHECK_LABELS: Partial<Record<Exercise["kind"], () => string>> = {
  flashcards: () => t("Terminar"),
  explain: () => t("Comparar mi respuesta"),
};

function verdict(exercise: Exercise, outcome: Outcome): string {
  const { hits, total } = outcome;
  if (exercise.kind === "explain") return t("Mencionaste {hits} de {total} ideas", { hits, total });
  if (exercise.kind === "flashcards") return t("Recordaste {hits} de {total}", { hits, total });
  if (isPerfect(outcome)) return t("¡Correcto!");
  return hits > 0 ? t("Casi: {hits} de {total}", { hits, total }) : t("Todavía no");
}

const VERDICT_SOUNDS: Record<Verdict, GameSound> = { right: "right", partial: "almost", wrong: "wrong" };

function verdictSound(exercise: Exercise, outcome: Outcome): GameSound {
  // The player grades it after checking: there is no verdict yet.
  return exercise.kind === "explain" ? "flip" : VERDICT_SOUNDS[verdictOf(outcome)];
}

/** One exercise from its question to its result. Remount it (key) to start over. */
export default function ExerciseCard({ exercise, onResult, onRetry, onNext, nextLabel = t("Siguiente") }: Props) {
  const [outcome, setOutcome] = useState<Outcome>(NOT_ANSWERED);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (checked) onResult(exercise.id, outcome);
  }, [checked, outcome, exercise.id, onResult]);

  const check = () => {
    playSound(verdictSound(exercise, outcome));
    setChecked(true);
  };
  const leave = (action: () => void) => () => {
    playSound("next");
    action();
  };

  const perfect = isPerfect(outcome);
  const tone = perfect ? "is-right" : "is-wrong";

  return (
    <article className="review-card">
      <div className="review-card__body">
        <h3 className="review-card__prompt">{exercise.prompt}</h3>
        {/* In "find the bug" the code is the game itself. */}
        {exercise.code && exercise.kind !== "find-bug" && (
          <pre className="review-code-block">
            <CodeLine source={exercise.code.source} language={exercise.code.language} />
          </pre>
        )}
        <GameBoard exercise={exercise} checked={checked} onOutcome={setOutcome} />
      </div>

      <footer className={`review-card__footer ${checked ? tone : ""}`}>
        <div className="review-card__feedback" aria-live="polite">
          {checked && (
            <>
              <strong>
                {perfect && <Icon name="check" size={18} />}
                {verdict(exercise, outcome)}
              </strong>
              <span>{exercise.explanation}</span>
            </>
          )}
        </div>
        {checked ? (
          <>
            <button className="button button--ghost" onClick={leave(onRetry)}>
              {t("Reintentar")}
            </button>
            {onNext && (
              <button className="button" onClick={leave(onNext)} autoFocus>
                {nextLabel}
              </button>
            )}
          </>
        ) : (
          <button className="button" disabled={!outcome.ready} onClick={check}>
            {CHECK_LABELS[exercise.kind]?.() ?? t("Comprobar")}
          </button>
        )}
      </footer>
    </article>
  );
}
