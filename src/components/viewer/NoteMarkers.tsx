import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { t } from "../../i18n";
import { noteMoments } from "../../utils/timestamps";

/**
 * The packaged Video.js skin has no slot in its seek bar, so this looks up the time slider (an
 * internal class, hence @videojs/react is pinned) and portals the markers into it. Its pointer
 * handlers are React props, and React events follow the component tree, so pressing a marker
 * doesn't start a drag of the slider.
 */
const TIME_SLIDER = ".media-time-slider";

/** Near the ends the tooltip is aligned to the marker's side, so it isn't cut by the player. */
const EDGE_PERCENT = 12;

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  media: HTMLMediaElement | null;
  /** The lecture's note: its [mm:ss] marks become markers. */
  note: string;
}

/** The note's time marks on the video's seek bar: hover shows what was written, a click jumps there. */
export default function NoteMarkers({ stage, media, note }: Props) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [duration, setDuration] = useState(0);
  const moments = useMemo(() => noteMoments(note), [note]);

  useEffect(() => {
    if (!stage) return;
    const holder = document.createElement("div");
    holder.className = "note-markers";
    // Keeps Video.js from reading a click on a marker as play/pause.
    holder.dataset.interactive = "";

    const place = () => {
      const slider = stage.querySelector(TIME_SLIDER);
      if (slider && holder.parentElement !== slider) slider.appendChild(holder);
    };

    // The controls may render after the player mounts, and again when they change layout.
    const observer = new MutationObserver(place);
    observer.observe(stage, { childList: true, subtree: true });
    place();
    setSlot(holder);

    return () => {
      observer.disconnect();
      holder.remove();
      setSlot(null);
    };
  }, [stage]);

  useEffect(() => {
    if (!media) return;
    const read = () => setDuration(Number.isFinite(media.duration) ? media.duration : 0);
    read();
    media.addEventListener("durationchange", read);
    media.addEventListener("loadedmetadata", read);
    return () => {
      media.removeEventListener("durationchange", read);
      media.removeEventListener("loadedmetadata", read);
    };
  }, [media]);

  if (!slot || !media || duration <= 0) return null;
  const onBar = moments.filter((moment) => moment.seconds <= duration);
  if (onBar.length === 0) return null;

  return createPortal(
    onBar.map((moment, index) => {
      const percent = (moment.seconds / duration) * 100;
      const side = percent < EDGE_PERCENT ? "start" : percent > 100 - EDGE_PERCENT ? "end" : "center";
      return (
        <button
          key={`${moment.seconds}-${index}`}
          type="button"
          tabIndex={-1}
          className="note-marker"
          data-side={side}
          style={{ left: `${percent}%` }}
          aria-label={t("Ir a {time}", { time: moment.text ? `${moment.label}: ${moment.text}` : moment.label })}
          onClick={(event) => {
            event.stopPropagation();
            media.currentTime = moment.seconds;
          }}
        >
          <span className="note-marker__tip" aria-hidden="true">
            <span className="note-marker__time">{moment.label}</span>
            {moment.text && <span className="note-marker__text">{moment.text}</span>}
          </span>
        </button>
      );
    }),
    slot,
  );
}
