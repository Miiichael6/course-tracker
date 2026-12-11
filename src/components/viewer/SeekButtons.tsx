import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

/**
 * The packaged video skin has no seek buttons, so this looks up its left-hand control group (an
 * internal class, hence @videojs/react is pinned) and portals them in right after play/pause.
 *
 * A click presses the skin's own ←/→ hotkey (10 s), so the jump shows Video.js's on-screen seek
 * indicator ("+10 s", adding up on repeated clicks) just like the keyboard. If no hotkey takes the
 * key, the button seeks the media itself.
 */
const CONTROL_GROUP = ".video-controls-primary";
const SEEK_SECONDS = 10;

/** The curved arrow of the skin's own seek icon (clockwise: forward). */
const SEEK_ICON_PATH =
  "M9 1a7.98 7.98 0 0 1 6.132 2.867l1.441-1.44a.25.25 0 0 1 .427.177V6.75a.25.25 0 0 1-.25.25h-4.146a.25.25 0 0 1-.177-.427L13.71 5.29A5.99 5.99 0 0 0 9 3a6 6 0 0 0-4.242 10.242l-1.415 1.415A8 8 0 0 1 9 1";

const BUTTONS = [
  { seconds: -SEEK_SECONDS, key: "ArrowLeft", label: `Retroceder ${SEEK_SECONDS} segundos (← o J)` },
  { seconds: SEEK_SECONDS, key: "ArrowRight", label: `Adelantar ${SEEK_SECONDS} segundos (→ o L)` },
];

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  media: HTMLMediaElement | null;
}

function seek(button: HTMLElement, key: string, seconds: number, media: HTMLMediaElement) {
  const press = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
  // The hotkey handler calls preventDefault, which makes dispatchEvent return false.
  if (!button.dispatchEvent(press)) return;
  const end = Number.isFinite(media.duration) ? media.duration : Infinity;
  media.currentTime = Math.min(Math.max(0, media.currentTime + seconds), end);
}

/** −10 s and +10 s buttons beside play/pause, with the curved arrow of the skin. */
export default function SeekButtons({ stage, media }: Props) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!stage) return;
    const holder = document.createElement("span");
    holder.className = "seek-slot";

    const place = () => {
      const group = stage.querySelector(CONTROL_GROUP);
      if (!group) return;
      const play = group.firstElementChild === holder ? null : group.firstElementChild;
      if (holder.parentElement !== group || (play && holder.previousElementSibling !== play)) {
        group.insertBefore(holder, play ? play.nextSibling : group.firstChild);
      }
    };

    // The controls may render after the player mounts.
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

  if (!slot || !media) return null;

  return createPortal(
    BUTTONS.map(({ seconds, key, label }) => (
      <button
        key={seconds}
        type="button"
        className="media-button media-seek-button"
        aria-label={label}
        title={label}
        onClick={(event) => seek(event.currentTarget, key, seconds, media)}
      >
        <span className="media-seek-button-content">
          <svg
            className={`media-button-icon ${seconds < 0 ? "media-seek-button-backward-icon" : ""}`}
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d={SEEK_ICON_PATH} />
          </svg>
          <span
            className={`media-seek-button-label ${
              seconds < 0 ? "media-seek-button-backward-label" : "media-seek-button-forward-label"
            }`}
            aria-hidden="true"
          >
            {Math.abs(seconds)}
          </span>
        </span>
      </button>
    )),
    slot,
  );
}
