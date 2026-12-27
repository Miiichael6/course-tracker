import { createPortal } from "react-dom";
import { usePlayerSlot } from "../../hooks/usePlayerSlot";
import { tn } from "../../i18n";
import { LETTER_SECONDS } from "../../utils/shortcuts";

/**
 * The packaged video skin has no seek buttons, so this looks up its left-hand control group (an
 * internal class, hence @videojs/react is pinned) and portals them in right after play/pause.
 */
const CONTROL_GROUP = ".video-controls-primary";

/** The curved arrow of the skin's own seek icon (clockwise: forward). */
const SEEK_ICON_PATH =
  "M9 1a7.98 7.98 0 0 1 6.132 2.867l1.441-1.44a.25.25 0 0 1 .427.177V6.75a.25.25 0 0 1-.25.25h-4.146a.25.25 0 0 1-.177-.427L13.71 5.29A5.99 5.99 0 0 0 9 3a6 6 0 0 0-4.242 10.242l-1.415 1.415A8 8 0 0 1 9 1";

const BUTTONS = [
  { seconds: -LETTER_SECONDS, label: () => tn("Retroceder {n} segundos (J)", LETTER_SECONDS) },
  { seconds: LETTER_SECONDS, label: () => tn("Adelantar {n} segundos (L)", LETTER_SECONDS) },
];

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  onSeek: (seconds: number) => void;
}

function placeAfterPlay(slot: HTMLElement, stage: HTMLElement) {
  const group = stage.querySelector(CONTROL_GROUP);
  if (!group) return;
  const play = group.firstElementChild === slot ? null : group.firstElementChild;
  if (slot.parentElement !== group || (play && slot.previousElementSibling !== play)) {
    group.insertBefore(slot, play ? play.nextSibling : group.firstChild);
  }
}

/** −10 s and +10 s buttons beside play/pause, with the curved arrow of the skin. */
export default function SeekButtons({ stage, onSeek }: Props) {
  const slot = usePlayerSlot(stage, "seek-slot", placeAfterPlay);

  if (!slot) return null;

  return createPortal(
    BUTTONS.map(({ seconds, label }) => (
      <button
        key={seconds}
        type="button"
        className="media-button media-seek-button"
        aria-label={label()}
        title={label()}
        onClick={() => onSeek(seconds)}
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
