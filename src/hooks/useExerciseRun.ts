import { useCallback, useState } from "react";

/** Going through a list of exercises: which one is on screen, and whether it has been checked. */
export function useExerciseRun(initial = 0) {
  const [current, setCurrentIndex] = useState(initial);
  /** Changes on each retry, to start the exercise from scratch. */
  const [attempt, setAttempt] = useState(0);
  /** The exercise on screen has been checked; unlike its result, this is forgotten on leaving it. */
  const [checked, setChecked] = useState(false);

  const markChecked = useCallback(() => setChecked(true), []);
  const setCurrent = (index: number) => {
    // Choosing the one already on screen leaves it as it is.
    if (index === current) return;
    setCurrentIndex(index);
    setChecked(false);
  };
  const retry = useCallback(() => {
    setAttempt((count) => count + 1);
    setChecked(false);
  }, []);
  const restart = useCallback(() => {
    setCurrentIndex(0);
    retry();
  }, [retry]);

  return { current, setCurrent, attempt, checked, markChecked, retry, restart };
}
