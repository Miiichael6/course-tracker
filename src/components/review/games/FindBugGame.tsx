import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { playSound } from "../../../audio/gameSounds";
import { t } from "../../../i18n";
import type { FindBugExercise } from "../../../utils/review/exercises";
import { gradeParts } from "../../../utils/review/grading";
import CodeLine from "../CodeLine";
import type { GameProps } from "./gameProps";

export default function FindBugGame({ exercise, checked, onOutcome }: GameProps<FindBugExercise>) {
  const { code, bugLine, fix } = exercise;
  const [selected, setSelected] = useState<number | null>(null);

  useEffect(() => onOutcome(gradeParts([selected === bugLine], selected !== null)), [selected, bugLine, onOutcome]);

  // The mark slides from line to line, and to the line of the bug once checked.
  const markedLine = checked ? bugLine : selected;
  const markRef = useRef<HTMLSpanElement>(null);
  const markedRef = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const mark = markRef.current;
    const line = markedRef.current;
    if (!mark || !line) return;
    const fit = () => {
      mark.style.transform = `translateY(${line.offsetTop}px)`;
      mark.style.height = `${line.offsetHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(line);
    return () => observer.disconnect();
  }, [markedLine]);
  const markTone = !checked ? "is-selected" : selected === bugLine ? "is-right" : "is-missed";

  const lineClass = (line: number) => {
    if (line !== selected) return "";
    return checked && line !== bugLine ? "is-wrong" : "is-selected";
  };

  return (
    <>
      <div className="review-lines" role="group" aria-label={exercise.prompt}>
        {markedLine !== null && <span ref={markRef} className={`review-lines__mark ${markTone}`} aria-hidden="true" />}
        {code.source.split("\n").map((source, line) => (
          <button
            key={line}
            ref={line === markedLine ? markedRef : undefined}
            aria-pressed={line === selected}
            className={`review-line ${lineClass(line)}`}
            disabled={checked}
            onClick={() => {
              playSound("select");
              setSelected(line);
            }}
          >
            <span className="review-line__number">{line + 1}</span>
            <CodeLine source={source} language={code.language} />
          </button>
        ))}
      </div>
      {checked && (
        <p className="review-fix">
          <span>{t("La línea {n} debería ser:", { n: bugLine + 1 })}</span>
          <CodeLine source={fix} language={code.language} />
        </p>
      )}
    </>
  );
}
