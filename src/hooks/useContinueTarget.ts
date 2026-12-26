import { useEffect, useState } from "react";
import { api } from "../api";
import type { RecentItem } from "../types";
import { courseStats, flattenLectures, resumeEntry, watchedFraction, type LectureEntry } from "../utils/course";
import { percent } from "../utils/format";
import { sectionRemaining, type SectionRemaining } from "../utils/remaining";

const UPCOMING_LECTURES = 3;

export interface UpcomingLecture {
  entry: LectureEntry;
  /** Seconds, once it has been measured. */
  duration: number | null;
}

/** The lecture "Continuar" opens, with what the card shows about it. */
export interface ContinueTarget {
  courseId: string;
  courseTitle: string;
  root: string;
  entry: LectureEntry;
  /** Share of this lecture already studied, 0 to 1. */
  lectureFraction: number;
  /** Saved playback position, in seconds (0 when never played). */
  position: number;
  /** Length of the lecture in seconds, once it has been measured. */
  duration: number | null;
  sectionCount: number;
  coursePercent: number;
  remaining: SectionRemaining;
  /** The next lectures still to complete after this one, in course order. */
  upcoming: UpcomingLecture[];
}

/**
 * The lecture to continue from the latest one opened (or the next, if that one is done). Reads the
 * course's folder and progress; while loading, or if the folder is gone, there is no target.
 * A new `refreshKey` reads them again, for views that stay mounted while the user studies.
 */
export function useContinueTarget(latest: RecentItem | undefined, refreshKey = 0): ContinueTarget | null {
  const [target, setTarget] = useState<ContinueTarget | null>(null);
  const root = latest?.exists ? latest.root : undefined;
  const lectureId = latest?.lectureId;

  useEffect(() => {
    if (!latest || !root || !lectureId) {
      setTarget(null);
      return;
    }
    // A refresh keeps the card shown while reading again, so it doesn't flicker.
    if (refreshKey === 0) setTarget(null);
    let active = true;
    Promise.all([api.scanCourse(root), api.getProgress(latest.courseId)])
      .then(([course, progress]) => {
        const entries = flattenLectures(course);
        const entry = resumeEntry(entries, progress, lectureId);
        if (!active || !entry) return;
        const completed = new Set(progress.completed);
        const upcoming = entries
          .slice(entries.indexOf(entry) + 1)
          .filter(({ lecture }) => !completed.has(lecture.id))
          .slice(0, UPCOMING_LECTURES)
          .map((next) => ({ entry: next, duration: progress.durations[next.lecture.id] ?? null }));
        setTarget({
          courseId: course.id,
          courseTitle: latest.courseTitle,
          root,
          entry,
          lectureFraction: watchedFraction(entry.lecture, progress),
          position: progress.positions[entry.lecture.id] ?? 0,
          duration: progress.durations[entry.lecture.id] ?? null,
          sectionCount: course.sections.length,
          coursePercent: percent(courseStats(entries, progress).done, entries.length),
          remaining: sectionRemaining(entry.section, progress),
          upcoming,
        });
      })
      // Without the card the library still lists the recent lectures.
      .catch(() => {});
    return () => {
      active = false;
    };
    // Keyed on the lecture and the course's name, not on the item instance.
  }, [root, lectureId, latest?.courseTitle, refreshKey]);

  return target;
}
