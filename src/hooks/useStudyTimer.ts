import { useCallback, useEffect, useMemo, useRef } from "react";
import { api } from "../api";
import { localDateKey, type DateKey } from "../utils/localDate";
import { throttleTask } from "../utils/throttle";

/** Study is sent in batches at most this often, and whenever the player is left. */
const SEND_INTERVAL_MS = 30_000;
/** How often the timer checks whether the user is studying. */
const TICK_MS = 1_000;
/** A longer gap between ticks means the computer slept or the app froze: it isn't counted. */
const MAX_TICK_GAP_MS = 5_000;
const MS_PER_SECOND = 1_000;

interface PendingStudy {
  date: DateKey;
  ms: number;
  lecturesCompleted: number;
  /** Lectures already counted that day, so marking, unmarking and marking again counts once. */
  countedLectures: Set<string>;
}

const emptyStudy = (date: DateKey): PendingStudy => ({ date, ms: 0, lecturesCompleted: 0, countedLectures: new Set() });

/** The user can see the app and is using it (not another window in front, not minimized). */
const isAttending = () => document.visibilityState === "visible" && document.hasFocus();

export interface StudyTimerListeners {
  /** Hears each stretch of study time counted, in ms. */
  onStudied?: (ms: number) => void;
  /** Hears each batch the store has saved, so the log can be read again. */
  onRecorded?: () => void;
}

/**
 * Records the real study time of a course while `studying` (media playing, or a document on
 * screen) and the lectures completed, by local day. Time with the window in the background
 * doesn't count.
 */
export function useStudyTimer(courseId: string, studying: boolean, listeners: StudyTimerListeners = {}) {
  const pending = useRef<PendingStudy>(emptyStudy(localDateKey(new Date())));
  const latestListeners = useRef(listeners);
  latestListeners.current = listeners;

  /** Sends whole seconds and completions; the leftover fraction of a second waits for the next batch. */
  const sendPending = useCallback(() => {
    const { date, ms, lecturesCompleted } = pending.current;
    const seconds = Math.floor(ms / MS_PER_SECOND);
    if (seconds === 0 && lecturesCompleted === 0) return;
    pending.current = { ...pending.current, ms: ms - seconds * MS_PER_SECOND, lecturesCompleted: 0 };
    // Best effort: a failed batch is lost rather than blocking the player.
    api
      .recordStudy({ date, courseId, seconds, lecturesCompleted })
      .then(() => latestListeners.current.onRecorded?.())
      .catch(() => {});
  }, [courseId]);

  const sender = useMemo(() => throttleTask(sendPending, SEND_INTERVAL_MS), [sendPending]);

  /** Closes the previous day's batch at midnight, so each day gets its own study. */
  const currentBatch = useCallback(() => {
    const today = localDateKey(new Date());
    if (pending.current.date !== today) {
      sendPending();
      pending.current = emptyStudy(today);
    }
    return pending.current;
  }, [sendPending]);

  useEffect(() => {
    if (!studying) return;
    let lastTick = performance.now();
    const timer = setInterval(() => {
      const now = performance.now();
      const gap = now - lastTick;
      lastTick = now;
      if (gap > MAX_TICK_GAP_MS || !isAttending()) return;
      currentBatch().ms += gap;
      latestListeners.current.onStudied?.(gap);
      sender.schedule();
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [studying, currentBatch, sender]);

  useEffect(() => {
    const sendWhenHidden = () => document.visibilityState === "hidden" && sender.flush();
    document.addEventListener("visibilitychange", sendWhenHidden);
    window.addEventListener("beforeunload", sender.flush);
    return () => {
      document.removeEventListener("visibilitychange", sendWhenHidden);
      window.removeEventListener("beforeunload", sender.flush);
      sender.flush();
    };
  }, [sender]);

  /** Counts a lecture the user just completed (once per lecture and day), sent right away. */
  const recordCompletion = useCallback(
    (lectureId: string) => {
      const batch = currentBatch();
      if (batch.countedLectures.has(lectureId)) return;
      batch.countedLectures.add(lectureId);
      batch.lecturesCompleted += 1;
      sender.schedule();
      sender.flush();
    },
    [currentBatch, sender],
  );

  return { recordCompletion };
}
