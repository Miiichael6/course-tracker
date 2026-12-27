import { playSound } from "../../audio/gameSounds";
import { useGameSounds } from "../../hooks/useGameSounds";
import { t } from "../../i18n";
import Icon from "../Icon";

/** Turns the sounds of the minigames on and off. */
export default function SoundToggle() {
  const { enabled, toggle } = useGameSounds();
  const press = () => {
    toggle();
    // Silent when it was just turned off.
    playSound("select");
  };
  return (
    <button
      className="icon-button"
      onClick={press}
      aria-label={t("Sonidos")}
      aria-pressed={enabled}
      title={enabled ? t("Silenciar sonidos") : t("Activar sonidos")}
    >
      <Icon name={enabled ? "sound" : "soundOff"} size={18} />
    </button>
  );
}
