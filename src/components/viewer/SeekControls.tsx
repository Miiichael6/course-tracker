import { createPortal } from "react-dom";
import { HOLD_SPEED, useHoldSpeed } from "../../hooks/useHoldSpeed";
import { usePlayerSlot } from "../../hooks/usePlayerSlot";
import { useSeekSteps } from "../../hooks/useSeekSteps";
import { seekLabel } from "../../utils/playback";
import SeekButtons from "./SeekButtons";

/** Internal class of the packaged skin, hence @videojs/react is pinned. */
const TIME_SLIDER = ".media-time-slider";

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  media: HTMLMediaElement | null;
}

function placeInSlider(slot: HTMLElement, stage: HTMLElement) {
  const slider = stage.querySelector(TIME_SLIDER);
  if (slider && slot.parentElement !== slider) slider.appendChild(slot);
}

/**
 * Jumps with the arrows, J / L and the buttons. As on YouTube, the seek bar's thumb grows into a
 * bubble with the seconds jumped ("+5", "+10"…), or into a "2x" pill while the video is held down. Render it inside the Video.js player.
 */
export default function SeekControls({ stage, media }: Props) {
  const slot = usePlayerSlot(stage, "seek-bubble-slot", placeInSlider);
  const { jump, seekBy } = useSeekSteps(stage, media);
  const holding = useHoldSpeed(stage, media);

  return (
    <>
      <SeekButtons stage={stage} onSeek={seekBy} />
      {slot &&
        createPortal(
          <>
            <span
              className={`seek-bubble ${jump.visible && !holding ? "seek-bubble--visible" : ""}`}
              aria-hidden="true"
            >
              {seekLabel(jump.total)}
            </span>
            <span
              className={`seek-bubble seek-bubble--speed ${holding ? "seek-bubble--visible" : ""}`}
              aria-hidden="true"
            >
              {HOLD_SPEED}x
              <svg width="16" height="12" viewBox="0 0 16 12" fill="currentColor" stroke="currentColor" strokeLinejoin="round">
                <path d="M1 1.5v9L7.5 6zM8.5 1.5v9L15 6z" />
              </svg>
            </span>
          </>,
          slot,
        )}
    </>
  );
}
