import type { LibraryItem } from "../types";

const SECONDS_PER_DAY = 24 * 60 * 60;
/** Days without opening a started course before the library suggests picking it up again. */
export const STALE_AFTER_DAYS = 7;

/**
 * Whole days since a started, unfinished course was last opened, if that's more than
 * STALE_AFTER_DAYS; null for courses not started, finished, missing or opened recently.
 */
export function staleDays(item: LibraryItem, nowSeconds: number): number | null {
  const started = item.completed > 0;
  const finished = item.completed >= item.totalLectures;
  if (!item.exists || !started || finished) return null;
  const days = Math.floor((nowSeconds - item.lastOpened) / SECONDS_PER_DAY);
  return days > STALE_AFTER_DAYS ? days : null;
}
