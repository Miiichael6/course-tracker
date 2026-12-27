import { useEffect, useState, type ReactNode } from "react";
import { playSound } from "../../audio/gameSounds";
import { t } from "../../i18n";
import Icon from "../Icon";
import Fold from "./Fold";

interface Props {
  title: string;
  solved: number;
  total: number;
  /** The exercise on screen is one of these. */
  containsCurrent: boolean;
  children: ReactNode;
}

/** The quiz of one video in a session, folded under its title until its turn comes. */
export default function ExerciseGroupFold({ title, solved, total, containsCurrent, children }: Props) {
  const [open, setOpen] = useState(containsCurrent);

  // Moving on to a question of a folded quiz unfolds it.
  useEffect(() => {
    if (containsCurrent) setOpen(true);
  }, [containsCurrent]);

  return (
    <section className="exercise-group">
      <h3>
        <button
          className={`exercise-group__header ${containsCurrent ? "has-current" : ""}`}
          aria-expanded={open}
          onClick={() => {
            playSound("flip");
            setOpen(!open);
          }}
        >
          <Icon name="chevronDown" size={16} className={`fold-chevron ${open ? "is-open" : ""}`} />
          <span>{title}</span>
          <small className={solved === total ? "is-done" : ""} title={t("{solved} de {total} resueltas", { solved, total })}>
            {solved}/{total}
          </small>
        </button>
      </h3>
      <Fold open={open}>{children}</Fold>
    </section>
  );
}
