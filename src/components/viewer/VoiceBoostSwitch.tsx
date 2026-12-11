import type { KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { usePlayerSlot } from "../../hooks/usePlayerSlot";
import { useVoiceBoost } from "../../hooks/useVoiceBoost";
import Icon from "../Icon";

/**
 * The settings menu's main page (gear in video, speed in audio). Video.js keeps it mounted while
 * closed; submenu pages carry [data-submenu].
 */
const SETTINGS_PAGE = ".media-menu-popup .media-menu-content:not([data-submenu])";

function placeLastInSettings(slot: HTMLElement, stage: HTMLElement) {
  const page = stage.querySelector(SETTINGS_PAGE);
  if (page && slot.parentElement !== page) page.appendChild(slot);
}

interface Props {
  /** Element that contains the player. */
  stage: HTMLElement | null;
}

/**
 * "Voz clara" switch at the end of the player's settings menu. It isn't one of the menu's own
 * items (the skin can't take them), so it handles its own click and Enter/Space.
 */
export default function VoiceBoostSwitch({ stage }: Props) {
  const slot = usePlayerSlot(stage, "voice-boost-slot", placeLastInSettings);
  const { enabled, toggle } = useVoiceBoost();

  if (!slot) return null;

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    toggle();
  };

  return createPortal(
    <div
      role="menuitemcheckbox"
      aria-checked={enabled}
      tabIndex={0}
      className="media-menu-trigger-item voice-boost-item"
      title={`Voz clara: ${enabled ? "activada" : "desactivada"}. Realza la voz e iguala el volumen`}
      onClick={toggle}
      onKeyDown={onKeyDown}
    >
      <Icon name="voice" className="media-menu-trigger-item-icon" />
      <span>Voz clara</span>
      <span className="media-menu-hint">
        <span className="voice-boost-switch" aria-hidden="true" />
      </span>
    </div>,
    slot,
  );
}
