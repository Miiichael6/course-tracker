import { useEffect, useState } from "react";

/** Plain text of a cue: tags stripped and entities decoded by the browser's WebVTT parser. */
function cueText(cue: TextTrackCue): string {
  return cue instanceof VTTCue ? (cue.getCueAsHTML().textContent ?? "") : "";
}

function showingTrack(video: HTMLVideoElement): TextTrack | null {
  return (
    Array.from(video.textTracks).find(
      (track) => track.mode === "showing" && (track.kind === "subtitles" || track.kind === "captions"),
    ) ?? null
  );
}

/**
 * Lines of the subtitle cues showing right now, from the track the Video.js menu turned on.
 * The app paints them itself (the native rendering is hidden) so they can be moved.
 */
export function useActiveCues(video: HTMLVideoElement | null): string[] {
  const [lines, setLines] = useState<string[]>([]);

  useEffect(() => {
    if (!video) return;
    let track: TextTrack | null = null;

    const readCues = () => {
      const active = track?.activeCues ? Array.from(track.activeCues) : [];
      setLines(active.map(cueText).filter((text) => text.trim() !== ""));
    };

    // The menu changes track modes; follow whichever track is showing.
    const followShowingTrack = () => {
      track?.removeEventListener("cuechange", readCues);
      track = showingTrack(video);
      track?.addEventListener("cuechange", readCues);
      readCues();
    };

    followShowingTrack();
    video.textTracks.addEventListener("change", followShowingTrack);
    video.textTracks.addEventListener("addtrack", followShowingTrack);
    return () => {
      track?.removeEventListener("cuechange", readCues);
      video.textTracks.removeEventListener("change", followShowingTrack);
      video.textTracks.removeEventListener("addtrack", followShowingTrack);
    };
  }, [video]);

  return lines;
}
