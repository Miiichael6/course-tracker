import { createPortal } from "react-dom";
import { usePlayerSlot } from "../../hooks/usePlayerSlot";
import { t } from "../../i18n";
import { SHORTCUT_HINTS } from "../../utils/shortcuts";
import Icon from "../Icon";

/**
 * The packaged Video.js skin has no slot for extra controls, so this looks up its right-hand control group
 * (an internal class, hence @videojs/react is pinned) and portals the button in before fullscreen.
 */
const CONTROL_GROUP = ".video-controls-secondary";

function placeBeforeFullscreen(slot: HTMLElement, stage: HTMLElement) {
  const group = stage.querySelector(CONTROL_GROUP);
  if (group && slot.parentElement !== group) group.insertBefore(slot, group.lastElementChild);
}

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
  active: boolean;
  onToggle: () => void;
}

export default function TheaterButton({ stage, active, onToggle }: Props) {
  const slot = usePlayerSlot(stage, "theater-slot", placeBeforeFullscreen);

  if (!slot) return null;

  const label = `${active ? t("Salir del modo cine") : t("Activar el modo cine")} (${SHORTCUT_HINTS.toggleTheater()})`;
  return createPortal(
    <button
      type="button"
      className="media-button"
      onClick={onToggle}
      aria-pressed={active}
      aria-label={label}
      title={label}
    >
      <Icon name={active ? "theaterExit" : "theater"} className="media-button-icon" />
    </button>,
    slot,
  );
}
