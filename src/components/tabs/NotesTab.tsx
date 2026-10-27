import type { Lecture } from "../../types";
import type { NoteEntry } from "../../utils/course";

interface Props {
  lecture: Lecture;
  note: string;
  allNotes: NoteEntry[];
  onChange: (text: string) => void;
  onSelect: (lecture: Lecture) => void;
}

/** The current lecture's note, saved as it's typed, and every note of the course. */
export default function NotesTab({ lecture, note, allNotes, onChange, onSelect }: Props) {
  return (
    <div className="notes-tab">
      <section>
        <h3 className="tab-heading">
          Nota de la clase {lecture.index}. {lecture.title}
        </h3>
        <textarea
          className="notes-tab__editor"
          value={note}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Escribe aquí tus apuntes de esta clase. Se guardan solos."
          rows={6}
        />
      </section>

      <section>
        <h3 className="tab-heading">Todas las notas del curso ({allNotes.length})</h3>
        {allNotes.length === 0 ? (
          <p className="muted">Aún no has escrito ninguna nota.</p>
        ) : (
          <ul className="notes-tab__list">
            {allNotes.map((entry) => (
              <li key={entry.lecture.id}>
                <button
                  className={`note-card ${entry.lecture.id === lecture.id ? "note-card--current" : ""}`}
                  onClick={() => onSelect(entry.lecture)}
                >
                  <span className="note-card__where muted">
                    Sección {entry.section.index} · Clase {entry.lecture.index}. {entry.lecture.title}
                  </span>
                  <span className="note-card__text">{entry.note}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
