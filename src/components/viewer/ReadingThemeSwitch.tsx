import type { CSSProperties } from "react";
import { t } from "../../i18n";
import { TEXT_THEMES, type TextTheme } from "../../utils/readingStyle";
import Icon, { type IconName } from "../Icon";

const OPTIONS: Record<TextTheme, { icon: IconName; label: () => string }> = {
  light: { icon: "sun", label: () => t("Fondo claro") },
  dark: { icon: "moon", label: () => t("Fondo oscuro") },
  image: { icon: "image", label: () => t("Fondo con tu imagen") },
};

interface Props {
  theme: TextTheme;
  hasBackground: boolean;
  onChange: (theme: TextTheme) => void;
  /** Choose (or replace) the background image. */
  onPickBackground: () => void;
}

/** Sun / moon / picture switch; a pill slides under the active one. */
export default function ReadingThemeSwitch({ theme, hasBackground, onChange, onPickBackground }: Props) {
  const select = (option: TextTheme) => {
    // The picture button asks for an image the first time, and again when it's already showing.
    if (option === "image" && (!hasBackground || theme === "image")) onPickBackground();
    else onChange(option);
  };

  const titleOf = (option: TextTheme) =>
    option === "image" && theme === "image" ? t("Cambiar la imagen de fondo") : OPTIONS[option].label();

  return (
    <div
      className="reading-theme"
      role="radiogroup"
      aria-label={t("Fondo del texto")}
      style={{ "--active-index": TEXT_THEMES.indexOf(theme) } as CSSProperties}
    >
      <span className="reading-theme__thumb" aria-hidden="true" />
      {TEXT_THEMES.map((option) => (
        <button
          key={option}
          role="radio"
          aria-checked={option === theme}
          className={`reading-theme__option ${option === theme ? "is-active" : ""}`}
          onClick={() => select(option)}
          title={titleOf(option)}
          aria-label={titleOf(option)}
        >
          <Icon name={OPTIONS[option].icon} size={16} />
        </button>
      ))}
    </div>
  );
}
