import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { t } from "../i18n";
import type { Outcome } from "../utils/review/grading";
import type { CourseQuizzes } from "../utils/review/quiz";

/** The course's quizzes, saved on disk. */
export function useQuizzes(courseId: string) {
  const [quizzes, setQuizzes] = useState<CourseQuizzes>({});
  const [error, setError] = useState<string | null>(null);
  /** Null until they load: saving before would overwrite what's on disk. */
  const latest = useRef<CourseQuizzes | null>(null);

  useEffect(() => {
    let active = true;
    latest.current = null;
    api
      .getQuizzes(courseId)
      .then((loaded) => {
        if (!active) return;
        latest.current = loaded;
        setQuizzes(loaded);
      })
      .catch((e) => active && setError(String(e)));
    return () => {
      active = false;
    };
  }, [courseId]);

  /** Adds quizzes, replacing the ones those lectures had. Rejects if they can't be saved. */
  const addQuizzes = useCallback(
    async (added: CourseQuizzes) => {
      if (!latest.current) throw new Error(t("Los quizzes de este curso no se han podido cargar"));
      const next = { ...latest.current, ...added };
      await api.saveQuizzes(courseId, next);
      latest.current = next;
      setQuizzes(next);
    },
    [courseId],
  );

  /** Shows the change right away and saves it behind: playing doesn't wait for the disk. */
  const updateResults = useCallback(
    (next: CourseQuizzes) => {
      latest.current = next;
      setQuizzes(next);
      api.saveQuizzes(courseId, next).then(
        () => setError(null),
        (e) => setError(t("No se pudo guardar el resultado del quiz: {error}", { error: String(e) })),
      );
    },
    [courseId],
  );

  const saveResult = useCallback(
    (exerciseId: string, outcome: Outcome) => {
      for (const [lectureId, quiz] of Object.entries(latest.current ?? {})) {
        if (quiz.status !== "ready" || !quiz.exercises.some(({ id }) => id === exerciseId)) continue;
        const results = { ...quiz.results, [exerciseId]: outcome };
        updateResults({ ...latest.current, [lectureId]: { ...quiz, results } });
        return;
      }
    },
    [updateResults],
  );

  /** Forgets how the quizzes of these lectures went. */
  const clearResults = useCallback(
    (lectureIds: string[]) => {
      const next = { ...latest.current };
      for (const id of lectureIds) {
        const quiz = next[id];
        if (quiz?.status === "ready") next[id] = { ...quiz, results: undefined };
      }
      updateResults(next);
    },
    [updateResults],
  );

  return { quizzes, error, addQuizzes, saveResult, clearResults };
}
