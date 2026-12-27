import { useState } from "react";
import { t, tn } from "../../i18n";
import type { Lecture, Section } from "../../types";
import { quizState, transcriptPath, type CourseQuizzes, type QuizState } from "../../utils/review/quiz";
import Icon from "../Icon";
import Fold from "./Fold";

interface Props {
  sections: Section[];
  quizzes: CourseQuizzes;
  selected: Set<string>;
  onChange: (selected: Set<string>) => void;
}

const hasTranscript = (lecture: Lecture) => transcriptPath(lecture) !== null;

function stateLabel(state: QuizState): string | null {
  switch (state.status) {
    case "ready":
      return tn("Quiz listo · {n} preguntas", state.exercises.length);
    case "none":
      return t("Sin quiz: {reason}", { reason: state.reason });
    case "no-transcript":
      return t("Sin transcripción");
    case "pending":
      return null;
  }
}

/** The course's videos with a checkbox each, one per section and one for all. */
export default function VideoPicker({ sections, quizzes, selected, onChange }: Props) {
  const all = sections.flatMap((section) => section.lectures).filter(hasTranscript);

  // Only the sections with something chosen start unfolded, so a long course fits at a glance.
  const [unfolded, setUnfolded] = useState(
    () =>
      new Set(
        sections
          .filter(({ lectures }) => sections.length === 1 || lectures.some(({ id }) => selected.has(id)))
          .map(({ id }) => id),
      ),
  );
  const toggleFold = (id: string) => {
    const next = new Set(unfolded);
    if (!next.delete(id)) next.add(id);
    setUnfolded(next);
  };

  const toggle = (lectures: Lecture[], checked: boolean) => {
    const next = new Set(selected);
    for (const { id } of lectures) {
      if (checked) next.add(id);
      else next.delete(id);
    }
    onChange(next);
  };

  return (
    <div className="quiz-picker">
      <GroupCheckbox label={t("Todos los videos")} lectures={all} selected={selected} onToggle={toggle} />
      <div className="quiz-picker__list">
        {sections.map((section) => (
          <section key={section.id}>
            <div className="quiz-picker__section">
              <GroupCheckbox
                label={section.title}
                lectures={section.lectures.filter(hasTranscript)}
                selected={selected}
                onToggle={toggle}
              />
              <button
                type="button"
                className="icon-button"
                onClick={() => toggleFold(section.id)}
                aria-expanded={unfolded.has(section.id)}
                aria-label={t("Videos de {title}", { title: section.title })}
                title={unfolded.has(section.id) ? t("Plegar") : t("Desplegar")}
              >
                <Icon name="chevronDown" className={`fold-chevron ${unfolded.has(section.id) ? "is-open" : ""}`} />
              </button>
            </div>
            <Fold open={unfolded.has(section.id)}>
              {section.lectures.map((lecture) => {
                const state = quizState(lecture, quizzes);
                const label = stateLabel(state);
                return (
                  <label key={lecture.id} className="quiz-picker__video">
                    <input
                      type="checkbox"
                      checked={selected.has(lecture.id)}
                      disabled={!hasTranscript(lecture)}
                      onChange={(event) => toggle([lecture], event.target.checked)}
                    />
                    <span>
                      {lecture.index}. {lecture.title}
                      {label && <small className={`is-${state.status}`}>{label}</small>}
                    </span>
                  </label>
                );
              })}
            </Fold>
          </section>
        ))}
      </div>
    </div>
  );
}

interface GroupCheckboxProps {
  label: string;
  /** The ones that can be chosen. */
  lectures: Lecture[];
  selected: Set<string>;
  onToggle: (lectures: Lecture[], checked: boolean) => void;
}

/** Chooses several videos at once; half-checked while only some are. */
function GroupCheckbox({ label, lectures, selected, onToggle }: GroupCheckboxProps) {
  const count = lectures.filter((lecture) => selected.has(lecture.id)).length;
  const full = lectures.length > 0 && count === lectures.length;
  return (
    <label className="quiz-picker__group">
      <input
        type="checkbox"
        checked={full}
        disabled={lectures.length === 0}
        ref={(input) => {
          if (input) input.indeterminate = count > 0 && !full;
        }}
        onChange={() => onToggle(lectures, !full)}
      />
      <span>{label}</span>
      <small>
        {t("{done} de {total}", { done: count, total: lectures.length })}
      </small>
    </label>
  );
}
