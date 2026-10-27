import { useEffect, useState } from "react";
import { api } from "../api";
import type { Subtitle } from "../types";

export interface SubtitleTrack {
  label: string;
  language: string;
  src: string;
}

const LANGUAGE_CODE = /^[a-z]{2,3}(-[a-z]{2})?$/i;

/** "es" or "pt-BR" are used as the track language; free-form labels like "English" aren't. */
function languageOf(label: string): string {
  return LANGUAGE_CODE.test(label) ? label : "";
}

/**
 * Loads the lecture's subtitles as WebVTT (the backend converts SRT) into Blob URLs,
 * released when the lecture changes. Unreadable files are skipped.
 */
export function useSubtitleTracks(subtitles: Subtitle[]): SubtitleTrack[] {
  const [tracks, setTracks] = useState<SubtitleTrack[]>([]);

  useEffect(() => {
    let active = true;
    const urls: string[] = [];
    setTracks([]);

    Promise.allSettled(subtitles.map((subtitle) => api.readSubtitle(subtitle.path))).then((results) => {
      if (!active) return;
      const loaded = results.flatMap((result, index) => {
        if (result.status !== "fulfilled") return [];
        const src = URL.createObjectURL(new Blob([result.value], { type: "text/vtt" }));
        urls.push(src);
        const { label } = subtitles[index];
        return [{ label, language: languageOf(label), src }];
      });
      setTracks(loaded);
    });

    return () => {
      active = false;
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [subtitles]);

  return tracks;
}
