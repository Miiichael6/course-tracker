import { useEffect, useState } from "react";
import { t } from "../../i18n";
import Icon from "../Icon";
import NoteEditor from "../notes/NoteEditor";

export interface NoteOverlayProps {
  /** "Clase 12. Título", shown as the panel's heading. */
  title: string;
  text: string;
  onChange: (text: string) => void;
}

/**
 * Corner button over the video that opens the lecture's note as a floating panel. It lives inside
 * the Video.js skin so it stays in fullscreen; it shows with the player controls (or while open).
 * `data-interactive` keeps Video.js from reading clicks and drags here as play/pause.
 */
type PanelState = "closed" | "open" | "closing";

export default function NoteOverlay({ title, text, onChange }: NoteOverlayProps) {
  // "closing" keeps the panel mounted while it animates out.
  const [panel, setPanel] = useState<PanelState>("closed");
  const open = panel === "open";
  const close = () => setPanel((state) => (state === "open" ? "closing" : state));

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => event.key === "Escape" && close();
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const label = open ? t("Ocultar la nota de la clase") : t("Mostrar la nota de la clase");
  const hasNote = text.trim().length > 0;

  return (
    <div className={`note-overlay ${open ? "note-overlay--open" : ""}`} data-interactive>
      <button
        type="button"
        className="note-overlay__toggle"
        onClick={() => (open ? close() : setPanel("open"))}
        aria-expanded={open}
        aria-label={label}
        title={label}
      >
        <Icon name="note" size={18} />
        {hasNote && !open && <span className="note-overlay__dot" aria-hidden="true" />}
      </button>
      {panel !== "closed" && (
        <div
          className={`note-overlay__window ${panel === "closing" ? "note-overlay__window--closing" : ""}`}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget && panel === "closing") setPanel("closed");
          }}
        >
          <NoteEditor
            compact
            autoFocus
            note={text}
            onChange={onChange}
            heading={
              <span className="note-overlay__title">
                <Icon name="note" size={16} />
                <span>{title}</span>
              </span>
            }
          />
        </div>
      )}
    </div>
  );
}
