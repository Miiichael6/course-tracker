import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../../hooks/useDismiss";
import type { SubjectFilterState } from "../../hooks/useSubjectFilter";
import { t, tn } from "../../i18n";
import type { SubjectCount } from "../../utils/subjects";
import Icon from "../Icon";
import SubjectDot from "./SubjectDot";

interface Props {
  subjects: SubjectCount[];
  /** Color slot by subject name. */
  colors: Map<string, number>;
  /** Completed lectures by subject name. */
  completed: Map<string, number>;
  filter: SubjectFilterState;
  totalLectures: number;
  /** Completed lectures of the whole course. */
  totalCompleted: number;
  hiddenLectures: number;
}

/** Multiple select to show only the lectures of one or more subjects; it stays open while choosing. */
export default function SubjectFilter({
  subjects,
  colors,
  completed,
  filter,
  totalLectures,
  totalCompleted,
  hiddenLectures,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, rootRef, close);

  const { selected, onChange } = filter;
  const filtering = selected.length > 0;
  const toggle = (name: string) =>
    onChange(selected.includes(name) ? selected.filter((other) => other !== name) : [...selected, name]);

  const shown = subjects.filter(({ name }) => selected.includes(name));
  const shownLectures = filtering ? shown.reduce((sum, { lectures }) => sum + lectures, 0) : totalLectures;
  const shownCompleted = filtering
    ? shown.reduce((sum, { name }) => sum + (completed.get(name) ?? 0), 0)
    : totalCompleted;
  const label = !filtering ? t("Todas las materias") : shown.length === 1 ? shown[0].name : tn("{n} materias", shown.length);

  return (
    <div className="subject-select" ref={rootRef}>
      <div className="subject-select__box">
        <button
          type="button"
          className="subject-select__toggle"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-haspopup="menu"
          title={filtering ? shown.map(({ name }) => name).join(", ") : t("Filtrar por materia")}
        >
          {filtering && (
            <span className="subject-select__dots">
              {shown.map(({ name }) => (
                <SubjectDot key={name} color={colors.get(name)} />
              ))}
            </span>
          )}
          <span className="subject-select__name">{label}</span>
          <span className="subject-select__count">
            {shownCompleted}/{shownLectures}
          </span>
          <Icon name="chevronDown" size={14} className="subject-select__chevron" />
        </button>
        {filtering && (
          <button
            type="button"
            className="icon-button"
            onClick={() => onChange([])}
            title={t("Quitar el filtro de materias")}
            aria-label={t("Quitar el filtro de materias")}
          >
            <Icon name="close" size={14} />
          </button>
        )}
        {open && (
          <ul className="menu-list subject-select__menu" role="menu" aria-label={t("Filtrar por materia")}>
            <li>
              <button type="button" role="menuitemcheckbox" aria-checked={!filtering} onClick={() => onChange([])}>
                <CheckBox checked={!filtering} />
                <span className="subject-select__name">{t("Todas las materias")}</span>
                <span className="subject-select__count">
                  {totalCompleted}/{totalLectures}
                </span>
              </button>
            </li>
            <li role="separator" className="context-menu__separator" />
            {subjects.map(({ name, lectures }) => (
              <li key={name}>
                <button
                  type="button"
                  role="menuitemcheckbox"
                  aria-checked={selected.includes(name)}
                  onClick={() => toggle(name)}
                  title={name}
                >
                  <CheckBox checked={selected.includes(name)} />
                  <SubjectDot color={colors.get(name)} />
                  <span className="subject-select__name">{name}</span>
                  <span className="subject-select__count">
                    {completed.get(name) ?? 0}/{lectures}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {filtering && (
        <p className="subject-select__notice">
          {tn("{hidden} de {n} clases ocultas", totalLectures, { hidden: hiddenLectures })}
        </p>
      )}
    </div>
  );
}

function CheckBox({ checked }: { checked: boolean }) {
  return (
    <span className="subject-select__check" aria-hidden="true">
      {checked && <Icon name="check" size={12} />}
    </span>
  );
}
