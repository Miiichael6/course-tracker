import { Fragment, useEffect, useState } from "react";
import { playSound } from "../../../audio/gameSounds";
import { t } from "../../../i18n";
import type { TypedExercise } from "../../../utils/review/exercises";
import { gradeParts, matchesTyped } from "../../../utils/review/grading";
import { markClass, type GameProps } from "./gameProps";

export default function TypedGame({ exercise, checked, onOutcome }: GameProps<TypedExercise>) {
  const { segments, answers } = exercise;
  const [values, setValues] = useState(() => answers.map(() => ""));

  useEffect(() => {
    const marks = values.map((value, index) => matchesTyped(value, answers[index]));
    onOutcome(gradeParts(marks, values.every((value) => value.trim() !== "")));
  }, [values, answers, onOutcome]);

  const renderGap = (index: number) => {
    const correct = matchesTyped(values[index], answers[index]);
    return (
      <>
        <input
          className={`review-input ${markClass(checked, correct)}`}
          aria-label={t("Hueco {n}", { n: index + 1 })}
          value={values[index]}
          readOnly={checked}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => {
            playSound("key");
            setValues(values.map((value, i) => (i === index ? event.target.value : value)));
          }}
        />
        {checked && !correct && <span className="review-solution">{answers[index][0]}</span>}
      </>
    );
  };

  return (
    <>
      <p className="review-hint">{t("No importan las mayúsculas ni las tildes.")}</p>
      <p className="review-cloze">
        {segments.map((segment, index) => (
          <Fragment key={index}>
            {segment}
            {index < answers.length && renderGap(index)}
          </Fragment>
        ))}
      </p>
    </>
  );
}
