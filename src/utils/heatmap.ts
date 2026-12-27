import { language, perLanguage, t, tn } from "../i18n";
import type { StudyDay } from "../types";
import type { DailyGoal } from "./dailyGoal";
import { addDays, isoWeekKey, type DateKey } from "./localDate";

const SECONDS_PER_MINUTE = 60;
const DAYS_PER_WEEK = 7;
const MS_PER_DAY = 86_400_000;
/** A year of weeks, so the same week last year is still on the map. */
export const HEATMAP_WEEKS = 53;

/** 0 nothing studied · 1 under half the goal · 2 under the goal · 3 goal met · 4 twice the goal or more. */
export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatmapDay {
  date: DateKey;
  minutes: number;
  lectures: number;
  level: HeatLevel;
  /** After today: drawn empty, it hasn't happened. */
  future: boolean;
}

interface DayTotal {
  seconds: number;
  lectures: number;
}

/** Every course's study added up per day. */
function totalsByDay(log: StudyDay[]): Map<DateKey, DayTotal> {
  const totals = new Map<DateKey, DayTotal>();
  for (const day of log) {
    const total = totals.get(day.date) ?? { seconds: 0, lectures: 0 };
    totals.set(day.date, { seconds: total.seconds + day.seconds, lectures: total.lectures + day.lecturesCompleted });
  }
  return totals;
}

const toMinutes = (seconds: number) => Math.floor(seconds / SECONDS_PER_MINUTE);

/** How hard a day was studied, measured in the goal's unit against its amount. */
export function heatLevel(total: DayTotal, goal: Pick<DailyGoal, "unit" | "amount">): HeatLevel {
  if (total.seconds === 0 && total.lectures === 0) return 0;
  const done = goal.unit === "lectures" ? total.lectures : toMinutes(total.seconds);
  const ratio = done / goal.amount;
  if (ratio >= 2) return 4;
  if (ratio >= 1) return 3;
  return ratio >= 0.5 ? 2 : 1;
}

/**
 * The last `weeks` ISO weeks up to today's, as columns of Monday to Sunday. Counts every course
 * (studying is studying), with the level against the daily goal's amount.
 */
export function studyHeatmap(
  log: StudyDay[],
  goal: Pick<DailyGoal, "unit" | "amount">,
  today: DateKey,
  weeks = HEATMAP_WEEKS,
): HeatmapDay[][] {
  const totals = totalsByDay(log);
  const firstMonday = addDays(isoWeekKey(today), -(weeks - 1) * DAYS_PER_WEEK);
  return Array.from({ length: weeks }, (_, week) =>
    Array.from({ length: DAYS_PER_WEEK }, (_, weekday) => {
      const date = addDays(firstMonday, week * DAYS_PER_WEEK + weekday);
      const total = totals.get(date) ?? { seconds: 0, lectures: 0 };
      return {
        date,
        minutes: toMinutes(total.seconds),
        lectures: total.lectures,
        level: heatLevel(total, goal),
        future: date > today,
      };
    }),
  );
}

export interface WeeklySummary {
  minutes: number;
  lectures: number;
  /** Change in minutes against the same days of last week; null when last week had none. */
  changePercent: number | null;
}

function totalBetween(totals: Map<DateKey, DayTotal>, from: DateKey, to: DateKey): DayTotal {
  let sum: DayTotal = { seconds: 0, lectures: 0 };
  for (let date = from; date <= to; date = addDays(date, 1)) {
    const day = totals.get(date);
    if (day) sum = { seconds: sum.seconds + day.seconds, lectures: sum.lectures + day.lectures };
  }
  return sum;
}

/** This ISO week so far, compared with last week up to the same weekday (a fair comparison mid-week). */
export function weeklySummary(log: StudyDay[], today: DateKey): WeeklySummary {
  const totals = totalsByDay(log);
  const monday = isoWeekKey(today);
  const current = totalBetween(totals, monday, today);
  const previous = totalBetween(totals, addDays(monday, -DAYS_PER_WEEK), addDays(today, -DAYS_PER_WEEK));
  const minutes = toMinutes(current.seconds);
  const previousMinutes = toMinutes(previous.seconds);
  return {
    minutes,
    lectures: current.lectures,
    changePercent: previousMinutes > 0 ? Math.round(((minutes - previousMinutes) / previousMinutes) * 100) : null,
  };
}

const shortDate = perLanguage((language) => new Intl.DateTimeFormat(language, { day: "numeric", month: "short", timeZone: "UTC" }));
const weekdayName = perLanguage((language) => new Intl.DateTimeFormat(language, { weekday: "short", timeZone: "UTC" }));
const monthName = perLanguage((language) => new Intl.DateTimeFormat(language, { month: "short", timeZone: "UTC" }));

const utcDate = (key: DateKey) => new Date(`${key}T00:00:00Z`);

/** "3 dic: 42 min · 2 clases", or "3 dic: sin estudio". */
export function dayLabel(day: HeatmapDay): string {
  const date = shortDate().format(utcDate(day.date)).replace(".", "");
  if (day.minutes === 0 && day.lectures === 0) return t("{date}: sin estudio", { date });
  return `${date}: ${t("{m} min", { m: day.minutes })} · ${tn("{n} clases", day.lectures)}`;
}

/** "Lun", "Mar"… from Monday to Sunday. */
export function weekdayNames(): string[] {
  const monday = utcDate("2024-01-01");
  return Array.from({ length: DAYS_PER_WEEK }, (_, day) => {
    const name = weekdayName().format(monday.getTime() + day * MS_PER_DAY).replace(".", "");
    return name[0].toLocaleUpperCase(language) + name.slice(1);
  });
}

/** Month names over the weeks where a month begins: [week index, "dic"]. */
export function monthStarts(weeks: HeatmapDay[][]): [number, string][] {
  return weeks.flatMap((week, index) => {
    const startsMonth = week.find((day) => day.date.endsWith("-01"));
    return startsMonth ? [[index, monthName().format(utcDate(startsMonth.date)).replace(".", "")] as [number, string]] : [];
  });
}
