import {
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { seekActiveMedia, useActiveMedia } from "../../hooks/useActiveMedia";
import { useNoteFormat } from "../../hooks/useNoteFormat";
import { t } from "../../i18n";
import { highlightMarkdown } from "../../utils/markdownHighlight";
import { iconSvg, renderNoteMarkdown } from "../../utils/noteMarkdown";
import { NOTE_FORMATS, type NoteFormat, type NoteView } from "../../utils/preferences";
import { formatTimestamp } from "../../utils/timestamps";
import Icon, { type IconName } from "../Icon";
import NoteMoments from "./NoteMoments";

const FORMAT_LABELS: Record<NoteFormat, string> = { txt: "TXT", md: "MD" };
const VIEW_OPTIONS: Record<NoteView, { label: () => string; icon: IconName }> = {
  edit: { label: () => t("Escribir"), icon: "pencil" },
  preview: { label: () => t("Vista previa"), icon: "eye" },
  moments: { label: () => t("Momentos"), icon: "clock" },
};

/** Preview only exists for markdown; plain text is written or listed by moments. */
const VIEWS_BY_FORMAT: Record<NoteFormat, NoteView[]> = {
  txt: ["edit", "moments"],
  md: ["edit", "preview", "moments"],
};

const MARK_SHORTCUT = "Ctrl+M";

interface Props {
  /** Heading shown left of the format switches. */
  heading: ReactNode;
  note: string;
  onChange: (text: string) => void;
  /** Tighter layout for the panel over the video. */
  compact?: boolean;
  autoFocus?: boolean;
}

const COPIED_FOR_MS = 1500;

/** Clicks in the preview (rendered as html, so handled by delegation): time marks and copy buttons. */
function handlePreviewClick(event: MouseEvent<HTMLElement>) {
  const mark = (event.target as HTMLElement).closest<HTMLElement>("[data-seek]");
  if (mark) {
    seekActiveMedia(Number(mark.dataset.seek));
    return;
  }
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>("[data-copy-code]");
  const code = button?.closest(".note-code")?.querySelector("code")?.textContent;
  if (!button || code == null) return;
  const show = (icon: "check" | "alert", label: string) => {
    button.innerHTML = iconSvg(icon, 14);
    button.title = label;
    button.setAttribute("aria-label", label);
    button.classList.add(icon === "check" ? "is-copied" : "is-failed");
    setTimeout(() => {
      button.innerHTML = iconSvg("copy", 14);
      button.title = t("Copiar código");
      button.setAttribute("aria-label", t("Copiar código"));
      button.classList.remove("is-copied", "is-failed");
    }, COPIED_FOR_MS);
  };
  navigator.clipboard.writeText(code).then(
    () => show("check", t("¡Copiado!")),
    () => show("alert", t("No se pudo copiar")),
  );
}

/**
 * A lecture's note, saved as it's typed: plain text or markdown, with a readable preview for
 * markdown. While its lecture plays, "Marca" (Ctrl+M) writes the current time as [mm:ss]; marks
 * jump the player there from the preview and from the Momentos list.
 */
export default function NoteEditor({ heading, note, onChange, compact = false, autoFocus = false }: Props) {
  const { format, view: chosenView, setFormat, setView } = useNoteFormat();
  const markdown = format === "md";
  const views = VIEWS_BY_FORMAT[format];
  const view = views.includes(chosenView) ? chosenView : "edit";
  const previewing = view === "preview";
  const editing = view === "edit";
  const preview = useMemo(() => (previewing ? renderNoteMarkdown(note) : ""), [previewing, note]);
  const highlighted = useMemo(() => (markdown && editing ? highlightMarkdown(note) : ""), [markdown, editing, note]);
  const highlightRef = useRef<HTMLPreElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  // Where the caret goes once the note with the new mark comes back as `note`.
  const pendingCaret = useRef<number | null>(null);
  const media = useActiveMedia();

  useLayoutEffect(() => {
    const input = inputRef.current;
    if (pendingCaret.current === null || !input) return;
    input.focus();
    input.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = null;
  });

  /** Writes [mm:ss] of the playing lecture at the caret (at the end when not editing), on its own line. */
  const insertMark = () => {
    if (!media) return;
    const input = inputRef.current;
    const at = editing && input ? input.selectionStart : note.length;
    const until = editing && input ? input.selectionEnd : note.length;
    const before = note.slice(0, at);
    const lineStart = before === "" || before.endsWith("\n");
    const mark = `${lineStart ? "" : "\n"}[${formatTimestamp(media.currentTime)}] `;
    pendingCaret.current = at + mark.length;
    onChange(before + mark + note.slice(until));
    if (!editing) setView("edit");
  };

  const onInputKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.ctrlKey && !event.shiftKey && !event.altKey && event.key.toLowerCase() === "m") {
      event.preventDefault();
      insertMark();
    }
  };

  return (
    <div className={`note-editor ${compact ? "note-editor--compact" : ""}`}>
      <div className="note-editor__header">
        {heading}
        <div className="note-editor__controls">
          <div
            className="segmented segmented--small"
            role="radiogroup"
            aria-label={t("Modo de la nota")}
            style={{ "--options": views.length, "--selected": views.indexOf(view) } as CSSProperties}
          >
            {views.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={view === option}
                className={`segmented__option ${view === option ? "is-selected" : ""}`}
                onClick={() => setView(option)}
              >
                <Icon name={VIEW_OPTIONS[option].icon} size={12} />
                {VIEW_OPTIONS[option].label()}
              </button>
            ))}
          </div>
          <div
            className="segmented segmented--small"
            role="radiogroup"
            aria-label={t("Formato de la nota")}
            style={{ "--options": NOTE_FORMATS.length, "--selected": NOTE_FORMATS.indexOf(format) } as CSSProperties}
          >
            {NOTE_FORMATS.map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={format === option}
                className={`segmented__option ${format === option ? "is-selected" : ""}`}
                onClick={() => setFormat(option)}
                title={option === "md" ? t("Markdown: **negrita**, # títulos, - listas…") : t("Texto plano")}
              >
                {FORMAT_LABELS[option]}
              </button>
            ))}
          </div>
          {media && (
            <button
              type="button"
              className="note-editor__mark"
              onClick={insertMark}
              title={t("Escribir el minuto actual del vídeo ({shortcut})", { shortcut: MARK_SHORTCUT })}
            >
              <Icon name="clock" size={12} />
              {t("Marcar minuto")}
            </button>
          )}
        </div>
      </div>

      {view === "moments" ? (
        <NoteMoments note={note} canSeek={media !== null} onSeek={seekActiveMedia} />
      ) : previewing ? (
        note.trim() ? (
          <div
            className="note-editor__preview note-markdown"
            onClick={handlePreviewClick}
            onDoubleClick={(event) => {
              if (!(event.target as HTMLElement).closest(".note-code__bar, [data-seek]")) setView("edit");
            }}
            title={t("Doble clic para editar")}
            // Rendered by utils/noteMarkdown: raw html escaped, only safe links.
            dangerouslySetInnerHTML={{ __html: preview }}
          />
        ) : (
          <p className="note-editor__preview note-editor__preview--empty muted">
            {t("Nada que mostrar todavía. Pasa a «Escribir» para empezar tu nota.")}
          </p>
        )
      ) : (
        <div className={`note-editor__field ${markdown ? "note-editor__field--md" : ""}`}>
          {markdown && (
            <pre
              ref={highlightRef}
              className="note-editor__highlight"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: highlighted }}
            />
          )}
          <textarea
            ref={inputRef}
            className="note-editor__input"
            value={note}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={onInputKeyDown}
            // The colored copy behind follows the textarea's scroll.
            onScroll={(event) => {
              if (!highlightRef.current) return;
              highlightRef.current.scrollTop = event.currentTarget.scrollTop;
              highlightRef.current.scrollLeft = event.currentTarget.scrollLeft;
            }}
            placeholder={
              markdown
                ? t("Escribe en Markdown: # Título, **negrita**, - lista, `código`… {shortcut} marca el minuto. Se guarda solo.", { shortcut: MARK_SHORTCUT })
                : t("Escribe aquí tus apuntes de esta clase. {shortcut} marca el minuto del vídeo. Se guardan solos.", { shortcut: MARK_SHORTCUT })
            }
            spellCheck={!markdown}
            autoFocus={autoFocus}
          />
        </div>
      )}
    </div>
  );
}
