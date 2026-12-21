import type { SubjectFilterState } from "../../hooks/useSubjectFilter";
import type { SubjectCount } from "../../utils/subjects";
import Icon from "../Icon";

interface Props {
  subjects: SubjectCount[];
  /** Completed lectures by subject name. */
  completed: Map<string, number>;
  filter: SubjectFilterState;
  totalLectures: number;
  hiddenLectures: number;
}

/** Chips to show only the lectures of one or more subjects, and a notice of what they hide. */
export default function SubjectFilter({ subjects, completed, filter, totalLectures, hiddenLectures }: Props) {
  const { selected, onChange } = filter;
  const filtering = selected.length > 0;
  const toggle = (name: string) =>
    onChange(selected.includes(name) ? selected.filter((other) => other !== name) : [...selected, name]);

  return (
    <>
      <div className="sidebar__filters" role="group" aria-label="Filtrar por materia">
        <button
          type="button"
          className={`filter-chip${filtering ? "" : " filter-chip--active"}`}
          aria-pressed={!filtering}
          onClick={() => onChange([])}
        >
          Todas
        </button>
        {subjects.map(({ name, lectures }) => (
          <button
            key={name}
            type="button"
            className={`filter-chip${selected.includes(name) ? " filter-chip--active" : ""}`}
            aria-pressed={selected.includes(name)}
            onClick={() => toggle(name)}
          >
            {name} {completed.get(name) ?? 0}/{lectures}
          </button>
        ))}
      </div>
      {filtering && (
        <div className="subject-notice">
          <span>
            Mostrando: <strong>{selected.join(", ")}</strong> · {hiddenLectures} de {totalLectures} clases ocultas
          </span>
          <button type="button" className="icon-button" onClick={() => onChange([])} title="Quitar el filtro de materias">
            <Icon name="close" size={14} />
          </button>
        </div>
      )}
    </>
  );
}
