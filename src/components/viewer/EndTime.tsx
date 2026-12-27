import { createPortal } from "react-dom";
import { useEndTime } from "../../hooks/useEndTime";
import { usePlayerSlot } from "../../hooks/usePlayerSlot";
import { t } from "../../i18n";

/** Internal classes of the packaged video and audio skins, hence @videojs/react is pinned. */
const TIME_GROUP = ".video-time-slider-group, .audio-time-slider-group";

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  media: HTMLMediaElement | null;
}

function placeAfterRemaining(slot: HTMLElement, stage: HTMLElement) {
  const group = stage.querySelector(TIME_GROUP);
  if (group && group.lastElementChild !== slot) group.appendChild(slot);
}

/** "Termina 3:45 p. m.": the hour the lecture will end, beside the time left. */
export default function EndTime({ stage, media }: Props) {
  const slot = usePlayerSlot(stage, "end-time-slot", placeAfterRemaining);
  const time = useEndTime(media);

  if (!slot || !time) return null;
  return createPortal(
    <span className="end-time" title={t("Hora a la que termina si sigues viendo desde aquí")}>
      {t("Termina {time}", { time })}
    </span>,
    slot,
  );
}
