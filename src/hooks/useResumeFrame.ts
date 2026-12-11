import { useEffect, useState } from "react";
import { captureThumbnail } from "../thumbnails/capture";
import type { Lecture } from "../types";
import { COVER_WIDTH } from "../utils/thumbnail";

/**
 * A sharp frame of a video lecture at the second it was left (cover-sized, unlike the list
 * thumbnails), as an object URL; null while capturing, for other kinds, or if it can't be decoded.
 */
export function useResumeFrame(lecture: Lecture, position: number): string | null {
  const [url, setUrl] = useState<string | null>(null);
  const path = lecture.kind === "video" ? lecture.path : null;

  useEffect(() => {
    setUrl(null);
    if (!path) return;
    let created: string | null = null;
    const capture = captureThumbnail(path, COVER_WIDTH, position);
    capture.result.then((blob) => {
      if (!blob) return;
      created = URL.createObjectURL(blob);
      setUrl(created);
    });
    return () => {
      capture.cancel();
      if (created) URL.revokeObjectURL(created);
    };
  }, [path, position]);

  return url;
}
