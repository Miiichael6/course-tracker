import { createPortal } from "react-dom";
import { useNoiseSuppression } from "../../hooks/useNoiseSuppression";
import { usePlayerSlot } from "../../hooks/usePlayerSlot";
import { useVoiceBoost } from "../../hooks/useVoiceBoost";
import { t } from "../../i18n";
import MenuSwitchItem from "./MenuSwitchItem";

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
 * "Voz clara" and "Quitar ruido" switches at the end of the player's settings menu. "Quitar ruido"
 * only shows once RNNoise has loaded.
 */
export default function VoiceSwitches({ stage }: Props) {
  const slot = usePlayerSlot(stage, "voice-switches-slot", placeLastInSettings);
  const voiceBoost = useVoiceBoost();
  const noiseSuppression = useNoiseSuppression();

  if (!slot) return null;

  return createPortal(
    <>
      <MenuSwitchItem
        icon="voice"
        label={t("Voz clara")}
        description={t("Realza la voz e iguala el volumen")}
        checked={voiceBoost.enabled}
        onToggle={voiceBoost.toggle}
      />
      {noiseSuppression.available && (
        <MenuSwitchItem
          icon="denoise"
          label={t("Quitar ruido")}
          description={t("Quita el ruido de fondo constante: aire acondicionado, ventilador, soplido del micrófono")}
          checked={noiseSuppression.enabled}
          onToggle={noiseSuppression.toggle}
        />
      )}
    </>,
    slot,
  );
}
