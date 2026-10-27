import type { RecentItem } from "../types";

/** Share of a recently opened lecture already studied: 1 if completed, else the watched part. */
export function recentFraction(item: Pick<RecentItem, "completed" | "position" | "duration">): number {
  if (item.completed) return 1;
  if (!item.duration || !item.position) return 0;
  return Math.min(1, item.position / item.duration);
}
