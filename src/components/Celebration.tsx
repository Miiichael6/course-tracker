import { useEffect, type CSSProperties } from "react";
import { t } from "../i18n";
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
      return milestone.percent === 100 ? t("¡Curso terminado!") : t("¡Ya llevas el {percent} % del curso!", { percent: milestone.percent });
    case "section":
      return t("¡Sección completada!");
    case "goal":
      return t("¡Meta de hoy cumplida!");
  }
}

function detail(milestone: Milestone): string {
  switch (milestone.kind) {
    case "course":
      return milestone.percent === 100 ? t("Lo terminaste de principio a fin.") : t("Sigue así, cada clase cuenta.");
    case "section":
      return milestone.title;
    case "goal":
      return t("Tu racha suma un día más.");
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
      <button className="icon-button celebration__close" onClick={onDone} title={t("Cerrar")}>
        <Icon name="close" size={14} />
      </button>
    </div>
  );
}
