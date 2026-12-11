import { useCallback, useRef, useState, type CSSProperties } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { ACCENT_COLORS, findAccent, type AccentColor, type AccentId } from "../../utils/accentPalette";
import Icon from "../Icon";

interface Props {
  accent: AccentId;
  onChange: (accent: AccentId) => void;
}

/** Both tones go to CSS, which shows the one of the current light/dark scheme. */
const swatchTones = (color: AccentColor) =>
  ({ "--swatch-light": color.light.accent, "--swatch-dark": color.dark.accent }) as CSSProperties;

/** Button in the library bar that opens the list of accent colors for the whole interface. */
export default function AccentPicker({ accent, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);
  const current = findAccent(accent);

  const choose = (id: AccentId) => {
    onChange(id);
    close();
  };

  return (
    <div className="accent-picker" ref={rootRef}>
      <button
        className="accent-picker__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={`Color de la interfaz: ${current.label}`}
      >
        <span className="accent-picker__swatch accent-picker__swatch--current" />
      </button>
      {open && (
        <ul className="menu-list accent-picker__menu" role="menu" aria-label="Color de la interfaz">
          {ACCENT_COLORS.map((color) => (
            <li key={color.id}>
              <button role="menuitemradio" aria-checked={color.id === accent} onClick={() => choose(color.id)}>
                <span className="accent-picker__swatch" style={swatchTones(color)} />
                <span>{color.label}</span>
                {color.id === accent && <Icon name="check" size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
