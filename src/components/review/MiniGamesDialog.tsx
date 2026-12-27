import { useCallback, useState } from "react";
import { useExerciseRun } from "../../hooks/useExerciseRun";
import { t } from "../../i18n";
import { isPerfect, type Outcome } from "../../utils/review/grading";
import { SAMPLE_EXERCISES } from "../../utils/review/sampleExercises";
import ExerciseCard from "./ExerciseCard";
import ExerciseList from "./ExerciseList";
import ReviewDialog from "./ReviewDialog";
import SoundToggle from "./SoundToggle";

const GROUPS = [{ exercises: SAMPLE_EXERCISES }];

/** Every minigame with made-up questions, to try them in development. */
export default function MiniGamesDialog({ onClose }: { onClose: () => void }) {
  const { current, setCurrent, attempt, checked, markChecked, retry } = useExerciseRun();
  const [results, setResults] = useState<Record<string, Outcome>>({});
  const saveResult = useCallback(
    (id: string, outcome: Outcome) => {
      setResults((previous) => ({ ...previous, [id]: outcome }));
      markChecked();
    },
    [markChecked],
  );
  const exercise = SAMPLE_EXERCISES[current];
  const isLast = current === SAMPLE_EXERCISES.length - 1;
  const solved = Object.values(results).filter(isPerfect).length;

  return (
    <ReviewDialog
      title={t("Minijuegos de repaso")}
      status={t("{solved} de {total} resueltas", { solved, total: SAMPLE_EXERCISES.length })}
      actions={<SoundToggle />}
      onClose={onClose}
    >
      <ExerciseList
        label={t("Minijuegos")}
        groups={GROUPS}
        currentId={exercise.id}
        results={results}
        checked={checked}
        onSelect={(id) => setCurrent(SAMPLE_EXERCISES.findIndex((sample) => sample.id === id))}
      />
      <ExerciseCard
        key={`${exercise.id}-${attempt}`}
        exercise={exercise}
        onResult={saveResult}
        onRetry={retry}
        onNext={isLast ? undefined : () => setCurrent(current + 1)}
      />
    </ReviewDialog>
  );
}
