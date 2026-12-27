import { useCallback, useRef, useState, type CSSProperties } from "react";
import { useColorScheme } from "../../hooks/useColorScheme";
import { useDarkScheme } from "../../hooks/useDarkScheme";
import { useDismiss } from "../../hooks/useDismiss";
import { t } from "../../i18n";
import { ACCENT_COLORS, type AccentColor, type AccentId } from "../../utils/accentPalette";
import type { ColorScheme } from "../../utils/preferences";
import { SHADOW_STYLES, shadowVariables, type ShadowStyle } from "../../utils/shadowPattern";
import { WALLPAPERS, type WallpaperId } from "../../utils/wallpapers";
import Icon from "../Icon";

interface Props {
  accent: AccentId;
  onAccentChange: (accent: AccentId) => void;
  shadow: ShadowStyle;
  onShadowChange: (shadow: ShadowStyle) => void;
  wallpaper: WallpaperId | null;
  onWallpaperChange: (wallpaper: WallpaperId | null) => void;
}

const SCHEMES: { value: ColorScheme; label: () => string }[] = [
  { value: null, label: () => t("Windows") },
  { value: "light", label: () => t("Claro") },
  { value: "dark", label: () => t("Oscuro") },
];

/** Corners of the samples in the shadow picker (`.shadow-grid__sample`), in px. */
const SAMPLE_RADII = { small: 4, big: 4 };

/** Both tones go to CSS, which shows the one of the current light/dark scheme. */
const swatchTones = (color: AccentColor) =>
  ({ "--swatch-light": color.light.accent, "--swatch-dark": color.dark.accent }) as CSSProperties;

/**
 * Button in the library bar that opens the theme panel: light or dark mode, the accent color, the
 * shadows and the wallpaper of the whole interface. It stays open while choosing, so the options can be tried one after another.
 */
export default function ThemePicker({
  accent,
  onAccentChange,
  shadow,
  onShadowChange,
  wallpaper,
  onWallpaperChange,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const [scheme, setScheme] = useColorScheme();
  const dark = useDarkScheme();
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);

  return (
    <div className="accent-picker" data-tour="theme" ref={rootRef}>
      <button
        className="accent-picker__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={t("Tema: modo claro u oscuro, color, sombra y fondo")}
      >
        <Icon name="palette" size={16} />
      </button>
      {open && (
        <div className="menu-list accent-picker__menu" role="dialog" aria-label={t("Tema")}>
          <p className="accent-picker__heading" id="theme-scheme-heading">
            {t("Modo")}
          </p>
          <div
            className="segmented accent-picker__scheme"
            role="radiogroup"
            aria-labelledby="theme-scheme-heading"
            style={
              {
                "--options": SCHEMES.length,
                "--selected": SCHEMES.findIndex(({ value }) => value === scheme),
              } as CSSProperties
            }
          >
            {SCHEMES.map(({ value, label }) => (
              <button
                key={String(value)}
                className={`segmented__option ${value === scheme ? "is-selected" : ""}`}
                role="radio"
                aria-checked={value === scheme}
                title={value ? undefined : t("Igual que Windows")}
                onClick={() => setScheme(value)}
              >
                {label()}
              </button>
            ))}
          </div>

          <p className="accent-picker__heading" id="theme-color-heading">
            {t("Color")}
          </p>
          <ul className="accent-picker__colors" role="radiogroup" aria-labelledby="theme-color-heading">
            {ACCENT_COLORS.map((color) => (
              <li key={color.id}>
                <button role="radio" aria-checked={color.id === accent} onClick={() => onAccentChange(color.id)}>
                  <span className="accent-picker__swatch" style={swatchTones(color)} />
                  <span>{color.label()}</span>
                  {color.id === accent && <Icon name="check" size={14} />}
                </button>
              </li>
            ))}
          </ul>

          <p className="accent-picker__heading" id="theme-shadow-heading">
            {t("Sombra")}
          </p>
          <div className="shadow-grid" role="radiogroup" aria-labelledby="theme-shadow-heading">
            {SHADOW_STYLES.map((style) => (
              <button
                key={style.id}
                className="shadow-grid__tile"
                role="radio"
                aria-checked={style.id === shadow}
                title={style.title()}
                style={shadowVariables(style.id, accent, dark, SAMPLE_RADII) as CSSProperties}
                onClick={() => onShadowChange(style.id)}
              >
                <span className="shadow-grid__samples">
                  <span className="shadow-grid__sample" />
                  {style.id === "mixed" && <span className="shadow-grid__sample shadow-grid__sample--big" />}
                </span>
                {style.label()}
              </button>
            ))}
          </div>

          <p className="accent-picker__heading" id="theme-wallpaper-heading">
            {t("Fondo")}
          </p>
          <div className="wallpaper-grid" role="radiogroup" aria-labelledby="theme-wallpaper-heading">
            <button
              className="wallpaper-grid__tile wallpaper-grid__tile--none"
              role="radio"
              aria-checked={wallpaper === null}
              onClick={() => onWallpaperChange(null)}
              title={t("Sin fondo")}
            >
              <span>{t("Ninguno")}</span>
            </button>
            {WALLPAPERS.map((item) => (
              <button
                key={item.id}
                className="wallpaper-grid__tile"
                role="radio"
                aria-checked={item.id === wallpaper}
                aria-label={item.label()}
                title={item.label()}
                style={{ backgroundImage: `url("${item.src}")` }}
                onClick={() => onWallpaperChange(item.id)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
