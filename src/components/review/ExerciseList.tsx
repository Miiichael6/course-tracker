import { Fragment } from "react";
import { playSound } from "../../audio/gameSounds";
import type { Exercise } from "../../utils/review/exercises";
import { gameName } from "../../utils/review/gameTypes";
import { isPerfect, verdictOf, type Outcome, type Verdict } from "../../utils/review/grading";
import Icon from "../Icon";
import ExerciseGroupFold from "./ExerciseGroupFold";
import SpiderMascot from "./SpiderMascot";

/** The spider that reacts to each answer, hidden for now. */
const SHOW_MASCOT: boolean = false;

export interface ExerciseGroup {
  /** Left out when there is a single group. */
  title?: string;
  exercises: Exercise[];
}

interface Props {
  label: string;
  groups: ExerciseGroup[];
  currentId: string | null;
  results: Record<string, Outcome>;
  /** The current exercise has just been checked: the mascot reacts to it. */
  checked: boolean;
  onSelect: (id: string) => void;
}

function reactionTo(exercise: Exercise, outcome: Outcome): Verdict {
  const verdict = verdictOf(outcome);
  // An explanation starts with no ideas marked: the player is still grading it, not wrong.
  return exercise.kind === "explain" && verdict === "wrong" ? "partial" : verdict;
}

/** The exercises on the left of the dialog, each with its number or how it went. */
export default function ExerciseList({ label, groups, currentId, results, checked, onSelect }: Props) {
  const current = groups.flatMap(({ exercises }) => exercises).find(({ id }) => id === currentId);
  const verdict = checked && current && results[current.id] ? reactionTo(current, results[current.id]) : null;

  return (
    <div className="review-dialog__side">
      <nav className="review-dialog__list" aria-label={label}>
        {groups.map(({ title, exercises }) => {
          const buttons = exercises.map((exercise, index) => {
            const { id } = exercise;
            const result = results[id];
            const solved = result !== undefined && isPerfect(result);
            const state = result ? (solved ? "is-right" : "is-wrong") : "";
            return (
              <button
                key={id}
                className={id === currentId ? "is-current" : ""}
                aria-current={id === currentId || undefined}
                onClick={() => {
                  playSound("next");
                  onSelect(id);
                }}
              >
                <span className={`review-dialog__mark ${state}`}>
                  {result ? <Icon name={solved ? "check" : "close"} size={12} /> : index + 1}
                </span>
                {gameName(exercise)}
              </button>
            );
          });
          const key = exercises[0].id;
          if (!title) return <Fragment key={key}>{buttons}</Fragment>;
          return (
            <ExerciseGroupFold
              key={key}
              title={title}
              solved={exercises.filter(({ id }) => results[id] && isPerfect(results[id])).length}
              total={exercises.length}
              containsCurrent={exercises.some(({ id }) => id === currentId)}
            >
              {buttons}
            </ExerciseGroupFold>
          );
        })}
      </nav>
      {SHOW_MASCOT && verdict && <SpiderMascot key={`${currentId}-${verdict}`} verdict={verdict} />}
    </div>
  );
}
