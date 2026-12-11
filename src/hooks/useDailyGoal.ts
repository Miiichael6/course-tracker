import { useEffect, useState } from "react";
import { api } from "../api";
import type { DailyGoal } from "../utils/dailyGoal";
import { loadDailyGoal, saveDailyGoal } from "../utils/preferences";

/** The daily study goal, remembered between sessions and shared with the background reminder. */
export function useDailyGoal() {
  const [goal, setGoal] = useState<DailyGoal>(loadDailyGoal);
  useEffect(() => {
    saveDailyGoal(goal);
    // Without the copy the reminder keeps checking the previous goal.
    api.setDailyGoal(goal).catch(() => {});
  }, [goal]);
  return [goal, setGoal] as const;
}
