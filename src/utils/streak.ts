import type { StudyDay } from "../types";
import type { DailyGoal } from "./dailyGoal";
import { addDays, isoWeekKey, type DateKey } from "./localDate";

const SECONDS_PER_MINUTE = 60;
/** Days per ISO week that may go unmet without breaking the streak. */
export const REST_DAYS_PER_WEEK = 1;

export interface DayProgress {
  /** In the goal's unit: lectures, or whole minutes. */
  done: number;
  goal: number;
  /** 0 to 1. */
  fraction: number;
  met: boolean;
}

/** What the goal's courses added up to on `date`, in the goal's unit. */
function amountOn(log: StudyDay[], goal: DailyGoal, date: DateKey): number {
  const counted = new Set(goal.courseIds);
  const days = log.filter((day) => day.date === date && counted.has(day.courseId));
  if (goal.unit === "lectures") return days.reduce((sum, day) => sum + day.lecturesCompleted, 0);
  return Math.floor(days.reduce((sum, day) => sum + day.seconds, 0) / SECONDS_PER_MINUTE);
}

export function dayProgress(log: StudyDay[], goal: DailyGoal, date: DateKey): DayProgress {
  const done = amountOn(log, goal, date);
  return { done, goal: goal.amount, fraction: Math.min(1, done / goal.amount), met: done >= goal.amount };
}

/**
 * Days in a row the goal was met, counting back from today. Today still unmet doesn't break the
 * streak (the day isn't over); one unmet day per ISO week is a rest day that doesn't break it
 * either, nor adds to it.
 */
export function currentStreak(log: StudyDay[], goal: DailyGoal, today: DateKey): number {
  const studied = log.filter((day) => goal.courseIds.includes(day.courseId));
  if (studied.length === 0) return 0;
  const firstDay = studied[0].date;
  const met = (date: DateKey) => dayProgress(studied, goal, date).met;
  const restDaysUsed = new Map<DateKey, number>();

  let streak = 0;
  for (let date = met(today) ? today : addDays(today, -1); date >= firstDay; date = addDays(date, -1)) {
    if (met(date)) {
      streak += 1;
      continue;
    }
    const week = isoWeekKey(date);
    const used = restDaysUsed.get(week) ?? 0;
    if (used >= REST_DAYS_PER_WEEK) break;
    restDaysUsed.set(week, used + 1);
  }
  return streak;
}
