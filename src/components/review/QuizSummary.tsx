import type { Lecture } from "../../types";
import type { Exercise } from "../../utils/review/exercises";
import { isPerfect, type Outcome } from "../../utils/review/grading";
import { missingQuizReason, type QuizState } from "../../utils/review/quiz";
import { useCloseDialog } from "./closeDialog";

export interface PlayedQuiz {
  lecture: Lecture;
  exercises: Exercise[];
}

export interface SkippedLecture {
  lecture: Lecture;
  state: Exclude<QuizState, { status: "ready" }>;
}

interface Props {
  played: PlayedQuiz[];
  skipped: SkippedLecture[];
  results: Record<string, Outcome>;
  onRestart: () => void;
}

function score(exercises: Exercise[], results: Record<string, Outcome>): string {
  const answered = exercises.filter(({ id }) => results[id]);
  const solved = answered.filter(({ id }) => isPerfect(results[id])).length;
  const unanswered = exercises.length - answered.length;
  return `${solved} de ${exercises.length} resueltas${unanswered > 0 ? ` · ${unanswered} sin responder` : ""}`;
}

/** How each video's quiz went, and why the others had none. */
export default function QuizSummary({ played, skipped, results, onRestart }: Props) {
  const close = useCloseDialog();
  return (
    <section className="review-card">
      <div className="review-card__body">
        <h3 className="review-card__prompt">Resultado</h3>
        <dl className="quiz-results">
          {played.map(({ lecture, exercises }) => (
            <div key={lecture.id}>
              <dt>{lecture.title}</dt>
              <dd>{score(exercises, results)}</dd>
            </div>
          ))}
        </dl>
        {skipped.length > 0 && (
          <>
            <h4 className="quiz-results__heading">Videos sin quiz</h4>
            <dl className="quiz-results quiz-results--skipped">
              {skipped.map(({ lecture, state }) => (
                <div key={lecture.id}>
                  <dt>{lecture.title}</dt>
                  <dd>{missingQuizReason(state)}</dd>
                </div>
              ))}
            </dl>
          </>
        )}
      </div>
      <footer className="review-card__footer">
        <button className="button button--ghost" onClick={onRestart}>
          Empezar de nuevo
        </button>
        <button className="button" onClick={close} autoFocus>
          Terminar
        </button>
      </footer>
    </section>
  );
}
