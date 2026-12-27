import { useEffect, useState } from "react";
import { playSound } from "../../../audio/gameSounds";
import { t } from "../../../i18n";
import type { ExplainExercise } from "../../../utils/review/exercises";
import { gradeParts } from "../../../utils/review/grading";
import type { GameProps } from "./gameProps";

/** Shorter than this isn't an explanation yet. */
const MIN_LENGTH = 20;

/** An open answer. Until an AI grades it, the player compares it with the model one. */
export default function ExplainGame({ exercise, checked, onOutcome }: GameProps<ExplainExercise>) {
  const { keyPoints, modelAnswer } = exercise;
  const [text, setText] = useState("");
  const [mentioned, setMentioned] = useState(() => keyPoints.map(() => false));

  useEffect(() => onOutcome(gradeParts(mentioned, text.trim().length >= MIN_LENGTH)), [mentioned, text, onOutcome]);

  return (
    <>
      <textarea
        className="review-textarea"
        rows={checked ? 3 : 6}
        aria-label={t("Tu explicación")}
        placeholder={t("Escribe tu explicación sin mirar los apuntes…")}
        value={text}
        readOnly={checked}
        onChange={(event) => {
          playSound("key");
          setText(event.target.value);
        }}
      />
      {checked && (
        <div className="review-model">
          <h4>{t("Una buena respuesta")}</h4>
          <p>{modelAnswer}</p>
          <h4>{t("¿Qué ideas mencionaste?")}</h4>
          {keyPoints.map((point, index) => (
            <label key={point}>
              <input
                type="checkbox"
                checked={mentioned[index]}
                onChange={(event) => {
                  playSound(event.target.checked ? "select" : "deselect");
                  setMentioned(mentioned.map((value, i) => (i === index ? event.target.checked : value)));
                }}
              />
              {point}
            </label>
          ))}
        </div>
      )}
    </>
  );
}
