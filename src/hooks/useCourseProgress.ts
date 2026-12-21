import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import type { Progress } from "../types";
import { withNote } from "../utils/course";
import { withSubject } from "../utils/subjects";
import { throttleTask } from "../utils/throttle";

const SAVE_INTERVAL_MS = 1500;
/** Playback positions re-render the UI (the syllabus rings) once per this many seconds watched. */
const POSITION_RENDER_STEP_S = 5;

/**
 * Loads a course's progress and saves every change, throttled. The ref holds the latest
 * progress (source of truth); the state is the snapshot the UI renders.
 * `onLectureCompleted` hears each lecture completed one by one (not whole sections marked at once).
 */
export function useCourseProgress(courseId: string, onLectureCompleted?: (lectureId: string) => void) {
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef<Progress | null>(null);
  const completedListener = useRef(onLectureCompleted);
  completedListener.current = onLectureCompleted;

  const saver = useMemo(
    () =>
      throttleTask(() => {
        if (latest.current) api.saveProgress(courseId, latest.current).catch((e) => setError(String(e)));
      }, SAVE_INTERVAL_MS),
    [courseId],
  );

  useEffect(() => {
    let active = true;
    api
      .getProgress(courseId)
      .then((loaded) => {
        if (!active) return;
        latest.current = loaded;
        setProgress(loaded);
      })
      .catch((e) => active && setError(String(e)));

    const flushWhenHidden = () => document.visibilityState === "hidden" && saver.flush();
    document.addEventListener("visibilitychange", flushWhenHidden);
    window.addEventListener("beforeunload", saver.flush);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", flushWhenHidden);
      window.removeEventListener("beforeunload", saver.flush);
      saver.flush();
    };
  }, [courseId, saver]);

  const update = useCallback(
    (change: (current: Progress) => Progress) => {
      if (!latest.current) return;
      const next = change(latest.current);
      if (next === latest.current) return;
      latest.current = next;
      setProgress(next);
      saver.schedule();
    },
    [saver],
  );

  /**
   * Stores the playback position. It changes several times per second, so it only re-renders
   * when it crosses a POSITION_RENDER_STEP_S boundary.
   */
  const setPosition = useCallback(
    (lectureId: string, seconds: number) => {
      if (!latest.current) return;
      const step = (value: number | undefined) => Math.floor((value ?? 0) / POSITION_RENDER_STEP_S);
      const crossedStep = step(latest.current.positions[lectureId]) !== step(seconds);
      latest.current = { ...latest.current, positions: { ...latest.current.positions, [lectureId]: seconds } };
      if (crossedStep) setProgress(latest.current);
      saver.schedule();
    },
    [saver],
  );

  const setComplete = useCallback(
    (lectureId: string, complete: boolean) => {
      const wasComplete = latest.current?.completed.includes(lectureId);
      update((current) => {
        if (current.completed.includes(lectureId) === complete) return current;
        const completed = complete
          ? [...current.completed, lectureId]
          : current.completed.filter((id) => id !== lectureId);
        return { ...current, completed };
      });
      if (complete && wasComplete === false) completedListener.current?.(lectureId);
    },
    [update],
  );

  /** Marks or unmarks several lectures at once (a whole section), in one change. */
  const setManyComplete = useCallback(
    (lectureIds: string[], complete: boolean) =>
      update((current) => {
        const targets = new Set(lectureIds);
        const completed = complete
          ? [...current.completed, ...lectureIds.filter((id) => !current.completed.includes(id))]
          : current.completed.filter((id) => !targets.has(id));
        return completed.length === current.completed.length ? current : { ...current, completed };
      }),
    [update],
  );

  const toggleComplete = useCallback(
    (lectureId: string) => setComplete(lectureId, !latest.current?.completed.includes(lectureId)),
    [setComplete],
  );

  const setLastLecture = useCallback(
    (lectureId: string) =>
      update((current) => (current.lastLecture === lectureId ? current : { ...current, lastLecture: lectureId })),
    [update],
  );

  const setDuration = useCallback(
    (lectureId: string, seconds: number) =>
      update((current) =>
        current.durations[lectureId] === seconds
          ? current
          : { ...current, durations: { ...current.durations, [lectureId]: seconds } },
      ),
    [update],
  );

  /** Each keystroke re-renders (the notes list follows it); saving stays throttled. */
  const setNote = useCallback(
    (lectureId: string, text: string) =>
      update((current) =>
        (current.notes[lectureId] ?? "") === text ? current : { ...current, notes: withNote(current.notes, lectureId, text) },
      ),
    [update],
  );

  /** Sets the subject of several lectures by hand ("" = none), or back to the detected one with null. */
  const setSubject = useCallback(
    (lectureIds: string[], subject: string | null) =>
      update((current) => ({ ...current, subjects: withSubject(current.subjects, lectureIds, subject) })),
    [update],
  );

  /** Saved position read from the ref, so it includes positions stored without re-render. */
  const positionOf = useCallback((lectureId: string) => latest.current?.positions[lectureId], []);

  return {
    progress,
    error,
    setComplete,
    setManyComplete,
    toggleComplete,
    setLastLecture,
    setDuration,
    setPosition,
    setNote,
    setSubject,
    positionOf,
  };
}
