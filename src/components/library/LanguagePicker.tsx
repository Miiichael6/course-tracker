import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import { changeLanguage, language, LANGUAGE_CODES, LANGUAGES, t } from "../../i18n";
import Icon from "../Icon";

/** Button in the library bar that opens the list of languages, each one named in its own. */
export default function LanguagePicker() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);

  return (
    <div className="accent-picker" data-tour="language" ref={rootRef}>
      <button
        className="accent-picker__toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t("Idioma")}
        title={t("Idioma")}
      >
        <Icon name="globe" size={16} />
      </button>
      {open && (
        <div
          className="menu-list accent-picker__menu accent-picker__menu--languages"
          role="dialog"
          aria-label={t("Idioma")}
        >
          <ul role="radiogroup" aria-label={t("Idioma")}>
            {LANGUAGE_CODES.map((code) => (
              <li key={code}>
                <button role="radio" aria-checked={code === language} lang={code} onClick={() => changeLanguage(code)}>
                  <span>{LANGUAGES[code].name}</span>
                  {code === language && <Icon name="check" size={14} />}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
