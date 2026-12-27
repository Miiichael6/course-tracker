import type { CSSProperties } from "react";
import { t } from "../../i18n";
import type { LibraryItem } from "../../types";
import {
  clampGoalAmount,
  formatGoalAmount,
  GOAL_UNITS,
  UNIT_RULES,
  withCourseTracked,
  withUnit,
  type DailyGoal,
} from "../../utils/dailyGoal";

interface Props {
  goal: DailyGoal;
  courses: LibraryItem[];
  onChange: (goal: DailyGoal) => void;
}

/** Unit, amount and tracked courses of the daily goal. */
export default function DailyGoalSettings({ goal, courses, onChange }: Props) {
  const rules = UNIT_RULES[goal.unit];
  const changeAmount = (steps: number) =>
    onChange({ ...goal, amount: clampGoalAmount(goal.unit, goal.amount + steps * rules.step) });

  return (
    <div className="daily-goal__settings">
      <div className="daily-goal__row">
        <span className="daily-goal__label">{t("Medir en")}</span>
        <div
          className="segmented"
          role="radiogroup"
          aria-label={t("Medir la meta en")}
          // The highlight slides under the chosen option.
          style={{ "--options": GOAL_UNITS.length, "--selected": GOAL_UNITS.indexOf(goal.unit) } as CSSProperties}
        >
          {GOAL_UNITS.map((unit) => (
            <button
              key={unit}
              role="radio"
              aria-checked={goal.unit === unit}
              className={`segmented__option ${goal.unit === unit ? "is-selected" : ""}`}
              onClick={() => onChange(withUnit(goal, unit))}
            >
              {UNIT_RULES[unit].label()}
            </button>
          ))}
        </div>
      </div>

      <div className="daily-goal__row">
        <span className="daily-goal__label">{t("Cada día")}</span>
        <div className="stepper">
          <button
            className="stepper__button"
            onClick={() => changeAmount(-1)}
            disabled={goal.amount <= rules.min}
            aria-label={t("Menos")}
          >
            −
          </button>
          {/* Remounted on each change so the new value bumps in. */}
          <span key={`${goal.unit}-${goal.amount}`} className="stepper__value" aria-live="polite">
            {formatGoalAmount(goal.unit, goal.amount)}
          </span>
          <button
            className="stepper__button"
            onClick={() => changeAmount(1)}
            disabled={goal.amount >= rules.max}
            aria-label={t("Más")}
          >
            +
          </button>
        </div>
      </div>

      <fieldset className="daily-goal__courses">
        <legend className="daily-goal__label">{t("Cursos que cuentan")}</legend>
        {courses.length === 0 ? (
          <p className="muted">{t("Agrega un curso para poder seguirlo.")}</p>
        ) : (
          <div className="daily-goal__course-list">
            {courses.map((course, order) => (
              <label
                key={course.id}
                className="daily-goal__course"
                title={course.title}
                style={{ "--stagger": order } as CSSProperties}
              >
                <input
                  type="checkbox"
                  checked={goal.courseIds.includes(course.id)}
                  onChange={(event) => onChange(withCourseTracked(goal, course.id, event.target.checked))}
                />
                <span>{course.title}</span>
              </label>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  );
}
