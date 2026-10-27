import type { Lecture } from "../types";
import type { LectureEntry } from "./course";

export const THUMBNAIL_WIDTH = 160;
export const COVER_WIDTH = 640;

/** Share of the video where the frame is taken: past intros and black first frames. */
const CAPTURE_RATIO = 0.1;
const MIN_CAPTURE_SECONDS = 1;
const MAX_CAPTURE_SECONDS = 60;

/** Second of the video to capture, never beyond its end. */
export function thumbnailCaptureTime(duration: number): number {
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  const wanted = Math.min(MAX_CAPTURE_SECONDS, Math.max(MIN_CAPTURE_SECONDS, duration * CAPTURE_RATIO));
  return Math.min(wanted, duration / 2);
}

/** Frame size at `width` keeping the video's aspect ratio; null for files without a picture. */
export function thumbnailSize(
  videoWidth: number,
  videoHeight: number,
  width = THUMBNAIL_WIDTH,
): { width: number; height: number } | null {
  if (videoWidth <= 0 || videoHeight <= 0) return null;
  return { width, height: Math.round((width * videoHeight) / videoWidth) };
}

/** First video lecture without a thumbnail that hasn't failed before. */
export function nextLectureWithoutThumbnail(
  entries: LectureEntry[],
  known: Record<string, string>,
  failed: Set<string>,
): Lecture | null {
  const found = entries.find(
    ({ lecture }) => lecture.kind === "video" && known[lecture.id] === undefined && !failed.has(lecture.id),
  );
  return found?.lecture ?? null;
}
