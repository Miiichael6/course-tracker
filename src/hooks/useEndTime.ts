import { useEffect, useState } from "react";
import { endsAt, steadyEnd } from "../utils/playback";

/** While paused or buffering the end moves away with the clock, and no media event tells. */
const REFRESH_MS = 1000;

const MEDIA_EVENTS = ["loadedmetadata", "durationchange", "seeking", "seeked", "ratechange", "play", "pause", "ended"];

/** No locale: the hour is written as in the computer's language (12 or 24 hours). */
const clock = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

/** Hour of the computer's clock at which `media` will end, kept up to date; null when it has ended or isn't loaded. */
export function useEndTime(media: HTMLMediaElement | null): string | null {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!media) return;
    let end: number | null = null;
    const update = () => {
      end = steadyEnd(end, endsAt(Date.now(), media.currentTime, media.duration, media.playbackRate));
      setLabel(end === null ? null : clock.format(end));
    };

    update();
    const timer = window.setInterval(update, REFRESH_MS);
    MEDIA_EVENTS.forEach((name) => media.addEventListener(name, update));
    return () => {
      window.clearInterval(timer);
      MEDIA_EVENTS.forEach((name) => media.removeEventListener(name, update));
    };
  }, [media]);

  return label;
}
