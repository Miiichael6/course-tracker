import { useEffect, useState } from "react";
import { fileUrl } from "../api";
import { captureThumbnail } from "../thumbnails/capture";
import { loadCover, saveCover } from "../thumbnails/store";
import type { LibraryItem } from "../types";
import { COVER_WIDTH } from "../utils/thumbnail";

/**
 * Cover URL of a library course: the user's image if there is one, else a frame of the course's
 * cover video (cached after the first capture); null while loading or without either.
 */
export function useCourseCover(item: LibraryItem): string | null {
  const { id, coverImage, coverVideo, exists } = item;
  const [frameUrl, setFrameUrl] = useState<string | null>(null);

  useEffect(() => {
    setFrameUrl(null);
    if (coverImage || !coverVideo || !exists) return;
    let active = true;
    let url: string | null = null;
    let cancelCapture = () => {};

    const show = (blob: Blob) => {
      url = URL.createObjectURL(blob);
      setFrameUrl(url);
    };

    loadCover(id).then((cached) => {
      if (!active) return;
      if (cached?.video === coverVideo) return show(cached.blob);
      const capture = captureThumbnail(coverVideo, COVER_WIDTH);
      cancelCapture = capture.cancel;
      capture.result.then((blob) => {
        if (!active || !blob) return;
        show(blob);
        saveCover(id, { video: coverVideo, blob });
      });
    });

    return () => {
      active = false;
      cancelCapture();
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, coverImage, coverVideo, exists]);

  return coverImage ? fileUrl(coverImage) : frameUrl;
}
