import { useEffect, useState } from "react";
import type { DailyGoal } from "../utils/dailyGoal";
import { loadDailyGoal, saveDailyGoal } from "../utils/preferences";

/** The daily study goal, remembered between sessions. */
export function useDailyGoal() {
  const [goal, setGoal] = useState<DailyGoal>(loadDailyGoal);
  useEffect(() => saveDailyGoal(goal), [goal]);
  return [goal, setGoal] as const;
}
