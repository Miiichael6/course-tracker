import { useCallback, useMemo } from "react";
import { useExerciseRun } from "../../hooks/useExerciseRun";
import { t } from "../../i18n";
import type { Lecture } from "../../types";
import { isPerfect, type Outcome } from "../../utils/review/grading";
import { quizState, type CourseQuizzes } from "../../utils/review/quiz";
import ExerciseCard from "./ExerciseCard";
import ExerciseList from "./ExerciseList";
import QuizSummary, { type PlayedQuiz, type SkippedLecture } from "./QuizSummary";
import ReviewDialog from "./ReviewDialog";
import SoundToggle from "./SoundToggle";

interface Props {
  /** One lecture, or a session with the quizzes of several in a row. At least one has a quiz. */
  lectures: Lecture[];
  quizzes: CourseQuizzes;
  /** Must be stable. */
  onResult: (exerciseId: string, outcome: Outcome) => void;
  onClearResults: (lectureIds: string[]) => void;
  onClose: () => void;
}

/** Plays the quizzes of the lectures one after another, from where they were left, and sums them up at the end. */
export default function QuizPlayerDialog({ lectures, quizzes, onResult, onClearResults, onClose }: Props) {
  const { played, skipped, results } = useMemo(() => {
    const played: PlayedQuiz[] = [];
    const skipped: SkippedLecture[] = [];
    const results: Record<string, Outcome> = {};
    for (const lecture of lectures) {
      const state = quizState(lecture, quizzes);
      if (state.status === "ready") {
        played.push({ lecture, exercises: state.exercises });
        Object.assign(results, state.results);
      } else skipped.push({ lecture, state });
    }
    return { played, skipped, results };
  }, [lectures, quizzes]);
  const exercises = useMemo(() => played.flatMap((quiz) => quiz.exercises), [played]);
  const firstPending = exercises.findIndex(({ id }) => !results[id]);
  // With every question answered it opens on the summary.
  const { current, setCurrent, attempt, checked, markChecked, retry, restart } = useExerciseRun(
    firstPending === -1 ? exercises.length : firstPending,
  );
  const saveResult = useCallback(
    (id: string, outcome: Outcome) => {
      onResult(id, outcome);
      markChecked();
    },
    [onResult, markChecked],
  );
  const startOver = () => {
    onClearResults(played.map(({ lecture }) => lecture.id));
    restart();
  };

  const isSession = lectures.length > 1;
  // One step past the last question is the summary.
  const exercise = current < exercises.length ? exercises[current] : null;
  const solved = Object.values(results).filter(isPerfect).length;

  return (
    <ReviewDialog
      title={isSession ? t("Sesión de quiz") : t("Quiz: {title}", { title: lectures[0].title })}
      status={t("{solved} de {total} resueltas", { solved, total: exercises.length })}
      actions={<SoundToggle />}
      onClose={onClose}
    >
      <ExerciseList
        label={t("Preguntas")}
        groups={played.map((quiz) => ({ title: isSession ? quiz.lecture.title : undefined, exercises: quiz.exercises }))}
        currentId={exercise?.id ?? null}
        results={results}
        checked={checked}
        onSelect={(id) => setCurrent(exercises.findIndex((one) => one.id === id))}
      />
      {exercise ? (
        <ExerciseCard
          key={`${exercise.id}-${attempt}`}
          exercise={exercise}
          onResult={saveResult}
          onRetry={retry}
          onNext={() => setCurrent(current + 1)}
          nextLabel={current === exercises.length - 1 ? t("Ver resultado") : undefined}
        />
      ) : (
        <QuizSummary played={played} skipped={skipped} results={results} onRestart={startOver} />
      )}
    </ReviewDialog>
  );
}
