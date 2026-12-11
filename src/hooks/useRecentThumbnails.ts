import { useEffect, useState } from "react";
import { loadThumbnail } from "../thumbnails/store";
import type { RecentItem } from "../types";

export function recentKey(item: Pick<RecentItem, "courseId" | "lectureId">): string {
  return `${item.courseId}:${item.lectureId}`;
}

/** Cached thumbnails of the recent lectures by recentKey; the ones never captured stay out. */
export function useRecentThumbnails(items: Pick<RecentItem, "courseId" | "lectureId">[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const keys = items.map(recentKey).join("|");

  useEffect(() => {
    let active = true;
    const created: string[] = [];
    Promise.all(items.map(async (item) => [recentKey(item), await loadThumbnail(item.courseId, item.lectureId)] as const)).then(
      (loaded) => {
        if (!active) return;
        const next: Record<string, string> = {};
        for (const [key, blob] of loaded) {
          if (!blob) continue;
          next[key] = URL.createObjectURL(blob);
          created.push(next[key]);
        }
        setUrls(next);
      },
    );
    return () => {
      active = false;
      created.forEach((url) => URL.revokeObjectURL(url));
    };
    // Keyed on which lectures are listed, not on the array instance.
  }, [keys]);

  return urls;
}
