import { useEffect, useRef, useState } from "react";
import { captureThumbnail } from "../thumbnails/capture";
import { loadCourseThumbnails, saveThumbnail } from "../thumbnails/store";
import type { LectureEntry } from "../utils/course";
import { nextLectureWithoutThumbnail } from "../utils/thumbnail";

/**
 * Thumbnail URLs of the course's videos by lecture id. Cached ones load first; the missing
 * ones are captured in the background, one video at a time, and cached for next time.
 */
export function useThumbnails(courseId: string, entries: LectureEntry[]): Record<string, string> {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [cacheLoaded, setCacheLoaded] = useState(false);
  const created = useRef<string[]>([]);
  const failed = useRef(new Set<string>());
  // A failure adds no url; this re-render moves on to the next video.
  const [, setFailures] = useState(0);

  const addUrl = (lectureId: string, blob: Blob) => {
    const url = URL.createObjectURL(blob);
    created.current.push(url);
    setUrls((current) => ({ ...current, [lectureId]: url }));
  };

  useEffect(() => {
    let active = true;
    setUrls({});
    setCacheLoaded(false);
    loadCourseThumbnails(courseId).then((cached) => {
      if (!active) return;
      cached.forEach((blob, lectureId) => addUrl(lectureId, blob));
      setCacheLoaded(true);
    });
    return () => {
      active = false;
      created.current.forEach((url) => URL.revokeObjectURL(url));
      created.current = [];
    };
  }, [courseId]);

  const pending = cacheLoaded ? nextLectureWithoutThumbnail(entries, urls, failed.current) : null;

  useEffect(() => {
    if (!pending) return;
    let active = true;
    const capture = captureThumbnail(pending.path);
    capture.result.then((blob) => {
      if (!active) return;
      if (!blob) {
        failed.current.add(pending.id);
        setFailures((n) => n + 1);
        return;
      }
      addUrl(pending.id, blob);
      saveThumbnail(courseId, pending.id, blob);
    });
    return () => {
      active = false;
      capture.cancel();
    };
    // Keyed on the video being captured.
  }, [pending?.id]);

  return urls;
}
