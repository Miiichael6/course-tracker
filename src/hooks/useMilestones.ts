import { useCallback, useEffect, useRef, useState } from "react";
import type { Progress } from "../types";
import type { LectureEntry } from "../utils/course";
import { localDateKey } from "../utils/localDate";
import { detectMilestones, withCelebrated, type Milestone, type MilestoneSnapshot } from "../utils/milestones";
import { loadCelebrated, saveCelebrated } from "../utils/preferences";

/**
 * Watches the course's completed lectures and today's goal (`goalMet` is null until the study log
 * loads) and queues each milestone reached, once ever. The first snapshot is only the baseline.
 */
export function useMilestones(courseId: string, entries: LectureEntry[], progress: Progress | null, goalMet: boolean | null) {
  const previous = useRef<MilestoneSnapshot | null>(null);
  const [queue, setQueue] = useState<Milestone[]>([]);
  const completed = progress?.completed;

  useEffect(() => {
    if (!completed || goalMet === null) return;
    const current: MilestoneSnapshot = { completed: new Set(completed), goalMet };
    const before = previous.current;
    previous.current = current;
    if (!before) return;
    const today = localDateKey(new Date());
    const celebrated = loadCelebrated();
    const reached = detectMilestones(courseId, entries, before, current, celebrated, today);
    if (reached.length === 0) return;
    saveCelebrated(withCelebrated(celebrated, reached, today));
    // One change celebrates its most important milestone; the rest are recorded as reached.
    setQueue((shown) => [...shown, reached[0]]);
  }, [courseId, entries, completed, goalMet]);

  const dismiss = useCallback(() => setQueue((shown) => shown.slice(1)), []);

  return { milestone: queue[0] ?? null, dismiss };
}
