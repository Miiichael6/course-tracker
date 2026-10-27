import { useEffect } from "react";
import { api } from "../api";
import type { LectureEntry } from "../utils/course";

/** Adds the lecture on screen to "Últimos vistos" each time the user lands on it. */
export function useWatchHistory(courseId: string, current: LectureEntry | null): void {
  const lectureId = current?.lecture.id;

  useEffect(() => {
    if (!current) return;
    const { lecture, section } = current;
    api
      .recordWatched({ courseId, lectureId: lecture.id, title: lecture.title, section: section.title, kind: lecture.kind })
      // The history is a convenience: a failed write must not interrupt the lecture.
      .catch(() => {});
    // Keyed on the lecture, not on the entry object.
  }, [courseId, lectureId]);
}
