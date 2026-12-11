/** A local calendar day as "AAAA-MM-DD"; sorts like the calendar. */
export type DateKey = string;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const DAYS_PER_WEEK = 7;

const pad = (value: number) => String(value).padStart(2, "0");

/** The user's local day for `date` (not UTC: the day ends at their midnight). */
export function localDateKey(date: Date): DateKey {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Midnight UTC of the day, so day arithmetic never trips over daylight saving changes. */
function utcMidnight(key: DateKey): number {
  const [year, month, day] = key.split("-").map(Number);
  return Date.UTC(year, month - 1, day);
}

function keyOfUtc(ms: number): DateKey {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

export function addDays(key: DateKey, days: number): DateKey {
  return keyOfUtc(utcMidnight(key) + days * MS_PER_DAY);
}

/** Monday of the day's ISO week: two days share a week when they share this key. */
export function isoWeekKey(key: DateKey): DateKey {
  const daysSinceMonday = (new Date(utcMidnight(key)).getUTCDay() + DAYS_PER_WEEK - 1) % DAYS_PER_WEEK;
  return addDays(key, -daysSinceMonday);
}
