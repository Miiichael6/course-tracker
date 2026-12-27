import { seekActiveMedia } from "../../hooks/useActiveMedia";
import { useNoteFormat } from "../../hooks/useNoteFormat";
import { t } from "../../i18n";
import type { Lecture } from "../../types";
import type { NoteEntry } from "../../utils/course";
import { renderNoteMarkdown } from "../../utils/noteMarkdown";
import { noteMoments } from "../../utils/timestamps";
import Icon from "../Icon";
import NoteEditor from "../notes/NoteEditor";

interface Props {
  lecture: Lecture;
  note: string;
  allNotes: NoteEntry[];
  onChange: (text: string) => void;
  onSelect: (lecture: Lecture) => void;
  /** Opens a lecture at a moment of its note. */
  onSelectAt: (lecture: Lecture, seconds: number) => void;
}

/** How many marks a card shows before "+N". */
const CARD_MOMENTS = 8;

/** The current lecture's note, saved as it's typed, and every note of the course. */
export default function NotesTab({ lecture, note, allNotes, onChange, onSelect, onSelectAt }: Props) {
  const { format } = useNoteFormat();

  const jumpTo = (target: Lecture, seconds: number) => {
    // The open lecture just moves its player; another one opens there.
    if (target.id === lecture.id && seekActiveMedia(seconds)) return;
    onSelectAt(target, seconds);
  };

  return (
    <div className="notes-tab">
      <section>
        <NoteEditor
          note={note}
          onChange={onChange}
          heading={
            <h3 className="tab-heading notes-tab__title">
              <Icon name="note" size={18} />
              {t("Nota de la clase {n}. {title}", { n: lecture.index, title: lecture.title })}
            </h3>
          }
        />
      </section>

      <section>
        <h3 className="tab-heading">{t("Todas las notas del curso ({count})", { count: allNotes.length })}</h3>
        {allNotes.length === 0 ? (
          <p className="muted">{t("Aún no has escrito ninguna nota.")}</p>
        ) : (
          <ul className="notes-tab__list">
            {allNotes.map((entry) => {
              const moments = noteMoments(entry.note);
              return (
              <li key={entry.lecture.id} className="notes-tab__item">
                <button
                  className={`note-card ${entry.lecture.id === lecture.id ? "note-card--current" : ""}`}
                  onClick={() => onSelect(entry.lecture)}
                >
                  <span className="note-card__where muted">
                    <Icon name="note" size={13} />
                    {t("Sección {section} · Clase {n}. {title}", {
                      section: entry.section.index,
                      n: entry.lecture.index,
                      title: entry.lecture.title,
                    })}
                  </span>
                  {format === "md" ? (
                    <span
                      className="note-card__text note-card__text--md note-markdown"
                      dangerouslySetInnerHTML={{ __html: renderNoteMarkdown(entry.note, { interactive: false }) }}
                    />
                  ) : (
                    <span className="note-card__text">{entry.note}</span>
                  )}
                </button>
                {moments.length > 0 && (
                  <div className="note-card__moments" aria-label={t("Momentos de la nota")}>
                    {moments.slice(0, CARD_MOMENTS).map((moment, index) => (
                      <button
                        key={`${moment.seconds}-${index}`}
                        type="button"
                        className="note-time"
                        onClick={() => jumpTo(entry.lecture, moment.seconds)}
                        title={t("Ir a {time}", { time: moment.text ? `${moment.label}: ${moment.text}` : moment.label })}
                      >
                        <Icon name="clock" size={11} />
                        {moment.label}
                      </button>
                    ))}
                    {moments.length > CARD_MOMENTS && (
                      <span className="note-card__more muted">+{moments.length - CARD_MOMENTS}</span>
                    )}
                  </div>
                )}
              </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
