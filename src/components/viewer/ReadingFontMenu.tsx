import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { t } from "../../i18n";
import { findReadingFont, READING_FONTS, type ReadingFontId } from "../../utils/readingStyle";
import Icon from "../Icon";

interface Props {
  font: ReadingFontId;
  onChange: (font: ReadingFontId) => void;
}

/** Font of the text lectures: a button with the current one and a menu where each font shows itself. */
export default function ReadingFontMenu({ font, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);
  const current = findReadingFont(font);

  const choose = (id: ReadingFontId) => {
    onChange(id);
    close();
  };

  return (
    <div className="reading-font" ref={rootRef}>
      <button
        className="reading-font__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="menu"
        title={t("Fuente del texto")}
      >
        <span style={{ fontFamily: current.stack }}>{current.label}</span>
        <Icon name="chevronDown" size={14} className="reading-font__chevron" />
      </button>
      {open && (
        <ul className="menu-list reading-font__menu" role="menu" aria-label={t("Fuente del texto")}>
          {READING_FONTS.map((option) => (
            <li key={option.id}>
              <button role="menuitemradio" aria-checked={option.id === font} onClick={() => choose(option.id)}>
                <span style={{ fontFamily: option.stack }}>{option.label}</span>
                {option.id === font && <Icon name="check" size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
