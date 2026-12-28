import { useEffect, useRef, useState } from "react";
import { mediaUrl } from "../api";
import type { Progress } from "../types";
import { nextLectureWithoutDuration, type LectureEntry } from "../utils/course";

const PROBE_TIMEOUT_MS = 10_000;

/** Reads a file's duration through a detached media element; null if it can't be read in time. */
function probeDuration(path: string): { result: Promise<number | null>; cancel: () => void } {
  const media = document.createElement("video");
  let timer: ReturnType<typeof setTimeout>;

  const release = () => {
    clearTimeout(timer);
    media.onloadedmetadata = media.onerror = null;
    media.removeAttribute("src");
    media.load();
  };

  const result = new Promise<number | null>((resolve) => {
    timer = setTimeout(() => resolve(null), PROBE_TIMEOUT_MS);
    media.onloadedmetadata = () => resolve(Number.isFinite(media.duration) ? media.duration : null);
    media.onerror = () => resolve(null);
    media.preload = "metadata";
    media.src = mediaUrl(path);
  }).finally(release);

  return { result, cancel: release };
}

/**
 * Fills in, one file at a time and in the background, the durations the course doesn't
 * know yet, so the syllabus can show them without playing every video.
 */
export function useDurationProbe(
  entries: LectureEntry[],
  progress: Progress | null,
  onDuration: (lectureId: string, seconds: number) => void,
) {
  const failed = useRef(new Set<string>());
  // A failure doesn't change `progress`; this re-render moves on to the next file.
  const [, setFailures] = useState(0);
  const pending = progress ? nextLectureWithoutDuration(entries, progress.durations, failed.current) : null;

  useEffect(() => {
    if (!pending) return;
    let active = true;
    const probe = probeDuration(pending.path);
    probe.result.then((seconds) => {
      if (!active) return;
      if (seconds === null) {
        failed.current.add(pending.id);
        setFailures((n) => n + 1);
      } else {
        onDuration(pending.id, seconds);
      }
    });
    return () => {
      active = false;
      probe.cancel();
    };
    // Keyed on the lecture being probed; onDuration is stable.
  }, [pending?.id]);
}
