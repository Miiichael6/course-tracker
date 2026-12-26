import { useEffect, type CSSProperties } from "react";
import type { Milestone } from "../utils/milestones";
import { prefersReducedMotion } from "../utils/motion";
import Icon, { type IconName } from "./Icon";

/** How long the toast stays before leaving by itself. */
const VISIBLE_MS = 4500;
const CONFETTI_PIECES = 14;

interface Props {
  milestone: Milestone;
  onDone: () => void;
}

const ICONS: Record<Milestone["kind"], IconName> = { course: "trophy", section: "flag", goal: "flame" };

function headline(milestone: Milestone): string {
  switch (milestone.kind) {
    case "course":
      return milestone.percent === 100 ? "¡Curso terminado!" : `¡Ya llevas el ${milestone.percent} % del curso!`;
    case "section":
      return "¡Sección completada!";
    case "goal":
      return "¡Meta de hoy cumplida!";
  }
}

function detail(milestone: Milestone): string {
  switch (milestone.kind) {
    case "course":
      return milestone.percent === 100 ? "Lo terminaste de principio a fin." : "Sigue así, cada clase cuenta.";
    case "section":
      return milestone.title;
    case "goal":
      return "Tu racha suma un día más.";
  }
}

/** Brief toast for a milestone reached; with reduced motion it just appears, without confetti. */
export default function Celebration({ milestone, onDone }: Props) {
  const confetti = !prefersReducedMotion();

  useEffect(() => {
    const timer = setTimeout(onDone, VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [onDone]);

  return (
    <div className={`celebration celebration--${milestone.kind}`} role="status">
      <span className="celebration__icon" aria-hidden="true">
        <Icon name={ICONS[milestone.kind]} size={22} />
        {confetti && (
          <span className="celebration__confetti">
            {Array.from({ length: CONFETTI_PIECES }, (_, piece) => (
              <span key={piece} style={{ "--piece": piece, "--pieces": CONFETTI_PIECES } as CSSProperties} />
            ))}
          </span>
        )}
      </span>
      <span className="celebration__text">
        <strong>{headline(milestone)}</strong>
        <span>{detail(milestone)}</span>
      </span>
      <button className="icon-button celebration__close" onClick={onDone} title="Cerrar">
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
