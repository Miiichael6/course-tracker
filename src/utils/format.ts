import { perLanguage, t } from "../i18n";

const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3600;
const SECONDS_PER_DAY = 86400;
const BYTE_UNITS = ["B", "KB", "MB", "GB"];

/** 332 -> "5:32", 3725 -> "1:02:05" */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / SECONDS_PER_HOUR);
  const m = Math.floor((total % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const s = total % SECONDS_PER_MINUTE;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 4800 -> "1 h 20 min", 300 -> "5 min" */
export function formatLength(seconds: number): string {
  const minutes = Math.round(seconds / SECONDS_PER_MINUTE);
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return t("{m} min", { m });
  return m === 0 ? t("{h} h", { h }) : t("{h} h {m} min", { h, m });
}

export function formatBytes(bytes: number): string {
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${value.toFixed(unit === 0 ? 0 : 1)} ${BYTE_UNITS[unit]}`;
}

export function percent(done: number, total: number): number {
  return total > 0 ? Math.round((done / total) * 100) : 0;
}

const relativeTime = perLanguage((language) => new Intl.RelativeTimeFormat(language, { numeric: "auto" }));

/** Unix seconds -> "hace 3 días" */
export function formatRelative(unixSeconds: number): string {
  const diff = unixSeconds - Date.now() / 1000;
  const abs = Math.abs(diff);
  if (abs < SECONDS_PER_HOUR) return relativeTime().format(Math.round(diff / SECONDS_PER_MINUTE), "minute");
  if (abs < SECONDS_PER_DAY) return relativeTime().format(Math.round(diff / SECONDS_PER_HOUR), "hour");
  return relativeTime().format(Math.round(diff / SECONDS_PER_DAY), "day");
}
