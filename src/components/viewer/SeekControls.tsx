import { createPortal } from "react-dom";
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
 * bubble with the seconds jumped ("+5", "+10"…). Render it inside the Video.js player.
 */
export default function SeekControls({ stage, media }: Props) {
  const slot = usePlayerSlot(stage, "seek-bubble-slot", placeInSlider);
  const { jump, seekBy } = useSeekSteps(stage, media);

  return (
    <>
      <SeekButtons stage={stage} onSeek={seekBy} />
      {slot &&
        createPortal(
          <span className={`seek-bubble ${jump.visible ? "seek-bubble--visible" : ""}`} aria-hidden="true">
            {seekLabel(jump.total)}
          </span>,
          slot,
        )}
    </>
  );
}
