import { useCallback, useRef, useState, type CSSProperties } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { ACCENT_COLORS, findAccent, type AccentColor, type AccentId } from "../../utils/accentPalette";
import { findWallpaper, WALLPAPERS, type WallpaperId } from "../../utils/wallpapers";
import Icon from "../Icon";

interface Props {
  accent: AccentId;
  onAccentChange: (accent: AccentId) => void;
  wallpaper: WallpaperId | null;
  onWallpaperChange: (wallpaper: WallpaperId | null) => void;
}

/** Both tones go to CSS, which shows the one of the current light/dark scheme. */
const swatchTones = (color: AccentColor) =>
  ({ "--swatch-light": color.light.accent, "--swatch-dark": color.dark.accent }) as CSSProperties;

/**
 * Button in the library bar that opens the theme panel: the accent color and the wallpaper of the
 * whole interface. It stays open while choosing, so the options can be tried one after another.
 */
export default function ThemePicker({ accent, onAccentChange, wallpaper, onWallpaperChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);
  const current = findAccent(accent);
  const currentWallpaper = findWallpaper(wallpaper);

  return (
    <div className="accent-picker" ref={rootRef}>
      <button
        className="accent-picker__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        title={`Tema: ${current.label}, fondo ${currentWallpaper?.label ?? "ninguno"}`}
      >
        <span className="accent-picker__swatch accent-picker__swatch--current" />
      </button>
      {open && (
        <div className="menu-list accent-picker__menu" role="dialog" aria-label="Tema">
          <p className="accent-picker__heading" id="theme-color-heading">
            Color
          </p>
          <ul role="radiogroup" aria-labelledby="theme-color-heading">
            {ACCENT_COLORS.map((color) => (
              <li key={color.id}>
                <button role="radio" aria-checked={color.id === accent} onClick={() => onAccentChange(color.id)}>
                  <span className="accent-picker__swatch" style={swatchTones(color)} />
                  <span>{color.label}</span>
                  {color.id === accent && <Icon name="check" size={14} />}
                </button>
              </li>
            ))}
          </ul>

          <p className="accent-picker__heading" id="theme-wallpaper-heading">
            Fondo
          </p>
          <div className="wallpaper-grid" role="radiogroup" aria-labelledby="theme-wallpaper-heading">
            <button
              className="wallpaper-grid__tile wallpaper-grid__tile--none"
              role="radio"
              aria-checked={wallpaper === null}
              onClick={() => onWallpaperChange(null)}
              title="Sin fondo"
            >
              <span>Ninguno</span>
            </button>
            {WALLPAPERS.map((item) => (
              <button
                key={item.id}
                className="wallpaper-grid__tile"
                role="radio"
                aria-checked={item.id === wallpaper}
                aria-label={item.label}
                title={item.label}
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
